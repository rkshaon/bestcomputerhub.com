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

test('edit dialog pre-fills once the async entity actually resolves (#546)', () => {
  const modalSource = readFileSync(
    resolve('features/admin/price-watch/components/CompetitorLinkModal.vue'),
    'utf8'
  );

  // `link` arrives asynchronously after `isOpen` turns true (useAdminModalState
  // fetches it); the pre-fill watcher must react to the link itself, not only
  // to isOpen, or it can fire before the entity has resolved and never again.
  assert.match(modalSource, /watch\(\s*\[\s*\(\)\s*=>\s*props\.isOpen,\s*\(\)\s*=>\s*props\.link\s*\]/);

  // It must wait for the entity before pre-filling in edit mode…
  assert.match(modalSource, /isEditMode\.value\s*&&\s*!link/);
  // …and never populate empty values over a link that just hasn't arrived yet.
  assert.doesNotMatch(modalSource, /url\.value = props\.link\?\.url/);
});

test('price insights shows every linked product by default, no search required (#544)', () => {
  const source = readFileSync(
    resolve('pages/admin/price-insights/index.vue'),
    'utf8'
  );

  // The default (no product selected) view lists every link via the
  // existing product-links endpoint, not a fresh per-product fetch.
  assert.match(source, /priceWatchService\.getLinks\(\{ page_size: 1000 \}\)/);
  assert.match(source, /allLinksColumns/);
  assert.match(source, /All linked products/);

  // Paginated with the standard admin list controls - never the whole table at once.
  assert.match(source, /<UiPagination/);
  assert.match(source, /AdminFilterSelect/);

  // Selecting a linked product drops into the existing comparison view.
  assert.match(source, /loadComparison\(group\.product\)/);
});

test('price insights lists one row per product, not per link (#548)', () => {
  const source = readFileSync(
    resolve('pages/admin/price-insights/index.vue'),
    'utf8'
  );

  // Links are grouped client-side by product id - there is no backend
  // endpoint for a distinct-products query.
  assert.match(source, /linkedProductGroups/);
  assert.match(source, /byProduct\.get\(key\)/);
  assert.match(source, /pagedLinkedProducts/);

  // The top-level row shows which competitors are linked and when the
  // product was last updated, not a competitor's own status/price/actions -
  // those stay in the per-product drill-down only.
  assert.match(source, /competitorNames/);

  const columnsMatch = source.match(/const allLinksColumns[^;]*;/);
  assert.ok(columnsMatch, 'allLinksColumns definition not found');
  const columnsSource = columnsMatch![0];
  assert.doesNotMatch(columnsSource, /Fetch status|Their price/);

  // Per-link actions (refresh/edit/delete) only ever target a link id from
  // the per-product drill-down now, never from the grouped product list.
  assert.doesNotMatch(source, /modalState\.openEdit\(link\.id\)|modalState\.openDelete\(link\.id\)|queueRefresh\(link\.id\)/);
});

test('a deep link from the product modal opens its comparison directly (#544)', () => {
  const source = readFileSync(
    resolve('pages/admin/price-insights/index.vue'),
    'utf8'
  );

  assert.match(source, /route\.query\.productId/);
  assert.match(source, /productService\.getProductDetails\(/);
});

test('product modal shows a read-only, permission-gated competitor panel (#544)', () => {
  const source = readFileSync(
    resolve('components/admin/ProductDetailsModal.vue'),
    'utf8'
  );

  // Gated the same way as the Price Insights page itself.
  assert.match(source, /hasPermission\('price_watch_api\.view_competitorproductlink'\)/);
  assert.match(source, /v-if="canViewCompetitorPrices"/);

  // Fetched only while the modal is open for this product - never eagerly.
  assert.match(source, /watch\(\s*\[\s*\(\)\s*=>\s*props\.isOpen,\s*\(\)\s*=>\s*props\.product\?\.id\s*\]/);
  assert.match(source, /priceWatchService\.getProductPrices\(/);

  // Links out to the full table/history instead of duplicating that CRUD surface.
  assert.match(source, /\/admin\/price-insights\/\?productId=/);
  assert.doesNotMatch(source, /queueLinkRefresh|createLink|updateLink|deleteLink/);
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
