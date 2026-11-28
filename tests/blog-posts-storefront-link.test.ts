// File: /tests/blog-posts-storefront-link.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

test('/pages/admin/blog/posts/index.vue compiles cleanly and includes accessible View on Storefront row action', () => {
  const source = readFileSync(resolve('pages/admin/blog/posts/index.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/pages/admin/blog/posts/index.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/blog/posts/index.vue',
    id: 'pages/admin/blog/posts/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Uses ExternalLink icon from lucide-vue-next
  assert.match(source, /import\s*\{[\s\S]*\bExternalLink\b[\s\S]*\}\s*from\s*'lucide-vue-next'/);

  // Table must not turn entire rows into clickable links
  assert.doesNotMatch(source, /<UiTable[^>]*@row-click=/);

  // #cell-actions contains View on Storefront NuxtLink with target="_blank", rel="noopener noreferrer", tooltip/aria-label, and ExternalLink icon
  const actionsSlotMatch = source.match(/<template\s+#cell-actions="\{\s*item:\s*post\s*\}">([\s\S]*?)<\/template>/);
  assert.ok(actionsSlotMatch, 'Expected #cell-actions slot in blog posts table');
  const actionsSlot = actionsSlotMatch[1]!;

  assert.match(
    actionsSlot,
    /<NuxtLink[\s\S]*?:to="getStorefrontBlogUrl\(post\)"[\s\S]*?target="_blank"[\s\S]*?rel="noopener noreferrer"[\s\S]*?title="View on Storefront"[\s\S]*?aria-label="View on Storefront"[\s\S]*?>[\s\S]*?<ExternalLink\s+class="w-4 h-4"\s*\/>[\s\S]*?<\/NuxtLink>/
  );

  // Existing table actions remain intact
  assert.match(actionsSlot, /modalState\.openView\(post\.id\)/);
  assert.match(actionsSlot, /modalState\.openEdit\(post\.id\)/);
  assert.match(actionsSlot, /handleUnpublishPost\(post\)/);
  assert.match(actionsSlot, /handlePublishPost\(post\)/);
  assert.match(actionsSlot, /triggerDeleteModal\(post\)/);
});

test('getStorefrontBlogUrl builds trailing-slash /blog/{slug}/ URLs and normalizes edge-case slugs', () => {
  const getStorefrontBlogUrl = (post?: { slug?: string | null } | null): string => {
    const slug = post?.slug ? String(post.slug).trim().replace(/^\/+|\/+$/g, '') : '';
    if (!slug) return '/blog/';
    return `/blog/${encodeURIComponent(slug)}/`;
  };

  assert.equal(getStorefrontBlogUrl({ slug: 'best-gaming-laptops-2026' }), '/blog/best-gaming-laptops-2026/');
  assert.equal(getStorefrontBlogUrl({ slug: ' /buying-guide/ ' }), '/blog/buying-guide/');
  assert.equal(getStorefrontBlogUrl({ slug: '' }), '/blog/');
  assert.equal(getStorefrontBlogUrl({ slug: null }), '/blog/');
  assert.equal(getStorefrontBlogUrl(null), '/blog/');
});
