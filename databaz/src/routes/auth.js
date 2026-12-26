const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { timingSafeEqual } = require('crypto');
const rateLimit = require('express-rate-limit');
const { OAuth2Client } = require('google-auth-library');
const { Op } = require('sequelize');
const { User } = require('../models');
const { HttpError, asyncRoute } = require('../utils/errors');
const { requireGuest, requireTrustedOrigin } = require('../middleware/auth');
const { validEmailSyntax, domainAcceptsMail } = require('../services/emailCheck');

const router = express.Router();
const googleClient = new OAuth2Client();
const guestAuthLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skip: () => process.env.NODE_ENV === 'test',
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Please wait before trying again.' }
});
const adminAuthLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skip: () => process.env.NODE_ENV === 'test',
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many admin sign-in attempts. Please wait before trying again.' }
});
const secret = () => {
  if (!process.env.JWT_SECRET) throw new HttpError(503, 'Guest sign-in is unavailable because JWT_SECRET is not configured.');
  return process.env.JWT_SECRET;
};
const safeEqual = (a, b) => {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length === right.length && timingSafeEqual(left, right);
};
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email });
const issueSession = (user) => jwt.sign({ sub: user.id, role: user.role }, secret(), { expiresIn: '24h' });
const sessionCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/api',
  maxAge: 24 * 60 * 60 * 1000
};
const signIn = (res, user, status = 200) => res.status(status)
  .cookie('guest_session', issueSession(user), sessionCookie)
  .json({ user: publicUser(user) });

router.post('/register', requireTrustedOrigin, guestAuthLimit, asyncRoute(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (name.length < 2 || name.length > 120) throw new HttpError(422, 'Please enter your name.');
  if (!validEmailSyntax(email)) throw new HttpError(422, 'Please enter a valid email address.');
  if (password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new HttpError(422, 'The password must have at least 12 characters (maximum 72 bytes).');
  }
  if (!(await domainAcceptsMail(email))) {
    throw new HttpError(422, 'This email address cannot receive mail. Please check it for typos.');
  }
  if (await User.findOne({ where: { email } })) throw new HttpError(409, 'An account already exists for this email.');
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  return signIn(res, user, 201);
}));

router.post('/login', requireTrustedOrigin, guestAuthLimit, asyncRoute(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = await User.findOne({ where: { email } });
  if (!user || user.role !== 'guest' || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  return signIn(res, user);
}));

router.post('/google', requireTrustedOrigin, guestAuthLimit, asyncRoute(async (req, res) => {
  const credential = String(req.body.credential || '');
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new HttpError(503, 'Google sign-in is not configured yet.');
  if (!credential || credential.length > 10000) throw new HttpError(422, 'A valid Google credential is required.');
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
    payload = ticket.getPayload();
  } catch {
    throw new HttpError(401, 'Google sign-in could not verify your account.');
  }
  const now = Math.floor(Date.now() / 1000);
  if (!payload?.sub || !payload.email || payload.email_verified !== true ||
      typeof payload.iat !== 'number' || payload.iat > now + 60 || now - payload.iat > 10 * 60) {
    throw new HttpError(401, 'Use a Google account with a verified email address.');
  }
  const email = payload.email.trim().toLowerCase();
  let user = await User.findOne({ where: { [Op.or]: [{ googleSub: payload.sub }, { email }] } });
  if (user && user.role !== 'guest') throw new HttpError(409, 'This email cannot be used for a guest account.');
  if (user?.googleSub && user.googleSub !== payload.sub) throw new HttpError(409, 'This email is already linked to another Google account.');
  if (!user) {
    user = await User.create({
      name: String(payload.name || email).slice(0, 120),
      email,
      passwordHash: null,
      googleSub: payload.sub
    });
  } else if (!user.googleSub) {
    await user.update({ googleSub: payload.sub });
  }
  return signIn(res, user);
}));

router.get('/me', require('../middleware/auth').requireGuest, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.post('/logout', requireTrustedOrigin, (_req, res) => {
  res.clearCookie('guest_session', { ...sessionCookie, maxAge: undefined });
  res.status(204).end();
});

router.post('/admin/login', requireTrustedOrigin, adminAuthLimit, (req, res, next) => {
  const username = String(req.body.username || '');
  const password = String(req.body.password || '');
  if (!process.env.ADMIN_USER || !process.env.ADMIN_PASS ||
      !safeEqual(username, process.env.ADMIN_USER) || !safeEqual(password, process.env.ADMIN_PASS)) {
    return next(new HttpError(401, 'Admin username or password is incorrect.'));
  }
  return res.json({
    user: { name: process.env.ADMIN_USER, role: 'admin' },
    session: jwt.sign({ sub: 'configured-admin', role: 'admin', name: process.env.ADMIN_USER }, secret(), { expiresIn: '8h' })
  });
});

module.exports = router;
