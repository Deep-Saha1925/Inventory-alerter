import { openDatabase } from './db/connection.js';
import { createRepository } from './db/repository.js';
import { createApp } from './app.js';
import logger from './logger.js';

const PORT = Number(process.env.PORT) || 3000;

const db = openDatabase();
const app = createApp(createRepository(db));

const server = app.listen(PORT, () => {
  logger.info(`Inventory Alerter running at http://localhost:${PORT}`);
});

// Close the HTTP server and database cleanly on Ctrl+C / termination.
function shutdown(signal) {
  logger.info(`${signal} received, shutting down`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
