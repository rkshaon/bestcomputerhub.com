// File: /tests/campaign-wiring.test.ts
// #751: sales campaigns are wired into the admin panel and the storefront.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { collectRichTextBlocks } from '../utils/cms.ts';
import { mapOrderDetail } from '../utils/order.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('the service uses the campaign endpoints with trailing slashes and PATCH for edits', () => {
  const src = read('composables/useCampaignService.ts');
  assert.match(src, /'\/api\/v1\/campaigns\/'/);
  assert.match(src, /method: 'PATCH'/);
  assert.doesNotMatch(src, /method: 'PUT'/);
  for (const action of ['preview', 'publish', 'refresh-products', 'cancel', 'clone']) {
    assert.match(src, new RegExp(`${action}/`), action);
  }
  assert.match(src, /start_now: Boolean\(options\.startNow\)/);
});

test('the two public reads are sent without a login', () => {
  const src = read('composables/useCampaignService.ts');
  assert.equal((src.match(/isPublic: true/g) ?? []).length, 2);
});

test('the admin module is permission-gated and in the sidebar', () => {
  const perms = read('composables/useAdminPermissions.ts');
  assert.match(perms, /campaign_api\.view_campaign/);
  assert.match(perms, /campaign_api\.delete_campaign/);
  assert.match(read('layouts/admin.vue'), /href: '\/admin\/campaigns'/);
});

test('publish and cancel are separate permissions on the pages', () => {
  const util = read('utils/campaign.ts');
  assert.match(util, /campaign_api\.publish_campaign/);
  assert.match(util, /campaign_api\.cancel_campaign/);
  const list = read('pages/admin/campaigns/index.vue');
  assert.match(list, /hasPermission\(CAMPAIGN_PERMISSIONS\.publish\)/);
  assert.match(list, /hasPermission\(CAMPAIGN_PERMISSIONS\.cancel\)/);
});

test('the edit page locks a live campaign and sends only its editable fields', () => {
  const page = read('pages/admin/campaigns/[id].vue');
  assert.match(page, /isLive/);
  assert.match(page, /buildCampaignPayload\(form\.value, phase\.value\)/);
  assert.match(page, /extractCampaignConflicts/);
});

test('the storefront page loads by slug, renders CMS text first and never computes a price', () => {
  const page = read('pages/campaign/[slug].vue');
  assert.match(page, /getPublicCampaign/);
  assert.match(page, /campaign: slug\.value/);
  assert.match(page, /server-time/);
  const content = page.indexOf('data-testid="campaign-content"');
  const grid = page.indexOf('data-testid="campaign-products"');
  assert.ok(content > -1 && grid > content, 'CMS content comes before the product grid');
  assert.doesNotMatch(page, /discount_value\s*\*/);
});

test('the product list forwards the campaign filter', () => {
  assert.match(read('composables/useProductService.ts'), /qParams\.append\('campaign', params\.campaign\)/);
});

test('cards and the product page show the campaign name in the badge', () => {
  for (const file of [
    'components/commerce/ProductCard.vue',
    'components/commerce/RelatedProductCard.vue',
    'pages/product/[slug].vue'
  ]) {
    assert.match(read(file), /campaignBadgeText\(product\.campaign\.name/, file);
  }
});

test('the product page counts down to the campaign end, not the staff-visible raw discount end', () => {
  assert.match(read('pages/product/[slug].vue'), /product\.value\?\.campaign\?\.ends_at \?\? product\.value\?\.discount_ends_at/);
});

test('footer and homepage link to live campaigns', () => {
  assert.match(read('components/layout/Footer.vue'), /liveCampaigns/);
  assert.match(read('pages/index.vue'), /<HomeLiveCampaigns \/>/);
  assert.match(read('composables/useLiveCampaigns.ts'), /storefront-live-campaigns/);
});

test('admin product rows name the live and the scheduled campaign', () => {
  const cell = read('features/admin/products/components/ProductPriceCell.vue');
  assert.match(cell, /product\.campaign/);
  assert.match(cell, /product\.scheduled_campaign/);
});

test('rich-text blocks skip archived sections and empty blocks', () => {
  const blocks = collectRichTextBlocks([
    { content: [{ type: 'rich_text', value: { body: '<p>Hello</p>', alignment: 'center' } }] },
    { archived: true, content: [{ type: 'rich_text', value: { body: '<p>Hidden</p>' } }] },
    { is_active: false, content: [{ type: 'rich_text', value: { body: '<p>Off</p>' } }] },
    { content: [{ type: 'heading', value: {} }, { type: 'rich_text', value: { body: '' } }] },
    null
  ]);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0]?.alignment, 'center');
  assert.deepEqual(collectRichTextBlocks(undefined), []);
});

test('an order line keeps its campaign name', () => {
  const order = mapOrderDetail({
    id: 1, status: 'PENDING', invoice_number: 'INV-1', items: [
      { id: 1, product_variant: { id: 2, sku: 'S' }, product_name: 'Phone', quantity: 1,
        unit_price: '80.00', original_unit_price: '100.00', campaign_name: ' Eid Sale ', line_total: '80.00' },
      { id: 2, product_variant: { id: 3, sku: 'T' }, product_name: 'Case', quantity: 1,
        unit_price: '10.00', campaign_name: '', line_total: '10.00' }
    ]
  } as never);
  assert.equal(order.items[0]?.campaignName, 'Eid Sale');
  assert.equal(order.items[1]?.campaignName, undefined);
  assert.match(read('components/commerce/OrderDetailView.vue'), /item\.campaignName/);
});

test('the campaign page seeds its first products page from the async data, so it survives hydration', () => {
  const page = read('pages/campaign/[slug].vue');
  assert.match(page, /const \{ data: firstPage \} = await useAsyncData\(/);
  assert.match(page, /ref<Product\[\]>\(firstPage\.value\?\.results \?\? \[\]\)/);
  // Plain refs filled inside an async-data handler are empty after hydration.
  assert.doesNotMatch(page, /await loadProducts\(\);\s*return true/);
});

test('the cart page and drawer show the struck-through price and the campaign name', () => {
  const page = read('pages/cart.vue');
  assert.match(page, /getCartLinePricing\(item\.product\)/);
  assert.match(page, /data-testid="cart-campaign-name"/);
  assert.match(read('components/commerce/CartDrawer.vue'), /line-through/);
});

test('the admin campaigns list headlines the discounted count and the refresh message reports it', () => {
  assert.match(read('pages/admin/campaigns/index.vue'), /item\.discounted_count/);
  assert.match(read('features/admin/campaigns/composables/useCampaignWorkflows.ts'), /result\.discounted_count/);
  assert.match(read('pages/admin/campaigns/[id].vue'), /bannerPickerLabel\(banner\)/);
});

test('a finished campaign page lets staff unlink banners and the page but add nothing', () => {
  const page = read('pages/admin/campaigns/[id].vue');
  assert.match(page, /const canUnlink = computed/);
  assert.match(page, /finished\.value \? pages\.value\.filter/);
  assert.match(page, /finished\.value \? banners\.value\.filter/);
  assert.match(page, /lockEverything && !canUnlink/);
});
