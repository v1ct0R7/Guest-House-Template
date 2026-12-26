const express = require('express');
const { randomBytes } = require('crypto');
const { Order, Product, sequelize } = require('../models');
const { HttpError, asyncRoute } = require('../utils/errors');
const { requireAdmin, requireGuest } = require('../middleware/auth');

const router = express.Router();
const categories = ['drinks', 'beer-wine', 'snacks', 'ice-cream', 'local'];
const MAX_IMAGE_CHARS = 900 * 1024;
const imagePattern = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
// Lists never load the stored photo bytes; they only learn whether one exists.
const listAttributes = { exclude: ['imageData'], include: [[sequelize.literal('`imageData` IS NOT NULL'), 'hasImage']] };
const productShape = (product) => {
  const { imageData, hasImage, ...data } = product.toJSON();
  const uploaded = Boolean(Number(hasImage)) || Boolean(imageData);
  return {
    ...data,
    price: Number(data.price),
    image: uploaded ? `/api/shop/${encodeURIComponent(data.id)}/image?v=${new Date(data.updatedAt).getTime()}` : data.image || null
  };
};

router.get('/shop', asyncRoute(async (_req, res) => {
  const items = await Product.findAll({ where: { active: true }, attributes: listAttributes, order: [['category', 'ASC'], ['name', 'ASC']] });
  res.json({ items: items.map(productShape) });
}));

router.get('/shop/:id/image', asyncRoute(async (req, res) => {
  const product = await Product.findByPk(req.params.id, { attributes: ['imageData'] });
  const match = product && product.imageData && product.imageData.match(imagePattern);
  if (!match) throw new HttpError(404, 'This product has no photo.');
  res.set('Cache-Control', 'public, max-age=31536000, immutable').type(match[1]).send(Buffer.from(match[2], 'base64'));
}));

router.get('/admin/products', requireAdmin, asyncRoute(async (_req, res) => {
  const items = await Product.findAll({ attributes: listAttributes, order: [['category', 'ASC'], ['name', 'ASC']] });
  res.json({ items: items.map(productShape) });
}));

function validateProduct(body) {
  const name = String(body.name || '').trim();
  const category = String(body.category || '');
  const price = Number(body.price);
  const size = String(body.size || '').trim();
  const image = String(body.image || '').trim();
  if (name.length < 2 || name.length > 120) throw new HttpError(422, 'Product name must be between 2 and 120 characters.');
  if (!categories.includes(category)) throw new HttpError(422, 'Choose a valid product category.');
  if (!Number.isFinite(price) || price < 0 || price > 99999999) throw new HttpError(422, 'Enter a valid product price.');
  if (size.length > 120) throw new HttpError(422, 'Product size must be 120 characters or fewer.');
  if (image && (image.length > 500 || !/^(https:\/\/|\/(?!\/))[^\s"'<>]+$/.test(image))) {
    throw new HttpError(422, 'Product photo must be an https:// link or a /path on this site.');
  }
  const values = { name, category, price: Number(price.toFixed(2)), currency: 'EUR', size: size || null, image: image || null };
  if (body.removeImage === true) values.imageData = null;
  if (body.imageData) {
    const data = String(body.imageData);
    if (data.length > MAX_IMAGE_CHARS || !imagePattern.test(data)) {
      throw new HttpError(422, 'The photo must be a JPEG, PNG or WebP image under 650 KB.');
    }
    values.imageData = data;
  }
  return values;
}

router.post('/admin/products', requireAdmin, asyncRoute(async (req, res) => {
  const values = validateProduct(req.body);
  const baseId = values.name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'product';
  let id = baseId;
  for (let suffix = 2; await Product.findByPk(id); suffix += 1) id = `${baseId.slice(0, 57)}-${suffix}`;
  const product = await Product.create({ id, ...values, active: true });
  res.status(201).json({ item: productShape(product) });
}));

router.put('/admin/products/:id', requireAdmin, asyncRoute(async (req, res) => {
  const product = await Product.findByPk(req.params.id);
  if (!product) throw new HttpError(404, 'Product was not found.');
  const values = validateProduct(req.body);
  await product.update(values);
  res.json({ item: productShape(product) });
}));

router.patch('/admin/products/:id', requireAdmin, asyncRoute(async (req, res) => {
  const product = await Product.findByPk(req.params.id);
  if (!product) throw new HttpError(404, 'Product was not found.');
  if (typeof req.body.active !== 'boolean') throw new HttpError(422, 'Product availability must be true or false.');
  await product.update({ active: req.body.active });
  res.json({ item: productShape(product) });
}));

router.post('/order', requireGuest, asyncRoute(async (req, res) => {
  const customerName = req.user.name;
  const customerEmail = req.user.email;
  const inputItems = Array.isArray(req.body.items) ? req.body.items : [];
  if (!inputItems.length || inputItems.length > 20) throw new HttpError(422, 'Choose at least one shop item.');
  if (inputItems.some((item) => !item || typeof item.id !== 'string')) throw new HttpError(422, 'An item in your order is invalid.');
  const productIds = [...new Set(inputItems.map((item) => item.id))];
  const products = await Product.findAll({ where: { id: productIds, active: true }, attributes: listAttributes });
  const items = inputItems.map(({ id, quantity }) => {
    const item = products.find((entry) => entry.id === id);
    const qty = Number(quantity);
    if (!item || !Number.isInteger(qty) || qty < 1 || qty > 50) throw new HttpError(422, 'An item or quantity in your order is invalid.');
    const snapshot = productShape(item);
    return { ...snapshot, quantity: qty, lineTotal: Number((snapshot.price * qty).toFixed(2)) };
  });
  const total = Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
  const reference = `GH-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  const order = await Order.create({
    reference, type: 'shop', status: 'pending_collection',
    customerName, customerEmail, items, subtotal: total, total, currency: 'EUR', UserId: req.user.id
  });
  res.status(201).json({ orderId: order.reference, status: order.status, total, currency: 'EUR', paymentMethod: 'cash' });
}));

module.exports = router;
