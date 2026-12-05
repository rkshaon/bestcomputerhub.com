<!-- File: /components/admin/BuilderStepCategoriesPanel.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';
import {
  Plus,
  Trash2,
  Eye,
  Pencil,
  AlertCircle,
  Loader2,
  X,
  Check,
  Search,
  ChevronDown,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
  ShieldAlert
} from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useCategoryService } from '@/composables/useCategoryService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useToast } from '@/composables/useToast';
import { cn, decodeHtmlEntities } from '@/utils';
import type {
  BuilderStep,
  BuilderStepCategory,
  BuilderStepCategorySummary,
  CreateBuilderStepCategoriesPayload,
  Category
} from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import UiButton from '@/components/ui/Button.vue';

const props = defineProps<{
  step: BuilderStep;
}>();

const PERM_VIEW = 'system_builder_api.view_builderstepcategory';
const PERM_ADD = 'system_builder_api.add_builderstepcategory';
const PERM_CHANGE = 'system_builder_api.change_builderstepcategory';
const PERM_DELETE = 'system_builder_api.delete_builderstepcategory';
const PERM_VIEW_CATEGORY = 'category_api.category_view';

const builderService = useSystemBuilderService();
const categoryService = useCategoryService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();

const canViewMappings = computed(() => hasPermission(PERM_VIEW));
const canAddMapping = computed(() => hasPermission(PERM_ADD));
const canChangeMapping = computed(() => hasPermission(PERM_CHANGE));
const canDeleteMapping = computed(() => hasPermission(PERM_DELETE));
const canViewCategories = computed(() => hasPermission(PERM_VIEW_CATEGORY));

const mappings = ref<BuilderStepCategory[]>([]);
const isLoadingMappings = ref(false);
const mappingsError = ref<string | null>(null);

const fetchMappings = async () => {
  if (!canViewMappings.value) {
    mappings.value = [];
    return;
  }
  isLoadingMappings.value = true;
  mappingsError.value = null;
  try {
    const res = await builderService.getBuilderStepCategories({
      builder_step: props.step.id,
      page_size: 1000
    });
    const list = Array.isArray(res.results) ? res.results : [];
    mappings.value = list;
    initialMappingsSnapshot.value = list.map((item) => ({
      id: item.id,
      display_order: item.display_order
    }));
  } catch (err: unknown) {
    mappingsError.value = extractErrorMessage(err, 'Failed to fetch category mappings for this step.');
    mappings.value = [];
  } finally {
    isLoadingMappings.value = false;
  }
};

onMounted(fetchMappings);

// ==========================================
// Add Categories (inline, non-modal) multi-select picker
// ==========================================

const isAddingCategories = ref(false);
const categorySearchQuery = ref('');
const isCategoryDropdownOpen = ref(false);
const categoryDropdownContainerRef = ref<HTMLElement | null>(null);
const categoryDropdownSearchRef = ref<HTMLInputElement | null>(null);
const formCategoryIds = ref<string[]>([]);
const formIncludeDescendants = ref(true);
const selectedCategorySummariesMap = ref<Map<number, BuilderStepCategorySummary>>(new Map());
const addCategoriesError = ref<string | null>(null);
const isSubmittingCategories = ref(false);

const categoryPagination = useInfinitePagination<Category>({
  fetcher: async ({ page, search }) => {
    if (!canViewCategories.value) {
      return { count: 0, next: null, previous: null, results: [] };
    }
    return await categoryService.getCategoriesList({ page, page_size: 10, search });
  },
  search: categorySearchQuery,
  pageSize: 10,
  dedupeKey: (c) => String(c.id),
  autoFetch: false
});

