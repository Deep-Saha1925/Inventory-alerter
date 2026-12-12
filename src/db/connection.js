import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

// ES modules have no __dirname; derive it from the module URL.
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const DEFAULT_DB_PATH = path.join(__dirname, '..', '..', 'app.db');

/**
 * Open (and initialise) a SQLite database.
 * @param {string} [dbPath] File path, or ':memory:' (used by tests).
 *                          Defaults to DB_PATH env var, then ./app.db.
 * @returns {import('better-sqlite3').Database}
 */
export function openDatabase(dbPath = process.env.DB_PATH || DEFAULT_DB_PATH) {
  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON'); // enforce FK constraints (off by default in SQLite)
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  return db;
}
