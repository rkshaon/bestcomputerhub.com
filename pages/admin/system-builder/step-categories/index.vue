<!-- File: /pages/admin/system-builder/step-categories/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import {
  FolderTree,
  Layers,
  Plus,
  RefreshCw,
  Eye,
  Pencil,
  Trash2,
  AlertCircle,
  Loader2,
  X,
  ShieldAlert,
  Clock,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
  ChevronDown,
  Check,
  Search
} from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useCategoryService } from '@/composables/useCategoryService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useToast } from '@/composables/useToast';
import { cn, decodeHtmlEntities, formatDateTime } from '@/utils';
import type {
  BuilderStep,
  BuilderStepCategory,
  BuilderStepCategorySummary,
  BuilderStepCategoryQueryParams,
  CreateBuilderStepCategoriesPayload,
  UpdateBuilderStepCategoryPayload,
  Category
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
  title: 'Step Categories',
  robots: 'noindex, nofollow'
});

const PERM_VIEW = 'system_builder_api.view_builderstepcategory';
const PERM_ADD = 'system_builder_api.add_builderstepcategory';
const PERM_CHANGE = 'system_builder_api.change_builderstepcategory';
const PERM_DELETE = 'system_builder_api.delete_builderstepcategory';
const PERM_VIEW_STEP = 'system_builder_api.view_builderstep';
const PERM_VIEW_CATEGORY = 'category_api.category_view';

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;
type StatusFilter = 'all' | 'active' | 'inactive';

const parsePositiveIntOrNull = (value: unknown): number | null => {
  if (value === undefined || value === null || value === '') return null;
  const raw = String(value).trim();
  if (!/^\d+$/.test(raw)) return null;
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const parsePositiveInt = (value: unknown, fallback: number): number => {
  return parsePositiveIntOrNull(value) ?? fallback;
};

const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};

const parseStatusFilter = (query: Record<string, unknown>): StatusFilter => {
  const raw = query.is_active ?? query.status;
  if (raw === 'true' || raw === 'active') return 'active';
  if (raw === 'false' || raw === 'inactive') return 'inactive';
  return 'all';
};

interface StepCategoryFieldErrors {
  builder_step?: string;
  category?: string;
  categories?: string;
  include_descendants?: string;
  display_order?: string;
}

const STEP_CATEGORY_ERROR_FIELDS: Array<keyof StepCategoryFieldErrors> = [
  'builder_step',
  'category',
  'categories',
  'include_descendants',
  'display_order'
];

const extractStepCategoryFieldErrors = (err: unknown): StepCategoryFieldErrors => {
  const anyErr = err as Record<string, any> | null | undefined;
  const payload =
    anyErr?.data ||
    anyErr?.response?._data ||
    anyErr?.response?.data;

  if (!payload || typeof payload !== 'object') {
    return {};
  }

  const source =
    payload.errors && typeof payload.errors === 'object'
      ? (payload.errors as Record<string, unknown>)
      : (payload as Record<string, unknown>);

  const parsed: StepCategoryFieldErrors = {};
  for (const key of STEP_CATEGORY_ERROR_FIELDS) {
    const val = source[key];
    if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'string' && val[0].trim()) {
      parsed[key] = val[0].trim();
    } else if (typeof val === 'string' && val.trim()) {
      parsed[key] = val.trim();
    }
  }
  return parsed;
};

const builderService = useSystemBuilderService();
const categoryService = useCategoryService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, toastError, handleApiError, extractErrorMessage } = useToast();
const route = useRoute();
const router = useRouter();

// Independent RBAC gates (declared before useAdminModalState to prevent TDZ)
const canViewMappings = computed(() => hasPermission(PERM_VIEW));
const canCreateMapping = computed(() => hasPermission(PERM_ADD));
const canEditMapping = computed(() => hasPermission(PERM_CHANGE));
const canDeleteMapping = computed(() => hasPermission(PERM_DELETE));
const canViewSteps = computed(() => hasPermission(PERM_VIEW_STEP));
const canViewCategories = computed(() => hasPermission(PERM_VIEW_CATEGORY));

