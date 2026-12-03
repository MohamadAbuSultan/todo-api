'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  LocalStorageTodoRepository,
} = require('../../src/repositories/local-storage-todo-repository');
const { LocalStorageStore } = require('../../src/storage/local-storage');

class FakeStorage {
  constructor(initial = {}) {
    this.data = new Map(Object.entries(initial));
  }

  getItem(key) {
    return this.data.has(key) ? this.data.get(key) : null;
  }

  setItem(key, value) {
    this.data.set(key, String(value));
  }

  removeItem(key) {
    this.data.delete(key);
  }
}

function createLogger() {
  const warnings = [];

  return {
    warnings,
    warn(message) {
      warnings.push(message);
    },
  };
}

function readItems(storage, key = 'todos') {
  return JSON.parse(storage.getItem(key));
}

function createRepository({ storage, logger } = {}) {
  return new LocalStorageTodoRepository({
    store: new LocalStorageStore({ storage, logger }),
    logger,
  });
}

test('loads existing items from storage when the repository is constructed', async () => {
  const storage = new FakeStorage({
    todos: JSON.stringify([
      { id: 'todo-1', title: 'First', completed: false },
      { id: 'todo-2', title: 'Second', completed: true },
    ]),
  });

  const repository = createRepository({ storage });

  assert.deepEqual(await repository.findAll(), [
    { id: 'todo-1', title: 'First', completed: false },
    { id: 'todo-2', title: 'Second', completed: true },
  ]);
});

test('stored items without a completed field keep working and default to false', async () => {
  const storage = new FakeStorage({
    todos: JSON.stringify([
      { id: 'todo-1', title: 'Stored before the field existed' },
      { id: 'todo-2', title: 'Second' },
    ]),
  });

  const repository = createRepository({ storage });

  assert.deepEqual(await repository.findAll(), [
    { id: 'todo-1', title: 'Stored before the field existed', completed: false },
    { id: 'todo-2', title: 'Second', completed: false },
  ]);
});

test('invalid stored items are skipped when the repository is constructed', async () => {
  const logger = createLogger();
  const storage = new FakeStorage({
    todos: JSON.stringify([
      { id: 'todo-1', title: 'Valid', completed: false },
      null,
      { title: 'Missing id' },
      { id: '', title: 'Empty id' },
      { id: 'todo-2', title: '   ' },
      { id: 'todo-3', title: 'Also valid' },
      { id: 'todo-4', title: 'Bad completed', completed: 'yes' },
    ]),
  });

  const repository = createRepository({ storage, logger });

  assert.deepEqual(await repository.findAll(), [
    { id: 'todo-1', title: 'Valid', completed: false },
    { id: 'todo-3', title: 'Also valid', completed: false },
  ]);
  assert.equal(logger.warnings.length, 5);
  assert.match(logger.warnings[0], /Skipping invalid stored todo/);
  assert.match(logger.warnings[4], /completed must be a boolean/);
});

test('create persists the updated collection and defaults completed to false', async () => {
  const storage = new FakeStorage();
  const repository = createRepository({ storage });

  await repository.create({ id: 'todo-1', title: 'Write tests' });

  assert.deepEqual(readItems(storage), [{ id: 'todo-1', title: 'Write tests', completed: false }]);
});

test('create persists a completed item', async () => {
  const storage = new FakeStorage();
  const repository = createRepository({ storage });

  await repository.create({ id: 'todo-1', title: 'Already done', completed: true });

  assert.deepEqual(readItems(storage), [{ id: 'todo-1', title: 'Already done', completed: true }]);
});

test('create rejects a completion state that is not a boolean', async () => {
  const storage = new FakeStorage();
  const repository = createRepository({ storage });

  for (const value of [null, 'yes', 'true', 0, 1, {}, []]) {
    await assert.rejects(
      () => repository.create({ id: 'todo-1', title: 'Done', completed: value }),
      {
        message: 'Completed must be a boolean',
        statusCode: 400,
      }
    );
  }

  assert.deepEqual(await repository.findAll(), []);
  assert.equal(storage.getItem('todos'), null);
});

test('update persists the changed item', async () => {
  const storage = new FakeStorage({
    todos: JSON.stringify([{ id: 'todo-1', title: 'Old title', completed: false }]),
  });
  const repository = createRepository({ storage });

  const updated = await repository.update('todo-1', { title: 'New title' });

  assert.deepEqual(updated, { id: 'todo-1', title: 'New title', completed: false });
  assert.deepEqual(readItems(storage), [{ id: 'todo-1', title: 'New title', completed: false }]);
});

