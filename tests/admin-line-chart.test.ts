// File: /tests/admin-line-chart.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import {
  formatChartDateLabel,
  buildSalesTrendSeries,
  generateMockRevenueSeries,
  parseHslChannelsToCss
} from '../utils/chart';

test('formatChartDateLabel formats calendar YYYY-MM-DD, ISO timestamps, and Date objects using Intl.DateTimeFormat', () => {
  assert.equal(formatChartDateLabel('2026-11-05'), 'Nov 05');
  assert.equal(formatChartDateLabel('2026-11-28'), 'Nov 28');
  assert.equal(formatChartDateLabel(new Date(2026, 10, 14)), 'Nov 14');
  assert.equal(formatChartDateLabel(''), '');
  assert.equal(formatChartDateLabel(null), '');
  assert.equal(formatChartDateLabel(undefined), '');
  assert.equal(formatChartDateLabel('invalid-date'), '');
  assert.equal(formatChartDateLabel('2026-02-31'), '');
});

test('buildSalesTrendSeries maps revenue and order_count cleanly including empty and single-point datasets', () => {
  assert.deepEqual(buildSalesTrendSeries([], 'revenue'), {
    labels: [],
    fullDates: [],
    values: [],
    peak: 0
  });
  assert.deepEqual(buildSalesTrendSeries(null, 'orders'), {
    labels: [],
    fullDates: [],
    values: [],
    peak: 0
  });

  const singlePoint = [{ date: '2026-11-28', revenue: '45250.75', order_count: 14 }];
  assert.deepEqual(buildSalesTrendSeries(singlePoint, 'revenue'), {
    labels: ['Nov 28'],
    fullDates: ['28 Nov, 2026'],
    values: [45250.75],
    peak: 45250.75
  });
  assert.deepEqual(buildSalesTrendSeries(singlePoint, 'orders'), {
    labels: ['Nov 28'],
    fullDates: ['28 Nov, 2026'],
    values: [14],
    peak: 14
  });

  const multiPoint = [
    { date: '2026-11-26', revenue: '12000', order_count: 4 },
    { date: '2026-11-27', revenue: 18500.5, order_count: 9 },
    { date: '2026-11-28', revenue: '9500.00', order_count: 3 }
  ];
  const revSeries = buildSalesTrendSeries(multiPoint, 'revenue');
  assert.deepEqual(revSeries.labels, ['Nov 26', 'Nov 27', 'Nov 28']);
  assert.deepEqual(revSeries.values, [12000, 18500.5, 9500]);
  assert.equal(revSeries.peak, 18500.5);

  const orderSeries = buildSalesTrendSeries(multiPoint, 'orders');
  assert.deepEqual(orderSeries.values, [4, 9, 3]);
  assert.equal(orderSeries.peak, 9);
});

test('generateMockRevenueSeries produces expected day counts, formatted labels, and bounded mock values', () => {
  const refDate = new Date(2026, 10, 28, 12, 0, 0);
  const series7 = generateMockRevenueSeries(7, refDate);
  assert.equal(series7.length, 7);
  assert.equal(series7[0]?.date, 'Nov 21');
  assert.equal(series7[6]?.date, 'Nov 27');

  for (const point of series7) {
    assert.ok(point.value >= 1500 && point.value < 2000);
    assert.ok(point.secondary >= 800 && point.secondary < 1100);
  }

  assert.equal(generateMockRevenueSeries(30, refDate).length, 30);
  assert.equal(generateMockRevenueSeries(0, refDate).length, 0);
});

test('parseHslChannelsToCss converts CSS HSL channel tokens safely', () => {
  assert.equal(parseHslChannelsToCss('213 83% 53%'), 'hsl(213 83% 53%)');
  assert.equal(parseHslChannelsToCss('  199   89% 60%  ', 0.16), 'hsl(199 89% 60% / 0.16)');
  assert.equal(parseHslChannelsToCss('214 32% 91%', 2), 'hsl(214 32% 91% / 1)');
  assert.equal(parseHslChannelsToCss(''), null);
  assert.equal(parseHslChannelsToCss(null), null);
});

test('AdminLineChart, Dashboard, Analytics, and Security SFCs meet Chart.js migration constraints and compile cleanly', () => {
  const chartSource = readFileSync(resolve('features/admin/components/AdminLineChart.vue'), 'utf8');
  const chartParsed = parse(chartSource);
  assert.ok(chartParsed.descriptor.template);
  const chartCompiled = compileTemplate({
    source: chartParsed.descriptor.template.content,
    filename: 'AdminLineChart.vue',
    id: 'AdminLineChart.vue'
  });
  assert.equal(chartCompiled.errors.length, 0);
  assert.doesNotMatch(chartSource, /chart\.js\/auto/);
  assert.match(chartSource, /from 'vue-chartjs'/);
  assert.match(chartSource, /ChartJS\.register\(/);
  assert.match(chartSource, /LineController/);
  assert.match(chartSource, /<ClientOnly>/);
  assert.match(chartSource, /<template #fallback>/);
  assert.match(chartSource, /MutationObserver/);
  assert.match(chartSource, /useUIStore/);

  const dashboardSource = readFileSync(resolve('pages/admin/index.vue'), 'utf8');
  const dashboardParsed = parse(dashboardSource);
  assert.ok(dashboardParsed.descriptor.template);
  const dashboardCompiled = compileTemplate({
    source: dashboardParsed.descriptor.template.content,
    filename: 'pages/admin/index.vue',
    id: 'pages/admin/index.vue'
  });
  assert.equal(dashboardCompiled.errors.length, 0);
  assert.match(dashboardSource, /<AdminLineChart/);
  assert.doesNotMatch(dashboardSource, /<polyline/);
  assert.doesNotMatch(dashboardSource, /getTrendPoints/);
  assert.match(dashboardSource, /useSalesService/);
  assert.match(dashboardSource, /sale_api\.view_sale/);

  const analyticsSource = readFileSync(resolve('pages/admin/analytics/index.vue'), 'utf8');
  const analyticsParsed = parse(analyticsSource);
  assert.ok(analyticsParsed.descriptor.template);
  const analyticsCompiled = compileTemplate({
    source: analyticsParsed.descriptor.template.content,
    filename: 'pages/admin/analytics/index.vue',
    id: 'pages/admin/analytics/index.vue'
  });
  assert.equal(analyticsCompiled.errors.length, 0);
  assert.match(analyticsSource, /<AdminLineChart/);
  assert.doesNotMatch(analyticsSource, /from ['"]d3['"]/);
  assert.doesNotMatch(analyticsSource, /<svg viewBox="0 0 800 300"/);
  assert.match(analyticsSource, /timeframe\.value === '7d' \? 7 : 30/);
  assert.match(analyticsSource, /Access Points/);
  assert.match(analyticsSource, /label: 'Gross'/);
  assert.match(analyticsSource, /label: 'Projection'/);

  const securitySource = readFileSync(resolve('pages/admin/security/index.vue'), 'utf8');
  assert.match(securitySource, /<svg viewBox="0 0 100 100"/);
  assert.doesNotMatch(securitySource, /AdminLineChart/);
});
