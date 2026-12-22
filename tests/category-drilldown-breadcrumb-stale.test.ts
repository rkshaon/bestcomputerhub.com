import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../components/admin/CategoryDrillDown.vue', import.meta.url), 'utf8');
const fn = source.slice(source.indexOf('const loadBreadcrumb'), source.indexOf('const loadCounts'));

test('each breadcrumb load takes a request number, including the root reset', () => {
  assert.match(source, /let breadcrumbRequest = 0;/);
  assert.match(fn, /const request = \+\+breadcrumbRequest;\s*if \(!id\)/);
});

test('a superseded or off-node response is ignored before it writes state', () => {
  const guard = fn.indexOf('request !== breadcrumbRequest');
  assert.ok(guard > fn.indexOf('await categoryService.getCategoryPath'));
  assert.match(fn, /id !== currentNodeId\.value\) return;/);
  assert.ok(guard < fn.indexOf('breadcrumbPath.value = path'));
  assert.ok(guard < fn.indexOf('currentCategory.value = last'));
});
