import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysSince, formatDaysAgo, formatReturnRate } from '../utils/customerSummary.ts';

const today = new Date(2026, 11, 11); // 11 Dec 2026, local time

test('daysSince counts calendar days and rejects bad input', () => {
  assert.equal(daysSince('2026-12-11', today), 0);
  assert.equal(daysSince('2026-11-29', today), 12);
  assert.equal(daysSince('2026-12-11T10:00:00Z', today), null);
  assert.equal(daysSince('', today), null);
});

test('formatDaysAgo', () => {
  assert.equal(formatDaysAgo('2026-12-11', today), 'Today');
  assert.equal(formatDaysAgo('2026-12-10', today), 'Yesterday');
  assert.equal(formatDaysAgo('2026-11-29', today), '12 days ago');
  assert.equal(formatDaysAgo('2026-08-11', today), '4 months ago');
  assert.equal(formatDaysAgo('2023-12-11', today), '3 years ago');
  assert.equal(formatDaysAgo('not-a-date', today), '—');
});

test('formatReturnRate', () => {
  assert.equal(formatReturnRate('25.0'), '25.0%');
  assert.equal(formatReturnRate('7.14'), '7.1%');
  assert.equal(formatReturnRate(null), '—');
});
