// db.js - simple Postgres helper using pg Pool
const { Pool } = require('pg');

const DATABASE_URL = process.env.DATABASE_URL || null;
if (!DATABASE_URL) {
  console.warn('Warning: DATABASE_URL is not set. DB calls will fail until you set DATABASE_URL in .env');
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  // ssl configuration can be added if needed
});

async function query(text, params) {
  const res = await pool.query(text, params);
  return res;
}

module.exports = { query, pool };
