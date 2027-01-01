// File: /tests/order-period-counts.test.ts
// Admin orders today / week / month cards: mapping, wording and page wiring.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ORDER_PERIOD_CARDS,
  describeOrderPeriodChange as d,
  mapOrderPeriodCounts
} from '../utils/orderPeriodCounts.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('three cards compare with yesterday, last week and last month', () => {
  assert.deepEqual(ORDER_PERIOD_CARDS.map(c => c.versus), ['yesterday', 'last week', 'last month']);
});

test('maps the API response and tolerates missing or bad values', () => {
  const mapped = mapOrderPeriodCounts({
    success: true,
    data: { today: { current: 12, previous: 10, growth_percentage: 20 }, week: { current: '5', previous: 0, growth_percentage: null } }
  });
  assert.deepEqual(mapped.today, { current: 12, previous: 10, growthPercentage: 20 });
  assert.deepEqual(mapped.week, { current: 5, previous: 0, growthPercentage: null });
  assert.deepEqual(mapped.month, { current: 0, previous: 0, growthPercentage: null });
});

test('change wording and tone', () => {
  assert.deepEqual(d({ current: 12, previous: 10, growthPercentage: 20 }, 'yesterday'), { text: '▲ 20% vs yesterday (10)', tone: 'up' });
  assert.deepEqual(d({ current: 8, previous: 10, growthPercentage: -20 }, 'last week'), { text: '▼ 20% vs last week (10)', tone: 'down' });
  assert.equal(d({ current: 10, previous: 10, growthPercentage: 0 }, 'last month').tone, 'flat');
  assert.equal(d({ current: 3, previous: 0, growthPercentage: null }, 'yesterday').text, '▲ New vs yesterday (0)');
  assert.equal(d({ current: 0, previous: 0, growthPercentage: null }, 'yesterday').text, 'No orders vs yesterday (0)');
  assert.equal(d({ current: 7, previous: 3, growthPercentage: 133.3333 }, 'yesterday').text, '▲ 133.3% vs yesterday (3)');
});

test('page shows the cards above the status cards and refreshes them', () => {
  const src = read('pages/admin/orders/index.vue');
  assert.ok(src.indexOf('<OrderPeriodCards') < src.indexOf('<OrderStatistics'));
  assert.match(src, /periodRef\?\.refresh\(\)/);
  assert.match(read('composables/useSalesService.ts'), /\/api\/v1\/sales\/reports\/period-counts\//);
});
