<!-- File: /pages/admin/email/do-not-message.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { AlertCircle, Plus, Loader2, Trash2, Search, Ban, UserX } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useEmailService } from '@/composables/useEmailService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { formatCampaignTime } from '@/utils/smsCampaign';
import type { EmailDoNotMessageEntry, EmailDoNotMessageSummary } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import AdminEmailTabs from '@/components/admin/email/AdminEmailTabs.vue';
import AdminEmailTotalsCards, { type EmailTotalsCard } from '@/components/admin/email/AdminEmailTotalsCards.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({ layout: false });
useSeoMeta({ title: 'Email Do Not Message', robots: 'noindex, nofollow' });

const PERM_VIEW = 'email_api.view_emaildonotmessage';
const PERM_ADD = 'email_api.add_emaildonotmessage';
const PERM_DELETE = 'email_api.delete_emaildonotmessage';

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

const emailService = useEmailService();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const { hasPermission } = useAdminPermissions();
const route = useRoute();
const router = useRouter();

const canAdd = computed(() => hasPermission(PERM_ADD));
const canDelete = computed(() => hasPermission(PERM_DELETE));

const entries = ref<EmailDoNotMessageEntry[]>([]);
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

const fetchEntries = async () => {
  if (!hasPermission(PERM_VIEW)) {
    errorMsg.value = `Access denied. The ${PERM_VIEW} permission is required.`;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const res = await emailService.getEmailDoNotMessage({ page: currentPage.value, page_size: itemsPerPage.value, search: debouncedSearch.value });
    entries.value = res.results ?? [];
    totalCount.value = res.count ?? 0;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to load the list.');
  } finally {
    isLoading.value = false;
  }
};

const summary = ref<EmailDoNotMessageSummary | null>(null);
const isSummaryLoading = ref(false);
const summaryError = ref<string | null>(null);

const fetchSummary = async () => {
  if (!hasPermission(PERM_VIEW)) return;
  isSummaryLoading.value = true;
  summaryError.value = null;
  try {
    summary.value = await emailService.getEmailDoNotMessageSummary();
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
    { key: 'blocked', label: 'Blocked addresses', value: s.blocked, note: 'on this list', icon: Ban, tone: 'bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400' },
    { key: 'opted-out', label: 'Customers opted out', value: s.customers_opted_out, note: 'of promotional email', icon: UserX, tone: 'bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400' }
  ];
});

const refreshAll = () => Promise.all([fetchEntries(), fetchSummary()]);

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

watch(debouncedSearch, () => { currentPage.value = 1; updateRouteQuery(); fetchEntries(); });
watch(itemsPerPage, () => { currentPage.value = 1; updateRouteQuery(); fetchEntries(); });
watch(currentPage, () => { updateRouteQuery(); fetchEntries(); });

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
  { key: 'email', label: 'Address' },
  { key: 'note', label: 'Note' },
  { key: 'created_at', label: 'Added' },
  { key: 'actions', label: '', align: 'right' }
];

// Add. Not URL-driven: the backend's EmailDoNotMessageViewSet has no
// retrieve action (create/list/destroy only), so a direct `?modal=edit&id=`
// link could never resolve an entity that isn't already on the loaded page
// (matches pages/admin/sms/do-not-message.vue, which has the same
// constraint and the same local-state approach).
const isFormOpen = ref(false);
const email = ref('');
const note = ref('');
const formErrors = ref<Record<string, string>>({});
const isSaving = ref(false);
const openAdd = () => {
  email.value = '';
  note.value = '';
  formErrors.value = {};
  isFormOpen.value = true;
};
const firstError = (value: unknown): string => (Array.isArray(value) ? String(value[0]) : String(value ?? ''));
const save = async () => {
  if (isSaving.value) return;
  formErrors.value = {};
  if (!email.value.trim()) formErrors.value.email = 'Enter an email address.';
  if (Object.keys(formErrors.value).length) return;
  isSaving.value = true;
  try {
    await emailService.addEmailDoNotMessage({ email: email.value.trim(), note: note.value.trim() });
    toastSuccess('Address added. It will not get promotional email.');
    isFormOpen.value = false;
    await refreshAll();
  } catch (err: unknown) {
    const data = (err as { data?: Record<string, unknown> })?.data;
    if (data && typeof data === 'object' && (data.email || data.note)) {
      if (data.email) formErrors.value.email = firstError(data.email);
      if (data.note) formErrors.value.note = firstError(data.note);
    } else {
      handleApiError(err, 'Failed to add the address.');
    }
  } finally {
    isSaving.value = false;
  }
};

