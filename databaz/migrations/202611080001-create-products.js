const Sequelize = require('sequelize').DataTypes;

module.exports = {
  async up({ context: q }) {
    await q.createTable('Products', {
      id: { type: Sequelize.STRING(60), primaryKey: true },
      name: { type: Sequelize.STRING(120), allowNull: false },
      price: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'EUR' },
      category: { type: Sequelize.STRING(40), allowNull: false },
      size: { type: Sequelize.STRING(120) },
      active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false }
    });
  },
  async down({ context: q }) {
    await q.dropTable('Products');
  }
};
