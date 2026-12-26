// File: /tests/content-security-remaining-rule-forms.test.ts
// #733: keyword, domain, hidden content, obfuscation and HTML tag rule forms match the backend.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  DOMAIN_MATCH_TYPE_OPTIONS,
  KEYWORD_MATCH_TYPE_OPTIONS,
  OBFUSCATION_INDICATOR_OPTIONS,
  RULE_CATEGORY_OPTIONS
} from '../constants/content-security-rules';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const dir = 'features/admin/content-security/components';

const section = (source: string, start: string, end: string) => {
  const a = source.indexOf(start);
  const b = source.indexOf(end, a);
  assert.ok(a !== -1 && b !== -1, `${start} .. ${end}`);
  return source.slice(a, b);
};

const service = read('composables/useContentSecurityService.ts');
const types = read('types/content-security.ts');
const modal = read(`${dir}/DetectionRuleCreateModal.vue`);
const ruleFiles = readdirSync(resolve(process.cwd(), dir)).filter((f) => /Rule/.test(f));

test('the choice lists match the backend choices', () => {
  assert.deepEqual(KEYWORD_MATCH_TYPE_OPTIONS.map((o) => o.value), ['WORD', 'SUBSTRING']);
  assert.deepEqual(DOMAIN_MATCH_TYPE_OPTIONS.map((o) => o.value), ['EXACT', 'SUBDOMAIN']);
  assert.deepEqual(
    OBFUSCATION_INDICATOR_OPTIONS.map((o) => o.value),
    ['HTML_ENTITY', 'PERCENT_ENCODING', 'JS_ESCAPE', 'BASE64']
  );
  assert.equal(RULE_CATEGORY_OPTIONS.length, 11);
});

test('the types use the exact backend choices and no invalid category remains', () => {
  assert.doesNotMatch(types, /KeywordCategory/);
  assert.match(types, /export type KeywordMatchType = 'SUBSTRING' \| 'WORD';/);
  assert.match(types, /export type DomainMatchType = 'EXACT' \| 'SUBDOMAIN';/);
  assert.match(types, /export type ObfuscationIndicator = 'HTML_ENTITY' \| 'PERCENT_ENCODING' \| 'JS_ESCAPE' \| 'BASE64';/);
  for (const invalid of ['DANGEROUS_TAGS', 'EMBEDDED_CONTENT', 'PLUGIN_OBJECTS', 'DOM_HIJACKING']) {
    assert.doesNotMatch(types, new RegExp(invalid));
    assert.doesNotMatch(service, new RegExp(invalid));
    assert.doesNotMatch(modal, new RegExp(invalid));
  }
});

test('no rule form offers a value the backend rejects', () => {
  for (const file of [...ruleFiles, 'DetectionRuleCreateModal.vue']) {
    const source = read(`${dir}/${file}`);
    assert.doesNotMatch(source, /value="(CONTAINS|REGEX|SUFFIX|DANGEROUS_TAGS|EMBEDDED_CONTENT|PLUGIN_OBJECTS|DOM_HIJACKING)"/, file);
    assert.doesNotMatch(source, /<option value="(SPAM|PHISHING|MALWARE|SCAM|ADULT|DRUG|GAMBLING|INJECTION|OBFUSCATION|HIDDEN_CONTENT|REDIRECT)">/, `${file} lists categories by hand`);
    assert.doesNotMatch(source, /KeywordCategory/, file);
  }
});

test('every rule tab and the create modal build category choices from the shared constant', () => {
  for (const file of ['KeywordRulesTab', 'DomainRulesTab', 'HiddenContentRulesTab', 'ObfuscationRulesTab', 'HtmlTagRulesTab']) {
    const source = read(`${dir}/${file}.vue`);
    const uses = source.match(/v-for="opt in RULE_CATEGORY_OPTIONS"/g) || [];
    assert.equal(uses.length, 2, `${file}: filter and edit selects`);
  }
});

