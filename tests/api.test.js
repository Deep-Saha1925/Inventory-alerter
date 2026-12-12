import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { openDatabase } from '../src/db/connection.js';
import { createRepository } from '../src/db/repository.js';
import { createApp } from '../src/app.js';

process.env.LOG_LEVEL = 'silent'; // keep test output clean

// Fresh app + in-memory database with one product for every test.
function setup() {
  const repo = createRepository(openDatabase(':memory:'));
  const product = repo.createProduct({ product_name: 'Widget', stock_count: 10, threshold_limit: 5 });
  return { app: createApp(repo), product };
}

test('GET /api/products returns the products', async () => {
  const { app } = setup();
  const res = await request(app).get('/api/products');
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  assert.equal(res.body[0].product_name, 'Widget');
});

test('POST /api/products creates a product (201) and rejects duplicates (409)', async () => {
  const { app } = setup();
  const body = { product_name: 'Webcam', stock_count: 4, threshold_limit: 2 };

  const created = await request(app).post('/api/products').send(body);
  assert.equal(created.status, 201);
  assert.equal(created.body.product_name, 'Webcam');

  const duplicate = await request(app).post('/api/products').send(body);
  assert.equal(duplicate.status, 409);
});

test('POST /api/products rejects invalid input with 400', async () => {
  const { app } = setup();
  const res = await request(app).post('/api/products').send({ product_name: '', stock_count: -1 });
  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('POST /api/stock-update changes stock and shows up in /api/logs', async () => {
  const { app, product } = setup();

  const update = await request(app)
    .post('/api/stock-update')
    .send({ product_id: product.id, change: -4, note: 'Sold 4' });
  assert.equal(update.status, 200);
  assert.equal(update.body.product.stock_count, 6);

  const logs = await request(app).get('/api/logs');
  assert.equal(logs.status, 200);
  assert.equal(logs.body.length, 1);
  assert.equal(logs.body[0].note, 'Sold 4');
});

test('POST /api/stock-update error cases', async () => {
  const { app, product } = setup();

  const invalid = await request(app).post('/api/stock-update').send({ product_id: product.id, change: 0 });
  assert.equal(invalid.status, 400);

  const missing = await request(app).post('/api/stock-update').send({ product_id: 999, change: 1 });
  assert.equal(missing.status, 404);

  const tooMuch = await request(app).post('/api/stock-update').send({ product_id: product.id, change: -50 });
  assert.equal(tooMuch.status, 422);

  const badJson = await request(app)
    .post('/api/stock-update')
    .set('Content-Type', 'application/json')
    .send('{not json');
  assert.equal(badJson.status, 400);
});

test('GET /api/logs returns at most 10 entries, newest first', async () => {
  const { app, product } = setup();
  for (let i = 1; i <= 12; i++) {
    await request(app).post('/api/stock-update').send({ product_id: product.id, change: 1, note: `n${i}` });
  }
  const res = await request(app).get('/api/logs');
  assert.equal(res.body.length, 10);
  assert.equal(res.body[0].note, 'n12');
});

test('GET /api/logs rejects an invalid limit', async () => {
  const { app } = setup();
  const res = await request(app).get('/api/logs?limit=500');
  assert.equal(res.status, 400);
});

test('unknown /api route returns a JSON 404', async () => {
  const { app } = setup();
  const res = await request(app).get('/api/nope');
  assert.equal(res.status, 404);
  assert.ok(res.body.error);
});

test('Swagger UI is served at /api-docs/', async () => {
  const { app } = setup();
  const res = await request(app).get('/api-docs/');
  assert.equal(res.status, 200);
  assert.match(res.text, /swagger/i);
});
