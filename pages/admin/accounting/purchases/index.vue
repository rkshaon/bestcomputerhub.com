<!-- File: /pages/admin/accounting/purchases/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { refDebounced } from '@vueuse/core';
import { Plus, AlertCircle, ShieldAlert } from 'lucide-vue-next';
import { usePurchaseService } from '@/composables/usePurchaseService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import type { Purchase, PurchaseListItem, PurchaseStatus, PurchaseQueryParams } from '@/types/purchase';
import UiButton from '@/components/ui/Button.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';
import PurchaseFilterBar from '@/features/admin/purchases/components/PurchaseFilterBar.vue';
import PurchaseTable from '@/features/admin/purchases/components/PurchaseTable.vue';
import PurchaseFormModal from '@/features/admin/purchases/components/PurchaseFormModal.vue';
import PurchaseViewModal from '@/features/admin/purchases/components/PurchaseViewModal.vue';
import PurchaseDeleteModal from '@/features/admin/purchases/components/PurchaseDeleteModal.vue';

definePageMeta({
  layout: false
});

useSeoMeta({
  title: 'Purchases',
  robots: 'noindex, nofollow'
});

const PERM_VIEW = ['purchase_api.view_purchase', 'view_purchase'];
const PERM_ADD = ['purchase_api.add_purchase', 'add_purchase'];
const PERM_CHANGE = ['purchase_api.change_purchase', 'change_purchase'];
const PERM_DELETE = ['purchase_api.delete_purchase', 'delete_purchase'];

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

type StatusFilter = PurchaseStatus | 'all';

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};

const parseStatusFilter = (value: unknown): StatusFilter =>
  value === 'DRAFT' || value === 'CONFIRMED' || value === 'CANCELLED' ? value : 'all';

const purchaseService = usePurchaseService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const route = useRoute();
const router = useRouter();

const canView = computed(() => hasPermission(PERM_VIEW));
const canCreate = computed(() => hasPermission(PERM_ADD));
const canEdit = computed(() => hasPermission(PERM_CHANGE));
const canDelete = computed(() => hasPermission(PERM_DELETE));

const purchases = ref<PurchaseListItem[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);

const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));
const statusFilter = ref<StatusFilter>(parseStatusFilter(route.query.status));
const searchQuery = ref(typeof route.query.search === 'string' ? route.query.search : '');
const debouncedSearch = refDebounced(searchQuery, 300);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const modalState = useAdminModalState<Purchase>({
  getItems: async (identifier) => {
    const id = Number(identifier);
    if (!Number.isFinite(id) || id <= 0) return null;
    const rawMode = route.query.modal ?? route.query.action;
    const mode = typeof rawMode === 'string' ? rawMode.trim() : '';
    if (mode === 'view' && !canView.value) return null;
    if (mode === 'edit' && !canEdit.value) return null;
    if (mode === 'delete' && !canDelete.value) return null;
    return await purchaseService.getPurchase(id);
  },
  onResolveError: (_identifier, err) => {
    if (err) handleApiError(err, 'Failed to load purchase details.');
    modalState.closeModal({ replace: true });
  }
});

const deleteError = ref<string | null>(null);
const isDeleting = ref(false);

const isFormOpen = computed(() => {
  if (modalState.isCreate.value && canCreate.value) return true;
  return modalState.isEdit.value && canEdit.value && (!!modalState.activeEntity.value || modalState.isResolving.value);
});
const isViewOpen = computed(
  () => modalState.isView.value && canView.value && (!!modalState.activeEntity.value || modalState.isResolving.value)
);
const isDeleteOpen = computed(
  () => modalState.isDelete.value && canDelete.value && (!!modalState.activeEntity.value || modalState.isResolving.value)
);

watch(
  () => modalState.isDelete.value,
  (isOpen) => {
    if (isOpen) deleteError.value = null;
  },
  { immediate: true }
);

const fetchPurchases = async () => {
  if (!canView.value) {
    purchases.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const params: PurchaseQueryParams = { page: currentPage.value, page_size: itemsPerPage.value };
    if (debouncedSearch.value.trim()) params.search = debouncedSearch.value.trim();
    if (statusFilter.value !== 'all') params.status = statusFilter.value;
    const res = await purchaseService.getPurchasesPage(params);
    purchases.value = res.results;
    totalCount.value = res.count;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to fetch purchases.');
    purchases.value = [];
    totalCount.value = 0;
  } finally {
    isLoading.value = false;
  }
};

const handleSaved = async () => {
  await modalState.closeModal();
  await fetchPurchases();
};

const handleChanged = async () => {
  await modalState.resolveEntity();
  await fetchPurchases();
};

