const nodemailer = require('nodemailer');
const { siteName } = require('../config/site');

function createTransporter(env = process.env) {
  if (!env.EMAIL_SMTP_HOST) return null;
  return nodemailer.createTransport({
    host: env.EMAIL_SMTP_HOST,
    port: Number(env.EMAIL_SMTP_PORT || 587),
    secure: env.EMAIL_SMTP_SECURE === 'true',
    auth: env.EMAIL_SMTP_USER ? { user: env.EMAIL_SMTP_USER, pass: env.EMAIL_SMTP_PASS } : undefined
  });
}

async function sendEmail({ to, subject, text }, env = process.env) {
  try {
    const transporter = createTransporter(env);
    if (!transporter) return { sent: false, reason: 'SMTP is not configured.' };
    await transporter.sendMail({ from: env.EMAIL_FROM || `${siteName} <noreply@localhost>`, to, subject, text });
    return { sent: true };
  } catch (error) {
    console.warn('Email delivery failed:', error.message);
    return { sent: false, reason: error.message };
  }
}

module.exports = { createTransporter, sendEmail };
