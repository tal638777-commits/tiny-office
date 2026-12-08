const test = require('node:test');
const assert = require('node:assert/strict');
const { CAN_TURN_OFF_V_OFFICE, SUPPORTED_PERMISSIONS, hasPermission } = require('../backend/permissions');

const mockDb = {
  get: (sql, params, callback) => {
    if (sql.includes('user_permissions') && params[0] === 1 && params[1] === CAN_TURN_OFF_V_OFFICE) {
      callback(null, { granted: 1 });
    } else {
      callback(null, null);
    }
  }
};

test('hasPermission returns true when permission granted', (t, done) => {
  hasPermission(mockDb, 1, CAN_TURN_OFF_V_OFFICE, (err, granted) => {
    assert.ifError(err);
    assert.strictEqual(granted, true);
    done();
  });
});

test('hasPermission returns false when permission not granted', (t, done) => {
  hasPermission(mockDb, 2, CAN_TURN_OFF_V_OFFICE, (err, granted) => {
    assert.ifError(err);
    assert.strictEqual(granted, false);
    done();
  });
});

test('hasPermission returns false for unsupported permission', (t, done) => {
  hasPermission(mockDb, 1, 'unsupported_permission', (err, granted) => {
    assert.ifError(err);
    assert.strictEqual(granted, false);
    done();
  });
});

test('SUPPORTED_PERMISSIONS contains only known permissions', () => {
  assert.ok(SUPPORTED_PERMISSIONS.has(CAN_TURN_OFF_V_OFFICE));
  assert.strictEqual(SUPPORTED_PERMISSIONS.size, 1);
});