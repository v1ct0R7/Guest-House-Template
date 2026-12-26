const assert = require('node:assert/strict');
const request = require('supertest');
process.env.NODE_ENV = 'test';
const app = require('../src/app');
const { dates } = require('../src/routes/stays');
const { bankConfigured, stripeClient } = require('../src/services/payments');
const { HttpError } = require('../src/utils/errors');
const { Product, User } = require('../src/models');
const { nightlyRate, rateList } = require('../src/config/pricing');

describe('Databaz API and validation', () => {
  it('validates date ranges and calculates nights', () => {
    assert.equal(dates('2026-11-12', '2026-11-15'), 3);
    assert.throws(() => dates('2026-11-15', '2026-11-12'), HttpError);
    assert.throws(() => dates('not-a-date', '2026-11-15'), HttpError);
  });

  it('prices the apartment per night by number of guests (1–6)', () => {
    assert.deepEqual(rateList().map(({ price }) => price), [40, 50, 60, 70, 80, 90]);
    assert.equal(nightlyRate(6), 90);
    assert.equal(nightlyRate(1), 40);
    assert.equal(nightlyRate(7), null);
    assert.equal(nightlyRate(0), null);
  });

  it('validates email syntax strictly', () => {
    const { validEmailSyntax } = require('../src/services/emailCheck');
    assert.equal(validEmailSyntax('guest@example.com'), true);
    assert.equal(validEmailSyntax('guest@example'), false);
    assert.equal(validEmailSyntax('guest@@example.com'), false);
    assert.equal(validEmailSyntax('gu est@example.com'), false);
    assert.equal(validEmailSyntax('guest..x@example.com'), false);
  });

  it('rejects more than six guests in a price quote', async () => {
    const response = await request(app).get('/api/price?roomId=main&checkIn=2026-12-10&checkOut=2026-12-12&guests=7').expect(422);
    assert.match(response.body.error, /between 1 and 6/);
  });

  it('requires all essential bank instructions before enabling transfers', () => {
    assert.equal(bankConfigured({ BANK_ACCOUNT_NAME: 'Vila', BANK_IBAN: 'AL00', BANK_NAME: 'Bank' }), true);
    assert.equal(bankConfigured({ BANK_IBAN: 'AL00' }), false);
  });

  it('does not silently substitute a fake Stripe provider', () => {
    assert.throws(() => stripeClient({}), /Card payments are not configured/);
  });

  it('returns a consistent JSON 404 for unknown endpoints', async () => {
    const response = await request(app).get('/api/not-a-route').expect(404);
    assert.equal(response.body.error, 'Endpoint was not found.');
  });

  it('rejects invalid quote dates without relying on a database connection', async () => {
    const response = await request(app).get('/api/price?roomId=deluxe&checkIn=bad&checkOut=2026-11-15').expect(422);
    assert.match(response.body.error, /valid date/);
  });

  it('requires guest authentication for booking and shop orders', async () => {
    await request(app).post('/api/book').send({ roomId: 'main', checkIn: 'bad', checkOut: 'bad' }).expect(401);
    await request(app).post('/api/order').send({}).expect(401);
    await request(app).post('/api/auth/register').send({ name: 'Guest', email: 'not-an-email', password: 'short' }).expect(422);
    await request(app).get('/api/availability').expect(422);
  });

  it('issues a 24-hour HTTP-only guest cookie used by protected booking routes', async () => {
    const originals = { findOne: User.findOne, create: User.create, findByPk: User.findByPk, jwtSecret: process.env.JWT_SECRET };
    const guest = { id: 'guest-test-id', name: 'Test Guest', email: 'guest@example.com', role: 'guest' };
    process.env.JWT_SECRET = 'test-only-jwt-secret-with-at-least-32-characters';
    User.findOne = async () => null;
    User.create = async () => guest;
    User.findByPk = async () => guest;
    try {
      const response = await request(app).post('/api/auth/register')
        .set('Origin', 'http://localhost:5173')
        .send({ name: guest.name, email: guest.email, password: 'a-safe-test-password' })
        .expect(201);
      const cookie = response.headers['set-cookie'][0];
      assert.match(cookie, /HttpOnly/i);
      assert.match(cookie, /SameSite=Lax/i);
      assert.match(cookie, /Max-Age=86400/i);
      assert.equal(response.body.user.email, guest.email);
      assert.equal(response.body.session, undefined);

      const cookiePair = cookie.split(';')[0];
      await request(app).get('/api/auth/me').set('Cookie', cookiePair)
        .expect(200).expect(({ body }) => assert.equal(body.user.id, guest.id));
      await request(app).post('/api/book').set('Cookie', cookiePair).set('Origin', 'http://localhost:5173')
        .send({ roomId: 'main', checkIn: 'invalid', checkOut: 'invalid' }).expect(422);
      const noPhone = await request(app).post('/api/book').set('Cookie', cookiePair).set('Origin', 'http://localhost:5173')
        .send({ roomId: 'main', checkIn: '2026-12-10', checkOut: '2026-12-12', guests: 2, name: 'Test Guest', phone: '' }).expect(422);
      assert.match(noPhone.body.error, /phone/i);
      const badPhone = await request(app).post('/api/book').set('Cookie', cookiePair).set('Origin', 'http://localhost:5173')
        .send({ roomId: 'main', checkIn: '2026-12-10', checkOut: '2026-12-12', guests: 2, name: 'Test Guest', phone: '+355 12 345' }).expect(422);
      assert.match(badPhone.body.error, /phone/i);
    } finally {
      User.findOne = originals.findOne;
      User.create = originals.create;
      User.findByPk = originals.findByPk;
      if (originals.jwtSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = originals.jwtSecret;
    }
  });

  it('requires an admin session on private operations', async () => {
    await request(app).get('/api/admin/dashboard').expect(401);
    await request(app).get('/api/admin/products').expect(401);
  });

  it('returns an empty public shop catalog when no products are active', async () => {
    const originalFindAll = Product.findAll;
    Product.findAll = async () => [];
    try {
      const response = await request(app).get('/api/shop').expect(200);
      assert.deepEqual(response.body, { items: [] });
    } finally {
      Product.findAll = originalFindAll;
    }
  });

  it('mounts and answers every documented API endpoint', async () => {
    const calls = [
      () => request(app).get('/api/health'),
      () => request(app).post('/api/auth/register').send({}),
      () => request(app).post('/api/auth/login').send({}),
      () => request(app).get('/api/auth/me'),
      () => request(app).post('/api/auth/logout').send({}),
      () => request(app).post('/api/auth/google').send({}),
      () => request(app).post('/api/auth/admin/login').send({}),
      () => request(app).get('/api/rooms'),
      () => request(app).get('/api/availability'),
      () => request(app).get('/api/price'),
      () => request(app).post('/api/book').send({}),
      () => request(app).post('/api/order').send({}),
      () => request(app).get('/api/bookings'),
      () => request(app).post('/api/bookings/smoke-test/status').send({}),
      () => request(app).post('/api/admin/orders/GH-SMOKE-MISSING/status').send({}),
      () => request(app).post('/api/payment/create-checkout').send({ orderId: 'GH-SMOKE-MISSING' }),
      () => request(app).post('/api/payment/create-bank-transfer').send({ orderId: 'GH-SMOKE-MISSING' }),
      () => request(app).post('/api/payment/cancel-checkout').send({ orderId: 'GH-SMOKE-MISSING' }),
      () => request(app).get('/api/payment/status/GH-SMOKE-MISSING'),
      () => request(app).post('/api/payment/verify-session').send({}),
      () => request(app).post('/api/payment/stripe-webhook')
        .set('Content-Type', 'application/json').send('{}'),
      () => request(app).get('/api/admin/dashboard'),
      () => request(app).get('/api/admin/orders'),
      () => request(app).get('/api/admin/products'),
      () => request(app).get('/api/payment/admin/pending-transfers'),
      () => request(app).post('/api/payment/admin/confirm-bank-transfer').send({}),
      () => request(app).post('/api/payment/admin/reject-bank-transfer').send({}),
      () => request(app).get('/api/payment/history/GH-SMOKE-MISSING')
    ];

    const responses = await Promise.all(calls.map((call) => call()));
    assert.equal(responses.length, 28);
    for (const response of responses) {
      assert.notEqual(response.body.error, 'Endpoint was not found.');
    }
  });
});
