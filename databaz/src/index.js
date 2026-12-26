require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const app = require('./app');
const { sequelize } = require('./models');
const { assertSecrets, migrateAndSeed } = require('./bootstrap');
const { siteName } = require('./config/site');

async function start() {
  assertSecrets();
  await migrateAndSeed();
  const server = app.listen(Number(process.env.PORT || 3000), () => {
    console.log(`${siteName} API listening on port ${process.env.PORT || 3000}`);
    console.log(`Card payments: ${process.env.STRIPE_SECRET_KEY ? 'configured' : 'not configured'}`);
    console.log(`SMTP email: ${process.env.EMAIL_SMTP_HOST ? 'configured' : 'not configured (optional)'}`);
  });
  const shutdown = async () => {
    server.close(async () => {
      await sequelize.close();
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

if (require.main === module) {
  start().catch((error) => {
    console.error('Could not start Databaz API:', error.message);
    process.exit(1);
  });
}

module.exports = { start };
