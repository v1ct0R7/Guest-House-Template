const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Room = sequelize.define('Room', {
  id: { type: DataTypes.STRING(40), primaryKey: true },
  name: { type: DataTypes.STRING(120), allowNull: false },
  location: { type: DataTypes.STRING(180), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'EUR' },
  capacity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 2 },
  image: { type: DataTypes.STRING(255) },
  active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
});
const Product = sequelize.define('Product', {
  id: { type: DataTypes.STRING(60), primaryKey: true },
  name: { type: DataTypes.STRING(120), allowNull: false },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'EUR' },
  category: { type: DataTypes.STRING(40), allowNull: false },
  size: { type: DataTypes.STRING(120) },
  image: { type: DataTypes.STRING(500) },
  imageData: { type: DataTypes.TEXT('medium') },
  active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
});
const User = sequelize.define('User', {
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  name: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING(100) },
  googleSub: { type: DataTypes.STRING(255), unique: true },
  role: { type: DataTypes.ENUM('guest', 'admin'), allowNull: false, defaultValue: 'guest' }
});
const Order = sequelize.define('Order', {
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  reference: { type: DataTypes.STRING(32), allowNull: false, unique: true },
  type: { type: DataTypes.ENUM('room', 'shop'), allowNull: false },
  status: {
    type: DataTypes.ENUM('pending_payment', 'pending_bank_transfer', 'paid', 'pending_approval', 'pending_collection', 'collected', 'confirmed', 'cancelled', 'failed'),
    allowNull: false, defaultValue: 'pending_approval'
  },
  customerName: { type: DataTypes.STRING(120), allowNull: false },
  customerEmail: { type: DataTypes.STRING(254), allowNull: false },
  customerPhone: { type: DataTypes.STRING(40) },
  arrivalTime: { type: DataTypes.STRING(20) },
  notes: { type: DataTypes.TEXT },
  roomId: { type: DataTypes.STRING(40) },
  checkIn: { type: DataTypes.DATEONLY },
  checkOut: { type: DataTypes.DATEONLY },
  guests: { type: DataTypes.INTEGER },
  nights: { type: DataTypes.INTEGER },
  items: { type: DataTypes.JSON },
  subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'EUR' }
});
const Booking = sequelize.define('Booking', {
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  status: {
    type: DataTypes.ENUM('pending_payment', 'pending_bank_transfer', 'pending_approval', 'confirmed', 'cancelled', 'failed'),
    allowNull: false, defaultValue: 'pending_approval'
  }
});
const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  method: { type: DataTypes.ENUM('stripe_card', 'bank_transfer'), allowNull: false },
  status: {
    type: DataTypes.ENUM('pending', 'processing', 'succeeded', 'failed', 'cancelled'),
    allowNull: false, defaultValue: 'pending'
  },
  amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'EUR' },
  stripeSessionId: { type: DataTypes.STRING(255), unique: true },
  stripePaymentIntentId: { type: DataTypes.STRING(255) },
  bankReference: { type: DataTypes.STRING(80), unique: true },
  bankStatus: { type: DataTypes.ENUM('pending', 'confirmed', 'rejected') },
  adminUsername: { type: DataTypes.STRING(120) },
  rejectionReason: { type: DataTypes.STRING(500) }
});
const PaymentEvent = sequelize.define('PaymentEvent', {
  id: { type: DataTypes.STRING(255), primaryKey: true },
  type: { type: DataTypes.STRING(120), allowNull: false },
  processed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
});

Order.hasOne(Booking, { foreignKey: { allowNull: false }, onDelete: 'CASCADE' });
Booking.belongsTo(Order);
Room.hasMany(Booking, { foreignKey: { name: 'roomId', allowNull: false }, sourceKey: 'id' });
Booking.belongsTo(Room, { foreignKey: { name: 'roomId', allowNull: false }, targetKey: 'id' });
Order.hasMany(Payment, { foreignKey: { allowNull: false }, onDelete: 'CASCADE' });
Payment.belongsTo(Order);
Order.belongsTo(User, { foreignKey: { allowNull: true } });
User.hasMany(Order);
PaymentEvent.belongsTo(Payment, { foreignKey: { allowNull: true } });

module.exports = { sequelize, Room, Product, User, Order, Booking, Payment, PaymentEvent };
