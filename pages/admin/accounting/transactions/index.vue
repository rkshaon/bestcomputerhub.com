<!-- File: /pages/admin/accounting/transactions/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { refDebounced } from '@vueuse/core';
import { Plus, AlertCircle, ShieldAlert } from 'lucide-vue-next';
import { useTransactionService } from '@/composables/useTransactionService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import { TRANSACTION_TYPES } from '@/types/transaction';
import type { Transaction, TransactionListItem, TransactionType, TransactionStatus, TransactionQueryParams } from '@/types/transaction';
import UiButton from '@/components/ui/Button.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';
import TransactionFilterBar from '@/features/admin/transactions/components/TransactionFilterBar.vue';
import TransactionTable from '@/features/admin/transactions/components/TransactionTable.vue';
import TransactionFormModal from '@/features/admin/transactions/components/TransactionFormModal.vue';
import TransactionViewModal from '@/features/admin/transactions/components/TransactionViewModal.vue';
import TransactionDeleteModal from '@/features/admin/transactions/components/TransactionDeleteModal.vue';

definePageMeta({
  layout: false
});

useSeoMeta({
  title: 'Transactions',
  robots: 'noindex, nofollow'
});

const PERM_VIEW = ['transaction_api.view_accountingtransaction', 'view_accountingtransaction'];
const PERM_ADD = ['transaction_api.add_accountingtransaction', 'add_accountingtransaction'];
const PERM_CHANGE = ['transaction_api.change_accountingtransaction', 'change_accountingtransaction'];
const PERM_DELETE = ['transaction_api.delete_accountingtransaction', 'delete_accountingtransaction'];

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

type TypeFilter = TransactionType | 'all';
type StatusFilter = TransactionStatus | 'all';

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};

const parseTypeFilter = (value: unknown): TypeFilter =>
  (TRANSACTION_TYPES as readonly string[]).includes(String(value)) ? (value as TransactionType) : 'all';

const parseStatusFilter = (value: unknown): StatusFilter =>
  value === 'DRAFT' || value === 'POSTED' ? value : 'all';

const transactionService = useTransactionService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const route = useRoute();
const router = useRouter();

const canView = computed(() => hasPermission(PERM_VIEW));
const canCreate = computed(() => hasPermission(PERM_ADD));
const canEdit = computed(() => hasPermission(PERM_CHANGE));
const canDelete = computed(() => hasPermission(PERM_DELETE));

const transactions = ref<TransactionListItem[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);

