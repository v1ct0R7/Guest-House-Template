const Stripe = require('stripe');
const { v4: uuid } = require('uuid');
const { HttpError } = require('../utils/errors');
const { sendEmail } = require('./email');
const { siteName } = require('../config/site');

const bankConfig = (env = process.env) => ({
  accountName: env.BANK_ACCOUNT_NAME,
  iban: env.BANK_IBAN,
  swift: env.BANK_SWIFT,
  bankName: env.BANK_NAME,
  bankAddress: env.BANK_ADDRESS
});
const bankConfigured = (env = process.env) => Boolean(env.BANK_ACCOUNT_NAME && env.BANK_IBAN && env.BANK_NAME);

function stripeClient(env = process.env) {
  if (!env.STRIPE_SECRET_KEY) throw new HttpError(503, 'Card payments are not configured. Please choose bank transfer or contact the property.');
  return new Stripe(env.STRIPE_SECRET_KEY);
}

async function startStripePayment({ order, Payment, env = process.env }) {
  const stripe = stripeClient(env);
  const base = (env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: order.customerEmail,
    client_reference_id: order.reference,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: order.currency.toLowerCase(),
        unit_amount: Math.round(Number(order.total) * 100),
        product_data: { name: order.type === 'room' ? `${siteName} — ${order.roomId} stay` : `${siteName} shop order` }
      }
    }],
    metadata: { orderId: order.id, reference: order.reference },
    success_url: `${base}/payment/success?orderId=${encodeURIComponent(order.reference)}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/payment/success?orderId=${encodeURIComponent(order.reference)}&cancelled=1`
  });
  const payment = await Payment.create({
    method: 'stripe_card', status: 'pending', amount: order.total, currency: order.currency,
    stripeSessionId: session.id, OrderId: order.id
  });
  return { payment, result: { sessionId: session.id, checkoutUrl: session.url } };
}

async function startBankTransfer({ order, Payment, env = process.env }) {
  if (!bankConfigured(env)) {
    throw new HttpError(503, 'Bank transfer instructions are not configured yet. Please contact the property or choose card payment.');
  }
  const payment = await Payment.create({
    method: 'bank_transfer', status: 'pending', bankStatus: 'pending',
    bankReference: `VILA-${order.reference}-${uuid().slice(0, 6).toUpperCase()}`,
    amount: order.total, currency: order.currency, OrderId: order.id
  });
  const account = bankConfig(env);
  await sendEmail({
    to: order.customerEmail,
    subject: `${siteName} bank transfer — ${order.reference}`,
    text: `Hello ${order.customerName},\n\nPlease transfer ${Number(order.total).toFixed(2)} ${order.currency} to ${account.accountName}, ${account.bankName}, IBAN ${account.iban}. Include reference ${payment.bankReference}.\n\nYour order will remain pending until the transfer is reviewed.`
  }, env);
  if (env.NOTIFY_EMAIL) {
    await sendEmail({
      to: env.NOTIFY_EMAIL,
      subject: `New bank transfer awaiting review — ${order.reference}`,
      text: `Order ${order.reference} from ${order.customerName} (${order.customerEmail}) is awaiting a bank transfer review. Amount: ${Number(order.total).toFixed(2)} ${order.currency}. Transfer reference: ${payment.bankReference}.`
    }, env);
  }
  return {
    payment,
    result: {
      paymentId: payment.id,
      reference: payment.bankReference,
      status: 'pending',
      amount: Number(order.total),
      currency: order.currency,
      instructions: { ...account, amount: Number(order.total), currency: order.currency, reference: payment.bankReference }
    }
  };
}

async function handleStripeEvent(event, models) {
  const { Payment, Order, Booking, PaymentEvent } = models;
  const [record, created] = await PaymentEvent.findOrCreate({
    where: { id: event.id },
    defaults: { type: event.type, processed: false }
  });
  if (!created && record.processed) return;
  const session = event.data && event.data.object;
  if (event.type === 'checkout.session.completed' && session) {
    const payment = await Payment.findOne({ where: { stripeSessionId: session.id }, include: [Order] });
    if (payment && session.payment_status === 'paid') {
      await payment.update({ status: 'succeeded', stripePaymentIntentId: session.payment_intent || null });
      await payment.Order.update({ status: 'confirmed' });
      if (payment.Order.type === 'room') {
        const booking = await Booking.findOne({ where: { OrderId: payment.OrderId } });
        if (booking) await booking.update({ status: 'confirmed' });
      }
      await sendEmail({
        to: payment.Order.customerEmail,
        subject: `${siteName} booking confirmed — ${payment.Order.reference}`,
        text: `Hello ${payment.Order.customerName}, your payment is confirmed. Order reference: ${payment.Order.reference}.`
      });
    }
  }
  if (event.type === 'checkout.session.expired' && session) {
    const payment = await Payment.findOne({ where: { stripeSessionId: session.id }, include: [Order] });
    if (payment && payment.status === 'pending') {
      await payment.update({ status: 'cancelled' });
      await payment.Order.update({ status: 'cancelled' });
      const booking = await Booking.findOne({ where: { OrderId: payment.OrderId } });
      if (booking) await booking.update({ status: 'cancelled' });
    }
  }
  await record.update({ processed: true });
}

module.exports = { bankConfig, bankConfigured, stripeClient, startStripePayment, startBankTransfer, handleStripeEvent };
