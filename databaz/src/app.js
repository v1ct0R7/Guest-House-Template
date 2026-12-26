const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../../.env.local') });
dotenv.config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');

const app = express();
const origins = require('./config/origins').allowedOrigins();

app.disable('x-powered-by');
// Behind Railway's proxy (and Vercel's /api rewrite) the client IP arrives in X-Forwarded-For.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
app.use(cors({ origin: origins, credentials: true }));
app.use(cookieParser());
app.use('/api/payment/stripe-webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object.' });
  }
  return next();
});
app.use('/api', rateLimit({
  windowMs: Number(process.env.API_RATE_LIMIT_WINDOW_MS || 60000),
  limit: Number(process.env.API_RATE_LIMIT_MAX_REQUESTS || 120),
  skip: () => process.env.NODE_ENV === 'test',
  standardHeaders: 'draft-7',
  legacyHeaders: false
}));

app.get('/api/health', async (_req, res) => {
  const sequelize = require('./config/database');
  try {
    await sequelize.authenticate();
    return res.json({ status: 'ok', services: { api: 'ok', mysql: 'connected' } });
  } catch {
    return res.status(503).json({ status: 'degraded', services: { api: 'ok', mysql: 'disconnected' } });
  }
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/stays').router);
app.use('/api', require('./routes/shop'));
app.use('/api', require('./routes/payments'));
app.use('/api', require('./routes/admin'));

app.use((_req, res) => res.status(404).json({ error: 'Endpoint was not found.' }));
app.use((error, _req, res, _next) => {
  const status = Number(error.status || (error.name === 'SequelizeUniqueConstraintError' ? 409 : 500));
  if (status >= 500) console.error('API error:', error);
  res.status(status).json({
    error: status >= 500 && process.env.NODE_ENV === 'production' ? 'An unexpected server error occurred.' : error.message,
    ...(error.errors ? { details: error.errors.map((item) => item.message) } : {})
  });
});

module.exports = app;
