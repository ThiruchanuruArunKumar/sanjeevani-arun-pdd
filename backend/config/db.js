const { Pool } = require('pg');
require('dotenv').config();

if (!process.env.DATABASE_URL) {
  console.warn("WARNING: DATABASE_URL is not set in environmental variables! Make sure to copy .env.example to .env and configure it.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Required for Supabase/Neon connection from external clients
  }
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool
};
