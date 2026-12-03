'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  validateTitle,
  validateCompleted,
  rejectUnknownFields,
} = require('../../src/utils/validation');

test('accepts text and trims surrounding whitespace', () => {
  assert.equal(validateTitle('  Buy groceries  '), 'Buy groceries');
  assert.equal(validateTitle('Walk the dog'), 'Walk the dog');
});

test('rejects a missing title', () => {
  assert.throws(() => validateTitle(undefined), {
    message: 'Title is required',
    statusCode: 400,
  });
  assert.throws(() => validateTitle(null), {
    message: 'Title is required',
    statusCode: 400,
  });
});

test('rejects a blank or whitespace-only title', () => {
  assert.throws(() => validateTitle(''), {
    message: 'Title cannot be empty',
    statusCode: 400,
  });
  assert.throws(() => validateTitle('   '), {
    message: 'Title cannot be empty',
    statusCode: 400,
  });
});

test('rejects non-text titles', () => {
  for (const value of [42, true, {}, [], () => {}]) {
    assert.throws(() => validateTitle(value), {
      message: 'Title must be a string',
      statusCode: 400,
    });
  }
});

test('accepts a boolean completion state', () => {
  assert.equal(validateCompleted(true), true);
  assert.equal(validateCompleted(false), false);
});

test('rejects a completion state that is not a boolean', () => {
  for (const value of [undefined, null, 0, 1, 'true', 'false', '', {}, []]) {
    assert.throws(() => validateCompleted(value), {
      message: 'Completed must be a boolean',
      statusCode: 400,
    });
  }
});

test('accepts a body whose fields are all allowed', () => {
  assert.doesNotThrow(() => rejectUnknownFields({ title: 'Buy groceries' }, ['title']));
  assert.doesNotThrow(() => rejectUnknownFields({}, ['title']));
  assert.doesNotThrow(() =>
    rejectUnknownFields({ title: 'Buy groceries', completed: true }, ['title', 'completed'])
  );
});

test('rejects a body that carries an unknown field', () => {
  assert.throws(() => rejectUnknownFields({ priority: 'high' }, ['title', 'completed']), {
    message: 'Unknown field: priority',
    statusCode: 400,
  });
  assert.throws(() => rejectUnknownFields({ title: 'Buy groceries', completed: true }, ['title']), {
    message: 'Unknown field: completed',
    statusCode: 400,
  });
});
