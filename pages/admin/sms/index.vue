<!-- File: /pages/admin/sms/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { Smartphone, Search, AlertCircle, Send, Loader2, Info, PackageCheck } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useSmsService, MAX_TEST_SMS_LENGTH } from '@/composables/useSmsService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { cn } from '@/utils';
import { isValidPhone } from '@/utils/phone';
import { describeGatewayAnswer, describeSendAnswer, canCheckDelivery, smsStatusClass, SMS_TYPE_OPTIONS, parseSmsType } from '@/utils/smsLog';
import type { SmsLog, SmsLogSummary, SmsSenderType, SmsStatus, SmsSummaryPeriod, SmsType } from '@/types';
import { SENDER_TYPE_HINTS, SENDER_TYPE_LABELS, DEFAULT_SUMMARY_PERIOD, parseSummaryPeriod } from '@/utils/smsCampaign';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';
import AdminSmsTabs from '@/components/admin/sms/AdminSmsTabs.vue';
import AdminSmsLogSummaryCards from '@/components/admin/sms/AdminSmsLogSummaryCards.vue';
import AdminSmsPeriodToggle from '@/components/admin/sms/AdminSmsPeriodToggle.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({
  layout: false
});

useSeoMeta({ title: 'SMS', robots: 'noindex, nofollow' });

const PERM_VIEW = 'sms_api.view_smslog';
const PERM_SEND = 'sms_api.send_test_sms';
const PERM_CHECK = 'sms_api.check_sms_delivery';

const STATUS_OPTIONS: Array<{ value: SmsStatus; label: string }> = [
  { value: 1, label: 'Pending' },
  { value: 2, label: 'Processing' },
  { value: 3, label: 'Sent' },
  { value: 4, label: 'Failed' }
];

const smsService = useSmsService();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const { hasPermission } = useAdminPermissions();
const route = useRoute();
const router = useRouter();

const canSend = computed(() => hasPermission(PERM_SEND));
const canViewSummary = computed(() => hasPermission(PERM_VIEW));
const canCheck = computed(() => hasPermission(PERM_CHECK));

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};
// `?status=3,4` -> [3, 4]; unknown values are dropped.
const parseStatuses = (value: unknown): SmsStatus[] => {
  const wanted = String(Array.isArray(value) ? value[0] : (value ?? '')).split(',').map(Number);
  return STATUS_OPTIONS.map((option) => option.value).filter((status) => wanted.includes(status));
};

// Log list state
const logs = ref<SmsLog[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);
const checkingId = ref<number | null>(null);

// Only the messages of one campaign (`?campaign=<id>`, linked from the campaign page).
const campaignFilter = computed(() => parsePositiveInt(route.query.campaign, 0) || undefined);
const setCampaignFilter = (value: string) => {
  router.replace({ query: { ...route.query, campaign: value || undefined, page: undefined } });
};

// Campaign picker options, newest first. Needs the campaign view permission; without it the logs still
// load and the picker only offers the campaign already in the URL.
const campaignOptions = ref<Array<{ id: number; name: string }>>([]);
const loadCampaignOptions = async () => {
  try {
    const res = await smsService.getSmsCampaigns({ page_size: 100 });
    campaignOptions.value = res.results.map((campaign) => ({ id: campaign.id, name: campaign.name }));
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
const statusFilter = ref<SmsStatus[]>(parseStatuses(route.query.status));
const toggleStatus = (value: SmsStatus) => {
  statusFilter.value = statusFilter.value.includes(value)
    ? statusFilter.value.filter((status) => status !== value)
    : [...statusFilter.value, value];
};
// Message type (welcome, verification, campaign, test); undefined = all.
const typeFilter = ref<SmsType | undefined>(parseSmsType(route.query.type));
const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePositiveInt(route.query.pageSize, 10));
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / itemsPerPage.value)));