test('keyword and domain forms offer only the backend match types', () => {
  const keyword = read(`${dir}/KeywordRulesTab.vue`);
  const domain = read(`${dir}/DomainRulesTab.vue`);
  assert.equal((keyword.match(/v-for="opt in KEYWORD_MATCH_TYPE_OPTIONS"/g) || []).length, 2);
  assert.equal((domain.match(/v-for="opt in DOMAIN_MATCH_TYPE_OPTIONS"/g) || []).length, 2);
  assert.match(modal, /v-for="opt in KEYWORD_MATCH_TYPE_OPTIONS"/);
  assert.match(modal, /v-for="opt in DOMAIN_MATCH_TYPE_OPTIONS"/);
  assert.match(service, /match_type: keywordMatchType,/);
  assert.match(service, /match_type: domainMatchType,/);
});

test('hidden content rules default to the HIDDEN_CONTENT category', () => {
  const tab = read(`${dir}/HiddenContentRulesTab.vue`);
  assert.match(tab, /category: 'HIDDEN_CONTENT'/);
  assert.doesNotMatch(tab, /category: 'SPAM'|\|\| 'SPAM'/);
});

test('HTML tag rules send only tag and default to a valid category', () => {
  const tab = read(`${dir}/HtmlTagRulesTab.vue`);
  const tagTypes = section(types, 'export interface HtmlTagRule {', 'export interface HtmlTagRulesQueryParams');
  assert.match(tagTypes, /tag: string;/);
  assert.doesNotMatch(tagTypes, /tag_name|pattern/);
  assert.match(modal, /tag: htmlTagForm\.value\.tag\.trim\(\),/);
  assert.match(modal, /category: 'INJECTION',\n\s+severity: 'CRITICAL'/);
  assert.match(tab, /payload\.tag = trimmedName/);
  assert.match(tab, /name: rule\.tag \|\| `Rule #\$\{rule\.id\}`/);
  assert.doesNotMatch(tab, /item\.pattern|selectedHtmlTagRule\.pattern|rule\.tag_name/);
});

test('obfuscation rules use an indicator and a BASE64-only minimum length, never a pattern', () => {
  const obfuscationTypes = section(types, "export type ObfuscationIndicator", 'export type RedirectMechanismType');
  assert.match(obfuscationTypes, /indicator: ObfuscationIndicator;/);
  assert.match(obfuscationTypes, /min_length\?: number \| null;/);
  assert.doesNotMatch(obfuscationTypes, /pattern/);

  const obfuscationService = section(service, 'const getFallbackObfuscationRules', 'const getFallbackRedirectRules');
  assert.match(obfuscationService, /queryObj\.indicator = params\.indicator/);
  assert.match(obfuscationService, /payload\.indicator === BASE64_INDICATOR && payload\.min_length != null/);
  assert.match(obfuscationService, /Select a valid obfuscation indicator\./);
  assert.doesNotMatch(obfuscationService, /payload\.pattern|cleanPayload\.pattern|trimmedPattern/);

  assert.match(modal, /indicator: obfuscationForm\.value\.indicator,/);
  assert.match(modal, /obfuscationForm\.value\.indicator === 'BASE64' && typeof obfuscationForm\.value\.min_length === 'number'/);
  assert.match(modal, /v-model="obfuscationForm\.indicator"/);
  assert.doesNotMatch(modal, /obfuscationForm\.(value\.)?pattern/);

  const tab = read(`${dir}/ObfuscationRulesTab.vue`);
  assert.match(tab, /key: 'indicator'/);
  assert.match(tab, /value="-indicator"/);
  assert.match(tab, /params\.indicator = obfuscationIndicator\.value/);
  assert.match(tab, /payload\.indicator = current\.indicator/);
  assert.match(tab, /payload\.min_length = current\.min_length/);
  assert.match(tab, /v-if="obfuscationEditForm\.indicator === 'BASE64'"/);
  assert.doesNotMatch(tab, /payload\.pattern|item\.pattern|obfuscationEditForm\.pattern|value="-?pattern"/);
});

test('the obfuscation search placeholder reflects that the backend searches descriptions only', () => {
  const tab = read(`${dir}/ObfuscationRulesTab.vue`);
  assert.match(tab, /placeholder="Search descriptions\.\.\."/);
});
