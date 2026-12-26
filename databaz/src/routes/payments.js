const express = require('express');
const Stripe = require('stripe');
const { Payment, Order, Booking } = require('../models');
const { HttpError, asyncRoute } = require('../utils/errors');
const { requireAdmin } = require('../middleware/auth');
const { startBankTransfer, startStripePayment, handleStripeEvent } = require('../services/payments');
const { sendEmail } = require('../services/email');
const { siteName } = require('../config/site');

const router = express.Router();

router.post('/payment/create-checkout', asyncRoute(async (req, res) => {
  const order = await Order.findOne({ where: { reference: req.body.orderId } });
  if (!order) throw new HttpError(404, 'Order was not found.');
  const result = await startStripePayment({ order, Payment });
  res.status(201).json({ orderId: order.reference, ...result.result });
}));
router.post('/payment/create-bank-transfer', asyncRoute(async (req, res) => {
  const order = await Order.findOne({ where: { reference: req.body.orderId } });
  if (!order) throw new HttpError(404, 'Order was not found.');
  const result = await startBankTransfer({ order, Payment });
  res.status(201).json(result.result);
}));
router.post('/payment/cancel-checkout', asyncRoute(async (req, res) => {
  const order = await Order.findOne({ where: { reference: req.body.orderId } });
  if (!order) throw new HttpError(404, 'Order was not found.');
  if (order.status === 'cancelled') return res.json({ orderId: order.reference, status: 'cancelled' });
  if (order.status === 'confirmed') return res.json({ orderId: order.reference, status: order.status });
  const payment = await Payment.findOne({ where: { OrderId: order.id }, order: [['createdAt', 'DESC']] });
  if (!payment || payment.method !== 'stripe_card' || payment.status !== 'pending') {
    throw new HttpError(409, 'There is no pending card checkout to cancel.');
  }
  await payment.update({ status: 'cancelled' });
  await order.update({ status: 'cancelled' });
  const booking = await Booking.findOne({ where: { OrderId: order.id } });
  if (booking) await booking.update({ status: 'cancelled' });
  res.json({ orderId: order.reference, status: 'cancelled' });
}));
router.get('/payment/status/:orderId', asyncRoute(async (req, res) => {
  const order = await Order.findOne({
    where: { reference: req.params.orderId },
    include: [{ model: Payment, separate: true, order: [['createdAt', 'DESC']], limit: 1 }]
  });
  if (!order) throw new HttpError(404, 'Order was not found.');
  const payment = order.Payments?.[0];
  res.json({
    orderId: order.reference,
    orderStatus: order.status,
    payment: payment ? {
      paymentId: payment.id, paymentMethod: payment.method, status: payment.status,
      bankStatus: payment.bankStatus, amount: Number(payment.amount), currency: payment.currency,
      createdAt: payment.createdAt
    } : null
  });
}));
router.post('/payment/verify-session', asyncRoute(async (req, res) => {
  if (!process.env.STRIPE_SECRET_KEY) throw new HttpError(503, 'Card payment provider is not configured.');
  const sessionId = String(req.body.sessionId || '');
  if (!sessionId) throw new HttpError(422, 'A Stripe checkout session ID is required.');
  const session = await new Stripe(process.env.STRIPE_SECRET_KEY).checkout.sessions.retrieve(sessionId);
  const payment = await Payment.findOne({ where: { stripeSessionId: session.id }, include: [Order] });
  if (!payment || session.client_reference_id !== payment.Order.reference) throw new HttpError(404, 'Payment session was not found.');
  res.json({ orderId: payment.Order.reference, status: payment.status, sessionStatus: session.payment_status });
}));
router.post('/payment/stripe-webhook', asyncRoute(async (req, res) => {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) throw new HttpError(503, 'Stripe webhook is not configured.');
  let event;
  try {
    event = new Stripe(process.env.STRIPE_SECRET_KEY).webhooks.constructEvent(
      req.body, req.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch {
    throw new HttpError(400, 'Invalid Stripe webhook signature.');
  }
  await handleStripeEvent(event, require('../models'));
  res.json({ received: true });
}));
router.get('/payment/history/:orderId', asyncRoute(async (req, res) => {
  const order = await Order.findOne({ where: { reference: req.params.orderId }, attributes: ['id'] });
  if (!order) throw new HttpError(404, 'Order was not found.');
  const payments = await Payment.findAll({
    where: { OrderId: order.id }, order: [['createdAt', 'DESC']],
    attributes: ['id', 'method', 'status', 'amount', 'currency', 'bankStatus', 'createdAt']
  });
  res.json({ payments });
}));

router.get('/payment/admin/pending-transfers', requireAdmin, asyncRoute(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const page = Math.max(1, Number(req.query.page) || 1);
  const { count, rows } = await Payment.findAndCountAll({
    where: { method: 'bank_transfer', bankStatus: 'pending', status: 'pending' },
    include: [Order], order: [['createdAt', 'DESC']], limit, offset: (page - 1) * limit
  });
  res.json({ transfers: rows, total: count, page, pages: Math.ceil(count / limit) });
}));
router.post('/payment/admin/confirm-bank-transfer', requireAdmin, asyncRoute(async (req, res) => {
  const payment = await Payment.findByPk(req.body.paymentId, { include: [Order] });
  if (!payment || payment.method !== 'bank_transfer') throw new HttpError(404, 'Bank transfer payment was not found.');
  if (payment.bankStatus !== 'pending') throw new HttpError(409, 'This transfer has already been reviewed.');
  await payment.update({ status: 'succeeded', bankStatus: 'confirmed', adminUsername: req.admin.name });
  await payment.Order.update({ status: 'confirmed' });
  const booking = await Booking.findOne({ where: { OrderId: payment.OrderId } });
  if (booking) await booking.update({ status: 'confirmed' });
  await sendEmail({
    to: payment.Order.customerEmail,
    subject: `${siteName} transfer confirmed — ${payment.Order.reference}`,
    text: `Hello ${payment.Order.customerName}, your transfer has been confirmed. Reference: ${payment.Order.reference}.`
  });
  res.json({ paymentId: payment.id, status: payment.status });
}));
router.post('/payment/admin/reject-bank-transfer', requireAdmin, asyncRoute(async (req, res) => {
  const payment = await Payment.findByPk(req.body.paymentId, { include: [Order] });
  const reason = String(req.body.rejectionReason || '').trim();
  if (!payment || payment.method !== 'bank_transfer') throw new HttpError(404, 'Bank transfer payment was not found.');
  if (reason.length < 3) throw new HttpError(422, 'Please provide a brief rejection reason.');
  if (payment.bankStatus !== 'pending') throw new HttpError(409, 'This transfer has already been reviewed.');
  await payment.update({ status: 'failed', bankStatus: 'rejected', adminUsername: req.admin.name, rejectionReason: reason });
  await payment.Order.update({ status: 'failed' });
  const booking = await Booking.findOne({ where: { OrderId: payment.OrderId } });
  if (booking) await booking.update({ status: 'failed' });
  await sendEmail({
    to: payment.Order.customerEmail,
    subject: `${siteName} transfer needs attention — ${payment.Order.reference}`,
    text: `Hello ${payment.Order.customerName}, we could not confirm your transfer for ${payment.Order.reference}. Reason: ${reason}. Please contact the property if you need help.`
  });
  res.json({ paymentId: payment.id, status: payment.status });
}));

module.exports = router;
