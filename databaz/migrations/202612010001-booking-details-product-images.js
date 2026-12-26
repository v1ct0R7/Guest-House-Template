const Sequelize = require('sequelize').DataTypes;

module.exports = {
  async up({ context: q }) {
    await q.addColumn('Orders', 'arrivalTime', { type: Sequelize.STRING(20), allowNull: true });
    await q.addColumn('Orders', 'notes', { type: Sequelize.TEXT, allowNull: true });
    await q.addColumn('Products', 'image', { type: Sequelize.STRING(500), allowNull: true });
  },
  async down({ context: q }) {
    await q.removeColumn('Products', 'image');
    await q.removeColumn('Orders', 'notes');
    await q.removeColumn('Orders', 'arrivalTime');
  }
};
