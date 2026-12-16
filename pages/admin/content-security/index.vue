<!-- File: /pages/admin/content-security/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from '#app';
import { toastSuccess, toastInfo, toastError, extractErrorMessage } from '@/composables/useToast';
import { refDebounced } from '@vueuse/core';
import { useContentSecurityService } from '@/composables/useContentSecurityService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useContentSecurityOverview } from '@/composables/useContentSecurityOverview';

// Extracted Detection Rules Components
import DetectionRuleCreateModal from '@/features/admin/content-security/components/DetectionRuleCreateModal.vue';
import KeywordRulesTab from '@/features/admin/content-security/components/KeywordRulesTab.vue';
import ScanRunModal from '@/features/admin/content-security/components/ScanRunModal.vue';
import DomainRulesTab from '@/features/admin/content-security/components/DomainRulesTab.vue';
import HiddenContentRulesTab from '@/features/admin/content-security/components/HiddenContentRulesTab.vue';
import ObfuscationRulesTab from '@/features/admin/content-security/components/ObfuscationRulesTab.vue';
import RedirectRulesTab from '@/features/admin/content-security/components/RedirectRulesTab.vue';
import HtmlAttributeRulesTab from '@/features/admin/content-security/components/HtmlAttributeRulesTab.vue';
import HtmlTagRulesTab from '@/features/admin/content-security/components/HtmlTagRulesTab.vue';
import FindingsTab from '@/features/admin/content-security/components/FindingsTab.vue';

// Extracted page sections
import ContentSecurityHeader from '@/features/admin/content-security/components/ContentSecurityHeader.vue';
import ScanProgressBanner from '@/features/admin/content-security/components/ScanProgressBanner.vue';
import ContentSecurityMainTabs from '@/features/admin/content-security/components/ContentSecurityMainTabs.vue';
import ContentSecurityOverviewTab from '@/features/admin/content-security/components/ContentSecurityOverviewTab.vue';
import ContentScanResultsPanel from '@/features/admin/content-security/components/ContentScanResultsPanel.vue';
import DetectionRulesSubTabBar from '@/features/admin/content-security/components/DetectionRulesSubTabBar.vue';
import FindingDetailModal from '@/features/admin/content-security/components/FindingDetailModal.vue';
import FindingReviewModal, { type FindingActionTarget } from '@/features/admin/content-security/components/FindingReviewModal.vue';
import FindingResolveModal from '@/features/admin/content-security/components/FindingResolveModal.vue';
import ContentScanDetailModal from '@/features/admin/content-security/components/ContentScanDetailModal.vue';

import type {
  ContentScan,
  ContentScansQueryParams,
  ContentScanDetail,
  ContentScanFindingDetail,
  ContentScanFindingReviewRequest,
  ContentScanFindingResolveRequest,
  ContentScanFindingListItem,
  SecuritySeverity,
  ContentScanFindingsQueryParams,
  DetectionRulesSummary
} from '@/types';

definePageMeta({
  layout: 'admin'
});

useSeoMeta({
  title: 'Content Security - Best Computer Hub Admin',
  robots: 'noindex, nofollow'
});

export interface DetectionRule {
  id: string;
  type: 'keyword' | 'domain' | 'hidden_content' | 'obfuscation' | 'html' | 'attribute' | 'redirect';
  pattern: string;
  category: string;
  severity: SecuritySeverity;
  description: string;
  enabled: boolean;
  matchCount: number;
  updatedAt: string;
}

// ==========================================
// State Management
// ==========================================
const mainTab = ref<'overview' | 'results' | 'findings' | 'rules'>('overview');
const rulesSubTab = ref<'keywords' | 'domains' | 'hidden_content' | 'obfuscation' | 'html' | 'attributes' | 'redirects'>('keywords');

const { hasPermission } = useAdminPermissions();
const canViewKeywords = computed(() => hasPermission('content_security.view_keywordrule'));
const canAddKeywordRule = computed(() => hasPermission('content_security.add_keywordrule'));
const canEditKeywordRule = computed(() => hasPermission('content_security.change_keywordrule'));
const canDeleteKeywordRule = computed(() => hasPermission('content_security.delete_keywordrule'));

const canViewDomains = computed(() => hasPermission('content_security.view_domainrule'));
const canAddDomainRule = computed(() => hasPermission('content_security.add_domainrule'));
const canEditDomainRule = computed(() => hasPermission('content_security.change_domainrule'));
const canDeleteDomainRule = computed(() => hasPermission('content_security.delete_domainrule'));

const canViewHiddenContent = computed(() => hasPermission('content_security.view_hiddencontentrule'));
const canAddHiddenContentRule = computed(() => hasPermission('content_security.add_hiddencontentrule'));
const canEditHiddenContentRule = computed(() => hasPermission('content_security.change_hiddencontentrule'));
const canDeleteHiddenContentRule = computed(() => hasPermission('content_security.delete_hiddencontentrule'));

