import test from 'node:test';
import assert from 'node:assert/strict';
import { getErrorStatus, isEndpointMissing } from '../utils/apiErrors.ts';

test('getErrorStatus reads status, statusCode and response.status', () => {
  assert.equal(getErrorStatus({ status: 404 }), 404);
  assert.equal(getErrorStatus({ statusCode: 503 }), 503);
  assert.equal(getErrorStatus({ response: { status: 500 } }), 500);
});

test('getErrorStatus returns null when there is no usable status', () => {
  assert.equal(getErrorStatus(null), null);
  assert.equal(getErrorStatus(new Error('network down')), null);
  assert.equal(getErrorStatus({ status: 'abc' }), null);
  assert.equal(getErrorStatus({ status: 0 }), null);
});

test('isEndpointMissing is true only for a 404', () => {
  assert.equal(isEndpointMissing({ statusCode: 404 }), true);
  assert.equal(isEndpointMissing({ status: 500 }), false);
  assert.equal(isEndpointMissing({ status: 401 }), false);
  assert.equal(isEndpointMissing(new Error('Failed to fetch')), false);
});
