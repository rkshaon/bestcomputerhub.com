// File: /tests/admin-dashboard-refresh.test.ts
// #700: Refresh button on the admin dashboard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const page = readFileSync(resolve(process.cwd(), 'pages/admin/index.vue'), 'utf8');

test('the dashboard header has a refresh button wired to refreshDashboard', () => {
  assert.match(page, /<template #header-actions>[\s\S]*<AdminHeaderActions>[\s\S]*<AdminRefreshButton[^>]*@click="refreshDashboard"/);
  assert.match(page, /:loading="isRefreshing"/);
});

test('refreshDashboard re-calls every dashboard source, permission-gated like the first load', () => {
  const body = page.slice(page.indexOf('const refreshDashboard'), page.indexOf('onMounted(refreshDashboard)'));
  for (const call of ['fetchAttention()', 'fetchDashboardReports()', 'fetchRecentOrders()', 'fetchNewCustomersReport()']) {
    assert.ok(body.includes(call), call);
  }
  assert.match(body, /canViewSalesPerformance\.value \? fetchDashboardReports\(\)/);
  assert.match(body, /canViewCustomerReport\.value \? fetchNewCustomersReport\(\)/);
});

test('the first load uses the same function, and the spinner covers every loading flag', () => {
  assert.match(page, /onMounted\(refreshDashboard\)/);
  for (const flag of [
    'isAttentionLoading',
    'isPerformanceLoading',
    'isCategoryLoading',
    'isBrandLoading',
    'isTopSellingLoading',
    'isNewCustomersLoading',
    'isRecentOrdersLoading'
  ]) {
    assert.match(page, new RegExp(`${flag}\\.value`), flag);
  }
});