const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));
const typeFilter = ref<TypeFilter>(parseTypeFilter(route.query.type));
const statusFilter = ref<StatusFilter>(parseStatusFilter(route.query.status));
const searchQuery = ref(typeof route.query.search === 'string' ? route.query.search : '');
const debouncedSearch = refDebounced(searchQuery, 300);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const modalState = useAdminModalState<Transaction>({
  getItems: async (identifier) => {
    const id = Number(identifier);
    if (!Number.isFinite(id) || id <= 0) return null;
    const rawMode = route.query.modal ?? route.query.action;
    const mode = typeof rawMode === 'string' ? rawMode.trim() : '';
    if (mode === 'view' && !canView.value) return null;
    if (mode === 'edit' && !canEdit.value) return null;
    if (mode === 'delete' && !canDelete.value) return null;
    return await transactionService.getTransaction(id);
  },
  onResolveError: (_identifier, err) => {
    if (err) handleApiError(err, 'Failed to load transaction details.');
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

const fetchTransactions = async () => {
  if (!canView.value) {
    transactions.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const params: TransactionQueryParams = { page: currentPage.value, page_size: itemsPerPage.value };
    if (debouncedSearch.value.trim()) params.search = debouncedSearch.value.trim();
    if (typeFilter.value !== 'all') params.transaction_type = typeFilter.value;
    if (statusFilter.value !== 'all') params.status = statusFilter.value;
    const res = await transactionService.getTransactionsPage(params);
    transactions.value = res.results;
    totalCount.value = res.count;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to fetch transactions.');
    transactions.value = [];
    totalCount.value = 0;
  } finally {
    isLoading.value = false;
  }
};

const handleSaved = async () => {
  await modalState.closeModal();
  await fetchTransactions();
};

const handlePosted = async () => {
  await modalState.resolveEntity();
  await fetchTransactions();
};

const handleDelete = async () => {
  if (!hasPermission(PERM_DELETE)) {
    deleteError.value = 'Access denied. The delete transaction permission is required.';
    return;
  }
  const entity = modalState.activeEntity.value;
  if (!entity || isDeleting.value) return;
  isDeleting.value = true;
  deleteError.value = null;
  try {
    await transactionService.deleteTransaction(entity.id);
    toastSuccess('Transaction deleted.');
    await modalState.closeModal();
    if (transactions.value.length === 1 && currentPage.value > 1) currentPage.value -= 1;
    else await fetchTransactions();
  } catch (err: unknown) {
    deleteError.value = extractErrorMessage(err, 'Failed to delete transaction.');
    handleApiError(err, 'Failed to delete transaction.');
  } finally {
    isDeleting.value = false;
  }
};

// ── List state ↔ URL ────────────────────────────────────────────────────────
watch([itemsPerPage, typeFilter, statusFilter, debouncedSearch], () => {
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchTransactions();
});

watch(currentPage, () => fetchTransactions());

watch([currentPage, itemsPerPage, typeFilter, statusFilter, debouncedSearch], () => {
  const query: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') query[key] = value;
  }
  const next: Record<string, string | undefined> = {
    page: currentPage.value !== 1 ? String(currentPage.value) : undefined,
    pageSize: itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined,
    type: typeFilter.value !== 'all' ? typeFilter.value : undefined,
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
    const nextType = parseTypeFilter(q.type);
    if (typeFilter.value !== nextType) typeFilter.value = nextType;
    const nextStatus = parseStatusFilter(q.status);
    if (statusFilter.value !== nextStatus) statusFilter.value = nextStatus;
  }
);

onMounted(() => {
  fetchTransactions();
});
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
          Transactions
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton v-if="canView" :loading="isLoading" @click="fetchTransactions" />
        <AdminHeaderButton v-if="canCreate" variant="primary" :icon="Plus" @click="modalState.openCreate()">New Transaction</AdminHeaderButton>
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
          You do not have the permission required to view transactions.
        </p>
      </div>

      <template v-else>
        <TransactionFilterBar
          v-model:search-query="searchQuery"
          v-model:type-filter="typeFilter"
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
            <p class="text-lg font-bold text-foreground">Failed to Load Transactions</p>
            <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
          </div>
          <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchTransactions">
            Try Again
          </UiButton>
        </div>

        <TransactionTable
          v-else
          v-model:current-page="currentPage"
          :transactions="transactions"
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
          @post="modalState.openView($event)"
          @create="modalState.openCreate()"
        />
      </template>
    </div>

    <TransactionFormModal
      :is-open="isFormOpen"
      :is-create="modalState.isCreate.value"
      :is-edit="modalState.isEdit.value"
      :is-resolving="modalState.isResolving.value"
      :transaction="modalState.activeEntity.value"
      @close="modalState.closeModal()"
      @saved="handleSaved"
    />

    <TransactionViewModal
      :is-open="isViewOpen"
      :is-resolving="modalState.isResolving.value"
      :transaction="modalState.activeEntity.value"
      @close="modalState.closeModal()"
      @posted="handlePosted"
    />

    <TransactionDeleteModal
      :is-open="isDeleteOpen"
      :transaction="modalState.activeEntity.value"
      :is-resolving="modalState.isResolving.value"
      :is-deleting="isDeleting"
      :error="deleteError"
      @close="modalState.closeModal()"
      @confirm="handleDelete"
    />
  </NuxtLayout>
</template>
