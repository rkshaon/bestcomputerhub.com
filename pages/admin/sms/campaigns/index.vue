<!-- File: /pages/admin/sms/campaigns/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { AlertCircle, AlertTriangle, Plus, Megaphone } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useSmsService } from '@/composables/useSmsService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { CAMPAIGN_STATUS_LABELS, SENDER_TYPE_LABELS, DEFAULT_SUMMARY_PERIOD, audienceLabel, campaignStatusVariant, formatCampaignTime, formatOverdue, parseSummaryPeriod } from '@/utils/smsCampaign';
import type { SmsCampaign, SmsCampaignStatus, SmsCampaignSummary, SmsSummaryPeriod } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';
import AdminSmsTabs from '@/components/admin/sms/AdminSmsTabs.vue';
import AdminSmsCampaignForm from '@/components/admin/sms/AdminSmsCampaignForm.vue';
import AdminSmsCampaignSummaryCards from '@/components/admin/sms/AdminSmsCampaignSummaryCards.vue';
import AdminSmsPeriodToggle from '@/components/admin/sms/AdminSmsPeriodToggle.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({ layout: false });
useSeoMeta({ title: 'SMS Campaigns', robots: 'noindex, nofollow' });

const PERM_VIEW = 'sms_api.view_smscampaign';
const PERM_ADD = 'sms_api.add_smscampaign';

const smsService = useSmsService();
const { extractErrorMessage } = useToast();
const { hasPermission } = useAdminPermissions();
const router = useRouter();
const route = useRoute();

const canCreate = computed(() => hasPermission(PERM_ADD));
const canViewSummary = computed(() => hasPermission(PERM_VIEW));

const campaigns = ref<SmsCampaign[]>([]);
const totalCount = ref(0);
const isLoading = ref(true);
const errorMsg = ref<string | null>(null);

const searchQuery = ref('');
const debouncedSearch = refDebounced(searchQuery, 300);
const statusFilter = ref<SmsCampaignStatus | 'all'>('all');
const currentPage = ref(1);
const itemsPerPage = 10;
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / itemsPerPage)));

const fetchCampaigns = async () => {
  if (!hasPermission(PERM_VIEW)) {
    errorMsg.value = `Access denied. The ${PERM_VIEW} permission is required.`;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const res = await smsService.getSmsCampaigns({
      page: currentPage.value,
      page_size: itemsPerPage,
      search: debouncedSearch.value,
      status: statusFilter.value === 'all' ? undefined : statusFilter.value
    });
    campaigns.value = res.results ?? [];
    totalCount.value = res.count ?? 0;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to load the SMS campaigns.');
  } finally {
    isLoading.value = false;
  }
};

// Summary cards: campaigns by status, the next send and the messages sent in the period.
const summaryPeriod = ref<SmsSummaryPeriod>(parseSummaryPeriod(route.query.period));
const summary = ref<SmsCampaignSummary | null>(null);
const isLoadingSummary = ref(false);
const summaryError = ref<string | null>(null);
const fetchSummary = async () => {
  if (!hasPermission(PERM_VIEW)) return;
  isLoadingSummary.value = true;
  summaryError.value = null;
  try {
    summary.value = await smsService.getSmsCampaignsSummary(summaryPeriod.value);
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
const selectSummaryCard = (status: SmsCampaignStatus | 'all') => {
  statusFilter.value = status;
};
watch(summaryPeriod, () => {
  fetchSummary();
  router.replace({ query: { ...route.query, period: summaryPeriod.value !== DEFAULT_SUMMARY_PERIOD ? summaryPeriod.value : undefined } });
});

watch([debouncedSearch, statusFilter], () => {
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchCampaigns();
});
watch(currentPage, fetchCampaigns);
onMounted(() => {
  fetchCampaigns();
  fetchSummary();
});

const columns: UiTableColumn<SmsCampaign>[] = [
  { key: 'name', label: 'Campaign' },
  { key: 'status', label: 'Status' },
  { key: 'audience_type', label: 'Audience' },
  { key: 'sender_type', label: 'Sender' },
  { key: 'progress', label: 'Progress' },
  { key: 'when', label: 'When' }
];

const isFormOpen = ref(false);
const onSaved = (campaign: SmsCampaign) => {
  isFormOpen.value = false;
  router.push(`/admin/sms/campaigns/${campaign.id}/`);
};

const doneCount = (c: SmsCampaign): number => c.progress.sent + c.progress.failed + c.progress.in_progress;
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
        <AdminHeaderButton v-if="canCreate" variant="primary" :icon="Plus" @click="isFormOpen = true">New campaign</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <AdminSmsTabs active="campaigns" />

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
            A sending campaign has not sent its next batch, or a scheduled one has not started. The sender (Celery Beat or the worker) may not be running: ask whoever runs the server to check it. Nothing is lost; sending continues where it stopped and no number is sent twice.
          </span>
        </p>
        <AdminSmsCampaignSummaryCards
          :summary="summary"
          :is-loading="isLoadingSummary"
          :error="summaryError"
          :selected="statusFilter"
          @select="selectSummaryCard"
          @retry="fetchSummary"
        />
      </div>

      <p class="text-xs text-muted-foreground leading-relaxed">
        A campaign sends one promotional message to many customers, batch by batch, now or at a time you choose.
        Customers who opted out of promotional SMS never receive it.
      </p>

      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
        <UiSearchInput v-model="searchQuery" placeholder="Search campaigns..." class="w-full sm:w-80" />
        <div class="flex items-center gap-2 self-end sm:self-center">
          <label for="camp-status" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Status:</label>
          <select
            id="camp-status"
            v-model="statusFilter"
            class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground"
          >
            <option value="all">All</option>
            <option v-for="(label, value) in CAMPAIGN_STATUS_LABELS" :key="value" :value="value">{{ label }}</option>
          </select>
        </div>
      </div>

      <div v-if="errorMsg" class="h-48 flex flex-col items-center justify-center gap-3 p-6 text-center bg-card border border-border rounded-2xl">
        <AlertCircle class="w-8 h-8 text-destructive" />
        <p class="text-sm text-muted-foreground max-w-md">{{ errorMsg }}</p>
        <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchCampaigns">Try Again</UiButton>
      </div>

      <UiTable v-else :columns="columns" :data="campaigns" :loading="isLoading" key-field="id" @row-click="(item: SmsCampaign) => router.push(`/admin/sms/campaigns/${item.id}/`)">
        <template #cell-name="{ item }">
          <div class="flex flex-col">
            <NuxtLink :to="`/admin/sms/campaigns/${item.id}/`" class="text-sm font-bold text-foreground hover:text-primary" @click.stop>{{ item.name }}</NuxtLink>
            <span class="text-xs text-muted-foreground line-clamp-1 max-w-xs">{{ item.message }}</span>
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
        <template #cell-sender_type="{ item }">
          <UiBadge :variant="item.sender_type === 'NON_MASKED' ? 'warning' : 'secondary'">{{ SENDER_TYPE_LABELS[item.sender_type] }}</UiBadge>
        </template>
        <template #cell-progress="{ item }">
          <span v-if="item.total_recipients" class="text-xs tabular-nums text-foreground">
            {{ doneCount(item) }} / {{ item.total_recipients }}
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

    <AdminSmsCampaignForm :is-open="isFormOpen" @close="isFormOpen = false" @saved="onSaved" />
  </NuxtLayout>
</template>