const canViewObfuscation = computed(() => hasPermission('content_security.view_obfuscationrule'));
const canAddObfuscationRule = computed(() => hasPermission('content_security.add_obfuscationrule'));
const canEditObfuscationRule = computed(() => hasPermission('content_security.change_obfuscationrule'));
const canDeleteObfuscationRule = computed(() => hasPermission('content_security.delete_obfuscationrule'));

const canViewRedirects = computed(() => hasPermission('content_security.view_redirectrule'));
const canAddRedirectRule = computed(() => hasPermission('content_security.add_redirectrule'));
const canEditRedirectRule = computed(() => hasPermission('content_security.change_redirectrule'));
const canDeleteRedirectRule = computed(() => hasPermission('content_security.delete_redirectrule'));

const canViewHtmlAttributeRules = computed(() => hasPermission('content_security.view_htmlattributerule'));
const canAddHtmlAttributeRule = computed(() => hasPermission('content_security.add_htmlattributerule'));
const canEditHtmlAttributeRule = computed(() => hasPermission('content_security.change_htmlattributerule'));
const canDeleteHtmlAttributeRule = computed(() => hasPermission('content_security.delete_htmlattributerule'));

const canViewHtmlTagRules = computed(() => hasPermission('content_security.view_htmltagrule'));
const canAddHtmlTagRule = computed(() => hasPermission('content_security.add_htmltagrule'));
const canEditHtmlTagRule = computed(() => hasPermission('content_security.change_htmltagrule'));
const canDeleteHtmlTagRule = computed(() => hasPermission('content_security.delete_htmltagrule'));

const canViewContentScans = computed(() => hasPermission('content_security.view_contentscan'));
const canRunContentScan = computed(() => hasPermission('content_security.run_content_scan'));
const canViewFindings = computed(() => hasPermission('content_security.view_contentscanfinding'));
const canReviewFinding = computed(() => hasPermission('content_security.review_content_scan_finding'));
const canResolveFinding = computed(() => hasPermission('content_security.resolve_content_scan_finding'));

const contentSecurityService = useContentSecurityService();
const isKeywordsLoading = computed(() => contentSecurityService.isLoading.value);
const keywordsError = computed(() => contentSecurityService.error.value);

// Detection Rules Summary State
const detectionRulesSummary = ref<DetectionRulesSummary>({
  keyword_rules: 0,
  domain_rules: 0,
  hidden_content_rules: 0,
  obfuscation_rules: 0,
  redirect_rules: 0,
  html_attribute_rules: 0,
  html_tag_rules: 0,
  total: 0
});
const isDetectionRulesSummaryLoading = ref(false);

const fetchDetectionRulesSummary = async () => {
  if (
    !canViewKeywords.value &&
    !canViewDomains.value &&
    !canViewHiddenContent.value &&
    !canViewObfuscation.value &&
    !canViewRedirects.value &&
    !canViewHtmlAttributeRules.value &&
    !canViewHtmlTagRules.value
  ) {
    return;
  }

  isDetectionRulesSummaryLoading.value = true;
  try {
    const data = await contentSecurityService.getDetectionRulesSummary();
    detectionRulesSummary.value = data;
  } catch (err: any) {
    // Handled in service
  } finally {
    isDetectionRulesSummaryLoading.value = false;
  }
};

// Detection Rule Modals/Tabs State
const isCreateModalOpen = ref(false);
const createModalInitialType = ref<'keyword' | 'domain' | 'hidden_content' | 'obfuscation' | 'redirect' | 'attribute' | 'html'>('keyword');

const handleOpenCreateModal = (type: any) => {
  createModalInitialType.value = type;
  isCreateModalOpen.value = true;
};

const handleRuleCreated = () => {
  isCreateModalOpen.value = false;
  fetchDetectionRulesSummary();
};

const openAddRuleModal = (type: any) => {
  handleOpenCreateModal(type);
};

// Rules query and fetching are fully managed by the extracted tab panels.

// ==========================================
// Findings Query/Data States
// ==========================================
const isFindingsLoading = ref(false);
const findingsError = ref<string | null>(null);
const findingSearchQuery = ref('');
const debouncedFindingSearch = refDebounced(findingSearchQuery, 300);
const findingContentType = ref<string>('all');
const findingSeverity = ref<string>('all');
const findingDetector = ref<string>('all');
const findingCategory = ref<string>('all');
const findingReviewStatus = ref<string>('all');
const findingOrdering = ref<string>('-created_at');
const findingPage = ref(1);
const findingPageSize = ref(10);
const findingsData = ref<ContentScanFindingListItem[]>([]);
const findingsCount = ref(0);
const findingsPages = ref(1);

