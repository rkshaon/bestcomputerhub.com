<!-- File: /pages/admin/email/lists.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { AlertCircle, Plus, Loader2, Trash2, Search, Eye, FilePlus2, ListChecks, Mail } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useEmailService } from '@/composables/useEmailService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import { formatCampaignTime } from '@/utils/smsCampaign';
import type { EmailContactList, EmailContactListSummary } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import AdminEmailTabs from '@/components/admin/email/AdminEmailTabs.vue';
import AdminEmailTotalsCards, { type EmailTotalsCard } from '@/components/admin/email/AdminEmailTotalsCards.vue';
import AdminEmailImportModal from '@/components/admin/email/AdminEmailImportModal.vue';
import AdminEmailContactsModal from '@/components/admin/email/AdminEmailContactsModal.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({ layout: false });
useSeoMeta({ title: 'Email Lists', robots: 'noindex, nofollow' });

const PERM_VIEW = 'email_api.view_emailcontactlist';
const PERM_ADD = 'email_api.add_emailcontactlist';
const PERM_CHANGE = 'email_api.change_emailcontactlist';
const PERM_DELETE = 'email_api.delete_emailcontactlist';

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

const emailService = useEmailService();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const { hasPermission } = useAdminPermissions();
const route = useRoute();
const router = useRouter();

const canView = computed(() => hasPermission(PERM_VIEW));
const canCreate = computed(() => hasPermission(PERM_ADD));
const canAppend = computed(() => hasPermission(PERM_CHANGE));
const canDelete = computed(() => hasPermission(PERM_DELETE));

const lists = ref<EmailContactList[]>([]);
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

const searchQuery = ref(typeof route.query.search === 'string' ? route.query.search : '');
const debouncedSearch = refDebounced(searchQuery, 300);
const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / itemsPerPage.value)));

const fetchLists = async () => {
  if (!hasPermission(PERM_VIEW)) {
    errorMsg.value = `Access denied. The ${PERM_VIEW} permission is required.`;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const res = await emailService.getEmailContactLists({ page: currentPage.value, page_size: itemsPerPage.value, search: debouncedSearch.value });
    lists.value = res.results ?? [];
    totalCount.value = res.count ?? 0;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to load the lists.');
  } finally {
    isLoading.value = false;
  }
};

const summary = ref<EmailContactListSummary | null>(null);
const isSummaryLoading = ref(false);
const summaryError = ref<string | null>(null);

const fetchSummary = async () => {
  if (!hasPermission(PERM_VIEW)) return;
  isSummaryLoading.value = true;
  summaryError.value = null;
  try {
    summary.value = await emailService.getEmailContactListsSummary();
  } catch (err: unknown) {
    summaryError.value = extractErrorMessage(err, 'Failed to load the totals.');
  } finally {
    isSummaryLoading.value = false;
  }
};

