// File: /tests/product-discount-admin.test.ts
// #745: admin discount tools (form helpers, previews, permission gating).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  SET_PRODUCT_DISCOUNT_PERMISSION,
  buildDiscountPayload,
  describeBulkRemovePreview,
  describeBulkSetPreview,
  describeDiscountAmount,
  emptyDiscountForm,
  extractBlockedItems,
  isoToLocalInput,
  localInputToIso
} from '../utils/productDiscount.ts';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('the permission is the backend codename', () => {
  assert.equal(SET_PRODUCT_DISCOUNT_PERMISSION, 'product_api.set_product_discount');
});

test('a permanent percentage discount sends no dates', () => {
  const { payload, errors } = buildDiscountPayload({ ...emptyDiscountForm(), value: '15' });
  assert.deepEqual(errors, {});
  assert.deepEqual(payload, { discount_type: 'PERCENTAGE', discount_value: '15' });
});

test('an amount typed into a number input arrives as a number and still works', () => {
  const { payload, errors } = buildDiscountPayload({ ...emptyDiscountForm(), value: 15 });
  assert.deepEqual(errors, {});
  assert.deepEqual(payload, { discount_type: 'PERCENTAGE', discount_value: '15' });
  assert.ok(buildDiscountPayload({ ...emptyDiscountForm(), value: 0 }).errors.value);
  assert.equal(buildDiscountPayload({ ...emptyDiscountForm(), type: 'FLAT', value: 999 }, 1000).payload?.discount_value, '999');
});

test('a scheduled discount sends both dates as ISO times', () => {
  const { payload } = buildDiscountPayload({
    type: 'FLAT', value: '500', scheduled: true, startsAt: '2026-12-28T09:00', endsAt: '2026-12-30T18:30'
  });
  assert.equal(payload?.discount_type, 'FLAT');
  assert.equal(payload?.starts_at, new Date('2026-12-28T09:00').toISOString());
  assert.equal(payload?.ends_at, new Date('2026-12-30T18:30').toISOString());
});

test('the form refuses bad amounts and dates before sending', () => {
  assert.ok(buildDiscountPayload({ ...emptyDiscountForm(), value: '' }).errors.value);
  assert.ok(buildDiscountPayload({ ...emptyDiscountForm(), value: '0' }).errors.value);
  assert.ok(buildDiscountPayload({ ...emptyDiscountForm(), value: '100' }).errors.value);
  assert.ok(buildDiscountPayload({ ...emptyDiscountForm(), type: 'FLAT', value: '1000' }, 1000).errors.value);
  assert.equal(buildDiscountPayload({ ...emptyDiscountForm(), type: 'FLAT', value: '999' }, 1000).payload?.discount_value, '999');
  const noDates = buildDiscountPayload({ ...emptyDiscountForm(), value: '10', scheduled: true });
  assert.ok(noDates.errors.startsAt && noDates.errors.endsAt);
  assert.equal(noDates.payload, null);
  const backwards = buildDiscountPayload({ ...emptyDiscountForm(), value: '10', scheduled: true, startsAt: '2026-12-30T09:00', endsAt: '2026-12-29T09:00' });
  assert.ok(backwards.errors.endsAt);
});

test('local datetime text round-trips through ISO', () => {
  const iso = localInputToIso('2026-12-28T09:00');
  assert.ok(iso);
  assert.equal(isoToLocalInput(iso), '2026-12-28T09:00');
  assert.equal(localInputToIso(''), null);
  assert.equal(isoToLocalInput(null), '');
});

test('discount text for the product form', () => {
  assert.equal(describeDiscountAmount('PERCENTAGE', '15.00'), '15% off');
  assert.equal(describeDiscountAmount('FLAT', '500.00'), 'Tk 500 off');
  assert.equal(describeDiscountAmount(null, null), '');
});

test('bulk previews: blocked products stop the apply, removal reports products with no discount', () => {
  const set = (patch: object) => ({ dry_run: true, to_change: [{ id: 1, name: 'A' }], blocked: [], updated: 0, ...patch });
  assert.equal(describeBulkSetPreview(set({}) as any), '1 product will get this discount.');
  assert.match(describeBulkSetPreview(set({ blocked: [{ id: 2, name: 'B', reason: 'UPCOMING', message: 'x' }] }) as any), /nothing can be applied/);
  assert.equal(describeBulkSetPreview(set({ to_change: [] }) as any), 'Nothing to change.');
  assert.match(describeBulkRemovePreview({ dry_run: true, to_change: [], unchanged: [{ id: 1, name: 'A' }], updated: 0 }), /Nothing to remove/);
  assert.match(describeBulkRemovePreview({ dry_run: true, to_change: [{ id: 1, name: 'A' }], unchanged: [{ id: 2, name: 'B' }], updated: 0 }), /removed from 1 product\. 1 has none/);
});

test('the blocked list is read from the failed apply, and ignored for other errors', () => {
  const blocked = [{ id: 7, name: 'Up', reason: 'UPCOMING', message: 'Upcoming products cannot have a discount.' }];
  assert.deepEqual(extractBlockedItems({ data: { success: false, errors: { blocked } } }), blocked);
  assert.deepEqual(extractBlockedItems({ data: { message: 'nope' } }), []);
  assert.deepEqual(extractBlockedItems(null), []);
});

test('every discount control is gated on the discount permission', () => {
  const page = read('pages/admin/products/index.vue');
  assert.match(page, /canSetDiscount = computed\(\(\) => hasPermission\(SET_PRODUCT_DISCOUNT_PERMISSION\)\)/);
  assert.equal((page.match(/:can-discount="canSetDiscount"/g) ?? []).length, 2);
  const bar = read('features/admin/products/components/ProductBulkBrandBar.vue');
  assert.match(bar, /<template v-if="canDiscount">/);
  const form = read('features/admin/products/components/ProductFormModal.vue');
  assert.match(form, /v-if="mode === 'edit' && product && canSetDiscount"/);
});

test('the On sale filter is sent to the list, kept in the URL and cleared with the others', () => {
  const page = read('pages/admin/products/index.vue');
  assert.equal((page.match(/on_sale: onSaleParam\.value/g) ?? []).length, 3);
  assert.match(page, /on_sale: onSaleFilter\.value \? 'true' : undefined/);
  assert.match(page, /onSaleFilter\.value = false;/);
  assert.match(read('composables/useProductService.ts'), /qParams\.append\('on_sale', String\(params\.on_sale\)\)/);
});

test('the service calls the backend discount endpoints', () => {
  const service = read('composables/useProductService.ts');
  assert.match(service, /\/api\/v1\/products\/\$\{id\}\/discount\//);
  assert.match(service, /method: 'PUT'/);
  assert.match(service, /\/api\/v1\/products\/bulk-set-discount\//);
  assert.match(service, /\/api\/v1\/products\/bulk-remove-discount\//);
});