const resetFindingFilters = () => {
  findingSearchQuery.value = '';
  findingContentType.value = 'all';
  findingSeverity.value = 'all';
  findingDetector.value = 'all';
  findingCategory.value = 'all';
  findingReviewStatus.value = 'all';
  findingOrdering.value = '-created_at';
  findingPage.value = 1;
};

const fetchFindings = async () => {
  if (!canViewFindings.value) return;

  isFindingsLoading.value = true;
  findingsError.value = null;

  try {
    const params: ContentScanFindingsQueryParams = {
      page: findingPage.value,
      page_size: findingPageSize.value,
      ordering: findingOrdering.value !== '-created_at' ? findingOrdering.value : undefined
    };

    if (debouncedFindingSearch.value.trim()) {
      params.search = debouncedFindingSearch.value.trim();
    }
    if (findingContentType.value !== 'all') {
      params.content_type = findingContentType.value;
    }
    if (findingSeverity.value !== 'all') {
      params.severity = findingSeverity.value;
    }
    if (findingDetector.value !== 'all') {
      params.detector = findingDetector.value;
    }
    if (findingCategory.value !== 'all') {
      params.category = findingCategory.value;
    }
    if (findingReviewStatus.value !== 'all') {
      params.review_status = findingReviewStatus.value;
    }

    const response = await contentSecurityService.getContentScanFindings(params);
    findingsData.value = response.results;
    findingsCount.value = response.count;
    findingsPages.value = response.pages;
  } catch (err: any) {
    findingsError.value = extractErrorMessage(err, 'Failed to retrieve content scan findings.');
  } finally {
    isFindingsLoading.value = false;
  }
};

// URL Routing/Query Management
const route = useRoute();
const router = useRouter();

const syncFromRoute = () => {
  if (route.query.mainTab) mainTab.value = route.query.mainTab as any;
  if (route.query.subTab) {
    if (route.query.subTab === 'hidden-content') {
      rulesSubTab.value = 'hidden_content';
    } else {
      rulesSubTab.value = route.query.subTab as any;
    }
  }

  if (mainTab.value === 'findings') {
    if (route.query.search) findingSearchQuery.value = String(route.query.search);
    if (route.query.content_type) findingContentType.value = String(route.query.content_type);
    if (route.query.severity) findingSeverity.value = String(route.query.severity);
    if (route.query.detector) findingDetector.value = String(route.query.detector);
    if (route.query.category) findingCategory.value = String(route.query.category);
    if (route.query.review_status) findingReviewStatus.value = String(route.query.review_status);
    if (route.query.ordering) findingOrdering.value = String(route.query.ordering);
    if (route.query.page) findingPage.value = parseInt(String(route.query.page)) || 1;
    if (route.query.page_size) findingPageSize.value = parseInt(String(route.query.page_size)) || 10;
  }
};

const updateRouteQuery = () => {
  const query: Record<string, any> = { ...route.query };

  query.mainTab = mainTab.value !== 'overview' ? mainTab.value : undefined;
  query.subTab = mainTab.value === 'rules' && rulesSubTab.value !== 'keywords' ? rulesSubTab.value : undefined;

  if (mainTab.value === 'findings') {
    query.search = findingSearchQuery.value || undefined;
    query.content_type = findingContentType.value !== 'all' ? findingContentType.value : undefined;
    query.severity = findingSeverity.value !== 'all' ? findingSeverity.value : undefined;
    query.detector = findingDetector.value !== 'all' ? findingDetector.value : undefined;
    query.category = findingCategory.value !== 'all' ? findingCategory.value : undefined;
    query.review_status = findingReviewStatus.value !== 'all' ? findingReviewStatus.value : undefined;
    query.ordering = findingOrdering.value !== '-created_at' ? findingOrdering.value : undefined;
    query.page = findingPage.value !== 1 ? String(findingPage.value) : undefined;
    query.page_size = findingPageSize.value !== 10 ? String(findingPageSize.value) : undefined;
  } else {
    delete query.search;
    delete query.category;
    delete query.severity;
    delete query.match_type;
    delete query.is_active;
    delete query.is_enabled;
    delete query.ordering;
    delete query.page;
    delete query.page_size;
  }

  router.replace({ query });
};

// Initial Sync
onMounted(() => {
  syncFromRoute();
  fetchDetectionRulesSummary();
});


// Scan State
const isScanning = ref(false);
const isRunScanModalOpen = ref(false);
const scanProgress = ref(0);
const scanStepText = ref('');
const lastScanTimestamp = ref('14 minutes ago');

const { summaryMetrics, recentFindings } = useContentSecurityOverview();

