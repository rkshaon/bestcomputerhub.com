// File: /tests/order-invoice-preview.test.ts
// #704: preview the backend invoice PDF in a modal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, compileTemplate } from '@vue/compiler-sfc';

const read = (file: string) => readFileSync(resolve(file), 'utf8');

test('preview modal compiles and shows the PDF with Download and Print actions', () => {
  const source = read('components/commerce/OrderInvoicePreviewModal.vue');
  const parsed = parse(source);
  assert.ok(parsed.descriptor.template);
  const compiled = compileTemplate({
    source: parsed.descriptor.template.content,
    filename: 'OrderInvoicePreviewModal.vue',
    id: 'preview-modal'
  });
  assert.equal(compiled.errors.length, 0);
  assert.match(source, /<iframe/);
  assert.match(source, /printBlob\(blob\)/);
  assert.match(source, /downloadBlob\(blob, order\)/);
  // The PDF object URL is revoked when the modal closes or unmounts.
  assert.match(source, /URL\.revokeObjectURL/);
});

test('the full buttons variant opens the preview; list variants stay compact', () => {
  const source = read('components/commerce/OrderInvoiceButtons.vue');
  assert.match(source, /OrderInvoicePreviewModal/);
  const compact = source.slice(source.indexOf("variant === 'icon'"));
  assert.doesNotMatch(compact, /isPreviewOpen = true/);
});

test('useOrderInvoice reuses one fetched PDF for download, print and preview', () => {
  const source = read('composables/useOrderInvoice.ts');
  assert.match(source, /return \{ busyOrderId, download, print, fetchPdf, downloadBlob, printBlob \}/);
});
