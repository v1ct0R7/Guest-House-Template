require('dotenv').config({ path: process.env.ENV_FILE || require('path').resolve(__dirname, '../../../.env') });
const { sequelize } = require('../models');
const { migrateAndSeed } = require('../bootstrap');

async function main() {
  try {
    await migrateAndSeed();
    console.log('Database migrations and catalog are up to date.');
  } finally {
    await sequelize.close();
  }
}

main().catch((error) => {
  console.error('Migration failed:', error.message);
  process.exitCode = 1;
});
