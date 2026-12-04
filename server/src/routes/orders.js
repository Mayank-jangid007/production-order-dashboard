const express = require('express');
const { getDb } = require('../db');
const { validateOrderBody } = require('../lib/validate');
const { priorityScore, priorityLabel } = require('../lib/priority');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function withPriority(row) {
  const score = priorityScore(row);
  return { ...row, priorityScore: score, priority: priorityLabel(score) };
}

// GET /api/orders?search=&status=&sort=&page=1&limit=20
router.get('/', (req, res) => {
  const db = getDb();
  const { search = '', status = '', sort = '', page = 1, limit = 20 } = req.query;

  const where = [];
  const params = [];
  if (search) { where.push('product_name LIKE ?'); params.push(`%${search}%`); }
  if (status) { where.push('status = ?'); params.push(status); }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total = db.prepare(`SELECT COUNT(*) AS c FROM production_orders ${whereSql}`).get(...params).c;

  // sort=priority uses the same formula as lib/priority.js, written in SQL
  // so the ordering happens before pagination, not on the current page
  const prioritySql = `(CASE status WHEN 'Pending' THEN 50 WHEN 'In Progress' THEN 30 ELSE 0 END)
    + (CASE WHEN status IN ('Pending', 'In Progress')
         THEN MIN(50, CAST(ROUND(quantity / 10.0) AS INTEGER)) ELSE 0 END)`;
  const orderSql = sort === 'priority'
    ? `${prioritySql} DESC, created_at DESC, id DESC`
    : 'created_at DESC, id DESC';

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const rows = db.prepare(
    `SELECT * FROM production_orders ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`
  ).all(...params, limitNum, (pageNum - 1) * limitNum);

  res.json({ data: rows.map(withPriority), total, page: pageNum, limit: limitNum });
});

// GET /api/orders/stats — headline counts for the dashboard cards,
// one aggregate query instead of a COUNT per status
router.get('/stats', (req, res) => {
  const row = getDb().prepare(`
    SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending,
      COALESCE(SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END), 0) AS inProgress,
      COALESCE(SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END), 0) AS completed,
      COALESCE(SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END), 0) AS cancelled
    FROM production_orders
  `).get();

  res.json({
    total: row.total,
    byStatus: {
      'Pending': row.pending,
      'In Progress': row.inProgress,
      'Completed': row.completed,
      'Cancelled': row.cancelled,
    },
  });
});

router.get('/:id', (req, res) => {
  const row = getDb().prepare('SELECT * FROM production_orders WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Order not found' });
  res.json(withPriority(row));
});

router.post('/', requireAuth, (req, res) => {
  const errors = validateOrderBody(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });

  const { productName, quantity, status = 'Pending' } = req.body;
  const info = getDb().prepare(
    'INSERT INTO production_orders (product_name, quantity, status) VALUES (?, ?, ?)'
  ).run(productName.trim(), Number(quantity), status);

  const row = getDb().prepare('SELECT * FROM production_orders WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json(withPriority(row));
});

// status changes are the most common update on the floor, so they
// get their own endpoint; the full PUT is there for the rest
router.patch('/:id/status', requireAuth, (req, res) => {
  const errors = validateOrderBody({ status: req.body.status }, { partial: true });
  if (req.body.status === undefined) errors.push('status is required');
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });

  const db = getDb();
  const info = db.prepare('UPDATE production_orders SET status = ? WHERE id = ?')
    .run(req.body.status, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Order not found' });

  res.json(withPriority(db.prepare('SELECT * FROM production_orders WHERE id = ?').get(req.params.id)));
});

router.put('/:id', requireAuth, (req, res) => {
  const errors = validateOrderBody(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });

  const db = getDb();
  const existing = db.prepare('SELECT * FROM production_orders WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Order not found' });

  const updated = {
    product_name: req.body.productName !== undefined ? req.body.productName.trim() : existing.product_name,
    quantity: req.body.quantity !== undefined ? Number(req.body.quantity) : existing.quantity,
    status: req.body.status !== undefined ? req.body.status : existing.status,
  };
  db.prepare('UPDATE production_orders SET product_name = ?, quantity = ?, status = ? WHERE id = ?')
    .run(updated.product_name, updated.quantity, updated.status, req.params.id);

  res.json(withPriority(db.prepare('SELECT * FROM production_orders WHERE id = ?').get(req.params.id)));
});

router.delete('/:id', requireAuth, (req, res) => {
  const info = getDb().prepare('DELETE FROM production_orders WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Order not found' });
  res.status(204).send();
});

module.exports = router;