const parsePositiveIntOrNull = (value: unknown): number | null => {
  if (value === undefined || value === null || value === '') return null;
  const raw = String(value).trim();
  if (!/^\d+$/.test(raw)) return null;
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const mappedCategoryIds = computed<Set<number>>(
  () => new Set(mappings.value.map((m) => Number(m.category?.id)).filter((id) => Number.isFinite(id)))
);

const isCategoryAlreadyMapped = (categoryId: number): boolean => mappedCategoryIds.value.has(categoryId);

const categoriesById = computed<Map<number, BuilderStepCategorySummary>>(() => {
  const map = new Map<number, BuilderStepCategorySummary>();
  for (const row of mappings.value) {
    if (row.category?.id) {
      map.set(Number(row.category.id), row.category);
    }
  }
  for (const cat of categoryPagination.items.value) {
    const idNum = parsePositiveIntOrNull(cat.id);
    if (idNum !== null) {
      map.set(idNum, { id: idNum, name: cat.name, slug: cat.slug });
    }
  }
  for (const [id, summary] of selectedCategorySummariesMap.value) {
    map.set(id, summary);
  }
  return map;
});

const getCategoryDisplayLabel = (categoryId: number): string => {
  const match = categoriesById.value.get(categoryId);
  return match ? `${decodeHtmlEntities(match.name)} (#${match.id})` : `Category #${categoryId}`;
};

const isCategorySelectedForCreate = (categoryId: number): boolean => formCategoryIds.value.includes(String(categoryId));

const toggleCreateCategorySelection = (cat: Category) => {
  const numericId = parsePositiveIntOrNull(cat.id);
  if (numericId === null || isCategoryAlreadyMapped(numericId)) return;
  const idStr = String(numericId);
  if (formCategoryIds.value.includes(idStr)) {
    formCategoryIds.value = formCategoryIds.value.filter((id) => id !== idStr);
  } else {
    formCategoryIds.value = [...formCategoryIds.value, idStr];
    selectedCategorySummariesMap.value.set(numericId, { id: numericId, name: cat.name, slug: cat.slug });
  }
  addCategoriesError.value = null;
};

const removeCreateCategorySelection = (categoryId: number) => {
  formCategoryIds.value = formCategoryIds.value.filter((id) => id !== String(categoryId));
};

const ensureCategoriesFirstPageLoaded = async () => {
  if (!canViewCategories.value) return;
  if (categoryPagination.items.value.length === 0 && !categoryPagination.isLoading.value) {
    await categoryPagination.fetchFirstPage();
  }
};

const toggleCategoryDropdown = async () => {
  if (!canViewCategories.value || isSubmittingCategories.value) return;
  isCategoryDropdownOpen.value = !isCategoryDropdownOpen.value;
  if (isCategoryDropdownOpen.value) {
    await ensureCategoriesFirstPageLoaded();
    await nextTick();
    categoryDropdownSearchRef.value?.focus();
  }
};

const openAddCategories = async () => {
  formCategoryIds.value = [];
  formIncludeDescendants.value = true;
  categorySearchQuery.value = '';
  selectedCategorySummariesMap.value = new Map();
  addCategoriesError.value = null;
  isAddingCategories.value = true;
  if (!canViewCategories.value) return;
  // Open the picker straight away and focus its search box, so the admin can type immediately.
  isCategoryDropdownOpen.value = true;
  await nextTick();
  categoryDropdownSearchRef.value?.focus();
  await ensureCategoriesFirstPageLoaded();
};

const closeAddCategories = () => {
  isAddingCategories.value = false;
  isCategoryDropdownOpen.value = false;
};

const handleSubmitCategories = async () => {
  if (!canAddMapping.value) {
    addCategoriesError.value = `Access denied. The ${PERM_ADD} permission is required.`;
    return;
  }
  if (formCategoryIds.value.length === 0) {
    addCategoriesError.value = 'Select at least one product category.';
    return;
  }
  if (isSubmittingCategories.value) return;

  isSubmittingCategories.value = true;
  addCategoriesError.value = null;

  try {
    const payload: CreateBuilderStepCategoriesPayload = {
      builder_step: props.step.id,
      categories: formCategoryIds.value.map(Number),
      include_descendants: formIncludeDescendants.value
    };
    const created = await builderService.createBuilderStepCategories(payload);
    toastSuccess(
      created.length === 1
        ? 'Step category mapping created successfully.'
        : `${created.length} step category mappings created successfully.`
    );
    closeAddCategories();
    await fetchMappings();
  } catch (err: unknown) {
    const fallback = 'Failed to create step category mappings.';
    addCategoriesError.value = extractErrorMessage(err, fallback);
    handleApiError(err, fallback);
  } finally {
    isSubmittingCategories.value = false;
  }
};

// ==========================================
// Include-descendants inline toggle (the one supported "edit")
// ==========================================

const togglingMappingId = ref<number | null>(null);

const handleToggleIncludeDescendants = async (mapping: BuilderStepCategory) => {
  if (!canChangeMapping.value || togglingMappingId.value !== null) return;
  togglingMappingId.value = mapping.id;
  try {
    const updated = await builderService.updateBuilderStepCategory(
      mapping.id,
      { include_descendants: !mapping.include_descendants },
      true
    );
    const idx = mappings.value.findIndex((m) => m.id === mapping.id);
    if (idx !== -1) {
      mappings.value[idx] = { ...mappings.value[idx], ...updated };
    }
    toastSuccess('Step category mapping updated successfully.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to update step category mapping.');
  } finally {
    togglingMappingId.value = null;
  }
};

// ==========================================
// Active / inactive toggle (an inactive mapping contributes no products)
// ==========================================

const togglingActiveMappingId = ref<number | null>(null);

const handleToggleMappingActive = async (mapping: BuilderStepCategory) => {
  if (!canChangeMapping.value || togglingActiveMappingId.value !== null) return;
  togglingActiveMappingId.value = mapping.id;
  try {
    const updated = await builderService.updateBuilderStepCategory(
      mapping.id,
      { is_active: !mapping.is_active },
      true
    );
    const idx = mappings.value.findIndex((m) => m.id === mapping.id);
    if (idx !== -1) {
      mappings.value[idx] = { ...mappings.value[idx], ...updated };
    }
    toastSuccess(updated.is_active ? 'Step category mapping activated.' : 'Step category mapping deactivated.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to update step category mapping status.');
  } finally {
    togglingActiveMappingId.value = null;
  }
};

// ==========================================
// Delete confirmation (URL-driven dialog, per-step-namespaced query keys so
// simultaneously expanded step panels never clobber each other's modal state)
// ==========================================

const deleteModalParam = `catDelModal-${props.step.id}`;
const deleteIdParam = `catDelId-${props.step.id}`;

const deleteModalState = useAdminModalState<BuilderStepCategory>({
  modalParam: deleteModalParam,
  idParam: deleteIdParam,
  getItems: async (id) => {
    if (!canDeleteMapping.value) return null;
    return mappings.value.find((m) => m.id === Number(id)) ?? null;
  },
  onResolveError: () => {
    deleteModalState.closeModal({ replace: true });
  }
});

const isDeleteOpen = computed(
  () => deleteModalState.isDelete.value && canDeleteMapping.value && !!deleteModalState.activeEntity.value
);

const deleteMappingError = ref<string | null>(null);
const isDeletingMapping = ref(false);

const handleDeleteMapping = async () => {
  const mapping = deleteModalState.activeEntity.value;
  if (!mapping || isDeletingMapping.value) return;

  isDeletingMapping.value = true;
  deleteMappingError.value = null;

  try {
    await builderService.deleteBuilderStepCategory(mapping.id);
    toastSuccess('Step category mapping deleted successfully.');
    await deleteModalState.closeModal();
    await fetchMappings();
  } catch (err: unknown) {
    const message = extractErrorMessage(err, 'Failed to delete step category mapping.');
    deleteMappingError.value = message;
    handleApiError(err, 'Failed to delete step category mapping.');
  } finally {
    isDeletingMapping.value = false;
  }
};

// ==========================================
// Reordering (always the step's whole, already-loaded mapping list)
// ==========================================

interface MappingOrderSnapshotItem {
  id: number;
  display_order: number;
}

const initialMappingsSnapshot = ref<MappingOrderSnapshotItem[]>([]);
const draggedMappingId = ref<number | null>(null);
const dragOverMappingId = ref<number | null>(null);
const isSavingOrder = ref(false);

const canReorderMappings = computed(() => canChangeMapping.value && mappings.value.length >= 2);

const hasUnsavedOrderChanges = computed(() => {
  if (!canReorderMappings.value) return false;
  if (initialMappingsSnapshot.value.length === 0 || mappings.value.length !== initialMappingsSnapshot.value.length) {
    return false;
  }
  return mappings.value.some((m, idx) => m.id !== initialMappingsSnapshot.value[idx]?.id);
});

const applyLocalReorder = (fromIndex: number, toIndex: number) => {
  if (!canReorderMappings.value || isSavingOrder.value) return;
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= mappings.value.length || toIndex >= mappings.value.length) return;
  if (fromIndex === toIndex) return;

  const list = [...mappings.value];
  const [moved] = list.splice(fromIndex, 1);
  if (!moved) return;
  list.splice(toIndex, 0, moved);
  mappings.value = list.map((item, idx) => ({ ...item, display_order: idx + 1 }));
};

