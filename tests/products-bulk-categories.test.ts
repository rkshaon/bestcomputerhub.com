// File: /tests/products-bulk-categories.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

async function withMockedProductService<T>(
  mockHandler: (url: string, options?: any) => Promise<any>,
  run: (mod: typeof import('../composables/useProductService')) => Promise<T>
): Promise<T> {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const path = await import('node:path');

  (globalThis as any).__mockBulkCategoriesApiClient = () => ({
    isLoading: { value: false },
    errorMsg: { value: null },
    request: mockHandler
  });

  const mockDataUrl = pathToFileURL(path.resolve(process.cwd(), 'mock/data.ts')).href;
  const imageValidationUrl = pathToFileURL(path.resolve(process.cwd(), 'utils/imageValidation.ts')).href;

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === './useApiClient' && context.parentURL?.includes('/composables/useProductService.ts')) {
        return { url: 'mock:useApiClientBulkCategories', shortCircuit: true };
      }
      if (specifier === '@/mock/data') {
        return { url: mockDataUrl, shortCircuit: true };
      }
      if (specifier === '@/utils/imageValidation') {
        return { url: imageValidationUrl, shortCircuit: true };
      }
      if (specifier === '#app') {
        return { url: 'mock:nuxtAppBulkCategories', shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:useApiClientBulkCategories') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockBulkCategoriesApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:nuxtAppBulkCategories') {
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
    const mod = await import(`${productServiceUrl}?t=${Date.now()}_${Math.random()}`);
    return await run(mod);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockBulkCategoriesApiClient;
  }
}

test('useProductService.getProductsCategories calls GET /api/v1/products/categories/ once with deduplicated product_ids or slugs, rejects ambiguous calls, and skips empty input', async () => {
  const capturedCalls: string[] = [];

  await withMockedProductService(
    async (url: string) => {
      capturedCalls.push(url);
      if (url.includes('product_ids=')) {
        return {
          success: true,
          data: [
            {
              product_id: 7558,
              product_slug: 'product-a',
              categories: [
                { id: 10, name: 'Laptops', slug: 'laptops' },
                { id: 11, name: 'Gaming &amp; RGB', slug: 'gaming-rgb' }
              ]
            }
          ]
        };
      }
      return {
        success: true,
        data: [
          {
            product_id: 7677,
            product_slug: 'kindle-paperwhite-kids',
            categories: [{ id: 3154, name: 'Gadget', slug: 'gadget' }]
          }
        ]
      };
    },
    async ({ useProductService }) => {
      const productService = useProductService();

      // Empty inputs make zero HTTP requests
      assert.deepEqual(await productService.getProductsCategories({ product_ids: [] }), []);
      assert.deepEqual(await productService.getProductsCategories({ slugs: [] }), []);
      assert.deepEqual(await productService.getProductsCategories({ product_ids: ['0', -1, 'abc'] }), []);
      assert.equal(capturedCalls.length, 0);

      // Ambiguous both product_ids + slugs throws before hitting network
      await assert.rejects(
        () => productService.getProductsCategories({ product_ids: [7558], slugs: ['kindle-paperwhite-kids'] }),
        /not both/i
      );
      assert.equal(capturedCalls.length, 0);

      // Deduplicated product_ids request
      const byId = await productService.getProductsCategories({ product_ids: [7558, '7558', 7560] });
      assert.equal(capturedCalls.length, 1);
      assert.equal(capturedCalls[0]?.startsWith('/api/v1/products/categories/?'), true);
      const idParams = new URLSearchParams(capturedCalls[0]?.split('?')[1] ?? '');
      assert.equal(idParams.get('product_ids'), '7558,7560');
      assert.equal(idParams.has('slugs'), false);
      assert.equal(byId.length, 1);
      assert.equal(byId[0]?.product_id, 7558);

      // Deduplicated slugs request
      const bySlug = await productService.getProductsCategories({ slugs: ['kindle-paperwhite-kids', 'kindle-paperwhite-kids', ' '] });
      assert.equal(capturedCalls.length, 2);
      const slugParams = new URLSearchParams(capturedCalls[1]?.split('?')[1] ?? '');
      assert.equal(slugParams.get('slugs'), 'kindle-paperwhite-kids');
      assert.equal(slugParams.has('product_ids'), false);
      assert.equal(bySlug[0]?.categories[0]?.name, 'Gadget');
    }
  );
});

