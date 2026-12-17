<!-- File: /pages/admin/email/campaigns/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { AlertCircle, AlertTriangle, Plus, Megaphone } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useEmailService } from '@/composables/useEmailService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import { CAMPAIGN_STATUS_LABELS, DEFAULT_SUMMARY_PERIOD, audienceLabel, campaignDoneCount, campaignStatusVariant, formatCampaignTime, formatOverdue, parseSummaryPeriod } from '@/utils/smsCampaign';
import type { EmailCampaign, EmailCampaignStatus, EmailCampaignSummary, EmailSummaryPeriod } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';
import AdminEmailTabs from '@/components/admin/email/AdminEmailTabs.vue';
import AdminEmailCampaignForm from '@/components/admin/email/AdminEmailCampaignForm.vue';
import AdminEmailCampaignSummaryCards from '@/components/admin/email/AdminEmailCampaignSummaryCards.vue';
import AdminSmsPeriodToggle from '@/components/admin/sms/AdminSmsPeriodToggle.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({ layout: false });
useSeoMeta({ title: 'Email Campaigns', robots: 'noindex, nofollow' });

const PERM_VIEW = 'email_api.view_emailcampaign';
const PERM_ADD = 'email_api.add_emailcampaign';

const ALLOWED_STATUSES: Array<EmailCampaignStatus | 'all'> = ['all', 'DRAFT', 'SCHEDULED', 'SENDING', 'COMPLETED', 'CANCELLED'];
const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

const emailService = useEmailService();
const { extractErrorMessage } = useToast();
const { hasPermission } = useAdminPermissions();
const router = useRouter();
const route = useRoute();

const canCreate = computed(() => hasPermission(PERM_ADD));
const canViewSummary = computed(() => hasPermission(PERM_VIEW));

const campaigns = ref<EmailCampaign[]>([]);
const totalCount = ref(0);
const isLoading = ref(true);
const errorMsg = ref<string | null>(null);

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};
const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};
const parseStatus = (value: unknown): EmailCampaignStatus | 'all' => {
  const raw = Array.isArray(value) ? value[0] : value;
  return (ALLOWED_STATUSES as string[]).includes(String(raw)) ? (raw as EmailCampaignStatus | 'all') : 'all';
};

const searchQuery = ref(typeof route.query.search === 'string' ? route.query.search : '');
const debouncedSearch = refDebounced(searchQuery, 300);
const statusFilter = ref<EmailCampaignStatus | 'all'>(parseStatus(route.query.status));
const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / itemsPerPage.value)));

const fetchCampaigns = async () => {
  if (!hasPermission(PERM_VIEW)) {
    errorMsg.value = `Access denied. The ${PERM_VIEW} permission is required.`;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const res = await emailService.getEmailCampaigns({
      page: currentPage.value,
      page_size: itemsPerPage.value,
      search: debouncedSearch.value,
      status: statusFilter.value === 'all' ? undefined : statusFilter.value
    });
    campaigns.value = res.results ?? [];
    totalCount.value = res.count ?? 0;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to load the email campaigns.');
  } finally {
    isLoading.value = false;
  }
};

const updateRouteQuery = () => {
  const query: Record<string, string | undefined> = {
    ...route.query as Record<string, string>,
    page: currentPage.value > 1 ? String(currentPage.value) : undefined,
    pageSize: itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined,
    search: searchQuery.value.trim() || undefined,
    status: statusFilter.value !== 'all' ? statusFilter.value : undefined
  };
  Object.keys(query).forEach((key) => { if (query[key] === undefined) delete query[key]; });
  router.push({ query });
};

