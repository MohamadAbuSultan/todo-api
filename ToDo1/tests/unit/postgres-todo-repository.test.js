'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  PostgresTodoRepository,
  UPDATE_COLUMNS,
  toRecord,
} = require('../../src/repositories/postgres-todo-repository');
const { isTodoRepository } = require('../../src/repositories/todo.repository');

/**
 * Build a pool double that records every query.
 * @param {(text: string, values: unknown[], call: number) => Promise<{ rows: object[] }>} responder
 */
function createPool(responder) {
  const calls = [];

  return {
    calls,
    async query(text, values) {
      calls.push({ text, values });
      return responder(text, values, calls.length);
    },
  };
}

/**
 * @param {object} [overrides]
 * @returns {{ id: string, title: string, completed: boolean, creation_seq: string }}
 */
function row(overrides = {}) {
  return {
    id: 'todo-1',
    title: 'Write tests',
    completed: false,
    creation_seq: '1',
    ...overrides,
  };
}

test('requires a pool', () => {
  assert.throws(() => new PostgresTodoRepository(), /requires a pg Pool/);
  assert.throws(() => new PostgresTodoRepository({ pool: {} }), /requires a pg Pool/);
});

test('satisfies the todo repository contract', () => {
  const repository = new PostgresTodoRepository({
    pool: createPool(async () => ({ rows: [] })),
  });

  assert.equal(isTodoRepository(repository), true);
  assert.deepEqual(Object.keys(UPDATE_COLUMNS), ['title', 'completed']);
});

test('create inserts parameterized values and returns only public fields', async () => {
  const pool = createPool(async () => ({ rows: [row({ creation_seq: '42' })] }));
  const repository = new PostgresTodoRepository({ pool });

  const created = await repository.create({ id: 'todo-1', title: 'Write tests' });

  assert.deepEqual(created, { id: 'todo-1', title: 'Write tests', completed: false });
  assert.equal(pool.calls.length, 1);
  assert.match(pool.calls[0].text, /INSERT INTO todos/);
  assert.deepEqual(pool.calls[0].values, ['todo-1', 'Write tests', false]);
});

test('create keeps an explicitly completed item completed', async () => {
  const pool = createPool(async () => ({ rows: [row({ completed: true })] }));
  const repository = new PostgresTodoRepository({ pool });

  const created = await repository.create({ id: 'todo-1', title: 'Done', completed: true });

  assert.equal(created.completed, true);
  assert.deepEqual(pool.calls[0].values, ['todo-1', 'Done', true]);
});

test('findAll selects public columns in creation order', async () => {
  const pool = createPool(async () => ({
    rows: [row({ creation_seq: '1' }), row({ id: 'todo-2', title: 'Second', creation_seq: '2' })],
  }));
  const repository = new PostgresTodoRepository({ pool });

  const todos = await repository.findAll();

  assert.deepEqual(todos, [
    { id: 'todo-1', title: 'Write tests', completed: false },
    { id: 'todo-2', title: 'Second', completed: false },
  ]);
  assert.match(pool.calls[0].text, /ORDER BY creation_seq ASC/);
  assert.equal(pool.calls[0].values, undefined);
});

test('findById returns a record or null', async () => {
  const pool = createPool(async (text, values) => ({
    rows: values[0] === 'todo-1' ? [row()] : [],
  }));
  const repository = new PostgresTodoRepository({ pool });

  assert.deepEqual(await repository.findById('todo-1'), {
    id: 'todo-1',
    title: 'Write tests',
    completed: false,
  });
  assert.equal(await repository.findById('missing'), null);
  assert.deepEqual(pool.calls[0].values, ['todo-1']);
});

test('update changes only the supplied title', async () => {
  const pool = createPool(async () => ({ rows: [row({ title: 'New title' })] }));
  const repository = new PostgresTodoRepository({ pool });

  const updated = await repository.update('todo-1', { title: 'New title' });

  assert.deepEqual(updated, { id: 'todo-1', title: 'New title', completed: false });
  assert.match(pool.calls[0].text, /UPDATE todos SET title = \$2 WHERE id = \$1/);
  assert.deepEqual(pool.calls[0].values, ['todo-1', 'New title']);
});

