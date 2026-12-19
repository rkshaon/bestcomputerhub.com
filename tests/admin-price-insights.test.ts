// File: /tests/admin-price-insights.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  deltaClass,
  fetchStatusMeta,
  formatDelta,
  formatFetchedAt,
  formatWatchPrice
} from '../utils/priceWatchDisplay';

test('price display never fabricates an amount', () => {
  assert.equal(formatWatchPrice(null), '—');
  assert.equal(formatWatchPrice(undefined), '—');
  assert.equal(formatWatchPrice(''), '—');
  assert.equal(formatWatchPrice('900.00'), 'Tk 900.00');
  assert.notEqual(formatWatchPrice(null), 'Tk 0.00', 'a missing price must never read as zero');
});

test('fetch status chips cover every outcome, including never fetched', () => {
  assert.equal(fetchStatusMeta(null).label, 'Not fetched yet');
  assert.equal(fetchStatusMeta('OK').label, 'Fetched');
  assert.equal(fetchStatusMeta('NO_PRICE').label, 'No price published');
  assert.equal(fetchStatusMeta('BLOCKED').label, 'Blocked');
  assert.equal(fetchStatusMeta('NETWORK_ERROR').label, 'Network error');
  assert.match(fetchStatusMeta('BLOCKED').class, /destructive/);
});

test('deltas are backend-computed and only formatted here', () => {
  assert.equal(
    formatDelta({ delta: '-100.00', delta_percent: '-10.00' }),
    '-Tk 100.00 (-10%)'
  );
  assert.equal(
    formatDelta({ delta: '50.00', delta_percent: '5.00' }),
    'Tk 50.00 (+5%)'
  );
  assert.equal(formatDelta({ delta: null, delta_percent: null }), '—');

  // Negative delta = competitor cheaper than us.
  assert.match(deltaClass({ delta: '-100.00' }), /destructive/);
  assert.match(deltaClass({ delta: '50.00' }), /emerald/);
  assert.equal(deltaClass({ delta: null }), 'text-muted-foreground');

  assert.equal(formatFetchedAt(null), 'never');
  assert.match(formatFetchedAt('2026-12-20T10:00:00Z'), /^fetched /);
});

test('price insights page displays backend values and queues refreshes', () => {
  const source = readFileSync(
    resolve('pages/admin/price-insights/index.vue'),
    'utf8'
  );

  // Values are formatted, never recalculated client-side.
  assert.match(source, /formatDelta\(row\)/);
  assert.match(source, /formatWatchPrice\(row\.price\)/);
  assert.match(source, /formatWatchPrice\(comparison\.our_price\)/);

  // Refresh queues a background job and says so - never an instant fetch.
  assert.match(source, /priceWatchService\.queueLinkRefresh\(/);
  assert.match(source, /the price appears after the background fetch runs/);

  // Permission gating for viewing, managing and refreshing.
  assert.match(source, /hasPermission\('price_watch_api\.view_competitorproductlink'\)/);
  assert.match(source, /hasPermission\('price_watch_api\.add_competitorproductlink'\)/);
  assert.match(source, /hasPermission\('price_watch_api\.refresh_competitor_prices'\)/);
});

test('link management is URL-driven and saving never fetches', () => {
  const modalSource = readFileSync(
    resolve('features/admin/price-watch/components/CompetitorLinkModal.vue'),
    'utf8'
  );
  const pageSource = readFileSync(
    resolve('pages/admin/price-insights/index.vue'),
    'utf8'
  );

  assert.match(pageSource, /useAdminModalState<CompetitorProductLink>/);
  assert.match(pageSource, /modalState\.openCreate\(\)/);
  assert.match(pageSource, /modalState\.openEdit\(row\.link_id\)/);
  assert.match(pageSource, /modalState\.openDelete\(row\.link_id\)/);

  // The dialog records a URL only - the copy says the price comes later.
  assert.match(modalSource, /never fetches a price|never instantly/);
  assert.match(modalSource, /priceWatchService\.createLink\(/);
  // …and it never triggers any fetch or refresh call of its own.
  assert.doesNotMatch(modalSource, /queueLinkRefresh|fetchLink|refreshLink/);
});

test('competitor management treats competitors as data', () => {
  const source = readFileSync(
    resolve('pages/admin/competitors/index.vue'),
    'utf8'
  );
  const formSource = readFileSync(
    resolve('features/admin/price-watch/components/CompetitorFormModal.vue'),
    'utf8'
  );

  assert.match(source, /useAdminModalState<Competitor>/);
  assert.match(source, /hasPermission\('price_watch_api\.view_competitor'\)/);
  assert.match(formSource, /Competitors are data/);
  assert.match(formSource, /priceWatchService\.createCompetitor\(/);
});