// ==========================================
// Detection Rules Mock Data
// ==========================================
const rules = ref<DetectionRule[]>([
  // Keywords
  { id: 'R-KW-01', type: 'keyword', pattern: 'free crypto giveaway', category: 'Spam & Scam', severity: 'High', description: 'Detects crypto phishing and fraudulent giveaway phrases in product bodies', enabled: true, matchCount: 14, updatedAt: '2026-08-20' },
  { id: 'R-KW-02', type: 'keyword', pattern: 'whatsapp +', category: 'Off-Platform Contacts', severity: 'Medium', description: 'Blocks direct off-platform messaging solicitation numbers', enabled: true, matchCount: 8, updatedAt: '2026-08-18' },
  { id: 'R-KW-03', type: 'keyword', pattern: 'telegram @', category: 'Off-Platform Contacts', severity: 'Medium', description: 'Blocks unauthorized Telegram support contact strings', enabled: true, matchCount: 19, updatedAt: '2026-08-15' },
  { id: 'R-KW-04', type: 'keyword', pattern: 'viagra|cialis|casino bonus', category: 'Spam Blacklist', severity: 'Critical', description: 'Strict pharma and gambling spam keyword blacklist', enabled: true, matchCount: 42, updatedAt: '2026-08-10' },
  
  // Domains
  { id: 'R-DM-01', type: 'domain', pattern: 'casino-example.com', category: 'Gambling Blacklist', severity: 'Critical', description: 'Blacklisted affiliate casino redirect portal', enabled: true, matchCount: 3, updatedAt: '2026-08-22' },
  { id: 'R-DM-02', type: 'domain', pattern: 'free-giveaway-zone.xyz', category: 'Phishing Host', severity: 'Critical', description: 'Known phishing lure hosting fake reward claim forms', enabled: true, matchCount: 6, updatedAt: '2026-08-21' },
  { id: 'R-DM-03', type: 'domain', pattern: 'tracker-telemetry.biz', category: 'Tracking & Adware', severity: 'High', description: 'Unapproved third-party tracking pixel script host', enabled: true, matchCount: 1, updatedAt: '2026-08-19' },
  { id: 'R-DM-04', type: 'domain', pattern: 'free-file-vault-dl.com', category: 'Malicious Downloads', severity: 'Critical', description: 'Suspicious executable payload distribution domain', enabled: true, matchCount: 2, updatedAt: '2026-08-12' },

  // HTML
  { id: 'R-HT-01', type: 'html', pattern: '<script>', category: 'Dangerous Tags', severity: 'Critical', description: 'Strict ban on raw inline or external script tags in rich text', enabled: true, matchCount: 11, updatedAt: '2026-08-24' },
  { id: 'R-HT-02', type: 'html', pattern: '<iframe>', category: 'Embedded Content', severity: 'Critical', description: 'Disallows embedded third party frames and overlays', enabled: true, matchCount: 4, updatedAt: '2026-08-24' },
  { id: 'R-HT-03', type: 'html', pattern: '<object>', category: 'Plugin Objects', severity: 'Critical', description: 'Blocks legacy ActiveX and object execution containers', enabled: true, matchCount: 0, updatedAt: '2026-08-10' },
  { id: 'R-HT-04', type: 'html', pattern: '<embed>', category: 'Plugin Objects', severity: 'Critical', description: 'Disallows binary payload embedding tags', enabled: true, matchCount: 0, updatedAt: '2026-08-10' },
  { id: 'R-HT-05', type: 'html', pattern: '<base>', category: 'DOM Hijacking', severity: 'Critical', description: 'Prevents base URL redirection hijacking in rich descriptions', enabled: true, matchCount: 1, updatedAt: '2026-08-05' },

  // Attributes
  { id: 'R-AT-01', type: 'attribute', pattern: 'onerror', category: 'Event Handlers', severity: 'Critical', description: 'Blocks inline image / media error event handler execution', enabled: true, matchCount: 5, updatedAt: '2026-08-23' },
  { id: 'R-AT-02', type: 'attribute', pattern: 'onclick', category: 'Event Handlers', severity: 'Critical', description: 'Disallows raw click event attributes in customer content', enabled: true, matchCount: 9, updatedAt: '2026-08-23' },
  { id: 'R-AT-03', type: 'attribute', pattern: 'onload', category: 'Event Handlers', severity: 'Critical', description: 'Blocks body and element load event injection triggers', enabled: true, matchCount: 2, updatedAt: '2026-08-20' },
  { id: 'R-AT-04', type: 'attribute', pattern: 'javascript:', category: 'URI Scheme', severity: 'Critical', description: 'Blocks pseudo-protocol javascript execution in href attributes', enabled: true, matchCount: 7, updatedAt: '2026-08-15' },
  { id: 'R-AT-05', type: 'attribute', pattern: 'formaction', category: 'Form Redirection', severity: 'High', description: 'Blocks formaction override on input and button tags', enabled: true, matchCount: 0, updatedAt: '2026-08-08' },

  // Redirects
  { id: 'R-RD-01', type: 'redirect', pattern: 'http-equiv="refresh"', category: 'Meta Navigation', severity: 'Critical', description: 'Disallows automated client-side meta refresh triggers', enabled: true, matchCount: 2, updatedAt: '2026-08-22' },
  { id: 'R-RD-02', type: 'redirect', pattern: 'window.location', category: 'DOM Redirection', severity: 'Critical', description: 'Detects JavaScript navigation hijacking attempts', enabled: true, matchCount: 1, updatedAt: '2026-08-18' },
  { id: 'R-RD-03', type: 'redirect', pattern: 'bit.ly/|tinyurl.com/', category: 'URL Shorteners', severity: 'Medium', description: 'Flags obfuscated shortener URLs that hide actual destinations', enabled: true, matchCount: 18, updatedAt: '2026-08-14' }
]);