test('update changes only the supplied completion state', async () => {
  const pool = createPool(async () => ({ rows: [row({ completed: true })] }));
  const repository = new PostgresTodoRepository({ pool });

  const updated = await repository.update('todo-1', { completed: true });

  assert.deepEqual(updated, { id: 'todo-1', title: 'Write tests', completed: true });
  assert.match(pool.calls[0].text, /UPDATE todos SET completed = \$2 WHERE id = \$1/);
  assert.deepEqual(pool.calls[0].values, ['todo-1', true]);
});

test('update changes the title and the completion state together', async () => {
  const pool = createPool(async () => ({ rows: [row({ title: 'New', completed: true })] }));
  const repository = new PostgresTodoRepository({ pool });

  const updated = await repository.update('todo-1', { title: 'New', completed: true });

  assert.deepEqual(updated, { id: 'todo-1', title: 'New', completed: true });
  assert.match(pool.calls[0].text, /UPDATE todos SET title = \$2, completed = \$3 WHERE id = \$1/);
  assert.deepEqual(pool.calls[0].values, ['todo-1', 'New', true]);
});

test('update ignores fields outside the fixed mapping', async () => {
  const pool = createPool(async () => ({ rows: [row({ title: 'New' })] }));
  const repository = new PostgresTodoRepository({ pool });

  await repository.update('todo-1', { title: 'New', id: 'other', extra: 'ignored' });

  assert.doesNotMatch(pool.calls[0].text, /other|extra/);
  assert.deepEqual(pool.calls[0].values, ['todo-1', 'New']);
});

test('update with no supplied fields performs no write', async () => {
  const pool = createPool(async () => ({ rows: [row()] }));
  const repository = new PostgresTodoRepository({ pool });

  const updated = await repository.update('todo-1', {});

  assert.deepEqual(updated, { id: 'todo-1', title: 'Write tests', completed: false });
  assert.equal(pool.calls.length, 1);
  assert.match(pool.calls[0].text, /^SELECT/);
});

test('update and remove return null for an unknown id', async () => {
  const pool = createPool(async () => ({ rows: [] }));
  const repository = new PostgresTodoRepository({ pool });

  assert.equal(await repository.update('missing', { title: 'Title' }), null);
  assert.equal(await repository.remove('missing'), null);
});

test('remove returns the deleted record', async () => {
  const pool = createPool(async () => ({ rows: [row({ title: 'Remove me' })] }));
  const repository = new PostgresTodoRepository({ pool });

  const removed = await repository.remove('todo-1');

  assert.deepEqual(removed, { id: 'todo-1', title: 'Remove me', completed: false });
  assert.match(pool.calls[0].text, /DELETE FROM todos WHERE id = \$1/);
  assert.deepEqual(pool.calls[0].values, ['todo-1']);
});

test('database errors propagate', async () => {
  const failure = new Error('connection lost');
  const pool = createPool(async () => {
    throw failure;
  });
  const repository = new PostgresTodoRepository({ pool });

  await assert.rejects(() => repository.findAll(), { message: 'connection lost' });
  await assert.rejects(() => repository.create({ id: 'todo-1', title: 'Title' }), {
    message: 'connection lost',
  });
});

test('user values are passed as parameters, never interpolated into SQL', async () => {
  const hostile = "Robert'); DROP TABLE todos;--";
  const pool = createPool(async () => ({ rows: [row({ title: hostile })] }));
  const repository = new PostgresTodoRepository({ pool });

  await repository.create({ id: 'todo-1', title: hostile });

  assert.doesNotMatch(pool.calls[0].text, /Robert/);
  assert.deepEqual(pool.calls[0].values, ['todo-1', hostile, false]);
});

test('toRecord omits internal columns and handles a missing row', () => {
  assert.deepEqual(toRecord(row({ creation_seq: '7' })), {
    id: 'todo-1',
    title: 'Write tests',
    completed: false,
  });
  assert.equal(toRecord(undefined), null);
});
