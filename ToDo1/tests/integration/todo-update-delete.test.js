'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('../helpers/server');

async function createTodo(baseUrl, title) {
  const response = await fetch(`${baseUrl}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });

  return { response, todo: await response.json() };
}

async function patchTodo(baseUrl, id, body) {
  return fetch(`${baseUrl}/todos/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('updates an item title and returns the updated item', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Old title');
  const response = await patchTodo(server.baseUrl, todo.id, { title: '  New title  ' });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: todo.id, title: 'New title', completed: false });

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, [{ id: todo.id, title: 'New title', completed: false }]);
});

test('updates the completion state of an item', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Toggle me');
  const response = await patchTodo(server.baseUrl, todo.id, {
    title: 'Toggle me',
    completed: true,
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: todo.id, title: 'Toggle me', completed: true });

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, [{ id: todo.id, title: 'Toggle me', completed: true }]);
});

test('updates only the completion state and keeps the title', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Toggle me');
  const response = await patchTodo(server.baseUrl, todo.id, { completed: true });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: todo.id, title: 'Toggle me', completed: true });

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, [{ id: todo.id, title: 'Toggle me', completed: true }]);
});

test('updates only the title and keeps the completion state', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Toggle me');
  await patchTodo(server.baseUrl, todo.id, { completed: true });

  const response = await patchTodo(server.baseUrl, todo.id, { title: 'Renamed' });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: todo.id, title: 'Renamed', completed: true });

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, [{ id: todo.id, title: 'Renamed', completed: true }]);
});

test('rejects a completion state that is not a boolean', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Toggle me');

  const response = await patchTodo(server.baseUrl, todo.id, {
    title: 'Toggle me',
    completed: 'yes',
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Completed must be a boolean' });

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, [{ id: todo.id, title: 'Toggle me', completed: false }]);
});

test('rejects a completion state that is not a boolean when it is the only field', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Toggle me');

  const response = await patchTodo(server.baseUrl, todo.id, { completed: 'yes' });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Completed must be a boolean' });

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, [{ id: todo.id, title: 'Toggle me', completed: false }]);
});

test('rejects an unknown field without changing the item', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Original');

  const response = await patchTodo(server.baseUrl, todo.id, { priority: 'high' });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Unknown field: priority' });

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, [{ id: todo.id, title: 'Original', completed: false }]);
});

test('rejects an unknown field sent together with an accepted field', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Original');

  const response = await patchTodo(server.baseUrl, todo.id, { title: 'Changed', extra: 'ignored' });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Unknown field: extra' });

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, [{ id: todo.id, title: 'Original', completed: false }]);
});

test('rejects an invalid update without changing the item', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Original');

  const blankResponse = await patchTodo(server.baseUrl, todo.id, { title: '   ' });
  assert.equal(blankResponse.status, 400);
  assert.deepEqual(await blankResponse.json(), { error: 'Title cannot be empty' });

  const nonTextResponse = await patchTodo(server.baseUrl, todo.id, { title: 123 });
  assert.equal(nonTextResponse.status, 400);
  assert.deepEqual(await nonTextResponse.json(), { error: 'Title must be a string' });

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, [{ id: todo.id, title: 'Original', completed: false }]);
});

test('rejects an update without any field without changing the item', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Original');

  const missingResponse = await patchTodo(server.baseUrl, todo.id, {});
  assert.equal(missingResponse.status, 400);
  assert.deepEqual(await missingResponse.json(), {
    error: "At least one of 'title' or 'completed' is required",
  });

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, [{ id: todo.id, title: 'Original', completed: false }]);
});

test('returns 404 when updating or deleting an unknown item', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const patchResponse = await patchTodo(server.baseUrl, 'missing', { title: 'Nope' });
  assert.equal(patchResponse.status, 404);
  assert.deepEqual(await patchResponse.json(), { error: 'Todo not found' });

  const deleteResponse = await fetch(`${server.baseUrl}/todos/missing`, { method: 'DELETE' });
  assert.equal(deleteResponse.status, 404);
  assert.deepEqual(await deleteResponse.json(), { error: 'Todo not found' });
});

test('deletes an item and returns it', async (t) => {
  const server = await startTestServer();
  t.after(() => server.close());

  const { todo } = await createTodo(server.baseUrl, 'Remove me');

  const response = await fetch(`${server.baseUrl}/todos/${todo.id}`, { method: 'DELETE' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), todo);

  const todos = await (await fetch(`${server.baseUrl}/todos`)).json();
  assert.deepEqual(todos, []);
});