const moveMappingUp = (index: number) => applyLocalReorder(index, index - 1);
const moveMappingDown = (index: number) => applyLocalReorder(index, index + 1);

const handleDragStart = (event: DragEvent, item: BuilderStepCategory) => {
  if (!canReorderMappings.value || isSavingOrder.value) return;
  draggedMappingId.value = item.id;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(item.id));
  }
};

const handleDragOver = (event: DragEvent, targetItem: BuilderStepCategory) => {
  event.preventDefault();
  if (!canReorderMappings.value || isSavingOrder.value) return;
  if (draggedMappingId.value !== null && draggedMappingId.value !== targetItem.id) {
    dragOverMappingId.value = targetItem.id;
  }
};

const handleDragLeave = (_event: DragEvent, targetItem: BuilderStepCategory) => {
  if (dragOverMappingId.value === targetItem.id) {
    dragOverMappingId.value = null;
  }
};

const handleDrop = (event: DragEvent, targetItem: BuilderStepCategory) => {
  event.preventDefault();
  if (!canReorderMappings.value || isSavingOrder.value) return;
  if (draggedMappingId.value === null || draggedMappingId.value === targetItem.id) {
    draggedMappingId.value = null;
    dragOverMappingId.value = null;
    return;
  }
  const srcIndex = mappings.value.findIndex((m) => m.id === draggedMappingId.value);
  const tgtIndex = mappings.value.findIndex((m) => m.id === targetItem.id);
  if (srcIndex !== -1 && tgtIndex !== -1) {
    applyLocalReorder(srcIndex, tgtIndex);
  }
  draggedMappingId.value = null;
  dragOverMappingId.value = null;
};