const visibleSubTabs = computed(() => {
  const tabs = [];
  if (canViewKeywords.value) {
    tabs.push({ id: 'keywords', label: 'Keywords', count: detectionRulesSummary.value.keyword_rules });
  }
  if (canViewDomains.value) {
    tabs.push({ id: 'domains', label: 'Domains', count: detectionRulesSummary.value.domain_rules });
  }
  if (canViewHiddenContent.value) {
    tabs.push({ id: 'hidden_content', label: 'Hidden Content', count: detectionRulesSummary.value.hidden_content_rules });
  }
  if (canViewObfuscation.value) {
    tabs.push({ id: 'obfuscation', label: 'Obfuscation', count: detectionRulesSummary.value.obfuscation_rules });
  }
  if (canViewRedirects.value) {
    tabs.push({ id: 'redirects', label: 'Redirect Rules', count: detectionRulesSummary.value.redirect_rules });
  }
  if (canViewHtmlAttributeRules.value) {
    tabs.push({ id: 'attributes', label: 'Dangerous Attributes', count: detectionRulesSummary.value.html_attribute_rules });
  }
  if (canViewHtmlTagRules.value) {
    tabs.push({ id: 'html', label: 'Dangerous HTML', count: detectionRulesSummary.value.html_tag_rules });
  }
  return tabs;
});

const canAddCurrentRule = computed(() => (
  (rulesSubTab.value === 'keywords' && canAddKeywordRule.value) ||
  (rulesSubTab.value === 'domains' && canAddDomainRule.value) ||
  (rulesSubTab.value === 'hidden_content' && canAddHiddenContentRule.value) ||
  (rulesSubTab.value === 'obfuscation' && canAddObfuscationRule.value) ||
  (rulesSubTab.value === 'redirects' && canAddRedirectRule.value) ||
  (rulesSubTab.value === 'attributes' && canAddHtmlAttributeRule.value) ||
  (rulesSubTab.value === 'html' && canAddHtmlTagRule.value)
));

// ==========================================
// Filter State for Scan Results
// ==========================================
const searchQuery = ref('');
const debouncedSearch = refDebounced(searchQuery, 300);
const filterContentType = ref('all');
const filterStatus = ref('all');
const filterSeverity = ref('all');
const filterDetector = ref('all');
const filterCategory = ref('all');

// Pagination
const currentPage = ref(1);
const itemsPerPage = ref(10);

// Content Scans States & Fetching
const isContentScansLoading = ref(false);
const contentScansError = ref<string | null>(null);
const contentScansData = ref<ContentScan[]>([]);
const contentScansCount = ref(0);
const contentScansPages = ref(1);

const fetchContentScans = async () => {
  if (!canViewContentScans.value) return;

  isContentScansLoading.value = true;
  contentScansError.value = null;

  try {
    const params: ContentScansQueryParams = {
      page: currentPage.value,
      page_size: itemsPerPage.value
    };

    if (searchQuery.value.trim()) {
      params.search = searchQuery.value.trim();
    }
    if (filterContentType.value !== 'all') {
      params.content_type = filterContentType.value;
    }
    if (filterStatus.value !== 'all') {
      params.status = filterStatus.value;
    }

    const response = await contentSecurityService.getContentScans(params);
    contentScansData.value = response.results;
    contentScansCount.value = response.count;
    contentScansPages.value = response.pages;
  } catch (err: any) {
    contentScansError.value = extractErrorMessage(err, 'Failed to retrieve content scans.');
  } finally {
    isContentScansLoading.value = false;
  }
};

watch([debouncedSearch, filterContentType, filterStatus, itemsPerPage], () => {
  currentPage.value = 1;
  if (mainTab.value === 'results') {
    fetchContentScans();
  }
});

watch(currentPage, () => {
  if (mainTab.value === 'results') {
    fetchContentScans();
  }
});

const resetFilters = () => {
  searchQuery.value = '';
  filterContentType.value = 'all';
  filterStatus.value = 'all';
  filterSeverity.value = 'all';
  filterDetector.value = 'all';
  filterCategory.value = 'all';
  toastInfo('Filters have been reset.');
};

// ==========================================
// Modal State: Finding Details
// ==========================================
const isFindingDetailsLoading = ref(false);
const selectedFindingDetail = ref<ContentScanFindingDetail | null>(null);

