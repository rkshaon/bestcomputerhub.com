// File: /tests/sales-by-brand.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import { buildBrandSalesChartData, CATEGORY_CHART_PALETTE } from '../utils/chart';
import type { BrandSalesItem } from '../types/admin';

test('buildBrandSalesChartData computes revenue and units shares strictly from returned brand sums without using total_sales', () => {
  const brands: BrandSalesItem[] = [
    { id: 1, name: 'ASUS &amp; ROG', slug: 'asus', sales_amount: '60000.00', units_sold: 3 },
    { id: 2, name: 'MSI', slug: 'msi', sales_amount: '30000.00', units_sold: 6 },
    { id: 3, name: 'Gigabyte', slug: 'gigabyte', sales_amount: '10000.00', units_sold: 1 }
  ];

  const revenueData = buildBrandSalesChartData(brands, 'revenue');
  assert.equal(revenueData.hasData, true);
  assert.equal(revenueData.total, 100000);
  assert.deepEqual(revenueData.labels, ['ASUS & ROG', 'MSI', 'Gigabyte']);
  assert.deepEqual(revenueData.values, [60000, 30000, 10000]);
  assert.deepEqual(revenueData.percentages, [60, 30, 10]);
  assert.deepEqual(revenueData.colors, [
    CATEGORY_CHART_PALETTE[0],
    CATEGORY_CHART_PALETTE[1],
    CATEGORY_CHART_PALETTE[2]
  ]);

  const unitsData = buildBrandSalesChartData(brands, 'units');
  assert.equal(unitsData.hasData, true);
  assert.equal(unitsData.total, 10);
  assert.deepEqual(unitsData.labels, ['MSI', 'ASUS & ROG', 'Gigabyte']);
  assert.deepEqual(unitsData.values, [6, 3, 1]);
  assert.deepEqual(unitsData.percentages, [60, 30, 10]);

  // Verify rounding totals ~100% cleanly on uneven distributions
  const unevenBrands: BrandSalesItem[] = [
    { id: 11, name: 'Corsair', slug: 'corsair', sales_amount: '100', units_sold: 1 },
    { id: 12, name: 'Logitech', slug: 'logitech', sales_amount: '100', units_sold: 1 },
    { id: 13, name: 'Razer', slug: 'razer', sales_amount: '100', units_sold: 1 }
  ];
  const unevenRevenue = buildBrandSalesChartData(unevenBrands, 'revenue');
  assert.deepEqual(unevenRevenue.percentages, [33.3, 33.3, 33.3]);
});

test('buildBrandSalesChartData safely handles empty lists, null/undefined, zero values, and invalid numbers', () => {
  assert.deepEqual(buildBrandSalesChartData([], 'revenue'), {
    labels: [],
    values: [],
    colors: [],
    percentages: [],
    items: [],
    total: 0,
    hasData: false
  });

  assert.deepEqual(buildBrandSalesChartData(null, 'units'), {
    labels: [],
    values: [],
    colors: [],
    percentages: [],
    items: [],
    total: 0,
    hasData: false
  });

  const zeroAndInvalidBrands: BrandSalesItem[] = [
    { id: 1, name: 'Zero Brand', slug: 'zero-brand', sales_amount: '0.00', units_sold: 0 },
    { id: 2, name: '', slug: 'unbranded', sales_amount: '-20.00', units_sold: -3 },
    { id: 3, name: 'Malformed', slug: 'malformed', sales_amount: 'invalid', units_sold: Number.NaN }
  ];

  const zeroRevenue = buildBrandSalesChartData(zeroAndInvalidBrands, 'revenue');
  assert.equal(zeroRevenue.hasData, false);
  assert.equal(zeroRevenue.total, 0);
  assert.deepEqual(zeroRevenue.values, [0, 0, 0]);
  assert.deepEqual(zeroRevenue.percentages, [0, 0, 0]);
  assert.ok(zeroRevenue.labels.includes('Unbranded'));

  const zeroUnits = buildBrandSalesChartData(zeroAndInvalidBrands, 'units');
  assert.equal(zeroUnits.hasData, false);
  assert.equal(zeroUnits.total, 0);
  assert.deepEqual(zeroUnits.values, [0, 0, 0]);
  assert.deepEqual(zeroUnits.percentages, [0, 0, 0]);
});

