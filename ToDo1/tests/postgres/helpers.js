'use strict';

const { Pool } = require('pg');

/**
 * Read the dedicated test database URL. Tests must fail clearly when it is
 * missing; they must never silently skip and report success.
 * @param {NodeJS.ProcessEnv | Record<string, string | undefined>} [env]
 * @returns {string}
 */
function requireTestDatabaseUrl(env = process.env) {
  const value = env.TEST_DATABASE_URL;

  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error('TEST_DATABASE_URL is required for PostgreSQL tests');
  }

  return value.trim();
}

/**
 * Create a small pool for test setup and assertions.
 * @param {string} connectionString
 * @returns {import('pg').Pool}
 */
function createTestPool(connectionString) {
  return new Pool({
    connectionString,
    max: 2,
    connectionTimeoutMillis: 5000,
    application_name: 'todo-api-tests',
  });
}

/**
 * Remove destructive test objects from the dedicated test database.
 * @param {import('pg').Pool} pool
 * @returns {Promise<void>}
 */
async function resetTestDatabase(pool) {
  await pool.query('DROP TABLE IF EXISTS todos');
  await pool.query('DROP TABLE IF EXISTS schema_migrations');
}

/**
 * End a pool without masking the original test failure.
 * @param {import('pg').Pool | undefined} pool
 * @returns {Promise<void>}
 */
async function closePool(pool) {
  if (pool) {
    await pool.end();
  }
}

module.exports = {
  requireTestDatabaseUrl,
  createTestPool,
  resetTestDatabase,
  closePool,
};
