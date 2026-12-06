'use strict';

/**
 * Fields an update may write. The database column names come from this fixed
 * repository-owned mapping; user input is never used to build SQL text.
 * @type {Record<string, string>}
 */
const UPDATE_COLUMNS = Object.freeze({ title: 'title', completed: 'completed' });

/**
 * Convert a database row into the public record shape.
 * `creation_seq` is intentionally omitted.
 * @param {{ id: string, title: string, completed: boolean } | undefined} row
 * @returns {{ id: string, title: string, completed: boolean } | null}
 */
function toRecord(row) {
  if (!row) {
    return null;
  }

  return { id: row.id, title: row.title, completed: row.completed };
}

/**
 * PostgreSQL implementation of the todo repository contract.
 *
 * Every value is passed as a query parameter. Unexpected database errors
 * reject and propagate to the service and the central error handler; this
 * repository never falls back to another store.
 */
class PostgresTodoRepository {
  /**
   * @param {{ pool: import('pg').Pool }} options
   */
  constructor({ pool } = {}) {
    if (!pool || typeof pool.query !== 'function') {
      throw new Error('PostgresTodoRepository requires a pg Pool');
    }

    this.pool = pool;
  }

  /**
   * Store a new item and return the stored record.
   * `completed` defaults to `false` when it is omitted.
   * @param {{ id: string, title: string, completed?: boolean }} todo
   * @returns {Promise<{ id: string, title: string, completed: boolean }>}
   */
  async create(todo) {
    const completed = todo.completed === undefined ? false : todo.completed;
    const { rows } = await this.pool.query(
      'INSERT INTO todos (id, title, completed) VALUES ($1, $2, $3) RETURNING id, title, completed',
      [todo.id, todo.title, completed]
    );

    return toRecord(rows[0]);
  }

  /**
   * Return every stored item in creation order.
   * @returns {Promise<Array<{ id: string, title: string, completed: boolean }>>}
   */
  async findAll() {
    const { rows } = await this.pool.query(
      'SELECT id, title, completed FROM todos ORDER BY creation_seq ASC'
    );

    return rows.map(toRecord);
  }

  /**
   * Return one stored item, or `null` when no item has that identifier.
   * @param {string} id
   * @returns {Promise<{ id: string, title: string, completed: boolean } | null>}
   */
  async findById(id) {
    const { rows } = await this.pool.query('SELECT id, title, completed FROM todos WHERE id = $1', [
      id,
    ]);

    return toRecord(rows[0]);
  }

  /**
   * Apply the supplied changes to one item.
   * An empty change set performs no write; it returns the current record or
   * `null` when the identifier is unknown.
   * @param {string} id
   * @param {{ title?: string, completed?: boolean }} changes
   * @returns {Promise<{ id: string, title: string, completed: boolean } | null>}
   */
  async update(id, changes) {
    const patch = changes && typeof changes === 'object' ? changes : {};
    const values = [id];
    const assignments = [];

    for (const [field, column] of Object.entries(UPDATE_COLUMNS)) {
      if (Object.prototype.hasOwnProperty.call(patch, field)) {
        values.push(patch[field]);
        assignments.push(`${column} = $${values.length}`);
      }
    }

    if (assignments.length === 0) {
      return this.findById(id);
    }

    const { rows } = await this.pool.query(
      `UPDATE todos SET ${assignments.join(', ')} WHERE id = $1 RETURNING id, title, completed`,
      values
    );

    return toRecord(rows[0]);
  }

  /**
   * Delete one item and return the deleted record, or `null` when unknown.
   * @param {string} id
   * @returns {Promise<{ id: string, title: string, completed: boolean } | null>}
   */
  async remove(id) {
    const { rows } = await this.pool.query(
      'DELETE FROM todos WHERE id = $1 RETURNING id, title, completed',
      [id]
    );

    return toRecord(rows[0]);
  }
}

module.exports = { PostgresTodoRepository, UPDATE_COLUMNS, toRecord };