test('useSalesService.getSalesByBrand validates 1-365 integer days, calls /api/v1/sales/reports/by-brand/, preserves fields, and propagates errors', async () => {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const path = await import('node:path');

  const capturedCalls: Array<{ url: string; options: any }> = [];
  let mode: 'success' | 'empty' | 'error' = 'success';

  (globalThis as any).__mockBrandSalesClient = () => ({
    isLoading: { value: false },
    errorMsg: { value: null },
    request: async (url: string, options: any) => {
      capturedCalls.push({ url, options });
      if (mode === 'error') {
        throw new Error('Brand sales endpoint failed');
      }
      if (mode === 'empty') {
        return {
          success: true,
          data: {
            period: { days: options?.query?.days ?? 90, start_date: '2026-11-24', end_date: '2026-11-30' },
            total_sales: '0.00',
            brands: []
          }
        };
      }
      return {
        success: true,
        data: {
          period: { days: options?.query?.days ?? 90, start_date: '2026-11-01', end_date: '2026-11-30' },
          total_sales: '8117253416.00',
          brands: [
            { id: 7, name: 'NVIDIA', slug: 'nvidia', sales_amount: '8117253416', units_sold: 12 }
          ]
        }
      };
    }
  });

  const utilsOrderUrl = pathToFileURL(path.resolve(process.cwd(), 'utils/order.ts')).href;
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === './useApiClient' && context.parentURL?.includes('/composables/useSalesService.ts')) {
        return { url: 'mock:useApiClientBrand', shortCircuit: true };
      }
      if (specifier === '@/utils/order') {
        return { url: utilsOrderUrl, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:useApiClientBrand') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBrandSalesClient();',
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

    const report = await salesService.getSalesByBrand(30);
    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0]?.url, '/api/v1/sales/reports/by-brand/');
    assert.equal(capturedCalls[0]?.options?.method, 'GET');
    assert.deepEqual(capturedCalls[0]?.options?.query, { days: 30 });
    assert.equal(report.period?.days, 30);
    assert.equal(report.total_sales, '8117253416.00');
    assert.equal(report.brands.length, 1);
    assert.equal(report.brands[0]?.name, 'NVIDIA');
    assert.equal(report.brands[0]?.units_sold, 12);

    await salesService.getSalesByBrand(1);
    await salesService.getSalesByBrand(365);
    assert.deepEqual(capturedCalls[1]?.options?.query, { days: 1 });
    assert.deepEqual(capturedCalls[2]?.options?.query, { days: 365 });

    for (const invalidDays of [0, -1, 366, 90.5, Number.NaN, Infinity]) {
      await assert.rejects(
        () => salesService.getSalesByBrand(invalidDays),
        /Reporting period must be an integer between 1 and 365 days\./
      );
    }
    assert.equal(capturedCalls.length, 3, 'Invalid days must never dispatch network requests');

    mode = 'empty';
    const emptyReport = await salesService.getSalesByBrand(7);
    assert.deepEqual(emptyReport.brands, []);

    mode = 'error';
    await assert.rejects(() => salesService.getSalesByBrand(90), /Brand sales endpoint failed/);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockBrandSalesClient;
  }
});

test('AdminPieChart.vue supports variant="brand" cleanly without affecting Category defaults', () => {
  const pieSource = readFileSync(resolve('features/admin/components/AdminPieChart.vue'), 'utf8');
  const parsed = parse(pieSource);
  assert.ok(parsed.descriptor.template);
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'AdminPieChart.vue',
    id: 'AdminPieChart.vue'
  });
  assert.equal(compiled.errors.length, 0);

  assert.match(pieSource, /variant\?: 'category' \| 'brand'/);
  assert.match(pieSource, /brands\?: BrandSalesItem\[\]/);
  assert.match(pieSource, /buildBrandSalesChartData\(props\.brands, activeMetric\.value\)/);
  assert.match(pieSource, /props\.variant === 'brand' \? 'Brand sales metric' : 'Category sales metric'/);
  assert.match(pieSource, /props\.variant === 'brand' \? 'Brand sales breakdown' : 'Category sales breakdown'/);
});

