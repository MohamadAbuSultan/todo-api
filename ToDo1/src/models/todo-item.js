'use strict';

const { validateTitle, validateCompleted } = require('../utils/validation');

/**
 * To-do item data model.
 */
class TodoItem {
  /**
   * @param {string} id unique identifier
   * @param {string} title user supplied title
   * @param {boolean} [completed] whether the item is completed; defaults to false
   * @throws {Error & { statusCode: number }} when the title is invalid or the
   *   completion state is supplied and is not a boolean
   */
  constructor(id, title, completed = false) {
    this.id = id;
    this.title = validateTitle(title);
    this.completed = validateCompleted(completed);
    Object.freeze(this);
  }

  /**
   * @returns {{ id: string, title: string, completed: boolean }}
   */
  toJSON() {
    return { id: this.id, title: this.title, completed: this.completed };
  }
}

/**
 * Create a validated to-do item.
 * @param {string} id
 * @param {string} title
 * @param {boolean} [completed]
 * @returns {TodoItem}
 * @throws {Error & { statusCode: number }} when the title is invalid or the
 *   completion state is supplied and is not a boolean
 */
function createTodoItem(id, title, completed = false) {
  return new TodoItem(id, title, completed);
}

module.exports = { TodoItem, createTodoItem };