const summaryCards = computed<EmailTotalsCard[]>(() => {
  const s = summary.value;
  if (!s) return [];
  return [
    { key: 'lists', label: 'Lists', value: s.lists, note: 'imported lists', icon: ListChecks, tone: 'bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400' },
    { key: 'contacts', label: 'Addresses', value: s.contacts, note: 'across all lists', icon: Mail, tone: 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400' }
  ];
});

const refreshAll = () => Promise.all([fetchLists(), fetchSummary()]);

const updateRouteQuery = () => {
  const query: Record<string, string | undefined> = {
    ...route.query as Record<string, string>,
    page: currentPage.value > 1 ? String(currentPage.value) : undefined,
    pageSize: itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined,
    search: searchQuery.value.trim() || undefined
  };
  Object.keys(query).forEach((key) => { if (query[key] === undefined) delete query[key]; });
  router.push({ query });
};

watch(debouncedSearch, () => { currentPage.value = 1; updateRouteQuery(); fetchLists(); });
watch(itemsPerPage, () => { currentPage.value = 1; updateRouteQuery(); fetchLists(); });
watch(currentPage, () => { updateRouteQuery(); fetchLists(); });

// Restores page/pageSize/search on browser Back/Forward (mirrors pages/admin/attributes/index.vue).
watch(
  () => route.query,
  (q) => {
    const nextPage = parsePositiveInt(q.page, 1);
    if (currentPage.value !== nextPage) currentPage.value = nextPage;
    const nextSize = parsePageSize(q.pageSize);
    if (itemsPerPage.value !== nextSize) itemsPerPage.value = nextSize;
    const nextSearch = typeof q.search === 'string' ? q.search : '';
    if (searchQuery.value !== nextSearch) searchQuery.value = nextSearch;
  }
);

onMounted(refreshAll);

const columns: UiTableColumn[] = [
  { key: 'name', label: 'List' },
  { key: 'contact_count', label: 'Addresses' },
  { key: 'created_at', label: 'Imported' },
  { key: 'actions', label: '', align: 'right' }
];

// Create (import), append (add addresses), view (addresses) and delete are all
// URL-driven: the backend's EmailContactListViewSet mixes in RetrieveModelMixin,
// so a list can always be resolved from its id, same as the templates page.
const modalState = useAdminModalState<EmailContactList>({
  getItems: async (id) => {
    const numId = Number(id);
    if (!Number.isFinite(numId) || numId <= 0) return null;
    // Permissions are non-transitive: each mode needs its own check.
    const rawMode = route.query.modal ?? route.query.action;
    const mode = typeof rawMode === 'string' ? rawMode.trim() : '';
    if (mode === 'edit' && !canAppend.value) return null;
    if (mode === 'view' && !canView.value) return null;
    if (mode === 'delete' && !canDelete.value) return null;
    return await emailService.getEmailContactList(numId);
  },
  onResolveError: (_id, err) => {
    if (err) handleApiError(err, 'Failed to load the list.');
    modalState.closeModal({ replace: true });
  }
});

const isImportOpen = computed(() => {
  if (modalState.isCreate.value) return canCreate.value;
  return modalState.isEdit.value && canAppend.value && (!!modalState.activeEntity.value || modalState.isResolving.value);
});
const isViewOpen = computed(() => modalState.isView.value && canView.value && (!!modalState.activeEntity.value || modalState.isResolving.value));
const isDeleteOpen = computed(() => modalState.isDelete.value && canDelete.value && (!!modalState.activeEntity.value || modalState.isResolving.value));
const appendTo = computed(() => (modalState.isEdit.value ? modalState.activeEntity.value : null));

const onImported = async () => {
  await modalState.closeModal();
  await refreshAll();
};

// Delete
const isDeleting = ref(false);
const deleteError = ref<string | null>(null);
const confirmDelete = async () => {
  const list = modalState.activeEntity.value;
  if (!list || isDeleting.value) return;
  isDeleting.value = true;
  deleteError.value = null;
  try {
    await emailService.deleteEmailContactList(list.id);
    toastSuccess('List deleted.');
    await modalState.closeModal();
    await refreshAll();
  } catch (err: unknown) {
    // E.g. "This list is used by an unfinished campaign: ...": show it in the dialog.
    deleteError.value = extractErrorMessage(err, 'Failed to delete the list.');
    handleApiError(err, 'Failed to delete the list.');
  } finally {
    isDeleting.value = false;
  }
};
watch(() => modalState.isDelete.value, (isDelete) => { if (isDelete) deleteError.value = null; });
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
        <AdminRefreshButton :loading="isLoading || isSummaryLoading" @click="refreshAll" />
        <AdminHeaderButton v-if="canCreate" variant="primary" :icon="Plus" @click="modalState.openCreate()">Import list</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <AdminEmailTabs active="lists" />

      <AdminEmailTotalsCards :cards="summaryCards" :is-loading="isSummaryLoading" :error="summaryError" @retry="fetchSummary" />

      <p class="text-xs text-muted-foreground leading-relaxed">
        A list is a set of email addresses you imported, for example people from an event. Add it to a campaign to message them.
        Addresses on the <NuxtLink to="/admin/email/do-not-message/" class="font-semibold text-primary hover:underline">do-not-message list</NuxtLink> are never imported or messaged.
      </p>

      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
        <UiSearchInput v-model="searchQuery" placeholder="Search name or source..." class="w-full sm:w-80" />
        <div class="flex items-center gap-2 self-end sm:self-center">
          <label for="lists-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</label>
          <select
            id="lists-page-size"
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
        <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchLists">Try Again</UiButton>
      </div>

      <UiTable v-else :columns="columns" :data="lists" :loading="isLoading" key-field="id">
        <template #cell-name="{ item }">
          <p class="text-sm font-bold text-foreground">{{ item.name }}</p>
          <p v-if="item.source" class="text-xs text-muted-foreground">{{ item.source }}</p>
        </template>
        <template #cell-contact_count="{ item }">
          <span class="text-sm text-foreground tabular-nums">{{ item.contact_count }}</span>
        </template>
        <template #cell-created_at="{ item }">
          <span class="text-xs text-muted-foreground">{{ formatCampaignTime(item.created_at) }}</span>
        </template>
        <template #cell-actions="{ item }">
          <div class="flex items-center justify-end gap-1">
            <button v-if="canView" type="button" class="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10" :aria-label="`View addresses in ${item.name}`" :title="`View addresses in ${item.name}`" @click="modalState.openView(item.id)">
              <Eye class="w-4 h-4" />
            </button>
            <button v-if="canAppend" type="button" class="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10" :aria-label="`Add addresses to ${item.name}`" :title="`Add addresses to ${item.name}`" @click="modalState.openEdit(item.id)">
              <FilePlus2 class="w-4 h-4" />
            </button>
            <button v-if="canDelete" type="button" class="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10" :aria-label="`Delete ${item.name}`" :title="`Delete ${item.name}`" @click="modalState.openDelete(item.id)">
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </template>
        <template #empty>
          <div class="flex flex-col items-center justify-center gap-3 text-muted-foreground py-12">
            <Search class="w-7 h-7" />
            <p class="font-display font-medium text-lg text-foreground">No lists yet</p>
            <p class="text-xs">Import a CSV file or paste addresses to create one.</p>
          </div>
        </template>
        <template #footer>
          <UiPagination v-model:current-page="currentPage" :total-pages="totalPages" :total-count="totalCount" :items-per-page="itemsPerPage" item-label="lists" prefix-label="Showing" variant="footer" />
        </template>
      </UiTable>
    </div>

    <AdminEmailImportModal :is-open="isImportOpen" :list="appendTo" @close="modalState.closeModal()" @saved="onImported" />
    <AdminEmailContactsModal :is-open="isViewOpen" :list="modalState.activeEntity.value" @close="modalState.closeModal()" />

    <UiAdminModal :is-open="isDeleteOpen" max-width="max-w-md" :show-close-button="false" @close="modalState.closeModal()">
      <div class="p-6 space-y-4">
        <h2 class="text-lg font-display font-black text-foreground">Delete this list?</h2>
        <p class="text-sm text-muted-foreground">
          "{{ modalState.activeEntity.value?.name }}" and its {{ modalState.activeEntity.value?.contact_count }} addresses will be deleted. Campaigns already sent keep their record of who was messaged. This cannot be undone.
        </p>
        <p v-if="deleteError" class="text-xs font-semibold text-destructive" role="alert">{{ deleteError }}</p>
        <div class="flex items-center justify-end gap-2">
          <UiButton variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="modalState.closeModal()">Keep it</UiButton>
          <UiButton variant="primary" class="rounded-xl h-10 px-4 gap-1.5 font-bold text-xs bg-destructive hover:bg-destructive/90" :disabled="isDeleting" @click="confirmDelete">
            <Loader2 v-if="isDeleting" class="w-3.5 h-3.5 animate-spin" />
            <span>Delete</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
