// File: /tests/new-customers-report.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import { buildNewCustomersSeries } from '../utils/chart';

test('buildNewCustomersSeries handles zero counts, empty/invalid inputs, long periods, and preserves API order', () => {
  assert.deepEqual(buildNewCustomersSeries([]), {
    labels: [],
    fullDates: [],
    values: [],
    peak: 0
  });

  assert.deepEqual(buildNewCustomersSeries(null), {
    labels: [],
    fullDates: [],
    values: [],
    peak: 0
  });

  assert.deepEqual(buildNewCustomersSeries(undefined), {
    labels: [],
    fullDates: [],
    values: [],
    peak: 0
  });

  // Zero-count dataset preserves dates and zeroes safely
  const zeroSeries = buildNewCustomersSeries([
    { date: '2026-11-29', count: 0 },
    { date: '2026-11-30', count: 0 }
  ]);
  assert.deepEqual(zeroSeries.labels, ['Nov 29', 'Nov 30']);
  assert.deepEqual(zeroSeries.fullDates, ['29 Nov, 2026', '30 Nov, 2026']);
  assert.deepEqual(zeroSeries.values, [0, 0]);
  assert.equal(zeroSeries.peak, 0);

  // Handles mixed/malformed values without crashing or fabricating counts
  const mixedSeries = buildNewCustomersSeries([
    { date: '2026-11-28', count: 4 },
    { date: '2026-11-29', count: -2 as any },
    { date: '2026-11-30', count: Number.NaN as any },
    { date: '', count: 7 }
  ]);
  assert.deepEqual(mixedSeries.labels, ['Nov 28', 'Nov 29', 'Nov 30', 'N/A']);
  assert.deepEqual(mixedSeries.fullDates, ['28 Nov, 2026', '29 Nov, 2026', '30 Nov, 2026', 'N/A']);
  assert.deepEqual(mixedSeries.values, [4, 0, 0, 7]);
  assert.equal(mixedSeries.peak, 7);

  // 365-day series preserves every point and computes peak cleanly
  const longTrend = Array.from({ length: 365 }, (_, idx) => {
    const dt = new Date(Date.UTC(2025, 11, 1 + idx));
    const yyyy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    return { date: `${yyyy}-${mm}-${dd}`, count: idx === 100 ? 19 : idx % 3 };
  });
  const longSeries = buildNewCustomersSeries(longTrend);
  assert.equal(longSeries.labels.length, 365);
  assert.equal(longSeries.fullDates.length, 365);
  assert.equal(longSeries.values.length, 365);
  assert.equal(longSeries.peak, 19);
});

test('useCustomerService.getNewCustomersReport validates 1-365 integer days, unwraps data, and propagates errors', async () => {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const path = await import('node:path');

  const capturedCalls: Array<{ url: string; options: any }> = [];
  let mode: 'success' | 'empty' | 'error' = 'success';

  const mockDailyTrend = [
    { date: '2026-11-29', count: 0 },
    { date: '2026-11-30', count: 5 }
  ];

  (globalThis as any).__mockNewCustomersClient = () => ({
    isLoading: { value: false },
    errorMsg: { value: null },
    request: async (url: string, options: any) => {
      capturedCalls.push({ url, options });
      if (mode === 'error') {
        throw new Error('New customers endpoint failed');
      }
      if (mode === 'empty') {
        return {
          success: true,
          data: {
            period: { days: options?.query?.days ?? 90, start_date: '2026-11-24', end_date: '2026-11-30' },
            daily_trend: []
          }
        };
      }
      return {
        success: true,
        data: {
          period: { days: options?.query?.days ?? 90, start_date: '2026-11-01', end_date: '2026-11-30' },
          daily_trend: mockDailyTrend
        }
      };
    }
  });

  const toastUrl = pathToFileURL(path.resolve(process.cwd(), 'composables/useToast.ts')).href;
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === './useApiClient' && context.parentURL?.includes('/composables/useCustomerService.ts')) {
        return { url: 'mock:useApiClientNewCustomers', shortCircuit: true };
      }
      if (specifier === './useToast' && context.parentURL?.includes('/composables/useCustomerService.ts')) {
        return { url: toastUrl, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:useApiClientNewCustomers') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockNewCustomersClient();',
          shortCircuit: true
        };
      }
      return nextLoad(url, context);
    }
  });

  try {
    const customerServiceUrl = pathToFileURL(path.resolve(process.cwd(), 'composables/useCustomerService.ts')).href;
    const { useCustomerService } = await import(`${customerServiceUrl}?t=${Date.now()}`);
    const customerService = useCustomerService();

    // Valid days boundaries and standard call
    const report30 = await customerService.getNewCustomersReport(30);
    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0]?.url, '/api/v1/customers/reports/new-customers/');
    assert.equal(capturedCalls[0]?.options?.method, 'GET');
    assert.deepEqual(capturedCalls[0]?.options?.query, { days: 30 });
    assert.equal(report30.period?.days, 30);
    assert.deepEqual(report30.daily_trend, mockDailyTrend);

    await customerService.getNewCustomersReport(1);
    await customerService.getNewCustomersReport(365);
    assert.deepEqual(capturedCalls[1]?.options?.query, { days: 1 });
    assert.deepEqual(capturedCalls[2]?.options?.query, { days: 365 });

    // Invalid days rejected explicitly without making an API request
    for (const invalidDays of [0, -7, 366, 30.5, Number.NaN, Infinity]) {
      await assert.rejects(
        () => customerService.getNewCustomersReport(invalidDays),
        /Reporting period must be an integer between 1 and 365 days\./
      );
    }
    assert.equal(capturedCalls.length, 3, 'Invalid days must never dispatch network requests');

    mode = 'empty';
    const emptyReport = await customerService.getNewCustomersReport(7);
    assert.deepEqual(emptyReport.daily_trend, []);

    mode = 'error';
    await assert.rejects(() => customerService.getNewCustomersReport(90), /New customers endpoint failed/);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockNewCustomersClient;
  }
});

