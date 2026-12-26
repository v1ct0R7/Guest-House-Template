const Sequelize = require('sequelize').DataTypes;

module.exports = {
  async up({ context: q }) {
    await q.addColumn('Products', 'imageData', { type: Sequelize.TEXT('medium'), allowNull: true });
  },
  async down({ context: q }) {
    await q.removeColumn('Products', 'imageData');
  }
};
