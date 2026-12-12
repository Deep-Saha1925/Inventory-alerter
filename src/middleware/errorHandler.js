import logger from '../logger.js';

/** JSON 404 for unknown /api routes. */
export function apiNotFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler. Known errors (AppError, bad JSON, oversized body) get
 * their proper status; anything else is logged and returned as a generic 500
 * so internal details are never leaked to clients.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large' });
  }
  if (err.name === 'AppError') {
    return res.status(err.status).json({ error: err.message });
  }
  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, { message: err.message, stack: err.stack });
  return res.status(500).json({ error: 'Internal server error' });
}