test('Admin Dashboard enforces exact 4-row hierarchy with New Customers (6) and Sales by Brand (6) side by side in Row 3', () => {
  const pageSource = readFileSync(resolve('pages/admin/index.vue'), 'utf8');
  const parsed = parse(pageSource);
  assert.ok(parsed.descriptor.template);
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/index.vue',
    id: 'pages/admin/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Row 1 -> Row 2 (8:4) -> Row 3 (6:6) -> Row 4 (8:4)
  const row1KpiIdx = pageSource.indexOf('<!-- Summary & Overview KPI Grid -->');
  const row2AnalyticsIdx = pageSource.indexOf('<!-- Asymmetric 12-Column Analytics Grid: Daily Sales Trend (8) + Sales by Category (4) -->');
  const row3AnalyticsIdx = pageSource.indexOf('<!-- Symmetric 12-Column Analytics Grid: New Customers (6) + Sales by Brand (6) -->');
  const newCustomersIdx = pageSource.indexOf('<!-- New Customers (6 cols) -->');
  const salesByBrandIdx = pageSource.indexOf('<!-- Sales by Brand (6 cols) -->');
  const row4ReportsIdx = pageSource.indexOf('<!-- Asymmetric 12-Column Reports Row: Recent Orders (8) + Top Selling Products (4) -->');

  assert.ok(row1KpiIdx > -1);
  assert.ok(row2AnalyticsIdx > row1KpiIdx);
  assert.ok(row3AnalyticsIdx > row2AnalyticsIdx);
  assert.ok(newCustomersIdx > row3AnalyticsIdx);
  assert.ok(salesByBrandIdx > newCustomersIdx);
  assert.ok(row4ReportsIdx > salesByBrandIdx);

  // Verify Row 2 (8:4) unchanged
  const row2Section = pageSource.slice(row2AnalyticsIdx, row3AnalyticsIdx);
  assert.match(row2Section, /class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"/);
  assert.match(row2Section, /lg:col-span-8 min-w-0/);
  assert.match(row2Section, /lg:col-span-4 min-w-0/);
  assert.match(row2Section, /Daily Sales Trend/);
  assert.match(row2Section, /Sales by Category/);

  // Verify Row 3 (6:6) with New Customers + Sales by Brand
  const row3Section = pageSource.slice(row3AnalyticsIdx, row4ReportsIdx);
  assert.match(row3Section, /class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"/);
  const sixColMatches = row3Section.match(/<UiCard class="lg:col-span-6 min-w-0/g) || [];
  assert.equal(sixColMatches.length, 2, 'Row 3 must contain two 6-column UiCard containers');
  assert.match(row3Section, /New Customers/);
  assert.match(row3Section, /Sales by Brand/);
  assert.match(row3Section, /variant="brand"/);
  assert.match(row3Section, /No brand sales data available for this period\./);
  assert.match(row3Section, /@click="fetchBrandSales"/);

  // Verify independent state, stale-data guard, shared period refresh, and single period selector
  assert.match(pageSource, /salesService\.getSalesByBrand\(requestedDays\)/);
  assert.match(pageSource, /brandRequestSeq/);
  assert.match(pageSource, /lastLoadedBrandDays/);
  assert.match(pageSource, /extractErrorMessage\(err,\s*'Failed to load brand sales report\.'\)/);

  const dashboardReportsFnMatch = pageSource.match(/const fetchDashboardReports = async \(\) => \{[\s\S]*?\n\};/);
  assert.ok(dashboardReportsFnMatch);
  assert.match(dashboardReportsFnMatch[0], /fetchBrandSales\(\)/);

  // Ensure only one period selector exists
  const periodButtonsMatches = pageSource.match(/v-for="p in periods"/g) || [];
  assert.equal(periodButtonsMatches.length, 1);
});
