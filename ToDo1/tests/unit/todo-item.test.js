'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { TodoItem, createTodoItem } = require('../../src/models/todo-item');

test('defaults the completion state to false when it is omitted', () => {
  const item = new TodoItem('todo-1', 'Write tests');

  assert.equal(item.completed, false);
  assert.equal(typeof item.completed, 'boolean');
});

test('keeps an explicit completion state', () => {
  assert.equal(new TodoItem('todo-1', 'Done', true).completed, true);
  assert.equal(new TodoItem('todo-2', 'Not done', false).completed, false);
});

test('rejects a completion state that is not a boolean', () => {
  for (const value of [null, 'yes', 'true', 0, 1, {}, [], NaN]) {
    assert.throws(() => new TodoItem('todo-1', 'Write tests', value), {
      message: 'Completed must be a boolean',
      statusCode: 400,
    });
  }
});

test('rejects an invalid title', () => {
  assert.throws(() => new TodoItem('todo-1', '   '), {
    message: 'Title cannot be empty',
    statusCode: 400,
  });
});

test('the factory applies the same completion state rules', () => {
  assert.equal(createTodoItem('todo-1', 'Write tests').completed, false);
  assert.equal(createTodoItem('todo-2', 'Done', true).completed, true);
  assert.throws(() => createTodoItem('todo-3', 'Write tests', 'yes'), {
    message: 'Completed must be a boolean',
    statusCode: 400,
  });
});

test('the completion state is validated before the item is frozen', () => {
  const item = new TodoItem('todo-1', 'Write tests', true);

  assert.ok(Object.isFrozen(item));
  assert.deepEqual(item.toJSON(), { id: 'todo-1', title: 'Write tests', completed: true });
});
