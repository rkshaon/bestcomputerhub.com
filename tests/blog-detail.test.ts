// File: /tests/blog-detail.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import { sanitizeCmsHtml } from '../utils/cms';
import { decodeHtmlEntities } from '../utils/index';

test('/pages/blog/[slug].vue compiles cleanly and matches product details 2-column layout and contracts', () => {
  const source = readFileSync(resolve('pages/blog/[slug].vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/pages/blog/[slug].vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/blog/[slug].vue',
    id: 'pages/blog/[slug].vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Matches /pages/product/[slug].vue outer container, spacing, and 2-column 8:4 / 9:3 layout
  assert.match(source, /bg-muted\/30 border-b/);
  assert.doesNotMatch(source, /sticky top-0 z-30/);
  assert.match(source, /grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-10 items-start/);
  assert.match(source, /lg:col-span-8 xl:col-span-9/);
  assert.match(source, /lg:col-span-4 xl:col-span-3 flex flex-col gap-4 sm:gap-6 lg:self-start/);

  // Reading progress bar sits cleanly above mobile BottomNav without overlapping Header
  assert.match(source, /bottom-\[calc\(3\.5rem\+1px\+env\(safe-area-inset-bottom,0px\)\)\] md:bottom-0/);

  // Compact article card + sanitized .cms-prose body + collapsible TOC
  assert.match(source, /bg-card text-card-foreground border border-border\/80 rounded-2xl p-4 sm:p-6 lg:p-8 shadow-sm/);
  assert.match(source, /sanitizeCmsHtml/);
  assert.match(source, /class="cms-prose max-w-none/);
  assert.match(source, /aria-controls="article-toc-nav"/);
  assert.match(source, /:aria-expanded="isTocOpen"/);

  // Sidebar widgets remain in exact DOM order: Recommended Posts -> Blog Categories -> Product Suggestions
  const templateContent = parsed.descriptor.template.content;
  const recIdx = templateContent.indexOf('Recommended Posts');
  const catIdx = templateContent.indexOf('Blog Categories');
  const prodIdx = templateContent.indexOf('Product Suggestions');
  assert.ok(recIdx !== -1 && catIdx !== -1 && prodIdx !== -1, 'All 3 sidebar widgets must exist');
  assert.ok(recIdx < catIdx && catIdx < prodIdx, 'Sidebar widgets must render in exact required order');

  // Mobile visual ordering prioritizes Product Suggestions before Recommended Posts & Categories
  assert.match(source, /aria-labelledby="sidebar-product-suggestions-heading"\s+class="order-1 lg:order-none/);
  assert.match(source, /aria-labelledby="sidebar-recommended-posts-heading"\s+class="order-2 lg:order-none/);
  assert.match(source, /aria-labelledby="sidebar-blog-categories-heading"\s+class="order-3 lg:order-none/);

  assert.match(source, /getMostViewedBlogPosts\(\{\s*page:\s*1,\s*page_size:\s*5\s*\}\)/);
  assert.match(source, /getBlogCategories\(\{\s*page:\s*1,\s*page_size:\s*8\s*\}\)/);
  assert.match(source, /getProductsList\(\{\s*page_size:\s*2,\s*ordering:\s*'popularity'\s*\}\)/);
  assert.match(source, /<CommerceRelatedProductCard/);
  assert.match(source, /to="\/shop-now\/"/);
  assert.match(source, /to="\/blog\/categories\/"/);
  assert.match(source, /See All Categories/);
  assert.match(source, /\/blog\/\?category_slug=/);

  // Responsive breadcrumb/utility strip, single footer share area, mobile category picker clearance, and UX polish
  assert.match(source, /flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3/);
  assert.match(source, /<UiBreadcrumbs :items="breadcrumbItems" class="w-full sm:w-auto min-w-0 sm:flex-1" \/>/);
  assert.match(source, /aria-label="Article categories"/);

  const headerStart = source.indexOf('<header');
  const headerEnd = source.indexOf('</header>');
  assert.ok(headerStart !== -1 && headerEnd > headerStart, 'Article header must exist');
  const headerMarkup = source.slice(headerStart, headerEnd);
  assert.doesNotMatch(headerMarkup, /copyToClipboard|shareArticle|Share Article/);
  assert.match(source, /<!-- 9\. Footer Actions -->[\s\S]*@click="copyToClipboard"[\s\S]*@click="shareArticle"/);

  assert.match(source, /fixed inset-0 bg-black\/40 z-\[55\] sm:hidden/);
  assert.match(source, /fixed inset-x-4 top-32 max-h-\[calc\(100dvh-9\.5rem\)\]/);
  assert.match(source, /border-l border-primary\/20/);
  assert.match(source, /v-if="isTagsLoading"/);
  assert.match(source, /focusActiveEditor\(activeField\)/);
  assert.doesNotMatch(source, /text-amber-500/);
  assert.match(source, /text-warning/);

  // Preserved out-of-scope contracts (typography scaling, TOC hydration, anchor offset, reading progress)
  assert.match(source, /:class="\['cms-prose-content', fontSizeClass\]"/);
  assert.match(source, /isTocOpen\.value = window\.innerWidth >= 768/);
  assert.match(source, /scroll-mt-28 md:scroll-mt-32/);
  assert.match(source, /aria-label="Article reading progress"/);

  // Featured blog image uses a responsive 16:9 landscape container with centered object-cover and matching skeleton
  assert.match(source, /<div class="aspect-\[16\/9\] w-full bg-muted rounded-xl sm:rounded-2xl"><\/div>/);
  assert.match(
    source,
    /<!-- 5\. Featured Image -->[\s\S]*v-if="post\.featured_image"[\s\S]*class="w-full aspect-\[16\/9\] rounded-xl sm:rounded-2xl overflow-hidden[\s\S]*:src="post\.featured_image"[\s\S]*:alt="featuredImageAlt"[\s\S]*class="w-full h-full object-cover object-center"/
  );

  // Audit bug fixes & SSR 404 + centralized admin permissions
  assert.doesNotMatch(source, /v-vmodel/);
  assert.doesNotMatch(source, /Was this article helpful/i);
  assert.doesNotMatch(source, /\/blog\/category\//);
  assert.doesNotMatch(source, /post\.tags/);
  assert.match(source, /getBlogPostTags/);
  assert.match(source, /v-for="tag in postTags"/);
  assert.match(source, /setResponseStatus/);
  assert.match(source, /useAdminPermissions/);
  assert.match(source, /useSiteConfig/);
});

test('sanitizeCmsHtml + heading ID injection preserves safe headings and strips unsafe markup', () => {
  const raw = `
    <h2 class="text-xl">\n  RTX 5080 &amp; Architecture\n</h2>
    <p>Benchmark summary</p>
    <script>alert("xss")</script>
    <h3>Thermal Performance</h3>
  `;
  const clean = sanitizeCmsHtml(raw);
  assert.doesNotMatch(clean, /<script>/i);

  const toc: Array<{ id: string; text: string; level: number }> = [];
  let index = 0;
  const processed = clean.replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi, (fullMatch, levelStr, attrs, innerHtml) => {
    const rawText = String(innerHtml).replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim();
    if (!rawText) return fullMatch;
    const slugPart = rawText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
    const id = `heading-${index++}-${slugPart}`;
    toc.push({ id, text: decodeHtmlEntities(rawText), level: parseInt(levelStr, 10) });
    return `<h${levelStr} id="${id}" class="scroll-mt-28 md:scroll-mt-32">${innerHtml}</h${levelStr}>`;
  });

  assert.equal(toc.length, 2);
  assert.deepEqual(toc[0], {
    id: 'heading-0-rtx-5080-amp-architecture',
    text: 'RTX 5080 & Architecture',
    level: 2
  });
  assert.deepEqual(toc[1], {
    id: 'heading-1-thermal-performance',
    text: 'Thermal Performance',
    level: 3
  });
  assert.match(processed, /id="heading-0-rtx-5080-amp-architecture"/);
  assert.match(processed, /id="heading-1-thermal-performance"/);
});