// Summary cards: campaigns by status, the next send and the messages sent in the period.
const summaryPeriod = ref<EmailSummaryPeriod>(parseSummaryPeriod(route.query.period));
const summary = ref<EmailCampaignSummary | null>(null);
const isLoadingSummary = ref(false);
const summaryError = ref<string | null>(null);
const fetchSummary = async () => {
  if (!hasPermission(PERM_VIEW)) return;
  isLoadingSummary.value = true;
  summaryError.value = null;
  try {
    summary.value = await emailService.getEmailCampaignsSummary(summaryPeriod.value);
  } catch (err: unknown) {
    summaryError.value = extractErrorMessage(err, 'The campaign summary could not be loaded.');
  } finally {
    isLoadingSummary.value = false;
  }
};
const refreshAll = () => {
  fetchCampaigns();
  fetchSummary();
};
const selectSummaryCard = (status: EmailCampaignStatus | 'all') => {
  statusFilter.value = status;
};
watch(summaryPeriod, () => {
  fetchSummary();
  router.replace({ query: { ...route.query, period: summaryPeriod.value !== DEFAULT_SUMMARY_PERIOD ? summaryPeriod.value : undefined } });
});

watch(debouncedSearch, () => { currentPage.value = 1; updateRouteQuery(); fetchCampaigns(); });
watch(statusFilter, () => { currentPage.value = 1; updateRouteQuery(); fetchCampaigns(); });
watch(itemsPerPage, () => { currentPage.value = 1; updateRouteQuery(); fetchCampaigns(); });
watch(currentPage, () => { updateRouteQuery(); fetchCampaigns(); });

// Restores page/pageSize/search/status on browser Back/Forward (mirrors pages/admin/attributes/index.vue).
watch(
  () => route.query,
  (q) => {
    const nextPage = parsePositiveInt(q.page, 1);
    if (currentPage.value !== nextPage) currentPage.value = nextPage;
    const nextSize = parsePageSize(q.pageSize);
    if (itemsPerPage.value !== nextSize) itemsPerPage.value = nextSize;
    const nextSearch = typeof q.search === 'string' ? q.search : '';
    if (searchQuery.value !== nextSearch) searchQuery.value = nextSearch;
    const nextStatus = parseStatus(q.status);
    if (statusFilter.value !== nextStatus) statusFilter.value = nextStatus;
  }
);

onMounted(refreshAll);

const columns: UiTableColumn<EmailCampaign>[] = [
  { key: 'name', label: 'Campaign' },
  { key: 'status', label: 'Status' },
  { key: 'audience_type', label: 'Audience' },
  { key: 'progress', label: 'Progress' },
  { key: 'when', label: 'When' }
];

