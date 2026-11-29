// File: /tests/admin-pie-chart.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import { buildCategorySalesChartData, CATEGORY_CHART_PALETTE } from '../utils/chart';
import type { CategorySalesItem } from '../types/admin';

test('buildCategorySalesChartData handles revenue and units metrics, sorting, and frontend percentage shares', () => {
  const categories: CategorySalesItem[] = [
    { id: 1, name: 'GPUs &amp; Video Cards', slug: 'gpus', sales_amount: '30000.00', units_sold: 2 },
    { id: 2, name: 'Storage &amp; SSDs', slug: 'storage', sales_amount: '10000.00', units_sold: 8 }
  ];

  const revenueData = buildCategorySalesChartData(categories, 'revenue');
  assert.equal(revenueData.hasData, true);
  assert.equal(revenueData.total, 40000);
  assert.deepEqual(revenueData.labels, ['GPUs & Video Cards', 'Storage & SSDs']);
  assert.deepEqual(revenueData.values, [30000, 10000]);
  assert.deepEqual(revenueData.percentages, [75, 25]);
  assert.deepEqual(revenueData.colors, [CATEGORY_CHART_PALETTE[0], CATEGORY_CHART_PALETTE[1]]);

  const unitsData = buildCategorySalesChartData(categories, 'units');
  assert.equal(unitsData.hasData, true);
  assert.equal(unitsData.total, 10);
  assert.deepEqual(unitsData.labels, ['Storage & SSDs', 'GPUs & Video Cards']);
  assert.deepEqual(unitsData.values, [8, 2]);
  assert.deepEqual(unitsData.percentages, [80, 20]);
});

test('buildCategorySalesChartData safely handles empty arrays, null/undefined, single category, zero totals, and invalid inputs', () => {
  assert.deepEqual(buildCategorySalesChartData([], 'revenue'), {
    labels: [],
    values: [],
    colors: [],
    percentages: [],
    items: [],
    total: 0,
    hasData: false
  });

  assert.deepEqual(buildCategorySalesChartData(null, 'units'), {
    labels: [],
    values: [],
    colors: [],
    percentages: [],
    items: [],
    total: 0,
    hasData: false
  });

  const singleCategory: CategorySalesItem[] = [
    { id: 5, name: 'Monitors', slug: 'monitors', sales_amount: '34.66', units_sold: 1 }
  ];
  const singleRevenue = buildCategorySalesChartData(singleCategory, 'revenue');
  assert.equal(singleRevenue.hasData, true);
  assert.equal(singleRevenue.total, 34.66);
  assert.deepEqual(singleRevenue.percentages, [100]);

  const singleUnits = buildCategorySalesChartData(singleCategory, 'units');
  assert.equal(singleUnits.hasData, true);
  assert.equal(singleUnits.total, 1);
  assert.deepEqual(singleUnits.percentages, [100]);

  const zeroAndInvalid: CategorySalesItem[] = [
    { id: 10, name: 'Zeroed', slug: 'zeroed', sales_amount: '0.00', units_sold: 0 },
    { id: 11, name: 'Negative &amp; NaN', slug: 'neg', sales_amount: '-500.50', units_sold: -4 },
    { id: 12, name: '', slug: 'empty', sales_amount: 'not-a-number', units_sold: Number.NaN },
    { id: 13, name: 'Infinity Case', slug: 'inf', sales_amount: 'Infinity', units_sold: Infinity }
  ];

  const zeroRevenue = buildCategorySalesChartData(zeroAndInvalid, 'revenue');
  assert.equal(zeroRevenue.hasData, false);
  assert.equal(zeroRevenue.total, 0);
  assert.deepEqual(zeroRevenue.values, [0, 0, 0, 0]);
  assert.deepEqual(zeroRevenue.percentages, [0, 0, 0, 0]);
  assert.ok(zeroRevenue.labels.includes('Uncategorized'));
  assert.ok(zeroRevenue.labels.includes('Negative & NaN'));

  const zeroUnits = buildCategorySalesChartData(zeroAndInvalid, 'units');
  assert.equal(zeroUnits.hasData, false);
  assert.equal(zeroUnits.total, 0);
  assert.deepEqual(zeroUnits.values, [0, 0, 0, 0]);
  assert.deepEqual(zeroUnits.percentages, [0, 0, 0, 0]);
});

