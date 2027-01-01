// File: /tests/product-questions-form.test.ts
// The FAQ ask-a-question form is always visible (no open/close toggle).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = readFileSync(resolve(process.cwd(), 'components/commerce/ProductQuestions.vue'), 'utf8');

test('the form has no open/close state or buttons', () => {
  assert.doesNotMatch(source, /isFormOpen|openForm|closeForm/);
  assert.doesNotMatch(source, /Ask a Question/);
  assert.doesNotMatch(source, /Cancel question/);
});

test('the form is rendered unconditionally, before the question list', () => {
  const form = source.indexOf('<form');
  assert.ok(form > -1);
  assert.doesNotMatch(source.slice(form, form + 120), /v-if=/);
  assert.ok(form < source.indexOf('<!-- Questions -->'));
});

test('a sent question clears the form instead of closing it', () => {
  assert.match(source, /await questionService\.askProductQuestion[\s\S]*resetForm\(\)/);
});
