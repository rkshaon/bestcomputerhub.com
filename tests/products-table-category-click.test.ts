// File: /tests/products-table-category-click.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

test('/admin/products table categories are clickable, reuse selectedCategoryIds filter state, reset pagination, and preserve existing filters', () => {
  const pageSource = readFileSync(resolve('pages/admin/products/index.vue'), 'utf8');
  const parsed = parse(pageSource);
  assert.ok(parsed.descriptor.template, 'pages/admin/products/index.vue should have a template');

  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'pages/admin/products/index.vue',
    id: 'pages/admin/products/index.vue'
  });
  assert.equal(compiled.errors.length, 0);

  // Table cell renders clickable button per category with click.stop to prevent row click bubbling
  assert.match(
    pageSource,
    /<template #cell-category="\{ item: product \}">[\s\S]*v-for="\(cat, idx\) in getClickableCategories\(product\)"[\s\S]*<button[\s\S]*type="button"[\s\S]*@click\.stop="applyCategoryFilterFromTable\(cat\)"/s
  );

  // Visual affordance, accessibility attributes, and preserved Uncategorized fallback
  assert.match(pageSource, /:aria-pressed="isCategorySelected\(cat\.id\)"/);
  assert.match(pageSource, /:title="`Filter by \$\{cat\.name\}`"/);
  assert.match(pageSource, /cursor-pointer/);
  assert.match(pageSource, /hover:text-primary/);
  assert.match(pageSource, /<span v-else>\{\{ getCategoryName\(product\) \}\}<\/span>/);

  // Reuses existing selectedCategoryIds state and activeCategoriesButtonLabel dropdown display
  assert.match(pageSource, /const applyCategoryFilterFromTable = \(category: ProductCategoryRef\) =>/);
  assert.match(pageSource, /selectedCategoryIds\.value = \[idStr\];/);
  assert.match(pageSource, /knownCategoryNames\.value\[singleId\]/);

  // Re-selecting the already active single category resets list pagination if on page > 1
  assert.match(
    pageSource,
    /if \(isAlreadyOnlySelected\) \{\s*if \(viewMode\.value === 'list' && currentPage\.value !== 1\) \{\s*currentPage\.value = 1;\s*\} else \{\s*refreshActiveView\(\);\s*\}\s*return;\s*\}/s
  );

  // Existing watcher resets currentPage to 1 and calls updateRouteAndFetch preserving search/is_zero/pageSize
  assert.match(
    pageSource,
    /watch\(\[debouncedSearchQuery, \(\) => selectedCategoryIds\.value\.join\(','\), isZeroFilter, itemsPerPage\][\s\S]*currentPage\.value = 1;[\s\S]*updateRouteAndFetch\(\);/s
  );
  assert.match(pageSource, /search:\s*debouncedSearchQuery\.value\.trim\(\) \|\| undefined/);
  assert.match(pageSource, /is_zero:\s*isZeroFilter\.value \? 'true' : undefined/);
});
