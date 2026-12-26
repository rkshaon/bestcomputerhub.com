// File: /constants/content-security-rules.ts
// Choices accepted by the content security rule endpoints (redirect and HTML attribute rules).

import type {
  HtmlAttributePatternType,
  KeywordSeverity,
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
