// File: /tests/top-selling-products.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

test('useProductService.getTopSellingProducts calls /api/v1/products/top-selling/ with days query, preserves API order, and propagates errors', async () => {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const path = await import('node:path');

  const capturedCalls: Array<{ url: string; options: any }> = [];
  let mode: 'success' | 'empty' | 'error' = 'success';

  const mockProductsInApiOrder = [
    {
      product_name: 'RTX 4090 Gaming OC &amp; Liquid',
      slug: 'rtx-4090-gaming-oc-liquid',
      default_image: 'https://cdn.example.com/gpu.jpg',
      sold_units: 12,
      order_count: 10
    },
    {
      product_name: 'Ryzen 9 9950X',
      slug: 'amd-ryzen-9-9950x-processor',
      default_image: '/media/products/cpu.png',
      sold_units: 25,
      order_count: 20
    },
    {
      product_name: 'DDR5 64GB Kit',
      slug: 'corsair-dominator-ddr5-64gb',
      default_image: null,
      sold_units: 8,
      order_count: 5
    }
  ];

  (globalThis as any).__mockTopSellingApiClient = () => ({
    isLoading: { value: false },
    errorMsg: { value: null },
    request: async (url: string, options: any) => {
      capturedCalls.push({ url, options });
      if (mode === 'error') {
        throw new Error('Top selling endpoint failed');
      }
      if (mode === 'empty') {
        return {
          success: true,
          data: {
            period: { days: options?.query?.days ?? 90, start_date: '2026-09-01', end_date: '2026-11-29' },
            products: []
          }
        };
      }
      return {
        success: true,
        data: {
          period: { days: options?.query?.days ?? 90, start_date: '2026-11-01', end_date: '2026-11-29' },
          products: mockProductsInApiOrder
        }
      };
    }
  });

  const mockDataUrl = pathToFileURL(path.resolve(process.cwd(), 'mock/data.ts')).href;
  const imageValidationUrl = pathToFileURL(path.resolve(process.cwd(), 'utils/imageValidation.ts')).href;

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === './useApiClient' && context.parentURL?.includes('/composables/useProductService.ts')) {
        return { url: 'mock:useApiClientTopSelling', shortCircuit: true };
      }
      if (specifier === '@/mock/data') {
        return { url: mockDataUrl, shortCircuit: true };
      }
      if (specifier === '@/utils/imageValidation') {
        return { url: imageValidationUrl, shortCircuit: true };
      }
      if (specifier === '#app') {
        return { url: 'mock:nuxtAppTopSelling', shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:useApiClientTopSelling') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockTopSellingApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:nuxtAppTopSelling') {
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

    const report = await productService.getTopSellingProducts(30);
    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0]?.url, '/api/v1/products/top-selling/');
    assert.equal(capturedCalls[0]?.options?.method, 'GET');
    assert.deepEqual(capturedCalls[0]?.options?.query, { days: 30 });
    assert.equal(report.period?.days, 30);
    assert.equal(report.products.length, 3);
    // API order and slugs must be preserved verbatim without frontend re-sorting
    assert.deepEqual(
      report.products.map((p: any) => p.product_name),
      mockProductsInApiOrder.map(p => p.product_name)
    );
    assert.deepEqual(
      report.products.map((p: any) => p.slug),
      mockProductsInApiOrder.map(p => p.slug)
    );

    mode = 'empty';
    const emptyReport = await productService.getTopSellingProducts(7);
    assert.equal(capturedCalls[1]?.options?.query?.days, 7);
    assert.deepEqual(emptyReport.products, []);

    mode = 'error';
    await assert.rejects(() => productService.getTopSellingProducts(90), /Top selling endpoint failed/);
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockTopSellingApiClient;
  }
});

test('Admin Dashboard integrates Top Selling Products cleanly below chart row with independent state and no extra controls', () => {
  const pageSource = readFileSync(resolve('pages/admin/index.vue'), 'utf8');
  const parsed = parse(pageSource);
  assert.ok(parsed.descriptor.template, 'pages/admin/index.vue should have a template');
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/index.vue',
    id: 'pages/admin/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Uses productService.getTopSellingProducts with shared performanceDays
  assert.match(pageSource, /productService\.getTopSellingProducts\(requestedDays\)/);
  assert.match(pageSource, /topSellingRequestSeq/);
  assert.match(pageSource, /fetchTopSellingProducts\(\)/);
  assert.match(pageSource, /extractErrorMessage\(err,\s*'Failed to load top selling products\.'\)/);
  assert.match(pageSource, /@click="fetchTopSellingProducts"/);

  // Clears mismatched period data so stale rows never appear under newly selected period
  assert.match(pageSource, /Number\(topSellingData\.value\.period\?\.days\)\s*!==\s*requestedDays/);

  // Layout hierarchy: 12-col analytics grid precedes Top Selling Products full-width card
  const chartsGridIdx = pageSource.indexOf('lg:grid-cols-12');
  const pieChartIdx = pageSource.indexOf('<AdminPieChart');
  const topSellingIdx = pageSource.indexOf('Top Selling Products');
  assert.ok(chartsGridIdx > -1 && pieChartIdx > chartsGridIdx);
  assert.ok(topSellingIdx > pieChartIdx, 'Top Selling Products must appear below the chart row');

  // Uses shared UiTable with rank, product_name, sold_units, order_count and graceful image fallback
  assert.match(pageSource, /<UiTable/);
  assert.match(pageSource, /#cell-rank/);
  assert.match(pageSource, /#cell-product_name/);
  assert.match(pageSource, /#cell-sold_units/);
  assert.match(pageSource, /#cell-order_count/);
  assert.match(pageSource, /\{\{\s*index\s*\+\s*1\s*\}\}/);
  assert.match(pageSource, /decodeHtmlEntities\(item\.product_name\)/);
  assert.match(pageSource, /markTopSellingImageFailed/);
  assert.match(pageSource, /<Package\s+v-else/);
  assert.match(pageSource, /No top selling products for this period\./);

  // Must not introduce frontend sorting, pagination, search, or separate period selector for top-selling
  assert.doesNotMatch(pageSource, /topSellingProducts\.value\.sort|products\.sort\(/);
  assert.doesNotMatch(pageSource, /UiPagination/);

  // Product name links to public storefront /product/{slug}/ in the same tab using API-provided slug
  assert.match(pageSource, /const getTopSellingProductUrl = \(item: TopSellingProduct\): string \| null =>/);
  assert.match(pageSource, /`\/product\/\$\{cleanSlug\}\/`/);
  const productCellMatch = pageSource.match(/<template #cell-product_name[\s\S]*?<\/template>/);
  assert.ok(productCellMatch, '#cell-product_name template slot should exist');
  const productCell = productCellMatch[0];
  assert.match(productCell, /<NuxtLink[\s\S]*?:to="getTopSellingProductUrl\(item\)!"/);
  assert.doesNotMatch(productCell, /target="_blank"/);
  assert.match(productCell, /hover:text-primary/);
  assert.match(productCell, /focus-visible:ring-2/);
});

test('Storefront product detail route /pages/product/[slug].vue resolves route.params.slug cleanly', () => {
  const productPageSource = readFileSync(resolve('pages/product/[slug].vue'), 'utf8');
  const parsed = parse(productPageSource);
  assert.ok(parsed.descriptor.template, 'pages/product/[slug].vue should have a template');
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/product/[slug].vue',
    id: 'pages/product/[slug].vue'
  });
  assert.equal(compiled.errors.length, 0);
  assert.match(productPageSource, /route\.params\.slug/);
  assert.match(productPageSource, /productService\.getProductDetails\(slug\.value\)/);
});

