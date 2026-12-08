const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword, PASSWORD_HASH_PREFIX } = require('../backend/password-hash');

test('hashPassword produces bcrypt hash with correct prefix', async () => {
  const hash = await hashPassword('testpassword123');
  assert.ok(hash.startsWith(PASSWORD_HASH_PREFIX));
  assert.ok(hash.length >= 60);
});

test('verifyPassword returns true for correct password', async () => {
  const hash = await hashPassword('correctpassword');
  const result = await verifyPassword('correctpassword', hash);
  assert.strictEqual(result, true);
});

test('verifyPassword returns false for incorrect password', async () => {
  const hash = await hashPassword('correctpassword');
  const result = await verifyPassword('wrongpassword', hash);
  assert.strictEqual(result, false);
});

test('verifyPassword returns false for non-bcrypt hash', async () => {
  const result = await verifyPassword('anypassword', 'not-a-bcrypt-hash');
  assert.strictEqual(result, false);
});

test('verifyPassword returns false for empty hash', async () => {
  const result = await verifyPassword('anypassword', '');
  assert.strictEqual(result, false);
});