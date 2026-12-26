// File: /constants/content-security-rules.ts
// Choices accepted by the content security rule endpoints (every rule type).

import type {
  DomainMatchType,
  HtmlAttributePatternType,
  KeywordMatchType,
  KeywordSeverity,
  ObfuscationIndicator,
  RedirectMechanismType,
  RuleCategory
} from '@/types';

export const RULE_CATEGORY_OPTIONS: { value: RuleCategory; label: string }[] = [
  { value: 'GAMBLING', label: 'Gambling' },
  { value: 'ADULT', label: 'Adult' },
  { value: 'DRUG', label: 'Drug' },
  { value: 'MALWARE', label: 'Malware' },
  { value: 'SCAM', label: 'Scam' },
  { value: 'SPAM', label: 'Spam' },
  { value: 'PHISHING', label: 'Phishing' },
  { value: 'REDIRECT', label: 'Redirect' },
  { value: 'INJECTION', label: 'Injection' },
  { value: 'OBFUSCATION', label: 'Obfuscation' },
  { value: 'HIDDEN_CONTENT', label: 'Hidden Content' }
];

export const RULE_SEVERITY_OPTIONS: { value: KeywordSeverity; label: string }[] = [
  { value: 'CRITICAL', label: 'Critical' },
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
  { value: 'INFO', label: 'Info' }
];

export const REDIRECT_MECHANISM_TYPE_OPTIONS: { value: RedirectMechanismType; label: string; hint: string }[] = [
  { value: 'JAVASCRIPT', label: 'JavaScript Redirect', hint: 'A JavaScript expression such as window.location' },
  { value: 'META_REFRESH', label: 'HTML Meta Refresh', hint: 'The http-equiv value of a meta redirect, such as refresh' }
];

export const HTML_ATTRIBUTE_PATTERN_TYPE_OPTIONS: { value: HtmlAttributePatternType; label: string; hint: string }[] = [
  { value: 'ATTRIBUTE', label: 'HTML Attribute', hint: 'An attribute name such as onclick' },
  { value: 'SCHEME', label: 'URL Or Script Scheme', hint: 'A scheme such as javascript: or data:text/html' }
];

export const KEYWORD_MATCH_TYPE_OPTIONS: { value: KeywordMatchType; label: string; hint: string }[] = [
  { value: 'WORD', label: 'Whole Word', hint: 'Matches the keyword on word boundaries, case insensitive' },
  { value: 'SUBSTRING', label: 'Substring', hint: 'Matches the keyword anywhere, case insensitive' }
];

export const DOMAIN_MATCH_TYPE_OPTIONS: { value: DomainMatchType; label: string; hint: string }[] = [
  { value: 'EXACT', label: 'Exact Domain', hint: 'Matches the host only' },
  { value: 'SUBDOMAIN', label: 'Domain And Subdomains', hint: 'Also matches any subdomain of the host' }
];

export const OBFUSCATION_INDICATOR_OPTIONS: { value: ObfuscationIndicator; label: string }[] = [
  { value: 'HTML_ENTITY', label: 'HTML Entity Encoded Markup' },
  { value: 'PERCENT_ENCODING', label: 'Percent Encoded Markup' },
  { value: 'JS_ESCAPE', label: 'JavaScript Escape Sequence' },
  { value: 'BASE64', label: 'Base64 Like Payload' }
];
