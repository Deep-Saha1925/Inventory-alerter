import { AppError } from './errors.js';

const MAX_CHANGE = 1_000_000; // sanity cap on a single adjustment
const MAX_NOTE_LENGTH = 500;
const MAX_NAME_LENGTH = 100;
const DEFAULT_LOG_LIMIT = 10;
const MAX_LOG_LIMIT = 50;

/**
 * Validate the body of POST /api/stock-update.
 * Expected: { product_id: int >= 1, change: non-zero int, note?: string }
 * @returns {{productId:number, change:number, note:string|null}}
 * @throws {AppError} 400 listing every problem found
 */
export function validateStockUpdate(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object', 400);
  }

  const { product_id: productId, change, note } = body;
  const problems = [];

  if (!Number.isInteger(productId) || productId < 1) {
    problems.push('product_id must be a positive integer');
  }
  if (!Number.isInteger(change) || change === 0 || Math.abs(change) > MAX_CHANGE) {
    problems.push(`change must be a non-zero integer between -${MAX_CHANGE} and ${MAX_CHANGE}`);
  }
  if (note !== undefined && note !== null) {
    if (typeof note !== 'string') problems.push('note must be a string');
    else if (note.trim().length > MAX_NOTE_LENGTH) problems.push(`note must be at most ${MAX_NOTE_LENGTH} characters`);
  }

  if (problems.length) throw new AppError(problems.join('; '), 400);

  const cleanNote = typeof note === 'string' ? note.trim() : '';
  return { productId, change, note: cleanNote || null };
}

/**
 * Parse the optional ?limit= query value for GET /api/logs.
 * @returns {number} integer in [1, MAX_LOG_LIMIT], default 10
 */
export function parseLogLimit(raw) {
  if (raw === undefined) return DEFAULT_LOG_LIMIT;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > MAX_LOG_LIMIT) {
    throw new AppError(`limit must be an integer between 1 and ${MAX_LOG_LIMIT}`, 400);
  }
  return n;
}

/**
 * Validate the body of POST /api/products.
 * Expected: { product_name: string, stock_count: int >= 0, threshold_limit: int >= 0 }
 * @returns {{product_name:string, stock_count:number, threshold_limit:number}}
 * @throws {AppError} 400 listing every problem found
 */
export function validateNewProduct(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object', 400);
  }

  const { product_name, stock_count, threshold_limit } = body;
  const name = typeof product_name === 'string' ? product_name.trim() : '';
  const problems = [];

  if (name.length < 1 || name.length > MAX_NAME_LENGTH) {
    problems.push(`product_name must be 1-${MAX_NAME_LENGTH} characters`);
  }
  if (!Number.isInteger(stock_count) || stock_count < 0 || stock_count > MAX_CHANGE) {
    problems.push(`stock_count must be an integer between 0 and ${MAX_CHANGE}`);
  }
  if (!Number.isInteger(threshold_limit) || threshold_limit < 0 || threshold_limit > MAX_CHANGE) {
    problems.push(`threshold_limit must be an integer between 0 and ${MAX_CHANGE}`);
  }

  if (problems.length) throw new AppError(problems.join('; '), 400);
  return { product_name: name, stock_count, threshold_limit };
}
