<!-- File: /pages/admin/attributes/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { refDebounced } from '@vueuse/core';
import { Plus, AlertCircle, ShieldAlert } from 'lucide-vue-next';
import { useAttributeService } from '@/composables/useAttributeService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import type { Attribute, AttributeQueryParams } from '@/types';
import UiButton from '@/components/ui/Button.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';
import AttributeFilterBar from '@/features/admin/attributes/components/AttributeFilterBar.vue';
import AttributeTable from '@/features/admin/attributes/components/AttributeTable.vue';
import AttributeFormModal from '@/features/admin/attributes/components/AttributeFormModal.vue';
import AttributeViewModal from '@/features/admin/attributes/components/AttributeViewModal.vue';
import AttributeDeleteModal from '@/features/admin/attributes/components/AttributeDeleteModal.vue';

definePageMeta({
  layout: false
});

useSeoMeta({
  title: 'Attributes',
  robots: 'noindex, nofollow'
});

const PERM_VIEW = 'product_api.view_attribute';
const PERM_ADD = 'product_api.add_attribute';
const PERM_CHANGE = 'product_api.change_attribute';
const PERM_DELETE = 'product_api.delete_attribute';

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

type FilterableFilter = 'all' | 'yes' | 'no';

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};

const parseFilterable = (value: unknown): FilterableFilter => (value === 'yes' || value === 'no' ? value : 'all');

const attributeService = useAttributeService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const route = useRoute();
const router = useRouter();

const canView = computed(() => hasPermission(PERM_VIEW));
const canCreate = computed(() => hasPermission(PERM_ADD));
const canEdit = computed(() => hasPermission(PERM_CHANGE));
const canDelete = computed(() => hasPermission(PERM_DELETE));

const attributes = ref<Attribute[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);
const togglingId = ref<number | null>(null);

