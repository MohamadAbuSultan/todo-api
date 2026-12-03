'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { InMemoryTodoRepository } = require('../../src/repositories/in-memory-todo-repository');

test('create stores the item and defaults completed to false', async () => {
  const repository = new InMemoryTodoRepository();

  const created = await repository.create({ id: 'todo-1', title: 'Write tests' });

  assert.deepEqual(created, { id: 'todo-1', title: 'Write tests', completed: false });
  assert.deepEqual(await repository.findAll(), [
    { id: 'todo-1', title: 'Write tests', completed: false },
  ]);
});

test('create keeps an explicitly completed item completed', async () => {
  const repository = new InMemoryTodoRepository();

  const created = await repository.create({ id: 'todo-1', title: 'Done', completed: true });

  assert.deepEqual(created, { id: 'todo-1', title: 'Done', completed: true });
});

test('create rejects a completion state that is not a boolean', async () => {
  const repository = new InMemoryTodoRepository();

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
});

test('findById returns the stored item and null for an unknown id', async () => {
  const repository = new InMemoryTodoRepository();

  await repository.create({ id: 'todo-1', title: 'First' });
  await repository.create({ id: 'todo-2', title: 'Second' });

  assert.deepEqual(await repository.findById('todo-2'), {
    id: 'todo-2',
    title: 'Second',
    completed: false,
  });
  assert.equal(await repository.findById('missing'), null);
});

test('update changes the completion state of an item', async () => {
  const repository = new InMemoryTodoRepository();

  await repository.create({ id: 'todo-1', title: 'Toggle me' });
  const updated = await repository.update('todo-1', { completed: true });

  assert.deepEqual(updated, { id: 'todo-1', title: 'Toggle me', completed: true });
  assert.deepEqual(await repository.findAll(), [
    { id: 'todo-1', title: 'Toggle me', completed: true },
  ]);
});

test('update changes the title and leaves the completion state alone', async () => {
  const repository = new InMemoryTodoRepository();

  await repository.create({ id: 'todo-1', title: 'Old title', completed: true });
  const updated = await repository.update('todo-1', { title: 'New title' });

  assert.deepEqual(updated, { id: 'todo-1', title: 'New title', completed: true });
});

test('update and remove return null for an unknown id', async () => {
  const repository = new InMemoryTodoRepository();

  assert.equal(await repository.update('missing', { title: 'Title' }), null);
  assert.equal(await repository.remove('missing'), null);
});

test('the repository never exposes its internal records', async () => {
  const repository = new InMemoryTodoRepository();

  const created = await repository.create({ id: 'todo-1', title: 'Copy' });
  created.title = 'Changed outside';
  created.completed = true;

  const found = await repository.findById('todo-1');
  found.title = 'Also changed outside';

  assert.deepEqual(await repository.findAll(), [{ id: 'todo-1', title: 'Copy', completed: false }]);
  assert.deepEqual(await repository.findById('todo-1'), {
    id: 'todo-1',
    title: 'Copy',
    completed: false,
  });
});
