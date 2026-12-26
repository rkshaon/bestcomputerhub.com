// File: /tests/storefront-typography-account-order.test.ts
// #723: the customer order page and the My Account shell follow the storefront typography and
// layout standard in docs/agent-context/design-system.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const shell = read('pages/my-account.vue');
const orderPage = read('pages/my-account/orders/[id].vue');
const detailView = read('components/commerce/OrderDetailView.vue');
const H1 = 'class="text-2xl sm:text-\\[26px\\] font-display font-bold"';

test('the shell uses the grey breadcrumb strip and standard offset, with no hero and no nested main', () => {
  assert.match(shell, /<div class="bg-muted\/30 border-b">\s*<div class="container mx-auto px-4 py-2 sm:py-2\.5">\s*<UiBreadcrumbs :items="breadcrumbs" \/>/);
  assert.match(shell, /container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8 space-y-6/);
  assert.doesNotMatch(shell, /pt-28|md:pt-32|-mt-8|radial-gradient/);
  assert.doesNotMatch(shell, /<main/);
  assert.doesNotMatch(orderPage, /min-h-screen|<main/);
});

test('the account name is not a heading; every My Account page has exactly one H1', () => {
  assert.doesNotMatch(shell, /<h[1-6]/);
  assert.match(shell, /<p class="text-xl font-display font-bold text-foreground">\{\{ displayName \}\}<\/p>/);
  const pages: Array<[string, string]> = [
    ['pages/my-account/index.vue', 'Profile Details'],
    ['pages/my-account/addresses.vue', 'Saved Addresses'],
    ['pages/my-account/security.vue', 'Security Settings'],
    ['pages/my-account/orders/index.vue', 'Recent Orders']
  ];
  for (const [path, title] of pages) {
    const source = read(path);
    assert.match(source, new RegExp(`<h1 ${H1}>${title}</h1>`), path);
    assert.equal((source.match(/<h1[ >]/g) || []).length, 1, path);
  }
  assert.match(orderPage, new RegExp(`<h1 class="text-2xl sm:text-\\[26px\\] font-display font-bold">Order Details: `));
  assert.equal((orderPage.match(/<h1[ >]/g) || []).length, 1);
});

test('order detail: section titles are H3 at 20px, status and total are weight 700', () => {
  assert.doesNotMatch(detailView, /font-black|font-extrabold|<h3[^>]*text-lg/);
  assert.match(detailView, /cn\('text-xl font-display font-bold', currentStatus\.color\)/);
  assert.match(detailView, /<div class="flex justify-between font-bold text-lg pt-2"><p>Grand Total<\/p>/);
  for (const title of ['Order Items', 'Shipping Address', 'Billing Address', 'Customer Details', 'Payment Information']) {
    assert.match(detailView, new RegExp(`<h3[^>]*class="text-xl font-bold[^"]*">${title}</h3>`), title);
  }
});
