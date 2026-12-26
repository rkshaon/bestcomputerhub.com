// File: /tests/storefront-typography-builder-cms.test.ts
// #722: the Smart Builder and CMS pages follow the storefront typography and layout standard
// in docs/agent-context/design-system.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const builderPage = read('components/commerce/builder/SystemBuilderPage.vue');
const wizard = read('components/commerce/builder/SystemBuilderWizard.vue');
const cmsPage = read('pages/[slug].vue');

test('both pages put the breadcrumb in the grey strip and start content at the standard offset', () => {
  for (const [name, source] of [['builder', builderPage], ['cms', cmsPage]] as const) {
    assert.match(
      source,
      /<div class="bg-muted\/30 border-b">\s*<div class="container mx-auto px-4 py-2 sm:py-2\.5[^"]*">\s*<UiBreadcrumbs :items="breadcrumbs" \/>/,
      `${name}: breadcrumb strip`
    );
    assert.match(source, /container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8/, `${name}: content offset`);
  }
  assert.doesNotMatch(builderPage, /container mx-auto px-4 py-6/);
  assert.doesNotMatch(cmsPage, /py-6 sm:py-8 space-y-6/);
});

test('page titles are 24px on phones and 26px from sm, weight 700', () => {
  assert.equal((builderPage.match(/<h1 class="text-2xl sm:text-\[26px\] font-display font-bold/g) || []).length, 2);
  assert.match(cmsPage, /<h1 class="text-2xl sm:text-\[26px\] font-display font-bold tracking-tight/);
  assert.doesNotMatch(builderPage, /<h1 class="text-\[26px\]/);
});

test('builder section titles are H2 at 24px', () => {
  assert.match(wizard, /bg-muted\/40 text-\[24px\] font-display font-bold text-foreground"/);
  assert.match(wizard, /<h2 class="text-\[24px\] font-display font-bold text-foreground">Your Build<\/h2>/);
  assert.doesNotMatch(wizard, /text-\[18px\]/);
});

test('the CMS article card is 24px padded on phones and 40px from sm', () => {
  assert.match(cmsPage, /<article class="bg-card text-card-foreground border border-border\/80 rounded-2xl p-6 sm:p-10 /);
});
