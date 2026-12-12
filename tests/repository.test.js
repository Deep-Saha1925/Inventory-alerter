import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../src/db/connection.js';
import { createRepository } from '../src/db/repository.js';

// Each test gets a fresh in-memory database.
function setup() {
  const repo = createRepository(openDatabase(':memory:'));
  const product = repo.createProduct({ product_name: 'Widget', stock_count: 10, threshold_limit: 5 });
  return { repo, product };
}

test('createProduct stores a product and listProducts returns it', () => {
  const { repo, product } = setup();
  assert.equal(product.product_name, 'Widget');
  assert.equal(product.stock_count, 10);
  assert.equal(repo.listProducts().length, 1);
});

test('createProduct rejects a duplicate name with 409', () => {
  const { repo } = setup();
  assert.throws(
    () => repo.createProduct({ product_name: 'Widget', stock_count: 1, threshold_limit: 1 }),
    { status: 409 }
  );
});

test('applyStockChange updates stock and writes a log entry', () => {
  const { repo, product } = setup();
  const result = repo.applyStockChange(product.id, -3, 'sold 3');

  assert.equal(result.product.stock_count, 7);
  assert.equal(result.log.previous_stock, 10);
  assert.equal(result.log.new_stock, 7);

  const logs = repo.getRecentLogs();
  assert.equal(logs.length, 1);
  assert.equal(logs[0].note, 'sold 3');
  assert.equal(logs[0].product_name, 'Widget');
});

test('applyStockChange rejects negative stock and changes nothing', () => {
  const { repo, product } = setup();
  assert.throws(() => repo.applyStockChange(product.id, -11, null), { status: 422 });
  assert.equal(repo.getProduct(product.id).stock_count, 10);
  assert.equal(repo.getRecentLogs().length, 0);
});

test('applyStockChange returns 404 for an unknown product', () => {
  const { repo } = setup();
  assert.throws(() => repo.applyStockChange(999, 1, null), { status: 404 });
});

test('getRecentLogs returns newest first and respects the limit', () => {
  const { repo, product } = setup();
  for (let i = 1; i <= 12; i++) repo.applyStockChange(product.id, 1, `change ${i}`);

  const logs = repo.getRecentLogs(10);
  assert.equal(logs.length, 10);
  assert.equal(logs[0].note, 'change 12'); // newest first
  assert.equal(logs[9].note, 'change 3');
});
