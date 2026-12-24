// File: /tests/products-search-autofocus.test.ts
// #672: /admin/products focuses its search box on open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('UiSearchInput focuses itself only when asked, once on mount, on fine-pointer devices', () => {
  const input = read('components/ui/UiSearchInput.vue');
  assert.match(input, /autofocus: false/);
  assert.match(input, /<input\s+ref="inputRef"/);
  assert.match(input, /onMounted\(\(\) => \{\s*if \(props\.autofocus && window\.matchMedia\('\(pointer: fine\)'\)\.matches\) \{\s*inputRef\.value\?\.focus\(\);/);
});

test('the products filter bar turns it on, and the page turns it off when a URL modal is open', () => {
  assert.match(read('features/admin/products/components/ProductFilterBar.vue'), /:autofocus="autofocusSearch"/);
  assert.match(read('pages/admin/products/index.vue'), /:autofocus-search="!route\.query\.modal"/);
});

test('other pages are unchanged: nobody else passes autofocus to UiSearchInput', () => {
  const offenders = ['pages', 'features', 'components']
    .flatMap((dir) => {
      const out: string[] = [];
      const walk = (d: string) => {
        for (const e of readdirSync(resolve(process.cwd(), d), { withFileTypes: true })) {
          const p = `${d}/${e.name}`;
          if (e.isDirectory()) walk(p);
          else if (e.name.endsWith('.vue') && /<UiSearchInput[^>]*:autofocus/.test(read(p))) out.push(p);
        }
      };
      walk(dir);
      return out;
    });
  assert.deepEqual(offenders, ['features/admin/products/components/ProductFilterBar.vue']);
});
