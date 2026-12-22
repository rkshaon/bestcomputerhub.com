import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The unsubscribe link is opened by anyone, including a signed-in visitor.
// A request that is not `isPublic` carries the visitor's token, and a 401
// (invalid or expired link) then signs them out. Both calls must be public.
const source = readFileSync(new URL('../composables/useEmailService.ts', import.meta.url), 'utf8');

const requestsTo = (endpoint: string) =>
  [...source.matchAll(new RegExp(`apiClient\\.request<[^>]*>\\(${endpoint}, \\{([^}]*(?:\\{[^}]*\\}[^}]*)*)\\}\\)`, 'g'))].map(m => m[1] ?? '');

test('both unsubscribe requests exist', () => {
  const calls = requestsTo('EMAIL_UNSUBSCRIBE_ENDPOINT');
  assert.equal(calls.length, 2);
  assert.ok(calls.some(c => /method: 'GET'/.test(c)));
  assert.ok(calls.some(c => /method: 'POST'/.test(c)));
});

test('both unsubscribe requests are public', () => {
  for (const call of requestsTo('EMAIL_UNSUBSCRIBE_ENDPOINT')) {
    assert.match(call, /isPublic: true/);
  }
});

test('the other email requests stay authenticated', () => {
  const others = [...source.matchAll(/apiClient\.request<[^>]*>\((?!EMAIL_UNSUBSCRIBE_ENDPOINT)[^)]*\)/g)].map(m => m[0]);
  assert.ok(others.length > 5);
  for (const call of others) assert.doesNotMatch(call, /isPublic/);
});
