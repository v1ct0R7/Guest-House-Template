const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { allowedOrigins } = require('../config/origins');

function sessionToken(req) {
  const authorization = (req.get('authorization') || '').match(/^Bearer\s+(.+)$/i);
  return req.cookies?.guest_session || authorization?.[1] || '';
}

function requireTrustedOrigin(req, res, next) {
  if (process.env.NODE_ENV === 'test') return next();
  const origin = req.get('origin');
  const origins = allowedOrigins();
  if (!origin || !origins.includes(origin)) return res.status(403).json({ error: 'This request origin is not allowed.' });
  return next();
}

function requireAdmin(req, res, next) {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Admin sign-in is required.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || '');
    if (payload.role !== 'admin') return res.status(403).json({ error: 'Admin access is required.' });
    req.admin = payload;
    return next();
  } catch {
    return res.status(401).json({ error: 'Your admin session is invalid or expired.' });
  }
}

async function requireGuest(req, res, next) {
  if (process.env.NODE_ENV !== 'test' && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.get('origin');
    const origins = allowedOrigins();
    if (!origin || !origins.includes(origin)) return res.status(403).json({ error: 'This request origin is not allowed.' });
  }
  const token = sessionToken(req);
  if (!token) return res.status(401).json({ error: 'Sign in is required to continue.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || '');
    if (payload.role !== 'guest' || typeof payload.sub !== 'string') {
      return res.status(403).json({ error: 'A guest account is required.' });
    }
    const user = await User.findByPk(payload.sub);
    if (!user || user.role !== 'guest') return res.status(401).json({ error: 'Your guest session is no longer valid.' });
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Your guest session is invalid or expired.' });
    }
    return next(error);
  }
}

module.exports = { requireAdmin, requireGuest, requireTrustedOrigin };
