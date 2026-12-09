// File: /tests/phone.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, isValidPhone, isBangladeshMobile } from '../utils/phone.ts';

test('normalizePhone removes separators and keeps a leading +', () => {
  assert.equal(normalizePhone(' +880 1711-000 000 '), '+8801711000000');
  assert.equal(normalizePhone('(017) 11.000.000'), '01711000000');
  assert.equal(normalizePhone(null), '');
});

test('isValidPhone mirrors the backend rule: 7-15 digits, optional +', () => {
  assert.equal(isValidPhone('+8801711000000'), true);
  assert.equal(isValidPhone('1234567'), true);
  assert.equal(isValidPhone('123456'), false);
  assert.equal(isValidPhone('call me'), false);
  assert.equal(isValidPhone(''), false);
});

test('isBangladeshMobile accepts 01[3-9] numbers with or without +880', () => {
  for (const phone of ['01711000000', '+8801911000000', '8801311000000', '017 1100 0000']) {
    assert.equal(isBangladeshMobile(phone), true, phone);
  }
  for (const phone of ['01211000000', '0171100000', '+447700900123', '1711000000']) {
    assert.equal(isBangladeshMobile(phone), false, phone);
  }
});