const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));
const filterableFilter = ref<FilterableFilter>(parseFilterable(route.query.filterable));
const searchQuery = ref(typeof route.query.search === 'string' ? route.query.search : '');
const debouncedSearch = refDebounced(searchQuery, 300);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const modalState = useAdminModalState<Attribute>({
  getItems: async (identifier) => {
    const id = Number(identifier);
    if (!Number.isFinite(id) || id <= 0) return null;
    const rawMode = route.query.modal ?? route.query.action;
    const mode = typeof rawMode === 'string' ? rawMode.trim() : '';
    if (mode === 'view' && !canView.value) return null;
    if (mode === 'edit' && !canEdit.value) return null;
    if (mode === 'delete' && !canDelete.value) return null;
    return await attributeService.getAttribute(id);
  },
  onResolveError: (_identifier, err) => {
    if (err) handleApiError(err, 'Failed to load attribute details.');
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

const fetchAttributes = async () => {
  if (!canView.value) {
    attributes.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const params: AttributeQueryParams = { page: currentPage.value, page_size: itemsPerPage.value };
    if (debouncedSearch.value.trim()) params.search = debouncedSearch.value.trim();
    if (filterableFilter.value !== 'all') params.is_filterable = filterableFilter.value === 'yes';
    const res = await attributeService.getAttributesPage(params);
    attributes.value = res.results;
    totalCount.value = res.count;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to fetch attributes.');
    attributes.value = [];
    totalCount.value = 0;
  } finally {
    isLoading.value = false;
  }
};

const handleSaved = async () => {
  await modalState.closeModal();
  await fetchAttributes();
};

const handleToggleFilterable = async (attribute: Attribute) => {
  if (!canEdit.value || togglingId.value !== null) return;
  togglingId.value = attribute.id;
  try {
    const updated = await attributeService.updateAttribute(attribute.id, { is_filterable: !attribute.is_filterable });
    const idx = attributes.value.findIndex((item) => item.id === attribute.id);
    const current = attributes.value[idx];
    if (current) attributes.value[idx] = { ...current, ...updated };
    toastSuccess(updated.is_filterable ? 'Attribute is now a storefront filter.' : 'Attribute is no longer a storefront filter.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to update attribute.');
  } finally {
    togglingId.value = null;
  }
};

const handleDelete = async () => {
  if (!hasPermission(PERM_DELETE)) {
    deleteError.value = `Access denied. The ${PERM_DELETE} permission is required to delete an attribute.`;
    return;
  }
  const attribute = modalState.activeEntity.value;
  if (!attribute || isDeleting.value) return;
  isDeleting.value = true;
  deleteError.value = null;
  try {
    await attributeService.deleteAttribute(attribute.id);
    toastSuccess('Attribute deleted.');
    await modalState.closeModal();
    if (attributes.value.length === 1 && currentPage.value > 1) currentPage.value -= 1;
    else await fetchAttributes();
  } catch (err: unknown) {
    // The backend blocks deleting an attribute still used by active products.
    deleteError.value = extractErrorMessage(err, 'Failed to delete attribute.');
    handleApiError(err, 'Failed to delete attribute.');
  } finally {
    isDeleting.value = false;
  }
};

// ── List state ↔ URL ────────────────────────────────────────────────────────
watch([itemsPerPage, filterableFilter, debouncedSearch], () => {
  if (currentPage.value !== 1) currentPage.value = 1;
  else fetchAttributes();
});

watch(currentPage, () => fetchAttributes());

watch([currentPage, itemsPerPage, filterableFilter, debouncedSearch], () => {
  const query: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') query[key] = value;
  }
  const next: Record<string, string | undefined> = {
    page: currentPage.value !== 1 ? String(currentPage.value) : undefined,
    pageSize: itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined,
    filterable: filterableFilter.value !== 'all' ? filterableFilter.value : undefined,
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
    const nextFilterable = parseFilterable(q.filterable);
    if (filterableFilter.value !== nextFilterable) filterableFilter.value = nextFilterable;
  }
);

onMounted(() => {
  fetchAttributes();
});
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
          Attributes
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton v-if="canView" :loading="isLoading" @click="fetchAttributes" />
        <AdminHeaderButton v-if="canCreate" variant="primary" :icon="Plus" @click="modalState.openCreate()">Add Attribute</AdminHeaderButton>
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
          You do not have the <code class="font-mono text-foreground">{{ PERM_VIEW }}</code> permission required to view attributes.
        </p>
      </div>

      <template v-else>
        <AttributeFilterBar
          v-model:search-query="searchQuery"
          v-model:filterable-filter="filterableFilter"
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
            <p class="text-lg font-bold text-foreground">Failed to Load Attributes</p>
            <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
          </div>
          <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchAttributes">
            Try Again
          </UiButton>
        </div>

        <AttributeTable
          v-else
          v-model:current-page="currentPage"
          :attributes="attributes"
          :is-loading="isLoading"
          :toggling-id="togglingId"
          :total-pages="totalPages"
          :total-count="totalCount"
          :items-per-page="itemsPerPage"
          :can-view="canView"
          :can-create="canCreate"
          :can-edit="canEdit"
          :can-delete="canDelete"
          @view="modalState.openView($event)"
          @edit="modalState.openEdit($event)"
          @delete="modalState.openDelete($event)"
          @create="modalState.openCreate()"
          @toggle-filterable="handleToggleFilterable"
        />
      </template>
    </div>

    <AttributeFormModal
      :is-open="isFormOpen"
      :is-create="modalState.isCreate.value"
      :is-edit="modalState.isEdit.value"
      :is-resolving="modalState.isResolving.value"
      :attribute="modalState.activeEntity.value"
      @close="modalState.closeModal()"
      @saved="handleSaved"
    />

    <AttributeViewModal
      :is-open="isViewOpen"
      :attribute="modalState.activeEntity.value"
      :is-resolving="modalState.isResolving.value"
      :can-edit="canEdit"
      @close="modalState.closeModal()"
      @edit="modalState.openEdit($event)"
      @values-changed="fetchAttributes"
    />

    <AttributeDeleteModal
      :is-open="isDeleteOpen"
      :attribute="modalState.activeEntity.value"
      :is-resolving="modalState.isResolving.value"
      :is-deleting="isDeleting"
      :error="deleteError"
      @close="modalState.closeModal()"
      @confirm="handleDelete"
    />
  </NuxtLayout>
</template>
