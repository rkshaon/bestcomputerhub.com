// File: /tests/storefront-smart-builder-save-build.test.ts
// #230: save a Smart Builder build as PDF, JPG or PNG.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from 'vue/compiler-sfc';
import { fetchImageAsDataUrl, toFileDateStamp } from '../utils/fileExport';

const read = (path: string) => readFileSync(resolve(path), 'utf8');

const compiles = (path: string) => {
  const source = read(path);
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template, `${path} must contain a <template> block`);
  const compiled = compileTemplate({ source: parsed.descriptor.template.content, filename: path, id: path });
  assert.equal(compiled.errors.length, 0, `Template compilation errors: ${compiled.errors.join(', ')}`);
  return source;
};

test('toFileDateStamp formats the local date as YYYY-MM-DD', () => {
  assert.equal(toFileDateStamp(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(toFileDateStamp(new Date(2026, 11, 31)), '2026-12-31');
});

test('fetchImageAsDataUrl returns null instead of failing, and a data URL for a readable image', async () => {
  const realFetch = globalThis.fetch;
  const realFileReader = (globalThis as { FileReader?: unknown }).FileReader;
  try {
    assert.equal(await fetchImageAsDataUrl(null), null);
    assert.equal(await fetchImageAsDataUrl(''), null);

    globalThis.fetch = async () => { throw new TypeError('CORS blocked'); };
    assert.equal(await fetchImageAsDataUrl('https://cdn.example/a.jpg'), null);

    globalThis.fetch = async () => new Response('missing', { status: 404 });
    assert.equal(await fetchImageAsDataUrl('https://cdn.example/a.jpg'), null);

    globalThis.fetch = async () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } });
    assert.equal(await fetchImageAsDataUrl('https://cdn.example/a.jpg'), null);

    let requestInit: RequestInit | undefined;
    globalThis.fetch = async (_url: string | URL | Request, init?: RequestInit) => {
      requestInit = init;
      return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'Content-Type': 'image/png' } });
    };
    // Minimal FileReader stand-in (Node has no FileReader).
    (globalThis as { FileReader?: unknown }).FileReader = class {
      result: string | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      readAsDataURL(blob: Blob) {
        blob.arrayBuffer().then((buffer) => {
          this.result = `data:${blob.type};base64,${Buffer.from(buffer).toString('base64')}`;
          this.onload?.();
        });
      }
    };
    assert.equal(await fetchImageAsDataUrl('https://cdn.example/a.png'), 'data:image/png;base64,AQID');
    assert.equal(requestInit?.mode, 'cors');
    assert.equal(requestInit?.credentials, 'omit');
  } finally {
    globalThis.fetch = realFetch;
    (globalThis as { FileReader?: unknown }).FileReader = realFileReader;
  }
});

test('useBuildSheetExport loads html-to-image and jspdf on demand and fits the PDF on one A4 page', () => {
  const source = read('composables/useBuildSheetExport.ts');
  assert.doesNotMatch(source, /^import .* from 'html-to-image'/m);
  assert.doesNotMatch(source, /^import .* from 'jspdf'/m);
  assert.match(source, /await import\('html-to-image'\)/);
  assert.match(source, /await import\('jspdf'\)/);
  assert.match(source, /format: 'a4'/);
  assert.match(source, /const scale = Math\.min\(1, A4_HEIGHT_MM \/ fullWidthHeightMm\);/);
  assert.doesNotMatch(source, /addPage\(/);
  assert.match(source, /downloadUrl\(await toPng\(element, options\), `\$\{baseFileName\}\.png`\)/);
  assert.match(source, /downloadUrl\(jpeg, `\$\{baseFileName\}\.jpg`\)/);
  assert.match(source, /pdf\.save\(`\$\{baseFileName\}\.pdf`\)/);
});

test('Build sheet is always light and shows header, component table, subtotal, price note and page URL', () => {
  const source = compiles('components/commerce/builder/SystemBuilderBuildSheet.vue');
  assert.match(source, /class="theme-light w-\[794px\] bg-card/);
  assert.match(source, /<img v-if="logo" :src="logo" alt="Best Computer Hub"/);
  assert.match(source, /\{\{ builderName \}\}/);
  assert.match(source, /Saved \{\{ formatDateTime\(savedAt\) \}\}/);
  for (const heading of ['Component', 'Product', 'Qty', 'Unit Price', 'Total']) {
    assert.match(source, new RegExp(`>${heading}</th>`));
  }
  assert.match(source, /<img v-if="item\.photo" :src="item\.photo" :alt="item\.productName"/);
  assert.match(source, /<Package v-else/);
  assert.match(source, /formatCurrency\(item\.unitPrice\)/);
  assert.match(source, /formatCurrency\(item\.lineTotal\)/);
  assert.match(source, /formatCurrency\(subtotal\)/);
  assert.match(source, /Prices are as of \{\{ formatDateTime\(savedAt\) \}\} and may change\./);
  assert.match(source, /\{\{ pageUrl \}\}/);

  const css = read('assets/css/main.css');
  assert.match(css, /:root,\s*\.theme-light \{\s*--background:/);
});

test('Wizard offers Save as PDF/JPG/PNG, disabled until a component is chosen, with the sheet mounted only while saving', () => {
  const source = compiles('components/commerce/builder/SystemBuilderWizard.vue');
  assert.match(source, /\{ format: 'pdf', label: 'PDF', icon: FileText \}/);
  assert.match(source, /\{ format: 'jpg', label: 'JPG', icon: FileImage \}/);
  assert.match(source, /\{ format: 'png', label: 'PNG', icon: FileImage \}/);
  assert.match(source, /:disabled="chosenItems\.length === 0 \|\| exportingFormat !== null"/);
  assert.match(source, /:aria-label="`Save build as \$\{option\.label\}`"/);
  assert.match(source, /:title="`Save build as \$\{option\.label\}`"/);
  assert.match(source, /<Loader2 v-if="exportingFormat === option\.format"/);

  // Off-screen, hidden from assistive tech, and only rendered while a file is being made.
  assert.match(source, /<div v-if="sheetData" class="fixed top-0 -left-\[10000px\] pointer-events-none" aria-hidden="true">/);
  assert.match(source, /`\$\{props\.builder\.slug\}-build-\$\{toFileDateStamp\(savedAt\)\}`/);
  assert.match(source, /fetchImageAsDataUrl\(entry\.selection\.product\.images\?\.\[0\]\)/);
  assert.match(source, /toastError\('Could not save your build\. Please try again\.'\)/);
  assert.match(source, /finally \{\s*exportingFormat\.value = null;\s*sheetData\.value = null;/);

  // Prices come from the backend product (sale price when present); no client-side discounts.
  assert.match(source, /const getUnitPrice = \(selection: StepSelection\): number =>\s*selection\.product\.current_selling_price \?\? selection\.product\.price;/);
});
