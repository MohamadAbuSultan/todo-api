'use strict';

const { Pool } = require('pg');

const DEFAULT_POOL_MAX = 10;
const DEFAULT_CONNECTION_TIMEOUT_MS = 5000;
const DEFAULT_IDLE_TIMEOUT_MS = 30000;
const DEFAULT_PORT = 3000;

/**
 * Parse an integer environment value or return its documented default.
 * The value itself is never included in the error message, so a malformed
 * configuration cannot leak a connection string through a stack trace.
 * @param {string | undefined} value
 * @param {string} name
 * @param {{ fallback: number, min: number }} options
 * @returns {number}
 */
function parseInteger(value, name, { fallback, min }) {
  if (value === undefined || value === '') {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < min) {
    throw new Error(`${name} must be an integer greater than or equal to ${min}`);
  }

  return parsed;
}

/**
 * Validate and normalize the required PostgreSQL connection string.
 * Errors deliberately omit the value: it can contain credentials.
 * @param {unknown} value
 * @returns {string}
 */
function parseDatabaseUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error('DATABASE_URL is required');
  }

  const connectionString = value.trim();
  let url;

  try {
    url = new URL(connectionString);
  } catch (error) {
    throw new Error('DATABASE_URL must be a valid URL');
  }

  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error('DATABASE_URL must use the postgres: or postgresql: scheme');
  }

  if (!url.hostname) {
    throw new Error('DATABASE_URL must identify a server');
  }

  const database = url.pathname.replace(/^\/+/, '');

  if (!database) {
    throw new Error('DATABASE_URL must identify a database');
  }

  return connectionString;
}

/**
 * Build the validated database configuration from an environment object.
 * The application does not load `.env` automatically; callers supply values
 * through the process environment or an explicit object.
 * @param {NodeJS.ProcessEnv | Record<string, string | undefined>} [env]
 * @returns {{ connectionString: string, max: number, connectionTimeoutMillis: number, idleTimeoutMillis: number }}
 * @throws {Error} when required configuration is missing or invalid
 */
function loadDatabaseConfig(env = process.env) {
  return {
    connectionString: parseDatabaseUrl(env.DATABASE_URL),
    max: parseInteger(env.PGPOOL_MAX, 'PGPOOL_MAX', {
      fallback: DEFAULT_POOL_MAX,
      min: 1,
    }),
    connectionTimeoutMillis: parseInteger(
      env.PGPOOL_CONNECTION_TIMEOUT_MS,
      'PGPOOL_CONNECTION_TIMEOUT_MS',
      { fallback: DEFAULT_CONNECTION_TIMEOUT_MS, min: 1 }
    ),
    idleTimeoutMillis: parseInteger(env.PGPOOL_IDLE_TIMEOUT_MS, 'PGPOOL_IDLE_TIMEOUT_MS', {
      fallback: DEFAULT_IDLE_TIMEOUT_MS,
      min: 0,
    }),
  };
}

/**
 * Read the HTTP port from the environment. Port 0 is allowed so tests can
 * bind an ephemeral port.
 * @param {NodeJS.ProcessEnv | Record<string, string | undefined>} [env]
 * @returns {number}
 */
function loadPort(env = process.env) {
  const value = env.PORT;

  if (value === undefined || value === '') {
    return DEFAULT_PORT;
  }

  const port = Number(value);

  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error('PORT must be an integer between 0 and 65535');
  }

  return port;
}

/**
 * Create the process-wide connection pool for one application startup.
 * The pool is not connected until the first query or explicit startup check.
 * @param {{ connectionString: string, max: number, connectionTimeoutMillis: number, idleTimeoutMillis: number }} config
 * @returns {import('pg').Pool}
 */
function createPool(config) {
  return new Pool({
    connectionString: config.connectionString,
    max: config.max,
    connectionTimeoutMillis: config.connectionTimeoutMillis,
    idleTimeoutMillis: config.idleTimeoutMillis,
    application_name: 'todo-api',
  });
}

/**
 * Fail startup when PostgreSQL cannot be reached.
 * @param {{ query: (text: string) => Promise<unknown> }} pool
 * @returns {Promise<void>}
 */
async function verifyDatabaseConnection(pool) {
  await pool.query('SELECT 1');
}

module.exports = {
  DEFAULT_POOL_MAX,
  DEFAULT_CONNECTION_TIMEOUT_MS,
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_PORT,
  loadDatabaseConfig,
  loadPort,
  createPool,
  verifyDatabaseConnection,
};
