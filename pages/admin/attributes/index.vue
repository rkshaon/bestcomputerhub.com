<!-- File: /pages/admin/attributes/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { refDebounced } from '@vueuse/core';
import {
  SlidersHorizontal,
  Plus,
  RefreshCw,
  Eye,
  Pencil,
  Trash2,
  AlertCircle,
  Loader2,
  X,
  ShieldAlert,
  Search,
  Check,
  Tags
} from 'lucide-vue-next';
import { useAttributeService } from '@/composables/useAttributeService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useToast } from '@/composables/useToast';
import { cn, formatDateTime } from '@/utils';
import type {
  Attribute,
  AttributeValue,
  AttributeQueryParams,
  CreateAttributePayload,
  UpdateAttributePayload
} from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import UiButton from '@/components/ui/Button.vue';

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
const PERM_VIEW_VALUES = 'product_api.view_attributevalue';
const PERM_ADD_VALUE = 'product_api.add_attributevalue';
const PERM_CHANGE_VALUE = 'product_api.change_attributevalue';
const PERM_DELETE_VALUE = 'product_api.delete_attributevalue';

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

interface AttributeFieldErrors {
  name?: string;
  group?: string;
  unit?: string;
  display_order?: string;
}

const extractFieldErrors = (err: unknown): AttributeFieldErrors => {
  const anyErr = err as Record<string, any> | null | undefined;
  const payload = anyErr?.data || anyErr?.response?._data || anyErr?.response?.data;
  if (!payload || typeof payload !== 'object') return {};
  const source =
    payload.errors && typeof payload.errors === 'object'
      ? (payload.errors as Record<string, unknown>)
      : (payload as Record<string, unknown>);
  const parsed: AttributeFieldErrors = {};
  const keys: Array<keyof AttributeFieldErrors> = ['name', 'group', 'unit', 'display_order'];
  for (const key of keys) {
    const val = source[key];
    if (Array.isArray(val) && typeof val[0] === 'string' && val[0].trim()) parsed[key] = val[0].trim();
    else if (typeof val === 'string' && val.trim()) parsed[key] = val.trim();
  }
  return parsed;
};

const attributeService = useAttributeService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const route = useRoute();
const router = useRouter();

const canView = computed(() => hasPermission(PERM_VIEW));
const canCreate = computed(() => hasPermission(PERM_ADD));
const canEdit = computed(() => hasPermission(PERM_CHANGE));
const canDelete = computed(() => hasPermission(PERM_DELETE));
const canViewValues = computed(() => hasPermission(PERM_VIEW_VALUES));
const canAddValue = computed(() => hasPermission(PERM_ADD_VALUE));
const canEditValue = computed(() => hasPermission(PERM_CHANGE_VALUE));
const canDeleteValue = computed(() => hasPermission(PERM_DELETE_VALUE));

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

// ── Create / Edit form ──────────────────────────────────────────────────────
const formName = ref('');
const formGroup = ref('');
const formUnit = ref('');
const formIsFilterable = ref(true);
const formDisplayOrder = ref('');
const formError = ref<string | null>(null);
const fieldErrors = ref<AttributeFieldErrors>({});
const isSubmitting = ref(false);
const nameInputRef = ref<HTMLInputElement | null>(null);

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

const resetForm = (entity?: Attribute | null) => {
  formName.value = entity?.name ?? '';
  formGroup.value = entity?.group ?? '';
  formUnit.value = entity?.unit ?? '';
  formIsFilterable.value = entity ? entity.is_filterable : true;
  formDisplayOrder.value = entity ? String(entity.display_order) : '';
  formError.value = null;
  fieldErrors.value = {};
};

