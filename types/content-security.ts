// File: /types/content-security.ts

export type KeywordCategory =
  | 'ADULT'
  | 'DRUG'
  | 'GAMBLING'
  | 'HIDDEN_CONTENT'
  | 'INJECTION'
  | 'MALWARE'
  | 'OBFUSCATION'
  | 'PHISHING'
  | 'REDIRECT'
  | 'SCAM'
  | 'SPAM'
  | 'DANGEROUS_TAGS'
  | 'EMBEDDED_CONTENT'
  | 'PLUGIN_OBJECTS'
  | 'DOM_HIJACKING';

export type KeywordSeverity = 'CRITICAL' | 'HIGH' | 'INFO' | 'LOW' | 'MEDIUM';

export type KeywordMatchType = 'SUBSTRING' | 'WORD';

export interface KeywordRule {
  id: number;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  is_active: boolean;
  created_at: string;
  keyword: string;
  match_type: KeywordMatchType;
}

export interface KeywordRuleDetail {
  id: number;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
  updated_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
  keyword: string;
  match_type: KeywordMatchType;
}

export interface CreateKeywordRulePayload {
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  description?: string;
  keyword: string;
  match_type: KeywordMatchType;
}

export interface UpdateKeywordRulePayload {
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
  keyword?: string;
  match_type?: KeywordMatchType;
}