const findingModalState = useAdminModalState<ContentScanFindingDetail>({
  getItems: async (id) => {
    if (mainTab.value !== 'findings') return null;
    if (!canViewFindings.value) return null;
    isFindingDetailsLoading.value = true;
    try {
      const details = await contentSecurityService.getContentScanFindingDetails(id);
      return details;
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Failed to retrieve finding details.');
      toastError(msg);
      return null;
    } finally {
      isFindingDetailsLoading.value = false;
    }
  },
  onResolveError: (id) => {
    if (mainTab.value === 'findings') {
      toastError(`Finding #${id} could not be resolved.`);
      findingModalState.closeModal({ replace: true });
    }
  }
});

watch(() => findingModalState.activeEntity.value, (newEntity) => {
  if (newEntity && mainTab.value === 'findings') {
    selectedFindingDetail.value = newEntity;
  }
}, { immediate: true });

watch(() => findingModalState.isView.value, (isView) => {
  if (!isView) {
    selectedFindingDetail.value = null;
  }
}, { immediate: true });

const openFindingDetail = (finding: { id: number | string }) => {
  if (!canViewFindings.value) {
    toastError('You do not have permission to view finding details.');
    return;
  }
  if (mainTab.value !== 'findings') {
    mainTab.value = 'findings';
  }
  findingModalState.openView(finding.id);
};

const closeFindingDetail = () => {
  findingModalState.closeModal();
};

// ==========================================
// Modal State: Finding Review
// ==========================================
const isReviewModalOpen = ref(false);
const reviewTargetFinding = ref<FindingActionTarget | null>(null);

const reviewForm = ref<{
  review_status: 'FALSE_POSITIVE' | 'CONFIRMED' | '';
  review_note: string;
}>({
  review_status: 'FALSE_POSITIVE',
  review_note: ''
});

const isReviewSubmitting = ref(false);
const reviewFormError = ref<string | null>(null);

const openFindingReview = (finding: FindingActionTarget) => {
  if (!canReviewFinding.value) {
    toastError('You do not have permission to review content scan findings.');
    return;
  }
  reviewTargetFinding.value = finding;
  reviewForm.value = {
    review_status: (finding.review_status === 'CONFIRMED' || finding.review_status === 'FALSE_POSITIVE')
      ? (finding.review_status as 'CONFIRMED' | 'FALSE_POSITIVE')
      : 'FALSE_POSITIVE',
    review_note: finding.review_note || ''
  };
  reviewFormError.value = null;
  isReviewModalOpen.value = true;
};

const closeFindingReview = () => {
  if (isReviewSubmitting.value) return;
  isReviewModalOpen.value = false;
  reviewTargetFinding.value = null;
  reviewFormError.value = null;
};

const submitFindingReview = async () => {
  if (!canReviewFinding.value) {
    toastError('You do not have permission to review content scan findings.');
    return;
  }
  if (!reviewTargetFinding.value) return;

  const status = reviewForm.value.review_status;
  if (!status || (status !== 'FALSE_POSITIVE' && status !== 'CONFIRMED')) {
    reviewFormError.value = 'Please select a valid review decision (False Positive or Confirmed Threat).';
    return;
  }

  const note = reviewForm.value.review_note;
  if (note && note.length > 2000) {
    reviewFormError.value = 'Review note cannot exceed 2000 characters.';
    return;
  }

  reviewFormError.value = null;
  isReviewSubmitting.value = true;

  try {
    const findingId = reviewTargetFinding.value.id;
    const payload: ContentScanFindingReviewRequest = {
      review_status: status
    };
    if (note !== undefined && note !== null && note.trim() !== '') {
      payload.review_note = note.trim();
    } else if (note === '') {
      payload.review_note = '';
    }

    const updated = await contentSecurityService.reviewContentScanFinding(findingId, payload);
    toastSuccess(`Finding #${findingId} review submitted successfully.`);
    closeFindingReview();

    // If currently viewing details for this finding, refresh details
    if (findingModalState.isView.value && selectedFindingDetail.value && String(selectedFindingDetail.value.id) === String(findingId)) {
      try {
        const refreshed = await contentSecurityService.getContentScanFindingDetails(findingId);
        selectedFindingDetail.value = refreshed;
      } catch {
        selectedFindingDetail.value = updated;
      }
    }

    // Refresh findings list to preserve filters, search, and pagination
    await fetchFindings();
  } catch (err: any) {
    const msg = extractErrorMessage(err, 'Failed to submit finding review.');
    reviewFormError.value = msg;
    toastError(msg);
  } finally {
    isReviewSubmitting.value = false;
  }
};

// ==========================================
// Modal State: Finding Resolve
// ==========================================
const isResolveModalOpen = ref(false);
const resolveTargetFinding = ref<FindingActionTarget | null>(null);

