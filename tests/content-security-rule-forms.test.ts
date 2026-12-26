// File: /tests/content-security-rule-forms.test.ts
// #688: redirect and HTML attribute rule forms send only the fields the backend accepts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  HTML_ATTRIBUTE_PATTERN_TYPE_OPTIONS,
  REDIRECT_MECHANISM_TYPE_OPTIONS,
  RULE_CATEGORY_OPTIONS,
  RULE_SEVERITY_OPTIONS
} from '../constants/content-security-rules';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const section = (source: string, start: string, end: string) => {
  const a = source.indexOf(start);
  const b = source.indexOf(end, a);
  assert.ok(a !== -1 && b !== -1, `${start} .. ${end}`);
  return source.slice(a, b);
};

const service = read('composables/useContentSecurityService.ts');
const redirectService = section(service, 'const getRedirectRules = async', 'const getFallbackHtmlTagRules');
const attributeService = section(service, 'const getHtmlAttributeRules = async', 'const getFallbackContentScans');

test('the choice lists match the backend choices', () => {
  assert.deepEqual(REDIRECT_MECHANISM_TYPE_OPTIONS.map((o) => o.value), ['JAVASCRIPT', 'META_REFRESH']);
  assert.deepEqual(HTML_ATTRIBUTE_PATTERN_TYPE_OPTIONS.map((o) => o.value), ['ATTRIBUTE', 'SCHEME']);
  assert.deepEqual(
    RULE_CATEGORY_OPTIONS.map((o) => o.value).sort(),
    ['ADULT', 'DRUG', 'GAMBLING', 'HIDDEN_CONTENT', 'INJECTION', 'MALWARE', 'OBFUSCATION', 'PHISHING', 'REDIRECT', 'SCAM', 'SPAM']
  );
  assert.deepEqual(RULE_SEVERITY_OPTIONS.map((o) => o.value), ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO']);
});

test('redirect rule create sends mechanism and mechanism_type, never pattern', () => {
  assert.match(redirectService, /mechanism: trimmedMechanism,\n\s+mechanism_type: mechanismType,/);
  assert.match(redirectService, /const mechanismType = payload\.mechanism_type \|\| 'JAVASCRIPT'/);
  assert.match(redirectService, /A redirect rule needs a mechanism\./);
  assert.doesNotMatch(redirectService, /payload\.pattern|cleanPayload\.pattern/);
  assert.match(redirectService, /queryObj\.mechanism_type = params\.mechanism_type/);
});

test('HTML attribute rule create sends pattern and pattern_type, never attribute', () => {
  assert.match(attributeService, /pattern: trimmedPattern,\n\s+pattern_type: patternType,/);
  assert.match(attributeService, /const patternType = payload\.pattern_type \|\| 'ATTRIBUTE'/);
  assert.match(attributeService, /An attribute rule needs a pattern\./);
  assert.doesNotMatch(attributeService, /payload\.attribute|\.attribute\b|attribute_name|attribute_value/);
  assert.match(attributeService, /queryObj\.pattern_type = params\.pattern_type/);
});

test('updates trim and validate the identifying field before the PATCH', () => {
  assert.match(redirectService, /payload\.mechanism !== undefined/);
  assert.match(attributeService, /payload\.pattern !== undefined/);
});

test('the types model the backend fields only', () => {
  const types = read('types/content-security.ts');
  const redirect = section(types, 'export interface RedirectRule {', 'export interface RedirectRulesQueryParams');
  const attribute = section(types, 'export interface HtmlAttributeRule {', 'export interface HtmlAttributeRuleDetail');
  assert.match(redirect, /mechanism: string;\n\s+mechanism_type: RedirectMechanismType;/);
  assert.match(attribute, /pattern: string;\n\s+pattern_type: HtmlAttributePatternType;/);
  assert.doesNotMatch(redirect, /pattern/);
  assert.doesNotMatch(attribute, /attribute/);
  const payloads = section(types, 'export interface CreateRedirectRulePayload', 'export interface HtmlAttributeRulesQueryParams');
  assert.doesNotMatch(payloads, /attribute_name|attribute_value|\battribute\??:/);
});

test('the create modal submits the backend fields for both rule types', () => {
  const modal = read('features/admin/content-security/components/DetectionRuleCreateModal.vue');
  assert.match(modal, /mechanism: redirectForm\.value\.mechanism\.trim\(\),\n\s+mechanism_type: redirectForm\.value\.mechanism_type,/);
  assert.match(modal, /pattern: htmlAttributeForm\.value\.pattern\.trim\(\),\n\s+pattern_type: htmlAttributeForm\.value\.pattern_type,/);
  assert.match(modal, /v-model="redirectForm\.mechanism_type"/);
  assert.match(modal, /v-model="htmlAttributeForm\.pattern_type"/);
  assert.doesNotMatch(modal, /htmlAttributeForm\.value\.attribute|htmlAttributeForm\.attribute|redirectForm\.pattern/);
});

test('the redirect tab lists, filters, orders and edits mechanism and type', () => {
  const tab = read('features/admin/content-security/components/RedirectRulesTab.vue');
  assert.match(tab, /key: 'mechanism'/);
  assert.match(tab, /key: 'mechanism_type'/);
  assert.match(tab, /value="-mechanism"/);
  assert.match(tab, /params\.mechanism_type = redirectMechanismType\.value/);
  assert.match(tab, /payload\.mechanism = trimmedMechanism/);
  assert.match(tab, /payload\.mechanism_type = current\.mechanism_type/);
  assert.doesNotMatch(tab, /payload\.pattern|item\.pattern|redirectEditForm\.pattern|value="-?pattern"/);
});

test('the HTML attribute tab lists, filters, orders and edits pattern and type', () => {
  const tab = read('features/admin/content-security/components/HtmlAttributeRulesTab.vue');
  assert.match(tab, /key: 'pattern_type'/);
  assert.match(tab, /value="-pattern"/);
  assert.match(tab, /params\.pattern_type = htmlAttributePatternType\.value/);
  assert.match(tab, /payload\.pattern = trimmedPattern/);
  assert.match(tab, /payload\.pattern_type = current\.pattern_type/);
  assert.doesNotMatch(tab, /payload\.attribute|item\.attribute|attribute_name|attribute_value/);
});