test('useProductService.getProductsList never fabricates General category fallback and mergeProductCategories maps by product_id and product_slug cleanly', async () => {
  await withMockedProductService(
    async () => ({
      count: 2,
      page: 79,
      pages: 80,
      results: [
        {
          id: 7558,
          name: 'Zero Price Laptop',
          slug: 'zero-price-laptop',
          current_selling_price: 0,
          is_out_of_stock: true,
          is_active: true
        },
        {
          id: 7560,
          name: 'Multi Cat Item',
          slug: 'multi-cat-item',
          current_selling_price: 0,
          is_out_of_stock: false,
          is_active: true,
          categories: [
            { id: 1, name: 'Accessories', slug: 'accessories' },
            { id: 2, name: 'Audio', slug: 'audio' }
          ]
        }
      ]
    }),
    async ({ useProductService, mergeProductCategories }) => {
      const productService = useProductService();
      const listRes = await productService.getProductsList({ page: 79, page_size: 10, is_zero: true });

      assert.equal(listRes.results.length, 2);
      assert.equal(listRes.results[0]?.category, '', 'Missing category must map to empty string rather than General');
      assert.deepEqual(listRes.results[0]?.categories, []);
      assert.equal(listRes.results[1]?.category, 'Accessories, Audio');

      const merged = mergeProductCategories(listRes.results, [
        {
          product_id: 7558,
          product_slug: 'zero-price-laptop',
          categories: [
            { id: 3154, name: 'Gadget', slug: 'gadget' },
            { id: 3155, name: 'Smart Home &amp; Gear', slug: 'smart-home-gear' }
          ]
        },
        {
          product_id: 999999,
          product_slug: 'multi-cat-item',
          categories: []
        }
      ]);

      // Does not mutate input list items
      assert.equal(listRes.results[0]?.category, '');
      // Mapped by product_id with multiple categories
      assert.equal(merged[0]?.categories?.length, 2);
      assert.equal(merged[0]?.category, 'Gadget, Smart Home &amp; Gear');
      // Mapped by product_slug fallback with empty categories preserved
      assert.deepEqual(merged[1]?.categories, []);
      assert.equal(merged[1]?.category, '');
    }
  );
});

test('/admin/products page renders real bulk-fetched categories in Table and Grid views, decodes entities, handles Uncategorized, and preserves ZERO price & pagination', () => {
  const pageSource = readFileSync(resolve('pages/admin/products/index.vue'), 'utf8');
  const parsed = parse(pageSource);
  assert.ok(parsed.descriptor.template, 'pages/admin/products/index.vue should have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/products/index.vue',
    id: 'pages/admin/products/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Uses mergeProductCategories and getProductsCategories for both List and Grid views
  assert.match(pageSource, /import\s+\{\s*useProductService,\s*mergeProductCategories\s*\}\s+from\s+'@\/composables\/useProductService'/);
  assert.match(pageSource, /const enrichProductsWithCategories = async \(products: Product\[\]\): Promise<Product\[\]> =>/);
  assert.match(pageSource, /productService\.getProductsCategories\(/);
  assert.match(pageSource, /rawResults\.length > 0\s*\?\s*await enrichProductsWithCategories\(rawResults\)\s*:\s*\[\]/s);
  assert.match(pageSource, /if \(response\.results && response\.results\.length > 0\)\s*\{\s*response\.results = await enrichProductsWithCategories\(response\.results\);\s*\}/s);

  // Category display helper: decodes HTML entities, joins with comma+space, falls back to Uncategorized, never shows General
  assert.match(pageSource, /return names\.join\(', '\);/);
  assert.match(pageSource, /return 'Uncategorized';/);
  assert.match(pageSource, /decodeHtmlEntities\(cat\.name\)\.trim\(\)/);
  assert.doesNotMatch(pageSource, /return 'General'/);

  // Both Grid card and Table #cell-category render getCategoryName(product) and muted italic styling for Uncategorized
  const getCategoryMatches = pageSource.match(/getCategoryName\(product\)/g) || [];
  assert.ok(getCategoryMatches.length >= 3, 'Grid title, Grid label, and Table cell should all use getCategoryName(product)');
  assert.match(pageSource, /<template #cell-category="\{ item: product \}">[\s\S]*isUncategorizedProduct\(product\)[\s\S]*getCategoryName\(product\)/);

  // Table column allows wrapping multi-category labels cleanly
  assert.match(pageSource, /key:\s*'category'.*wrap:\s*true.*whitespace-normal/);

  // ZERO price filter and pagination remain intact
  assert.match(pageSource, /id="products-is-zero-filter"/);
  assert.match(pageSource, /<span>ZERO price<\/span>/);
  assert.match(pageSource, /<UiPagination/);
});
