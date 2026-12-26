const Sequelize = require('sequelize').DataTypes;

module.exports = {
  async up({ context: q }) {
    await q.createTable('Rooms', {
      id: { type: Sequelize.STRING(40), primaryKey: true }, name: { type: Sequelize.STRING(120), allowNull: false },
      location: { type: Sequelize.STRING(180), allowNull: false }, description: { type: Sequelize.TEXT, allowNull: false },
      price: { type: Sequelize.DECIMAL(10, 2), allowNull: false }, currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'EUR' },
      capacity: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 2 }, image: { type: Sequelize.STRING(255) },
      active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: { type: Sequelize.DATE, allowNull: false }, updatedAt: { type: Sequelize.DATE, allowNull: false }
    });
    await q.createTable('Users', {
      id: { type: Sequelize.UUID, primaryKey: true }, name: { type: Sequelize.STRING(120), allowNull: false },
      email: { type: Sequelize.STRING(254), allowNull: false, unique: true }, passwordHash: { type: Sequelize.STRING(100), allowNull: false },
      role: { type: Sequelize.ENUM('guest', 'admin'), allowNull: false, defaultValue: 'guest' },
      createdAt: { type: Sequelize.DATE, allowNull: false }, updatedAt: { type: Sequelize.DATE, allowNull: false }
    });
    await q.createTable('Orders', {
      id: { type: Sequelize.UUID, primaryKey: true }, reference: { type: Sequelize.STRING(32), allowNull: false, unique: true },
      type: { type: Sequelize.ENUM('room', 'shop'), allowNull: false },
      status: { type: Sequelize.ENUM('pending_payment', 'pending_bank_transfer', 'paid', 'confirmed', 'cancelled', 'failed'), allowNull: false, defaultValue: 'pending_payment' },
      customerName: { type: Sequelize.STRING(120), allowNull: false }, customerEmail: { type: Sequelize.STRING(254), allowNull: false },
      customerPhone: { type: Sequelize.STRING(40) },
      roomId: { type: Sequelize.STRING(40), references: { model: 'Rooms', key: 'id' } },
      checkIn: { type: Sequelize.DATEONLY }, checkOut: { type: Sequelize.DATEONLY }, guests: { type: Sequelize.INTEGER },
      nights: { type: Sequelize.INTEGER }, items: { type: Sequelize.JSON },
      subtotal: { type: Sequelize.DECIMAL(10, 2), allowNull: false }, total: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'EUR' },
      UserId: { type: Sequelize.UUID, references: { model: 'Users', key: 'id' }, onDelete: 'SET NULL' },
      createdAt: { type: Sequelize.DATE, allowNull: false }, updatedAt: { type: Sequelize.DATE, allowNull: false }
    });
    await q.createTable('Bookings', {
      id: { type: Sequelize.UUID, primaryKey: true },
      status: { type: Sequelize.ENUM('pending_payment', 'pending_bank_transfer', 'confirmed', 'cancelled', 'failed'), allowNull: false, defaultValue: 'pending_payment' },
      OrderId: { type: Sequelize.UUID, allowNull: false, unique: true, references: { model: 'Orders', key: 'id' }, onDelete: 'CASCADE' },
      roomId: { type: Sequelize.STRING(40), allowNull: false, references: { model: 'Rooms', key: 'id' } },
      createdAt: { type: Sequelize.DATE, allowNull: false }, updatedAt: { type: Sequelize.DATE, allowNull: false }
    });
    await q.createTable('Payments', {
      id: { type: Sequelize.UUID, primaryKey: true }, method: { type: Sequelize.ENUM('stripe_card', 'bank_transfer'), allowNull: false },
      status: { type: Sequelize.ENUM('pending', 'processing', 'succeeded', 'failed', 'cancelled'), allowNull: false, defaultValue: 'pending' },
      amount: { type: Sequelize.DECIMAL(10, 2), allowNull: false }, currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'EUR' },
      stripeSessionId: { type: Sequelize.STRING(255), unique: true }, stripePaymentIntentId: { type: Sequelize.STRING(255) },
      bankReference: { type: Sequelize.STRING(80), unique: true }, bankStatus: { type: Sequelize.ENUM('pending', 'confirmed', 'rejected') },
      adminUsername: { type: Sequelize.STRING(120) }, rejectionReason: { type: Sequelize.STRING(500) },
      OrderId: { type: Sequelize.UUID, allowNull: false, references: { model: 'Orders', key: 'id' }, onDelete: 'CASCADE' },
      createdAt: { type: Sequelize.DATE, allowNull: false }, updatedAt: { type: Sequelize.DATE, allowNull: false }
    });
    await q.createTable('PaymentEvents', {
      id: { type: Sequelize.STRING(255), primaryKey: true }, type: { type: Sequelize.STRING(120), allowNull: false },
      processed: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      PaymentId: { type: Sequelize.UUID, references: { model: 'Payments', key: 'id' }, onDelete: 'SET NULL' },
      createdAt: { type: Sequelize.DATE, allowNull: false }, updatedAt: { type: Sequelize.DATE, allowNull: false }
    });
  },
  async down({ context: q }) {
    for (const table of ['PaymentEvents', 'Payments', 'Bookings', 'Orders', 'Users', 'Rooms']) await q.dropTable(table);
  }
};
