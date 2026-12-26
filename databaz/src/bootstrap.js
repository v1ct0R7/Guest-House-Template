const path = require('path');
const { Umzug, SequelizeStorage } = require('umzug');
const { sequelize, Room, Product } = require('./models');
const { ensureRooms, ensureShopItems } = require('./config/catalog');

function assertSecrets() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || secret === 'replace-with-a-long-random-secret') {
    throw new Error('Set JWT_SECRET to a unique random value of at least 32 characters before starting the API.');
  }
}

// Applies pending migrations and makes sure the room/shop catalog exists (idempotent).
async function migrateAndSeed() {
  await sequelize.authenticate();
  const migrator = new Umzug({
    migrations: { glob: path.join(__dirname, '../migrations/*.js') },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: console
  });
  await migrator.up();
  await ensureRooms(Room);
  await ensureShopItems(Product);
}

module.exports = { assertSecrets, migrateAndSeed };
