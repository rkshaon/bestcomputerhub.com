// File: /tests/blog-tag-filter-navigation.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { parse, compileTemplate } from '@vue/compiler-sfc';

test('useBlogService.getBlogPosts forwards tag_slug and combines cleanly with category_slug, search, status, and pagination', async () => {
  const requests: Array<{ url: string; options: Record<string, any> }> = [];

  (globalThis as any).__mockBlogTagFilterApiClient = () => ({
    request: async (url: string, options: Record<string, any>) => {
      requests.push({ url, options });
      return {
        count: 0,
        next: null,
        previous: null,
        results: []
      };
    }
  });

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (context.parentURL?.includes('/composables/useBlogService.ts')) {
        if (specifier === './useApiClient') {
          return { url: 'mock:blogTagFilterApiClient', shortCircuit: true };
        }
        if (specifier === './useToast') {
          return { url: 'mock:blogTagFilterToast', shortCircuit: true };
        }
        if (specifier === '@/mock/data') {
          return { url: 'mock:blogTagFilterMockData', shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:blogTagFilterApiClient') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBlogTagFilterApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogTagFilterToast') {
        return {
          format: 'module',
          source: 'export const extractErrorMessage = (err, fallback) => err?.message || fallback;',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogTagFilterMockData') {
        return {
          format: 'module',
          source: 'export const blogPosts = [];',
          shortCircuit: true
        };
      }
      return nextLoad(url, context);
    }
  });

  try {
    const blogServiceUrl = pathToFileURL(resolve(process.cwd(), 'composables/useBlogService.ts')).href;
    const { useBlogService } = await import(`${blogServiceUrl}?t=${Date.now()}`);
    const service = useBlogService();

    // 1. Tag slug combined with category_slug, search, status, and page
    await service.getBlogPosts({
      page: 2,
      page_size: 9,
      status: 'PUBLISHED',
      category_slug: 'laptop',
      tag_slug: ' laptop-price-in-bd ',
      search: 'asus'
    });

    assert.equal(requests.length, 1);
    assert.equal(requests[0]?.url, '/api/v1/blog/posts/');
    assert.equal(requests[0]?.options.method, 'GET');
    assert.deepEqual(requests[0]?.options.params, {
      page: 2,
      page_size: 9,
      status: 'PUBLISHED',
      category_slug: 'laptop',
      tag_slug: 'laptop-price-in-bd',
      search: 'asus'
    });

    // 2. Empty or undefined tag_slug is omitted
    await service.getBlogPosts({
      page: 1,
      page_size: 9,
      status: 'PUBLISHED',
      tag_slug: '   '
    });
    assert.equal(requests.length, 2);
    assert.equal('tag_slug' in (requests[1]?.options.params || {}), false);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockBlogTagFilterApiClient;
  }
});

test('/pages/blog/[slug].vue links displayed tags to /blog/?tag_slug={tag_slug} using actual tag.slug and keyboard-accessible focus states', () => {
  const source = readFileSync(resolve('pages/blog/[slug].vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/pages/blog/[slug].vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/blog/[slug].vue',
    id: 'pages/blog/[slug].vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Uses actual tag.slug without constructing slugs from tag names
  assert.match(source, /const getTagBlogUrl = \(slug\?: string \| null\): string \| null =>/);
  assert.match(source, /return `\/blog\/\?tag_slug=\$\{encodeURIComponent\(normalizedSlug\)\}`;/);

  // Renders NuxtLink with hover and focus-visible keyboard accessibility classes
  assert.match(source, /<NuxtLink[\s\S]*?:to="getTagBlogUrl\(tag\.slug\)!"[\s\S]*?focus-visible:ring-2 focus-visible:ring-ring[\s\S]*?#\{\{\s*decodeHtmlEntities\(tag\.name\)\s*\}\}[\s\S]*?<\/NuxtLink>/);
});

test('/pages/blog/index.vue reads and syncs tag_slug, passes tag_slug to getBlogPosts, resets pagination, and adds no sidebar tag widgets', () => {
  const source = readFileSync(resolve('pages/blog/index.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/pages/blog/index.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/blog/index.vue',
    id: 'pages/blog/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Reads tag_slug from URL query and includes it in SSR useAsyncData key & API call
  assert.match(source, /const selectedTagSlug = ref\(readQueryString\(route\.query\.tag_slug\)\.trim\(\)\);/);
  assert.match(source, /encodeURIComponent\(selectedTagSlug\.value\)/);
  assert.match(source, /tag_slug:\s*selectedTagSlug\.value\s*\|\|\s*undefined/);

  // Syncs tag_slug in URL query and watches route.query.tag_slug for Back/Forward navigation
  assert.match(source, /nextQuery\.tag_slug\s*=\s*selectedTagSlug\.value/);
  assert.match(source, /delete nextQuery\.tag_slug/);
  assert.match(source, /watch\(\s*\(\)\s*=>\s*\[route\.query\.page,\s*route\.query\.search,\s*route\.query\.category_slug,\s*route\.query\.tag_slug\]/);
  assert.match(source, /const resolvedPage = tagChanged && newPageQuery === undefined \? 1 : nextPage;/);
  assert.match(source, /const clearTag = \(\) => \{[\s\S]*currentPage\.value = 1;[\s\S]*selectedTagSlug\.value = '';/);

  // Must NOT introduce any sidebar tag widget or tag picker UI
  assert.doesNotMatch(source, /getBlogTags/);
  assert.doesNotMatch(source, /getBlogTagCounts/);
  assert.doesNotMatch(source, /Popular Tags/i);
});
