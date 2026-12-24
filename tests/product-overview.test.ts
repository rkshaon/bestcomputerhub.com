// File: /tests/product-overview.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  activeProductCard,
  buildProductAttentionItems,
  describeAttention,
  PRODUCT_CARD_FILTERS
} from '../utils/productOverview.ts';
import type { ProductOverview } from '../types/product';

function overview(patch: Partial<ProductOverview> = {}): ProductOverview {
  return {
    total: 100, new_last_30_days: 4, available: 80, out_of_stock: 10, upcoming: 10, zero_price: 0,
    needs_attention: 0, no_image: 0, no_category: 0, no_brand: 0, no_warranty: 0,
    pending_reviews: null, unanswered_questions: null, best_seller_30d: null,
    ...patch
  };
}

const none = { isZero: false, isOutOfStock: false, isInStock: false, isUpcoming: false };

test('activeProductCard returns the single filter that is on', () => {
  assert.equal(activeProductCard(none), null);
  assert.equal(activeProductCard({ ...none, isOutOfStock: true }), 'outOfStock');
  assert.equal(activeProductCard({ ...none, isInStock: true }), 'available');
  assert.equal(activeProductCard({ ...none, isUpcoming: true }), 'upcoming');
  assert.equal(activeProductCard({ ...none, isZero: true }), 'zeroPrice');
});

test('activeProductCard is null when several filters are on', () => {
  assert.equal(activeProductCard({ ...none, isZero: true, isUpcoming: true }), null);
});

test('total maps to no filter and the others to one each', () => {
  assert.equal(PRODUCT_CARD_FILTERS.total, null);
  assert.equal(new Set(Object.values(PRODUCT_CARD_FILTERS).filter(Boolean)).size, 4);
});

test('describeAttention lists only the non-zero parts', () => {
  assert.equal(describeAttention({ no_image: 3, no_category: 0, no_brand: 2, no_warranty: 0 }), '3 no image · 2 no brand');
  assert.equal(describeAttention({ no_image: 0, no_category: 0, no_brand: 0, no_warranty: 0 }), 'All products complete');
  assert.equal(describeAttention({ no_image: 1, no_category: 0, no_brand: 0, no_warranty: 7700 }), '1 no image · 7700 no warranty');
  assert.equal(describeAttention({ no_image: 0, no_category: 0, no_brand: 0, no_warranty: 5 }), '5 no warranty');
});

test('attention items skip zero and not-permitted (null) counts', () => {
  assert.deepEqual(buildProductAttentionItems(null), []);
  assert.deepEqual(buildProductAttentionItems(overview()), []);

  const items = buildProductAttentionItems(overview({
    needs_attention: 5, no_image: 5, zero_price: 2, pending_reviews: 0, unanswered_questions: 3
  }));
  assert.deepEqual(items.map((i) => i.key), ['products-no-image', 'products-zero-price', 'questions-unanswered']);
  assert.equal(items[1]?.to, '/admin/products?is_zero=true');
  assert.equal(items[2]?.count, 3);
});

test('no image, no category and no brand are separate items that open the filtered list', () => {
  const items = buildProductAttentionItems(overview({
    needs_attention: 9, no_image: 4, no_category: 2, no_brand: 7
  }));
  assert.deepEqual(
    items.map((i) => [i.key, i.count, i.to]),
    [
      ['products-no-image', 4, '/admin/products?no_image=true'],
      ['products-no-category', 2, '/admin/products?no_category=true'],
      ['products-no-brand', 7, '/admin/products?brands=0']
    ]
  );
});

test('no warranty is its own dashboard item that opens the filtered list, after no brand', () => {
  const items = buildProductAttentionItems(overview({ no_brand: 1, no_warranty: 7700, zero_price: 2 }));
  assert.deepEqual(
    items.map((i) => [i.key, i.count, i.to, i.tone]),
    [
      ['products-no-brand', 1, '/admin/products?brands=0', 'warning'],
      ['products-no-warranty', 7700, '/admin/products?no_warranty=true', 'warning'],
      ['products-zero-price', 2, '/admin/products?is_zero=true', 'danger']
    ]
  );
});

test('an overview from a backend without no_warranty shows nothing extra', () => {
  const old = { ...overview({ no_image: 2 }) } as Partial<ProductOverview>;
  delete old.no_warranty;
  assert.deepEqual(buildProductAttentionItems(old as ProductOverview).map((i) => i.key), ['products-no-image']);
});

test('products page reads the no-image / no-category links and sends has_image / has_category', () => {
  const page = readFileSync(resolve(process.cwd(), 'pages/admin/products/index.vue'), 'utf8');
  assert.ok(page.includes("route.query.no_image === 'true'"));
  assert.ok(page.includes("route.query.no_category === 'true'"));
  assert.ok(page.includes('has_image: hasImageParam.value'));
  assert.ok(page.includes('has_category: hasCategoryParam.value'));
  assert.ok(page.includes('noImageFilter.value || noCategoryFilter.value'));

  const service = readFileSync(resolve(process.cwd(), 'composables/useProductService.ts'), 'utf8');
  assert.ok(service.includes("qParams.append('has_image'"));
  assert.ok(service.includes("qParams.append('has_category'"));
});

test('products page wires the overview cards and the dashboard shows the panel first', () => {
  const page = readFileSync(resolve(process.cwd(), 'pages/admin/products/index.vue'), 'utf8');
  assert.ok(page.includes('<ProductOverviewCards'));
  assert.ok(page.includes('getProductsOverview()'));
  assert.ok(page.indexOf('<ProductOverviewCards') < page.indexOf('<ProductFilterBar'));

  const dash = readFileSync(resolve(process.cwd(), 'pages/admin/index.vue'), 'utf8');
  assert.ok(dash.includes('<DashboardAttentionPanel'));
  assert.ok(dash.indexOf('<DashboardAttentionPanel') < dash.indexOf('<DashboardPeriodHeader'));
  assert.ok(dash.includes("hasPermission('product_api.view_product')"));
});
