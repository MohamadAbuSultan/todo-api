'use strict';

/**
 * Create an error that maps to a client (4xx) response.
 * @param {string} message
 * @param {number} statusCode
 * @returns {Error & { statusCode: number }}
 */
function validationError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/**
 * Validate and normalize a to-do title.
 * @param {unknown} title
 * @returns {string} trimmed title
 * @throws {Error & { statusCode: number }} when the title is missing, blank, or not text
 */
function validateTitle(title) {
  if (title === undefined || title === null) {
    throw validationError('Title is required');
  }

  if (typeof title !== 'string') {
    throw validationError('Title must be a string');
  }

  const trimmedTitle = title.trim();
  if (trimmedTitle === '') {
    throw validationError('Title cannot be empty');
  }

  return trimmedTitle;
}

/**
 * Validate a completion state.
 * @param {unknown} completed
 * @returns {boolean} the validated completion state
 * @throws {Error & { statusCode: number }} when the value is not a boolean
 */
function validateCompleted(completed) {
  if (typeof completed !== 'boolean') {
    throw validationError('Completed must be a boolean');
  }

  return completed;
}

/**
 * Reject any field the operation does not accept.
 * Unknown fields are a client mistake, so they are reported instead of being
 * silently ignored.
 * @param {object} body the request body to inspect
 * @param {string[]} allowed the field names the operation accepts
 * @throws {Error & { statusCode: number }} when the body carries an unknown field
 */
function rejectUnknownFields(body, allowed) {
  for (const field of Object.keys(body)) {
    if (!allowed.includes(field)) {
      throw validationError(`Unknown field: ${field}`);
    }
  }
}

module.exports = {
  validateTitle,
  validateCompleted,
  rejectUnknownFields,
  validationError,
};
