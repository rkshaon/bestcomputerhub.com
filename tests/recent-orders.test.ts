// File: /tests/recent-orders.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import { getOrderStatusBadgeMeta, toMoney } from '../utils/order';
import { formatCurrency } from '../utils/index';

test('getOrderStatusBadgeMeta maps all known statuses and handles unknown/empty values gracefully', () => {
  assert.deepEqual(getOrderStatusBadgeMeta('PENDING'), { key: 'pending', label: 'Pending', variant: 'warning' });
  assert.deepEqual(getOrderStatusBadgeMeta('confirmed'), { key: 'confirmed', label: 'Confirmed', variant: 'info' });
  assert.deepEqual(getOrderStatusBadgeMeta('PROCESSING'), { key: 'processing', label: 'Processing', variant: 'primary' });
  assert.deepEqual(getOrderStatusBadgeMeta('packaged'), { key: 'packaged', label: 'Packaged', variant: 'primary' });
  assert.deepEqual(getOrderStatusBadgeMeta('SHIPPED'), { key: 'shipped', label: 'Shipped', variant: 'info' });
  assert.deepEqual(getOrderStatusBadgeMeta(' out_of_delivery '), {
    key: 'out_of_delivery',
    label: 'Out for Delivery',
    variant: 'info'
  });
  assert.deepEqual(getOrderStatusBadgeMeta('DELIVERED'), { key: 'delivered', label: 'Delivered', variant: 'success' });
  assert.deepEqual(getOrderStatusBadgeMeta('RETURNED'), { key: 'returned', label: 'Returned', variant: 'warning' });
  assert.deepEqual(getOrderStatusBadgeMeta('CANCELLED'), { key: 'cancelled', label: 'Cancelled', variant: 'error' });
  assert.deepEqual(getOrderStatusBadgeMeta('REFUNDED'), { key: 'refunded', label: 'Refunded', variant: 'secondary' });

  // Unexpected/custom backend statuses should format cleanly with neutral secondary badge
  assert.deepEqual(getOrderStatusBadgeMeta('ON_HOLD'), { key: 'on_hold', label: 'On Hold', variant: 'secondary' });
  assert.deepEqual(getOrderStatusBadgeMeta(''), { key: 'unknown', label: 'Unknown', variant: 'secondary' });
  assert.deepEqual(getOrderStatusBadgeMeta(null), { key: 'unknown', label: 'Unknown', variant: 'secondary' });
  assert.deepEqual(getOrderStatusBadgeMeta(undefined), { key: 'unknown', label: 'Unknown', variant: 'secondary' });
});

test('useSalesService.getRecentOrders calls /api/v1/sales/recent/ without query params, preserves order, and propagates errors', async () => {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const path = await import('node:path');

  const capturedCalls: Array<{ url: string; options: any }> = [];
  let mode: 'success' | 'empty' | 'error' = 'success';

  const mockOrdersInApiOrder = [
    {
      invoice_number: 'SALE-20261130-000105',
      customer_name: 'Nadia Islam',
      items: [
        { id: 10, slug: 'asus-rog-strix-rtx-4090', name: 'ASUS ROG Strix &amp; RTX 4090' },
        { id: 11, slug: 'amd-ryzen-9-9950x', name: 'AMD Ryzen 9 9950X' },
        { id: 12, slug: 'corsair-ddr5-64gb', name: 'Corsair DDR5 64GB' }
      ],
      status: 'OUT_OF_DELIVERY',
      total: '345000.00'
    },
    {
      invoice_number: 'SALE-20261130-000104',
      customer_name: 'Tariq Ahmed',
      items: [],
      status: 'PENDING',
      total: '12500'
    }
  ];

  (globalThis as any).__mockRecentOrdersClient = () => ({
    isLoading: { value: false },
    errorMsg: { value: null },
    request: async (url: string, options: any) => {
      capturedCalls.push({ url, options });
      if (mode === 'error') {
        throw new Error('Recent orders endpoint failed');
      }
      if (mode === 'empty') {
        return { success: true, data: [] };
      }
      return { success: true, data: mockOrdersInApiOrder };
    }
  });

  const utilsOrderUrl = pathToFileURL(path.resolve(process.cwd(), 'utils/order.ts')).href;
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === './useApiClient' && context.parentURL?.includes('/composables/useSalesService.ts')) {
        return { url: 'mock:useApiClientRecentOrders', shortCircuit: true };
      }
      if (specifier === '@/utils/order') {
        return { url: utilsOrderUrl, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:useApiClientRecentOrders') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockRecentOrdersClient();',
          shortCircuit: true
        };
      }
      return nextLoad(url, context);
    }
  });

  try {
    const salesServiceUrl = pathToFileURL(path.resolve(process.cwd(), 'composables/useSalesService.ts')).href;
    const { useSalesService } = await import(`${salesServiceUrl}?t=${Date.now()}`);
    const salesService = useSalesService();

    const orders = await salesService.getRecentOrders();
    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0]?.url, '/api/v1/sales/recent/');
    assert.equal(capturedCalls[0]?.options?.method, 'GET');
    assert.equal(capturedCalls[0]?.options?.query, undefined);
    assert.equal(orders.length, 2);
    assert.deepEqual(
      orders.map((o: any) => o.invoice_number),
      mockOrdersInApiOrder.map((o) => o.invoice_number)
    );
    assert.equal(formatCurrency(toMoney(orders[0]?.total)), 'Tk 345,000');

    mode = 'empty';
    const emptyOrders = await salesService.getRecentOrders();
    assert.deepEqual(emptyOrders, []);

    mode = 'error';
    await assert.rejects(() => salesService.getRecentOrders(), /Recent orders endpoint failed/);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockRecentOrdersClient;
  }
});

