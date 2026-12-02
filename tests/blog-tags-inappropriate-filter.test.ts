// File: /tests/blog-tags-inappropriate-filter.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

test('useBlogService.getBlogTags omits inappropriate when undefined and preserves boolean values without truthiness checks', async () => {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const path = await import('node:path');

  const capturedRequests: Array<{ url: string; params: Record<string, any> }> = [];

  (globalThis as any).__mockBlogTagsFilterApiClient = () => ({
    isLoading: { value: false },
    errorMsg: { value: null },
    request: async (url: string, options?: { params?: Record<string, any> }) => {
      capturedRequests.push({
        url,
        params: { ...(options?.params || {}) }
      });
      return {
        count: 0,
        next: null,
        previous: null,
        results: []
      };
    }
  });

  const mockDataUrl = pathToFileURL(path.resolve(process.cwd(), 'mock/data.ts')).href;
  const toastUrl = pathToFileURL(path.resolve(process.cwd(), 'composables/useToast.ts')).href;

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === './useApiClient' && context.parentURL?.includes('/composables/useBlogService.ts')) {
        return { url: 'mock:useApiClientBlogTagsFilter', shortCircuit: true };
      }
      if (specifier === './useToast' && context.parentURL?.includes('/composables/useBlogService.ts')) {
        return { url: 'mock:useToastBlogTagsFilter', shortCircuit: true };
      }
      if (specifier === '@/mock/data') {
        return { url: mockDataUrl, shortCircuit: true };
      }
      if (specifier === toastUrl) {
        return { url: 'mock:useToastBlogTagsFilter', shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:useApiClientBlogTagsFilter') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBlogTagsFilterApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:useToastBlogTagsFilter') {
        return {
          format: 'module',
          source: 'export const extractErrorMessage = (_err, fallback) => fallback;',
          shortCircuit: true
        };
      }
      return nextLoad(url, context);
    }
  });

  try {
    const blogServiceUrl = pathToFileURL(path.resolve(process.cwd(), 'composables/useBlogService.ts')).href;
    const { useBlogService } = await import(`${blogServiceUrl}?t=${Date.now()}`);
    const blogService = useBlogService();

    // 1. Unselected (inappropriate omitted / undefined) -> must omit inappropriate completely
    await blogService.getBlogTags({
      page: 1,
      page_size: 10,
      search: 'gpu'
    });
    assert.equal(capturedRequests[0]?.url, '/api/v1/blog/tags/');
    assert.equal('inappropriate' in (capturedRequests[0]?.params || {}), false, 'inappropriate must be omitted when unselected');
    assert.equal(capturedRequests[0]?.params.search, 'gpu');

    // 2. Selected (inappropriate: true) -> must forward inappropriate=true alongside pagination and filters
    await blogService.getBlogTags({
      page: 2,
      page_size: 25,
      search: 'gpu',
      is_active: true,
      no_blog_post: true,
      inappropriate: true
    });
    assert.equal(capturedRequests[1]?.url, '/api/v1/blog/tags/');
    assert.strictEqual(capturedRequests[1]?.params.inappropriate, true);
    assert.equal(capturedRequests[1]?.params.page, 2);
    assert.equal(capturedRequests[1]?.params.page_size, 25);
    assert.equal(capturedRequests[1]?.params.search, 'gpu');
    assert.strictEqual(capturedRequests[1]?.params.is_active, true);
    assert.equal(capturedRequests[1]?.params.no_blog_post, 'true');

    // 3. Explicit false at service boundary -> must not be dropped by truthiness checks
    await blogService.getBlogTags({
      page: 1,
      page_size: 10,
      inappropriate: false
    });
    assert.equal('inappropriate' in (capturedRequests[2]?.params || {}), true);
    assert.strictEqual(capturedRequests[2]?.params.inappropriate, false);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockBlogTagsFilterApiClient;
  }
});

test('/admin/blog/tags implements single INAPPROPRIATE boolean toggle matching ZERO price, URL sync, pagination reset, and clearAllFilters', () => {
  const tagsSource = readFileSync(resolve('pages/admin/blog/tags/index.vue'), 'utf8');
  const parsed = parse(tagsSource);
  assert.ok(parsed.descriptor.template, 'pages/admin/blog/tags/index.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/blog/tags/index.vue',
    id: 'pages/admin/blog/tags/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Single boolean toggle button matching ZERO price (no select, no All/Yes/No options, no segmented control)
  assert.doesNotMatch(tagsSource, /<select[^>]*inappropriate/i);
  assert.doesNotMatch(tagsSource, /inappropriateOptions/i);
  assert.match(
    tagsSource,
    /<button[^>]*id="blog-tags-inappropriate-filter"[^>]*type="button"[^>]*@click="inappropriateFilter = !inappropriateFilter"/s
  );
  assert.match(tagsSource, /:aria-pressed="inappropriateFilter"/);
  assert.match(tagsSource, /<span>INAPPROPRIATE<\/span>/);
  assert.match(
    tagsSource,
    /h-9 px-3 rounded-lg border text-\[10px\] font-bold uppercase tracking-wider transition-all flex items-center gap-1\.5 cursor-pointer select-none/
  );
  assert.match(tagsSource, /bg-primary\/10 border-primary text-primary font-extrabold shadow-2xs/);
  assert.match(tagsSource, /bg-background border-input text-muted-foreground hover:text-foreground hover:bg-muted\/50/);
  assert.match(tagsSource, /w-1\.5 h-1\.5 rounded-full transition-colors/);

  // Default unselected, omits inappropriate when false, sends true when selected, syncs URL query
  assert.match(tagsSource, /const inappropriateFilter = ref<boolean>\(route\.query\.inappropriate === 'true'\);/);
  assert.match(
    tagsSource,
    /const inappropriateParam = computed<boolean \| undefined>\(\(\) => \(inappropriateFilter\.value \? true : undefined\)\);/
  );
  assert.match(tagsSource, /inappropriate: inappropriateParam\.value/);
  assert.match(tagsSource, /if \(inappropriateFilter\.value\) query\.inappropriate = 'true';\s*else delete query\.inappropriate;/);

  // Pagination reset on filter change and filter reset in clearAllFilters
  assert.match(
    tagsSource,
    /watch\(\[debouncedSearchQuery, statusFilter, noBlogPostFilter, inappropriateFilter, itemsPerPage\], \(\) => \{[\s\S]*?if \(currentPage\.value !== 1\) \{\s*currentPage\.value = 1;/
  );
  assert.match(tagsSource, /inappropriateFilter\.value = false;/);
  assert.match(
    tagsSource,
    /v-if="searchQuery \|\| statusFilter !== 'all' \|\| noBlogPostFilter \|\| inappropriateFilter"/
  );

  // RBAC permissions preserved
  assert.match(tagsSource, /useAdminPermissions\(\)/);
  assert.match(tagsSource, /hasPermission\('blog_api\.view_blogtag'\)/);
});
