/**
 * index.js
 * Entry point for the Swiggy Campus Express API server.
 * Configures CORS, JSON body parsing, API routes, and error handling.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');
const { authRouter } = require('./auth');
const { restaurantsRouter, restaurantManageRouter } = require('./restaurants');
const { ordersRouter, restaurantOrdersRouter } = require('./orders');
const sponsorshipRouter = require('./sponsorship');

const app = express();
const PORT = process.env.PORT || 5000;

// Allow requests from the Vite React dev server
app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  })
);

app.use(express.json());

// Health check endpoint (verifies server and PostgreSQL connectivity)
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    return res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    console.error('Health check failed:', err.message);
    return res.status(500).json({ status: 'error', error: 'Database connection failed' });
  }
});

// Phase 1, 2 & 3 routes
app.use('/api/auth', authRouter);
app.use('/api/restaurants', restaurantsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/restaurant', restaurantOrdersRouter);
app.use('/api/restaurant', restaurantManageRouter);
app.use('/api', sponsorshipRouter); // Campus Connect sponsorship marketplace

// Catch-all 404 handler for unknown API routes
app.use('/api', (req, res) => {
  return res.status(404).json({ error: 'API route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  return res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Swiggy Campus API running on http://localhost:${PORT}`);
});