// Create is URL-driven (`?modal=create`); editing an existing campaign happens on its own detail
// page, not from this list, so there is no edit/view/delete mode here.
const modalState = useAdminModalState({});
const isFormOpen = computed(() => modalState.isCreate.value && canCreate.value);
const onSaved = async (campaign: EmailCampaign) => {
  await modalState.closeModal();
  router.push(`/admin/email/campaigns/${campaign.id}/`);
};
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
        <AdminHeaderButton v-if="canCreate" variant="primary" :icon="Plus" @click="modalState.openCreate()">New campaign</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <AdminEmailTabs active="campaigns" />

      <!-- Summary: campaigns by status and the messages they sent in the period -->
      <div v-if="canViewSummary" class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Summary</p>
          <AdminSmsPeriodToggle v-model="summaryPeriod" />
        </div>
        <p
          v-if="summary?.stalled"
          class="flex items-start gap-2 bg-destructive/10 border border-destructive/40 rounded-xl px-3.5 py-3 text-xs text-foreground"
          role="alert"
        >
          <AlertTriangle class="w-4 h-4 shrink-0 text-destructive" aria-hidden="true" />
          <span>
            <strong class="text-destructive">{{ summary.stalled === 1 ? '1 campaign is stalled' : `${summary.stalled} campaigns are stalled` }}.</strong>
            A sending campaign has not sent its next batch, or a scheduled one has not started. The sender (Celery Beat or the worker) may not be running: ask whoever runs the server to check it. Nothing is lost; sending continues where it stopped and no address is sent twice.
          </span>
        </p>
        <AdminEmailCampaignSummaryCards
          :summary="summary"
          :is-loading="isLoadingSummary"
          :error="summaryError"
          :selected="statusFilter"
          @select="selectSummaryCard"
          @retry="fetchSummary"
        />
      </div>

      <p class="text-xs text-muted-foreground leading-relaxed">
        A campaign sends one promotional email to many customers, batch by batch, now or at a time you choose.
        Customers who opted out of promotional email never receive it.
      </p>

      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
        <UiSearchInput v-model="searchQuery" placeholder="Search campaigns..." class="w-full sm:w-80" />
        <div class="flex items-center gap-2 self-end sm:self-center">
          <label for="ecamp-status" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Status:</label>
          <select
            id="ecamp-status"
            v-model="statusFilter"
            class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground"
          >
            <option value="all">All</option>
            <option v-for="(label, value) in CAMPAIGN_STATUS_LABELS" :key="value" :value="value">{{ label }}</option>
          </select>
          <label for="ecamp-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</label>
          <select
            id="ecamp-page-size"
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

      <div v-if="errorMsg" class="h-48 flex flex-col items-center justify-center gap-3 p-6 text-center bg-card border border-border rounded-2xl">
        <AlertCircle class="w-8 h-8 text-destructive" />
        <p class="text-sm text-muted-foreground max-w-md">{{ errorMsg }}</p>
        <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchCampaigns">Try Again</UiButton>
      </div>

      <UiTable v-else :columns="columns" :data="campaigns" :loading="isLoading" key-field="id" @row-click="(item: EmailCampaign) => router.push(`/admin/email/campaigns/${item.id}/`)">
        <template #cell-name="{ item }">
          <div class="flex flex-col">
            <NuxtLink :to="`/admin/email/campaigns/${item.id}/`" class="text-sm font-bold text-foreground hover:text-primary" @click.stop>{{ item.name }}</NuxtLink>
            <span class="text-xs text-muted-foreground line-clamp-1 max-w-xs">{{ item.subject }}</span>
          </div>
        </template>
        <template #cell-status="{ item }">
          <div class="flex flex-col items-start gap-1">
            <UiBadge :variant="campaignStatusVariant(item.status)">{{ CAMPAIGN_STATUS_LABELS[item.status] }}</UiBadge>
            <UiBadge
              v-if="item.stalled"
              variant="error"
              :title="`The sender looks stopped: ${item.status === 'SCHEDULED' ? 'it should have started' : 'the next batch was due'} ${formatOverdue(item.overdue_seconds)} ago`"
            >Stalled · {{ formatOverdue(item.overdue_seconds) }}</UiBadge>
          </div>
        </template>
        <template #cell-audience_type="{ item }">
          <span class="text-xs text-muted-foreground">
            {{ audienceLabel(item) }}
          </span>
        </template>
        <template #cell-progress="{ item }">
          <span v-if="item.total_recipients" class="text-xs tabular-nums text-foreground">
            {{ campaignDoneCount(item) }} / {{ item.total_recipients }}
            <span v-if="item.progress.failed" class="text-destructive"> · {{ item.progress.failed }} failed</span>
          </span>
          <span v-else class="text-xs text-muted-foreground">—</span>
        </template>
        <template #cell-when="{ item }">
          <span class="text-xs text-muted-foreground">
            {{ item.status === 'SCHEDULED' ? formatCampaignTime(item.scheduled_at) : formatCampaignTime(item.started_at || item.created_at) }}
          </span>
        </template>
        <template #empty>
          <div class="flex flex-col items-center justify-center gap-3 text-muted-foreground py-12">
            <Megaphone class="w-7 h-7" />
            <p class="font-display font-medium text-lg text-foreground">No campaigns yet</p>
          </div>
        </template>
        <template #footer>
          <UiPagination
            v-model:current-page="currentPage"
            :total-pages="totalPages"
            :total-count="totalCount"
            :items-per-page="itemsPerPage"
            item-label="campaigns"
            prefix-label="Showing"
            variant="footer"
          />
        </template>
      </UiTable>
    </div>

    <AdminEmailCampaignForm :is-open="isFormOpen" @close="modalState.closeModal()" @saved="onSaved" />
  </NuxtLayout>
</template>
