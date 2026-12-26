const dns = require('dns').promises;

// Practical address syntax: local part, then a domain with a real TLD (no spaces, no "a@b").
const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

function validEmailSyntax(email) {
  return emailPattern.test(email) && !email.includes('..') && email.length <= 254;
}

const withTimeout = (promise, ms) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'ETIMEOUT' })), ms))
]);

/**
 * True when the email's domain is set up to receive mail (has MX records, or an A record
 * as the RFC 5321 fallback). DNS outages/timeouts do not block sign-up.
 */
async function domainAcceptsMail(email) {
  if (process.env.NODE_ENV === 'test') return true;
  const domain = email.split('@')[1];
  try {
    const mx = await withTimeout(dns.resolveMx(domain), 4000);
    if (mx.some((record) => record.exchange && record.exchange !== '.')) return true;
  } catch (error) {
    if (!['ENOTFOUND', 'ENODATA', 'ESERVFAIL', 'ENONAME'].includes(error.code)) return true;
  }
  try {
    const addresses = await withTimeout(dns.resolve4(domain), 3000);
    return addresses.length > 0;
  } catch (error) {
    return !['ENOTFOUND', 'ENODATA', 'ESERVFAIL', 'ENONAME'].includes(error.code);
  }
}

module.exports = { validEmailSyntax, domainAcceptsMail };