test('AdminBarChart.vue compiles cleanly and enforces Chart.js, theme, axis readability, and SSR constraints', () => {
  const barSource = readFileSync(resolve('features/admin/components/AdminBarChart.vue'), 'utf8');
  const parsed = parse(barSource);
  assert.ok(parsed.descriptor.template, 'AdminBarChart.vue should have a template');
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'AdminBarChart.vue',
    id: 'AdminBarChart.vue'
  });
  assert.equal(compiled.errors.length, 0);

  assert.doesNotMatch(barSource, /chart\.js\/auto/);
  assert.match(barSource, /from 'vue-chartjs'/);
  assert.match(barSource, /ChartJS\.register\(/);
  assert.match(barSource, /CategoryScale/);
  assert.match(barSource, /LinearScale/);
  assert.match(barSource, /BarElement/);
  assert.match(barSource, /BarController/);
  assert.match(barSource, /<Bar/);
  assert.match(barSource, /<ClientOnly>/);
  assert.match(barSource, /<template #fallback>/);
  assert.match(barSource, /MutationObserver/);
  assert.match(barSource, /useUIStore/);
  assert.match(barSource, /beginAtZero:\s*true/);
  assert.match(barSource, /precision:\s*0/);
  assert.match(barSource, /autoSkip:\s*true/);
});

test('Admin Dashboard integrates New Customers beside Sales by Brand in Row 3 between analytics Row 2 and operational Row 4', () => {
  const pageSource = readFileSync(resolve('pages/admin/index.vue'), 'utf8');
  const parsed = parse(pageSource);
  assert.ok(parsed.descriptor.template, 'pages/admin/index.vue should have a template');
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/index.vue',
    id: 'pages/admin/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Exact vertical hierarchy: KPI cards -> Row 2 (Daily Sales Trend 8 + Sales by Category 4) -> Row 3 (New Customers 6 + Sales by Brand 6) -> Row 4 (Recent Orders 8 + Top Selling Products 4)
  const kpiGridIdx = pageSource.indexOf('<!-- Summary & Overview KPI Grid -->');
  const analyticsRowIdx = pageSource.indexOf('<!-- Asymmetric 12-Column Analytics Grid: Daily Sales Trend (8) + Sales by Category (4) -->');
  const pieChartIdx = pageSource.indexOf('<AdminPieChart', analyticsRowIdx);
  const secondAnalyticsRowIdx = pageSource.indexOf('<!-- Symmetric 12-Column Analytics Grid: New Customers (6) + Sales by Brand (6) -->');
  const newCustomersIdx = pageSource.indexOf('<!-- New Customers (6 cols) -->');
  const barChartIdx = pageSource.indexOf('<AdminBarChart', newCustomersIdx);
  const salesByBrandIdx = pageSource.indexOf('<!-- Sales by Brand (6 cols) -->');
  const reportsRowIdx = pageSource.indexOf('<!-- Asymmetric 12-Column Reports Row: Recent Orders (8) + Top Selling Products (4) -->');

  assert.ok(kpiGridIdx > -1);
  assert.ok(analyticsRowIdx > kpiGridIdx);
  assert.ok(pieChartIdx > analyticsRowIdx);
  assert.ok(secondAnalyticsRowIdx > pieChartIdx, 'Second analytics row must appear below the first analytics row');
  assert.ok(newCustomersIdx > secondAnalyticsRowIdx);
  assert.ok(barChartIdx > newCustomersIdx, 'AdminBarChart must be inside the New Customers card');
  assert.ok(salesByBrandIdx > barChartIdx, 'Sales by Brand must appear beside New Customers');
  assert.ok(reportsRowIdx > salesByBrandIdx, 'Recent Orders and Top Selling Products must appear below Row 3');

  // Shared period integration, validation, stale-data guard, independent loading/error/retry/empty states
  assert.match(pageSource, /customerService\.getNewCustomersReport\(requestedDays\)/);
  assert.match(pageSource, /isValidNewCustomersPeriod/);
  assert.match(pageSource, /newCustomersRequestSeq/);
  assert.match(pageSource, /lastLoadedNewCustomersDays/);
  assert.match(pageSource, /extractErrorMessage\(err,\s*'Failed to load new customers report\.'\)/);
  assert.match(pageSource, /@click="fetchNewCustomersReport"/);
  assert.match(pageSource, /No new customer data available for this period\./);

  const dashboardReportsFnMatch = pageSource.match(/const fetchDashboardReports = async \(\) => \{[\s\S]*?\n\};/);
  assert.ok(dashboardReportsFnMatch, 'fetchDashboardReports should exist');
  assert.match(dashboardReportsFnMatch[0], /fetchNewCustomersReport\(\)/);
});
