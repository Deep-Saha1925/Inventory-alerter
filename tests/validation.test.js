import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateStockUpdate, validateNewProduct, parseLogLimit } from '../src/validation.js';

test('validateStockUpdate accepts a valid payload and trims the note', () => {
  const result = validateStockUpdate({ product_id: 1, change: -3, note: '  sold  ' });
  assert.deepEqual(result, { productId: 1, change: -3, note: 'sold' });
});

test('validateStockUpdate turns a missing or blank note into null', () => {
  assert.equal(validateStockUpdate({ product_id: 1, change: 2 }).note, null);
  assert.equal(validateStockUpdate({ product_id: 1, change: 2, note: '   ' }).note, null);
});

test('validateStockUpdate rejects bad input', () => {
  const bad = [
    null,
    [],
    {},
    { product_id: 0, change: 1 },
    { product_id: '1', change: 1 },
    { product_id: 1, change: 0 },
    { product_id: 1, change: 1.5 },
    { product_id: 1, change: 2_000_000 },
    { product_id: 1, change: 1, note: 123 },
    { product_id: 1, change: 1, note: 'x'.repeat(501) },
  ];
  for (const body of bad) {
    assert.throws(() => validateStockUpdate(body), { status: 400 }, JSON.stringify(body));
  }
});

test('validateNewProduct accepts a valid payload and trims the name', () => {
  const result = validateNewProduct({ product_name: ' Webcam ', stock_count: 5, threshold_limit: 2 });
  assert.deepEqual(result, { product_name: 'Webcam', stock_count: 5, threshold_limit: 2 });
});

test('validateNewProduct rejects bad input', () => {
  const bad = [
    null,
    {},
    { product_name: '', stock_count: 1, threshold_limit: 1 },
    { product_name: 'A', stock_count: -1, threshold_limit: 1 },
    { product_name: 'A', stock_count: 1, threshold_limit: 'x' },
    { product_name: 'A'.repeat(101), stock_count: 1, threshold_limit: 1 },
  ];
  for (const body of bad) {
    assert.throws(() => validateNewProduct(body), { status: 400 }, JSON.stringify(body));
  }
});

test('parseLogLimit defaults to 10 and enforces 1-50', () => {
  assert.equal(parseLogLimit(undefined), 10);
  assert.equal(parseLogLimit('25'), 25);
  for (const bad of ['0', '51', 'abc', '1.5']) {
    assert.throws(() => parseLogLimit(bad), { status: 400 });
  }
});
