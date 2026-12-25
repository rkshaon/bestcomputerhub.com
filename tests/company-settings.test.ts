// File: /tests/company-settings.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCompanySettingsPatch,
  validateCompanyLogoFile,
  COMPANY_LOGO_MAX_BYTES
} from '../utils/companySettings.ts';
import type { CompanySettingsFields } from '../types/company-settings.ts';

const stored: CompanySettingsFields = {
  name: 'Best Computer Hub',
  address: '',
  phone: '0171',
  email: '',
  website: '',
  tax_id_label: '',
  tax_id: '',
  invoice_footer_note: ''
};

test('patch contains only changed fields, trimmed', () => {
  const patch = buildCompanySettingsPatch(stored, { ...stored, name: '  Best Computer Hub Ltd ', phone: '0171' });
  assert.deepEqual(patch, { name: 'Best Computer Hub Ltd' });
});

test('patch is empty when nothing changed, ignoring surrounding spaces', () => {
  assert.deepEqual(buildCompanySettingsPatch(stored, { ...stored, name: ' Best Computer Hub ' }), {});
});

test('clearing a stored field sends an empty string', () => {
  assert.deepEqual(buildCompanySettingsPatch(stored, { ...stored, phone: '  ' }), { phone: '' });
});

test('logo pre-check accepts png and jpeg and rejects other types and large files', () => {
  assert.equal(validateCompanyLogoFile({ name: 'logo.PNG', size: 1000 }), null);
  assert.equal(validateCompanyLogoFile({ name: 'logo.jpeg', size: 1000 }), null);
  assert.match(validateCompanyLogoFile({ name: 'logo.gif', size: 1000 }) ?? '', /PNG or JPEG/);
  assert.match(validateCompanyLogoFile({ name: 'logo', size: 1000 }) ?? '', /PNG or JPEG/);
  assert.match(validateCompanyLogoFile({ name: 'logo.png', size: COMPANY_LOGO_MAX_BYTES + 1 }) ?? '', /2 MB/);
});
