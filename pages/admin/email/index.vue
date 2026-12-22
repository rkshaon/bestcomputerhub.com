<!-- File: /pages/admin/email/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { Mail, Search, AlertCircle, Send, Loader2, Info } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useEmailService } from '@/composables/useEmailService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { cn } from '@/utils';
import { fetchAllPages } from '@/utils/fetchAllPages';
import { EMAIL_TYPE_OPTIONS, parseEmailType } from '@/utils/emailLog';
import { smsStatusClass } from '@/utils/smsLog';
import { DEFAULT_SUMMARY_PERIOD, parseSummaryPeriod } from '@/utils/smsCampaign';
import type { EmailLog, EmailLogSummary, EmailStatus, EmailSummaryPeriod, EmailType } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';
import AdminEmailTabs from '@/components/admin/email/AdminEmailTabs.vue';
import AdminEmailLogSummaryCards from '@/components/admin/email/AdminEmailLogSummaryCards.vue';
import AdminSmsPeriodToggle from '@/components/admin/sms/AdminSmsPeriodToggle.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({
  layout: false
});

useSeoMeta({ title: 'Email', robots: 'noindex, nofollow' });

const PERM_VIEW = 'email_api.view_emaillog';
const PERM_SEND = 'email_api.send_test_email';

const STATUS_OPTIONS: Array<{ value: EmailStatus; label: string }> = [
  { value: 1, label: 'Pending' },
  { value: 2, label: 'Processing' },
  { value: 3, label: 'Sent' },
  { value: 4, label: 'Failed' }
];

const emailService = useEmailService();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const { hasPermission } = useAdminPermissions();
const route = useRoute();
const router = useRouter();

const canSend = computed(() => hasPermission(PERM_SEND));
const canViewSummary = computed(() => hasPermission(PERM_VIEW));

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};
const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};
// `?status=3,4` -> [3, 4]; unknown values are dropped.
const parseStatuses = (value: unknown): EmailStatus[] => {
  const wanted = String(Array.isArray(value) ? value[0] : (value ?? '')).split(',').map(Number);
  return STATUS_OPTIONS.map((option) => option.value).filter((status) => wanted.includes(status));
};

// Log list state
const logs = ref<EmailLog[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);

// Only the messages of one campaign (`?campaign=<id>`, linked from the campaign page).
const campaignFilter = computed(() => parsePositiveInt(route.query.campaign, 0) || undefined);
const setCampaignFilter = (value: string) => {
  router.replace({ query: { ...route.query, campaign: value || undefined, page: undefined } });
};

// Campaign picker options, newest first. Needs the campaign view permission; without it the logs still
// load and the picker only offers the campaign already in the URL.
const campaignOptions = ref<Array<{ id: number; name: string }>>([]);
const loadCampaignOptions = async () => {
  if (!hasPermission('email_api.view_emailcampaign')) return;
  try {
    const campaigns = await fetchAllPages((page, size) => emailService.getEmailCampaigns({ page, page_size: size }));
    campaignOptions.value = campaigns.map((campaign) => ({ id: campaign.id, name: campaign.name }));
  } catch {
    campaignOptions.value = [];
  }
};
const campaignSelectOptions = computed(() => {
  const options = [...campaignOptions.value];
  if (campaignFilter.value && !options.some((option) => option.id === campaignFilter.value)) {
    options.unshift({ id: campaignFilter.value, name: `Campaign #${campaignFilter.value}` });
  }
  return options;
});

const searchQuery = ref(route.query.search ? String(route.query.search) : '');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const statusFilter = ref<EmailStatus[]>(parseStatuses(route.query.status));
const toggleStatus = (value: EmailStatus) => {
  statusFilter.value = statusFilter.value.includes(value)
    ? statusFilter.value.filter((status) => status !== value)
    : [...statusFilter.value, value];
};
// Message type (welcome, verification, order confirmation, campaign, test...); undefined = all.
const typeFilter = ref<EmailType | undefined>(parseEmailType(route.query.type));
const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / itemsPerPage.value)));

// Test send form state
const testRecipient = ref('');
const testSubject = ref('');
const testBody = ref('');
const testError = ref<string | null>(null);
const isSending = ref(false);

const formatDateTime = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  }).format(d);
};