// Test send form state
const testPhone = ref('');
const testMessage = ref('');
const testSenderType = ref<SmsSenderType>('MASKED');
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
    errorMsg.value = `Access denied. The ${PERM_VIEW} permission is required to view the SMS log.`;
    logs.value = [];
    totalCount.value = 0;
    return;
  }

  isLoading.value = true;
  errorMsg.value = null;
  try {
    const res = await smsService.getSmsLogs({
      page: currentPage.value,
      page_size: itemsPerPage.value,
      search: debouncedSearchQuery.value,
      status: statusFilter.value.length ? statusFilter.value : undefined,
      campaign: campaignFilter.value,
      sms_type: typeFilter.value
    });
    logs.value = res.results;
    totalCount.value = res.count;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to load the SMS log.');
    logs.value = [];
    totalCount.value = 0;
  } finally {
    isLoading.value = false;
  }
};

// Summary cards: follow the search, campaign and type filters and the period, not the status chips.
const summaryPeriod = ref<SmsSummaryPeriod>(parseSummaryPeriod(route.query.period));
const summary = ref<SmsLogSummary | null>(null);
const isLoadingSummary = ref(false);
const summaryError = ref<string | null>(null);
const fetchSummary = async () => {
  if (!hasPermission(PERM_VIEW)) return;
  isLoadingSummary.value = true;
  summaryError.value = null;
  try {
    summary.value = await smsService.getSmsLogsSummary({
      period: summaryPeriod.value,
      search: debouncedSearchQuery.value,
      campaign: campaignFilter.value,
      sms_type: typeFilter.value
    });
  } catch (err: unknown) {
    summaryError.value = extractErrorMessage(err, 'The SMS summary could not be loaded.');
  } finally {
    isLoadingSummary.value = false;
  }
};
const refreshAll = () => {
  fetchLogs();
  fetchSummary();
};
const selectSummaryCard = (statuses: SmsStatus[]) => {
  statusFilter.value = [...statuses];
};

// The SMS is sent in the background; refresh once shortly after a send so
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

const submitTestSms = async () => {
  testError.value = null;
  const message = testMessage.value.trim();
  if (!isValidPhone(testPhone.value)) {
    testError.value = 'Enter a valid phone number (7-15 digits, optional leading +).';
    return;
  }
  if (!message) {
    testError.value = 'Enter a message.';
    return;
  }
  if (message.length > MAX_TEST_SMS_LENGTH) {
    testError.value = `The message can be at most ${MAX_TEST_SMS_LENGTH} characters.`;
    return;
  }

  isSending.value = true;
  try {
    const log = await smsService.sendTestSms({ phone: testPhone.value.trim(), message, sender_type: testSenderType.value });
    toastSuccess(`Test SMS #${log.id} queued to ${log.recipient}.`);
    testMessage.value = '';
    if (currentPage.value !== 1) currentPage.value = 1;
    else await fetchLogs();
    scheduleFollowUpRefresh();
  } catch (err: unknown) {
    testError.value = extractErrorMessage(err, 'Failed to send the test SMS.');
  } finally {
    isSending.value = false;
  }
};