// Remove
const removing = ref<EmailDoNotMessageEntry | null>(null);
const isRemoving = ref(false);
const confirmRemove = async () => {
  if (!removing.value || isRemoving.value) return;
  isRemoving.value = true;
  try {
    await emailService.removeEmailDoNotMessage(removing.value.id);
    toastSuccess('Address removed. It can get promotional email again.');
    removing.value = null;
    await refreshAll();
  } catch (err: unknown) {
    handleApiError(err, 'Failed to remove the address.');
  } finally {
    isRemoving.value = false;
  }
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
        <AdminRefreshButton :loading="isLoading || isSummaryLoading" @click="refreshAll" />
        <AdminHeaderButton v-if="canAdd" variant="primary" :icon="Plus" @click="openAdd">Add an address</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <AdminEmailTabs active="blocked" />

      <AdminEmailTotalsCards :cards="summaryCards" :is-loading="isSummaryLoading" :error="summaryError" @retry="fetchSummary" />

      <p class="text-xs text-muted-foreground leading-relaxed">
        Addresses here never get promotional email, whether they belong to a customer or an imported list. It is checked when a campaign starts and again before every batch.
        Order and verification emails are not affected. Add an address when someone asks to stop.
      </p>

      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
        <UiSearchInput v-model="searchQuery" placeholder="Search address or note..." class="w-full sm:w-80" />
        <div class="flex items-center gap-2 self-end sm:self-center">
          <label for="dnm-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</label>
          <select
            id="dnm-page-size"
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
        <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchEntries">Try Again</UiButton>
      </div>

      <UiTable v-else :columns="columns" :data="entries" :loading="isLoading" key-field="id">
        <template #cell-email="{ item }">
          <span class="text-sm font-mono font-bold text-foreground">{{ item.email }}</span>
        </template>
        <template #cell-note="{ item }">
          <span class="text-xs text-muted-foreground">{{ item.note || '—' }}</span>
        </template>
        <template #cell-created_at="{ item }">
          <span class="text-xs text-muted-foreground">{{ formatCampaignTime(item.created_at) }}</span>
        </template>
        <template #cell-actions="{ item }">
          <div class="flex items-center justify-end">
            <button v-if="canDelete" type="button" class="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10" :aria-label="`Remove ${item.email}`" :title="`Remove ${item.email}`" @click="removing = item">
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </template>
        <template #empty>
          <div class="flex flex-col items-center justify-center gap-3 text-muted-foreground py-12">
            <Search class="w-7 h-7" />
            <p class="font-display font-medium text-lg text-foreground">No addresses yet</p>
          </div>
        </template>
        <template #footer>
          <UiPagination v-model:current-page="currentPage" :total-pages="totalPages" :total-count="totalCount" :items-per-page="itemsPerPage" item-label="addresses" prefix-label="Showing" variant="footer" />
        </template>
      </UiTable>
    </div>

    <UiAdminModal :is-open="isFormOpen" max-width="max-w-md" :show-close-button="false" @close="isFormOpen = false">
      <form class="w-full flex flex-col" novalidate @submit.prevent="save">
        <div class="p-6 border-b border-border">
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Do not message</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">Add an address</h2>
        </div>
        <div class="p-6 space-y-4">
          <div class="space-y-1.5">
            <label for="dnm-email" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Email address</label>
            <input
              id="dnm-email"
              v-model="email"
              type="email"
              placeholder="person@example.com"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <p v-if="formErrors.email" class="text-xs font-semibold text-destructive" role="alert">{{ formErrors.email }}</p>
          </div>
          <div class="space-y-1.5">
            <label for="dnm-note" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Note (optional)</label>
            <input
              id="dnm-note"
              v-model="note"
              type="text"
              maxlength="200"
              placeholder="Asked to stop by email"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <p v-if="formErrors.note" class="text-xs font-semibold text-destructive" role="alert">{{ formErrors.note }}</p>
          </div>
        </div>
        <div class="p-6 pt-0 flex items-center justify-end gap-2">
          <UiButton type="button" variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="isFormOpen = false">Cancel</UiButton>
          <UiButton type="submit" variant="primary" class="rounded-xl h-10 px-5 gap-1.5 font-bold text-xs" :disabled="isSaving">
            <Loader2 v-if="isSaving" class="w-3.5 h-3.5 animate-spin" />
            <span>Add address</span>
          </UiButton>
        </div>
      </form>
    </UiAdminModal>

    <UiAdminModal :is-open="!!removing" max-width="max-w-md" :show-close-button="false" @close="removing = null">
      <div class="p-6 space-y-4">
        <h2 class="text-lg font-display font-black text-foreground">Remove this address?</h2>
        <p class="text-sm text-muted-foreground">{{ removing?.email }} will be able to receive promotional email again.</p>
        <div class="flex items-center justify-end gap-2">
          <UiButton variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="removing = null">Keep it</UiButton>
          <UiButton variant="primary" class="rounded-xl h-10 px-4 gap-1.5 font-bold text-xs bg-destructive hover:bg-destructive/90" :disabled="isRemoving" @click="confirmRemove">
            <Loader2 v-if="isRemoving" class="w-3.5 h-3.5 animate-spin" />
            <span>Remove</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