// List & filter state synchronized with URL (?step=<id>&is_active=...&page=...&pageSize=...)
const selectedStepId = ref<number | null>(parsePositiveIntOrNull(route.query.step));
const manualStepIdInput = ref<string>(selectedStepId.value !== null ? String(selectedStepId.value) : '');
const manualStepError = ref<string | null>(null);
const statusFilter = ref<StatusFilter>(parseStatusFilter(route.query));
const currentPage = ref<number>(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref<number>(parsePageSize(route.query.pageSize));

const mappings = ref<BuilderStepCategory[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);

// Paginated Parent Builder Step Selector (strictly gated by system_builder_api.view_builderstep)
const stepPagination = useInfinitePagination<BuilderStep>({
  fetcher: async ({ page }) => {
    if (!canViewSteps.value) {
      return { count: 0, next: null, previous: null, results: [] };
    }
    return await builderService.getBuilderSteps({
      page,
      page_size: 10
    });
  },
  pageSize: 10,
  dedupeKey: (s) => String(s.id),
  autoFetch: false
});

const toolbarStepFilterText = ref('');
const modalStepFilterText = ref('');
const isToolbarStepOpen = ref(false);
const isModalStepOpen = ref(false);
const toolbarStepContainerRef = ref<HTMLElement | null>(null);
const modalStepContainerRef = ref<HTMLElement | null>(null);
const toolbarStepSearchRef = ref<HTMLInputElement | null>(null);
const modalStepSearchRef = ref<HTMLInputElement | null>(null);

const stepsById = computed<Map<number, BuilderStep>>(() => {
  const map = new Map<number, BuilderStep>();
  for (const s of stepPagination.items.value) {
    map.set(Number(s.id), s);
  }
  return map;
});

const getStepDisplayLabel = (stepId: number | null | undefined): string => {
  if (stepId === null || stepId === undefined) return '—';
  const match = stepsById.value.get(Number(stepId));
  if (match) {
    return `${decodeHtmlEntities(match.name)} (#${match.id})`;
  }
  return `Step #${stepId}`;
};

const filterLoadedSteps = (queryText: string): BuilderStep[] => {
  const q = queryText.trim().toLowerCase();
  if (!q) return stepPagination.items.value;
  return stepPagination.items.value.filter(
    (s) =>
      decodeHtmlEntities(s.name).toLowerCase().includes(q) ||
      s.slug.toLowerCase().includes(q) ||
      String(s.id) === q
  );
};

const filteredToolbarSteps = computed(() => filterLoadedSteps(toolbarStepFilterText.value));
const filteredModalSteps = computed(() => filterLoadedSteps(modalStepFilterText.value));

const ensureStepsFirstPageLoaded = async () => {
  if (!canViewSteps.value) return;
  if (stepPagination.items.value.length === 0 && !stepPagination.isLoading.value) {
    await stepPagination.fetchFirstPage();
  }
};

const toggleToolbarStepDropdown = async () => {
  if (!canViewSteps.value || hasUnsavedOrderChanges.value || isSavingOrder.value) return;
  isToolbarStepOpen.value = !isToolbarStepOpen.value;
  if (isToolbarStepOpen.value) {
    isModalStepOpen.value = false;
    isModalCategoryOpen.value = false;
    await ensureStepsFirstPageLoaded();
    await nextTick();
    toolbarStepSearchRef.value?.focus();
  }
};

const toggleModalStepDropdown = async () => {
  if (!canViewSteps.value || isSubmitting.value) return;
  isModalStepOpen.value = !isModalStepOpen.value;
  if (isModalStepOpen.value) {
    isToolbarStepOpen.value = false;
    isModalCategoryOpen.value = false;
    await ensureStepsFirstPageLoaded();
    await nextTick();
    modalStepSearchRef.value?.focus();
  }
};

// Paginated Product Category Selector (strictly gated by category_api.category_view)
// Note: useCategoryService().getCategoriesList falls back to mock categories on HTTP errors,
// so checking canViewCategories before invoking it is mandatory.
const categorySearchQuery = ref('');
const isModalCategoryOpen = ref(false);
const modalCategoryContainerRef = ref<HTMLElement | null>(null);
const modalCategorySearchRef = ref<HTMLInputElement | null>(null);
const selectedCategorySummary = ref<BuilderStepCategorySummary | null>(null);
// Create mode only: the categories currently picked for a multi-mapping
// request, plus their summaries (kept around after a search clears the
// loaded page, so a selected chip's label never disappears).
const formCategoryIds = ref<string[]>([]);
const selectedCategorySummariesMap = ref<Map<number, BuilderStepCategorySummary>>(new Map());

const categoryPagination = useInfinitePagination<Category>({
  fetcher: async ({ page, search }) => {
    if (!canViewCategories.value) {
      return { count: 0, next: null, previous: null, results: [] };
    }
    return await categoryService.getCategoriesList({
      page,
      page_size: 10,
      search
    });
  },
  search: categorySearchQuery,
  pageSize: 10,
  dedupeKey: (c) => String(c.id),
  autoFetch: false
});

const categoriesById = computed<Map<number, BuilderStepCategorySummary>>(() => {
  const map = new Map<number, BuilderStepCategorySummary>();
  if (selectedCategorySummary.value) {
    map.set(Number(selectedCategorySummary.value.id), selectedCategorySummary.value);
  }
  for (const row of mappings.value) {
    if (row.category?.id) {
      map.set(Number(row.category.id), row.category);
    }
  }
  const active = modalState.activeEntity.value;
  if (active?.category?.id) {
    map.set(Number(active.category.id), active.category);
  }
  for (const cat of categoryPagination.items.value) {
    const idNum = parsePositiveIntOrNull(cat.id);
    if (idNum !== null) {
      map.set(idNum, {
        id: idNum,
        name: cat.name,
        slug: cat.slug
      });
    }
  }
  for (const [id, summary] of selectedCategorySummariesMap.value) {
    map.set(id, summary);
  }
  return map;
});

const getCategoryDisplayLabel = (categoryId: number | null | undefined): string => {
  if (categoryId === null || categoryId === undefined) return '—';
  const match = categoriesById.value.get(Number(categoryId));
  if (match) {
    return `${decodeHtmlEntities(match.name)} (#${match.id})`;
  }
  return `Category #${categoryId}`;
};

const ensureCategoriesFirstPageLoaded = async () => {
  if (!canViewCategories.value) return;
  if (categoryPagination.items.value.length === 0 && !categoryPagination.isLoading.value) {
    await categoryPagination.fetchFirstPage();
  }
};

const toggleModalCategoryDropdown = async () => {
  if (!canViewCategories.value || isSubmitting.value) return;
  isModalCategoryOpen.value = !isModalCategoryOpen.value;
  if (isModalCategoryOpen.value) {
    isToolbarStepOpen.value = false;
    isModalStepOpen.value = false;
    await ensureCategoriesFirstPageLoaded();
    await nextTick();
    modalCategorySearchRef.value?.focus();
  }
};

// Reordering state (safe sibling-step sequence guards)
interface CategoryOrderSnapshotItem {
  id: number;
  display_order: number;
}

const initialMappingsSnapshot = ref<CategoryOrderSnapshotItem[]>([]);
const draggedMappingId = ref<number | null>(null);
const dragOverMappingId = ref<number | null>(null);
const isSavingOrder = ref(false);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const canReorderMappings = computed(() => {
  if (!canEditMapping.value) return false;
  if (selectedStepId.value === null) return false;
  if (statusFilter.value !== 'all') return false;
  if (currentPage.value !== 1) return false;
  if (totalPages.value > 1) return false;
  if (mappings.value.length < 2) return false;
  if (mappings.value.length !== totalCount.value) return false;
  return true;
});

const hasUnsavedOrderChanges = computed(() => {
  if (!canReorderMappings.value) return false;
  if (
    initialMappingsSnapshot.value.length === 0 ||
    mappings.value.length !== initialMappingsSnapshot.value.length
  ) {
    return false;
  }
  return mappings.value.some((item, idx) => item.id !== initialMappingsSnapshot.value[idx]?.id);
});

const reorderDisabledReason = computed<string | null>(() => {
  if (!canEditMapping.value || selectedStepId.value === null || totalCount.value <= 1) return null;
  if (canReorderMappings.value) return null;
  if (statusFilter.value !== 'all') {
    return 'Clear the active/inactive status filter to safely reorder all category mappings for this step.';
  }
  if (currentPage.value !== 1 || totalPages.value > 1 || mappings.value.length !== totalCount.value) {
    return 'Reordering is disabled while step categories span multiple pages so an incomplete sequence is never saved.';
  }
  return null;
});

const suggestedAllInOnePageSize = computed<number | null>(() => {
  if (totalCount.value <= 1 || totalCount.value > 1000) return null;
  return ALLOWED_PAGE_SIZES.find((size) => size >= totalCount.value) ?? null;
});

const handleShowAllForReorder = () => {
  if (hasUnsavedOrderChanges.value || isSavingOrder.value) return;
  const targetSize = suggestedAllInOnePageSize.value;
  if (!targetSize) return;
  itemsPerPage.value = targetSize;
  currentPage.value = 1;
};

// URL-driven modal state (Step Categories use numeric ID endpoints)
const modalState = useAdminModalState<BuilderStepCategory>({
  getItems: async (identifier) => {
    const mappingId = parsePositiveIntOrNull(identifier);
    if (!mappingId) return null;

    const rawMode = route.query.modal ?? route.query.action;
    const mode = typeof rawMode === 'string' ? rawMode.trim() : '';
    if (mode === 'view' && !canViewMappings.value) return null;
    if (mode === 'edit' && !canEditMapping.value) return null;
    if (mode === 'delete' && !canDeleteMapping.value) return null;

    return await builderService.getBuilderStepCategory(mappingId);
  },
  onResolveError: (_identifier, err) => {
    if (err) {
      handleApiError(err, 'Failed to load step category details.');
    }
    modalState.closeModal({ replace: true });
  }
});

// Create / Edit form state
const formBuilderStepId = ref<string>('');
const formCategoryId = ref<string>('');
const formIncludeDescendants = ref(true);
const formDisplayOrder = ref<string>('');
const formError = ref<string | null>(null);
const fieldErrors = ref<StepCategoryFieldErrors>({});
const isSubmitting = ref(false);

// Delete modal state
const deleteError = ref<string | null>(null);
const isDeleting = ref(false);

const canLaunchCreate = computed(
  () =>
    canCreateMapping.value &&
    canViewCategories.value &&
    (selectedStepId.value !== null || canViewSteps.value)
);

const createDisabledReason = computed<string | null>(() => {
  if (!canCreateMapping.value) return null;
  if (!canViewCategories.value) {
    return `${PERM_VIEW_CATEGORY} permission is required to select a product category and create mappings.`;
  }
  if (!canViewSteps.value && selectedStepId.value === null) {
    return 'Enter a valid Builder Step ID first to create a category mapping.';
  }
  return null;
});

const isFormOpen = computed(() => {
  if (modalState.isCreate.value && canCreateMapping.value) return true;
  if (
    modalState.isEdit.value &&
    canEditMapping.value &&
    (!!modalState.activeEntity.value || modalState.isResolving.value)
  ) {
    return true;
  }
  return false;
});

const isViewOpen = computed(
  () =>
    modalState.isView.value &&
    canViewMappings.value &&
    (!!modalState.activeEntity.value || modalState.isResolving.value)
);

const isDeleteOpen = computed(
  () =>
    modalState.isDelete.value &&
    canDeleteMapping.value &&
    (!!modalState.activeEntity.value || modalState.isResolving.value)
);

const resetForm = (entity?: BuilderStepCategory | null) => {
  isModalStepOpen.value = false;
  isModalCategoryOpen.value = false;
  modalStepFilterText.value = '';
  if (canViewCategories.value && categorySearchQuery.value !== '') {
    categorySearchQuery.value = '';
  }

  if (entity) {
    formBuilderStepId.value = String(entity.builder_step);
    formCategoryId.value = entity.category?.id ? String(entity.category.id) : '';
    selectedCategorySummary.value = entity.category ? { ...entity.category } : null;
    formCategoryIds.value = [];
    selectedCategorySummariesMap.value = new Map();
    formIncludeDescendants.value = Boolean(entity.include_descendants);
    formDisplayOrder.value = String(entity.display_order ?? 1);
  } else {
    formBuilderStepId.value = selectedStepId.value !== null ? String(selectedStepId.value) : '';
    formCategoryId.value = '';
    selectedCategorySummary.value = null;
    formCategoryIds.value = [];
    selectedCategorySummariesMap.value = new Map();
    formIncludeDescendants.value = true;
    formDisplayOrder.value = '';
  }

  formError.value = null;
  fieldErrors.value = {};
};

const clearFieldError = (field: keyof StepCategoryFieldErrors) => {
  if (fieldErrors.value[field]) {
    const { [field]: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
  if (formError.value) {
    formError.value = null;
  }
};

// Declared before the immediate watchers below that use it (TDZ).
// Create mode: category IDs already mapped to the step being edited, fetched
// fresh whenever that step changes, so the picker can block re-selecting a
// category the backend would reject as a duplicate mapping.
const existingMappedCategoryIds = ref<Set<number>>(new Set());

const isCategoryAlreadyMapped = (categoryId: number): boolean =>
  existingMappedCategoryIds.value.has(categoryId);

const fetchExistingMappedCategoryIds = async (stepId: number | null) => {
  if (stepId === null || !canViewMappings.value) {
    existingMappedCategoryIds.value = new Set();
    return;
  }
  try {
    const res = await builderService.getBuilderStepCategories({
      builder_step: stepId,
      page_size: 1000
    });
    existingMappedCategoryIds.value = new Set(
      res.results
        .map((m) => parsePositiveIntOrNull(m.category?.id))
        .filter((id): id is number => id !== null)
    );
  } catch {
    existingMappedCategoryIds.value = new Set();
  }
};

const stepIdInputRef = ref<HTMLInputElement | null>(null);
const editCategoryButtonRef = ref<HTMLButtonElement | null>(null);
const displayOrderInputRef = ref<HTMLInputElement | null>(null);

// Opens a picker (which focuses its own search box) after the current click has finished
// dispatching, so the outside-click handler does not immediately close it again.
const openPickerAfterClick = (isOpen: () => boolean, toggle: () => Promise<void>) => {
  setTimeout(() => {
    if (modalState.isCreate.value && !isOpen()) toggle();
  });
};

// Focus the first field the admin still has to fill in once the form modal has rendered.
const focusFirstFormField = async () => {
  if (typeof window === 'undefined') return;
  await nextTick();
  if (modalState.isCreate.value) {
    if (!formBuilderStepId.value) {
      if (canViewSteps.value) {
        openPickerAfterClick(() => isModalStepOpen.value, toggleModalStepDropdown);
      } else {
        stepIdInputRef.value?.focus();
      }
    } else if (canViewCategories.value) {
      openPickerAfterClick(() => isModalCategoryOpen.value, toggleModalCategoryDropdown);
    }
    return;
  }
  if (canViewCategories.value) {
    editCategoryButtonRef.value?.focus();
  } else {
    displayOrderInputRef.value?.focus();
  }
};

watch(
  () => modalState.isCreate.value,
  (isOpen) => {
    if (isOpen) {
      resetForm();
      focusFirstFormField();
      if (canViewSteps.value) {
        ensureStepsFirstPageLoaded();
      }
      if (canViewCategories.value) {
        ensureCategoriesFirstPageLoaded();
      }
      fetchExistingMappedCategoryIds(parsePositiveIntOrNull(formBuilderStepId.value));
    } else {
      existingMappedCategoryIds.value = new Set();
    }
  },
  { immediate: true }
);

// Re-check already-mapped categories whenever the create form's builder
// step changes (paginated picker selection or manual numeric ID entry).
watch(formBuilderStepId, (stepIdStr) => {
  if (!modalState.isCreate.value) return;
  fetchExistingMappedCategoryIds(parsePositiveIntOrNull(stepIdStr));
});

watch(
  [() => modalState.isEdit.value, () => modalState.activeEntity.value],
  ([isEdit, entity]) => {
    if (isEdit && entity) {
      resetForm(entity);
      focusFirstFormField();
      if (canViewSteps.value) {
        ensureStepsFirstPageLoaded();
      }
    }
  },
  { immediate: true }
);

watch(
  () => modalState.isDelete.value,
  (isOpen) => {
    if (isOpen) {
      deleteError.value = null;
    }
  },
  { immediate: true }
);

let fetchEpoch = 0;

const fetchMappings = async () => {
  if (!canViewMappings.value) {
    mappings.value = [];
    initialMappingsSnapshot.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    return;
  }

  // Without view_builderstep permission, require an explicit Builder Step ID context before listing
  if (!canViewSteps.value && selectedStepId.value === null) {
    mappings.value = [];
    initialMappingsSnapshot.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    isLoading.value = false;
    return;
  }

  const currentEpoch = ++fetchEpoch;
  isLoading.value = true;
  errorMsg.value = null;

  try {
    const params: BuilderStepCategoryQueryParams = {
      page: currentPage.value,
      page_size: itemsPerPage.value
    };
    if (selectedStepId.value !== null) {
      params.builder_step = selectedStepId.value;
    }
    if (statusFilter.value === 'active') {
      params.is_active = true;
    } else if (statusFilter.value === 'inactive') {
      params.is_active = false;
    }

    const res = await builderService.getBuilderStepCategories(params);
    if (currentEpoch !== fetchEpoch) return;

    const list = Array.isArray(res.results) ? res.results : [];
    mappings.value = list;
    initialMappingsSnapshot.value = list.map((item) => ({
      id: item.id,
      display_order: item.display_order
    }));
    totalCount.value = Number.isFinite(res.count) ? res.count : 0;
  } catch (err: unknown) {
    if (currentEpoch !== fetchEpoch) return;
    errorMsg.value = extractErrorMessage(err, 'Failed to fetch step categories.');
    mappings.value = [];
    initialMappingsSnapshot.value = [];
    totalCount.value = 0;
  } finally {
    if (currentEpoch === fetchEpoch) {
      isLoading.value = false;
    }
  }
};

const handleSelectToolbarStep = (stepId: number | null) => {
  if (hasUnsavedOrderChanges.value || isSavingOrder.value) return;
  selectedStepId.value = stepId;
  manualStepIdInput.value = stepId !== null ? String(stepId) : '';
  manualStepError.value = null;
  isToolbarStepOpen.value = false;
  toolbarStepFilterText.value = '';
};

const handleApplyManualStepId = () => {
  if (hasUnsavedOrderChanges.value || isSavingOrder.value) return;
  const parsed = parsePositiveIntOrNull(manualStepIdInput.value);
  if (parsed === null) {
    manualStepError.value = 'Enter a valid positive numeric Builder Step ID.';
    return;
  }
  manualStepError.value = null;
  selectedStepId.value = parsed;
};

const handleClearManualStepId = () => {
  if (hasUnsavedOrderChanges.value || isSavingOrder.value) return;
  manualStepIdInput.value = '';
  manualStepError.value = null;
  selectedStepId.value = null;
};

const handleSelectModalStep = (stepId: number) => {
  formBuilderStepId.value = String(stepId);
  clearFieldError('builder_step');
  isModalStepOpen.value = false;
  modalStepFilterText.value = '';
  // Step chosen: continue with the category picker.
  if (canViewCategories.value) {
    openPickerAfterClick(() => isModalCategoryOpen.value, toggleModalCategoryDropdown);
  }
};

const handleSelectModalCategory = (cat: Category) => {
  const numericId = parsePositiveIntOrNull(cat.id);
  if (numericId === null) return;
  formCategoryId.value = String(numericId);
  selectedCategorySummary.value = {
    id: numericId,
    name: cat.name,
    slug: cat.slug
  };
  clearFieldError('category');
  isModalCategoryOpen.value = false;
};

// Create mode: multi-select toggling. The dropdown stays open so several
// categories can be picked in one pass; chips below it show the selection.
const isCategorySelectedForCreate = (categoryId: number): boolean =>
  formCategoryIds.value.includes(String(categoryId));

const toggleCreateCategorySelection = (cat: Category) => {
  const numericId = parsePositiveIntOrNull(cat.id);
  if (numericId === null) return;
  if (isCategoryAlreadyMapped(numericId)) return;
  const idStr = String(numericId);

  if (formCategoryIds.value.includes(idStr)) {
    formCategoryIds.value = formCategoryIds.value.filter((id) => id !== idStr);
  } else {
    formCategoryIds.value = [...formCategoryIds.value, idStr];
    selectedCategorySummariesMap.value.set(numericId, {
      id: numericId,
      name: cat.name,
      slug: cat.slug
    });
  }
  clearFieldError('categories');
};

const removeCreateCategorySelection = (categoryId: number) => {
  formCategoryIds.value = formCategoryIds.value.filter(
    (id) => id !== String(categoryId)
  );
};

const parseOptionalNonNegativeInt = (
  raw: string
): { valid: boolean; provided: boolean; value?: number } => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, provided: false };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, provided: true };
  }
  const num = parseInt(trimmed, 10);
  if (!Number.isSafeInteger(num) || num < 0) {
    return { valid: false, provided: true };
  }
  return { valid: true, provided: true, value: num };
};