test('Admin Dashboard places Recent Orders below KPI cards and above charts with independent state and safe navigation', () => {
  const pageSource = readFileSync(resolve('pages/admin/index.vue'), 'utf8');
  const parsed = parse(pageSource);
  assert.ok(parsed.descriptor.template, 'pages/admin/index.vue should have a template');
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/index.vue',
    id: 'pages/admin/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Dashboard visual order: KPI grid -> Recent Orders -> 12-col charts -> Top Selling Products
  const kpiGridIdx = pageSource.indexOf('<!-- Summary & Overview KPI Grid -->');
  const recentOrdersIdx = pageSource.indexOf('Recent Orders');
  const chartsGridIdx = pageSource.indexOf('lg:grid-cols-12');
  const topSellingIdx = pageSource.indexOf('Top Selling Products');
  assert.ok(kpiGridIdx > -1);
  assert.ok(recentOrdersIdx > kpiGridIdx, 'Recent Orders must appear below KPI cards');
  assert.ok(chartsGridIdx > recentOrdersIdx, 'Recent Orders must appear above Daily Sales Trend & Sales by Category');
  assert.ok(topSellingIdx > chartsGridIdx, 'Top Selling Products must appear below the chart row');

  // Independent fetching: called onMounted, NOT inside watch(performanceDays) or fetchDashboardReports
  assert.match(pageSource, /salesService\.getRecentOrders\(\)/);
  assert.match(pageSource, /recentOrdersRequestSeq/);
  assert.match(pageSource, /extractErrorMessage\(err,\s*'Failed to load recent orders\.'\)/);
  assert.match(pageSource, /@click="fetchRecentOrders"/);
  const dashboardReportsFnMatch = pageSource.match(/const fetchDashboardReports = async \(\) => \{[\s\S]*?\n\};/);
  assert.ok(dashboardReportsFnMatch, 'fetchDashboardReports should exist');
  assert.doesNotMatch(dashboardReportsFnMatch[0], /fetchRecentOrders/);

  const onMountedMatch = pageSource.match(/onMounted\(\(\) => \{[\s\S]*?\n\}\);/);
  assert.ok(onMountedMatch, 'onMounted should exist');
  assert.match(onMountedMatch[0], /fetchRecentOrders\(\)/);

  // Uses shared UiTable with key-field="invoice_number", UiBadge, formatCurrency(toMoney(...)), and no fabricated invoice links
  assert.match(pageSource, /key-field="invoice_number"/);
  assert.match(pageSource, /getOrderStatusBadgeMeta\(item\.status\)/);
  assert.match(pageSource, /formatCurrency\(toMoney\(item\.total\)\)/);
  assert.match(pageSource, /No recent orders yet\./);
  assert.match(pageSource, /MAX_VISIBLE_RECENT_ORDER_ITEMS = 2/);
  assert.match(pageSource, /\+\{\{\s*getRemainingRecentOrderItemsCount\(item\)\s*\}\}\s*more/);
  assert.doesNotMatch(pageSource, /\/admin\/orders\/\$\{.*invoice_number/);
  assert.doesNotMatch(pageSource, /recentOrders\.value\.sort\(/);
});