test('AdminPieChart.vue compiles cleanly and enforces Chart.js, theme, and segmented-control constraints', () => {
  const pieSource = readFileSync(resolve('features/admin/components/AdminPieChart.vue'), 'utf8');
  const parsed = parse(pieSource);
  assert.ok(parsed.descriptor.template);
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'AdminPieChart.vue',
    id: 'AdminPieChart.vue'
  });
  assert.equal(compiled.errors.length, 0);

  assert.doesNotMatch(pieSource, /chart\.js\/auto/);
  assert.match(pieSource, /from 'vue-chartjs'/);
  assert.match(pieSource, /ChartJS\.register\(/);
  assert.match(pieSource, /ArcElement/);
  assert.match(pieSource, /DoughnutController/);
  assert.match(pieSource, /<Doughnut/);
  assert.match(pieSource, /<ClientOnly>/);
  assert.match(pieSource, /<template #fallback>/);
  assert.match(pieSource, /MutationObserver/);
  assert.match(pieSource, /useUIStore/);
  assert.match(pieSource, /Sales Revenue/);
  assert.match(pieSource, /Units Sold/);
  assert.match(pieSource, /cutout:\s*'45%'/);
  assert.match(pieSource, /external:\s*handleExternalRevenueTooltip/);
  assert.match(pieSource, /role="tooltip"/);
  assert.match(pieSource, /overflow-y-auto/);
  assert.match(pieSource, /scrollbar-width:\s*none/);
  assert.match(pieSource, /::-webkit-scrollbar\s*\{\s*display:\s*none;/);
  assert.doesNotMatch(pieSource, /custom-submenu-scrollbar/);
  assert.doesNotMatch(pieSource, /:style=/);
});

test('Admin Dashboard integrates asymmetric 8/4 layout, parallel fetch, retry action, and preserves order links', () => {
  const pageSource = readFileSync(resolve('pages/admin/index.vue'), 'utf8');
  assert.match(pageSource, /lg:grid-cols-12/);
  assert.match(pageSource, /lg:col-span-8 min-w-0/);
  assert.match(pageSource, /lg:col-span-4 min-w-0/);
  assert.match(pageSource, /Promise\.allSettled\(\[fetchPerformance\(\),\s*fetchCategorySales\(\)\]\)/);
  assert.match(pageSource, /@click="fetchCategorySales"/);
  assert.match(pageSource, /@click="fetchPerformance"/);
  assert.match(pageSource, /Sales by Category/);
  assert.doesNotMatch(pageSource, /RecentOrdersTable/);
});

test('useSalesService.getSalesByCategory calls /api/v1/sales/reports/by-category/ with days query and unwraps data', async () => {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const path = await import('node:path');

  const capturedCalls: Array<{ url: string; options: any }> = [];
  (globalThis as any).__mockCategorySalesClient = () => ({
    isLoading: { value: false },
    errorMsg: { value: null },
    request: async (url: string, options: any) => {
      capturedCalls.push({ url, options });
      return {
        success: true,
        data: {
          period: { days: options?.query?.days ?? 90, start_date: '2026-09-01', end_date: '2026-11-29' },
          total_sales: '34.66',
          categories: [
            { id: 1, name: 'Monitors', slug: 'monitors', sales_amount: '34.66', units_sold: 2 }
          ]
        }
      };
    }
  });

  const utilsOrderUrl = pathToFileURL(path.resolve(process.cwd(), 'utils/order.ts')).href;
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === './useApiClient' && context.parentURL?.includes('/composables/useSalesService.ts')) {
        return { url: 'mock:useApiClientCategory', shortCircuit: true };
      }
      if (specifier === '@/utils/order') {
        return { url: utilsOrderUrl, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:useApiClientCategory') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockCategorySalesClient();',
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

    const report = await salesService.getSalesByCategory(30);
    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0]?.url, '/api/v1/sales/reports/by-category/');
    assert.equal(capturedCalls[0]?.options?.method, 'GET');
    assert.deepEqual(capturedCalls[0]?.options?.query, { days: 30 });
    assert.equal(report.total_sales, '34.66');
    assert.equal(report.period?.days, 30);
    assert.equal(report.categories.length, 1);
    assert.equal(report.categories[0]?.units_sold, 2);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockCategorySalesClient;
  }
});
