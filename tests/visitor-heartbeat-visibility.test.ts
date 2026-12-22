import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldSendHeartbeat } from '../utils/visitorPresence.ts';

test('a hidden tab does not send a heartbeat', () => {
  assert.equal(shouldSendHeartbeat('hidden'), false);
});

test('a visible tab sends a heartbeat', () => {
  assert.equal(shouldSendHeartbeat('visible'), true);
});

test('an unknown or missing visibility state counts as visible', () => {
  assert.equal(shouldSendHeartbeat(undefined), true);
  assert.equal(shouldSendHeartbeat(null), true);
  assert.equal(shouldSendHeartbeat('prerender'), true);
});
