'use strict';

const { v4: uuidv4 } = require('uuid');
const { TodoItem } = require('../models/todo-item');
const { isTodoRepository } = require('../repositories/todo.repository');
const {
  validateTitle,
  validateCompleted,
  rejectUnknownFields,
  validationError,
} = require('../utils/validation');

/**
 * Fields an update may change. Any other field is rejected by the service;
 * the repository applies the same whitelist again when it writes the change.
 * @type {string[]}
 */
const ALLOWED_UPDATE_FIELDS = ['title', 'completed'];

/**
 * Keep only the fields an update is allowed to change.
 * A field that is not allowed is a client mistake and is reported as such
 * instead of being silently ignored.
 * @param {unknown} changes
 * @returns {object}
 * @throws {Error & { statusCode: number }} when the changes carry an unknown field
 */
function pickAllowedFields(changes) {
  const picked = {};

  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
    return picked;
  }

  rejectUnknownFields(changes, ALLOWED_UPDATE_FIELDS);

  for (const field of ALLOWED_UPDATE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(changes, field)) {
      picked[field] = changes[field];
    }
  }

  return picked;
}

/**
 * Business logic for to-do items.
 *
 * The service owns validation and business rules and delegates every read and
 * write to an injected repository. It never keeps its own copy of the stored
 * collection.
 */
class TodoService {
  /**
   * @param {{
   *   idGenerator?: () => string,
   *   repository: import('../repositories/todo.repository').TodoRepository
   * }} options
   */
  constructor({ idGenerator = uuidv4, repository } = {}) {
    if (!isTodoRepository(repository)) {
      throw new Error(
        'TodoService requires a repository implementing create, findAll, findById, update, and remove'
      );
    }

    this.idGenerator = idGenerator;
    this.repository = repository;
  }

  /**
   * Create and store a new to-do item.
   * The new item is never completed.
   * @param {unknown} title
   * @returns {Promise<{ id: string, title: string, completed: boolean }>}
   */
  async create(title) {
    const validatedTitle = validateTitle(title);
    const todo = new TodoItem(this.idGenerator(), validatedTitle);

    return this.repository.create(todo.toJSON());
  }

  /**
   * Return all stored to-do items in creation order.
   * @returns {Promise<Array<{ id: string, title: string, completed: boolean }>>}
   */
  async getAll() {
    return this.repository.findAll();
  }

  /**
   * Update an existing item.
   * The title and the completion state are both optional, but at least one of
   * them must be supplied. Either one may be updated on its own and both may
   * be updated together. A supplied title is validated and trimmed; a
   * supplied completion state must be a boolean.
   * Validation runs before the item is looked up, so an invalid field is
   * reported as a client error even when the identifier is unknown.
   * @param {string} id
   * @param {unknown} changes the fields to change
   * @returns {Promise<{ id: string, title: string, completed: boolean }>}
   */
  async update(id, changes) {
    const fields = pickAllowedFields(changes);
    const hasTitle = Object.prototype.hasOwnProperty.call(fields, 'title');
    const hasCompleted = Object.prototype.hasOwnProperty.call(fields, 'completed');

    if (!hasTitle && !hasCompleted) {
      throw validationError("At least one of 'title' or 'completed' is required");
    }

    const patch = {};

    if (hasTitle) {
      patch.title = validateTitle(fields.title);
    }

    if (hasCompleted) {
      patch.completed = validateCompleted(fields.completed);
    }

    const updated = await this.repository.update(id, patch);

    if (!updated) {
      throw validationError('Todo not found', 404);
    }

    return updated;
  }

  /**
   * Remove an existing item.
   * @param {string} id
   * @returns {Promise<{ id: string, title: string, completed: boolean }>}
   */
  async remove(id) {
    const removed = await this.repository.remove(id);

    if (!removed) {
      throw validationError('Todo not found', 404);
    }

    return removed;
  }
}

module.exports = { TodoService, ALLOWED_UPDATE_FIELDS };
