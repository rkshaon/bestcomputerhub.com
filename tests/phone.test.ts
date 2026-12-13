// File: /tests/phone.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, isValidPhone, isBangladeshMobile, toLocalPhone, toStoredPhone, isValidLocalPhone } from '../utils/phone.ts';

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

test('toLocalPhone keeps the 10 digits after +880', () => {
  assert.equal(toLocalPhone('1712345678'), '1712345678');
  assert.equal(toLocalPhone('01712345678'), '1712345678');
  assert.equal(toLocalPhone('+8801712345678'), '1712345678');
  assert.equal(toLocalPhone('+880 1712-345 678'), '1712345678');
  assert.equal(toLocalPhone('17123456789999'), '1712345678');
  assert.equal(toLocalPhone('abc'), '');
  assert.equal(toLocalPhone(null), '');
});

test('toStoredPhone builds +880 and 10 digits, 14 characters', () => {
  assert.equal(toStoredPhone('1712345678'), '+8801712345678');
  assert.equal(toStoredPhone('01712345678'), '+8801712345678');
  assert.equal(toStoredPhone('1712345678').length, 14);
});

test('isValidLocalPhone needs 10 digits of a mobile number', () => {
  assert.equal(isValidLocalPhone('1712345678'), true);
  assert.equal(isValidLocalPhone('171234567'), false);
  assert.equal(isValidLocalPhone('01712345678'), false);
  assert.equal(isValidLocalPhone('1212345678'), false);
  assert.equal(isValidLocalPhone(''), false);
});
