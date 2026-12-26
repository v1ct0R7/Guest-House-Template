// Vercel entrypoint (service "databaz"). Vercel serves the exported Express app as a
// function; migrations run at build time via `npm run db:migrate` (see vercel.json).
// Locally use `npm start` / `npm run dev` (src/index.js), which listens on PORT.
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
// NODE_ENV is not set as a project variable on Vercel (it would make `npm ci` skip the
// frontend build tools), so the API sets it here: secure cookies, hidden error details.
if (!process.env.NODE_ENV) process.env.NODE_ENV = 'production';
if (!process.env.TRUST_PROXY) process.env.TRUST_PROXY = '1';
const express = require('express');

const server = express();

try {
  require('./bootstrap').assertSecrets();
  server.use(require('./app'));
} catch (error) {
  // A configuration problem (missing env var, unreachable DATABASE_URL, …) would otherwise
  // crash every invocation with an opaque FUNCTION_INVOCATION_FAILED. Report it instead.
  console.error('Databaz API failed to start:', error);
  server.use((_req, res) => res.status(503).json({
    status: 'error',
    error: 'The API could not start. Check the Vercel environment variables.',
    reason: String(error && error.message ? error.message : error).replace(/mysql:\/\/[^@\s]*@/g, 'mysql://***@')
  }));
}

module.exports = server;