const handleDragEnd = () => {
  draggedMappingId.value = null;
  dragOverMappingId.value = null;
};

const handleDiscardOrder = () => {
  if (!initialMappingsSnapshot.value.length || isSavingOrder.value) return;
  const map = new Map(mappings.value.map((m) => [m.id, m]));
  const restored: BuilderStepCategory[] = [];
  for (const snap of initialMappingsSnapshot.value) {
    const existing = map.get(snap.id);
    if (existing) {
      restored.push({ ...existing, display_order: snap.display_order });
    }
  }
  mappings.value = restored;
  toastSuccess('Mapping order changes discarded.');
};

const handleSaveOrder = async () => {
  if (!canReorderMappings.value || !hasUnsavedOrderChanges.value || isSavingOrder.value) return;

  let firstChangedIdx = -1;
  let lastChangedIdx = -1;
  for (let i = 0; i < mappings.value.length; i++) {
    const item = mappings.value[i];
    const snap = initialMappingsSnapshot.value[i];
    if (!item) continue;
    if (!snap || item.id !== snap.id || snap.display_order !== i + 1) {
      if (firstChangedIdx === -1) firstChangedIdx = i;
      lastChangedIdx = i;
    }
  }
  if (firstChangedIdx === -1) return;

  isSavingOrder.value = true;
  try {
    for (let i = firstChangedIdx; i <= lastChangedIdx; i++) {
      const target = mappings.value[i];
      if (!target) continue;
      await builderService.reorderBuilderStepCategory(target.id, { display_order: i + 1 });
    }
    toastSuccess('Mapping order saved successfully.');
    await fetchMappings();
  } catch (err: unknown) {
    handleApiError(err, 'Failed to save mapping order.');
    await fetchMappings();
  } finally {
    isSavingOrder.value = false;
  }
};

