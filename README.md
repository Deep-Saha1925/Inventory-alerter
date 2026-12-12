# Inventory Threshold Alerter

**Assignment ID: 110** — The Inventory Threshold Alerter (Retail / E-commerce)

A single-page web app that tracks product inventory, highlights products whose
stock has fallen below their threshold, and records every stock adjustment in
a history feed.

## Features

- **Dashboard table** of all products. A row turns **amber** when
  `stock_count < threshold_limit` and **red** when stock is `0`. A text status
  (OK / Low stock / Out of stock) is also shown, so colour is not the only signal.
- **Quick − / + buttons** on every row, plus a **stock update form** where you pick
  the product, set the change amount and save it with an optional **note**.
- **History feed** showing the 10 most recent changes (newest first). It
  refreshes automatically after every save.
- **Add product** form.
- **Swagger UI** for the API at `/api-docs`.

## Tech Stack

| Layer     | Choice                                    |
|-----------|-------------------------------------------|
| Backend   | Node.js 18+ (ES modules) with Express     |
| Frontend  | Vanilla JavaScript + plain CSS            |
| Database  | SQLite (`better-sqlite3`)                 |
| API docs  | Swagger UI (OpenAPI 3)                    |
| Tests     | Node built-in test runner + supertest     |

## Setup & Run

Requires **Node.js 18 or newer**.

```bash
npm install
npm start
```

Then open:

- App: <http://localhost:3000>
- API docs (Swagger): <http://localhost:3000/api-docs>

The included `app.db` already holds 6 sample products and 7 stock log entries,
so the dashboard is populated on first run.

### Other commands

| Command        | What it does                                                         |
|----------------|----------------------------------------------------------------------|
| `npm test`     | Runs the unit tests (in-memory database, `app.db` is not touched)    |
| `npm run dev`  | Starts the server and restarts on file changes                       |
| `npm run seed` | Adds the sample data **through the running app's API** (server must be running) |

To start from an empty database: stop the server, delete `app.db`, run
`npm start` (a fresh `app.db` is created), then `npm run seed` in a second terminal.

### Environment variables (all optional)

| Variable    | Default    | Purpose                                      |
|-------------|------------|----------------------------------------------|
| `PORT`      | `3000`     | HTTP port                                    |
| `DB_PATH`   | `./app.db` | SQLite file location                         |
| `LOG_LEVEL` | `info`     | `debug`, `info`, `warn`, `error` or `silent` |

## Working API Endpoints

Base URL `http://localhost:3000`. All requests and responses are JSON.
Try them interactively at **/api-docs**.

| Method | Endpoint             | Purpose                                              |
|--------|----------------------|------------------------------------------------------|
| GET    | `/api/products`      | List all products                                    |
| POST   | `/api/products`      | Add a product (extra, used for the sample data)      |
| POST   | `/api/stock-update`  | Change a product's stock (+/−) and log it            |
| GET    | `/api/logs`          | Last 10 stock changes, newest first (`?limit=1-50`)  |

### `GET /api/products`

```json
[{ "id": 1, "product_name": "Wireless Mouse", "stock_count": 24,
   "threshold_limit": 10, "updated_at": "2026-12-12T16:35:10.123Z" }]
```

### `POST /api/products`

| Field             | Type    | Rules                    |
|-------------------|---------|--------------------------|
| `product_name`    | string  | required, 1–100 chars, unique |
| `stock_count`     | integer | required, 0–1,000,000    |
| `threshold_limit` | integer | required, 0–1,000,000    |

Returns `201` with the created product, or `409` if the name already exists.

### `POST /api/stock-update`

| Field        | Type    | Rules                                  |
|--------------|---------|----------------------------------------|
| `product_id` | integer | required, >= 1                         |
| `change`     | integer | required, not 0, between −1,000,000 and 1,000,000 |
| `note`       | string  | optional, max 500 characters           |

```bash
curl -X POST http://localhost:3000/api/stock-update \
  -H "Content-Type: application/json" \
  -d '{"product_id":1,"change":-3,"note":"Sold 3 online"}'
```

Returns `200` with the updated `product` and the new `log` entry.

### `GET /api/logs`

```json
[{ "id": 7, "product_id": 1, "product_name": "Wireless Mouse",
   "change_amount": 4, "previous_stock": 20, "new_stock": 24,
   "note": "Customer return", "created_at": "2026-12-12T16:35:10.200Z" }]
```

### Errors

Every error has the form `{ "error": "message" }`.

| Status | When                                                  |
|--------|-------------------------------------------------------|
| 400    | Invalid input or malformed JSON                       |
| 404    | Unknown product or unknown `/api/...` route           |
| 409    | Product name already exists                           |
| 413    | Request body larger than 10 KB                        |
| 422    | The change would make stock negative                  |
| 500    | Unexpected server error (details logged, never returned) |

## Database Design

**`products`** — `id` (PK), `product_name` (unique), `stock_count` (>= 0),
`threshold_limit` (>= 0), `updated_at` (ISO-8601 UTC).

**`stock_logs`** — `id` (PK), `product_id` (FK → products), `change_amount`
(signed), `previous_stock`, `new_stock`, `note`, `created_at`. This table
feeds the history view. A stock update and its log row are written in one
transaction, so they can never get out of sync.

## Project Structure

```
.
├── src/
│   ├── server.js             # entry point (starts HTTP server)
│   ├── app.js                # Express app (middleware + routes)
│   ├── logger.js             # leveled logger
│   ├── validation.js         # request validation
│   ├── errors.js             # AppError (HTTP-aware errors)
│   ├── db/
│   │   ├── schema.sql        # table definitions
│   │   ├── connection.js     # opens app.db, applies schema
│   │   └── repository.js     # all SQL / data access
│   ├── docs/openapi.js       # OpenAPI spec for Swagger UI
│   ├── middleware/
│   │   ├── requestLogger.js  # logs every request
│   │   └── errorHandler.js   # API 404 + central error handler
│   └── routes/api.js         # the API endpoints
├── public/                   # frontend: index.html, styles.css, app.js
├── scripts/seed.js           # sample data via the API
├── tests/                    # validation, repository and API tests
├── app.db                    # pre-populated SQLite database
└── package.json
```

## Security & Reliability

- `helmet` sets secure headers (CSP, `X-Content-Type-Options`, …); `X-Powered-By` is off.
- All input is validated on the server; SQL uses prepared statements (no SQL injection).
- The UI writes user text with `textContent`, never `innerHTML` (no XSS).
- JSON body limited to 10 KB.
- Internal errors never leak stack traces to clients.
- Every request and stock change is logged.

## Tests

`npm test` runs 21 tests covering input validation, the repository (stock
changes, logging, error cases, log ordering/limit) and every API endpoint,
including error responses.

## Assumptions & Notes

- Stock changes are sent as a **signed change** (e.g. `+1`, `-3`), which fits the +/− buttons.
- Stock can never go below 0; such a request is rejected with `422`.
- **Amber** = stock below the product's threshold; **red** = stock is exactly 0.
- The row +/− buttons change the amount in the update form by 1; press **Save update** to apply it and record a note.
- `POST /api/products` is an extra endpoint, added so sample data can be created through the application.
- The project uses ES modules (`"type": "module"`); relative imports include the `.js` extension.
- Timestamps are stored as ISO-8601 UTC strings and shown in the browser's local time.

## Possible Improvements

Authentication, edit/delete product endpoints, pagination for the history feed,
rate limiting, and email/Slack alerts when stock drops below a threshold.
