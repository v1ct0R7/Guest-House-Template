const express = require('express');
const { Op } = require('sequelize');
const { randomBytes } = require('crypto');
const { Room, Order } = require('../models');
const { HttpError, asyncRoute } = require('../utils/errors');
const { requireGuest } = require('../middleware/auth');
const { MAX_GUESTS, nightlyRate, rateList } = require('../config/pricing');
const { sendEmail } = require('../services/email');
const { parsePhoneNumberFromString } = require('libphonenumber-js/max');

const router = express.Router();
const dateOnly = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};
function dates(checkIn, checkOut) {
  if (!dateOnly(checkIn) || !dateOnly(checkOut) || checkOut <= checkIn) throw new HttpError(422, 'Check-out must be a valid date after check-in.');
  const nights = Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000);
  if (nights > 60) throw new HttpError(422, 'A stay can be at most 60 nights.');
  return nights;
}
function guestRate(guests) {
  const rate = Number.isInteger(Number(guests)) ? nightlyRate(guests) : null;
  if (!rate) throw new HttpError(422, `Guest count must be between 1 and ${MAX_GUESTS}.`);
  return rate;
}
async function findRoom(roomId, options = {}) {
  const room = await Room.findOne({ where: { id: roomId, active: true }, ...options });
  if (!room) throw new HttpError(404, 'Accommodation was not found.');
  return room;
}
// Only stays the owner has already confirmed block the dates; open requests do not.
async function checkAvailability(roomId, checkIn, checkOut, excludeOrderId, transaction) {
  const where = {
    type: 'room',
    roomId,
    status: 'confirmed',
    checkIn: { [Op.lt]: checkOut },
    checkOut: { [Op.gt]: checkIn }
  };
  if (excludeOrderId) where.id = { [Op.ne]: excludeOrderId };
  return !(await Order.findOne({ where, ...(transaction ? { transaction } : {}) }));
}
const text = (value, max) => String(value ?? '').trim().slice(0, max + 1);

router.get('/rooms', asyncRoute(async (_req, res) => {
  const rooms = await Room.findAll({ where: { active: true }, order: [['price', 'ASC']] });
  res.json({ rooms: rooms.map((room) => ({ ...room.toJSON(), price: Number(room.price) })), rates: rateList(), maxGuests: MAX_GUESTS });
}));

router.get('/availability', asyncRoute(async (req, res) => {
  const { roomId, checkIn, checkOut } = req.query;
  if (typeof roomId !== 'string' || !roomId) throw new HttpError(422, 'A room is required.');
  dates(checkIn, checkOut);
  await findRoom(roomId);
  const available = await checkAvailability(roomId, checkIn, checkOut);
  res.json({ available, roomId, checkIn, checkOut });
}));

router.get('/price', asyncRoute(async (req, res) => {
  const { roomId, checkIn, checkOut, guests = '1' } = req.query;
  if (typeof roomId !== 'string' || !roomId) throw new HttpError(422, 'A room is required.');
  const nights = dates(checkIn, checkOut);
  const rate = guestRate(guests);
  const room = await findRoom(roomId);
  const subtotal = Number((rate * nights).toFixed(2));
  res.json({ subtotal, total: subtotal, currency: room.currency, nights, nightlyRate: rate });
}));

router.post('/book', requireGuest, asyncRoute(async (req, res) => {
  const { roomId, checkIn, checkOut, guests } = req.body;
  if (typeof roomId !== 'string' || !roomId) throw new HttpError(422, 'A room is required.');
  const nights = dates(checkIn, checkOut);
  const rate = guestRate(guests);
  const name = text(req.body.name, 120) || req.user.name;
  const email = req.user.email;
  const parsedPhone = parsePhoneNumberFromString(text(req.body.phone, 40));
  const phone = parsedPhone && parsedPhone.isValid() ? parsedPhone.formatInternational() : '';
  const arrivalTime = text(req.body.arrivalTime, 20);
  const notes = text(req.body.notes, 1000);
  if (name.length < 2 || name.length > 120) throw new HttpError(422, 'Please enter your full name.');
  if (!phone) throw new HttpError(422, 'Please enter a valid phone number, including the country code, so we can contact you.');
  if (arrivalTime.length > 20) throw new HttpError(422, 'Arrival time must be 20 characters or fewer.');
  if (notes.length > 1000) throw new HttpError(422, 'Notes must be 1000 characters or fewer.');
  const { sequelize, Order: OrderModel, Booking: BookingModel } = require('../models');
  const transaction = await sequelize.transaction();
  let order;
  let room;
  const total = Number((rate * nights).toFixed(2));
  try {
    room = await findRoom(roomId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!(await checkAvailability(roomId, checkIn, checkOut, undefined, transaction))) {
      throw new HttpError(409, 'The apartment is already booked for those dates.');
    }
    const reference = `GH-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString('hex').toUpperCase()}`;
    order = await OrderModel.create({
      reference, type: 'room', status: 'pending_approval',
      customerName: name, customerEmail: email, customerPhone: phone, roomId,
      checkIn, checkOut, guests: Number(guests), nights, subtotal: total, total, currency: room.currency,
      arrivalTime: arrivalTime || null, notes: notes || null,
      UserId: req.user.id
    }, { transaction });
    await BookingModel.create({ OrderId: order.id, roomId, status: 'pending_approval' }, { transaction });
    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
  if (process.env.NOTIFY_EMAIL) {
    await sendEmail({
      to: process.env.NOTIFY_EMAIL,
      subject: `Rezervim i ri ${order.reference} — ${name}`,
      text: [
        `Kërkesë e re për rezervim (${order.reference})`,
        `Emri: ${name}`, `Telefoni: ${phone}`, `Email: ${email}`,
        `Datat: ${checkIn} → ${checkOut} (${nights} netë)`, `Persona: ${guests}`,
        `Totali: €${total.toFixed(2)} (€${rate}/natë)`,
        arrivalTime ? `Ora e mbërritjes: ${arrivalTime}` : '', notes ? `Shënime: ${notes}` : '',
        '', 'Prano ose refuzo te paneli i adminit: /admin'
      ].filter((line) => line !== '').join('\n')
    });
  }
  res.status(201).json({
    bookingId: order.reference,
    orderId: order.reference,
    status: order.status,
    total,
    nightlyRate: rate,
    nights,
    currency: room.currency
  });
}));

module.exports = { router, checkAvailability, dates };
