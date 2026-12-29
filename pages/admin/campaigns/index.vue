<!-- File: /pages/admin/campaigns/index.vue -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { refDebounced } from '@vueuse/core';
import { Copy, Loader2, Pencil, Plus, RefreshCw, Rocket, Trash2, XCircle } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import AdminFilterSelect from '@/components/admin/ui/AdminFilterSelect.vue';
import CampaignWorkflowModals from '@/features/admin/campaigns/components/CampaignWorkflowModals.vue';
import { useCampaignWorkflows } from '@/features/admin/campaigns/composables/useCampaignWorkflows';
import { useCampaignService } from '@/composables/useCampaignService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { handleApiError } from '@/composables/useToast';
import {
  CAMPAIGN_PERMISSIONS,
  CAMPAIGN_PHASE_OPTIONS,
  campaignPhaseBadgeClass,
  campaignPhaseLabel,
  campaignRuleLabel,
  getCampaignActions
} from '@/utils/campaign';
import { cn } from '@/utils';
import type { CampaignListItem, CampaignPhase } from '@/types';

definePageMeta({ layout: 'admin' });

const campaignService = useCampaignService();
const { hasPermission, canViewModule } = useAdminPermissions();

const can = computed(() => ({
  view: hasPermission(CAMPAIGN_PERMISSIONS.view) || canViewModule('/admin/campaigns'),
  add: hasPermission(CAMPAIGN_PERMISSIONS.add),
  change: hasPermission(CAMPAIGN_PERMISSIONS.change),
  delete: hasPermission(CAMPAIGN_PERMISSIONS.delete),
  publish: hasPermission(CAMPAIGN_PERMISSIONS.publish),
  cancel: hasPermission(CAMPAIGN_PERMISSIONS.cancel)
}));

const campaigns = ref<CampaignListItem[]>([]);
const isLoading = ref(false);
const search = ref('');
const debouncedSearch = refDebounced(search, 300);
const phase = ref<CampaignPhase | ''>('');
const currentPage = ref(1);
const itemsPerPage = 20;
const totalCount = ref(0);
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / itemsPerPage)));

const load = async () => {
  if (!can.value.view) return;
  isLoading.value = true;
  try {
    const response = await campaignService.getCampaigns({
      page: currentPage.value,
      page_size: itemsPerPage,
      phase: phase.value || undefined,
      search: debouncedSearch.value.trim() || undefined
    });
    campaigns.value = response.results ?? [];
    totalCount.value = response.count ?? campaigns.value.length;
  } catch (err: unknown) {
    handleApiError(err, 'Failed to load campaigns.');
  } finally {
    isLoading.value = false;
  }
};

watch([debouncedSearch, phase], () => {
  currentPage.value = 1;
  void load();
});
watch(currentPage, () => void load());
onMounted(load);

const workflows = useCampaignWorkflows(load);

const actionsFor = (campaign: CampaignListItem) => getCampaignActions(campaign.phase, can.value);

const formatWhen = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : '—';

const columns: UiTableColumn<CampaignListItem>[] = [
  { key: 'name', label: 'Campaign', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'phase', label: 'Status', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'schedule', label: 'Schedule', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'rule', label: 'Rule', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'products', label: 'Products', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-4 text-right', cellClass: 'px-4 py-4 text-right' }
];

const iconButton = 'h-8 w-8 inline-flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors';
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-700">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight">Campaigns</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">
          Run a discount on many products for a set time. A product can be in one campaign at a time.
        </p>
      </div>
      <NuxtLink v-if="can.add" to="/admin/campaigns/new">
        <UiButton class="rounded-xl h-10 px-4 text-xs font-bold gap-2">
          <Plus class="w-4 h-4" />
          New campaign
        </UiButton>
      </NuxtLink>
    </div>

    <p v-if="!can.view" class="text-sm text-muted-foreground">You do not have permission to view campaigns.</p>

    <template v-else>
      <div class="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div class="sm:w-72">
          <UiSearchInput v-model="search" placeholder="Search campaigns…" />
        </div>
        <AdminFilterSelect v-model="phase" aria-label="Filter by status">
          <option value="">All statuses</option>
          <option v-for="option in CAMPAIGN_PHASE_OPTIONS" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </AdminFilterSelect>
      </div>

      <p v-if="isLoading && campaigns.length === 0" class="text-sm text-muted-foreground flex items-center gap-2">
        <Loader2 class="w-4 h-4 animate-spin" /> Loading campaigns…
      </p>

      <UiTable
        v-else
        :columns="columns"
        :data="campaigns"
        key-field="id"
        empty-text="No campaigns yet"
        empty-description="Create a campaign to discount many products for a set time."
      >
        <template #cell-name="{ item }">
          <NuxtLink :to="`/admin/campaigns/${item.id}`" class="font-bold text-foreground hover:text-primary">
            {{ item.name }}
          </NuxtLink>
          <p class="text-[11px] text-muted-foreground">/campaign/{{ item.slug }}</p>
        </template>
        <template #cell-phase="{ item }">
          <span :class="cn('inline-flex px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider', campaignPhaseBadgeClass(item.phase))">
            {{ campaignPhaseLabel(item.phase) }}
          </span>
        </template>
        <template #cell-schedule="{ item }">
          <p class="text-xs text-foreground">{{ formatWhen(item.start_at) }}</p>
          <p class="text-[11px] text-muted-foreground">to {{ formatWhen(item.end_at) }}</p>
        </template>
        <template #cell-rule="{ item }">
          <span class="text-xs font-semibold">{{ campaignRuleLabel(item.discount_type, item.discount_value) }}</span>
        </template>
        <template #cell-products="{ item }">
          <span class="text-xs font-semibold" data-testid="campaign-discounted-count">{{ item.discounted_count }}</span>
          <span v-if="item.discounted_count !== item.product_count" class="block text-[11px] text-muted-foreground">of {{ item.product_count }} matched</span>
        </template>
        <template #cell-actions="{ item }">
          <div class="flex justify-end gap-1.5">
            <NuxtLink v-if="actionsFor(item).edit" :to="`/admin/campaigns/${item.id}`" :class="iconButton" aria-label="Edit campaign" title="Edit">
              <Pencil class="w-3.5 h-3.5" />
            </NuxtLink>
            <button v-if="actionsFor(item).publish" type="button" :class="iconButton" aria-label="Publish campaign" title="Publish" @click="workflows.openPublish(item)">
              <Rocket class="w-3.5 h-3.5" />
            </button>
            <button v-if="actionsFor(item).refresh" type="button" :class="iconButton" aria-label="Refresh products" title="Refresh products" @click="workflows.openConfirm('refresh', item)">
              <RefreshCw class="w-3.5 h-3.5" />
            </button>
            <button v-if="actionsFor(item).cancel" type="button" :class="iconButton" aria-label="Cancel campaign" title="Cancel (end now)" @click="workflows.openConfirm('cancel', item)">
              <XCircle class="w-3.5 h-3.5" />
            </button>
            <button v-if="actionsFor(item).clone" type="button" :class="iconButton" aria-label="Clone campaign" title="Clone" @click="workflows.openConfirm('clone', item)">
              <Copy class="w-3.5 h-3.5" />
            </button>
            <button v-if="actionsFor(item).delete" type="button" :class="cn(iconButton, 'hover:text-destructive')" aria-label="Delete draft" title="Delete draft" @click="workflows.openConfirm('delete', item)">
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </template>
      </UiTable>

      <UiPagination
        v-if="totalCount > itemsPerPage"
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="campaigns"
      />
    </template>

    <CampaignWorkflowModals :workflows="workflows" />
  </div>
</template>