const handleSubmit = async () => {
  const isEditing = modalState.isEdit.value;
  const editingEntity = isEditing ? modalState.activeEntity.value : null;
  const requiredPermission = isEditing ? PERM_CHANGE : PERM_ADD;

  if (!hasPermission(requiredPermission)) {
    formError.value = `Access denied. The ${requiredPermission} permission is required.`;
    return;
  }

  if (!isEditing && !canViewCategories.value) {
    formError.value = `Access denied. The ${PERM_VIEW_CATEGORY} permission is required to select a product category.`;
    return;
  }

  if (isEditing && !editingEntity) {
    formError.value = 'No step category mapping selected for editing.';
    return;
  }

  const parsedStepId = isEditing
    ? editingEntity!.builder_step
    : parsePositiveIntOrNull(formBuilderStepId.value);
  const parsedCategoryId = parsePositiveIntOrNull(formCategoryId.value);
  const parsedOrder = parseOptionalNonNegativeInt(formDisplayOrder.value);

  const nextFieldErrors: StepCategoryFieldErrors = {};

  if (!isEditing && !parsedStepId) {
    nextFieldErrors.builder_step = 'A valid Builder Step is required.';
  }
  if (isEditing) {
    if (canViewCategories.value && !parsedCategoryId) {
      nextFieldErrors.category = 'A valid Product Category is required.';
    }
    if (!parsedOrder.valid) {
      nextFieldErrors.display_order = 'Display order must be a whole number (0 or greater).';
    }
  } else if (formCategoryIds.value.length === 0) {
    nextFieldErrors.categories = 'Select at least one product category.';
  }

  if (Object.keys(nextFieldErrors).length > 0) {
    fieldErrors.value = nextFieldErrors;
    formError.value =
      nextFieldErrors.builder_step ||
      nextFieldErrors.category ||
      nextFieldErrors.categories ||
      nextFieldErrors.display_order ||
      'Please correct the highlighted fields.';
    return;
  }

  if (isSubmitting.value) return;
  isSubmitting.value = true;
  formError.value = null;
  fieldErrors.value = {};

  const fallback = isEditing
    ? 'Failed to update step category mapping.'
    : 'Failed to create step category mapping.';

  try {
    if (isEditing && editingEntity) {
      const payload: UpdateBuilderStepCategoryPayload = {
        include_descendants: formIncludeDescendants.value
      };
      if (canViewCategories.value && parsedCategoryId !== null) {
        payload.category = parsedCategoryId;
      }
      if (parsedOrder.provided && parsedOrder.value !== undefined) {
        payload.display_order = parsedOrder.value;
      }

      await builderService.updateBuilderStepCategory(editingEntity.id, payload, true);
      toastSuccess('Step category mapping updated successfully.');
    } else {
      const payload: CreateBuilderStepCategoriesPayload = {
        builder_step: parsedStepId!,
        categories: formCategoryIds.value.map(Number),
        include_descendants: formIncludeDescendants.value
      };

      const created = await builderService.createBuilderStepCategories(payload);
      toastSuccess(
        created.length === 1
          ? 'Step category mapping created successfully.'
          : `${created.length} step category mappings created successfully.`
      );
    }

    await modalState.closeModal();
    await fetchMappings();
  } catch (err: unknown) {
    fieldErrors.value = extractStepCategoryFieldErrors(err);
    formError.value = extractErrorMessage(err, fallback);
    handleApiError(err, fallback);
  } finally {
    isSubmitting.value = false;
  }
};

