'use strict';

const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { startServer } = require('../../src/app');
const { PostgresTodoRepository } = require('../../src/repositories/postgres-todo-repository');
const { runMigrations } = require('../../src/config/migrate');
const {
  requireTestDatabaseUrl,
  createTestPool,
  resetTestDatabase,
  closePool,
} = require('./helpers');

const silentLogger = {
  info() {},
  error() {},
  warn() {},
};

const projectRoot = path.join(__dirname, '..', '..');
let connectionString;
let pool;

/**
 * Build an environment that points the application at the test database.
 * @param {Record<string, string | undefined>} [overrides]
 * @returns {Record<string, string | undefined>}
 */
function testEnv(overrides = {}) {
  return {
    DATABASE_URL: connectionString,
    PORT: '0',
    PGPOOL_MAX: '2',
    PGPOOL_CONNECTION_TIMEOUT_MS: '2000',
    ...overrides,
  };
}

/**
 * Create an item through the HTTP API.
 * @param {string} baseUrl
 * @param {string} title
 * @returns {Promise<{ response: Response, todo: object }>}
 */
async function postTodo(baseUrl, title) {
  const response = await fetch(`${baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });

  return { response, todo: await response.json() };
}

before(async () => {
  connectionString = requireTestDatabaseUrl();
  pool = createTestPool(connectionString);
  await pool.query('SELECT 1');
});

beforeEach(async () => {
  await resetTestDatabase(pool);
});

after(async () => {
  await closePool(pool);
});

test('migrations create the schema, are repeatable, and record their version', async () => {
  const first = await runMigrations(pool);
  const second = await runMigrations(pool);

  assert.deepEqual(first.files, ['001_create_todos.sql']);
  assert.deepEqual(second.files, ['001_create_todos.sql']);

  const versions = await pool.query('SELECT version FROM schema_migrations ORDER BY version');
  assert.deepEqual(
    versions.rows.map((row) => row.version),
    ['001_create_todos.sql']
  );

  const columns = await pool.query(
    "SELECT column_name FROM information_schema.columns WHERE table_name = 'todos' ORDER BY ordinal_position"
  );
  assert.deepEqual(
    columns.rows.map((row) => row.column_name),
    ['id', 'title', 'completed', 'creation_seq']
  );

  const identity = await pool.query(
    "SELECT is_identity FROM information_schema.columns WHERE table_name = 'todos' AND column_name = 'creation_seq'"
  );
  assert.equal(identity.rows[0].is_identity, 'YES');
});

test('the repository performs real PostgreSQL CRUD and keeps creation order', async () => {
  await runMigrations(pool);
  const repository = new PostgresTodoRepository({ pool });
  const firstId = randomUUID();
  const secondId = randomUUID();

  const first = await repository.create({ id: firstId, title: 'First' });
  const second = await repository.create({ id: secondId, title: 'Second' });

  assert.deepEqual(first, { id: firstId, title: 'First', completed: false });
  assert.deepEqual(Object.keys(first).sort(), ['completed', 'id', 'title']);
  assert.deepEqual(second, { id: secondId, title: 'Second', completed: false });

  assert.deepEqual(await repository.findAll(), [first, second]);
  assert.deepEqual(await repository.findById(firstId), first);
  assert.equal(await repository.findById(randomUUID()), null);

  const renamed = await repository.update(firstId, { title: 'Renamed' });
  assert.deepEqual(renamed, { id: firstId, title: 'Renamed', completed: false });

  const completed = await repository.update(secondId, { completed: true });
  assert.deepEqual(completed, { id: secondId, title: 'Second', completed: true });

  assert.equal(await repository.update(randomUUID(), { title: 'Missing' }), null);

  assert.deepEqual(await repository.findAll(), [renamed, completed]);
  assert.deepEqual(await repository.remove(secondId), completed);
  assert.equal(await repository.findById(secondId), null);
  assert.equal(await repository.remove(randomUUID()), null);
});

test('items and creation order survive an application restart', async (t) => {
  const first = await startServer({ env: testEnv(), host: '127.0.0.1', logger: silentLogger });
  t.after(() => first.close());

  const createdFirst = await postTodo(first.url, 'First');
  const createdSecond = await postTodo(first.url, 'Second');
  const ids = [createdFirst.todo.id, createdSecond.todo.id];

  const updateResponse = await fetch(`${first.url}/todos/${createdSecond.todo.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed: true }),
  });
  assert.equal(updateResponse.status, 200);

  await first.close();

  const second = await startServer({ env: testEnv(), host: '127.0.0.1', logger: silentLogger });
  t.after(() => second.close());

  const response = await fetch(`${second.url}/todos`);
  assert.equal(response.status, 200);

  const todos = await response.json();
  assert.deepEqual(
    todos.map((todo) => todo.id),
    ids
  );
  assert.equal(todos[0].title, 'First');
  assert.equal(todos[0].completed, false);
  assert.equal(todos[1].title, 'Second');
  assert.equal(todos[1].completed, true);
});

test('startup fails before listening when configuration is missing or invalid', async () => {
  await assert.rejects(
    () => startServer({ env: { PORT: '0' }, host: '127.0.0.1', logger: silentLogger }),
    /DATABASE_URL is required/
  );

  await assert.rejects(
    () =>
      startServer({
        env: { DATABASE_URL: 'mysql://todo:secret@localhost/db', PORT: '0' },
        host: '127.0.0.1',
        logger: silentLogger,
      }),
    /postgres: or postgresql: scheme/
  );
});

test('startup fails before listening when PostgreSQL is unreachable', async () => {
  await assert.rejects(() =>
    startServer({
      env: {
        DATABASE_URL: 'postgresql://todo:todo@127.0.0.1:1/todo_api_test',
        PORT: '0',
        PGPOOL_CONNECTION_TIMEOUT_MS: '250',
      },
      host: '127.0.0.1',
      logger: silentLogger,
    })
  );
});

test('startup fails before listening when a migration fails', async () => {
  const migrationsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'todo-migrations-'));

  await fs.writeFile(path.join(migrationsDir, '001_bad.sql'), 'THIS IS NOT VALID SQL;');

  try {
    await assert.rejects(() =>
      startServer({
        env: testEnv(),
        host: '127.0.0.1',
        migrationsDir,
        logger: silentLogger,
      })
    );
  } finally {
    await fs.rm(migrationsDir, { recursive: true, force: true });
  }
});

test('a database failure returns a generic 500 without exposing internals', async (t) => {
  const app = await startServer({ env: testEnv(), host: '127.0.0.1', logger: silentLogger });

  t.after(async () => {
    await app.close();
    await resetTestDatabase(pool);
    await runMigrations(pool);
  });

  const created = await postTodo(app.url, 'Will fail');
  assert.equal(created.response.status, 201);

  await pool.query('DROP TABLE todos');

  const response = await fetch(`${app.url}/todos`);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: 'Internal server error' });
});

test('close() stops the listener and ends the pool idempotently', async () => {
  const app = await startServer({ env: testEnv(), host: '127.0.0.1', logger: silentLogger });

  await app.close();
  await app.close();

  await assert.rejects(async () => {
    await app.pool.query('SELECT 1');
  }, /pool after calling end|Cannot use a pool/i);
});

test('the CLI exits nonzero and does not serve when DATABASE_URL is missing', async () => {
  const child = spawn(process.execPath, ['src/app.js'], {
    cwd: projectRoot,
    env: { ...process.env, DATABASE_URL: '', PORT: '0' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });

  const [code] = await once(child, 'exit');

  assert.notEqual(code, 0);
  assert.match(stderr, /Failed to start Todo API/);
});
