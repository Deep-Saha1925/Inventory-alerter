-- Schema for the Inventory Threshold Alerter.
-- Idempotent: safe to run on every startup.

CREATE TABLE IF NOT EXISTS products (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  product_name    TEXT    NOT NULL UNIQUE CHECK (length(trim(product_name)) > 0),
  stock_count     INTEGER NOT NULL CHECK (stock_count >= 0),
  threshold_limit INTEGER NOT NULL CHECK (threshold_limit >= 0),
  updated_at      TEXT    NOT NULL  -- ISO-8601 UTC timestamp
);

-- Audit trail of every stock change; powers GET /api/logs.
CREATE TABLE IF NOT EXISTS stock_logs (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id     INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  change_amount  INTEGER NOT NULL,   -- signed delta (+5, -2, ...)
  previous_stock INTEGER NOT NULL,
  new_stock      INTEGER NOT NULL,
  note           TEXT,
  created_at     TEXT    NOT NULL    -- ISO-8601 UTC timestamp
);

CREATE INDEX IF NOT EXISTS idx_stock_logs_created_at ON stock_logs (created_at DESC, id DESC);
