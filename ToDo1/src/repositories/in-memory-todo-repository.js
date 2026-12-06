'use strict';

const { validateCompleted } = require('../utils/validation');

/**
 * Fields an update may write. Mirrors the column whitelist a SQL-backed
 * repository has to apply.
 * @type {string[]}
 */
const MUTABLE_FIELDS = ['title', 'completed'];

/**
 * In-memory implementation of the todo repository contract.
 *
 * It backs the isolated unit and HTTP test suites so they stay independent of
 * a database. It is never selected by application startup and is not a
 * production fallback. It keeps records in memory for the lifetime of the
 * process.
 */
class InMemoryTodoRepository {
  constructor() {
    /** @type {Array<{ id: string, title: string, completed: boolean }>} */
    this.records = [];
  }

  /**
   * Store a new item and return a copy of the stored record.
   * `completed` defaults to `false` when it is omitted and is rejected when
   * it is supplied and is not a boolean.
   * @param {{ id: string, title: string, completed?: boolean }} todo
   * @returns {Promise<{ id: string, title: string, completed: boolean }>}
   * @throws {Error & { statusCode: number }} when the completion state is not a boolean
   */
  async create(todo) {
    const completed = todo.completed === undefined ? false : validateCompleted(todo.completed);
    const record = { id: todo.id, title: todo.title, completed };

    this.records.push(record);

    return { ...record };
  }

  /**
   * Return every stored item in creation order.
   * @returns {Promise<Array<{ id: string, title: string, completed: boolean }>>}
   */
  async findAll() {
    return this.records.map((record) => ({ ...record }));
  }

  /**
   * Return one stored item, or `null` when no item has that identifier.
   * @param {string} id
   * @returns {Promise<{ id: string, title: string, completed: boolean } | null>}
   */
  async findById(id) {
    const record = this.records.find((storedRecord) => storedRecord.id === id);

    return record ? { ...record } : null;
  }

  /**
   * Apply the given changes to one item.
   * @param {string} id
   * @param {{ title?: string, completed?: boolean }} changes
   * @returns {Promise<{ id: string, title: string, completed: boolean } | null>}
   */
  async update(id, changes) {
    const index = this.records.findIndex((record) => record.id === id);

    if (index === -1) {
      return null;
    }

    const updated = { ...this.records[index] };

    for (const field of MUTABLE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(changes, field)) {
        updated[field] = changes[field];
      }
    }

    this.records[index] = updated;

    return { ...updated };
  }

  /**
   * Delete one item and return a copy of the removed record.
   * @param {string} id
   * @returns {Promise<{ id: string, title: string, completed: boolean } | null>}
   */
  async remove(id) {
    const index = this.records.findIndex((record) => record.id === id);

    if (index === -1) {
      return null;
    }

    const [removed] = this.records.splice(index, 1);

    return { ...removed };
  }
}

module.exports = { InMemoryTodoRepository, MUTABLE_FIELDS };
