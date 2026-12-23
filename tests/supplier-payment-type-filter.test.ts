// File: /tests/supplier-payment-type-filter.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = readFileSync(resolve(process.cwd(), 'composables/useSupplierService.ts'), 'utf8');

test('supplier list query uppercases payment_type like the write path', () => {
  assert.match(source, /const mapSupplierQuery = [\s\S]*payment_type: params\.payment_type \? String\(params\.payment_type\)\.toUpperCase\(\) : undefined/);
  assert.match(source, /params: buildQuery\(mapSupplierQuery\(params\)\)/);
});