const handleDelete = async () => {
  if (!hasPermission(PERM_DELETE)) {
    deleteError.value = 'Access denied. The delete purchase permission is required.';
    return;
  }
  const entity = modalState.activeEntity.value;
  if (!entity || isDeleting.value) return;
  isDeleting.value = true;
  deleteError.value = null;
  try {
    await purchaseService.deletePurchase(entity.id);
    toastSuccess('Purchase deleted.');
    await modalState.closeModal();
    if (purchases.value.length === 1 && currentPage.value > 1) currentPage.value -= 1;
    else await fetchPurchases();
  } catch (err: unknown) {
    deleteError.value = extractErrorMessage(err, 'Failed to delete purchase.');
    handleApiError(err, 'Failed to delete purchase.');
  } finally {
    isDeleting.value = false;
  }
};

// ── List state ↔ URL ────────────────────────────────────────────────────────
watch([itemsPerPage, statusFilter, debouncedSearch], () => {
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchPurchases();
});

watch(currentPage, () => fetchPurchases());

watch([currentPage, itemsPerPage, statusFilter, debouncedSearch], () => {
  const query: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') query[key] = value;
  }
  const next: Record<string, string | undefined> = {
    page: currentPage.value !== 1 ? String(currentPage.value) : undefined,
    pageSize: itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined,
    status: statusFilter.value !== 'all' ? statusFilter.value : undefined,
    search: debouncedSearch.value.trim() || undefined
  };
  if (Object.entries(next).every(([key, value]) => query[key] === value)) return;
  for (const [key, value] of Object.entries(next)) {
    if (value === undefined) delete query[key];
    else query[key] = value;
  }
  router.replace({ query });
});

watch(
  () => route.query,
  (q) => {
    const nextPage = parsePositiveInt(q.page, 1);
    if (currentPage.value !== nextPage) currentPage.value = nextPage;
    const nextSize = parsePageSize(q.pageSize);
    if (itemsPerPage.value !== nextSize) itemsPerPage.value = nextSize;
    const nextStatus = parseStatusFilter(q.status);
    if (statusFilter.value !== nextStatus) statusFilter.value = nextStatus;
  }
);

onMounted(() => {
  fetchPurchases();
});
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
          Purchases
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton v-if="canView" :loading="isLoading" @click="fetchPurchases" />
        <AdminHeaderButton v-if="canCreate" variant="primary" :icon="Plus" @click="modalState.openCreate()">New Purchase</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <div
        v-if="!canView"
        class="bg-card border border-border rounded-xl p-8 sm:p-10 text-center max-w-xl mx-auto my-8"
      >
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-4">
          <ShieldAlert class="w-6 h-6" />
        </div>
        <h2 class="text-[20px] font-display font-bold text-foreground">Access Restricted</h2>
        <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
          You do not have the permission required to view purchases.
        </p>
      </div>

      <template v-else>
        <PurchaseFilterBar
          v-model:search-query="searchQuery"
          v-model:status-filter="statusFilter"
          v-model:items-per-page="itemsPerPage"
          :total-count="totalCount"
          :page-sizes="ALLOWED_PAGE_SIZES"
        />

        <div
          v-if="errorMsg"
          role="alert"
          class="h-64 flex flex-col items-center justify-center gap-4 p-6 text-center bg-card border border-border rounded-xl"
        >
          <div class="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
            <AlertCircle class="w-6 h-6" />
          </div>
          <div>
            <p class="text-lg font-bold text-foreground">Failed to Load Purchases</p>
            <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
          </div>
          <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchPurchases">
            Try Again
          </UiButton>
        </div>

        <PurchaseTable
          v-else
          v-model:current-page="currentPage"
          :purchases="purchases"
          :is-loading="isLoading"
          :total-pages="totalPages"
          :total-count="totalCount"
          :items-per-page="itemsPerPage"
          :can-create="canCreate"
          :can-edit="canEdit"
          :can-delete="canDelete"
          @view="modalState.openView($event)"
          @edit="modalState.openEdit($event)"
          @delete="modalState.openDelete($event)"
          @confirm="modalState.openView($event)"
          @cancel="modalState.openView($event)"
          @create="modalState.openCreate()"
        />
      </template>
    </div>

    <PurchaseFormModal
      :is-open="isFormOpen"
      :is-create="modalState.isCreate.value"
      :is-edit="modalState.isEdit.value"
      :is-resolving="modalState.isResolving.value"
      :purchase="modalState.activeEntity.value"
      @close="modalState.closeModal()"
      @saved="handleSaved"
    />

    <PurchaseViewModal
      :is-open="isViewOpen"
      :is-resolving="modalState.isResolving.value"
      :purchase="modalState.activeEntity.value"
      @close="modalState.closeModal()"
      @changed="handleChanged"
    />

    <PurchaseDeleteModal
      :is-open="isDeleteOpen"
      :purchase="modalState.activeEntity.value"
      :is-resolving="modalState.isResolving.value"
      :is-deleting="isDeleting"
      :error="deleteError"
      @close="modalState.closeModal()"
      @confirm="handleDelete"
    />
  </NuxtLayout>
</template>
