// File: /tests/products-upcoming-filter.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import { getProductAvailability, UPCOMING_PRICE_LABEL, OUT_OF_STOCK_PRICE_LABEL } from '../utils/productAvailability';

test('getProductAvailability gates price, badge and buy control on is_upcoming / is_out_of_stock', () => {
  const upcoming = getProductAvailability({ is_upcoming: true, is_out_of_stock: false });
  assert.equal(upcoming.badge, 'Coming Soon');
  assert.equal(upcoming.buyLabel, 'Coming Soon');
  assert.equal(upcoming.buyDisabled, true);
  assert.equal(upcoming.priceVisible, false, 'An upcoming product must never show a price');
  assert.equal(upcoming.priceLabel, UPCOMING_PRICE_LABEL);

  const outOfStock = getProductAvailability({ is_upcoming: false, is_out_of_stock: true });
  assert.equal(outOfStock.badge, 'Out of Stock');
  assert.equal(outOfStock.buyDisabled, true);
  assert.equal(outOfStock.priceVisible, false, 'An out-of-stock product must never show a price either');
  assert.equal(outOfStock.priceLabel, OUT_OF_STOCK_PRICE_LABEL);

  // Out of stock wins the badge when both flags are set (backend error
  // precedence), but upcoming wins the price placeholder text; the price
  // stays hidden either way.
  const both = getProductAvailability({ is_upcoming: true, is_out_of_stock: true });
  assert.equal(both.badge, 'Out of Stock');
  assert.equal(both.priceVisible, false);
  assert.equal(both.priceLabel, UPCOMING_PRICE_LABEL);

  const buyable = getProductAvailability({ is_upcoming: false, is_out_of_stock: false }, 'Add More to Cart');
  assert.equal(buyable.badge, null);
  assert.equal(buyable.buyLabel, 'Add More to Cart');
  assert.equal(buyable.buyDisabled, false);
  assert.equal(buyable.priceVisible, true);
  assert.equal(buyable.priceLabel, null);

  assert.equal(UPCOMING_PRICE_LABEL, 'Price to be announced');
  assert.equal(OUT_OF_STOCK_PRICE_LABEL, 'Price unavailable');
});

test('useProductService.getProductsList handles is_upcoming three-state boolean parameter without dropping false', async () => {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const path = await import('node:path');

  const capturedUrls: string[] = [];

  (globalThis as any).__mockProductsUpcomingFilterApiClient = () => ({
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
        return { url: 'mock:useApiClientProductsUpcomingFilter', shortCircuit: true };
      }
      if (specifier === '@/mock/data') {
        return { url: mockDataUrl, shortCircuit: true };
      }
      if (specifier === '@/utils/imageValidation') {
        return { url: imageValidationUrl, shortCircuit: true };
      }
      if (specifier === '#app') {
        return { url: 'mock:nuxtAppProductsUpcomingFilter', shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === 'mock:useApiClientProductsUpcomingFilter') {
        return {
          format: 'module',
          source: 'export const useApiClient = () => globalThis.__mockProductsUpcomingFilterApiClient();',
          shortCircuit: true
        };
      }
      if (url === 'mock:nuxtAppProductsUpcomingFilter') {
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

    // 1. All (is_upcoming omitted / undefined)
    await productService.getProductsList({
      page: 1,
      page_size: 10,
      search: 'gpu'
    });
    const allQuery = new URLSearchParams(capturedUrls[0]?.split('?')[1] ?? '');
    assert.equal(capturedUrls[0]?.startsWith('/api/v1/products/?'), true);
    assert.equal(allQuery.has('is_upcoming'), false, 'is_upcoming must be omitted when undefined (All)');

    // 2. Upcoming only (is_upcoming=true)
    await productService.getProductsList({
      page: 1,
      page_size: 10,
      is_upcoming: true
    });
    const yesQuery = new URLSearchParams(capturedUrls[1]?.split('?')[1] ?? '');
    assert.equal(yesQuery.get('is_upcoming'), 'true');

    // 3. is_upcoming=false must NOT be dropped by truthiness checks
    await productService.getProductsList({
      page: 1,
      page_size: 10,
      is_upcoming: false
    });
    const noQuery = new URLSearchParams(capturedUrls[2]?.split('?')[1] ?? '');
    assert.equal(noQuery.has('is_upcoming'), true, 'is_upcoming=false must be sent explicitly');
    assert.equal(noQuery.get('is_upcoming'), 'false');
  } finally {
    hooks.deregister();
    delete (globalThis as any).__mockProductsUpcomingFilterApiClient;
  }
});

test('admin products filter bar, form modal and product page wire the Upcoming flag end to end', () => {
  const filterBarSource = readFileSync(resolve('features/admin/products/components/ProductFilterBar.vue'), 'utf8');
  // The Upcoming toggle became an option of the Availability select.
  assert.match(filterBarSource, /id="products-availability-filter"/);
  assert.match(filterBarSource, /const availabilityFilter = defineModel<ProductAvailabilityFilter>\('availability', \{ required: true \}\);/);

  const pageSource = readFileSync(resolve('pages/admin/products/index.vue'), 'utf8');
  const parsed = parse(pageSource);
  assert.ok(parsed.descriptor.template, 'pages/admin/products/index.vue should have a template');
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/products/index.vue',
    id: 'pages/admin/products/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Unselected omits is_upcoming; selected sends true
  assert.match(pageSource, /const isUpcomingFilter = ref<boolean>\(route\.query\.is_upcoming === 'true' && !isOutOfStockFilter\.value && !isInStockFilter\.value\);/);
  assert.match(pageSource, /is_upcoming: isUpcomingFilter\.value \? 'true' : undefined/);
  assert.match(pageSource, /isUpcomingFilter\.value = false;/);
  assert.match(pageSource, /v-model:availability="availabilityFilter"/);

  // Product create/edit modal: toggle state, create payload and minimal PATCH diff
  const modalSource = readFileSync(resolve('features/admin/products/components/ProductFormModal.vue'), 'utf8');
  assert.match(modalSource, /const modalIsUpcoming = ref\(false\);/);
  assert.match(modalSource, /is_upcoming: modalIsUpcoming\.value/);
  assert.match(modalSource, /if \(modalIsUpcoming\.value !== orig\.is_upcoming\) \{\s*payload\.is_upcoming = modalIsUpcoming\.value;/);
});

test('storefront never advertises or renders the price of an upcoming product', () => {
  // No Offer in JSON-LD for an upcoming product
  const jsonLdSource = readFileSync(resolve('utils/productJsonLd.ts'), 'utf8');
  assert.match(jsonLdSource, /if \(!product\.is_upcoming && Number\.isFinite\(price\) && price > 0\) \{/);

  // Product card shows the shared placeholder instead of a price and disables the buy control
  const cardSource = readFileSync(resolve('components/commerce/ProductCard.vue'), 'utf8');
  assert.match(cardSource, /\{\{ availability\.priceLabel \}\}/);
  assert.match(cardSource, /:disabled="availability\.buyDisabled"/);

  // Cart add rejects an unavailable product client-side as defense in depth
  const cartStoreSource = readFileSync(resolve('stores/cart.ts'), 'utf8');
  assert.match(cartStoreSource, /This product is not available for purchase yet\./);
});
