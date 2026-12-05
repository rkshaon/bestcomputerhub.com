// File: /tests/admin-system-builder-steps-builder-names.test.ts
// #223: the Steps page shows builder names, not "Builder #<id>", without opening the Builder dropdown.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = readFileSync(resolve('pages/admin/system-builder/steps/index.vue'), 'utf8');

test('builders are loaded once for labels, gated on view_builder', () => {
  assert.match(source, /const fetchAllBuilders = async \(\) => \{\s*if \(!canViewBuilders\.value\) return;/);
  assert.match(source, /getBuilders\(\{ page: 1, page_size: 1000 \}\)/);
  assert.match(source, /fetchAllGroups\(\);\s*fetchAllBuilders\(\);/);
});

test('label lookup uses the loaded builders as well as the dropdown pages', () => {
  assert.match(source, /for \(const b of \[\.\.\.allBuilders\.value, \.\.\.builderPagination\.items\.value\]\)/);
});