const fetchLogs = async () => {
  if (!hasPermission(PERM_VIEW)) {
    errorMsg.value = `Access denied. The ${PERM_VIEW} permission is required to view the email log.`;
    logs.value = [];
    totalCount.value = 0;
    return;
  }

  isLoading.value = true;
  errorMsg.value = null;
  try {
    const res = await emailService.getEmailLogs({
      page: currentPage.value,
      page_size: itemsPerPage.value,
      search: debouncedSearchQuery.value,
      status: statusFilter.value.length ? statusFilter.value : undefined,
      campaign: campaignFilter.value,
      email_type: typeFilter.value
    });
    logs.value = res.results;
    totalCount.value = res.count;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to load the email log.');
    logs.value = [];
    totalCount.value = 0;
  } finally {
    isLoading.value = false;
  }
};

// Summary cards: follow the search, campaign and type filters and the period, not the status chips.
const summaryPeriod = ref<EmailSummaryPeriod>(parseSummaryPeriod(route.query.period));
const summary = ref<EmailLogSummary | null>(null);
const isLoadingSummary = ref(false);
const summaryError = ref<string | null>(null);
const fetchSummary = async () => {
  if (!hasPermission(PERM_VIEW)) return;
  isLoadingSummary.value = true;
  summaryError.value = null;
  try {
    summary.value = await emailService.getEmailLogsSummary({
      period: summaryPeriod.value,
      search: debouncedSearchQuery.value,
      campaign: campaignFilter.value,
      email_type: typeFilter.value
    });
  } catch (err: unknown) {
    summaryError.value = extractErrorMessage(err, 'The email summary could not be loaded.');
  } finally {
    isLoadingSummary.value = false;
  }
};
const refreshAll = () => {
  fetchLogs();
  fetchSummary();
};
const selectSummaryCard = (statuses: EmailStatus[]) => {
  statusFilter.value = [...statuses];
};

// The email is sent in the background; refresh once shortly after a send so
// the new row moves on from Pending without a manual refresh.
let followUpTimer: ReturnType<typeof setTimeout> | null = null;
const scheduleFollowUpRefresh = () => {
  if (followUpTimer) clearTimeout(followUpTimer);
  followUpTimer = setTimeout(() => {
    followUpTimer = null;
    refreshAll();
  }, 4000);
};
onBeforeUnmount(() => {
  if (followUpTimer) clearTimeout(followUpTimer);
});

const submitTestEmail = async () => {
  testError.value = null;
  const recipient = testRecipient.value.trim();
  if (!recipient) {
    testError.value = 'Enter an email address.';
    return;
  }

  isSending.value = true;
  try {
    const subject = testSubject.value.trim();
    const body = testBody.value.trim();
    const log = await emailService.sendTestEmail({
      recipient,
      ...(subject ? { subject } : {}),
      ...(body ? { body } : {})
    });
    toastSuccess(`Test email #${log.id} queued to ${log.recipient}.`);
    testSubject.value = '';
    testBody.value = '';
    if (currentPage.value !== 1) currentPage.value = 1;
    else await fetchLogs();
    scheduleFollowUpRefresh();
  } catch (err: unknown) {
    testError.value = extractErrorMessage(err, 'Failed to send the test email.');
  } finally {
    isSending.value = false;
  }
};

onMounted(() => {
  fetchLogs();
  fetchSummary();
  loadCampaignOptions();
});

watch([summaryPeriod, debouncedSearchQuery, campaignFilter, typeFilter], fetchSummary);

watch([debouncedSearchQuery, statusFilter, itemsPerPage, campaignFilter, typeFilter], () => {
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchLogs();
});
watch(currentPage, fetchLogs);

watch([debouncedSearchQuery, statusFilter, typeFilter, currentPage, itemsPerPage, summaryPeriod], () => {
  router.replace({
    query: {
      ...route.query,
      search: debouncedSearchQuery.value.trim() || undefined,
      status: statusFilter.value.length ? statusFilter.value.join(',') : undefined,
      type: typeFilter.value,
      period: summaryPeriod.value !== DEFAULT_SUMMARY_PERIOD ? summaryPeriod.value : undefined,
      page: currentPage.value !== 1 ? String(currentPage.value) : undefined,
      pageSize: itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined
    }
  });
});

