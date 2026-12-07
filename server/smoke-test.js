/**
 * smoke-test.js
 * Zero-dependency end-to-end API verification script for CI and local pre-PR checks.
 * Boots the Express app on an ephemeral port, exercises auth, restaurants, customer orders,
 * and restaurant owner transitions against PostgreSQL, and cleans up temporary rows.
 *
 * Usage: node smoke-test.js (or npm test)
 */

require('dotenv').config();
const assert = require('node:assert/strict');
const express = require('express');
const db = require('./db');
const { authRouter } = require('./auth');
const { restaurantsRouter, restaurantManageRouter } = require('./restaurants');
const { ordersRouter, restaurantOrdersRouter } = require('./orders');

function createApp() {
  const app = express();
  app.use(express.json());
  app.get('/api/health', async (req, res) => {
    await db.query('SELECT 1');
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/restaurants', restaurantsRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/restaurant', restaurantOrdersRouter);
  app.use('/api/restaurant', restaurantManageRouter);
  return app;
}

async function runTests() {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  const base = `http://127.0.0.1:${server.address().port}/api`;
  let createdOrderId = null;
  let tempUserId = null;

  try {
    // 1. Health check
    const healthRes = await fetch(`${base}/health`);
    assert.equal(healthRes.status, 200, 'Health check should return 200');

    // 2. Register + cleanup tracking
    const uniqueEmail = `ci_test_${Date.now()}@campus.com`;
    const regRes = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'CI Student',
        email: uniqueEmail,
        phone: '9876500000',
        password: 'password123',
      }),
    });
    assert.equal(regRes.status, 201, 'Register should return 201');
    const regData = await regRes.json();
    tempUserId = regData.user.id;
    assert.equal(regData.user.role, 'customer');

    // 3. Login customer & owners
    const custLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@campus.com', password: 'password123' }),
    });
    assert.equal(custLogin.status, 200, 'Customer login should return 200');
    const cust = await custLogin.json();

    const owner1 = await (
      await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'owner1@campus.com', password: 'password123' }),
      })
    ).json();
    assert.equal(owner1.user.restaurantId, 1, 'owner1 should own restaurant 1');

    const owner2 = await (
      await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'owner2@campus.com', password: 'password123' }),
      })
    ).json();

    // 4. Restaurants & menu
    const restList = await (await fetch(`${base}/restaurants`)).json();
    assert.ok(restList.length >= 5, 'Should return seeded restaurants');

    const restDetail = await (await fetch(`${base}/restaurants/1`)).json();
    assert.ok(Array.isArray(restDetail.menu) && restDetail.menu.length > 0);

    // 5. Place order (server-computed total)
    const orderRes = await fetch(`${base}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cust.token}`,
      },
      body: JSON.stringify({
        restaurantId: 1,
        items: [{ menuItemId: 1, quantity: 1 }],
        deliveryPlace: 'Hostel B, Block 2, Room 214',
        phone: '9876543210',
        note: 'CI smoke test',
      }),
    });
    assert.equal(orderRes.status, 201, 'Placing order should return 201');
    const order = await orderRes.json();
    createdOrderId = order.id;
    assert.equal(order.status, 'PLACED');
    assert.equal(order.total, 180, 'Total should be ₹160 + ₹20 delivery fee');

    // 6. Cross-owner update must be forbidden (403)
    const crossRes = await fetch(`${base}/restaurant/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${owner2.token}`,
      },
      body: JSON.stringify({ status: 'ACCEPTED' }),
    });
    assert.equal(crossRes.status, 403, 'Cross-owner update must return 403');

    // 7. Invalid status jump must fail (400)
    const badJump = await fetch(`${base}/restaurant/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${owner1.token}`,
      },
      body: JSON.stringify({ status: 'DELIVERED' }),
    });
    assert.equal(badJump.status, 400, 'Invalid transition must return 400');

    // 8. Valid status progression loop
    for (const nextStatus of ['ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED']) {
      const patchRes = await fetch(`${base}/restaurant/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${owner1.token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      assert.equal(patchRes.status, 200, `Transition to ${nextStatus} should return 200`);
    }

    // 9. Customer sees DELIVERED
    const custOrder = await (
      await fetch(`${base}/orders/${order.id}`, {
        headers: { Authorization: `Bearer ${cust.token}` },
      })
    ).json();
    assert.equal(custOrder.status, 'DELIVERED');

    // 10. Stock & open toggles (and restore)
    const stockRes = await fetch(`${base}/restaurant/menu/1/stock`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${owner1.token}`,
      },
      body: JSON.stringify({ inStock: false }),
    });
    assert.equal(stockRes.status, 200);
    await fetch(`${base}/restaurant/menu/1/stock`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${owner1.token}`,
      },
      body: JSON.stringify({ inStock: true }),
    });

    const openRes = await fetch(`${base}/restaurant/open`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${owner1.token}`,
      },
      body: JSON.stringify({ isOpen: false }),
    });
    assert.equal(openRes.status, 200);
    await fetch(`${base}/restaurant/open`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${owner1.token}`,
      },
      body: JSON.stringify({ isOpen: true }),
    });

    console.log('All API smoke tests passed!');
  } finally {
    if (createdOrderId) {
      await db.query('DELETE FROM orders WHERE id = $1', [createdOrderId]);
    }
    if (tempUserId) {
      await db.query('DELETE FROM users WHERE id = $1', [tempUserId]);
    }
    await db.pool.end();
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Smoke test failed:', err);
  process.exit(1);
});
