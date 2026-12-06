'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { InMemoryTodoRepository } = require('../../src/repositories/in-memory-todo-repository');
const { PostgresTodoRepository } = require('../../src/repositories/postgres-todo-repository');
const { REQUIRED_METHODS, isTodoRepository } = require('../../src/repositories/todo.repository');

/**
 * Build a PostgreSQL repository with a query double.
 * @returns {PostgresTodoRepository}
 */
function createPostgresRepository() {
  return new PostgresTodoRepository({ pool: { query: async () => ({ rows: [] }) } });
}

test('the contract requires create, findAll, findById, update, and remove', () => {
  assert.deepEqual(REQUIRED_METHODS, ['create', 'findAll', 'findById', 'update', 'remove']);
  assert.ok(REQUIRED_METHODS.includes('findById'));
});

test('every repository implementation satisfies the contract', () => {
  assert.equal(isTodoRepository(new InMemoryTodoRepository()), true);
  assert.equal(isTodoRepository(createPostgresRepository()), true);
});

test('a repository without findById does not satisfy the contract', () => {
  const incomplete = {
    create: async () => null,
    findAll: async () => [],
    update: async () => null,
    remove: async () => null,
  };

  assert.equal(isTodoRepository(incomplete), false);
});

test('a value that is not a repository does not satisfy the contract', () => {
  assert.equal(isTodoRepository(null), false);
  assert.equal(isTodoRepository(undefined), false);
  assert.equal(isTodoRepository('repository'), false);
  assert.equal(isTodoRepository({}), false);
});
