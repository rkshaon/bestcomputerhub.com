<!-- File: /pages/admin/competitors/index.vue -->
<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import { Pencil, Plus, Trash2, Loader2, Tag } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import { usePriceWatchService } from '@/composables/usePriceWatchService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { toastSuccess, handleApiError } from '@/composables/useToast';
import { cn } from '@/utils';
import type { Competitor, PaginatedResponse } from '@/types';
import CompetitorFormModal from '@/features/admin/price-watch/components/CompetitorFormModal.vue';
import PriceWatchDeleteModal from '@/features/admin/price-watch/components/PriceWatchDeleteModal.vue';

definePageMeta({
  layout: 'admin'
});

// Competitor records are data (issue #542): the shops the client wants
// to watch are entered here, never hardcoded in the application.

const priceWatchService = usePriceWatchService();
const { hasPermission, canViewModule, canEditInModule } = useAdminPermissions();

const canView = computed(() =>
  hasPermission('price_watch_api.view_competitor')
  || canViewModule('/admin/competitors')
);
const canManage = computed(() =>
  hasPermission('price_watch_api.add_competitor')
  || hasPermission('price_watch_api.change_competitor')
  || hasPermission('price_watch_api.delete_competitor')
  || canEditInModule('/admin/competitors')
);

const competitors = ref<Competitor[]>([]);
const isLoading = ref(false);

const loadCompetitors = async () => {
  isLoading.value = true;
  try {
    const response: PaginatedResponse<Competitor> =
      await priceWatchService.getCompetitors({ page_size: 200 });
    competitors.value = response.results ?? [];
  } catch (err: unknown) {
    handleApiError(err, 'Failed to load competitors.');
  } finally {
    isLoading.value = false;
  }
};

onMounted(loadCompetitors);

const modalState = useAdminModalState<Competitor>({
  getItems: async (id) =>
    (await priceWatchService.getCompetitors({ page_size: 200 })).results
      .find((item) => String(item.id) === String(id)) ?? null,
  onResolveError: (id) => {
    handleApiError(
      new Error(`Competitor #${id} could not be resolved.`),
      'Competitor could not be resolved.'
    );
    modalState.closeModal({ replace: true });
  }
});

const isFormOpen = computed(() =>
  modalState.activeMode.value === 'create'
  || modalState.activeMode.value === 'edit'
);
const formMode = computed(() =>
  modalState.activeMode.value === 'edit' ? 'edit' : 'create'
);
const isDeleteOpen = computed(() => modalState.activeMode.value === 'delete');
const isDeleting = ref(false);

const confirmDelete = async () => {
  const competitor = modalState.activeEntity.value;
  if (!competitor || isDeleting.value) return;
  isDeleting.value = true;
  try {
    await priceWatchService.deleteCompetitor(competitor.id);
    toastSuccess('Competitor removed.');
    modalState.closeModal({ replace: true });
    await loadCompetitors();
  } catch (err: unknown) {
    handleApiError(err, 'Failed to remove the competitor.');
  } finally {
    isDeleting.value = false;
  }
};

const tableColumns: UiTableColumn<Competitor>[] = [
  { key: 'name', label: 'Competitor', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'website', label: 'Website', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'fetcher', label: 'Fetcher', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'status', label: 'Status', headerClass: 'px-4', cellClass: 'px-4 py-4' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-4 text-right', cellClass: 'px-4 py-4 text-right' }
];
</script>

<template>
  <div class="space-y-8 animate-in fade-in duration-700">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <h1 class="text-[26px] font-display font-extrabold tracking-tight">Competitors</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">
          The shops whose prices are watched. Competitors are data — add yours here.
        </p>
      </div>
      <UiButton
        v-if="canManage"
        class="rounded-xl h-10 px-4 text-xs font-bold gap-2"
        @click="modalState.openCreate()"
      >
        <Plus class="w-4 h-4" />
        Add competitor
      </UiButton>
    </div>

    <p v-if="!canView" class="text-sm text-muted-foreground">
      You do not have permission to view competitors.
    </p>

    <p v-else-if="isLoading" class="text-sm text-muted-foreground flex items-center gap-2">
      <Loader2 class="w-4 h-4 animate-spin" />
      Loading competitors…
    </p>

    <UiTable
      v-else
      :columns="tableColumns"
      :data="competitors"
      key-field="id"
      empty-text="No competitors yet"
      empty-description="Add the shops you want to watch."
    >
      <template #cell-name="{ item: competitor }">
        <div class="flex items-center gap-2">
          <span class="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Tag class="w-4 h-4" />
          </span>
          <span class="font-bold text-sm">{{ competitor.name }}</span>
        </div>
      </template>

      <template #cell-website="{ item: competitor }">
        <a
          :href="competitor.website"
          target="_blank"
          rel="noopener noreferrer"
          class="text-xs text-primary hover:underline"
        >
          {{ competitor.website }}
        </a>
      </template>

      <template #cell-fetcher="{ item: competitor }">
        <span class="text-xs text-muted-foreground">
          {{ competitor.fetcher_type === 'BROWSER' ? 'Browser (coming later)' : 'Direct HTTP' }}
        </span>
      </template>

      <template #cell-status="{ item: competitor }">
        <span
          :class="cn(
            'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border inline-block',
            competitor.is_active
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
              : 'bg-muted text-muted-foreground border-border'
          )"
        >
          {{ competitor.is_active ? 'Active' : 'Inactive' }}
        </span>
      </template>

      <template #cell-actions="{ item: competitor }">
        <div class="flex items-center justify-end gap-1">
          <button
            v-if="canManage"
            type="button"
            class="p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors"
            title="Edit competitor"
            aria-label="Edit competitor"
            @click="modalState.openEdit(competitor.id)"
          >
            <Pencil class="w-4 h-4" />
          </button>
          <button
            v-if="canManage"
            type="button"
            class="p-2 text-muted-foreground hover:text-destructive hover:bg-muted rounded-lg transition-colors"
            title="Remove competitor"
            aria-label="Remove competitor"
            @click="modalState.openDelete(competitor.id)"
          >
            <Trash2 class="w-4 h-4" />
          </button>
        </div>
      </template>
    </UiTable>

    <CompetitorFormModal
      :is-open="isFormOpen"
      :mode="formMode"
      :competitor="modalState.activeEntity.value"
      @close="modalState.closeModal({ replace: true })"
      @saved="loadCompetitors"
    />
    <PriceWatchDeleteModal
      :is-open="isDeleteOpen"
      heading="Remove competitor"
      :label="modalState.activeEntity.value?.name ?? ''"
      :is-deleting="isDeleting"
      @close="modalState.closeModal({ replace: true })"
      @confirm="confirmDelete"
    />
  </div>
</template>
