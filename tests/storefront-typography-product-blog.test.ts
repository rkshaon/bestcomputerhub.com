// File: /tests/storefront-typography-product-blog.test.ts
// #720: the product page, the blog post page and the product cards follow the storefront
// typography and layout standard in docs/agent-context/design-system.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('product page: H1 is 24px phones / 26px sm+ at weight 700, price weight 700, card padding 16/24', () => {
  const page = read('pages/product/[slug].vue');
  assert.match(page, /<h1 class="text-2xl sm:text-\[26px\] font-display font-bold tracking-tight/);
  assert.match(page, /<h1 class="text-2xl sm:text-\[26px\] font-bold font-display">Product Unavailable<\/h1>/);
  assert.doesNotMatch(page, /font-black/);
  assert.match(page, /bg-card border rounded-2xl p-4 sm:p-6">/);
  assert.match(page, /text-xl sm:text-2xl font-display font-bold text-foreground group-hover\/edit:text-primary/);
});

test('blog post: H1 24px/26px, long-form text 16px by default, sidebar widget titles are H3 20px', () => {
  const page = read('pages/blog/[slug].vue');
  assert.match(page, /text-2xl sm:text-\[26px\] font-display font-bold tracking-tight leading-snug text-foreground break-words/);
  assert.match(page, /default:\s+return 'text-base leading-relaxed';/);
  assert.match(page, /case 'large':\s+return 'text-lg leading-relaxed';/);
  assert.match(page, /case 'xlarge':\s+return 'text-xl leading-relaxed';/);
  for (const id of ['sidebar-recommended-posts-heading', 'sidebar-blog-categories-heading', 'sidebar-product-suggestions-heading']) {
    assert.match(page, new RegExp(`<h3 id="${id}" class="text-\\[20px\\] font-display font-bold`));
  }
  // Related article card titles use the card title token (14px, up to 3 lines).
  assert.match(page, /<h3 class="font-display font-bold text-sm leading-snug[^"]*line-clamp-3">/);
});

test('product cards: the name is 14px on every screen and wraps to at most 3 lines', () => {
  const card = read('components/commerce/ProductCard.vue');
  const related = read('components/commerce/RelatedProductCard.vue');
  assert.match(card, /<h3 class="font-bold text-sm line-clamp-3 min-h-\[3\.6rem\]/);
  assert.match(related, /<h3 class="font-bold text-sm [^"]*line-clamp-3 [^"]*min-h-\[3\.6rem\]/);
  assert.doesNotMatch(card, /<h3 class="font-bold text-xs/);
});
