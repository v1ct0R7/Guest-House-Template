const express = require('express');
const { Op } = require('sequelize');
const { Order, Payment, Booking } = require('../models');
const { HttpError, asyncRoute } = require('../utils/errors');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.get('/admin/dashboard', requireAdmin, asyncRoute(async (_req, res) => {
  const [bookings, orders, pendingTransfers, pendingBookings, pendingCashOrders, revenue] = await Promise.all([
    Order.count({ where: { type: 'room' } }),
    Order.count(),
    Payment.count({ where: { method: 'bank_transfer', bankStatus: 'pending', status: 'pending' } }),
    Order.count({ where: { type: 'room', status: 'pending_approval' } }),
    Order.count({ where: { type: 'shop', status: 'pending_collection' } }),
    Payment.sum('amount', { where: { status: 'succeeded' } })
  ]);
  res.json({ summary: { bookings, orders, pendingTransfers, pendingBookings, pendingCashOrders, revenue: Number(revenue || 0), currency: 'EUR' } });
}));
router.get('/admin/orders', requireAdmin, asyncRoute(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
  const where = {};
  if (req.query.status) where.status = req.query.status;
  const { count, rows } = await Order.findAndCountAll({
    where, include: [{ model: Payment, separate: true, order: [['createdAt', 'DESC']] }],
    order: [['createdAt', 'DESC']], limit, offset: (page - 1) * limit
  });
  res.json({ orders: rows, page, total: count, pages: Math.ceil(count / limit) });
}));
router.get('/bookings', requireAdmin, asyncRoute(async (req, res) => {
  const where = { type: 'room' };
  if (req.query.status) where.status = req.query.status;
  if (req.query.from || req.query.to) {
    where.checkIn = {};
    if (req.query.from) where.checkIn[Op.gte] = req.query.from;
    if (req.query.to) where.checkIn[Op.lte] = req.query.to;
  }
  const bookings = await Order.findAll({
    where, include: [Payment], order: [['createdAt', 'DESC']]
  });
  res.json({ bookings });
}));
router.post('/bookings/:id/status', requireAdmin, asyncRoute(async (req, res) => {
  const allowed = ['confirmed', 'cancelled'];
  if (!allowed.includes(req.body.status)) throw new HttpError(422, 'Booking status is not allowed.');
  const order = await Order.findOne({ where: { [Op.or]: [{ id: req.params.id }, { reference: req.params.id }], type: 'room' } });
  if (!order) throw new HttpError(404, 'Booking was not found.');
  if (order.status !== 'pending_approval' && req.body.status === 'confirmed') {
    throw new HttpError(409, 'Only a booking request awaiting approval can be approved.');
  }
  await order.update({ status: req.body.status });
  await Booking.update({ status: req.body.status }, { where: { OrderId: order.id } });
  res.json({ booking: order });
}));
router.post('/admin/orders/:id/status', requireAdmin, asyncRoute(async (req, res) => {
  const allowed = ['collected', 'cancelled'];
  if (!allowed.includes(req.body.status)) throw new HttpError(422, 'Order status is not allowed.');
  const order = await Order.findOne({ where: { [Op.or]: [{ id: req.params.id }, { reference: req.params.id }], type: 'shop' } });
  if (!order) throw new HttpError(404, 'Shop order was not found.');
  if (order.status !== 'pending_collection') throw new HttpError(409, 'Only an order awaiting collection can be updated.');
  await order.update({ status: req.body.status });
  res.json({ order });
}));
module.exports = router;