const resolveForm = ref<{
  review_note: string;
}>({
  review_note: ''
});

const isResolveSubmitting = ref(false);
const resolveFormError = ref<string | null>(null);

const openFindingResolve = (finding: FindingActionTarget) => {
  if (!canResolveFinding.value) {
    toastError('You do not have permission to resolve content scan findings.');
    return;
  }
  resolveTargetFinding.value = finding;
  resolveForm.value = {
    review_note: finding.review_note || ''
  };
  resolveFormError.value = null;
  isResolveModalOpen.value = true;
};

const closeFindingResolve = () => {
  if (isResolveSubmitting.value) return;
  isResolveModalOpen.value = false;
  resolveTargetFinding.value = null;
  resolveFormError.value = null;
};

const submitFindingResolve = async () => {
  if (!canResolveFinding.value) {
    toastError('You do not have permission to resolve content scan findings.');
    return;
  }
  if (!resolveTargetFinding.value) return;

  const note = resolveForm.value.review_note;
  if (note && note.length > 2000) {
    resolveFormError.value = 'Resolution note cannot exceed 2000 characters.';
    return;
  }

  resolveFormError.value = null;
  isResolveSubmitting.value = true;

  try {
    const findingId = resolveTargetFinding.value.id;
    const payload: ContentScanFindingResolveRequest = {};
    if (note !== undefined && note !== null && note.trim() !== '') {
      payload.review_note = note.trim();
    } else if (note === '') {
      payload.review_note = '';
    }

    const updated = await contentSecurityService.resolveContentScanFinding(findingId, payload);
    toastSuccess(`Finding #${findingId} marked as resolved successfully.`);
    closeFindingResolve();

    // If currently viewing details for this finding, refresh details
    if (findingModalState.isView.value && selectedFindingDetail.value && String(selectedFindingDetail.value.id) === String(findingId)) {
      try {
        const refreshed = await contentSecurityService.getContentScanFindingDetails(findingId);
        selectedFindingDetail.value = refreshed;
      } catch {
        selectedFindingDetail.value = updated;
      }
    }

    // Refresh findings list to preserve filters, search, and pagination
    await fetchFindings();
  } catch (err: any) {
    const msg = extractErrorMessage(err, 'Failed to resolve content scan finding.');
    resolveFormError.value = msg;
    toastError(msg);
  } finally {
    isResolveSubmitting.value = false;
  }
};

const isScanDetailModalOpen = ref(false);
const selectedContentScan = ref<ContentScanDetail | null>(null);

const openScanDetail = async (scan: ContentScan) => {
  try {
    const details = await contentSecurityService.getContentScanDetails(scan.id);
    selectedContentScan.value = details;
    isScanDetailModalOpen.value = true;
  } catch (err: any) {
    toastError(extractErrorMessage(err, 'Failed to load scan details.'));
  }
};

const closeScanDetail = () => {
  isScanDetailModalOpen.value = false;
  selectedContentScan.value = null;
};

const findingsTab = ref<InstanceType<typeof FindingsTab> | null>(null);

const runFullScan = () => {
  isRunScanModalOpen.value = true;
};

const handleScanCompleted = async () => {
  await fetchContentScans();
  if (findingsTab.value && canViewFindings.value) {
    await findingsTab.value.refresh();
  }
};

