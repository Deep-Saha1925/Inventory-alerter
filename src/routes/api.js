import express from 'express';
import { validateStockUpdate, validateNewProduct, parseLogLimit } from '../validation.js';
import logger from '../logger.js';

/**
 * Build the /api router.
 * @param {ReturnType<import('../db/repository').createRepository>} repo
 */
export function createApiRouter(repo) {
  const router = express.Router();

  // GET /api/products - current inventory for the dashboard
  router.get('/products', (req, res) => {
    res.json(repo.listProducts());
  });

  // POST /api/products - add a new product
  router.post('/products', (req, res) => {
    const product = repo.createProduct(validateNewProduct(req.body));
    logger.info('Product created', { product_id: product.id });
    res.status(201).json(product);
  });

  // POST /api/stock-update - apply a signed stock change (+/-) with an optional note
  router.post('/stock-update', (req, res) => {
    const { productId, change, note } = validateStockUpdate(req.body);
    const result = repo.applyStockChange(productId, change, note);
    logger.info('Stock updated', {
      product_id: productId,
      change,
      new_stock: result.product.stock_count,
    });
    res.json(result);
  });

  // GET /api/logs - most recent stock changes, newest first (default 10)
  router.get('/logs', (req, res) => {
    res.json(repo.getRecentLogs(parseLogLimit(req.query.limit)));
  });

  return router;
}