const clearFieldError = (field: keyof AttributeFieldErrors) => {
  if (fieldErrors.value[field]) {
    const { [field]: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
  formError.value = null;
};

watch(
  () => modalState.isCreate.value,
  async (isOpen) => {
    if (!isOpen) return;
    resetForm();
    await nextTick();
    nameInputRef.value?.focus();
  },
  { immediate: true }
);

watch(
  [() => modalState.isEdit.value, () => modalState.activeEntity.value],
  async ([isEdit, entity]) => {
    if (!isEdit || !entity) return;
    resetForm(entity);
    await nextTick();
    nameInputRef.value?.focus();
  },
  { immediate: true }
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

const handleSubmit = async () => {
  const isEditing = modalState.isEdit.value;
  const entity = isEditing ? modalState.activeEntity.value : null;
  const required = isEditing ? PERM_CHANGE : PERM_ADD;
  if (!hasPermission(required)) {
    formError.value = `Access denied. The ${required} permission is required.`;
    return;
  }
  if (isEditing && !entity) {
    formError.value = 'No attribute selected for editing.';
    return;
  }

  const name = formName.value.trim();
  const orderRaw = formDisplayOrder.value.trim();
  const nextErrors: AttributeFieldErrors = {};
  if (!name) nextErrors.name = 'Attribute name is required.';
  if (orderRaw && !/^\d+$/.test(orderRaw)) nextErrors.display_order = 'Order must be a whole number (0 or greater).';
  if (Object.keys(nextErrors).length > 0) {
    fieldErrors.value = nextErrors;
    formError.value = nextErrors.name || nextErrors.display_order || 'Please correct the highlighted fields.';
    return;
  }

  if (isSubmitting.value) return;
  isSubmitting.value = true;
  formError.value = null;
  fieldErrors.value = {};
  const fallback = isEditing ? 'Failed to update attribute.' : 'Failed to create attribute.';

  try {
    if (isEditing && entity) {
      // Minimal PATCH: send only changed fields.
      const payload: UpdateAttributePayload = {};
      if (name !== entity.name) payload.name = name;
      if (formGroup.value.trim() !== entity.group) payload.group = formGroup.value.trim();
      if (formUnit.value.trim() !== entity.unit) payload.unit = formUnit.value.trim();
      if (formIsFilterable.value !== entity.is_filterable) payload.is_filterable = formIsFilterable.value;
      if (orderRaw && Number(orderRaw) !== entity.display_order) payload.display_order = Number(orderRaw);
      if (Object.keys(payload).length > 0) {
        await attributeService.updateAttribute(entity.id, payload);
      }
      toastSuccess('Attribute updated.');
    } else {
      const payload: CreateAttributePayload = {
        name,
        group: formGroup.value.trim(),
        unit: formUnit.value.trim(),
        is_filterable: formIsFilterable.value
      };
      if (orderRaw) payload.display_order = Number(orderRaw);
      await attributeService.createAttribute(payload);
      toastSuccess('Attribute created.');
    }
    await modalState.closeModal();
    await fetchAttributes();
  } catch (err: unknown) {
    fieldErrors.value = extractFieldErrors(err);
    formError.value = extractErrorMessage(err, fallback);
    handleApiError(err, fallback);
  } finally {
    isSubmitting.value = false;
  }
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

// ── Values panel (View modal) ───────────────────────────────────────────────
const viewAttributeId = computed(() => (isViewOpen.value ? modalState.activeEntity.value?.id ?? null : null));
const valueSearch = ref('');
const newValue = ref('');
const isAddingValue = ref(false);
const valueError = ref<string | null>(null);
const editingValueId = ref<number | null>(null);
const editingValueText = ref('');
const savingValueId = ref<number | null>(null);
const deletingValueId = ref<number | null>(null);
const confirmDeleteValueId = ref<number | null>(null);

const valuePagination = useInfinitePagination<AttributeValue>({
  fetcher: async (params) => {
    if (!params.attribute) return [];
    return await attributeService.getAttributeValuesPage({
      page: params.page,
      page_size: 20,
      search: params.search || undefined,
      attribute: Number(params.attribute)
    });
  },
  search: valueSearch,
  extraParams: computed(() => ({ attribute: canViewValues.value ? viewAttributeId.value : null })),
  pageSize: 20,
  dedupeKey: (v) => v.id,
  autoFetch: false
});

watch(viewAttributeId, (id) => {
  valueSearch.value = '';
  newValue.value = '';
  valueError.value = null;
  editingValueId.value = null;
  confirmDeleteValueId.value = null;
  if (!id) valuePagination.reset();
});

const refreshAfterValueChange = async () => {
  await valuePagination.refresh();
  await fetchAttributes();
};

const handleAddValue = async () => {
  const attributeId = viewAttributeId.value;
  const text = newValue.value.trim();
  if (!attributeId || !text || isAddingValue.value || !canAddValue.value) return;
  isAddingValue.value = true;
  valueError.value = null;
  try {
    const saved = await attributeService.getOrCreateAttributeValue({ attribute: attributeId, value: text });
    const existed = valuePagination.items.value.some((item) => item.id === saved.id);
    toastSuccess(existed ? `"${saved.value}" already exists.` : `Value "${saved.value}" added.`);
    newValue.value = '';
    await refreshAfterValueChange();
  } catch (err: unknown) {
    valueError.value = extractErrorMessage(err, 'Failed to add value.');
    handleApiError(err, 'Failed to add value.');
  } finally {
    isAddingValue.value = false;
  }
};

const startEditValue = (value: AttributeValue) => {
  if (!canEditValue.value) return;
  confirmDeleteValueId.value = null;
  editingValueId.value = value.id;
  editingValueText.value = value.value;
};

const saveEditValue = async (value: AttributeValue) => {
  if (editingValueId.value !== value.id || savingValueId.value !== null) return;
  const text = editingValueText.value.trim();
  if (!text || text === value.value) {
    editingValueId.value = null;
    return;
  }
  savingValueId.value = value.id;
  valueError.value = null;
  try {
    const updated = await attributeService.updateAttributeValue(value.id, { value: text });
    const idx = valuePagination.items.value.findIndex((item) => item.id === value.id);
    const current = valuePagination.items.value[idx];
    if (current) valuePagination.items.value[idx] = { ...current, ...updated };
    editingValueId.value = null;
    toastSuccess('Value renamed.');
  } catch (err: unknown) {
    valueError.value = extractErrorMessage(err, 'Failed to rename value.');
    handleApiError(err, 'Failed to rename value.');
  } finally {
    savingValueId.value = null;
  }
};

const handleDeleteValue = async (value: AttributeValue) => {
  if (!canDeleteValue.value || deletingValueId.value !== null) return;
  deletingValueId.value = value.id;
  valueError.value = null;
  try {
    await attributeService.deleteAttributeValue(value.id);
    confirmDeleteValueId.value = null;
    toastSuccess(`Value "${value.value}" deleted.`);
    await refreshAfterValueChange();
  } catch (err: unknown) {
    // Blocked by the backend while active products use the value.
    valueError.value = extractErrorMessage(err, 'Failed to delete value.');
    handleApiError(err, 'Failed to delete value.');
  } finally {
    deletingValueId.value = null;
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

const tableColumns = computed<UiTableColumn<Attribute>[]>(() => {
  const cols: UiTableColumn<Attribute>[] = [
    { key: 'name', label: 'Attribute', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'group', label: 'Group', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'values_count', label: 'Values', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'is_filterable', label: 'Storefront Filter', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'display_order', label: 'Order', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' }
  ];
  if (canView.value || canEdit.value || canDelete.value) {
    cols.push({ key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-3 text-right', cellClass: 'px-4 py-3 text-right' });
  }
  return cols;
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
      <div class="flex flex-wrap items-center gap-2">
        <UiButton
          v-if="canCreate"
          variant="primary"
          class="rounded-xl h-9 px-3.5 gap-1.5 font-bold text-xs"
          @click="modalState.openCreate()"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Attribute</span>
        </UiButton>
        <UiButton
          v-if="canView"
          variant="outline"
          class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs"
          :disabled="isLoading"
          @click="fetchAttributes"
        >
          <RefreshCw :class="['w-3.5 h-3.5', isLoading && 'animate-spin']" />
          <span>Refresh</span>
        </UiButton>
      </div>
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
        <!-- Compact List Toolbar -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <SlidersHorizontal class="w-4 h-4" />
            </div>
            <div>
              <p class="text-xs font-bold text-foreground">Product Attributes</p>
              <p class="text-[11px] text-muted-foreground">
                {{ totalCount }} {{ totalCount === 1 ? 'attribute' : 'attributes' }} total
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 self-end lg:self-center">
            <div class="relative">
              <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                v-model="searchQuery"
                type="search"
                placeholder="Search attributes..."
                aria-label="Search attributes"
                class="h-9 w-52 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <label for="attributes-filterable-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
              Filter:
            </label>
            <select
              id="attributes-filterable-filter"
              v-model="filterableFilter"
              class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20"
            >
              <option value="all">All</option>
              <option value="yes">Storefront filters</option>
              <option value="no">Specs only</option>
            </select>

            <label for="attributes-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
              Show:
            </label>
            <select
              id="attributes-page-size"
              v-model="itemsPerPage"
              class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              <option v-for="size in ALLOWED_PAGE_SIZES" :key="size" :value="size">
                {{ size }} / page
              </option>
            </select>
          </div>
        </div>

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

        <UiTable
          v-else
          :columns="tableColumns"
          :data="attributes"
          :loading="isLoading"
          key-field="id"
        >
          <template #cell-name="{ item }">
            <div class="flex items-center gap-3 max-w-md">
              <div class="w-8 h-8 bg-primary/10 text-primary border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
                <SlidersHorizontal class="w-4 h-4" />
              </div>
              <div class="min-w-0">
                <button
                  type="button"
                  class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
                  @click="modalState.openView(item.id)"
                >
                  {{ item.name }}<span v-if="item.unit" class="font-normal text-muted-foreground"> ({{ item.unit }})</span>
                </button>
                <p class="font-mono text-[10px] text-muted-foreground truncate">attr_{{ item.slug }}</p>
              </div>
            </div>
          </template>

          <template #cell-group="{ item }">
            <span v-if="item.group" class="text-xs font-semibold text-foreground">{{ item.group }}</span>
            <span v-else class="text-xs text-muted-foreground">General</span>
          </template>

          <template #cell-values_count="{ item }">
            <button
              type="button"
              class="font-mono text-xs text-muted-foreground hover:text-primary cursor-pointer"
              :title="`Manage values of ${item.name}`"
              @click="modalState.openView(item.id)"
            >
              {{ item.values_count ?? 0 }}
            </button>
          </template>

          <template #cell-is_filterable="{ item }">
            <button
              v-if="canEdit"
              type="button"
              role="switch"
              :aria-checked="item.is_filterable"
              :aria-label="item.is_filterable ? `Stop offering ${item.name} as a filter` : `Offer ${item.name} as a filter`"
              :title="item.is_filterable ? 'Shown as a storefront filter' : 'Specification only'"
              :disabled="togglingId !== null"
              class="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-muted/60 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              @click="handleToggleFilterable(item)"
            >
              <span :class="cn('relative inline-flex h-5 w-9 shrink-0 rounded-full border border-border transition-colors', item.is_filterable ? 'bg-primary' : 'bg-muted')">
                <span :class="cn('absolute top-0.5 h-3.5 w-3.5 rounded-full bg-background shadow transition-transform', item.is_filterable ? 'translate-x-[18px]' : 'translate-x-0.5')" />
              </span>
              <Loader2 v-if="togglingId === item.id" class="w-3.5 h-3.5 animate-spin text-muted-foreground" />
              <span v-else class="text-[10px] uppercase font-bold tracking-widest" :class="item.is_filterable ? 'text-primary' : 'text-muted-foreground'">
                {{ item.is_filterable ? 'Filter' : 'Spec only' }}
              </span>
            </button>
            <span v-else class="text-[10px] uppercase font-bold tracking-widest" :class="item.is_filterable ? 'text-primary' : 'text-muted-foreground'">
              {{ item.is_filterable ? 'Filter' : 'Spec only' }}
            </span>
          </template>

          <template #cell-display_order="{ item }">
            <span class="font-mono text-xs text-muted-foreground">#{{ item.display_order }}</span>
          </template>

          <template #cell-actions="{ item }">
            <div class="flex items-center justify-end gap-1">
              <button
                v-if="canView"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                title="View attribute and values"
                aria-label="View attribute and values"
                @click="modalState.openView(item.id)"
              >
                <Eye class="w-4 h-4" />
              </button>
              <button
                v-if="canEdit"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                title="Edit attribute"
                aria-label="Edit attribute"
                @click="modalState.openEdit(item.id)"
              >
                <Pencil class="w-4 h-4" />
              </button>
              <button
                v-if="canDelete"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                title="Delete attribute"
                aria-label="Delete attribute"
                @click="modalState.openDelete(item.id)"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </template>

          <template #empty>
            <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
              <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
                <SlidersHorizontal class="w-7 h-7 text-muted-foreground" />
              </div>
              <div>
                <p class="font-display font-medium text-lg text-foreground">No Attributes Found</p>
                <p class="text-xs max-w-sm mx-auto mt-1">
                  Attributes are product properties such as "RAM Type" or "Capacity". Filterable attributes appear as filters on category pages.
                </p>
              </div>
              <UiButton
                v-if="canCreate"
                variant="primary"
                class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
                @click="modalState.openCreate()"
              >
                <Plus class="w-3.5 h-3.5" />
                <span>Add Attribute</span>
              </UiButton>
            </div>
          </template>

          <template #footer>
            <UiPagination
              v-model:current-page="currentPage"
              :total-pages="totalPages"
              :total-count="totalCount"
              :items-per-page="itemsPerPage"
              item-label="attributes"
              prefix-label="Showing"
              variant="footer"
            />
          </template>
        </UiTable>
      </template>
    </div>

    <!-- Create / Edit Attribute Modal -->
    <UiAdminModal
      :is-open="isFormOpen"
      max-width="max-w-lg"
      :show-close-button="false"
      @close="modalState.closeModal()"
    >
      <div
        v-if="modalState.isEdit.value && modalState.isResolving.value && !modalState.activeEntity.value"
        class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
      >
        <Loader2 class="w-6 h-6 animate-spin text-primary" />
        <p class="text-xs font-semibold">Loading attribute...</p>
      </div>

      <form v-else class="w-full relative overflow-hidden flex flex-col cursor-default" @submit.prevent="handleSubmit">
        <div class="p-6 border-b border-border flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Attributes</span>
            <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
              {{ modalState.isEdit.value ? 'Edit Attribute' : 'Create Attribute' }}
            </h2>
          </div>
          <button
            type="button"
            class="w-9 h-9 border border-border rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
            title="Close"
            aria-label="Close"
            @click="modalState.closeModal()"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="p-6 space-y-4 overflow-y-auto">
          <div v-if="formError" role="alert" class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive">
            <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
            <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
          </div>

          <div>
            <label for="attribute-name" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Name <span class="text-destructive">*</span>
            </label>
            <input
              id="attribute-name"
              ref="nameInputRef"
              v-model="formName"
              type="text"
              placeholder="e.g. RAM Type"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                fieldErrors.name ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              required
              @input="clearFieldError('name')"
            />
            <p v-if="fieldErrors.name" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.name }}</p>
            <p v-else-if="modalState.isEdit.value && modalState.activeEntity.value" class="text-[11px] text-muted-foreground mt-1">
              Filter URL key stays <span class="font-mono">attr_{{ modalState.activeEntity.value.slug }}</span> after a rename.
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="attribute-group" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                Specification Group
              </label>
              <input
                id="attribute-group"
                v-model="formGroup"
                type="text"
                placeholder="e.g. Memory"
                :class="cn(
                  'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                  fieldErrors.group ? 'border-destructive' : 'border-input'
                )"
                :disabled="isSubmitting"
                @input="clearFieldError('group')"
              />
              <p v-if="fieldErrors.group" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.group }}</p>
            </div>
            <div>
              <label for="attribute-unit" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                Unit
              </label>
              <input
                id="attribute-unit"
                v-model="formUnit"
                type="text"
                placeholder="e.g. GB, MHz"
                :class="cn(
                  'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                  fieldErrors.unit ? 'border-destructive' : 'border-input'
                )"
                :disabled="isSubmitting"
                @input="clearFieldError('unit')"
              />
              <p v-if="fieldErrors.unit" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.unit }}</p>
            </div>
          </div>

          <div>
            <label for="attribute-order" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Display Order
            </label>
            <input
              id="attribute-order"
              v-model="formDisplayOrder"
              type="number"
              min="0"
              step="1"
              placeholder="1"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                fieldErrors.display_order ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @input="clearFieldError('display_order')"
            />
            <p v-if="fieldErrors.display_order" class="text-[11px] font-medium text-destructive mt-1">{{ fieldErrors.display_order }}</p>
            <p v-else class="text-[11px] text-muted-foreground mt-1">Lower numbers appear first in filters and specification tables.</p>
          </div>

          <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
            <div>
              <span class="block text-xs font-bold text-foreground">Storefront Filter</span>
              <span class="block text-[11px] text-muted-foreground">
                Offer this attribute as a filter on category pages. Turn off for specification-only details.
              </span>
            </div>
            <input
              v-model="formIsFilterable"
              type="checkbox"
              class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer"
              :disabled="isSubmitting"
            />
          </label>
        </div>

        <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
          <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" :disabled="isSubmitting" @click="modalState.closeModal()">
            Cancel
          </UiButton>
          <UiButton type="submit" variant="primary" class="rounded-xl h-9 px-5 gap-2 font-bold text-xs" :disabled="isSubmitting || !formName.trim()">
            <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ isSubmitting ? 'Saving...' : (modalState.isEdit.value ? 'Save Changes' : 'Create Attribute') }}</span>
          </UiButton>
        </div>
      </form>
    </UiAdminModal>

    <!-- View Attribute + Values Modal -->
    <UiAdminModal
      :is-open="isViewOpen"
      max-width="max-w-xl"
      :show-close-button="false"
      @close="modalState.closeModal()"
    >
      <div
        v-if="modalState.isResolving.value && !modalState.activeEntity.value"
        class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
      >
        <Loader2 class="w-6 h-6 animate-spin text-primary" />
        <p class="text-xs font-semibold">Loading attribute...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="w-full relative overflow-hidden flex flex-col">
        <div class="p-6 border-b border-border flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">
              {{ modalState.activeEntity.value.group || 'General' }}
            </span>
            <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
              {{ modalState.activeEntity.value.name }}
              <span v-if="modalState.activeEntity.value.unit" class="text-muted-foreground font-medium">({{ modalState.activeEntity.value.unit }})</span>
            </h2>
            <p class="font-mono text-[10px] text-muted-foreground mt-0.5">
              attr_{{ modalState.activeEntity.value.slug }} ·
              {{ modalState.activeEntity.value.is_filterable ? 'Storefront filter' : 'Specification only' }} ·
              Updated {{ modalState.activeEntity.value.updated_at ? formatDateTime(modalState.activeEntity.value.updated_at) : 'N/A' }}
            </p>
          </div>
          <button
            type="button"
            class="w-9 h-9 border border-border rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
            title="Close"
            aria-label="Close"
            @click="modalState.closeModal()"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="p-6 space-y-4 overflow-y-auto">
          <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
            <Tags class="w-3.5 h-3.5" />
            <span>Values</span>
          </div>

          <p v-if="!canViewValues" class="text-xs text-muted-foreground p-3 border border-dashed border-border rounded-xl">
            The <code class="font-mono">{{ PERM_VIEW_VALUES }}</code> permission is required to see this attribute's values.
          </p>

          <template v-else>
            <form v-if="canAddValue" class="flex items-center gap-2" @submit.prevent="handleAddValue">
              <input
                v-model="newValue"
                type="text"
                placeholder="Add a value, e.g. DDR5"
                aria-label="New value"
                class="flex-1 h-9 px-3 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                :disabled="isAddingValue"
              />
              <UiButton type="submit" variant="primary" class="rounded-lg h-9 px-3.5 gap-1.5 font-bold text-xs" :disabled="isAddingValue || !newValue.trim()">
                <Loader2 v-if="isAddingValue" class="w-3.5 h-3.5 animate-spin" />
                <Plus v-else class="w-3.5 h-3.5" />
                <span>Add</span>
              </UiButton>
            </form>
            <p v-if="canAddValue" class="text-[11px] text-muted-foreground -mt-2">
              "16GB", "16 gb" and "16-GB" are treated as the same value, so duplicates are never created.
            </p>

            <div class="relative">
              <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                v-model="valueSearch"
                type="search"
                placeholder="Search values..."
                aria-label="Search values"
                class="w-full h-9 pl-8 pr-2.5 bg-muted/40 border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <div v-if="valueError" role="alert" class="p-3 bg-destructive/10 border border-destructive/20 flex items-start gap-2 rounded-xl text-destructive">
              <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
              <p class="text-xs font-semibold leading-relaxed">{{ valueError }}</p>
            </div>

            <div class="rounded-xl border border-border/70 bg-card max-h-80 overflow-y-auto">
              <ul class="divide-y divide-border/70">
                <li v-for="value in valuePagination.items.value" :key="value.id" class="px-3 py-2 flex items-center gap-2 min-h-11">
                  <template v-if="editingValueId === value.id">
                    <input
                      v-model="editingValueText"
                      type="text"
                      aria-label="Value name"
                      class="flex-1 h-8 px-2.5 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                      :disabled="savingValueId === value.id"
                      @keydown.enter.prevent="saveEditValue(value)"
                      @keydown.esc.stop.prevent="editingValueId = null"
                      @blur="saveEditValue(value)"
                    />
                    <Loader2 v-if="savingValueId === value.id" class="w-3.5 h-3.5 animate-spin text-primary" />
                  </template>
                  <template v-else>
                    <span class="flex-1 min-w-0 text-xs font-semibold text-foreground truncate">{{ value.value }}</span>
                    <span class="text-[10px] font-mono text-muted-foreground shrink-0" :title="`${value.product_count ?? 0} active products`">
                      {{ value.product_count ?? 0 }} products
                    </span>
                    <template v-if="confirmDeleteValueId === value.id">
                      <button
                        type="button"
                        class="h-7 px-2 rounded-lg text-[11px] font-bold text-destructive hover:bg-destructive/10 cursor-pointer disabled:opacity-50"
                        :disabled="deletingValueId !== null"
                        :aria-label="`Confirm delete ${value.value}`"
                        @click="handleDeleteValue(value)"
                      >
                        <Loader2 v-if="deletingValueId === value.id" class="w-3.5 h-3.5 animate-spin" />
                        <span v-else>Delete?</span>
                      </button>
                      <button
                        type="button"
                        class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                        title="Keep value"
                        aria-label="Keep value"
                        @click="confirmDeleteValueId = null"
                      >
                        <X class="w-3.5 h-3.5" />
                      </button>
                    </template>
                    <template v-else>
                      <button
                        v-if="canEditValue"
                        type="button"
                        class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 cursor-pointer"
                        :title="`Rename ${value.value}`"
                        :aria-label="`Rename ${value.value}`"
                        @click="startEditValue(value)"
                      >
                        <Pencil class="w-3.5 h-3.5" />
                      </button>
                      <button
                        v-if="canDeleteValue"
                        type="button"
                        class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                        :title="`Delete ${value.value}`"
                        :aria-label="`Delete ${value.value}`"
                        @click="confirmDeleteValueId = value.id"
                      >
                        <Trash2 class="w-3.5 h-3.5" />
                      </button>
                    </template>
                  </template>
                </li>
              </ul>
              <div v-if="valuePagination.isLoading.value && valuePagination.items.value.length === 0" class="py-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                <span>Loading values...</span>
              </div>
              <p v-else-if="valuePagination.items.value.length === 0" class="py-6 text-center text-xs text-muted-foreground">
                {{ valueSearch.trim() ? 'No values match your search.' : 'No values yet.' }}
              </p>
              <UiInfiniteScroll
                :has-more="valuePagination.hasMore.value"
                :is-loading="valuePagination.isFetchingNextPage.value"
                :error="valuePagination.error.value"
                @load-more="valuePagination.loadNextPage"
                @retry="valuePagination.loadNextPage"
              />
            </div>
            <p class="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Check class="w-3 h-3" />
              A value used by active products cannot be deleted until it is removed from them.
            </p>
          </template>
        </div>

        <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
          <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" @click="modalState.closeModal()">
            Close
          </UiButton>
          <UiButton
            v-if="canEdit"
            type="button"
            variant="primary"
            class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
            @click="modalState.openEdit(modalState.activeEntity.value.id)"
          >
            <Pencil class="w-3.5 h-3.5" />
            <span>Edit Attribute</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>

    <!-- Delete Confirmation Modal -->
    <UiAdminModal
      :is-open="isDeleteOpen"
      max-width="max-w-md"
      :show-close-button="false"
      @close="modalState.closeModal()"
    >
      <div
        v-if="modalState.isResolving.value && !modalState.activeEntity.value"
        class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
      >
        <Loader2 class="w-6 h-6 animate-spin text-primary" />
        <p class="text-xs font-semibold">Loading attribute...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="p-6 space-y-5">
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
          <Trash2 class="w-6 h-6" />
        </div>
        <div>
          <h2 class="text-[18px] font-bold text-foreground">Delete Attribute</h2>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            Delete <span class="font-bold text-foreground">"{{ modalState.activeEntity.value.name }}"</span> and its
            {{ modalState.activeEntity.value.values_count ?? 0 }} values?
          </p>
          <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
            This is blocked while any active product still uses one of its values.
          </p>
        </div>
        <div v-if="deleteError" role="alert" class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive">
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ deleteError }}</p>
        </div>
        <div class="flex items-center justify-end gap-3 pt-1">
          <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" :disabled="isDeleting" @click="modalState.closeModal()">
            Cancel
          </UiButton>
          <UiButton type="button" variant="destructive" class="rounded-xl h-9 px-5 gap-2 font-bold text-xs" :disabled="isDeleting" @click="handleDelete">
            <Loader2 v-if="isDeleting" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ isDeleting ? 'Deleting...' : 'Delete Attribute' }}</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
