// File: /tests/order-date-range.test.ts
// Admin orders date filter: preset date maths and page wiring.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ORDER_DATE_RANGE_OPTIONS,
  orderDateRangeParams as p,
  parseOrderDateRange
} from '../utils/orderDateRange.ts';

// Wednesday, 15 Jan 2025
const now = new Date(2025, 0, 15, 14, 30);

test('options: all dates first, ten presets plus custom', () => {
  assert.equal(ORDER_DATE_RANGE_OPTIONS.length, 11);
  assert.equal(ORDER_DATE_RANGE_OPTIONS[0]?.value, 'all');
  assert.equal(ORDER_DATE_RANGE_OPTIONS.at(-1)?.value, 'custom');
});

test('day presets', () => {
  assert.deepEqual(p('today', {}, now), { start_date: '2025-01-15', end_date: '2025-01-15' });
  assert.deepEqual(p('yesterday', {}, now), { start_date: '2025-01-14', end_date: '2025-01-14' });
  assert.deepEqual(p('last_3_days', {}, now), { start_date: '2025-01-13', end_date: '2025-01-15' });
});

test('week presets start on Monday', () => {
  assert.deepEqual(p('this_week', {}, now), { start_date: '2025-01-13', end_date: '2025-01-15' });
  assert.deepEqual(p('last_week', {}, now), { start_date: '2025-01-06', end_date: '2025-01-12' });
  assert.deepEqual(p('last_3_weeks', {}, now), { start_date: '2024-12-26', end_date: '2025-01-15' });
  // Sunday belongs to the week that started the Monday before.
  assert.equal(p('this_week', {}, new Date(2025, 0, 19)).start_date, '2025-01-13');
});

test('month presets', () => {
  assert.deepEqual(p('this_month', {}, now), { start_date: '2025-01-01', end_date: '2025-01-15' });
  assert.deepEqual(p('last_month', {}, now), { start_date: '2024-12-01', end_date: '2024-12-31' });
  assert.deepEqual(p('last_3_months', {}, now), { start_date: '2024-10-16', end_date: '2025-01-15' });
  // 31 May back three months has no 31 Feb: clamps to 28 Feb, then +1.
  assert.equal(p('last_3_months', {}, new Date(2025, 4, 31)).start_date, '2025-03-01');
  assert.deepEqual(p('last_month', {}, new Date(2025, 2, 31)), { start_date: '2025-02-01', end_date: '2025-02-28' });
});

test('custom uses From/To, tolerates one side, drops an inverted range', () => {
  assert.deepEqual(p('custom', { from: '2025-01-01', to: '2025-01-10' }, now), { start_date: '2025-01-01', end_date: '2025-01-10' });
  assert.deepEqual(p('custom', { from: '2025-01-01' }, now), { start_date: '2025-01-01' });
  assert.deepEqual(p('custom', { from: '2025-02-01', to: '2025-01-10' }, now), {});
  assert.deepEqual(p('all', {}, now), {});
});

test('unknown URL values fall back to all', () => {
  assert.equal(parseOrderDateRange('bogus'), 'all');
  assert.equal(parseOrderDateRange('last_week'), 'last_week');
  assert.equal(parseOrderDateRange(undefined), 'all');
});

test('orders page wires the date filter into the request and URL', () => {
  const src = readFileSync(resolve(process.cwd(), 'pages/admin/orders/index.vue'), 'utf8');
  assert.match(src, /orderDateRangeParams\(/);
  assert.match(src, /Object\.assign\(params, dateParams\)/);
  assert.match(src, /aria-label="Filter by order date"/);
  assert.match(src, /type="date"/);
});
