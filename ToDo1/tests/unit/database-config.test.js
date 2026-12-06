'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_POOL_MAX,
  DEFAULT_CONNECTION_TIMEOUT_MS,
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_PORT,
  loadDatabaseConfig,
  loadPort,
  createPool,
  verifyDatabaseConnection,
} = require('../../src/config/database');

const CONNECTION_STRING = 'postgresql://todo:secret@localhost:5432/todo_api';

/**
 * @param {Record<string, string | undefined>} [overrides]
 * @returns {ReturnType<typeof loadDatabaseConfig>}
 */
function configFor(overrides = {}) {
  return loadDatabaseConfig({ DATABASE_URL: CONNECTION_STRING, ...overrides });
}

test('requires DATABASE_URL', () => {
  for (const value of [undefined, '', '   ']) {
    assert.throws(() => loadDatabaseConfig({ DATABASE_URL: value }), {
      message: 'DATABASE_URL is required',
    });
  }
});

test('rejects an invalid or unsupported DATABASE_URL', () => {
  assert.throws(() => loadDatabaseConfig({ DATABASE_URL: 'not a url' }), {
    message: 'DATABASE_URL must be a valid URL',
  });
  assert.throws(() => loadDatabaseConfig({ DATABASE_URL: 'mysql://user:pass@localhost/db' }), {
    message: 'DATABASE_URL must use the postgres: or postgresql: scheme',
  });
  assert.throws(() => loadDatabaseConfig({ DATABASE_URL: 'postgres:///todo_api' }), {
    message: 'DATABASE_URL must identify a server',
  });
  assert.throws(
    () => loadDatabaseConfig({ DATABASE_URL: 'postgresql://user:pass@localhost:5432' }),
    {
      message: 'DATABASE_URL must identify a database',
    }
  );
});

test('does not leak the connection string in configuration errors', () => {
  let error;

  try {
    loadDatabaseConfig({ DATABASE_URL: 'mysql://todo:secret@localhost:5432/todo_api' });
  } catch (caught) {
    error = caught;
  }

  assert.ok(error);
  assert.doesNotMatch(error.message, /secret/);
  assert.doesNotMatch(error.message, /todo_api/);
});

test('applies the documented pool defaults', () => {
  assert.deepEqual(configFor(), {
    connectionString: CONNECTION_STRING,
    max: DEFAULT_POOL_MAX,
    connectionTimeoutMillis: DEFAULT_CONNECTION_TIMEOUT_MS,
    idleTimeoutMillis: DEFAULT_IDLE_TIMEOUT_MS,
  });
});

test('accepts positive pool overrides', () => {
  assert.deepEqual(
    configFor({
      PGPOOL_MAX: '4',
      PGPOOL_CONNECTION_TIMEOUT_MS: '1500',
      PGPOOL_IDLE_TIMEOUT_MS: '0',
    }),
    {
      connectionString: CONNECTION_STRING,
      max: 4,
      connectionTimeoutMillis: 1500,
      idleTimeoutMillis: 0,
    }
  );
});

test('rejects invalid pool settings', () => {
  for (const value of ['0', '-1', '1.5', 'abc']) {
    assert.throws(() => configFor({ PGPOOL_MAX: value }), {
      message: 'PGPOOL_MAX must be an integer greater than or equal to 1',
    });
  }

  assert.throws(() => configFor({ PGPOOL_CONNECTION_TIMEOUT_MS: '0' }), {
    message: 'PGPOOL_CONNECTION_TIMEOUT_MS must be an integer greater than or equal to 1',
  });
  assert.throws(() => configFor({ PGPOOL_IDLE_TIMEOUT_MS: '-1' }), {
    message: 'PGPOOL_IDLE_TIMEOUT_MS must be an integer greater than or equal to 0',
  });
});

test('loadPort defaults to 3000 and accepts ephemeral and explicit ports', () => {
  assert.equal(loadPort({}), DEFAULT_PORT);
  assert.equal(loadPort({ PORT: '0' }), 0);
  assert.equal(loadPort({ PORT: '4000' }), 4000);
});

test('loadPort rejects invalid ports', () => {
  for (const value of ['-1', '65536', '1.5', 'abc']) {
    assert.throws(() => loadPort({ PORT: value }), {
      message: 'PORT must be an integer between 0 and 65535',
    });
  }
});

test('createPool returns a usable pool without connecting immediately', async () => {
  const pool = createPool(configFor());

  assert.equal(typeof pool.query, 'function');
  assert.equal(typeof pool.end, 'function');

  await pool.end();
});

test('verifyDatabaseConnection performs a trivial query', async () => {
  const calls = [];

  await verifyDatabaseConnection({
    query: async (sql) => {
      calls.push(sql);
    },
  });

  assert.deepEqual(calls, ['SELECT 1']);
});
