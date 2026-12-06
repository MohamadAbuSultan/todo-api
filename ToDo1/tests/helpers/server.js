'use strict';

const { once } = require('node:events');
const { createApp } = require('../../src/app');
const { InMemoryTodoRepository } = require('../../src/repositories/in-memory-todo-repository');
const { TodoService } = require('../../src/services/todo.service');

const silentLogger = {
  info() {},
  error() {},
  warn() {},
};

/**
 * Start the Express app on an ephemeral port for isolated tests.
 *
 * The service is injected explicitly with an in-memory repository so no test
 * depends on PostgreSQL, Docker, or the application's production startup.
 * @returns {Promise<{
 *   baseUrl: string,
 *   todoService: import('../../src/services/todo.service').TodoService,
 *   repository: import('../../src/repositories/in-memory-todo-repository').InMemoryTodoRepository,
 *   close: () => Promise<void>
 * }>}
 */
async function startTestServer() {
  const repository = new InMemoryTodoRepository();
  const todoService = new TodoService({ repository });
  const { app } = createApp({ todoService, logger: silentLogger });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');

  const { port } = server.address();

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    todoService,
    repository,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

module.exports = { startTestServer };
