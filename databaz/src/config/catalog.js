const { siteName } = require('./site');

const rooms = [
  { id: 'main', name: `${siteName} — Apartment`, location: 'Street name 1, Your City', price: 40, capacity: 6, image: '/Picture/vila/hero.jpg', description: 'A private apartment for up to six guests: two bedrooms, living room with kitchen, bathroom and a private courtyard with parking.' }
];
const shopItems = [
  ['coca-cola', 'Coca-Cola', 1.5, 'drinks', '0.5L'], ['fanta-orange', 'Fanta Orange', 1.5, 'drinks', '0.5L'],
  ['sprite', 'Sprite', 1.5, 'drinks', '0.5L'], ['water', 'Water', 1, 'drinks', '0.5L'],
  ['sparkling-water', 'Sparkling Water', 1.2, 'drinks', '0.5L'], ['red-bull', 'Red Bull', 2.5, 'drinks', '0.25L'],
  ['orange-juice', 'Orange Juice', 2, 'drinks', ''], ['iced-coffee', 'Iced Coffee', 2, 'drinks', ''],
  ['korca-beer', 'Korça Beer', 2, 'beer-wine', ''], ['tirana-beer', 'Tirana Beer', 2.5, 'beer-wine', ''],
  ['heineken', 'Heineken', 2.5, 'beer-wine', ''], ['kallmet-wine', 'Kallmet Red Wine', 12, 'beer-wine', ''],
  ['shesh-white-wine', 'Shesh i Bardhë White Wine', 10, 'beer-wine', ''], ['prosecco', 'Prosecco', 15, 'beer-wine', ''],
  ['rakija', 'Rakija', 8, 'beer-wine', ''], ['milka', 'Milka Chocolate', 2, 'snacks', ''],
  ['snickers', 'Snickers', 1.5, 'snacks', ''], ['twix', 'Twix', 1.5, 'snacks', ''],
  ['mixed-nuts', 'Mixed Nuts', 3, 'snacks', ''], ['pringles', 'Pringles', 3.5, 'snacks', ''],
  ['popcorn', 'Popcorn', 2, 'snacks', ''], ['croissant', 'Croissant', 1.5, 'snacks', ''],
  ['cookies', 'Cookies Pack', 2.5, 'snacks', ''], ['vanilla-ice-cream', 'Vanilla Ice Cream', 2, 'ice-cream', ''],
  ['chocolate-ice-cream', 'Chocolate Ice Cream', 2, 'ice-cream', ''], ['magnum', 'Magnum Classic', 2.5, 'ice-cream', ''],
  ['fruit-sorbet', 'Fruit Sorbet', 2.5, 'ice-cream', ''], ['cornetto', 'Cornetto', 2, 'ice-cream', ''],
  ['albanian-honey', 'Albanian Honey', 8, 'local', '250g - Mountain'], ['olive-oil', 'Olive Oil', 10, 'local', '500ml - Extra Virgin'],
  ['albanian-cheese', 'Albanian Cheese', 5, 'local', '200g - Djathë'], ['mountain-tea', 'Mountain Tea', 4, 'local', '50g - Çaj Mali'],
  ['turkish-delight', 'Turkish Delight', 5, 'local', '200g - Lokum'], ['albanian-coffee', 'Albanian Coffee', 6, 'local', '250g - Ground'],
  ['fig-jam', 'Fig Jam', 5, 'local', '300g - Homemade'], ['roasted-almonds', 'Roasted Almonds', 4, 'local', '150g - Albanian']
].map(([id, name, price, category, size]) => ({ id, name, price, currency: 'EUR', category, size }));

async function ensureRooms(Room) {
  for (const room of rooms) {
    const [entry] = await Room.findOrCreate({
      where: { id: room.id },
      defaults: { ...room, currency: 'EUR', active: true }
    });
    await entry.update({ ...room, currency: 'EUR', active: true });
  }
}

async function ensureShopItems(Product) {
  for (const item of shopItems) {
    await Product.findOrCreate({
      where: { id: item.id },
      defaults: { ...item, active: true }
    });
  }
}

module.exports = { rooms, shopItems, ensureRooms, ensureShopItems };