const checkDelivery = async (log: SmsLog) => {
  checkingId.value = log.id;
  try {
    const updated = await smsService.checkSmsDelivery(log.id);
    logs.value = logs.value.map((row) => (row.id === updated.id ? updated : row));
    toastSuccess(`Delivery report for SMS #${log.id}: ${describeGatewayAnswer(updated.delivery_report) || 'no answer yet'}.`);
  } catch (err: unknown) {
    handleApiError(err, 'Failed to check delivery.');
  } finally {
    checkingId.value = null;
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

const tableColumns = computed<UiTableColumn<SmsLog>[]>(() => {
  const cols: UiTableColumn<SmsLog>[] = [
    { key: 'created_at', label: 'Time', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5 whitespace-nowrap' },
    { key: 'recipient', label: 'Recipient', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'message', label: 'Message', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'status', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'delivery_report', label: 'Delivery', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'created_by_name', label: 'Sent by', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' }
  ];
  if (canCheck.value) {
    cols.push({ key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-3 text-right', cellClass: 'px-4 py-2.5 text-right' });
  }
  return cols;
});
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">SMS</h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton :loading="isLoading" @click="refreshAll" />
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <AdminSmsTabs active="logs" />

      <!-- Summary: messages by status for the period, following search and campaign -->
      <div v-if="canViewSummary" class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Summary</p>
          <AdminSmsPeriodToggle v-model="summaryPeriod" />
        </div>
        <AdminSmsLogSummaryCards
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
          Every SMS the system sends is listed below. An SMS is sent in the background: it starts as
          <strong>Pending</strong> and becomes <strong>Sent</strong> once the gateway accepts it, or <strong>Failed</strong>
          with the gateway's answer. <strong>Sent</strong> means accepted by the gateway; use <strong>Check delivery</strong>
          for the delivery report.
        </p>
      </div>

      <!-- Test send -->
      <form
        v-if="canSend"
        class="bg-card border border-border rounded-xl p-4 space-y-3"
        novalidate
        @submit.prevent="submitTestSms"
      >
        <div class="flex items-center gap-2">
          <Send class="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 class="text-sm font-bold text-foreground">Send test SMS</h2>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-[minmax(0,14rem)_minmax(0,10rem)_minmax(0,1fr)_auto] gap-3 md:items-start">
          <div class="space-y-1">
            <label for="sms-test-phone" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Phone</label>
            <input
              id="sms-test-phone"
              v-model="testPhone"
              type="tel"
              inputmode="tel"
              autocomplete="off"
              placeholder="01XXXXXXXXX"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>
          <div class="space-y-1">
            <label for="sms-test-sender" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Sender</label>
            <select
              id="sms-test-sender"
              v-model="testSenderType"
              :title="SENDER_TYPE_HINTS[testSenderType]"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option v-for="(label, value) in SENDER_TYPE_LABELS" :key="value" :value="value">{{ label }}</option>
            </select>
          </div>
          <div class="space-y-1">
            <div class="flex items-center justify-between">
              <label for="sms-test-message" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Message</label>
              <span
                :class="cn('text-[10px] tabular-nums', testMessage.length > MAX_TEST_SMS_LENGTH ? 'text-destructive font-bold' : 'text-muted-foreground')"
                aria-live="polite"
              >
                {{ testMessage.length }} / {{ MAX_TEST_SMS_LENGTH }}
              </span>
            </div>
            <textarea
              id="sms-test-message"
              v-model="testMessage"
              rows="2"
              placeholder="Test message"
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
        <p class="text-[11px] text-muted-foreground">
          This sends a real SMS through the gateway and uses SMS credit.
        </p>
      </form>

      <!-- Search & filters -->
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
        <UiSearchInput v-model="searchQuery" placeholder="Search recipient or message ID..." class="w-full sm:w-80" />
        <div class="flex items-center gap-3 self-end sm:self-center">
          <div class="flex items-center gap-2 border-l border-border pl-3">
            <label for="sms-campaign-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Campaign:</label>
            <select
              id="sms-campaign-filter"
              :value="campaignFilter ?? ''"
              class="h-9 max-w-[14rem] px-3 bg-background border border-input rounded-lg outline-none text-xs font-semibold cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all"
              @change="setCampaignFilter(($event.target as HTMLSelectElement).value)"
            >
              <option value="">All campaigns</option>
              <option v-for="option in campaignSelectOptions" :key="option.id" :value="option.id">#{{ option.id }} · {{ option.name }}</option>
            </select>
          </div>
          <div class="flex items-center gap-2 border-l border-border pl-3">
            <label for="sms-type-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Type:</label>
            <select
              id="sms-type-filter"
              :value="typeFilter ?? ''"
              class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-xs font-semibold cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all"
              @change="typeFilter = parseSmsType(($event.target as HTMLSelectElement).value)"
            >
              <option value="">All types</option>
              <option v-for="option in SMS_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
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
            <label for="sms-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</label>
            <select
              id="sms-page-size"
              v-model="itemsPerPage"
              class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              <option :value="10">10 / page</option>
              <option :value="25">25 / page</option>
              <option :value="50">50 / page</option>
              <option :value="100">100 / page</option>
            </select>
          </div>
        </div>
      </div>

      <div v-if="errorMsg" class="h-64 flex flex-col items-center justify-center gap-4 p-6 text-center bg-card border border-border rounded-2xl">
        <div class="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
          <AlertCircle class="w-6 h-6" />
        </div>
        <div>
          <p class="text-lg font-bold text-foreground">Failed to Load the SMS Log</p>
          <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
        </div>
        <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchLogs">Try Again</UiButton>
      </div>

      <UiTable v-else :columns="tableColumns" :data="logs" :loading="isLoading" key-field="id">
        <template #cell-created_at="{ item }">
          <div class="flex flex-col">
            <span class="font-mono text-xs text-foreground">{{ formatDateTime(item.created_at) }}</span>
            <span class="text-[10px] text-muted-foreground">#{{ item.id }} · {{ item.sms_type }} · {{ SENDER_TYPE_LABELS[item.sender_type] ?? item.sender_type }}</span>
          </div>
        </template>

        <template #cell-recipient="{ item }">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 bg-primary/10 text-primary border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
              <Smartphone class="w-4 h-4" aria-hidden="true" />
            </div>
            <span class="text-xs font-bold text-foreground font-mono">{{ item.recipient }}</span>
          </div>
        </template>

        <template #cell-message="{ item }">
          <p class="text-xs text-muted-foreground max-w-xs line-clamp-2 break-words" :title="item.message">{{ item.message }}</p>
        </template>

        <template #cell-status="{ item }">
          <div class="flex flex-col items-start gap-1 max-w-[14rem]">
            <span :class="cn('inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider', smsStatusClass(item.status))">
              {{ item.status_label }}
            </span>
            <span v-if="describeSendAnswer(item)" class="text-[10px] font-mono text-muted-foreground break-all">
              Gateway: {{ describeSendAnswer(item) }}
            </span>
            <span v-if="item.status === 4 && item.error_message" class="text-[10px] text-destructive break-words">
              {{ item.error_message }}
            </span>
          </div>
        </template>

        <template #cell-delivery_report="{ item }">
          <div v-if="describeGatewayAnswer(item.delivery_report)" class="flex flex-col">
            <span class="text-xs font-mono text-foreground break-all">{{ describeGatewayAnswer(item.delivery_report) }}</span>
            <span class="text-[10px] text-muted-foreground">checked {{ formatDateTime(item.delivery_checked_at) }}</span>
          </div>
          <span v-else class="text-xs text-muted-foreground">—</span>
        </template>

        <template #cell-created_by_name="{ item }">
          <span class="text-xs text-muted-foreground">{{ item.created_by_name || 'System' }}</span>
        </template>

        <template #cell-actions="{ item }">
          <button
            v-if="canCheckDelivery(item)"
            type="button"
            class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-primary hover:bg-primary/10 transition-colors disabled:opacity-60"
            :disabled="checkingId !== null"
            :aria-label="`Check delivery of SMS #${item.id}`"
            @click="checkDelivery(item)"
          >
            <Loader2 v-if="checkingId === item.id" class="w-3.5 h-3.5 animate-spin" />
            <PackageCheck v-else class="w-3.5 h-3.5" />
            <span>Check delivery</span>
          </button>
        </template>

        <template #empty>
          <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
            <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
              <Search class="w-7 h-7 text-muted-foreground" />
            </div>
            <div>
              <p class="font-display font-medium text-lg text-foreground">No SMS Found</p>
              <p class="text-xs max-w-sm mx-auto mt-1">No SMS matches these filters yet.</p>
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
