const { Sequelize } = require('sequelize');

const common = {
  // Explicit require so Vercel's bundler includes the MySQL driver (Sequelize loads it dynamically).
  dialectModule: require('mysql2'),
  logging: process.env.NODE_ENV === 'development' && process.env.DB_LOG === 'true' ? console.log : false,
  pool: { max: process.env.VERCEL ? 3 : 10, min: 0, acquire: 30000, idle: 10000 },
  dialectOptions: process.env.DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: true } } : {}
};

if (process.env.VERCEL) {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Add it in Vercel → Project → Settings → Environment Variables (Production and Preview), then redeploy.');
  }
  let host = '';
  try { host = new URL(process.env.DATABASE_URL).hostname; } catch { /* reported below */ }
  if (!host) throw new Error('DATABASE_URL on Vercel is not a valid mysql:// URL.');
  if (['127.0.0.1', 'localhost', '::1'].includes(host) || host.endsWith('.railway.internal')) {
    throw new Error(`DATABASE_URL points to "${host}", which Vercel cannot reach. Use the public URL of your MySQL (Railway: MYSQL_PUBLIC_URL), then redeploy.`);
  }
  console.log(`Database host: ${host}`);
}

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, { ...common, dialect: 'mysql' })
  : new Sequelize(process.env.DB_NAME || 'guesthouse', process.env.DB_USER || 'guesthouse',
    process.env.DB_PASSWORD || 'local_password', {
      ...common,
      dialect: 'mysql',
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306)
    });

module.exports = sequelize;
