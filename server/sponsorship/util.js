/**
 * sponsorship/util.js
 * Small shared helpers for the sponsorship routers: input parsing, an async route
 * wrapper that turns thrown errors into { error } JSON, ownership lookups and
 * in-app notifications.
 */

const db = require('../db');

/** Error with an HTTP status, thrown from handlers and helpers. */
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

/** Wraps an async handler: err.status errors become { error } replies, anything else is a logged 500. */
function route(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      if (err.status) return res.status(err.status).json({ error: err.message });
      console.error(`${req.method} ${req.originalUrl} failed:`, err);
      return res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
  };
}

/** Trimmed string or '' (cut to max length). */
function str(value, max = 2000) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/** Integer >= min, or null when missing / invalid. */
function int(value, min = 0) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= min ? n : null;
}

/** Positive integer route param, else 404 (do not reveal whether bad ids exist). */
function idParam(value) {
  const id = int(value, 1);
  if (!id) throw httpError(404, 'Not found');
  return id;
}

/** Restaurant id owned by this user, else 403. */
async function ownRestaurantId(userId) {
  const result = await db.query('SELECT id FROM restaurants WHERE owner_id = $1 LIMIT 1', [userId]);
  if (!result.rows[0]) throw httpError(403, 'No restaurant is linked to this account');
  return result.rows[0].id;
}

/** Create an in-app notification. `q` may be a transaction client. */
function notify(q, userId, title, body, link) {
  return (q || db).query(
    'INSERT INTO notifications (user_id, title, body, link) VALUES ($1, $2, $3, $4)',
    [userId, title, body || null, link || null]
  );
}

module.exports = { httpError, route, str, int, idParam, ownRestaurantId, notify };
