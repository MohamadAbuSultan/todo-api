'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { loadDatabaseConfig, createPool } = require('./database');

const DEFAULT_MIGRATIONS_DIR = path.join(__dirname, '..', '..', 'migrations');

/**
 * List the `.sql` migration files in lexicographic order.
 * @param {string} directory
 * @returns {Promise<string[]>}
 * @throws {Error} when the directory cannot be read
 */
async function listMigrationFiles(directory) {
  let entries;

  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    throw new Error(`Unable to read migrations directory: ${directory}`);
  }

  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => entry.name)
    .sort();
}

/**
 * Apply every migration that has not been recorded yet.
 *
 * Each migration runs in its own transaction and is recorded in
 * `schema_migrations` only after it succeeds. A failed migration is rolled
 * back and rejects startup. Re-running an applied migration is a no-op.
 * @param {import('pg').Pool} pool
 * @param {{ migrationsDir?: string, logger?: Console }} [options]
 * @returns {Promise<{ files: string[], applied: string[] }>}
 */
async function runMigrations(pool, options = {}) {
  const { migrationsDir = DEFAULT_MIGRATIONS_DIR, logger = console } = options;
  const files = await listMigrationFiles(migrationsDir);
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    const { rows } = await client.query('SELECT version FROM schema_migrations');
    const applied = new Set(rows.map((row) => row.version));

    for (const file of files) {
      if (applied.has(file)) {
        continue;
      }

      const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');

      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      }

      applied.add(file);

      if (logger && typeof logger.info === 'function') {
        logger.info(`Applied migration ${file}`);
      }
    }

    return { files, applied: [...applied] };
  } finally {
    client.release();
  }
}

/**
 * Apply pending migrations against the database in `DATABASE_URL`.
 *
 * Logs each newly applied file, then reports whether anything was pending.
 * The pool is always closed, and a failure rejects so the CLI can exit nonzero
 * without printing the connection string.
 * @param {NodeJS.ProcessEnv | Record<string, string | undefined>} [env]
 * @returns {Promise<{ files: string[], newlyApplied: string[] }>}
 */
async function migrate(env = process.env) {
  const pool = createPool(loadDatabaseConfig(env));
  const newlyApplied = [];
  const logger = {
    info(message) {
      newlyApplied.push(message);
      console.log(message);
    },
  };

  try {
    const { files } = await runMigrations(pool, { logger });

    if (newlyApplied.length === 0) {
      console.log(`No pending migrations (${files.length} migration(s) already applied)`);
    }

    return { files, newlyApplied };
  } finally {
    await pool.end().catch(() => {});
  }
}

module.exports = { DEFAULT_MIGRATIONS_DIR, listMigrationFiles, runMigrations, migrate };

if (require.main === module) {
  migrate().catch((error) => {
    console.error(`Migration failed: ${error.message}`);
    process.exitCode = 1;
    process.exit(1);
  });
}
