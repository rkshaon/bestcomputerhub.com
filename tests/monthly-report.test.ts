// File: /tests/monthly-report.test.ts
// Admin analytics month-wise bar charts: mapping, labels and page wiring.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { mapMonthlyReport, monthAxisLabel, monthTooltipTitle } from '../utils/monthlyReport.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('maps the API response, keeps order, survives bad rows', () => {
  const raw = { success: true, data: { monthly_trend: [
    { month: '2026-11', count: 4 }, { month: '2026-12', count: '7' }, { month: '2027-01', count: null }, { count: 1 }
  ] } };
  assert.deepEqual(mapMonthlyReport(raw), [
    { month: '2026-11', count: 4 }, { month: '2026-12', count: 7 }, { month: '2027-01', count: 0 }
  ]);
  assert.deepEqual(mapMonthlyReport(undefined), []);
  assert.deepEqual(mapMonthlyReport({ data: {} }), []);
});

test('month labels', () => {
  assert.equal(monthAxisLabel('2026-12'), 'Dec 2026');
  assert.equal(monthAxisLabel('2026-01'), 'Jan 2026');
  assert.equal(monthAxisLabel('bogus'), 'bogus');
  assert.equal(monthTooltipTitle('2026-12', false), 'December 2026');
  assert.equal(monthTooltipTitle('2026-12', true), 'December 2026 (so far)');
});

test('analytics page shows both cards behind their permissions and refreshes them', () => {
  const page = read('pages/admin/analytics/index.vue');
  assert.match(page, /<AnalyticsMonthlyBarCard[\s\S]*?v-if="canViewCustomerReport"[\s\S]*?getMonthlySignups/);
  assert.match(page, /<AnalyticsMonthlyBarCard[\s\S]*?v-if="canViewSalesPerformance"[\s\S]*?getMonthlyOrders/);
  assert.match(page, /monthlyOrdersRef\.value\?\.refresh\(\)/);
  assert.match(page, /monthlySignupsRef\.value\?\.refresh\(\)/);
  assert.match(read('composables/useSalesService.ts'), /\/api\/v1\/sales\/reports\/monthly-orders\//);
  assert.match(read('composables/useCustomerService.ts'), /\/api\/v1\/customers\/reports\/monthly-signups\//);
});