const handleDelete = async () => {
  if (!hasPermission(PERM_DELETE)) {
    deleteError.value = `Access denied. The ${PERM_DELETE} permission is required to delete a step category mapping.`;
    return;
  }

  const mapping = modalState.activeEntity.value;
  if (!mapping || isDeleting.value) return;

  isDeleting.value = true;
  deleteError.value = null;

  try {
    await builderService.deleteBuilderStepCategory(mapping.id);
    toastSuccess('Step category mapping deleted successfully.');
    deleteError.value = null;
    await modalState.closeModal();

    if (mappings.value.length === 1 && currentPage.value > 1) {
      currentPage.value -= 1;
    } else {
      await fetchMappings();
    }
  } catch (err: unknown) {
    const message = extractErrorMessage(err, 'Failed to delete step category mapping.');
    deleteError.value = message;
    handleApiError(err, 'Failed to delete step category mapping.');
  } finally {
    isDeleting.value = false;
  }
};

// Drag & drop + accessible Up/Down Reordering handlers
// Active / inactive toggle (an inactive mapping contributes no products)
const togglingActiveMappingId = ref<number | null>(null);

const handleToggleMappingActive = async (mapping: BuilderStepCategory) => {
  if (!canEditMapping.value || togglingActiveMappingId.value !== null || isSavingOrder.value) return;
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
    if (modalState.activeEntity.value?.id === mapping.id) {
      modalState.activeEntity.value = { ...modalState.activeEntity.value, ...updated };
    }
    toastSuccess(updated.is_active ? 'Step category mapping activated.' : 'Step category mapping deactivated.');
    if (statusFilter.value !== 'all') {
      await fetchMappings();
    }
  } catch (err: unknown) {
    handleApiError(err, 'Failed to update step category mapping status.');
  } finally {
    togglingActiveMappingId.value = null;
  }
};

const applyLocalMappingReorder = (fromIndex: number, toIndex: number) => {
  if (!canReorderMappings.value || isSavingOrder.value) return;
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= mappings.value.length ||
    toIndex >= mappings.value.length
  ) {
    return;
  }
  if (fromIndex === toIndex) return;

  const list = [...mappings.value];
  const [moved] = list.splice(fromIndex, 1);
  if (!moved) return;

  list.splice(toIndex, 0, moved);
  mappings.value = list.map((item, idx) => ({
    ...item,
    display_order: idx + 1
  }));
};

const moveMappingUp = (index: number) => {
  applyLocalMappingReorder(index, index - 1);
};

const moveMappingDown = (index: number) => {
  applyLocalMappingReorder(index, index + 1);
};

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
    applyLocalMappingReorder(srcIndex, tgtIndex);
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
      restored.push({
        ...existing,
        display_order: snap.display_order
      });
    }
  }

  for (const item of mappings.value) {
    if (!initialMappingsSnapshot.value.some((snap) => snap.id === item.id)) {
      restored.push(item);
    }
  }

  mappings.value = restored;
  toastSuccess('Category display order changes discarded.');
};

const handleSaveOrder = async () => {
  if (!canReorderMappings.value || !hasUnsavedOrderChanges.value || isSavingOrder.value) return;

  if (!canEditMapping.value) {
    toastError('You do not have permission to reorder step categories.');
    return;
  }

  // Defensive sibling-step integrity check
  const activeStep = selectedStepId.value;
  if (activeStep === null || mappings.value.some((m) => Number(m.builder_step) !== activeStep)) {
    toastError('Categories can only be reordered within a single Builder Step.');
    await fetchMappings();
    return;
  }

  let firstChangedIdx = -1;
  let lastChangedIdx = -1;
  for (let i = 0; i < mappings.value.length; i++) {
    const item = mappings.value[i];
    const snap = initialMappingsSnapshot.value[i];
    if (!item) continue;
    const isChanged = !snap || item.id !== snap.id || snap.display_order !== i + 1;
    if (isChanged) {
      if (firstChangedIdx === -1) firstChangedIdx = i;
      lastChangedIdx = i;
    }
  }

  if (firstChangedIdx === -1) return;

  isSavingOrder.value = true;
  try {
    for (let i = firstChangedIdx; i <= lastChangedIdx; i++) {
      const targetItem = mappings.value[i];
      if (!targetItem) continue;
      await builderService.reorderBuilderStepCategory(targetItem.id, { display_order: i + 1 });
    }
    toastSuccess('Step category order saved successfully.');
    await fetchMappings();
  } catch (err: unknown) {
    handleApiError(err, 'Failed to save step category order.');
    await fetchMappings();
  } finally {
    isSavingOrder.value = false;
  }
};

const getRowAttrs = (item: BuilderStepCategory) => {
  if (!canReorderMappings.value || isSavingOrder.value) {
    return {};
  }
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
  if (draggedMappingId.value !== null && draggedMappingId.value === item.id) {
    return 'opacity-40 bg-muted/60 dark:bg-muted/40';
  }
  if (dragOverMappingId.value !== null && dragOverMappingId.value === item.id) {
    return 'border-t-2 border-primary bg-primary/5 dark:bg-primary/10';
  }
  return '';
};

// Synchronize filters, pagination, and route query cleanly
let isHydratingFromRoute = false;

watch([selectedStepId, statusFilter, itemsPerPage], () => {
  if (isHydratingFromRoute) return;
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    fetchMappings();
  }
});

watch(currentPage, () => {
  if (isHydratingFromRoute) return;
  fetchMappings();
});

watch([selectedStepId, statusFilter, currentPage, itemsPerPage], () => {
  const query: Record<string, string | string[] | undefined> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') {
      query[key] = value;
    }
  }

  const nextStepStr = selectedStepId.value !== null ? String(selectedStepId.value) : undefined;
  const nextIsActiveStr =
    statusFilter.value === 'active' ? 'true' : statusFilter.value === 'inactive' ? 'false' : undefined;
  const nextPageStr = currentPage.value !== 1 ? String(currentPage.value) : undefined;
  const nextPageSizeStr = itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined;

  if (
    query.step === nextStepStr &&
    query.is_active === nextIsActiveStr &&
    query.status === undefined &&
    query.page === nextPageStr &&
    query.pageSize === nextPageSizeStr
  ) {
    return;
  }

  if (nextStepStr) query.step = nextStepStr;
  else delete query.step;

  if (nextIsActiveStr) query.is_active = nextIsActiveStr;
  else delete query.is_active;
  delete query.status;

  if (nextPageStr) query.page = nextPageStr;
  else delete query.page;

  if (nextPageSizeStr) query.pageSize = nextPageSizeStr;
  else delete query.pageSize;

  router.replace({ query });
});

watch(
  () => route.query,
  (q) => {
    const nextStep = parsePositiveIntOrNull(q.step);
    const nextStatus = parseStatusFilter(q);
    const nextPage = parsePositiveInt(q.page, 1);
    const nextPageSize = parsePageSize(q.pageSize);

    const changed =
      selectedStepId.value !== nextStep ||
      statusFilter.value !== nextStatus ||
      currentPage.value !== nextPage ||
      itemsPerPage.value !== nextPageSize;

    if (!changed) return;

    isHydratingFromRoute = true;
    selectedStepId.value = nextStep;
    manualStepIdInput.value = nextStep !== null ? String(nextStep) : '';
    statusFilter.value = nextStatus;
    currentPage.value = nextPage;
    itemsPerPage.value = nextPageSize;
    nextTick(() => {
      isHydratingFromRoute = false;
      fetchMappings();
    });
  }
);

const onDocumentClick = (event: MouseEvent) => {
  const target = event.target as Node | null;
  if (
    isToolbarStepOpen.value &&
    toolbarStepContainerRef.value &&
    target &&
    !toolbarStepContainerRef.value.contains(target)
  ) {
    isToolbarStepOpen.value = false;
  }
  if (
    isModalStepOpen.value &&
    modalStepContainerRef.value &&
    target &&
    !modalStepContainerRef.value.contains(target)
  ) {
    isModalStepOpen.value = false;
  }
  if (
    isModalCategoryOpen.value &&
    modalCategoryContainerRef.value &&
    target &&
    !modalCategoryContainerRef.value.contains(target)
  ) {
    isModalCategoryOpen.value = false;
  }
};

const onDocumentKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    if (isToolbarStepOpen.value) {
      isToolbarStepOpen.value = false;
    }
    if (isModalStepOpen.value) {
      isModalStepOpen.value = false;
      event.stopPropagation();
    }
    if (isModalCategoryOpen.value) {
      isModalCategoryOpen.value = false;
      event.stopPropagation();
    }
  }
};

onMounted(() => {
  if (typeof window !== 'undefined') {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown, true);
  }
  if (canViewMappings.value) {
    fetchMappings();
    if (canViewSteps.value && selectedStepId.value !== null) {
      ensureStepsFirstPageLoaded();
    }
  }
});

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    document.removeEventListener('click', onDocumentClick);
    document.removeEventListener('keydown', onDocumentKeydown, true);
  }
});

