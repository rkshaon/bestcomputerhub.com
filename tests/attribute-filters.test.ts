// File: /tests/attribute-filters.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAttributeSelections,
  attributeSelectionsToQuery,
  mergeAttributeSelectionsIntoQuery,
  toggleAttributeSelection,
  countAttributeSelections,
  attributeSelectionsKey,
  appendAttributeParams
} from '../utils/attributeFilters';

test('parses attr_ query keys into selections, ignoring other keys and invalid slugs', () => {
  const selections = parseAttributeSelections({
    ordering: 'price_high',
    'attr_ram-type': 'ddr4,DDR5, ,ddr4',
    attr_capacity: ['16gb', '32gb'],
    'attr_bad slug': 'x',
    attr_: 'y',
    'attr_bus-speed': 'not valid!,3200mhz',
    attr_empty: ''
  });
  assert.deepEqual(selections, {
    'ram-type': ['ddr4', 'ddr5'],
    capacity: ['16gb', '32gb'],
    'bus-speed': ['3200mhz']
  });
});

test('serialises selections with sorted keys and values for stable URLs', () => {
  assert.deepEqual(
    attributeSelectionsToQuery({ 'ram-type': ['ddr5', 'ddr4'], capacity: ['16gb'], none: [] }),
    { 'attr_capacity': '16gb', 'attr_ram-type': 'ddr4,ddr5' }
  );
});

test('merging replaces only attr_ keys', () => {
  const merged = mergeAttributeSelectionsIntoQuery(
    { ordering: 'latest', 'attr_ram-type': 'ddr4' },
    { capacity: ['8gb'] }
  );
  assert.deepEqual(merged, { ordering: 'latest', attr_capacity: '8gb' });
});

test('toggle adds, removes and drops empty attributes without mutating input', () => {
  const start = { 'ram-type': ['ddr4'] };
  const added = toggleAttributeSelection(start, 'ram-type', 'ddr5');
  assert.deepEqual(added, { 'ram-type': ['ddr4', 'ddr5'] });
  assert.deepEqual(start, { 'ram-type': ['ddr4'] });
  const removed = toggleAttributeSelection(start, 'ram-type', 'ddr4');
  assert.deepEqual(removed, {});
});

test('counts selected values and builds an order-independent key', () => {
  assert.equal(countAttributeSelections({ a: ['x', 'y'], b: ['z'] }), 3);
  assert.equal(
    attributeSelectionsKey({ b: ['z'], a: ['y', 'x'] }),
    attributeSelectionsKey({ a: ['x', 'y'], b: ['z'] })
  );
});

test('appends attr_ params to a request', () => {
  const params = new URLSearchParams({ categories: '12' });
  appendAttributeParams(params, { 'ram-type': ['ddr5'] });
  appendAttributeParams(params, undefined);
  assert.equal(params.toString(), 'categories=12&attr_ram-type=ddr5');
});
