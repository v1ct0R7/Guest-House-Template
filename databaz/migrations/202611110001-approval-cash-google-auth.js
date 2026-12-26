const Sequelize = require('sequelize').DataTypes;
const { Op } = require('sequelize');

module.exports = {
  async up({ context: q }) {
    await q.changeColumn('Users', 'passwordHash', { type: Sequelize.STRING(100), allowNull: true });
    await q.addColumn('Users', 'googleSub', { type: Sequelize.STRING(255), allowNull: true });
    await q.addIndex('Users', ['googleSub'], { unique: true, name: 'users_google_sub_unique' });
    await q.changeColumn('Orders', 'status', {
      type: Sequelize.ENUM('pending_payment', 'pending_bank_transfer', 'paid', 'pending_approval', 'pending_collection', 'collected', 'confirmed', 'cancelled', 'failed'),
      allowNull: false,
      defaultValue: 'pending_approval'
    });
    await q.changeColumn('Bookings', 'status', {
      type: Sequelize.ENUM('pending_payment', 'pending_bank_transfer', 'pending_approval', 'confirmed', 'cancelled', 'failed'),
      allowNull: false,
      defaultValue: 'pending_approval'
    });
    await q.bulkUpdate('Orders', { status: 'pending_approval' }, {
      type: 'room',
      status: { [Op.in]: ['pending_payment', 'pending_bank_transfer'] }
    });
    await q.bulkUpdate('Bookings', { status: 'pending_approval' }, {
      status: { [Op.in]: ['pending_payment', 'pending_bank_transfer'] }
    });
    await q.bulkUpdate('Orders', { status: 'pending_collection' }, {
      type: 'shop',
      status: { [Op.in]: ['pending_payment', 'pending_bank_transfer'] }
    });
    await q.bulkUpdate('Rooms', {
      name: 'Entire Home',
      location: 'Your City',
      description: 'A private home for up to five guests. Send a reservation request and our team will confirm availability.',
      capacity: 5,
      active: true
    }, { id: 'main' });
    await q.bulkUpdate('Rooms', { active: false }, { id: { [Op.ne]: 'main' } });
  },
  async down({ context: q }) {
    const [passwordlessUsers] = await q.sequelize.query('SELECT COUNT(*) AS count FROM Users WHERE passwordHash IS NULL');
    if (Number(passwordlessUsers[0].count) > 0) {
      throw new Error('Cannot remove Google login while passwordless Google accounts exist.');
    }
    await q.bulkUpdate('Orders', { status: 'pending_payment' }, { type: 'room', status: 'pending_approval' });
    await q.bulkUpdate('Bookings', { status: 'pending_payment' }, { status: 'pending_approval' });
    await q.bulkUpdate('Orders', { status: 'pending_payment' }, { type: 'shop', status: 'pending_collection' });
    await q.bulkUpdate('Orders', { status: 'paid' }, { status: 'collected' });
    await q.changeColumn('Orders', 'status', {
      type: Sequelize.ENUM('pending_payment', 'pending_bank_transfer', 'paid', 'confirmed', 'cancelled', 'failed'),
      allowNull: false,
      defaultValue: 'pending_payment'
    });
    await q.changeColumn('Bookings', 'status', {
      type: Sequelize.ENUM('pending_payment', 'pending_bank_transfer', 'confirmed', 'cancelled', 'failed'),
      allowNull: false,
      defaultValue: 'pending_payment'
    });
    await q.removeIndex('Users', 'users_google_sub_unique');
    await q.removeColumn('Users', 'googleSub');
    await q.changeColumn('Users', 'passwordHash', { type: Sequelize.STRING(100), allowNull: false });
  }
};
