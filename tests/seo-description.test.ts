// File: /tests/seo-description.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

// `@/utils` is a Nuxt alias, so resolve it for the Node test runner.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@/utils') {
      return { url: pathToFileURL(resolve(process.cwd(), 'utils/index.ts')).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  }
});

const seoModule = () => import(`${pathToFileURL(resolve(process.cwd(), 'utils/seoDescription.ts')).href}?t=${Date.now()}`);
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('toPlainText turns an HTML description into plain text', async () => {
  const { toPlainText } = await seoModule();
  assert.equal(
    toPlainText('<strong>Short Description</strong><ul><li>16 GB RAM</li><li>1 TB SSD</li></ul>'),
    'Short Description 16 GB RAM 1 TB SSD'
  );
  assert.equal(toPlainText('Surveillance &amp; Security'), 'Surveillance & Security');
  assert.equal(toPlainText('  two\n\nlines\t '), 'two lines');
  assert.equal(toPlainText(''), '');
  assert.equal(toPlainText(null), '');
  assert.equal(toPlainText(undefined), '');
});

test('toSeoDescription shortens a description to the meta description length', async () => {
  const { toSeoDescription, SEO_DESCRIPTION_MAX } = await seoModule();
  const out = toSeoDescription(`<p>${'word '.repeat(60)}</p>`);
  assert.equal(SEO_DESCRIPTION_MAX, 160);
  assert.ok(out.length <= SEO_DESCRIPTION_MAX, `length ${out.length}`);
  assert.ok(out.endsWith('…'), out.slice(-20));
  assert.ok(!out.includes('<') && !out.includes('  ') && out === out.trim());
  assert.equal(toSeoDescription('<p>Short.</p>'), 'Short.');
  assert.equal(toSeoDescription(null), '');
});

test('the product page builds description and og:description from plain text', () => {
  const src = read('pages/product/[slug].vue');
  assert.match(src, /description: \(\) => toSeoDescription\(product\.value\?\.short_description \|\| product\.value\?\.description\)/);
  assert.match(src, /ogDescription: \(\) => toSeoDescription\(product\.value\?\.short_description \|\| product\.value\?\.description\)/);
});

test('the category and brand pages build their meta description from plain text', () => {
  const category = read('pages/product-category/[...slug].vue');
  assert.match(category, /toSeoDescription\(activeCategory\.value\?\.description\)/);
  assert.match(category, /ogDescription: pageDescription/);

  const brand = read('pages/brand/[slug].vue');
  assert.match(brand, /toSeoDescription\(brandDetail\.value\?\.description\)/);
  assert.match(brand, /ogDescription: pageDescription/);
});

test('product JSON-LD shares the plain-text helper instead of keeping its own copy', () => {
  const jsonLd = read('utils/productJsonLd.ts');
  assert.match(jsonLd, /import \{ toPlainText \} from '@\/utils\/seoDescription';/);
  assert.doesNotMatch(jsonLd, /const toPlainText =/);
});
