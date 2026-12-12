// Fills the database with sample data by calling the running app's API.
// Usage: start the server (npm start), then run: npm run seed

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function post(path, body) {
  const response = await fetch(BASE_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`${path}: ${data.error}`);
  return data;
}

const products = [
  { product_name: 'Wireless Mouse', stock_count: 25, threshold_limit: 10 },
  { product_name: 'USB-C Cable', stock_count: 40, threshold_limit: 15 },
  { product_name: 'Mechanical Keyboard', stock_count: 12, threshold_limit: 8 },
  { product_name: 'HDMI Adapter', stock_count: 9, threshold_limit: 5 },
  { product_name: 'Laptop Stand', stock_count: 7, threshold_limit: 6 },
  { product_name: 'Webcam 1080p', stock_count: 5, threshold_limit: 4 },
];

// [product name, change, note] - leaves some products low and one out of stock
const updates = [
  ['Wireless Mouse', -5, 'Online order batch'],
  ['USB-C Cable', -30, 'Bulk order from office client'],
  ['Mechanical Keyboard', -6, 'Weekend sale'],
  ['Laptop Stand', -2, 'Store pickup'],
  ['Webcam 1080p', -5, 'Sold out after promotion'],
  ['HDMI Adapter', 6, 'Supplier delivery'],
  ['Wireless Mouse', 4, 'Customer return'],
];

const created = {};
for (const product of products) {
  try {
    const saved = await post('/api/products', product);
    created[saved.product_name] = saved.id;
    console.log(`Added ${saved.product_name} (id ${saved.id})`);
  } catch (error) {
    console.log(`Skipped: ${error.message}`);
  }
}

for (const [name, change, note] of updates) {
  if (!created[name]) continue;
  await post('/api/stock-update', { product_id: created[name], change, note });
  console.log(`Updated ${name}: ${change > 0 ? '+' : ''}${change}`);
}
console.log('Done.');
