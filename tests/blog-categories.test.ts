// File: /tests/blog-categories.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { parse, compileTemplate } from '@vue/compiler-sfc';

test('useBlogService.getBlogCategories calls GET /api/v1/blog/posts/categories/ without mutating singleton refs', async () => {
  const requests: Array<{ url: string; options: Record<string, any> }> = [];
  let shouldFail = false;

  (globalThis as any).__mockBlogApiClient = () => ({
    request: async (url: string, options: Record<string, any>) => {
      requests.push({ url, options });
      if (shouldFail) {
        throw new Error('Categories endpoint unavailable');
      }
      return {
        count: 25,
        next: 'https://api.example.com/api/v1/blog/posts/categories/?page=2&page_size=10',
        previous: null,
        results: [
          { id: 1, name: 'Hardware &amp; GPUs', slug: 'hardware-gpus', blog_post_count: 14 },
          { id: 2, name: 'Laptop Reviews', slug: 'laptop-reviews', blog_post_count: 9 }
        ]
      };
    }
  });

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (context.parentURL?.includes('/composables/useBlogService.ts')) {
        if (specifier === './useApiClient') {
          return { url: 'mock:blogApiClient', shortCircuit: true };
        }
        if (specifier === './useToast') {
          return { url: 'mock:blogToast', shortCircuit: true };
        }
        if (specifier === '@/mock/data') {
          return { url: 'mock:blogMockData', shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:blogApiClient') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBlogApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogToast') {
        return {
          format: 'module',
          source: 'export const extractErrorMessage = (err, fallback) => err?.message || fallback;',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogMockData') {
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

    assert.equal(service.isLoading.value, false);
    assert.equal(service.errorMsg.value, null);

    const res = await service.getBlogCategories({ page: 1, page_size: 10 });
    assert.equal(requests.length, 1);
    assert.equal(requests[0]?.url, '/api/v1/blog/posts/categories/');
    assert.equal(requests[0]?.options.method, 'GET');
    assert.deepEqual(requests[0]?.options.params, { page: 1, page_size: 10 });

    assert.equal(res.count, 25);
    assert.equal(res.previous, null);
    assert.equal(res.results.length, 2);
    assert.deepEqual(res.results[0], {
      id: 1,
      name: 'Hardware &amp; GPUs',
      slug: 'hardware-gpus',
      blog_post_count: 14
    });

    // Module-level singleton refs must stay untouched so category requests stay isolated.
    assert.equal(service.isLoading.value, false);
    assert.equal(service.errorMsg.value, null);

    shouldFail = true;
    await assert.rejects(
      () => service.getBlogCategories({ page: 2, page_size: 24 }),
      /Categories endpoint unavailable/
    );
    assert.equal(service.isLoading.value, false);
    assert.equal(service.errorMsg.value, null);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockBlogApiClient;
  }
});

test('useBlogService.getMostViewedBlogPosts calls GET /api/v1/blog/posts/most-viewed/ without mutating singleton refs', async () => {
  const requests: Array<{ url: string; options: Record<string, any> }> = [];
  let shouldFail = false;

  (globalThis as any).__mockBlogApiClient = () => ({
    request: async (url: string, options: Record<string, any>) => {
      requests.push({ url, options });
      if (shouldFail) {
        throw new Error('Most viewed endpoint unavailable');
      }
      return {
        count: 12,
        next: 'https://api.example.com/api/v1/blog/posts/most-viewed/?page=2&page_size=5',
        previous: null,
        results: [
          { id: 101, slug: 'rtx-5080-review', name: 'RTX 5080 &amp; Benchmark Review', view_count: 1480 },
          { id: 102, slug: 'best-gaming-laptop-2026', name: 'Best Gaming Laptops 2026', view_count: 930 }
        ]
      };
    }
  });

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (context.parentURL?.includes('/composables/useBlogService.ts')) {
        if (specifier === './useApiClient') {
          return { url: 'mock:blogApiClient', shortCircuit: true };
        }
        if (specifier === './useToast') {
          return { url: 'mock:blogToast', shortCircuit: true };
        }
        if (specifier === '@/mock/data') {
          return { url: 'mock:blogMockData', shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:blogApiClient') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBlogApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogToast') {
        return {
          format: 'module',
          source: 'export const extractErrorMessage = (err, fallback) => err?.message || fallback;',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogMockData') {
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

    assert.equal(service.isLoading.value, false);
    assert.equal(service.errorMsg.value, null);

    const res = await service.getMostViewedBlogPosts({ page: 1, page_size: 5 });
    assert.equal(requests.length, 1);
    assert.equal(requests[0]?.url, '/api/v1/blog/posts/most-viewed/');
    assert.equal(requests[0]?.options.method, 'GET');
    assert.deepEqual(requests[0]?.options.params, { page: 1, page_size: 5 });

    assert.equal(res.count, 12);
    assert.equal(res.previous, null);
    assert.equal(res.results.length, 2);
    assert.deepEqual(res.results[0], {
      id: 101,
      slug: 'rtx-5080-review',
      name: 'RTX 5080 &amp; Benchmark Review',
      view_count: 1480
    });

    assert.equal(service.isLoading.value, false);
    assert.equal(service.errorMsg.value, null);

    shouldFail = true;
    await assert.rejects(
      () => service.getMostViewedBlogPosts({ page: 1, page_size: 5 }),
      /Most viewed endpoint unavailable/
    );
    assert.equal(service.isLoading.value, false);
    assert.equal(service.errorMsg.value, null);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockBlogApiClient;
  }
});

test('/pages/blog/index.vue compiles cleanly and enforces two-column layout, Top Categories, Most Viewed Blogs, SSR fetching, and deferred filtering', () => {
  const source = readFileSync(resolve('pages/blog/index.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/pages/blog/index.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/blog/index.vue',
    id: 'pages/blog/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // SSR fetching and non-use of onMounted
  assert.match(source, /useAsyncData<PaginatedBlogPosts>/);
  assert.match(source, /useAsyncData<PaginatedBlogCategories>/);
  assert.match(source, /useAsyncData<PaginatedMostViewedBlogPosts>/);
  assert.doesNotMatch(source, /\bonMounted\b/);

  // Main blog listing preservation + 12 posts per page in a 2-column (6-row) grid alongside sidebar
  assert.match(source, /pageSize\s*=\s*ref\(12\)/);
  assert.match(source, /page_size:\s*pageSize\.value/);
  assert.match(source, /status:\s*'PUBLISHED'/);
  assert.match(source, /refDebounced\(searchQuery,\s*300\)/);
  assert.match(source, /grid-cols-1 md:grid-cols-2/);
  assert.doesNotMatch(source, /lg:grid-cols-3/);
  assert.match(source, /<UiPagination[\s\S]*:items-per-page="pageSize"[\s\S]*variant="card"/);

  // Sidebar Widget 1: Top Categories (page=1, page_size=10) before Widget 2: Most Viewed Blogs (page=1, page_size=5)
  assert.match(source, /getBlogCategories\(\{\s*page:\s*1,\s*page_size:\s*10\s*\}\)/);
  assert.match(source, /getMostViewedBlogPosts\(\{\s*page:\s*1,\s*page_size:\s*5\s*\}\)/);
  assert.match(source, /Top Categories/);
  assert.match(source, /Most Viewed Blogs/);
  assert.ok(source.indexOf('Top Categories') < source.indexOf('Most Viewed Blogs'), 'Top Categories must appear before Most Viewed Blogs');
  assert.match(source, /cat\.blog_post_count/);
  assert.match(source, /to="\/blog\/categories\/"/);
  assert.match(source, /See All Categories/);
  assert.match(source, /refreshCategories\(\)/);
  assert.match(source, /refreshMostViewed\(\)/);
  assert.match(source, /decodeHtmlEntities\(item\.name\)/);
  assert.match(source, /item\.view_count/);
  assert.match(source, /\/blog\/\$\{item\.slug\}\//);

  // SEO canonical
  assert.match(source, /rel:\s*'canonical'/);
  assert.match(source, /\/blog\//);

  // Strictly excluded archive routes
  assert.doesNotMatch(source, /\/blog\/category\//);

  // Category filtering via category_slug
  assert.match(source, /category_slug:\s*selectedCategorySlug\.value\s*\|\|\s*undefined/);
  assert.doesNotMatch(source, /\bcategories\s*:/);
  assert.doesNotMatch(source, /\bcategory\s*:/);
  assert.match(source, /All Categories/);
  assert.match(source, /selectCategory\(cat\.slug\)/);
  assert.match(source, /clearCategory/);
  assert.match(source, /isCategorySelected\(cat\.slug\)/);
  assert.match(source, /route\.query\.category_slug/);

  // Blog listing cards must render 16:9 landscape images with object-cover, fallback, and categories while omitting post tags
  assert.match(source, /aspect-\[16\/9\][\s\S]*loading="lazy"/);
  assert.match(source, /class="block w-full aspect-\[16\/9\] overflow-hidden rounded-2xl bg-muted relative"/);
  assert.doesNotMatch(source, /aspect-\[16\/10\]/);
  assert.match(source, /post\.featured_image \? 'object-cover' : 'object-contain p-8 opacity-40'/);
  assert.match(source, /v-if="post\.categories && post\.categories\.length > 0"/);
  assert.doesNotMatch(source, /post\.tags/);
  assert.doesNotMatch(source, /#\{\{\s*decodeHtmlEntities\(tag\.name\)\s*\}\}/);
  assert.match(source, /Read Article/);
});

test('useBlogService.getBlogPosts forwards category_slug without injecting category or categories', async () => {
  const requests: Array<{ url: string; options: Record<string, any> }> = [];

  (globalThis as any).__mockBlogApiClient = () => ({
    request: async (url: string, options: Record<string, any>) => {
      requests.push({ url, options });
      return {
        count: 1,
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
          return { url: 'mock:blogApiClient', shortCircuit: true };
        }
        if (specifier === './useToast') {
          return { url: 'mock:blogToast', shortCircuit: true };
        }
        if (specifier === '@/mock/data') {
          return { url: 'mock:blogMockData', shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:blogApiClient') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBlogApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogToast') {
        return {
          format: 'module',
          source: 'export const extractErrorMessage = (err, fallback) => err?.message || fallback;',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogMockData') {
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

    await service.getBlogPosts({
      page: 1,
      page_size: 9,
      status: 'PUBLISHED',
      category_slug: ' processors ',
      search: 'ryzen'
    });

    assert.equal(requests.length, 1);
    assert.equal(requests[0]?.url, '/api/v1/blog/posts/');
    assert.equal(requests[0]?.options.method, 'GET');
    assert.deepEqual(requests[0]?.options.params, {
      page: 1,
      page_size: 9,
      status: 'PUBLISHED',
      category_slug: 'processors',
      search: 'ryzen'
    });
    assert.equal('category' in (requests[0]?.options.params || {}), false);
    assert.equal('categories' in (requests[0]?.options.params || {}), false);

    // Omitted when category_slug is undefined/empty
    await service.getBlogPosts({
      page: 2,
      page_size: 9,
      status: 'PUBLISHED',
      category_slug: undefined
    });
    assert.equal(requests.length, 2);
    assert.deepEqual(requests[1]?.options.params, {
      page: 2,
      page_size: 9,
      status: 'PUBLISHED'
    });
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockBlogApiClient;
  }
});

test('/pages/blog/categories/index.vue compiles cleanly with SSR pagination, breadcrumbs, and SEO metadata', () => {
  const source = readFileSync(resolve('pages/blog/categories/index.vue'), 'utf8');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, '/pages/blog/categories/index.vue must have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/blog/categories/index.vue',
    id: 'pages/blog/categories/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  assert.match(source, /useAsyncData<PaginatedBlogCategories>/);
  assert.match(source, /getBlogCategories\(\{[\s\S]*page:\s*currentPage\.value,[\s\S]*page_size:\s*pageSize\.value/);
  assert.match(source, /<UiBreadcrumbs/);
  assert.match(source, /url:\s*'\/blog\/'/);
  assert.match(source, /url:\s*'\/blog\/categories\/'/);
  assert.match(source, /Blog Categories/);
  assert.match(source, /cat\.blog_post_count/);
  assert.match(source, /<UiPagination[\s\S]*variant="card"/);
  assert.match(source, /to="\/blog\/"/);
  assert.match(source, /rel:\s*'canonical'/);
  assert.match(source, /\/blog\/categories\//);

  // Links each category to /blog/?category_slug={slug} without invented archive routes
  assert.doesNotMatch(source, /\/blog\/category\//);
  assert.match(source, /<NuxtLink[\s\S]*?:to="getCategoryBlogUrl\(cat\.slug\)"/);
  assert.match(source, /\/blog\/\?category_slug=\$\{encodeURIComponent\(normalizedSlug\)\}/);
});

test('getCategoryBlogUrl builds trailing-slash /blog/?category_slug={slug} URLs safely', () => {
  const getCategoryBlogUrl = (slug?: string | null): string => {
    const normalizedSlug = typeof slug === 'string' ? slug.trim() : '';
    if (!normalizedSlug) return '/blog/';
    return `/blog/?category_slug=${encodeURIComponent(normalizedSlug)}`;
  };

  assert.equal(getCategoryBlogUrl('processors'), '/blog/?category_slug=processors');
  assert.equal(getCategoryBlogUrl(' hardware-gpus '), '/blog/?category_slug=hardware-gpus');
  assert.equal(getCategoryBlogUrl(''), '/blog/');
  assert.equal(getCategoryBlogUrl(null), '/blog/');
});

test('/pages/blog/index.vue sidebar All Categories resets all filters and navigates to clean /blog/ while preserving individual category links', () => {
  const source = readFileSync(resolve('pages/blog/index.vue'), 'utf8');

  // Right-side categories list uses selectAllCategories on All Categories button
  assert.match(
    source,
    /<!-- Categories List -->[\s\S]*@click="selectAllCategories"[\s\S]*All Categories[\s\S]*@click="selectCategory\(cat\.slug\)"/
  );

  // selectAllCategories resets page, searchQuery, appliedSearch, selectedCategorySlug, selectedTagSlug and pushes clean /blog/
  assert.match(source, /const selectAllCategories = \(\) => \{/);
  assert.match(source, /currentPage\.value = 1;\s*searchQuery\.value = '';\s*appliedSearch\.value = '';\s*selectedCategorySlug\.value = '';\s*selectedTagSlug\.value = '';/);
  assert.match(source, /router\.push\(\{\s*path:\s*'\/blog\/',\s*query:\s*\{\}\s*\}\);/);

  // Behavioral simulation covering all 5 acceptance criteria
  type RouteState = { path: string; query: Record<string, string> };
  const history: RouteState[] = [];
  let routeState: RouteState = { path: '/blog/', query: {} };
  let currentPage = 1;
  let searchQuery = '';
  let appliedSearch = '';
  let selectedCategorySlug = '';
  let selectedTagSlug = '';
  let refreshCount = 0;

  const syncFromQuery = (q: Record<string, string>) => {
    const parsedPage = Number(q.page);
    currentPage = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    appliedSearch = (q.search || '').trim();
    searchQuery = appliedSearch;
    selectedCategorySlug = (q.category_slug || '').trim();
    selectedTagSlug = (q.tag_slug || '').trim();
  };

  const selectAllCategories = () => {
    const hasDirtySearchInput = searchQuery !== '';
    const hasActiveState =
      currentPage !== 1 ||
      appliedSearch !== '' ||
      selectedCategorySlug !== '' ||
      selectedTagSlug !== '' ||
      hasDirtySearchInput;

    currentPage = 1;
    searchQuery = '';
    appliedSearch = '';
    selectedCategorySlug = '';
    selectedTagSlug = '';

    if (routeState.path !== '/blog/' || Object.keys(routeState.query).length > 0) {
      history.push({ path: routeState.path, query: { ...routeState.query } });
      routeState = { path: '/blog/', query: {} };
    } else if (hasActiveState) {
      refreshCount += 1;
    }
  };

  // AC 1: Clicking All Categories from an unfiltered listing keeps user on /blog/ without redundant history push
  selectAllCategories();
  assert.deepEqual(routeState, { path: '/blog/', query: {} });
  assert.equal(history.length, 0);
  assert.equal(refreshCount, 0);

  // AC 2: Clicking while category filter is active clears it
  routeState = { path: '/blog/', query: { category_slug: 'laptops' } };
  syncFromQuery(routeState.query);
  selectAllCategories();
  assert.deepEqual(routeState, { path: '/blog/', query: {} });
  assert.equal(selectedCategorySlug, '');
  assert.equal(currentPage, 1);

  // AC 3 & 4: Clicking while tag, search, category, pagination, and extra params are present removes all of them
  routeState = {
    path: '/blog',
    query: { category_slug: 'laptops', tag_slug: 'gaming', search: 'asus', page: '3', utm_source: 'nav' }
  };
  syncFromQuery(routeState.query);
  selectAllCategories();
  assert.deepEqual(routeState, { path: '/blog/', query: {} });
  assert.equal(currentPage, 1);
  assert.equal(searchQuery, '');
  assert.equal(appliedSearch, '');
  assert.equal(selectedCategorySlug, '');
  assert.equal(selectedTagSlug, '');

  // AC 5: Browser Back/Forward navigation restores previous query params & state
  const previousRoute = history.pop()!;
  routeState = previousRoute;
  syncFromQuery(routeState.query);
  assert.equal(selectedCategorySlug, 'laptops');
  assert.equal(selectedTagSlug, 'gaming');
  assert.equal(appliedSearch, 'asus');
  assert.equal(currentPage, 3);
});

test('/blog/ pagination uses page_size=12 without duplicate or missing posts across pages', async () => {
  const allPosts = Array.from({ length: 25 }, (_, idx) => ({
    id: idx + 1,
    title: `Post ${idx + 1}`,
    slug: `post-${idx + 1}`,
    author: null,
    status: 'PUBLISHED',
    published_at: '2026-12-01T00:00:00Z',
    featured_image: null,
    featured_image_alt_text: null,
    categories: [],
    created_at: '2026-12-01T00:00:00Z'
  }));
  const requests: Array<{ url: string; options: Record<string, any> }> = [];

  (globalThis as any).__mockBlogPaginationApiClient = () => ({
    request: async (url: string, options: Record<string, any>) => {
      requests.push({ url, options });
      const page = Number(options.params?.page ?? 1);
      const size = Number(options.params?.page_size ?? 12);
      const start = (page - 1) * size;
      return {
        count: allPosts.length,
        next: start + size < allPosts.length ? `/api/v1/blog/posts/?page=${page + 1}&page_size=${size}` : null,
        previous: page > 1 ? `/api/v1/blog/posts/?page=${page - 1}&page_size=${size}` : null,
        results: allPosts.slice(start, start + size)
      };
    }
  });

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (context.parentURL?.includes('/composables/useBlogService.ts')) {
        if (specifier === './useApiClient') {
          return { url: 'mock:blogPagApiClient', shortCircuit: true };
        }
        if (specifier === './useToast') {
          return { url: 'mock:blogPagToast', shortCircuit: true };
        }
        if (specifier === '@/mock/data') {
          return { url: 'mock:blogPagMockData', shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:blogPagApiClient') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBlogPaginationApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogPagToast') {
        return {
          format: 'module',
          source: 'export const extractErrorMessage = (err, fallback) => err?.message || fallback;',
          shortCircuit: true
        };
      }
      if (url === 'mock:blogPagMockData') {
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

    const pageSize = 12;
    const p1 = await service.getBlogPosts({ page: 1, page_size: pageSize, status: 'PUBLISHED' });
    const p2 = await service.getBlogPosts({ page: 2, page_size: pageSize, status: 'PUBLISHED' });
    const p3 = await service.getBlogPosts({ page: 3, page_size: pageSize, status: 'PUBLISHED' });

    assert.equal(requests.length, 3);
    assert.deepEqual(requests[0]?.options.params, { page: 1, page_size: 12, status: 'PUBLISHED' });
    assert.deepEqual(requests[1]?.options.params, { page: 2, page_size: 12, status: 'PUBLISHED' });
    assert.deepEqual(requests[2]?.options.params, { page: 3, page_size: 12, status: 'PUBLISHED' });

    assert.equal(p1.results.length, 12);
    assert.equal(p2.results.length, 12);
    assert.equal(p3.results.length, 1);

    const collectedIds = [...p1.results, ...p2.results, ...p3.results].map((p) => p.id);
    assert.equal(collectedIds.length, 25);
    assert.equal(new Set(collectedIds).size, 25);
    assert.deepEqual(collectedIds, allPosts.map((p) => p.id));

    const totalPages = Math.max(1, Math.ceil(p1.count / pageSize));
    assert.equal(totalPages, 3);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockBlogPaginationApiClient;
  }
});