</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-500 pb-12">
    <!-- Header Row -->
    <ContentSecurityHeader
      :last-scan-timestamp="lastScanTimestamp"
      :can-run="canRunContentScan"
      :is-scanning="isScanning"
      @run="runFullScan"
    />

    <!-- Active Scan Banner (Shows when scan is running) -->
    <ScanProgressBanner
      v-if="isScanning"
      :scan-step-text="scanStepText"
      :scan-progress="scanProgress"
    />

    <!-- Primary Section Navigation Tabs -->
    <ContentSecurityMainTabs
      v-model="mainTab"
      :scan-issue-count="summaryMetrics.critical + summaryMetrics.high + summaryMetrics.needsReview"
      :findings-count="findingsCount"
      :rules-total="detectionRulesSummary.total"
      :can-view-findings="canViewFindings"
    />

    <!-- ========================================== -->
    <!-- SECTION 1: OVERVIEW TAB -->
    <!-- ========================================== -->
    <ContentSecurityOverviewTab
      v-show="mainTab === 'overview'"
      :summary-metrics="summaryMetrics"
      :recent-findings="recentFindings"
      :content-scans-count="contentScansCount"
      @go-to-rules="mainTab = 'rules'"
      @go-to-results="mainTab = 'results'"
      @open-finding="openFindingDetail"
    />

    <!-- ========================================== -->
    <!-- SECTION 2: SCAN RESULTS TAB -->
    <!-- ========================================== -->
    <ContentScanResultsPanel
      v-show="mainTab === 'results'"
      v-model:search-query="searchQuery"
      v-model:filter-content-type="filterContentType"
      v-model:filter-status="filterStatus"
      v-model:items-per-page="itemsPerPage"
      v-model:current-page="currentPage"
      :scans="contentScansData"
      :loading="isContentScansLoading"
      :total-pages="contentScansPages"
      :total-count="contentScansCount"
      @reset="resetFilters"
      @view-detail="openScanDetail"
    />

    <!-- ========================================== -->
    <!-- SECTION: FINDINGS TAB -->
    <!-- ========================================== -->
    <FindingsTab v-if="mainTab === 'findings'" ref="findingsTab" />

    <!-- ========================================== -->
    <!-- SECTION 3: DETECTION RULES TAB -->
    <!-- ========================================== -->
    <div v-show="mainTab === 'rules'" class="space-y-6 animate-in fade-in duration-300">
      <!-- Sub-Tabs for Detection Rules -->
      <DetectionRulesSubTabBar
        v-model="rulesSubTab"
        :tabs="visibleSubTabs"
        :can-add="canAddCurrentRule"
        @add="openAddRuleModal"
      />

      <!-- Sub-Tabs Panels -->
      <KeywordRulesTab 
        v-if="rulesSubTab === 'keywords'" 
        @refresh-summary="fetchDetectionRulesSummary" 
        @open-create="openAddRuleModal('keyword')" 
      />
      <DomainRulesTab 
        v-else-if="rulesSubTab === 'domains'" 
        @refresh-summary="fetchDetectionRulesSummary" 
        @open-create="openAddRuleModal('domain')" 
      />
      <HiddenContentRulesTab 
        v-else-if="rulesSubTab === 'hidden_content'" 
        @refresh-summary="fetchDetectionRulesSummary" 
        @open-create="openAddRuleModal('hidden_content')" 
      />
      <ObfuscationRulesTab 
        v-else-if="rulesSubTab === 'obfuscation'" 
        @refresh-summary="fetchDetectionRulesSummary" 
        @open-create="openAddRuleModal('obfuscation')" 
      />
      <RedirectRulesTab 
        v-else-if="rulesSubTab === 'redirects'" 
        @refresh-summary="fetchDetectionRulesSummary" 
        @open-create="openAddRuleModal('redirect')" 
      />
      <HtmlAttributeRulesTab 
        v-else-if="rulesSubTab === 'attributes'" 
        @refresh-summary="fetchDetectionRulesSummary" 
        @open-create="openAddRuleModal('attribute')" 
      />
      <HtmlTagRulesTab 
        v-else-if="rulesSubTab === 'html'" 
        @refresh-summary="fetchDetectionRulesSummary" 
        @open-create="openAddRuleModal('html')" 
      />

      <!-- Rule Creation Modal (unified) -->
      <DetectionRuleCreateModal
        :is-open="isCreateModalOpen"
        :initial-type="createModalInitialType"
        @close="isCreateModalOpen = false"
        @created="handleRuleCreated"
      />
    </div>


    <!-- ========================================== -->
    <!-- MODAL: FINDING DETAILS -->
    <!-- ========================================== -->
    <FindingDetailModal
      :is-open="findingModalState.isView.value"
      :loading="isFindingDetailsLoading"
      :finding="selectedFindingDetail"
      :can-review="canReviewFinding"
      :can-resolve="canResolveFinding"
      @close="closeFindingDetail"
      @review="openFindingReview"
      @resolve="openFindingResolve"
    />

    <!-- ========================================== -->
    <!-- MODAL: REVIEW CONTENT SCAN FINDING -->
    <!-- ========================================== -->
    <FindingReviewModal
      v-model:review-status="reviewForm.review_status"
      v-model:review-note="reviewForm.review_note"
      :is-open="isReviewModalOpen"
      :target="reviewTargetFinding"
      :submitting="isReviewSubmitting"
      :error="reviewFormError"
      @close="closeFindingReview"
      @submit="submitFindingReview"
    />

    <!-- ========================================== -->
    <!-- MODAL: RESOLVE CONTENT SCAN FINDING -->
    <!-- ========================================== -->
    <FindingResolveModal
      v-model:review-note="resolveForm.review_note"
      :is-open="isResolveModalOpen"
      :target="resolveTargetFinding"
      :submitting="isResolveSubmitting"
      :error="resolveFormError"
      @close="closeFindingResolve"
      @submit="submitFindingResolve"
    />

    <!-- ========================================== -->
    <!-- MODAL: CONTENT SCAN DETAILS -->
    <!-- ========================================== -->
    <ContentScanDetailModal
      :is-open="isScanDetailModalOpen"
      :scan="selectedContentScan"
      @close="closeScanDetail"
    />


    <!-- Run Content Scan Modal -->
    <ScanRunModal
      :is-open="isRunScanModalOpen"
      @close="isRunScanModalOpen = false"
      @completed="handleScanCompleted"
    />
  </div>
</template>
