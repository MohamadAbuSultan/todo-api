'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { InMemoryTodoRepository } = require('../../src/repositories/in-memory-todo-repository');
const { TodoService } = require('../../src/services/todo.service');

/**
 * Build a service backed by a fresh in-memory repository.
 * @param {object} [options]
 * @returns {TodoService}
 */
function createService(options = {}) {
  return new TodoService({ repository: new InMemoryTodoRepository(), ...options });
}

test('create stores an item and returns its id and trimmed title', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  const todo = await service.create('  Write tests  ');

  assert.deepEqual(todo, { id: 'todo-1', title: 'Write tests', completed: false });
  assert.deepEqual(await service.getAll(), [
    { id: 'todo-1', title: 'Write tests', completed: false },
  ]);
});

test('a newly created item is not completed', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  const todo = await service.create('Write tests');

  assert.equal(todo.completed, false);
  assert.equal(typeof todo.completed, 'boolean');
});

test('getAll returns items in creation order', async () => {
  let id = 0;
  const service = createService({ idGenerator: () => `todo-${++id}` });

  await service.create('First');
  await service.create('Second');
  await service.create('Third');

  assert.deepEqual(await service.getAll(), [
    { id: 'todo-1', title: 'First', completed: false },
    { id: 'todo-2', title: 'Second', completed: false },
    { id: 'todo-3', title: 'Third', completed: false },
  ]);
});

test('getAll returns an empty array when nothing has been created', async () => {
  const service = createService();

  assert.deepEqual(await service.getAll(), []);
});

test('create rejects invalid titles without storing an item', async () => {
  const service = createService();

  await assert.rejects(() => service.create('   '), { statusCode: 400 });
  await assert.rejects(() => service.create(123), { statusCode: 400 });
  assert.deepEqual(await service.getAll(), []);
});

test('update replaces the title and keeps the identifier', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Old title');
  const updated = await service.update('todo-1', { title: '  New title  ' });

  assert.deepEqual(updated, { id: 'todo-1', title: 'New title', completed: false });
  assert.deepEqual(await service.getAll(), [
    { id: 'todo-1', title: 'New title', completed: false },
  ]);
});

test('update changes the completion state and keeps the title', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Toggle me');
  const updated = await service.update('todo-1', { title: 'Toggle me', completed: true });

  assert.deepEqual(updated, { id: 'todo-1', title: 'Toggle me', completed: true });
  assert.deepEqual(await service.getAll(), [{ id: 'todo-1', title: 'Toggle me', completed: true }]);
});

test('update changes only the completion state and keeps the title', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Toggle me');
  const updated = await service.update('todo-1', { completed: true });

  assert.deepEqual(updated, { id: 'todo-1', title: 'Toggle me', completed: true });
  assert.deepEqual(await service.getAll(), [{ id: 'todo-1', title: 'Toggle me', completed: true }]);
});

test('update changes only the title and keeps the completion state', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Toggle me');
  await service.update('todo-1', { completed: true });
  const updated = await service.update('todo-1', { title: 'Renamed' });

  assert.deepEqual(updated, { id: 'todo-1', title: 'Renamed', completed: true });
  assert.deepEqual(await service.getAll(), [{ id: 'todo-1', title: 'Renamed', completed: true }]);
});

test('update requires at least one of title or completed', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Original');

  await assert.rejects(() => service.update('todo-1', {}), {
    message: "At least one of 'title' or 'completed' is required",
    statusCode: 400,
  });
  assert.deepEqual(await service.getAll(), [{ id: 'todo-1', title: 'Original', completed: false }]);
});

test('update rejects an unknown field', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Original');

  await assert.rejects(() => service.update('todo-1', { title: 'Changed', priority: 'high' }), {
    message: 'Unknown field: priority',
    statusCode: 400,
  });
  assert.deepEqual(await service.getAll(), [{ id: 'todo-1', title: 'Original', completed: false }]);
});

test('update keeps the completion state when it is not part of the change', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Toggle me');
  await service.update('todo-1', { title: 'Toggle me', completed: true });
  const updated = await service.update('todo-1', { title: 'Renamed' });

  assert.deepEqual(updated, { id: 'todo-1', title: 'Renamed', completed: true });
});

test('update rejects a completion state that is not a boolean', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Toggle me');

  await assert.rejects(() => service.update('todo-1', { title: 'Toggle me', completed: 'yes' }), {
    message: 'Completed must be a boolean',
    statusCode: 400,
  });
  assert.deepEqual(await service.getAll(), [
    { id: 'todo-1', title: 'Toggle me', completed: false },
  ]);
});

test('update rejects a completion state that is not a boolean when it is the only field', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Toggle me');

  await assert.rejects(() => service.update('todo-1', { completed: 'yes' }), {
    message: 'Completed must be a boolean',
    statusCode: 400,
  });
  assert.deepEqual(await service.getAll(), [
    { id: 'todo-1', title: 'Toggle me', completed: false },
  ]);
});

test('update rejects an invalid title without changing the stored item', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Original');

  await assert.rejects(() => service.update('todo-1', { title: '   ' }), {
    message: 'Title cannot be empty',
    statusCode: 400,
  });
  await assert.rejects(() => service.update('todo-1', { title: 123 }), {
    message: 'Title must be a string',
    statusCode: 400,
  });
  assert.deepEqual(await service.getAll(), [{ id: 'todo-1', title: 'Original', completed: false }]);
});

test('remove deletes the item and returns it', async () => {
  const service = createService({ idGenerator: () => 'todo-1' });

  await service.create('Remove me');
  const removed = await service.remove('todo-1');

  assert.deepEqual(removed, { id: 'todo-1', title: 'Remove me', completed: false });
  assert.deepEqual(await service.getAll(), []);
});

test('the service reads the repository instead of keeping its own copy', async () => {
  const repository = new InMemoryTodoRepository();
  const service = new TodoService({ repository, idGenerator: () => 'todo-1' });

  await service.create('Something');
  await repository.remove('todo-1');

  assert.deepEqual(await service.getAll(), []);
});

test('the service requires a repository', () => {
  assert.throws(() => new TodoService(), /requires a repository/);
});

test('the service requires a repository that implements findById', () => {
  const incomplete = {
    create: async () => null,
    findAll: async () => [],
    update: async () => null,
    remove: async () => null,
  };

  assert.throws(() => new TodoService({ repository: incomplete }), /requires a repository/);
});