export interface KeywordRulesQueryParams {
  search?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  match_type?: KeywordMatchType;
  is_active?: boolean;
  is_enabled?: boolean;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedKeywordRules {
  results: KeywordRule[];
  count: number;
  page: number;
  pages: number;
  next?: string | null;
  previous?: string | null;
}

export type DomainMatchType = 'EXACT' | 'SUBDOMAIN';

export interface DomainRule {
  id: number;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  is_active: boolean;
  created_at: string;
  domain: string;
  match_type: DomainMatchType;
}

export interface DomainRuleDetail {
  id: number;
  domain: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  match_type: DomainMatchType;
  is_enabled: boolean;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
  updated_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
}

export interface CreateDomainRulePayload {
  domain: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  match_type: DomainMatchType;
  is_enabled?: boolean;
  description?: string;
}

export interface UpdateDomainRulePayload {
  domain?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  match_type?: DomainMatchType;
  is_enabled?: boolean;
  description?: string;
}

export interface DomainRulesQueryParams {
  search?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  match_type?: DomainMatchType;
  is_active?: boolean;
  is_enabled?: boolean;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedDomainRules {
  results: DomainRule[];
  count: number;
  page: number;
  pages: number;
  next?: string | null;
  previous?: string | null;
}

export interface HiddenContentRule {
  id: number;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  is_active: boolean;
  created_at: string;
  pattern: string;
}

export interface HiddenContentRuleDetail {
  id: number;
  pattern: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
  updated_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
}

export interface CreateHiddenContentRulePayload {
  pattern: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
}

export interface UpdateHiddenContentRulePayload {
  pattern?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
}

export interface HiddenContentRulesQueryParams {
  search?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  is_active?: boolean;
  is_enabled?: boolean;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedHiddenContentRules {
  results: HiddenContentRule[];
  count: number;
  page: number;
  pages: number;
  next?: string | null;
  previous?: string | null;
}

export interface ObfuscationRule {
  id: number;
  pattern: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  is_active: boolean;
  created_at: string;
}

export interface ObfuscationRulesQueryParams {
  search?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  is_active?: boolean;
  is_enabled?: boolean;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedObfuscationRules {
  results: ObfuscationRule[];
  count: number;
  page: number;
  pages: number;
  next?: string | null;
  previous?: string | null;
}

export interface ObfuscationRuleDetail {
  id: number;
  pattern: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
  updated_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
}

export interface CreateObfuscationRulePayload {
  pattern: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
}

export interface UpdateObfuscationRulePayload {
  pattern?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
}

export interface RedirectRule {
  id: number;
  pattern: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  is_active: boolean;
  created_at: string;
}

export interface RedirectRulesQueryParams {
  search?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  is_active?: boolean;
  is_enabled?: boolean;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedRedirectRules {
  results: RedirectRule[];
  count: number;
  page: number;
  pages: number;
  next?: string | null;
  previous?: string | null;
}

export interface CreateRedirectRulePayload {
  pattern: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
}

export interface UpdateRedirectRulePayload {
  pattern?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
}

export interface RedirectRuleDetail {
  id: number;
  pattern: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
  updated_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
}

export interface HtmlAttributeRule {
  id: number;
  attribute?: string;
  pattern?: string;
  attribute_name?: string;
  attribute_value?: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  is_active: boolean;
  created_at: string;
}

export interface HtmlAttributeRuleDetail {
  id: number;
  attribute?: string;
  pattern?: string;
  attribute_name?: string;
  attribute_value?: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
  updated_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
}

export interface CreateHtmlAttributeRulePayload {
  attribute?: string;
  attribute_name?: string;
  attribute_value?: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
}

export interface UpdateHtmlAttributeRulePayload {
  attribute?: string;
  attribute_name?: string;
  attribute_value?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
}

export interface HtmlAttributeRulesQueryParams {
  search?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  attribute_name?: string;
  is_active?: boolean;
  is_enabled?: boolean;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedHtmlAttributeRules {
  results: HtmlAttributeRule[];
  count: number;
  page: number;
  pages: number;
  next?: string | null;
  previous?: string | null;
}

export interface HtmlTagRule {
  id: number;
  tag?: string;
  tag_name?: string;
  pattern?: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  is_active: boolean;
  created_at: string;
}

export interface HtmlTagRuleDetail {
  id: number;
  tag?: string;
  tag_name?: string;
  pattern?: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled: boolean;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
  updated_by?: {
    id: number;
    username?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  } | string | number | null;
}

export interface CreateHtmlTagRulePayload {
  tag?: string;
  tag_name?: string;
  category: KeywordCategory;
  severity: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
}

export interface UpdateHtmlTagRulePayload {
  tag?: string;
  tag_name?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  is_enabled?: boolean;
  description?: string;
}

export interface HtmlTagRulesQueryParams {
  search?: string;
  category?: KeywordCategory;
  severity?: KeywordSeverity;
  is_active?: boolean;
  is_enabled?: boolean;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedHtmlTagRules {
  results: HtmlTagRule[];
  count: number;
  page: number;
  pages: number;
  next?: string | null;
  previous?: string | null;
}

export interface ContentScan {
  id: number | string;
  content_type: string;
  object_id: number | string;
  field_name: string;
  status: string;
  risk_score: number;
  finding_count: number;
  scanner_version: string;
  scanned_at: string;
}

export interface ContentScansQueryParams {
  search?: string;
  content_type?: string;
  status?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedContentScans {
  results: ContentScan[];
  count: number;
  page: number;
  pages: number;
  next?: string | null;
  previous?: string | null;
}

export interface ContentScanFindingListItem {
  id: number;
  scan: number;
  content_type: string;
  object_id: number;
  field_name: string;
  detector: string;
  category: KeywordCategory | string;
  severity: KeywordSeverity | string;
  rule_value: string;
  matched_value: string;
  message: string;
  review_status: string;
  created_at: string;
}

export interface ContentScanFindingsQueryParams {
  search?: string;
  scan?: number | string;
  content_type?: string;
  object_id?: number | string;
  field_name?: string;
  detector?: string;
  category?: string;
  severity?: string;
  review_status?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface PaginatedContentScanFindings {
  results: ContentScanFindingListItem[];
  count: number;
  page: number;
  pages: number;
  next?: string | null;
  previous?: string | null;
}

export interface ContentScanFindingDetail {
  id: number;
  scan: number;
  content_type: string;
  object_id: number;
  field_name: string;
  detector: string;
  rule_id_value: string;
  rule_value: string;
  category: KeywordCategory | string;
  severity: KeywordSeverity | string;
  matched_value: string;
  message: string;
  metadata: any;
  review_status: string;
  reviewed_by?: string | number | null;
  reviewed_at?: string | null;
  review_note?: string | null;
  created_at: string;
  updated_at: string;
}

export type Finding = ContentScanFindingDetail;

export interface ContentScanDetail {
  id: number;
  content_type: string;
  object_id: number;
  object_label: string;
  field_name: string;
  status: string;
  risk_score: number;
  scanner_version: string;
  content_hash: string;
  scanned_at: string;
  created_at: string;
  updated_at: string;
  findings: Finding[];
}

export interface ContentScanFindingReviewRequest {
  review_status: 'FALSE_POSITIVE' | 'CONFIRMED' | string;
  review_note?: string | null;
}

export interface ContentScanFindingResolveRequest {
  review_note?: string | null;
}

export interface ContentScanRunRequest {
  scan_type: 'OBJECT' | 'CONTENT_TYPE' | 'ALL' | string;
  content_type?: string;
  object_id?: number | string;
  field_names?: string[];
}

export interface ContentScanRunResult {
  scanned_objects: any;
  scanned_fields: any;
  flagged_fields: any;
  total_findings: number;
  status_counts: any;
  scans: ContentScan[];
}

export interface DetectionRulesSummary {
  keyword_rules: number;
  domain_rules: number;
  hidden_content_rules: number;
  obfuscation_rules: number;
  redirect_rules: number;
  html_attribute_rules: number;
  html_tag_rules: number;
  total: number;
}

// ==========================================
// Content Security overview (admin page)
// ==========================================
export type SecurityStatus = 'Clean' | 'Needs Review' | 'High Risk' | 'Critical' | 'Resolved';
export type SecuritySeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type SecurityContentType = 'Product' | 'Category';
export type DetectorType = 'Keyword' | 'Domain' | 'HTML' | 'Attribute' | 'Redirect' | 'Hidden Content' | 'Obfuscation';

export interface SecurityFinding {
  id: string;
  contentType: SecurityContentType;
  contentId: string | number;
  contentName: string;
  contentSlug: string;
  categoryName?: string;
  field: string;
  riskScore: number;
  status: SecurityStatus;
  severity: SecuritySeverity;
  detector: DetectorType;
  ruleName: string;
  description: string;
  matchedValue: string;
  contextSnippetBefore: string;
  contextSnippetMatched: string;
  contextSnippetAfter: string;
  lineOffset: number;
  scannedAt: string;
  storefrontUrl: string;
  adminEditUrl: string;
}

export interface OverviewSummaryMetrics {
  total: number;
  clean: number;
  cleanPercent: string;
  needsReview: number;
  high: number;
  critical: number;
}
