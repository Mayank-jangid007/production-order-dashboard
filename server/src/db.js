const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data.db');

let db;

function getDb() {
  if (db) return db;
  db = new Database(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS production_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      status TEXT NOT NULL DEFAULT 'Pending'
        CHECK (status IN ('Pending', 'In Progress', 'Completed', 'Cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_orders_status ON production_orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_product ON production_orders(product_name);
  `);
  seed(db);
  return db;
}

function seed(db) {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount === 0) {
    const bcrypt = require('bcryptjs');
    // demo account, documented in the README
    db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
      .run('admin@sudu.local', bcrypt.hashSync('admin123', 10));
  }
  const orderCount = db.prepare('SELECT COUNT(*) AS c FROM production_orders').get().c;
  if (orderCount === 0) {
    const insert = db.prepare(
      'INSERT INTO production_orders (product_name, quantity, status, created_at) VALUES (?, ?, ?, ?)'
    );
    const rows = [
      ['Steel Gear Assembly', 250, 'Pending', '2026-11-28 09:14:00'],
      ['Aluminium Housing Unit', 120, 'In Progress', '2026-11-29 11:02:00'],
      ['Conveyor Belt Segment', 40, 'Completed', '2026-11-25 08:30:00'],
      ['Hydraulic Pump Kit', 75, 'Pending', '2026-12-01 14:45:00'],
      ['Control Panel Board', 300, 'In Progress', '2026-12-02 10:20:00'],
      ['Steel Gear Assembly', 90, 'Cancelled', '2026-11-20 16:05:00'],
      ['Packaging Crate Set', 500, 'Pending', '2026-12-03 09:00:00'],
    ];
    db.exec('BEGIN');
    try {
      rows.forEach(r => insert.run(...r));
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
}

// used by tests to run against a fresh database
function resetDb() {
  if (db) { db.close(); db = null; }
  if (DB_PATH !== ':memory:' && fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
}

module.exports = { getDb, resetDb };