const tableColumns = computed<UiTableColumn<BuilderStepCategory>[]>(() => {
  const cols: UiTableColumn<BuilderStepCategory>[] = [];

  if (canReorderMappings.value) {
    cols.push({
      key: 'reorder',
      label: 'Order',
      width: '84px',
      align: 'center',
      headerClass: 'px-3 py-3 text-center',
      cellClass: 'px-3 py-2.5 text-center'
    });
  }

  cols.push(
    {
      key: 'display_order',
      label: 'Pos',
      width: '68px',
      align: 'center',
      headerClass: 'px-3 py-3 text-center',
      cellClass: 'px-3 py-2.5 text-center'
    },
    { key: 'category', label: 'Product Category', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'builder_step', label: 'Builder Step', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'include_descendants', label: 'Descendants', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'is_active', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' }
  );

  if (canViewMappings.value || canEditMapping.value || canDeleteMapping.value) {
    cols.push({
      key: 'actions',
      label: 'Actions',
      align: 'right',
      headerClass: 'px-4 py-3 text-right',
      cellClass: 'px-4 py-2.5 text-right'
    });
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
          Step Categories
        </h1>
      </div>
    </template>

    <template #header-actions>
      <div class="flex flex-wrap items-center gap-2">
        <UiButton
          v-if="canCreateMapping"
          variant="primary"
          class="rounded-xl h-9 px-3.5 gap-1.5 font-bold text-xs"
          :disabled="!canLaunchCreate || hasUnsavedOrderChanges || isSavingOrder"
          :title="createDisabledReason || 'Add Step Category'"
          @click="modalState.openCreate()"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Category</span>
        </UiButton>
        <UiButton
          v-if="canViewMappings"
          variant="outline"
          class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs"
          :disabled="isLoading || isSavingOrder || hasUnsavedOrderChanges || (!canViewSteps && selectedStepId === null)"
          @click="fetchMappings"
        >
          <RefreshCw :class="['w-3.5 h-3.5', isLoading && 'animate-spin']" />
          <span>Refresh</span>
        </UiButton>
      </div>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <!-- Permission Denied State -->
      <div
        v-if="!canViewMappings"
        class="bg-card border border-border rounded-xl p-8 sm:p-10 text-center max-w-xl mx-auto my-8"
      >
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-4">
          <ShieldAlert class="w-6 h-6" />
        </div>
        <h2 class="text-[20px] font-display font-bold text-foreground">Access Restricted</h2>
        <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
          You do not have the <code class="font-mono text-foreground">{{ PERM_VIEW }}</code> permission required to view step categories.
        </p>
      </div>

      <template v-else>
        <!-- Create Disabled Explanation when user lacks category_api.category_view -->
        <div
          v-if="canCreateMapping && !canViewCategories"
          class="px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl flex items-start gap-2.5 text-xs text-muted-foreground"
        >
          <AlertCircle class="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
          <span>
            Creating new step category mappings is disabled because your account lacks
            <code class="font-mono text-foreground">{{ PERM_VIEW_CATEGORY }}</code> permission to browse product categories.
          </span>
        </div>

        <!-- Builder Step Context & Filters Bar -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
          <!-- Left: Parent Step Context Selector -->
          <div class="flex flex-wrap items-center gap-2.5 min-w-0">
            <div class="flex items-center gap-2 shrink-0">
              <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <FolderTree class="w-4 h-4" />
              </div>
              <span class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Builder Step:
              </span>
            </div>

            <!-- Case 1: User has system_builder_api.view_builderstep (Paginated Step Dropdown) -->
            <div
              v-if="canViewSteps"
              ref="toolbarStepContainerRef"
              class="relative flex items-center gap-1.5 min-w-0"
            >
              <button
                type="button"
                class="h-9 px-3 bg-background border border-input rounded-lg text-xs font-semibold text-foreground flex items-center justify-between gap-2 min-w-[200px] sm:min-w-[240px] max-w-xs hover:bg-muted/40 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                :aria-expanded="isToolbarStepOpen"
                :disabled="hasUnsavedOrderChanges || isSavingOrder"
                @click="toggleToolbarStepDropdown"
              >
                <span class="truncate">
                  {{ selectedStepId !== null ? getStepDisplayLabel(selectedStepId) : 'All Steps' }}
                </span>
                <ChevronDown :class="['w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform', isToolbarStepOpen && 'rotate-180']" />
              </button>

              <button
                v-if="selectedStepId !== null"
                type="button"
                class="h-9 w-9 border border-input rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer disabled:opacity-50"
                title="Clear builder step filter"
                aria-label="Clear builder step filter"
                :disabled="hasUnsavedOrderChanges || isSavingOrder"
                @click="handleSelectToolbarStep(null)"
              >
                <X class="w-3.5 h-3.5" />
              </button>

              <!-- Paginated Dropdown Menu -->
              <div
                v-if="isToolbarStepOpen"
                class="absolute left-0 top-full mt-1.5 z-40 w-72 sm:w-80 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
              >
                <div class="p-2 border-b border-border bg-muted/20">
                  <div class="relative">
                    <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref="toolbarStepSearchRef"
                      v-model="toolbarStepFilterText"
                      type="text"
                      placeholder="Filter loaded steps..."
                      class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                    />
                  </div>
                </div>

                <div class="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
                  <button
                    type="button"
                    :class="cn(
                      'w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      selectedStepId === null ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
                    )"
                    @click="handleSelectToolbarStep(null)"
                  >
                    <span>All Steps</span>
                    <Check v-if="selectedStepId === null" class="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <button
                    v-for="s in filteredToolbarSteps"
                    :key="s.id"
                    type="button"
                    :class="cn(
                      'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      selectedStepId === s.id ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
                    )"
                    @click="handleSelectToolbarStep(s.id)"
                  >
                    <div class="min-w-0">
                      <p class="font-semibold truncate">{{ decodeHtmlEntities(s.name) }}</p>
                      <p class="text-[10px] font-mono text-muted-foreground truncate">
                        #{{ s.id }} · {{ s.slug }} · Builder #{{ s.builder }}{{ s.is_active ? '' : ' · Inactive' }}
                      </p>
                    </div>
                    <Check v-if="selectedStepId === s.id" class="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <div
                    v-if="stepPagination.isLoading.value && stepPagination.items.value.length === 0"
                    class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
                  >
                    <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                    <span>Loading steps...</span>
                  </div>

                  <div
                    v-else-if="filteredToolbarSteps.length === 0 && !stepPagination.isLoading.value"
                    class="py-3 text-center text-xs text-muted-foreground"
                  >
                    No loaded steps match your filter.
                  </div>

                  <UiInfiniteScroll
                    :has-more="stepPagination.hasMore.value"
                    :is-loading="stepPagination.isFetchingNextPage.value"
                    :error="stepPagination.error.value"
                    end-text="All steps loaded"
                    @load-more="stepPagination.loadNextPage"
                    @retry="stepPagination.loadNextPage"
                  />
                </div>
              </div>
            </div>

            <!-- Case 2: User lacks view_builderstep permission (Numeric Step ID context input) -->
            <form
              v-else
              class="flex flex-wrap items-center gap-2"
              @submit.prevent="handleApplyManualStepId"
            >
              <span
                v-if="selectedStepId !== null"
                class="text-xs font-semibold text-foreground px-2.5 py-1.5 rounded-lg bg-muted/50 border border-border"
              >
                Step #{{ selectedStepId }}
              </span>
              <input
                v-model="manualStepIdInput"
                type="number"
                min="1"
                step="1"
                placeholder="Step ID"
                aria-label="Numeric Builder Step ID"
                class="h-9 w-28 px-2.5 bg-background border border-input rounded-lg text-xs font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                :disabled="hasUnsavedOrderChanges || isSavingOrder"
              />
              <UiButton
                type="submit"
                variant="outline"
                class="h-9 px-3 rounded-lg text-xs font-bold border-border"
                :disabled="hasUnsavedOrderChanges || isSavingOrder"
              >
                Apply ID
              </UiButton>
              <button
                v-if="selectedStepId !== null"
                type="button"
                class="h-9 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                :disabled="hasUnsavedOrderChanges || isSavingOrder"
                @click="handleClearManualStepId"
              >
                Clear
              </button>
            </form>

            <span v-if="selectedStepId !== null" class="text-[11px] text-muted-foreground">
              {{ totalCount }} {{ totalCount === 1 ? 'category' : 'categories' }}
            </span>
          </div>

          <!-- Right: Documented is_active List Filter & Standard Page-Size Selector -->
          <div class="flex flex-wrap items-center gap-3 self-end lg:self-center">
            <div class="flex items-center gap-2">
              <label for="step-categories-status-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                Status:
              </label>
              <select
                id="step-categories-status-filter"
                v-model="statusFilter"
                :disabled="hasUnsavedOrderChanges || isSavingOrder"
                class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div class="flex items-center gap-1.5 border-l border-border pl-2.5">
              <label for="step-categories-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">
                Show:
              </label>
              <select
                id="step-categories-page-size"
                v-model="itemsPerPage"
                :disabled="hasUnsavedOrderChanges || isSavingOrder"
                class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option v-for="size in ALLOWED_PAGE_SIZES" :key="size" :value="size">
                  {{ size }} / page
                </option>
              </select>
            </div>
          </div>
        </div>

        <p v-if="manualStepError" class="text-xs font-semibold text-destructive px-1">
          {{ manualStepError }}
        </p>

        <!-- Missing Step Context Prompt (only when user lacks view_builderstep and no ?step= is set) -->
        <div
          v-if="!canViewSteps && selectedStepId === null"
          class="bg-card border border-border rounded-xl p-8 text-center max-w-xl mx-auto my-6 space-y-4"
        >
          <div class="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <Layers class="w-6 h-6" />
          </div>
          <div>
            <h2 class="text-[20px] font-display font-bold text-foreground">Builder Step Context Required</h2>
            <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
              Your account can manage Step Categories, but does not have
              <code class="font-mono text-foreground">{{ PERM_VIEW_STEP }}</code> permission to browse Builder Steps.
              Enter a numeric Builder Step ID to load and manage its category mappings.
            </p>
          </div>
          <form class="flex items-center justify-center gap-2 pt-1" @submit.prevent="handleApplyManualStepId">
            <input
              v-model="manualStepIdInput"
              type="number"
              min="1"
              step="1"
              placeholder="e.g. 1"
              aria-label="Enter numeric Builder Step ID"
              class="h-10 w-36 px-3.5 bg-background border border-input rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20"
            />
            <UiButton type="submit" variant="primary" class="h-10 px-4 rounded-xl text-xs font-bold">
              Load Categories
            </UiButton>
          </form>
        </div>

        <template v-else>
          <!-- Reorder Limitation Notice (when editing single step categories across partial filter/pages) -->
          <div
            v-if="reorderDisabledReason && !isLoading && !errorMsg"
            class="px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
          >
            <span>{{ reorderDisabledReason }}</span>
            <div class="flex items-center gap-2">
              <UiButton
                v-if="statusFilter !== 'all'"
                type="button"
                variant="outline"
                size="sm"
                class="h-8 px-3 rounded-lg text-xs font-bold"
                @click="statusFilter = 'all'"
              >
                Show All Statuses
              </UiButton>
              <UiButton
                v-else-if="suggestedAllInOnePageSize"
                type="button"
                variant="outline"
                size="sm"
                class="h-8 px-3 rounded-lg text-xs font-bold"
                @click="handleShowAllForReorder"
              >
                Show All on 1 Page ({{ suggestedAllInOnePageSize }})
              </UiButton>
            </div>
          </div>

          <!-- Unsaved Reorder Changes Banner -->
          <div
            v-if="hasUnsavedOrderChanges"
            class="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex flex-wrap items-center justify-between gap-3 text-amber-800 dark:text-amber-300 shadow-xs"
          >
            <div class="flex items-center gap-2.5">
              <AlertCircle class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span class="text-xs font-bold">
                You have unsaved category display order changes for {{ getStepDisplayLabel(selectedStepId) }}.
              </span>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <UiButton
                type="button"
                variant="outline"
                size="sm"
                class="h-8 px-3 text-xs border-amber-500/30 hover:bg-amber-500/10 text-amber-800 dark:text-amber-200 font-bold"
                :disabled="isSavingOrder"
                @click="handleDiscardOrder"
              >
                <RotateCcw class="w-3.5 h-3.5 mr-1" />
                <span>Discard</span>
              </UiButton>
              <UiButton
                type="button"
                size="sm"
                class="h-8 px-3 text-xs bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-xs"
                :disabled="isSavingOrder"
                @click="handleSaveOrder"
              >
                <Loader2 v-if="isSavingOrder" class="w-3.5 h-3.5 mr-1 animate-spin" />
                <Save v-else class="w-3.5 h-3.5 mr-1" />
                <span>{{ isSavingOrder ? 'Saving...' : 'Save Order' }}</span>
              </UiButton>
            </div>
          </div>

          <!-- Error State -->
          <div
            v-if="errorMsg"
            role="alert"
            class="h-64 flex flex-col items-center justify-center gap-4 p-6 text-center bg-card border border-border rounded-xl"
          >
            <div class="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
              <AlertCircle class="w-6 h-6" />
            </div>
            <div>
              <p class="text-lg font-bold text-foreground">Failed to Load Step Categories</p>
              <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
            </div>
            <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchMappings">
              Try Again
            </UiButton>
          </div>

          <!-- Paginated Step Categories Table -->
          <UiTable
            v-else
            :columns="tableColumns"
            :data="mappings"
            :loading="isLoading"
            key-field="id"
            :row-attrs="getRowAttrs"
            :row-class="getRowClass"
          >
            <!-- Reorder Controls Column (only shown when safe sibling reordering is active) -->
            <template #cell-reorder="{ item, index }">
              <div class="flex items-center justify-center gap-1">
                <span
                  class="p-1 rounded text-muted-foreground cursor-grab active:cursor-grabbing"
                  title="Drag row to reorder category mapping"
                >
                  <GripVertical class="w-4 h-4" />
                </span>
                <div class="flex flex-col gap-0.5">
                  <button
                    type="button"
                    class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
                    :disabled="index === 0 || isSavingOrder"
                    :title="`Move ${decodeHtmlEntities(item.category?.name || 'category')} up`"
                    :aria-label="`Move ${decodeHtmlEntities(item.category?.name || 'category')} up`"
                    @click.stop="moveMappingUp(index)"
                  >
                    <ArrowUp class="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
                    :disabled="index === mappings.length - 1 || isSavingOrder"
                    :title="`Move ${decodeHtmlEntities(item.category?.name || 'category')} down`"
                    :aria-label="`Move ${decodeHtmlEntities(item.category?.name || 'category')} down`"
                    @click.stop="moveMappingDown(index)"
                  >
                    <ArrowDown class="w-3 h-3" />
                  </button>
                </div>
              </div>
            </template>

            <!-- Display Order Column -->
            <template #cell-display_order="{ item }">
              <span class="font-mono tabular-nums text-xs font-bold text-foreground">
                {{ item.display_order }}
              </span>
            </template>

            <!-- Product Category Column -->
            <template #cell-category="{ item }">
              <div class="min-w-0 max-w-xs">
                <button
                  type="button"
                  class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
                  @click="modalState.openView(item.id)"
                >
                  {{ decodeHtmlEntities(item.category?.name || `Category #${item.category?.id ?? item.id}`) }}
                </button>
                <p class="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
                  #{{ item.category?.id }} · {{ item.category?.slug }}
                </p>
              </div>
            </template>

            <!-- Parent Builder Step Column -->
            <template #cell-builder_step="{ item }">
              <button
                v-if="selectedStepId !== item.builder_step && !hasUnsavedOrderChanges && !isSavingOrder"
                type="button"
                class="text-xs font-medium text-foreground hover:text-primary transition-colors text-left cursor-pointer"
                :title="`Filter mappings by ${getStepDisplayLabel(item.builder_step)}`"
                @click="handleSelectToolbarStep(item.builder_step)"
              >
                {{ getStepDisplayLabel(item.builder_step) }}
              </button>
              <span v-else class="text-xs text-muted-foreground">
                {{ getStepDisplayLabel(item.builder_step) }}
              </span>
            </template>

            <!-- Include Descendants Column -->
            <template #cell-include_descendants="{ item }">
              <span
                class="text-xs font-semibold"
                :class="item.include_descendants ? 'text-primary' : 'text-muted-foreground'"
                :title="
                  item.include_descendants
                    ? 'Products from child subcategories are included in this step'
                    : 'Only products directly assigned to this category are included'
                "
              >
                {{ item.include_descendants ? 'Included' : 'Direct only' }}
              </span>
            </template>

            <!-- Status Column -->
            <template #cell-is_active="{ item }">
              <button
                v-if="canEditMapping"
                type="button"
                role="switch"
                :aria-checked="item.is_active"
                :aria-label="item.is_active ? 'Deactivate mapping' : 'Activate mapping'"
                :title="item.is_active ? 'Deactivate mapping' : 'Activate mapping'"
                :disabled="togglingActiveMappingId !== null || isSavingOrder"
                class="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-muted/60 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                @click="handleToggleMappingActive(item)"
              >
                <span
                  :class="cn(
                    'relative inline-flex h-5 w-9 shrink-0 rounded-full border border-border transition-colors',
                    item.is_active ? 'bg-primary' : 'bg-muted'
                  )"
                >
                  <span
                    :class="cn(
                      'absolute top-0.5 h-3.5 w-3.5 rounded-full bg-background shadow transition-transform',
                      item.is_active ? 'translate-x-[18px]' : 'translate-x-0.5'
                    )"
                  />
                </span>
                <Loader2 v-if="togglingActiveMappingId === item.id" class="w-3.5 h-3.5 animate-spin text-muted-foreground" />
                <span
                  v-else
                  class="text-[11px] font-semibold"
                  :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
                >
                  {{ item.is_active ? 'Active' : 'Inactive' }}
                </span>
              </button>
              <span
                v-else
                class="text-[11px] font-semibold"
                :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
              >
                {{ item.is_active ? 'Active' : 'Inactive' }}
              </span>
            </template>

            <!-- Actions Column -->
            <template #cell-actions="{ item }">
              <div class="flex items-center justify-end gap-1">
                <button
                  v-if="canViewMappings"
                  type="button"
                  class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                  title="View mapping details"
                  aria-label="View mapping details"
                  @click="modalState.openView(item.id)"
                >
                  <Eye class="w-4 h-4" />
                </button>
                <button
                  v-if="canEditMapping"
                  type="button"
                  class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                  title="Edit mapping"
                  aria-label="Edit mapping"
                  @click="modalState.openEdit(item.id)"
                >
                  <Pencil class="w-4 h-4" />
                </button>
                <button
                  v-if="canDeleteMapping"
                  type="button"
                  class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                  title="Delete mapping"
                  aria-label="Delete mapping"
                  @click="modalState.openDelete(item.id)"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </template>

            <!-- Empty State -->
            <template #empty>
              <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
                <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
                  <FolderTree class="w-7 h-7 text-muted-foreground" />
                </div>
                <div>
                  <p class="font-display font-medium text-lg text-foreground">No Step Categories Found</p>
                  <p class="text-xs max-w-sm mx-auto mt-1">
                    {{
                      selectedStepId !== null
                        ? `No category mappings match the current filter for ${getStepDisplayLabel(selectedStepId)}.`
                        : 'Add a category mapping to connect product categories to a builder step, or adjust your status filter.'
                    }}
                  </p>
                </div>
                <UiButton
                  v-if="canLaunchCreate"
                  variant="primary"
                  class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
                  @click="modalState.openCreate()"
                >
                  <Plus class="w-3.5 h-3.5" />
                  <span>Add Category</span>
                </UiButton>
              </div>
            </template>

            <!-- Pagination Footer -->
            <template #footer>
              <UiPagination
                v-model:current-page="currentPage"
                :total-pages="totalPages"
                :total-count="totalCount"
                :items-per-page="itemsPerPage"
                item-label="categories"
                prefix-label="Showing"
                variant="footer"
              />
            </template>
          </UiTable>
        </template>
      </template>
    </div>

    <!-- Create / Edit Step Category Modal -->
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
        <p class="text-xs font-semibold">Loading step category details...</p>
      </div>

      <!-- Create Blocked Notice when user lacks category_api.category_view -->
      <div
        v-else-if="modalState.isCreate.value && !canViewCategories"
        class="p-6 space-y-5"
      >
        <div class="flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Categories</span>
            <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
              Category Selection Unavailable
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

        <div class="p-4 bg-muted/40 border border-border rounded-xl flex items-start gap-3">
          <ShieldAlert class="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <p class="text-xs text-muted-foreground leading-relaxed">
            Creating a step category mapping requires <code class="font-mono text-foreground">{{ PERM_VIEW_CATEGORY }}</code>
            permission so you can search and select a valid Product Category.
          </p>
        </div>

        <div class="flex justify-end">
          <UiButton
            type="button"
            variant="outline"
            class="rounded-xl h-9 px-4 font-bold text-xs"
            @click="modalState.closeModal()"
          >
            Close
          </UiButton>
        </div>
      </div>

      <form
        v-else
        class="w-full relative overflow-hidden flex flex-col cursor-default"
        @submit.prevent="handleSubmit"
      >
        <div class="p-6 border-b border-border flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Categories</span>
            <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
              {{ modalState.isEdit.value ? 'Edit Step Category' : 'Add Step Category' }}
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
          <div
            v-if="formError"
            role="alert"
            class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive"
          >
            <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
            <p class="text-xs font-semibold leading-relaxed">{{ formError }}</p>
          </div>

          <!-- Builder Step Field: Required on Create, Immutable on Edit -->
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Builder Step <span v-if="modalState.isCreate.value" class="text-destructive">*</span>
            </label>

            <!-- Immutable display in Edit mode -->
            <div
              v-if="modalState.isEdit.value && modalState.activeEntity.value"
              class="h-10 px-3.5 bg-muted/40 border border-border rounded-xl text-sm font-medium text-muted-foreground flex items-center justify-between"
            >
              <span class="truncate">{{ getStepDisplayLabel(modalState.activeEntity.value.builder_step) }}</span>
              <span class="text-[11px] text-muted-foreground shrink-0 ml-2">Immutable</span>
            </div>

            <!-- Paginated Step Picker in Create mode (when user has view_builderstep permission) -->
            <div v-else-if="canViewSteps" ref="modalStepContainerRef" class="relative">
              <button
                type="button"
                :class="cn(
                  'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-left flex items-center justify-between gap-2 transition-colors cursor-pointer',
                  fieldErrors.builder_step ? 'border-destructive' : 'border-input'
                )"
                :disabled="isSubmitting"
                @click="toggleModalStepDropdown"
              >
                <span :class="formBuilderStepId ? 'text-foreground truncate' : 'text-muted-foreground'">
                  {{ formBuilderStepId ? getStepDisplayLabel(Number(formBuilderStepId)) : 'Select a Builder Step...' }}
                </span>
                <ChevronDown :class="['w-4 h-4 text-muted-foreground shrink-0 transition-transform', isModalStepOpen && 'rotate-180']" />
              </button>

              <div
                v-if="isModalStepOpen"
                class="absolute left-0 right-0 top-full mt-1.5 z-50 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
              >
                <div class="p-2 border-b border-border bg-muted/20">
                  <div class="relative">
                    <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref="modalStepSearchRef"
                      v-model="modalStepFilterText"
                      type="text"
                      placeholder="Filter loaded steps..."
                      class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                    />
                  </div>
                </div>

                <div class="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
                  <button
                    v-for="s in filteredModalSteps"
                    :key="s.id"
                    type="button"
                    :class="cn(
                      'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      formBuilderStepId === String(s.id) ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
                    )"
                    @click="handleSelectModalStep(s.id)"
                  >
                    <div class="min-w-0">
                      <p class="font-semibold truncate">{{ decodeHtmlEntities(s.name) }}</p>
                      <p class="text-[10px] font-mono text-muted-foreground truncate">
                        #{{ s.id }} · {{ s.slug }} · Builder #{{ s.builder }}
                      </p>
                    </div>
                    <Check v-if="formBuilderStepId === String(s.id)" class="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <div
                    v-if="stepPagination.isLoading.value && stepPagination.items.value.length === 0"
                    class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
                  >
                    <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                    <span>Loading steps...</span>
                  </div>

                  <div
                    v-else-if="filteredModalSteps.length === 0 && !stepPagination.isLoading.value"
                    class="py-3 text-center text-xs text-muted-foreground"
                  >
                    No loaded steps match your filter.
                  </div>

                  <UiInfiniteScroll
                    :has-more="stepPagination.hasMore.value"
                    :is-loading="stepPagination.isFetchingNextPage.value"
                    :error="stepPagination.error.value"
                    end-text="All steps loaded"
                    @load-more="stepPagination.loadNextPage"
                    @retry="stepPagination.loadNextPage"
                  />
                </div>
              </div>
            </div>

            <!-- Numeric Step ID input when user lacks view_builderstep permission -->
            <input
              v-else
              id="mapping-step-id"
              ref="stepIdInputRef"
              v-model="formBuilderStepId"
              type="number"
              min="1"
              step="1"
              required
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                fieldErrors.builder_step ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @input="clearFieldError('builder_step')"
            />

            <p v-if="fieldErrors.builder_step" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.builder_step }}
            </p>
          </div>

          <!-- Product Category Field -->
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Product Categor{{ modalState.isCreate.value ? 'ies' : 'y' }}
              <span v-if="modalState.isCreate.value || canViewCategories" class="text-destructive">*</span>
            </label>

            <!-- Create mode: multi-select category picker (one or more at once) -->
            <div v-if="modalState.isCreate.value && canViewCategories" ref="modalCategoryContainerRef" class="relative space-y-2">
              <button
                type="button"
                :class="cn(
                  'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-left flex items-center justify-between gap-2 transition-colors cursor-pointer',
                  fieldErrors.categories ? 'border-destructive' : 'border-input'
                )"
                :disabled="isSubmitting"
                @click="toggleModalCategoryDropdown"
              >
                <span :class="formCategoryIds.length ? 'text-foreground truncate' : 'text-muted-foreground'">
                  {{
                    formCategoryIds.length
                      ? `${formCategoryIds.length} ${formCategoryIds.length === 1 ? 'category' : 'categories'} selected`
                      : 'Select one or more Product Categories...'
                  }}
                </span>
                <ChevronDown :class="['w-4 h-4 text-muted-foreground shrink-0 transition-transform', isModalCategoryOpen && 'rotate-180']" />
              </button>

              <!-- Selected categories as removable chips -->
              <div v-if="formCategoryIds.length" class="flex flex-wrap gap-1.5">
                <span
                  v-for="id in formCategoryIds"
                  :key="id"
                  class="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-lg bg-primary/10 text-primary text-[11px] font-bold"
                >
                  <span class="truncate max-w-[180px]">{{ getCategoryDisplayLabel(Number(id)) }}</span>
                  <button
                    type="button"
                    class="p-0.5 rounded hover:bg-primary/20 transition-colors cursor-pointer disabled:opacity-50"
                    :disabled="isSubmitting"
                    :title="`Remove ${getCategoryDisplayLabel(Number(id))}`"
                    :aria-label="`Remove ${getCategoryDisplayLabel(Number(id))}`"
                    @click="removeCreateCategorySelection(Number(id))"
                  >
                    <X class="w-3 h-3" />
                  </button>
                </span>
              </div>

              <div
                v-if="isModalCategoryOpen"
                class="absolute left-0 right-0 top-full mt-1.5 z-50 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
              >
                <div class="p-2 border-b border-border bg-muted/20">
                  <div class="relative">
                    <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref="modalCategorySearchRef"
                      v-model="categorySearchQuery"
                      type="text"
                      placeholder="Search product categories..."
                      class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                    />
                  </div>
                </div>

                <div class="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                  <button
                    v-for="cat in categoryPagination.items.value"
                    :key="cat.id"
                    type="button"
                    :disabled="isCategoryAlreadyMapped(Number(cat.id))"
                    :title="isCategoryAlreadyMapped(Number(cat.id)) ? 'Already mapped to this builder step' : undefined"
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
                      <div
                        class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
                        :class="isCategorySelectedForCreate(Number(cat.id)) ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background'"
                      >
                        <Check v-if="isCategorySelectedForCreate(Number(cat.id))" class="w-3 h-3 stroke-[3]" />
                      </div>
                      <div class="min-w-0">
                        <p class="font-semibold truncate">{{ decodeHtmlEntities(cat.name) }}</p>
                        <p class="text-[10px] font-mono text-muted-foreground truncate">
                          #{{ cat.id }} · {{ cat.slug }}
                          <span v-if="isCategoryAlreadyMapped(Number(cat.id))">· Already mapped</span>
                        </p>
                      </div>
                    </div>
                  </button>

                  <div
                    v-if="categoryPagination.isLoading.value && categoryPagination.items.value.length === 0"
                    class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
                  >
                    <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                    <span>Loading categories...</span>
                  </div>

                  <div
                    v-else-if="categoryPagination.items.value.length === 0 && !categoryPagination.isLoading.value"
                    class="py-3 text-center text-xs text-muted-foreground"
                  >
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
            </div>

            <!-- Edit mode: single-select category picker (reassigns the one mapped category) -->
            <div v-else-if="modalState.isEdit.value && canViewCategories" ref="modalCategoryContainerRef" class="relative">
              <button
                ref="editCategoryButtonRef"
                type="button"
                :class="cn(
                  'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-left flex items-center justify-between gap-2 transition-colors cursor-pointer',
                  fieldErrors.category ? 'border-destructive' : 'border-input'
                )"
                :disabled="isSubmitting"
                @click="toggleModalCategoryDropdown"
              >
                <span :class="formCategoryId ? 'text-foreground truncate' : 'text-muted-foreground'">
                  {{ formCategoryId ? getCategoryDisplayLabel(Number(formCategoryId)) : 'Select a Product Category...' }}
                </span>
                <ChevronDown :class="['w-4 h-4 text-muted-foreground shrink-0 transition-transform', isModalCategoryOpen && 'rotate-180']" />
              </button>

              <div
                v-if="isModalCategoryOpen"
                class="absolute left-0 right-0 top-full mt-1.5 z-50 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
              >
                <div class="p-2 border-b border-border bg-muted/20">
                  <div class="relative">
                    <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref="modalCategorySearchRef"
                      v-model="categorySearchQuery"
                      type="text"
                      placeholder="Search product categories..."
                      class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                    />
                  </div>
                </div>

                <div class="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                  <button
                    v-for="cat in categoryPagination.items.value"
                    :key="cat.id"
                    type="button"
                    :class="cn(
                      'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      formCategoryId === String(cat.id) ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
                    )"
                    @click="handleSelectModalCategory(cat)"
                  >
                    <div class="min-w-0">
                      <p class="font-semibold truncate">{{ decodeHtmlEntities(cat.name) }}</p>
                      <p class="text-[10px] font-mono text-muted-foreground truncate">
                        #{{ cat.id }} · {{ cat.slug }}
                      </p>
                    </div>
                    <Check v-if="formCategoryId === String(cat.id)" class="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <div
                    v-if="categoryPagination.isLoading.value && categoryPagination.items.value.length === 0"
                    class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
                  >
                    <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                    <span>Loading categories...</span>
                  </div>

                  <div
                    v-else-if="categoryPagination.items.value.length === 0 && !categoryPagination.isLoading.value"
                    class="py-3 text-center text-xs text-muted-foreground"
                  >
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
            </div>

            <!-- Read-only category summary in Edit mode when user lacks category_api.category_view -->
            <div v-else-if="modalState.isEdit.value && modalState.activeEntity.value" class="space-y-1.5">
              <div class="px-3.5 py-2.5 bg-muted/40 border border-border rounded-xl flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-sm font-semibold text-foreground truncate">
                    {{ decodeHtmlEntities(modalState.activeEntity.value.category?.name || `Category #${modalState.activeEntity.value.category?.id}`) }}
                  </p>
                  <p class="text-[11px] font-mono text-muted-foreground truncate">
                    #{{ modalState.activeEntity.value.category?.id }} · {{ modalState.activeEntity.value.category?.slug }}
                  </p>
                </div>
                <span class="text-[11px] text-muted-foreground shrink-0">Read-only</span>
              </div>
              <p class="text-[11px] text-muted-foreground">
                Reassigning the product category requires <code class="font-mono text-foreground">{{ PERM_VIEW_CATEGORY }}</code> permission.
              </p>
            </div>

            <p v-if="fieldErrors.category" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.category }}
            </p>
            <p v-if="fieldErrors.categories" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.categories }}
            </p>
          </div>

          <!-- Display Order Field (Edit only - a bulk create is always appended and reordered afterwards) -->
          <div v-if="modalState.isEdit.value">
            <label for="mapping-display-order" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Display Order
            </label>
            <input
              id="mapping-display-order"
              ref="displayOrderInputRef"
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
            <p v-if="fieldErrors.display_order" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.display_order }}
            </p>
          </div>

          <!-- Include Descendants Checkbox (default true) -->
          <div>
            <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
              <div>
                <span class="block text-xs font-bold text-foreground">Include Descendant Categories</span>
                <span class="block text-[11px] text-muted-foreground">
                  When enabled, products belonging to nested subcategories under this category are also eligible in this step.
                </span>
              </div>
              <input
                id="mapping-include-descendants"
                v-model="formIncludeDescendants"
                type="checkbox"
                class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer shrink-0"
                :disabled="isSubmitting"
                @change="clearFieldError('include_descendants')"
              />
            </label>
            <p v-if="fieldErrors.include_descendants" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.include_descendants }}
            </p>
          </div>
        </div>

        <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
          <UiButton
            type="button"
            variant="outline"
            class="rounded-xl h-9 px-4 font-bold text-xs"
            :disabled="isSubmitting"
            @click="modalState.closeModal()"
          >
            Cancel
          </UiButton>
          <UiButton
            type="submit"
            variant="primary"
            class="rounded-xl h-9 px-5 gap-2 font-bold text-xs"
            :disabled="
              isSubmitting ||
              (modalState.isCreate.value && (!formBuilderStepId || formCategoryIds.length === 0)) ||
              (modalState.isEdit.value && canViewCategories && !formCategoryId)
            "
          >
            <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
            <span>
              {{
                isSubmitting
                  ? 'Saving...'
                  : modalState.isEdit.value
                    ? 'Save Changes'
                    : formCategoryIds.length > 1
                      ? `Add ${formCategoryIds.length} Mappings`
                      : 'Add Mapping'
              }}
            </span>
          </UiButton>
        </div>
      </form>
    </UiAdminModal>

    <!-- View Step Category Details Modal -->
    <UiAdminModal
      :is-open="isViewOpen"
      max-width="max-w-lg"
      :show-close-button="false"
      @close="modalState.closeModal()"
    >
      <div
        v-if="modalState.isResolving.value && !modalState.activeEntity.value"
        class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
      >
        <Loader2 class="w-6 h-6 animate-spin text-primary" />
        <p class="text-xs font-semibold">Loading step category details...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="w-full relative overflow-hidden flex flex-col">
        <div class="p-6 border-b border-border flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Category Details</span>
            <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
              {{ decodeHtmlEntities(modalState.activeEntity.value.category?.name || `Mapping #${modalState.activeEntity.value.id}`) }}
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
          <div class="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="text-muted-foreground font-semibold">Parent Builder Step</span>
              <span class="font-bold text-foreground">{{ getStepDisplayLabel(modalState.activeEntity.value.builder_step) }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="text-muted-foreground font-semibold">Category ID</span>
              <span class="font-mono font-bold text-foreground">#{{ modalState.activeEntity.value.category?.id }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="text-muted-foreground font-semibold">Category Slug</span>
              <code class="font-mono text-xs text-foreground bg-muted px-2 py-0.5 rounded-md border border-border">
                {{ modalState.activeEntity.value.category?.slug }}
              </code>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-3.5 rounded-xl border border-border bg-card">
              <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Display Order</p>
              <p class="font-mono tabular-nums text-sm font-bold text-foreground mt-1">
                {{ modalState.activeEntity.value.display_order }}
              </p>
            </div>
            <div class="p-3.5 rounded-xl border border-border bg-card">
              <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Descendant Categories</p>
              <p
                class="text-xs font-bold mt-1"
                :class="modalState.activeEntity.value.include_descendants ? 'text-primary' : 'text-muted-foreground'"
              >
                {{
                  modalState.activeEntity.value.include_descendants
                    ? 'Included (includes subcategories)'
                    : 'Direct only (excludes subcategories)'
                }}
              </p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
              <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                <Clock class="w-3 h-3" />
                <span>Created</span>
              </div>
              <p class="font-mono text-xs font-semibold text-foreground">
                {{ formatDateTime(modalState.activeEntity.value.created_at) }}
              </p>
            </div>
            <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
              <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                <Clock class="w-3 h-3" />
                <span>Last Updated</span>
              </div>
              <p class="font-mono text-xs font-semibold text-foreground">
                {{ formatDateTime(modalState.activeEntity.value.updated_at) }}
              </p>
            </div>
          </div>
        </div>

        <div class="p-6 border-t border-border bg-muted/20 flex items-center justify-end gap-3">
          <UiButton
            type="button"
            variant="outline"
            class="rounded-xl h-9 px-4 font-bold text-xs"
            @click="modalState.closeModal()"
          >
            Close
          </UiButton>
          <UiButton
            v-if="canDeleteMapping"
            type="button"
            variant="destructive"
            class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
            @click="modalState.openDelete(modalState.activeEntity.value.id)"
          >
            <Trash2 class="w-3.5 h-3.5" />
            <span>Delete Mapping</span>
          </UiButton>
          <UiButton
            v-if="canEditMapping"
            type="button"
            variant="primary"
            class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
            @click="modalState.openEdit(modalState.activeEntity.value.id)"
          >
            <Pencil class="w-3.5 h-3.5" />
            <span>Edit Mapping</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>

    <!-- Soft-Delete Confirmation Modal -->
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
        <p class="text-xs font-semibold">Loading step category details...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="p-6 space-y-5">
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
          <Trash2 class="w-6 h-6" />
        </div>

        <div>
          <h2 class="text-[18px] font-bold text-foreground">Delete Step Category</h2>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            Are you sure you want to remove
            <span class="font-bold text-foreground">"{{ decodeHtmlEntities(modalState.activeEntity.value.category?.name || `Category #${modalState.activeEntity.value.category?.id}`) }}"</span>
            from <span class="font-semibold text-foreground">{{ getStepDisplayLabel(modalState.activeEntity.value.builder_step) }}</span>?
          </p>
          <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
            This performs a <span class="font-semibold text-foreground">soft delete</span> of the mapping between this builder step and product category without deleting the underlying category itself.
          </p>
        </div>

        <div
          v-if="deleteError"
          role="alert"
          class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive"
        >
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ deleteError }}</p>
        </div>

        <div class="flex items-center justify-end gap-3 pt-1">
          <UiButton
            type="button"
            variant="outline"
            class="rounded-xl h-9 px-4 font-bold text-xs"
            :disabled="isDeleting"
            @click="modalState.closeModal()"
          >
            Cancel
          </UiButton>
          <UiButton
            type="button"
            variant="destructive"
            class="rounded-xl h-9 px-5 gap-2 font-bold text-xs"
            :disabled="isDeleting"
            @click="handleDelete"
          >
            <Loader2 v-if="isDeleting" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ isDeleting ? 'Deleting...' : 'Delete Mapping' }}</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
