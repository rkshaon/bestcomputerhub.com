import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BULK_DELETE_MAX_IDS,
  describeBulkDeleteBlock,
  describeDeleteReason,
  describeSkipped,
  summarizeBulkDelete
} from '../utils/categoryBulkDelete.ts';

test('a selection up to the limit can be sent', () => {
  assert.equal(describeBulkDeleteBlock(1), '');
  assert.equal(describeBulkDeleteBlock(BULK_DELETE_MAX_IDS), '');
});

test('a selection over the limit is refused with the count', () => {
  const message = describeBulkDeleteBlock(BULK_DELETE_MAX_IDS + 1);
  assert.match(message, /at most 100/);
  assert.match(message, /101/);
});

test('every backend reason has a short label', () => {
  for (const key of ['featured', 'subcategories', 'products', 'blog_posts', 'suppliers', 'builder_steps']) {
    assert.notEqual(describeDeleteReason(key, 'backend text'), 'backend text', key);
  }
});

test('an unknown reason shows the backend message, then the key', () => {
  assert.equal(describeDeleteReason('new_rule', 'Has something new.'), 'Has something new.');
  assert.equal(describeDeleteReason('new_rule'), 'new_rule');
});

test('a skipped category lists all of its reasons', () => {
  const labels = describeSkipped({
    id: 1,
    name: 'Laptops',
    reasons: { products: 'x', suppliers: 'y' }
  });
  assert.deepEqual(labels, ['Has active products', 'Has active suppliers']);
});

test('the result message covers deleted, skipped and missing', () => {
  assert.equal(
    summarizeBulkDelete({ deleted_count: 3, skipped_count: 0, not_found: [] }),
    'Deleted 3 categories.'
  );
  assert.equal(
    summarizeBulkDelete({ deleted_count: 1, skipped_count: 2, not_found: [9] }),
    'Deleted 1 category. 2 could not be deleted. 1 no longer exists.'
  );
  assert.equal(
    summarizeBulkDelete({ deleted_count: 0, skipped_count: 2, not_found: [4, 5] }),
    'No categories were deleted. 2 could not be deleted. 2 no longer exist.'
  );
});