const tableColumns: UiTableColumn<EmailLog>[] = [
  { key: 'created_at', label: 'Time', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5 whitespace-nowrap' },
  { key: 'recipient', label: 'Recipient', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'subject', label: 'Subject', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'status', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'related_user', label: 'Sent by', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' }
];
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">Email</h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton :loading="isLoading" @click="refreshAll" />
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <AdminEmailTabs active="logs" />

      <!-- Summary: messages by status for the period, following search and campaign -->
      <div v-if="canViewSummary" class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Summary</p>
          <AdminSmsPeriodToggle v-model="summaryPeriod" />
        </div>
        <AdminEmailLogSummaryCards
          :summary="summary"
          :is-loading="isLoadingSummary"
          :error="summaryError"
          :selected="statusFilter"
          @select="selectSummaryCard"
          @retry="fetchSummary"
        />
      </div>

      <div class="flex items-start gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl text-xs text-muted-foreground leading-relaxed">
        <Info class="w-4 h-4 shrink-0 mt-0.5 text-primary" />
        <p>
          Every email the system sends is listed below. An email is sent in the background: it starts as
          <strong>Pending</strong> and becomes <strong>Sent</strong> once the mail server accepts it, or <strong>Failed</strong>
          with the error. Unlike SMS, there is no delivery report to check afterwards.
        </p>
      </div>

      <!-- Test send -->
      <form
        v-if="canSend"
        class="bg-card border border-border rounded-xl p-4 space-y-3"
        novalidate
        @submit.prevent="submitTestEmail"
      >
        <div class="flex items-center gap-2">
          <Send class="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 class="text-sm font-bold text-foreground">Send test email</h2>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-[minmax(0,16rem)_minmax(0,14rem)_minmax(0,1fr)_auto] gap-3 md:items-start">
          <div class="space-y-1">
            <label for="email-test-recipient" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Recipient</label>
            <input
              id="email-test-recipient"
              v-model="testRecipient"
              type="email"
              autocomplete="off"
              placeholder="name@example.com"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>
          <div class="space-y-1">
            <label for="email-test-subject" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Subject (optional)</label>
            <input
              id="email-test-subject"
              v-model="testSubject"
              type="text"
              maxlength="255"
              placeholder="Defaults to a short test subject"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>
          <div class="space-y-1">
            <label for="email-test-body" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Message (optional)</label>
            <textarea
              id="email-test-body"
              v-model="testBody"
              rows="2"
              placeholder="Defaults to a short test message"
              class="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30 resize-y"
            />
          </div>
          <UiButton
            type="submit"
            variant="primary"
            class="rounded-xl h-10 px-4 gap-1.5 font-bold text-xs md:mt-[18px]"
            :disabled="isSending"
          >
            <Loader2 v-if="isSending" class="w-3.5 h-3.5 animate-spin" />
            <Send v-else class="w-3.5 h-3.5" />
            <span>Send</span>
          </UiButton>
        </div>
        <p v-if="testError" class="text-xs font-semibold text-destructive flex items-center gap-1.5" role="alert">
          <AlertCircle class="w-3.5 h-3.5 shrink-0" /> {{ testError }}
        </p>
      </form>

      <!-- Search & filters -->
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
        <UiSearchInput v-model="searchQuery" placeholder="Search recipient, subject or message ID..." class="w-full sm:w-80" />
        <div class="flex items-center gap-3 self-end sm:self-center">
          <div class="flex items-center gap-2 border-l border-border pl-3">
            <label for="email-campaign-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Campaign:</label>
            <select
              id="email-campaign-filter"
              :value="campaignFilter ?? ''"
              class="h-9 max-w-[14rem] px-3 bg-background border border-input rounded-lg outline-none text-xs font-semibold cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all"
              @change="setCampaignFilter(($event.target as HTMLSelectElement).value)"
            >
              <option value="">All campaigns</option>
              <option v-for="option in campaignSelectOptions" :key="option.id" :value="option.id">#{{ option.id }} · {{ option.name }}</option>
            </select>
          </div>
          <div class="flex items-center gap-2 border-l border-border pl-3">
            <label for="email-type-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Type:</label>
            <select
              id="email-type-filter"
              :value="typeFilter ?? ''"
              class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-xs font-semibold cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all"
              @change="typeFilter = parseEmailType(($event.target as HTMLSelectElement).value)"
            >
              <option value="">All types</option>
              <option v-for="option in EMAIL_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </div>
          <div class="flex items-center gap-2 border-l border-border pl-3" role="group" aria-label="Filter by status">
            <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Status:</span>
            <button
              type="button"
              :aria-pressed="!statusFilter.length"
              :class="cn('h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all', !statusFilter.length ? 'bg-primary text-primary-foreground border-primary' : 'bg-background border-input text-foreground hover:bg-accent')"
              @click="statusFilter = []"
            >
              All
            </button>
            <button
              v-for="option in STATUS_OPTIONS"
              :key="option.value"
              type="button"
              :aria-pressed="statusFilter.includes(option.value)"
              :class="cn('h-9 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all', statusFilter.includes(option.value) ? 'bg-primary text-primary-foreground border-primary' : 'bg-background border-input text-foreground hover:bg-accent')"
              @click="toggleStatus(option.value)"
            >
              {{ option.label }}
            </button>
          </div>
          <div class="flex items-center gap-1.5 border-l border-border pl-2.5">
            <label for="email-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</label>
            <select
              id="email-page-size"
              v-model="itemsPerPage"
              class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              <option :value="5">5 / page</option>
              <option :value="10">10 / page</option>
              <option :value="25">25 / page</option>
              <option :value="50">50 / page</option>
              <option :value="100">100 / page</option>
              <option :value="1000">1000 / page</option>
            </select>
          </div>
        </div>
      </div>

      <div v-if="errorMsg" class="h-64 flex flex-col items-center justify-center gap-4 p-6 text-center bg-card border border-border rounded-2xl">
        <div class="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
          <AlertCircle class="w-6 h-6" />
        </div>
        <div>
          <p class="text-lg font-bold text-foreground">Failed to Load the Email Log</p>
          <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
        </div>
        <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchLogs">Try Again</UiButton>
      </div>

      <UiTable v-else :columns="tableColumns" :data="logs" :loading="isLoading" key-field="id">
        <template #cell-created_at="{ item }">
          <div class="flex flex-col">
            <span class="font-mono text-xs text-foreground">{{ formatDateTime(item.created_at) }}</span>
            <span class="text-[10px] text-muted-foreground">#{{ item.id }} · {{ item.email_type_label }}</span>
          </div>
        </template>

        <template #cell-recipient="{ item }">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 bg-primary/10 text-primary border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
              <Mail class="w-4 h-4" aria-hidden="true" />
            </div>
            <span class="text-xs font-bold text-foreground font-mono">{{ item.recipient }}</span>
          </div>
        </template>

        <template #cell-subject="{ item }">
          <p class="text-xs text-muted-foreground max-w-xs line-clamp-2 break-words" :title="item.subject">{{ item.subject }}</p>
        </template>

        <template #cell-status="{ item }">
          <div class="flex flex-col items-start gap-1 max-w-[14rem]">
            <span :class="cn('inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider', smsStatusClass(item.status))">
              {{ item.status_label }}
            </span>
            <span v-if="item.status === 4 && item.error_message" class="text-[10px] text-destructive break-words">
              {{ item.error_message }}
            </span>
          </div>
        </template>

        <template #cell-related_user="{ item }">
          <span class="text-xs text-muted-foreground">{{ item.related_user ? `Customer #${item.related_user}` : 'System' }}</span>
        </template>

        <template #empty>
          <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
            <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
              <Search class="w-7 h-7 text-muted-foreground" />
            </div>
            <div>
              <p class="font-display font-medium text-lg text-foreground">No Email Found</p>
              <p class="text-xs max-w-sm mx-auto mt-1">No email matches these filters yet.</p>
            </div>
          </div>
        </template>

        <template #footer>
          <UiPagination
            v-model:current-page="currentPage"
            :total-pages="totalPages"
            :total-count="totalCount"
            :items-per-page="itemsPerPage"
            item-label="messages"
            prefix-label="Showing"
            variant="footer"
          />
        </template>
      </UiTable>
    </div>
  </NuxtLayout>
</template>
