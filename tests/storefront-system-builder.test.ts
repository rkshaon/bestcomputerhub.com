// File: /tests/storefront-system-builder.test.ts
// #214: storefront builder menu, landing page, dynamic builder page and legacy redirects.
// #232: the feature is now Smart Builder, served under /smart-builder/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';

const read = (path: string) => readFileSync(resolve(path), 'utf8');

const compiles = (path: string) => {
  const source = read(path);
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, `${path} must contain a <template> block`);
  const compiled = compileTemplate({ source: parsed.descriptor.template.content, filename: path, id: path });
  assert.equal(compiled.errors.length, 0, `Template compilation errors: ${compiled.errors.join(', ')}`);
  return source;
};

test('useStorefrontBuilders lists only active builders under one shared key and builds /smart-builder/<slug>/ paths', () => {
  const source = read('composables/useStorefrontBuilders.ts');
  assert.match(source, /export const SYSTEM_BUILDER_BASE_PATH = '\/smart-builder\/';/);
  assert.match(source, /export const getBuilderPath = \(slug: string\): string => `\$\{SYSTEM_BUILDER_BASE_PATH\}\$\{encodeURIComponent\(slug\)\}\/`;/);
  assert.match(source, /useAsyncData<SystemBuilder\[\]>\(\s*'storefront-system-builders'/);
  assert.match(source, /\.filter\(\(builder\) => builder\.is_active\)/);
  // A failing request must never break the header.
  assert.match(source, /catch \{\s*return \[\];\s*\}/);
});

test('Header shows a Smart Builder button linking to /smart-builder/ with a hover menu of builders', () => {
  const source = compiles('components/layout/Header.vue');
  assert.doesNotMatch(source, /to="\/pc-builder\/"/);
  assert.doesNotMatch(source, /<span>PC Builder<\/span>/);
  assert.match(source, /useStorefrontBuilders\(\)/);

  const block = source.slice(source.indexOf('class="group/builders'));
  assert.match(block, /@mouseenter="openBuilderMenu"[\s\S]*?@mouseleave="closeBuilderMenu"[\s\S]*?@focusin="openBuilderMenu"[\s\S]*?@focusout="closeBuilderMenu"/);
  assert.match(block, /:to="SYSTEM_BUILDER_BASE_PATH"/);
  assert.match(block, /<span class="uppercase">Smart Builder<\/span>/);
  assert.match(block, /v-for="builder in storefrontBuilders"[\s\S]*?:to="getBuilderPath\(builder\.slug\)"/);
  // Outside click and Escape close the menu.
  assert.match(source, /if \(!target\.closest\('\.group\\\\\/builders'\)\) \{\s*isBuilderMenuOpen\.value = false;/);
  assert.match(source, /isMoreOpen\.value = false;\s*isBuilderMenuOpen\.value = false;/);
});

test('Mobile bottom nav links to /smart-builder/', () => {
  const source = compiles('components/layout/BottomNav.vue');
  assert.doesNotMatch(source, /\/pc-builder\//);
  assert.match(source, /:to="SYSTEM_BUILDER_BASE_PATH"/);
  assert.match(source, /aria-label="Smart Builder"/);
  assert.match(source, /route\.path\.startsWith\(SYSTEM_BUILDER_BASE_PATH\)/);
});

test('/smart-builder/ lists builders and /smart-builder/[slug]/ renders any builder', () => {
  const index = compiles('pages/smart-builder/index.vue');
  assert.match(index, /await useStorefrontBuilders\(\)/);
  assert.match(index, /:to="getBuilderPath\(builder\.slug\)"/);
  assert.match(index, /rel: 'canonical'/);

  const detail = compiles('pages/smart-builder/[slug].vue');
  assert.match(detail, /<SystemBuilderPage[\s\S]*:key="builderSlug"[\s\S]*:builder-slug="builderSlug"[\s\S]*:canonical-path="getBuilderPath\(builderSlug\)"/);

  const page = compiles('components/commerce/builder/SystemBuilderPage.vue');
  assert.match(page, /\{ name: 'Smart Builder', url: SYSTEM_BUILDER_BASE_PATH \}/);
});

test('Legacy /pc-builder/ and /cc-builder/ pages are gone and 301-redirect to /smart-builder/<slug>/', () => {
  assert.equal(existsSync(resolve('pages/pc-builder/index.vue')), false);
  assert.equal(existsSync(resolve('pages/cc-builder/index.vue')), false);
  const config = read('nuxt.config.ts');
  assert.match(config, /'\/pc-builder\/\*\*': \{ redirect: \{ to: '\/smart-builder\/pc-builder\/', statusCode: 301 \} \}/);
  assert.match(config, /'\/cc-builder\/\*\*': \{ redirect: \{ to: '\/smart-builder\/cc-builder\/', statusCode: 301 \} \}/);
});

test('Old /system-builder/ URLs are gone and 301-redirect to /smart-builder/ (#232)', () => {
  assert.equal(existsSync(resolve('pages/system-builder')), false);
  assert.equal(existsSync(resolve('pages/admin/system-builder')), false);
  const config = read('nuxt.config.ts');
  // The bare section URL keeps its trailing slash (the /** forward would drop it).
  assert.match(config, /'\/system-builder\/': \{ redirect: \{ to: '\/smart-builder\/', statusCode: 301 \} \}/);
  assert.match(config, /'\/system-builder\/\*\*': \{ redirect: \{ to: '\/smart-builder\/\*\*', statusCode: 301 \} \}/);
  assert.match(config, /'\/admin\/system-builder\/\*\*': \{ redirect: \{ to: '\/admin\/smart-builder\/\*\*', statusCode: 301 \} \}/);
});

test('Smart Builder menu sits above the category nav row and closes on navigation', () => {
  const source = read('components/layout/Header.vue');
  // The actions group is a stacking context (md:translate-y-0.5); without its own z-index the later,
  // positioned Category Navigation Row painted over the menu and swallowed its clicks.
  const actions = source.match(/<div class="([^"]*md:translate-y-0\.5[^"]*)">/);
  assert.ok(actions, 'header actions group must exist');
  const actionsClass = actions[1] ?? '';
  assert.match(actionsClass, /\brelative\b/);
  assert.match(actionsClass, /\bz-20\b/);
  assert.ok(
    source.indexOf('class="group/builders') > source.indexOf(actions[0]) &&
      source.indexOf('class="group/builders') < source.indexOf('<!-- Category Navigation Row -->'),
    'Smart Builder menu must live inside the raised actions group'
  );

  assert.match(source, /watch\(\(\) => route\.fullPath, closeBuilderMenuNow\);/);
  assert.match(source, /if \(builderMenuTimer\) clearTimeout\(builderMenuTimer\);\s*\}\);/);
});

test('Builder page lists steps under their step groups and swaps in the picker on Choose (#219)', () => {
  const service = read('composables/useSystemBuilderService.ts');
  assert.match(service, /const getPublicBuilderStepGroups = async/);
  assert.match(service, /\$\{BUILDERS_ENDPOINT\}\$\{encodedSlug\}\/step-groups\//);

  const page = compiles('components/commerce/builder/SystemBuilderPage.vue');
  assert.match(page, /systemBuilderService\.getPublicBuilderStepGroups\(props\.builderSlug\)/);
  assert.match(page, /:groups="stepGroups \|\| \[\]"/);

  const wizard = compiles('components/commerce/builder/SystemBuilderWizard.vue');
  // Group order, then ungrouped steps (including steps whose group is not active).
  assert.match(wizard, /\[\.\.\.props\.groups\]\.sort\(\(a, b\) => a\.display_order - b\.display_order\)/);
  assert.match(wizard, /step\.group === null \|\| !groupIds\.has\(step\.group\)/);
  assert.match(wizard, /title: result\.length > 0 \? 'Other Components' : null/);
  // Picker view replaces the list; picking a product returns unless the step takes a quantity.
  assert.match(wizard, /<template v-if="pickingStep">[\s\S]*?Back to build[\s\S]*?<SystemBuilderStepPanel/);
  assert.match(wizard, /if \(isNewProduct && step\.maximum_quantity <= 1\) backToBuild\(\);/);
  assert.match(wizard, /@click="chooseStep\(step\)"/);
  assert.match(wizard, /@click="setSelection\(step\.id, null\)"/);
  assert.doesNotMatch(wizard, /activeStepId/);
});

test('Step product picker defaults to Price: High to Low and keeps the other sorts (#231)', () => {
  const source = compiles('components/commerce/builder/SystemBuilderStepPanel.vue');
  assert.match(source, /const DEFAULT_ORDERING: BuilderStepProductsOrdering = 'price_high';/);
  assert.match(source, /const ordering = ref<BuilderStepProductsOrdering \| ''>\(DEFAULT_ORDERING\);/);
  // The default is sent to the backend on the first request.
  assert.match(source, /ordering: ordering\.value \|\| undefined/);
  assert.match(source, /\{ value: 'price_high', label: 'Price: High to Low' \}/);
  assert.match(source, /\{ value: '', label: 'Recommended' \}/);
  assert.match(source, /\{ value: 'price_low', label: 'Price: Low to High' \}/);
});