const getRowAttrs = (item: BuilderStepCategory) => {
  if (!canReorderMappings.value || isSavingOrder.value) return {};
  return {
    draggable: true,
    onDragstart: (e: DragEvent) => handleDragStart(e, item),
    onDragover: (e: DragEvent) => handleDragOver(e, item),
    onDragleave: (e: DragEvent) => handleDragLeave(e, item),
    onDrop: (e: DragEvent) => handleDrop(e, item),
    onDragend: handleDragEnd
  };
};

const getRowClass = (item: BuilderStepCategory) => {
  if (draggedMappingId.value === item.id) return 'opacity-40 bg-muted/60 dark:bg-muted/40';
  if (dragOverMappingId.value === item.id) return 'border-t-2 border-primary bg-primary/5 dark:bg-primary/10';
  return '';
};

const onDocumentClick = (event: MouseEvent) => {
  const target = event.target as Node | null;
  // A detached target was removed by the click itself (e.g. the "Add Categories" button that
  // opens the picker), so it is not an outside click.
  if (!target?.isConnected) return;
  if (isCategoryDropdownOpen.value && categoryDropdownContainerRef.value && !categoryDropdownContainerRef.value.contains(target)) {
    isCategoryDropdownOpen.value = false;
  }
};

onMounted(() => {
  if (typeof window !== 'undefined') {
    document.addEventListener('click', onDocumentClick);
  }
});

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    document.removeEventListener('click', onDocumentClick);
  }
});
</script>

