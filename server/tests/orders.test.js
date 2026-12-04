import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createRequire } from 'node:module';
import request from 'supertest';

process.env.DB_PATH = ':memory:';

const require = createRequire(import.meta.url);
const app = require('../src/app');
const { resetDb } = require('../src/db');

let token;

beforeAll(async () => {
  const res = await request(app).post('/api/auth/login')
    .send({ email: 'admin@sudu.local', password: 'admin123' });
  token = res.body.token;
  expect(token).toBeTruthy();
});

afterAll(() => resetDb());

describe('orders API', () => {
  it('lists the seeded orders', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(200);
    expect(res.body.total).toBeGreaterThan(0);
    expect(res.body.data[0]).toHaveProperty('priorityScore');
  });

  it('creates an order when authenticated', async () => {
    const res = await request(app).post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ productName: 'Test Widget', quantity: 25, status: 'Pending' });
    expect(res.status).toBe(201);
    expect(res.body.product_name).toBe('Test Widget');
  });

  it('rejects order creation without a token', async () => {
    const res = await request(app).post('/api/orders')
      .send({ productName: 'Nope', quantity: 1 });
    expect(res.status).toBe(401);
  });

  it('rejects invalid payloads', async () => {
    const res = await request(app).post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ productName: '', quantity: -3 });
    expect(res.status).toBe(400);
  });

  it('updates an order status', async () => {
    const list = await request(app).get('/api/orders');
    const id = list.body.data[0].id;
    const res = await request(app).patch(`/api/orders/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Completed' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Completed');
  });

  it('filters by status and searches by product name', async () => {
    const byStatus = await request(app).get('/api/orders?status=Pending');
    expect(byStatus.body.data.every(o => o.status === 'Pending')).toBe(true);

    const bySearch = await request(app).get('/api/orders?search=gear');
    expect(bySearch.body.data.length).toBeGreaterThan(0);
    expect(bySearch.body.data.every(o => o.product_name.toLowerCase().includes('gear'))).toBe(true);
  });

  it('returns 404 for a missing order', async () => {
    const res = await request(app).get('/api/orders/99999');
    expect(res.status).toBe(404);
  });

  it('returns totals per status from the stats endpoint', async () => {
    const before = await request(app).get('/api/orders/stats');
    expect(before.status).toBe(200);
    expect(before.body.byStatus).toHaveProperty('Pending');
    expect(before.body.byStatus).toHaveProperty('In Progress');
    expect(before.body.byStatus).toHaveProperty('Completed');
    expect(before.body.byStatus).toHaveProperty('Cancelled');
    const sum = Object.values(before.body.byStatus).reduce((a, b) => a + b, 0);
    expect(sum).toBe(before.body.total);

    await request(app).post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ productName: 'Stats Widget', quantity: 10, status: 'In Progress' });

    const after = await request(app).get('/api/orders/stats');
    expect(after.body.total).toBe(before.body.total + 1);
    expect(after.body.byStatus['In Progress']).toBe(before.body.byStatus['In Progress'] + 1);
  });

  it('sorts by priority score, newest first on ties', async () => {
    await request(app).post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ productName: 'Urgent Widget', quantity: 500, status: 'Pending' });

    const res = await request(app).get('/api/orders?sort=priority&limit=100');
    expect(res.status).toBe(200);
    const rows = res.body.data;
    expect(rows.length).toBeGreaterThan(1);

    // a big pending order maxes out the score and floats to the top
    expect(rows[0].product_name).toBe('Urgent Widget');
    expect(rows[0].priorityScore).toBe(100);

    const expected = [...rows].sort((a, b) =>
      b.priorityScore - a.priorityScore ||
      (a.created_at < b.created_at ? 1 : -1) ||
      b.id - a.id
    );
    expect(rows.map(o => o.id)).toEqual(expected.map(o => o.id));
  });
});
