import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import helmet from 'helmet';
import requestLogger from './middleware/requestLogger.js';
import { apiNotFound, errorHandler } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/api.js';
import openapi from './docs/openapi.js';

// ES modules have no __dirname; derive it from the module URL.
const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Build the Express app. Kept separate from server.js so tests can use it
 * with an in-memory database and no open port.
 * @param {ReturnType<import('./db/repository').createRepository>} repo
 */
export function createApp(repo) {
  const app = express();

  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        // Allow plain-http localhost; everything else keeps helmet's strict defaults.
        directives: { 'upgrade-insecure-requests': null },
      },
    })
  );
  app.use(requestLogger);
  app.use(express.json({ limit: '10kb' })); // small cap: payloads here are tiny

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi)); // Swagger UI
  app.use('/api', createApiRouter(repo));
  app.use('/api', apiNotFound);

  app.use(express.static(path.join(__dirname, '..', 'public'))); // frontend (Step 4)

  app.use(errorHandler);
  return app;
}
