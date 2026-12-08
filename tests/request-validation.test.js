const test = require('node:test');
const assert = require('node:assert/strict');
const { parseOptionalPositiveId, isValidIsoDate, isValidTime } = require('../backend/request-validation');

test('parseOptionalPositiveId returns null for undefined/null/empty', () => {
  assert.strictEqual(parseOptionalPositiveId(undefined), null);
  assert.strictEqual(parseOptionalPositiveId(null), null);
  assert.strictEqual(parseOptionalPositiveId(''), null);
});

test('parseOptionalPositiveId returns null for non-positive integers', () => {
  assert.strictEqual(parseOptionalPositiveId(0), null);
  assert.strictEqual(parseOptionalPositiveId(-1), null);
  assert.strictEqual(parseOptionalPositiveId(1.5), null);
  assert.strictEqual(parseOptionalPositiveId('abc'), null);
});

test('parseOptionalPositiveId returns integer for valid positive integers', () => {
  assert.strictEqual(parseOptionalPositiveId(1), 1);
  assert.strictEqual(parseOptionalPositiveId('42'), 42);
  assert.strictEqual(parseOptionalPositiveId('100'), 100);
});

test('isValidIsoDate returns true for valid YYYY-MM-DD', () => {
  assert.strictEqual(isValidIsoDate('2024-01-15'), true);
  assert.strictEqual(isValidIsoDate('2024-12-31'), true);
  assert.strictEqual(isValidIsoDate('2024-02-29'), true);
});

test('isValidIsoDate returns false for invalid dates', () => {
  assert.strictEqual(isValidIsoDate('2024-13-01'), false);
  assert.strictEqual(isValidIsoDate('2024-02-30'), false);
  assert.strictEqual(isValidIsoDate('2023-02-29'), false);
  assert.strictEqual(isValidIsoDate('01-15-2024'), false);
  assert.strictEqual(isValidIsoDate('2024/01/15'), false);
  assert.strictEqual(isValidIsoDate(''), false);
});

test('isValidTime returns true for valid HH:MM', () => {
  assert.strictEqual(isValidTime('09:00'), true);
  assert.strictEqual(isValidTime('23:59'), true);
  assert.strictEqual(isValidTime('00:00'), true);
});

test('isValidTime returns false for invalid times', () => {
  assert.strictEqual(isValidTime('24:00'), false);
  assert.strictEqual(isValidTime('12:60'), false);
  assert.strictEqual(isValidTime('9:00'), false);
  assert.strictEqual(isValidTime(''), false);
});