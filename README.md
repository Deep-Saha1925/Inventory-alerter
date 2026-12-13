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
- **Add product** form (in a side panel on the right) and a **Delete** button on every row (asks for confirmation;
  the product's history entries are deleted with it).
- **Swagger UI** for the API at `/api-docs`.

## Tech Stack

| Layer     | Choice                                    |
|-----------|-------------------------------------------|
| Backend   | Node.js 18+ (ES modules) with Express     |
| Frontend  | Vanilla JavaScript + plain CSS            |
| Database  | SQLite (`better-sqlite3`)                 |
| API docs  | Swagger UI (OpenAPI 3)                    |
| Tests     | Node built-in test runner + supertest     |

## Getting Started

### Prerequisites

| Tool    | Version                | Check with   |
|---------|------------------------|--------------|
| Node.js | 18 or newer            | `node -v`    |
| npm     | comes with Node.js     | `npm -v`     |
| Git     | any recent version (only needed for cloning) | `git --version` |

### Option A — Clone the repository

```bash
git clone <repository-url>
cd <cloned-folder-name>
npm install
npm start
```

Replace `<repository-url>` with the repository's URL and `<cloned-folder-name>`
with the folder Git creates (the repository name).

### Option B — From the submitted ZIP

```bash
unzip CandidateName_RollNo_Assignment_110.zip
cd inventory-alerter        # the folder that contains package.json
npm install
npm start
```

(On Windows, right-click the ZIP and choose *Extract All*, then open a terminal in the extracted folder.)

### Open the app

When the terminal prints `Inventory Alerter running at http://localhost:3000`, open:

- **App:** <http://localhost:3000>
- **API docs (Swagger):** <http://localhost:3000/api-docs>

The included `app.db` already holds 6 sample products and 7 stock log entries,
so the dashboard is populated on first run. Stop the server with `Ctrl + C`.

### Other commands

| Command        | What it does                                                         |
|----------------|----------------------------------------------------------------------|
| `npm start`    | Starts the server                                                    |
| `npm run dev`  | Starts the server and restarts it when files change                  |
| `npm test`     | Runs the 26 unit tests (in-memory database, `app.db` is not touched) |
| `npm run seed` | Adds the sample data **through the running app's API** (server must be running) |

### Environment variables (all optional)

| Variable    | Default    | Purpose                                      |
|-------------|------------|----------------------------------------------|
| `PORT`      | `3000`     | HTTP port                                    |
| `DB_PATH`   | `./app.db` | SQLite file location                         |
| `LOG_LEVEL` | `info`     | `debug`, `info`, `warn`, `error` or `silent` |

Setting a variable for one run:

```bash
# Mac / Linux
PORT=3001 npm start

# Windows PowerShell
$env:PORT=3001; npm start

# Windows Command Prompt
set PORT=3001 && npm start
```

### Reset to a fresh database

1. Stop the server (`Ctrl + C`) and delete the `app.db` file.
2. Run `npm start` — an empty `app.db` is created automatically.
3. In a **second terminal**, run `npm run seed` to add the sample data again.

## User Guide

**Reading the dashboard.** Each row shows a product's stock, its threshold and a status.
A row turns **amber** (*Low stock*) when stock is below the threshold and **red**
(*Out of stock*) when stock is 0. Rows with enough stock stay white (*OK*).

**Changing stock.**
1. Click **−** or **+** on a product's row. This selects the product in the *Update stock* form and changes the amount by 1 each click. You can also choose a product from the dropdown and type a number (negative to remove stock, positive to add).
2. Optionally type a **note** (for example "Sold 3 online").
3. Click **Save update**. The table and the history feed refresh automatically.

If a change would take stock below 0, the app shows an error and nothing is saved.

**History feed.** *Recent changes* lists the last 10 stock changes, newest first, with
the change amount, the before/after stock, the note and the time.

**Adding a product.** Use the *Add product* panel on the right: enter a name, the
starting stock and the threshold, then click **Add product**. Names must be unique.

**Deleting a product.** Click **Delete** on its row and confirm. The product **and its
history entries** are permanently removed.

**Trying the API.** Open <http://localhost:3000/api-docs>, pick an endpoint, click
*Try it out*, fill in the example values and click *Execute*.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `npm install` fails or shows engine warnings | Check `node -v`; Node 18 or newer is required. |
| `Cannot find module ...` when starting | Run `npm install` first (the ZIP and the repository do not include `node_modules`). |
| `EADDRINUSE` / port already in use | Another program uses port 3000. Start on another port (see *Environment variables*) or stop the other program. |
| Page loads but the table is empty | The database has no products. Add one in the side panel, or run `npm run seed` while the server is running. |
| `npm run seed` says "fetch failed" | The server is not running. Start it with `npm start` in another terminal first. |
| Seed output says "Skipped: ... already exists" | The sample products are already in the database. This is harmless. |

## Working API Endpoints

Base URL `http://localhost:3000`. All requests and responses are JSON.
Try them interactively at **/api-docs**.

| Method | Endpoint             | Purpose                                              |
|--------|----------------------|------------------------------------------------------|
| GET    | `/api/products`      | List all products                                    |
| POST   | `/api/products`      | Add a product (extra, used for the sample data)      |
| DELETE | `/api/products/:id`  | Delete a product and its stock history (extra)       |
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

### `DELETE /api/products/:id`

Deletes the product and, through `ON DELETE CASCADE`, all of its log entries.
Returns `200` with `{ "deleted": { ...product } }`, `404` if it does not exist,
or `400` if `id` is not a positive integer.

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

`npm test` runs 26 tests covering input validation, the repository (stock
changes, logging, error cases, log ordering/limit) and every API endpoint,
including error responses.

## Assumptions & Notes

- Stock changes are sent as a **signed change** (e.g. `+1`, `-3`), which fits the +/− buttons.
- Stock can never go below 0; such a request is rejected with `422`.
- **Amber** = stock below the product's threshold; **red** = stock is exactly 0.
- The row +/− buttons change the amount in the update form by 1; press **Save update** to apply it and record a note.
- `POST /api/products` and `DELETE /api/products/:id` are extra endpoints (sample data creation and product removal).
- Deleting a product also deletes its history, so the history feed never shows a product that no longer exists.
- The project uses ES modules (`"type": "module"`); relative imports include the `.js` extension.
- Timestamps are stored as ISO-8601 UTC strings and shown in the browser's local time.

## Possible Improvements

Authentication, an edit-product endpoint, soft delete (keeping history), pagination for the history feed,
rate limiting, and email/Slack alerts when stock drops below a threshold.