<template>
  <div class="pl-4 sm:pl-6 pb-3 pt-1 space-y-3 border-l-2 border-border ml-4">
    <!-- Permission Denied -->
    <div v-if="!canViewMappings" class="flex items-center gap-2 text-[11px] text-muted-foreground py-2">
      <ShieldAlert class="w-3.5 h-3.5" />
      <span>You do not have the <code class="font-mono text-foreground">{{ PERM_VIEW }}</code> permission to view this step's category mappings.</span>
    </div>

    <template v-else>
      <!-- Loading -->
      <div v-if="isLoadingMappings" class="flex items-center gap-2 text-xs text-muted-foreground py-3">
        <Loader2 class="w-3.5 h-3.5 animate-spin" />
        <span>Loading category mappings...</span>
      </div>

      <!-- Error -->
      <div v-else-if="mappingsError" class="flex items-center justify-between gap-3 p-2.5 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-xs">
        <span>{{ mappingsError }}</span>
        <UiButton variant="outline" class="h-7 px-2.5 rounded-lg text-[11px] font-bold shrink-0" @click="fetchMappings">
          Retry
        </UiButton>
      </div>

      <template v-else>
        <!-- Unsaved Reorder Banner -->
        <div
          v-if="hasUnsavedOrderChanges"
          class="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg flex flex-wrap items-center justify-between gap-2 text-amber-800 dark:text-amber-300"
        >
          <div class="flex items-center gap-2">
            <AlertCircle class="w-3.5 h-3.5 shrink-0" />
            <span class="text-[11px] font-bold">Unsaved category order changes.</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <UiButton type="button" variant="outline" size="sm" class="h-7 px-2.5 text-[11px] font-bold" :disabled="isSavingOrder" @click="handleDiscardOrder">
              <RotateCcw class="w-3 h-3 mr-1" />Discard
            </UiButton>
            <UiButton type="button" size="sm" class="h-7 px-2.5 text-[11px] font-bold bg-amber-600 hover:bg-amber-700 text-white" :disabled="isSavingOrder" @click="handleSaveOrder">
              <Loader2 v-if="isSavingOrder" class="w-3 h-3 mr-1 animate-spin" />
              <Save v-else class="w-3 h-3 mr-1" />
              {{ isSavingOrder ? 'Saving...' : 'Save Order' }}
            </UiButton>
          </div>
        </div>

        <!-- Mappings List -->
        <div v-if="mappings.length" class="space-y-1">
          <div
            v-for="(mapping, index) in mappings"
            :key="mapping.id"
            v-bind="getRowAttrs(mapping)"
            :class="cn('flex items-center gap-2 px-2.5 py-2 rounded-lg border border-border/70 bg-card transition-colors', !mapping.is_active && 'opacity-60', getRowClass(mapping))"
          >
            <template v-if="canReorderMappings">
              <span class="p-0.5 text-muted-foreground cursor-grab active:cursor-grabbing" title="Drag to reorder">
                <GripVertical class="w-3.5 h-3.5" />
              </span>
              <div class="flex flex-col gap-0.5 shrink-0">
                <button type="button" class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 cursor-pointer" :disabled="index === 0 || isSavingOrder" title="Move up" aria-label="Move mapping up" @click.stop="moveMappingUp(index)">
                  <ArrowUp class="w-3 h-3" />
                </button>
                <button type="button" class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 cursor-pointer" :disabled="index === mappings.length - 1 || isSavingOrder" title="Move down" aria-label="Move mapping down" @click.stop="moveMappingDown(index)">
                  <ArrowDown class="w-3 h-3" />
                </button>
              </div>
            </template>

            <div class="min-w-0 flex-1">
              <p class="text-xs font-semibold text-foreground truncate">{{ decodeHtmlEntities(mapping.category?.name || `Category #${mapping.category?.id}`) }}</p>
              <p class="text-[10px] font-mono text-muted-foreground truncate">#{{ mapping.category?.id }} · {{ mapping.category?.slug }}</p>
            </div>

            <button
              v-if="canChangeMapping"
              type="button"
              :disabled="togglingMappingId !== null"
              class="shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md border transition-colors cursor-pointer disabled:opacity-50"
              :class="mapping.include_descendants ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted'"
              title="Toggle: include descendant categories"
              @click="handleToggleIncludeDescendants(mapping)"
            >
              <Loader2 v-if="togglingMappingId === mapping.id" class="w-3 h-3 animate-spin" />
              <span v-else>{{ mapping.include_descendants ? 'Incl. Descendants' : 'This Category Only' }}</span>
            </button>
            <span v-else class="shrink-0 text-[10px] font-semibold text-muted-foreground">
              {{ mapping.include_descendants ? 'Incl. Descendants' : 'This Category Only' }}
            </span>

            <button
              v-if="canChangeMapping"
              type="button"
              role="switch"
              :aria-checked="mapping.is_active"
              :disabled="togglingActiveMappingId !== null"
              class="shrink-0 inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 hover:bg-muted/60 transition-colors cursor-pointer disabled:opacity-60"
              :title="mapping.is_active ? 'Deactivate mapping' : 'Activate mapping'"
              @click="handleToggleMappingActive(mapping)"
            >
              <span :class="cn('relative inline-flex h-4 w-7 shrink-0 rounded-full border border-border transition-colors', mapping.is_active ? 'bg-primary' : 'bg-muted')">
                <span :class="cn('absolute top-0.5 h-3 w-3 rounded-full bg-background shadow transition-transform', mapping.is_active ? 'translate-x-[13px]' : 'translate-x-0.5')" />
              </span>
              <Loader2 v-if="togglingActiveMappingId === mapping.id" class="w-3 h-3 animate-spin text-muted-foreground" />
              <span v-else class="text-[10px] font-semibold" :class="mapping.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'">
                {{ mapping.is_active ? 'Active' : 'Inactive' }}
              </span>
            </button>
            <span v-else class="shrink-0 text-[10px] font-semibold" :class="mapping.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'">
              {{ mapping.is_active ? 'Active' : 'Inactive' }}
            </span>

            <NuxtLink
              v-if="canViewMappings"
              :to="{ path: '/admin/system-builder/step-categories', query: { modal: 'view', id: mapping.id } }"
              class="shrink-0 p-1 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
              title="View mapping"
              aria-label="View mapping"
            >
              <Eye class="w-3.5 h-3.5" />
            </NuxtLink>
            <NuxtLink
              v-if="canChangeMapping"
              :to="{ path: '/admin/system-builder/step-categories', query: { modal: 'edit', id: mapping.id } }"
              class="shrink-0 p-1 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
              title="Edit mapping"
              aria-label="Edit mapping"
            >
              <Pencil class="w-3.5 h-3.5" />
            </NuxtLink>
            <button
              v-if="canDeleteMapping"
              type="button"
              class="shrink-0 p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
              title="Delete mapping"
              aria-label="Delete mapping"
              @click="deleteModalState.openDelete(mapping.id)"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <p v-else class="text-[11px] text-muted-foreground italic py-1.5">
          No product categories mapped to this step yet.
        </p>

        <!-- Add Categories (inline, not a dialog) -->
        <div v-if="!isAddingCategories">
          <UiButton
            v-if="canAddMapping"
            type="button"
            variant="outline"
            class="h-8 px-3 rounded-lg text-[11px] font-bold gap-1.5"
            @click="openAddCategories"
          >
            <Plus class="w-3.5 h-3.5" />
            Add Categories
          </UiButton>
        </div>

        <form v-else class="p-3 border border-border rounded-lg bg-muted/20 space-y-2.5" @submit.prevent="handleSubmitCategories">
          <div v-if="addCategoriesError" class="p-2 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-[11px] font-semibold">
            {{ addCategoriesError }}
          </div>

          <div v-if="canViewCategories" ref="categoryDropdownContainerRef" class="space-y-2">
            <button
              type="button"
              class="w-full h-9 px-3 bg-background border border-input rounded-lg text-xs font-medium text-left flex items-center justify-between gap-2 cursor-pointer"
              :disabled="isSubmittingCategories"
              @click="toggleCategoryDropdown"
            >
              <span :class="formCategoryIds.length ? 'text-foreground truncate' : 'text-muted-foreground'">
                {{ formCategoryIds.length ? `${formCategoryIds.length} ${formCategoryIds.length === 1 ? 'category' : 'categories'} selected` : 'Select one or more product categories...' }}
              </span>
              <ChevronDown :class="['w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform', isCategoryDropdownOpen && 'rotate-180']" />
            </button>

            <!-- In normal flow (not absolute): the step card in BuilderStepsAccordion is
                 overflow-hidden, which clipped an absolute panel to ~one row. -->
            <div v-if="isCategoryDropdownOpen" class="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
              <div class="p-2 border-b border-border bg-muted/20">
                <div class="relative">
                  <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input ref="categoryDropdownSearchRef" v-model="categorySearchQuery" type="text" placeholder="Search product categories..." class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20" />
                </div>
              </div>
              <div class="max-h-80 overflow-y-auto p-1.5 space-y-0.5">
                <button
                  v-for="cat in categoryPagination.items.value"
                  :key="cat.id"
                  type="button"
                  :disabled="isCategoryAlreadyMapped(Number(cat.id))"
                  :title="isCategoryAlreadyMapped(Number(cat.id)) ? 'Already mapped to this step' : undefined"
                  :class="cn(
                    'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors',
                    isCategoryAlreadyMapped(Number(cat.id))
                      ? 'opacity-50 cursor-not-allowed text-muted-foreground'
                      : isCategorySelectedForCreate(Number(cat.id))
                        ? 'bg-primary/10 text-primary font-bold cursor-pointer'
                        : 'text-foreground hover:bg-muted cursor-pointer'
                  )"
                  @click="toggleCreateCategorySelection(cat)"
                >
                  <div class="min-w-0 flex items-center gap-2">
                    <div class="w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0" :class="isCategorySelectedForCreate(Number(cat.id)) ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background'">
                      <Check v-if="isCategorySelectedForCreate(Number(cat.id))" class="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                    <div class="min-w-0">
                      <p class="font-semibold truncate">{{ decodeHtmlEntities(cat.name) }}</p>
                      <p class="text-[10px] font-mono text-muted-foreground truncate">
                        #{{ cat.id }} · {{ cat.slug }}<span v-if="isCategoryAlreadyMapped(Number(cat.id))"> · Already mapped</span>
                      </p>
                    </div>
                  </div>
                </button>
                <div v-if="categoryPagination.isLoading.value && categoryPagination.items.value.length === 0" class="py-3 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" /><span>Loading categories...</span>
                </div>
                <div v-else-if="categoryPagination.items.value.length === 0 && !categoryPagination.isLoading.value" class="py-3 text-center text-xs text-muted-foreground">
                  No product categories found.
                </div>
                <UiInfiniteScroll
                  :has-more="categoryPagination.hasMore.value"
                  :is-loading="categoryPagination.isFetchingNextPage.value"
                  :error="categoryPagination.error.value"
                  end-text="All categories loaded"
                  @load-more="categoryPagination.loadNextPage"
                  @retry="categoryPagination.loadNextPage"
                />
              </div>
            </div>

            <div v-if="formCategoryIds.length" class="flex flex-wrap gap-1.5">
              <span v-for="id in formCategoryIds" :key="id" class="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold">
                <span class="truncate max-w-[160px]">{{ getCategoryDisplayLabel(Number(id)) }}</span>
                <button type="button" class="p-0.5 rounded hover:bg-primary/20 cursor-pointer" :disabled="isSubmittingCategories" title="Remove" aria-label="Remove category" @click="removeCreateCategorySelection(Number(id))">
                  <X class="w-2.5 h-2.5" />
                </button>
              </span>
            </div>
          </div>
          <p v-else class="text-[11px] text-muted-foreground">
            Adding categories requires the <code class="font-mono text-foreground">{{ PERM_VIEW_CATEGORY }}</code> permission to select a product category.
          </p>

          <label class="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border bg-background cursor-pointer">
            <span class="text-[11px] font-semibold text-foreground">Include descendant categories</span>
            <input v-model="formIncludeDescendants" type="checkbox" class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer" :disabled="isSubmittingCategories" />
          </label>

          <div class="flex items-center justify-end gap-2 pt-1">
            <UiButton type="button" variant="outline" class="h-8 px-3 rounded-lg text-[11px] font-bold" :disabled="isSubmittingCategories" @click="closeAddCategories">
              Cancel
            </UiButton>
            <UiButton type="submit" variant="primary" class="h-8 px-3 rounded-lg text-[11px] font-bold gap-1.5" :disabled="isSubmittingCategories || !canViewCategories || formCategoryIds.length === 0">
              <Loader2 v-if="isSubmittingCategories" class="w-3.5 h-3.5 animate-spin" />
              <span>{{ isSubmittingCategories ? 'Saving...' : (formCategoryIds.length > 1 ? `Add ${formCategoryIds.length} Mappings` : 'Add Mapping') }}</span>
            </UiButton>
          </div>
        </form>
      </template>
    </template>

    <!-- Delete Confirmation Modal (URL-driven, per-step-namespaced query keys) -->
    <UiAdminModal :is-open="isDeleteOpen" max-width="max-w-md" :show-close-button="false" @close="deleteModalState.closeModal()">
      <div v-if="deleteModalState.activeEntity.value" class="p-6 space-y-5">
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
          <Trash2 class="w-6 h-6" />
        </div>
        <div>
          <h2 class="text-[18px] font-bold text-foreground">Delete Step Category Mapping</h2>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            Are you sure you want to remove
            <span class="font-bold text-foreground">"{{ decodeHtmlEntities(deleteModalState.activeEntity.value.category?.name || '') }}"</span>
            from this step?
          </p>
          <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
            This performs a <span class="font-semibold text-foreground">soft delete</span> of the mapping between this builder step and product category, without deleting the underlying category itself.
          </p>
        </div>
        <div v-if="deleteMappingError" role="alert" class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive">
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ deleteMappingError }}</p>
        </div>
        <div class="flex items-center justify-end gap-3 pt-1">
          <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" :disabled="isDeletingMapping" @click="deleteModalState.closeModal()">
            Cancel
          </UiButton>
          <UiButton type="button" variant="destructive" class="rounded-xl h-9 px-5 gap-2 font-bold text-xs" :disabled="isDeletingMapping" @click="handleDeleteMapping">
            <Loader2 v-if="isDeletingMapping" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ isDeletingMapping ? 'Deleting...' : 'Delete Mapping' }}</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </div>
</template>
