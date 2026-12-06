'use strict';

const express = require('express');
const path = require('node:path');
const { createTodoRouter } = require('./api/todo.routes');
const {
  loadDatabaseConfig,
  loadPort,
  createPool,
  verifyDatabaseConnection,
} = require('./config/database');
const { runMigrations } = require('./config/migrate');
const { PostgresTodoRepository } = require('./repositories/postgres-todo-repository');
const { TodoService } = require('./services/todo.service');

/**
 * Create a configured Express application.
 *
 * This function is pure application construction: it does not read database
 * configuration, create a pool, or start an HTTP listener. Tests inject their
 * own TodoService backed by an in-memory repository.
 * @param {{ todoService: TodoService, logger?: Console }} options
 * @returns {{ app: import('express').Express, todoService: TodoService }}
 */
function createApp({ todoService, logger = console } = {}) {
  if (!todoService) {
    throw new Error('createApp requires a TodoService instance');
  }

  const app = express();

  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });

  app.use(express.json());

  app.use(express.static(path.join(__dirname, '../public')));

  app.use(createTodoRouter({ service: todoService, logger }));

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Central error handler: keeps responses structured and prevents leaks.
  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }

    if (error.type === 'entity.parse.failed' || error instanceof SyntaxError) {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }

    const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;

    if (statusCode >= 500) {
      logger.error(error);
      return res.status(500).json({ error: 'Internal server error' });
    }

    return res.status(statusCode).json({ error: error.message });
  });

  return { app, todoService };
}

/**
 * Compose and start the application against PostgreSQL.
 *
 * Startup validates configuration, checks connectivity, applies migrations,
 * and only then starts listening. Any failure rejects before the listener is
 * started, and partially created resources are closed. The returned `close()`
 * is idempotent and shuts down the HTTP server before the pool.
 * @param {{
 *   env?: NodeJS.ProcessEnv | Record<string, string | undefined>,
 *   logger?: Console,
 *   host?: string,
 *   migrationsDir?: string
 * }} [options]
 * @returns {Promise<{
 *   app: import('express').Express,
 *   server: import('node:http').Server,
 *   pool: import('pg').Pool,
 *   todoService: TodoService,
 *   port: number,
 *   url: string,
 *   close: () => Promise<void>
 * }>}
 */
async function startServer(options = {}) {
  const { env = process.env, logger = console, host, migrationsDir } = options;
  const databaseConfig = loadDatabaseConfig(env);
  const port = loadPort(env);
  const pool = createPool(databaseConfig);
  let server;

  pool.on('error', (error) => {
    const code = error && error.code ? ` (${error.code})` : '';
    logger.error(`Unexpected PostgreSQL pool error${code}`);
  });

  try {
    await verifyDatabaseConnection(pool);
    await runMigrations(pool, { migrationsDir, logger });

    const repository = new PostgresTodoRepository({ pool });
    const todoService = new TodoService({ repository });
    const { app } = createApp({ todoService, logger });

    server = app.listen(port, host);

    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });

    const address = server.address();
    const boundPort = typeof address === 'object' && address ? address.port : port;
    const url = `http://${host || 'localhost'}:${boundPort}`;
    let closed = false;

    const close = async () => {
      if (closed) {
        return;
      }

      closed = true;
      let failure;

      try {
        await new Promise((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
        });
      } catch (error) {
        failure = error;
      }

      try {
        await pool.end();
      } catch (error) {
        failure = failure || error;
      }

      if (failure) {
        throw failure;
      }
    };

    return { app, server, pool, todoService, port: boundPort, url, close };
  } catch (error) {
    if (server) {
      await new Promise((resolve) => server.close(() => resolve()));
    }

    await pool.end().catch(() => {});
    throw error;
  }
}

/**
 * Decide whether this module is the process entry point.
 *
 * `require.main === module` is false when the module is evaluated by
 * `node -e "require('./src/app.js')"` or a REPL, because in those contexts
 * Node leaves `require.main` undefined. Treating that as an entry point keeps
 * the real startup path (config validation, connectivity check, migrations)
 * exercised there instead of silently reporting success.
 * @returns {boolean}
 */
function isEntryPoint() {
  return require.main === module || require.main === undefined;
}

if (isEntryPoint()) {
  startServer()
    .then(({ url, close }) => {
      console.log(`Todo API server running on ${url}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);

      const shutdown = (signal) => {
        console.log(`Received ${signal}; shutting down`);
        close()
          .then(() => process.exit(0))
          .catch(() => {
            console.error('Shutdown failed');
            process.exitCode = 1;
          });
      };

      process.once('SIGINT', () => shutdown('SIGINT'));
      process.once('SIGTERM', () => shutdown('SIGTERM'));
    })
    .catch(() => {
      console.error('Failed to start Todo API. Check DATABASE_URL and PostgreSQL availability.');
      process.exitCode = 1;
      process.exit(1);
    });
}

module.exports = { createApp, startServer };