test('update persists the changed completion state', async () => {
  const storage = new FakeStorage({
    todos: JSON.stringify([{ id: 'todo-1', title: 'Toggle me', completed: false }]),
  });
  const repository = createRepository({ storage });

  const updated = await repository.update('todo-1', { completed: true });

  assert.deepEqual(updated, { id: 'todo-1', title: 'Toggle me', completed: true });
  assert.deepEqual(readItems(storage), [{ id: 'todo-1', title: 'Toggle me', completed: true }]);
});

test('update changes the title and the completion state together', async () => {
  const storage = new FakeStorage({
    todos: JSON.stringify([{ id: 'todo-1', title: 'Old title', completed: false }]),
  });
  const repository = createRepository({ storage });

  const updated = await repository.update('todo-1', { title: 'New title', completed: true });

  assert.deepEqual(updated, { id: 'todo-1', title: 'New title', completed: true });
  assert.deepEqual(readItems(storage), [{ id: 'todo-1', title: 'New title', completed: true }]);
});

test('findById returns the stored item and null for an unknown id', async () => {
  const storage = new FakeStorage({
    todos: JSON.stringify([{ id: 'todo-1', title: 'First', completed: false }]),
  });
  const repository = createRepository({ storage });

  assert.deepEqual(await repository.findById('todo-1'), {
    id: 'todo-1',
    title: 'First',
    completed: false,
  });
  assert.equal(await repository.findById('missing'), null);
});

test('remove persists the remaining collection', async () => {
  const storage = new FakeStorage({
    todos: JSON.stringify([
      { id: 'todo-1', title: 'First', completed: false },
      { id: 'todo-2', title: 'Second', completed: true },
    ]),
  });
  const repository = createRepository({ storage });

  const removed = await repository.remove('todo-1');

  assert.deepEqual(removed, { id: 'todo-1', title: 'First', completed: false });
  assert.deepEqual(readItems(storage), [{ id: 'todo-2', title: 'Second', completed: true }]);
});

test('update and remove return null for unknown ids', async () => {
  const repository = createRepository({ storage: new FakeStorage() });

  assert.equal(await repository.update('missing', { title: 'Title' }), null);
  assert.equal(await repository.remove('missing'), null);
});

test('a storage write failure does not prevent the in-memory change', async () => {
  const logger = createLogger();
  const storage = {
    getItem() {
      return null;
    },
    setItem() {
      throw new Error('Storage unavailable');
    },
  };
  const repository = createRepository({ storage, logger });

  const created = await repository.create({ id: 'todo-1', title: 'Still works' });

  assert.deepEqual(created, { id: 'todo-1', title: 'Still works', completed: false });
  assert.deepEqual(await repository.findAll(), [
    { id: 'todo-1', title: 'Still works', completed: false },
  ]);
  assert.equal(logger.warnings.length, 1);
  assert.match(logger.warnings[0], /changes are kept in memory only/);
});

test('a custom storage key is used for loading and saving', async () => {
  const storage = new FakeStorage({
    'custom-key': JSON.stringify([{ id: 'todo-1', title: 'Custom', completed: false }]),
  });
  const repository = new LocalStorageTodoRepository({
    store: new LocalStorageStore({ key: 'custom-key', storage }),
  });

  await repository.create({ id: 'todo-2', title: 'Second' });

  assert.deepEqual(readItems(storage, 'custom-key'), [
    { id: 'todo-1', title: 'Custom', completed: false },
    { id: 'todo-2', title: 'Second', completed: false },
  ]);
});

test('the repository works without any available storage', async () => {
  const repository = createRepository({ storage: null });

  assert.deepEqual(await repository.findAll(), []);

  const created = await repository.create({ id: 'todo-1', title: 'In memory only' });

  assert.deepEqual(created, { id: 'todo-1', title: 'In memory only', completed: false });
  assert.deepEqual(await repository.findAll(), [
    { id: 'todo-1', title: 'In memory only', completed: false },
  ]);
});

test('the repository never exposes its internal records', async () => {
  const repository = createRepository({ storage: new FakeStorage() });

  const created = await repository.create({ id: 'todo-1', title: 'Copy' });
  created.title = 'Changed outside';
  created.completed = true;

  const [found] = await repository.findAll();
  found.title = 'Also changed outside';

  const byId = await repository.findById('todo-1');
  byId.completed = true;

  assert.deepEqual(await repository.findAll(), [{ id: 'todo-1', title: 'Copy', completed: false }]);
  assert.deepEqual(await repository.findById('todo-1'), {
    id: 'todo-1',
    title: 'Copy',
    completed: false,
  });
});
