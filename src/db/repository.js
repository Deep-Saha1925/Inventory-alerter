import { AppError } from '../errors.js';

/**
 * Data-access layer. All SQL lives here so routes stay thin and testable.
 * @param {import('better-sqlite3').Database} db
 */
export function createRepository(db) {
  const stmts = {
    listProducts: db.prepare(
      'SELECT id, product_name, stock_count, threshold_limit, updated_at FROM products ORDER BY product_name COLLATE NOCASE'
    ),
    getProduct: db.prepare(
      'SELECT id, product_name, stock_count, threshold_limit, updated_at FROM products WHERE id = ?'
    ),
    insertProduct: db.prepare(
      'INSERT INTO products (product_name, stock_count, threshold_limit, updated_at) VALUES (?, ?, ?, ?)'
    ),
    updateStock: db.prepare('UPDATE products SET stock_count = ?, updated_at = ? WHERE id = ?'),
    insertLog: db.prepare(
      `INSERT INTO stock_logs (product_id, change_amount, previous_stock, new_stock, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ),
    recentLogs: db.prepare(
      `SELECT l.id, l.product_id, p.product_name, l.change_amount,
              l.previous_stock, l.new_stock, l.note, l.created_at
         FROM stock_logs l
         JOIN products p ON p.id = l.product_id
        ORDER BY l.created_at DESC, l.id DESC
        LIMIT ?`
    ),
  };

  /** @returns {object[]} all products */
  function listProducts() {
    return stmts.listProducts.all();
  }

  /** @returns {object|undefined} one product or undefined */
  function getProduct(id) {
    return stmts.getProduct.get(id);
  }

  /** Create a product (used for seeding / admin). Throws 409 on duplicate name. */
  function createProduct({ product_name, stock_count, threshold_limit }) {
    try {
      const info = stmts.insertProduct.run(
        product_name,
        stock_count,
        threshold_limit,
        new Date().toISOString()
      );
      return getProduct(info.lastInsertRowid);
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new AppError(`Product "${product_name}" already exists`, 409);
      }
      throw err;
    }
  }

  /**
   * Apply a signed stock change and write an audit log entry atomically.
   * @param {number} productId
   * @param {number} change  signed integer delta (e.g. +5, -1)
   * @param {string|null} note optional free-text note
   * @returns {{product: object, log: object}}
   */
  const applyStockChange = db.transaction((productId, change, note) => {
    const product = stmts.getProduct.get(productId);
    if (!product) throw new AppError(`Product ${productId} not found`, 404);

    const newStock = product.stock_count + change;
    if (newStock < 0) {
      throw new AppError(
        `Insufficient stock: ${product.product_name} has ${product.stock_count}, cannot change by ${change}`,
        422
      );
    }

    const now = new Date().toISOString();
    stmts.updateStock.run(newStock, now, productId);
    const info = stmts.insertLog.run(productId, change, product.stock_count, newStock, note, now);

    return {
      product: stmts.getProduct.get(productId),
      log: { id: Number(info.lastInsertRowid), change_amount: change, previous_stock: product.stock_count, new_stock: newStock, note, created_at: now },
    };
  });

  /** @returns {object[]} most recent stock logs, newest first (default 10) */
  function getRecentLogs(limit = 10) {
    return stmts.recentLogs.all(limit);
  }

  return { listProducts, getProduct, createProduct, applyStockChange, getRecentLogs };
}
