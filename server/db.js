/**
 * db.js
 * Configures and exports a PostgreSQL connection pool using `pg`
 * along with a convenience `query` helper for parameterized SQL queries.
 */

const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  console.warn('Warning: DATABASE_URL is not set in environment variables.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Log unexpected errors on idle database clients so the process does not crash silently
pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

/**
 * Execute a parameterized SQL query using the pool.
 * @param {string} text - SQL query with $1, $2 placeholders
 * @param {Array} params - Parameter values
 */
function query(text, params) {
  return pool.query(text, params);
}

module.exports = {
  pool,
  query,
};
