// File: /tests/products-is-zero-filter.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

test('useProductService.getProductsList handles is_zero three-state boolean parameter without dropping false', async () => {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const path = await import('node:path');

  const capturedUrls: string[] = [];

  (globalThis as any).__mockProductsFilterApiClient = () => ({
    isLoading: { value: false },
    errorMsg: { value: null },
    request: async (url: string) => {
      capturedUrls.push(url);
      return {
        count: 1,
        page: 1,
        pages: 1,
        results: []
      };
    }
  });

  const mockDataUrl = pathToFileURL(path.resolve(process.cwd(), 'mock/data.ts')).href;
  const imageValidationUrl = pathToFileURL(path.resolve(process.cwd(), 'utils/imageValidation.ts')).href;

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === './useApiClient' && context.parentURL?.includes('/composables/useProductService.ts')) {
        return { url: 'mock:useApiClientProductsFilter', shortCircuit: true };
      }
      if (specifier === '@/mock/data') {
        return { url: mockDataUrl, shortCircuit: true };
      }
      if (specifier === '@/utils/imageValidation') {
        return { url: imageValidationUrl, shortCircuit: true };
      }
      if (specifier === '#app') {
        return { url: 'mock:nuxtAppProductsFilter', shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:useApiClientProductsFilter') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockProductsFilterApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:nuxtAppProductsFilter') {
        return {
          format: 'module',
          source: 'export const useRuntimeConfig = () => ({ public: { apiBase: "" } });',
          shortCircuit: true
        };
      }
      return nextLoad(url, context);
    }
  });

  try {
    const productServiceUrl = pathToFileURL(path.resolve(process.cwd(), 'composables/useProductService.ts')).href;
    const { useProductService } = await import(`${productServiceUrl}?t=${Date.now()}`);
    const productService = useProductService();

    // 1. All (is_zero omitted / undefined)
    await productService.getProductsList({
      page: 1,
      page_size: 10,
      search: 'laptop',
      categories: '3,5'
    });
    const allQuery = new URLSearchParams(capturedUrls[0]?.split('?')[1] ?? '');
    assert.equal(capturedUrls[0]?.startsWith('/api/v1/products/?'), true);
    assert.equal(allQuery.has('is_zero'), false, 'is_zero must be omitted when undefined (All)');
    assert.equal(allQuery.get('search'), 'laptop');
    assert.equal(allQuery.get('categories'), '3,5');

    // 2. Yes (is_zero=true)
    await productService.getProductsList({
      page: 2,
      page_size: 25,
      search: 'laptop',
      categories: '3,5',
      is_zero: true
    });
    const yesQuery = new URLSearchParams(capturedUrls[1]?.split('?')[1] ?? '');
    assert.equal(yesQuery.get('is_zero'), 'true');
    assert.equal(yesQuery.get('page'), '2');
    assert.equal(yesQuery.get('page_size'), '25');
    assert.equal(yesQuery.get('search'), 'laptop');
    assert.equal(yesQuery.get('categories'), '3,5');

    // 3. No (is_zero=false — must NOT be dropped by truthiness checks)
    await productService.getProductsList({
      page: 1,
      page_size: 10,
      search: 'gpu',
      is_zero: false
    });
    const noQuery = new URLSearchParams(capturedUrls[2]?.split('?')[1] ?? '');
    assert.equal(noQuery.has('is_zero'), true, 'is_zero=false must be sent explicitly');
    assert.equal(noQuery.get('is_zero'), 'false');
    assert.equal(noQuery.get('search'), 'gpu');
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockProductsFilterApiClient;
  }
});

test('/admin/products page implements three-state Is Zero filter, URL sync, pagination reset, and clearAllFilters', () => {
  const pageSource = readFileSync(resolve('pages/admin/products/index.vue'), 'utf8');
  const parsed = parse(pageSource);
  assert.ok(parsed.descriptor.template, 'pages/admin/products/index.vue should have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/products/index.vue',
    id: 'pages/admin/products/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Standardized boolean toggle group UI matching /admin/product-images (no native <select>)
  assert.doesNotMatch(pageSource, /<select[^>]*id="products-is-zero-filter"/);
  assert.match(pageSource, /<div[^>]*id="products-is-zero-filter"[^>]*role="group"[^>]*aria-label="Is Zero"/);
  assert.match(pageSource, /Is Zero:/);
  assert.match(pageSource, /\{ value: 'all', label: 'All'/);
  assert.match(pageSource, /\{ value: 'true', label: 'Yes'/);
  assert.match(pageSource, /\{ value: 'false', label: 'No'/);
  assert.match(pageSource, /v-for="option in isZeroOptions"/);
  assert.match(pageSource, /@click="isZeroFilter = option\.value"/);
  assert.match(pageSource, /:aria-pressed="isZeroFilter === option\.value"/);
  assert.match(pageSource, /bg-primary\/10 border-primary text-primary font-extrabold shadow-2xs/);
  assert.match(pageSource, /bg-background border-input text-muted-foreground hover:text-foreground hover:bg-muted\/50/);
  assert.match(pageSource, /w-1\.5 h-1\.5 rounded-full transition-colors/);

  // Default & URL query parsing/sync
  assert.match(pageSource, /const parseIsZeroFromQuery = \(queryVal: unknown\): IsZeroFilter =>/);
  assert.match(pageSource, /const isZeroFilter = ref<IsZeroFilter>\(parseIsZeroFromQuery\(route\.query\.is_zero\)\);/);
  assert.match(pageSource, /is_zero: isZeroFilter\.value !== 'all' \? isZeroFilter\.value : undefined/);

  // Explicit boolean mapping & forwarding to both List and Grid fetchers
  assert.match(pageSource, /if \(isZeroFilter\.value === 'true'\) return true;/);
  assert.match(pageSource, /if \(isZeroFilter\.value === 'false'\) return false;/);
  const isZeroForwardMatches = pageSource.match(/is_zero: isZeroParam\.value/g) || [];
  assert.ok(isZeroForwardMatches.length >= 3, 'isZeroParam should be passed to list fetcher, grid fetcher, and grid extraParams');

  // Pagination reset watcher and clearAllFilters reset
  assert.match(
    pageSource,
    /watch\(\[debouncedSearchQuery, \(\) => selectedCategoryIds\.value\.join\(','\), isZeroFilter, itemsPerPage\]/
  );
  assert.match(pageSource, /isZeroFilter\.value = 'all';/);
  assert.match(pageSource, /v-if="searchQuery \|\| selectedCategoryIds\.length > 0 \|\| isZeroFilter !== 'all'"/);

  // RBAC permissions preserved
  assert.match(pageSource, /useAdminPermissions\(\)/);

  // Reference route /admin/product-images compiles cleanly and preserves its canonical boolean toggle filters
  const productImagesSource = readFileSync(resolve('pages/admin/product-images/index.vue'), 'utf8');
  const parsedImages = parse(productImagesSource);
  assert.ok(parsedImages.descriptor.template);
  const compiledImages = compileTemplate({
    source: parsedImages.descriptor.template.content,
    filename: 'pages/admin/product-images/index.vue',
    id: 'pages/admin/product-images/index.vue'
  });
  assert.equal(compiledImages.errors.length, 0);
  assert.match(productImagesSource, /:aria-pressed="isHighResolutionFilter"/);
  assert.match(productImagesSource, /:aria-pressed="isRatioMismatchFilter"/);
});
