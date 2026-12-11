import { db } from '../src/lib/db';

const categories = db.listCategories();
const products = db.listProducts();
const pincodes = db.listPincodes();
const slots = db.listSlots();

console.log('Petal & Stem SQLite database initialized and verified:');
console.log(`- Categories: ${categories.length}`);
console.log(`- Products:   ${products.length}`);
console.log(`- Pincodes:   ${pincodes.length}`);
console.log(`- Slots:      ${slots.length}`);
