'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const contract = require('../../specs/001-todo-api/contracts/todo-api.json');
const { startTestServer } = require('../helpers/server');

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

test('the OpenAPI contract documents all four /todos operations', () => {
  assert.ok(contract.paths['/todos'].get);
  assert.ok(contract.paths['/todos'].post);
  assert.ok(contract.paths['/todos/{id}'].patch);
  assert.ok(contract.paths['/todos/{id}'].delete);
  assert.deepEqual(
    contract.paths['/todos/{id}'].parameters.map((parameter) => parameter.name),
    ['id']
  );
  assert.deepEqual(contract.components.schemas.TodoItem.required, ['id', 'title', 'completed']);
  assert.equal(contract.components.schemas.TodoItem.properties.completed.type, 'boolean');
});

test('the contract documents the accepted request fields', () => {
  const createSchema = contract.paths['/todos'].post.requestBody.content['application/json'].schema;
  const updateSchema =
    contract.paths['/todos/{id}'].patch.requestBody.content['application/json'].schema;

  assert.deepEqual(createSchema.required, ['title']);
  assert.equal(createSchema.additionalProperties, false);

  assert.equal(updateSchema.minProperties, 1);
  assert.equal(updateSchema.additionalProperties, false);
  assert.equal(updateSchema.required, undefined);
  assert.deepEqual(Object.keys(updateSchema.properties).sort(), ['completed', 'title']);
});

test('POST /todos returns the documented 201 TodoItem shape', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const response = await fetch(`${server.baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Buy groceries' }),
  });

  assert.equal(response.status, 201);

  const todo = await response.json();
  assert.deepEqual(Object.keys(todo).sort(), ['completed', 'id', 'title']);
  assert.match(todo.id, UUID_V4);
  assert.equal(todo.title, 'Buy groceries');
  assert.equal(todo.completed, false);
});

test('GET /todos returns the documented 200 TodoItem array shape', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  await fetch(`${server.baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Walk the dog' }),
  });

  const response = await fetch(`${server.baseUrl}/todos`);
  assert.equal(response.status, 200);

  const todos = await response.json();
  assert.ok(Array.isArray(todos));
  assert.equal(todos.length, 1);
  assert.deepEqual(Object.keys(todos[0]).sort(), ['completed', 'id', 'title']);
  assert.match(todos[0].id, UUID_V4);
  assert.equal(todos[0].title, 'Walk the dog');
  assert.equal(todos[0].completed, false);
});

test('POST /todos returns the documented 400 Error shape', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const response = await fetch(`${server.baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 400);

  const error = await response.json();
  assert.deepEqual(Object.keys(error), ['error']);
  assert.equal(typeof error.error, 'string');
});

test('PATCH /todos/{id} returns the documented 200 TodoItem shape', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const createResponse = await fetch(`${server.baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Before' }),
  });
  const created = await createResponse.json();

  const response = await fetch(`${server.baseUrl}/todos/${created.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'After' }),
  });

  assert.equal(response.status, 200);

  const todo = await response.json();
  assert.deepEqual(Object.keys(todo).sort(), ['completed', 'id', 'title']);
  assert.equal(todo.id, created.id);
  assert.equal(todo.title, 'After');
  assert.equal(todo.completed, false);
});

test('PATCH /todos/{id} returns the documented completion state', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const createResponse = await fetch(`${server.baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Toggle me' }),
  });
  const created = await createResponse.json();

  const response = await fetch(`${server.baseUrl}/todos/${created.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Toggle me', completed: true }),
  });

  assert.equal(response.status, 200);

  const todo = await response.json();
  assert.deepEqual(Object.keys(todo).sort(), ['completed', 'id', 'title']);
  assert.equal(todo.completed, true);
});

test('PATCH /todos/{id} accepts the completion state on its own', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const createResponse = await fetch(`${server.baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Toggle me' }),
  });
  const created = await createResponse.json();

  const response = await fetch(`${server.baseUrl}/todos/${created.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed: true }),
  });

  assert.equal(response.status, 200);

  const todo = await response.json();
  assert.equal(todo.title, 'Toggle me');
  assert.equal(todo.completed, true);
});

test('PATCH /todos/{id} returns the documented 400 Error shape', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const createResponse = await fetch(`${server.baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Before' }),
  });
  const created = await createResponse.json();

  const response = await fetch(`${server.baseUrl}/todos/${created.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 400);

  const error = await response.json();
  assert.deepEqual(Object.keys(error), ['error']);
  assert.equal(error.error, "At least one of 'title' or 'completed' is required");
});

test('PATCH /todos/{id} rejects a field the contract does not define', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const createResponse = await fetch(`${server.baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Before' }),
  });
  const created = await createResponse.json();

  const response = await fetch(`${server.baseUrl}/todos/${created.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ priority: 'high' }),
  });

  assert.equal(response.status, 400);

  const error = await response.json();
  assert.deepEqual(error, { error: 'Unknown field: priority' });
});

test('POST /todos rejects a field the contract does not define', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const response = await fetch(`${server.baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Buy groceries', completed: true }),
  });

  assert.equal(response.status, 400);

  const error = await response.json();
  assert.deepEqual(error, { error: 'Unknown field: completed' });
});

test('DELETE /todos/{id} returns the documented 200 TodoItem shape', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const createResponse = await fetch(`${server.baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Remove me' }),
  });
  const created = await createResponse.json();

  const response = await fetch(`${server.baseUrl}/todos/${created.id}`, { method: 'DELETE' });

  assert.equal(response.status, 200);

  const todo = await response.json();
  assert.deepEqual(Object.keys(todo).sort(), ['completed', 'id', 'title']);
  assert.deepEqual(todo, created);
});

test('PATCH and DELETE return the documented 404 Error shape', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  for (const method of ['PATCH', 'DELETE']) {
    const response = await fetch(`${server.baseUrl}/todos/missing`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'PATCH' ? JSON.stringify({ title: 'Nope' }) : undefined,
    });

    assert.equal(response.status, 404);

    const error = await response.json();
    assert.deepEqual(Object.keys(error), ['error']);
    assert.equal(error.error, 'Todo not found');
  }
});
