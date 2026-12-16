<!-- File: /pages/admin/smart-builder/step-categories/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { Plus, RefreshCw, AlertCircle, ShieldAlert } from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useCategoryService } from '@/composables/useCategoryService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useToast } from '@/composables/useToast';
import { useStepCategoryReorder } from '@/composables/useStepCategoryReorder';
import { decodeHtmlEntities } from '@/utils';
import type {
  BuilderStep,
  BuilderStepCategory,
  BuilderStepCategorySummary,
  BuilderStepCategoryQueryParams,
  CreateBuilderStepCategoriesPayload,
  UpdateBuilderStepCategoryPayload,
  Category
} from '@/types';
import UiButton from '@/components/ui/Button.vue';
import StepCategoryFilterBar from '@/features/admin/smart-builder/components/StepCategoryFilterBar.vue';
import StepCategoryStepContextPrompt from '@/features/admin/smart-builder/components/StepCategoryStepContextPrompt.vue';
import StepCategoryReorderNotices from '@/features/admin/smart-builder/components/StepCategoryReorderNotices.vue';
import StepCategoryTable from '@/features/admin/smart-builder/components/StepCategoryTable.vue';
import StepCategoryFormModal from '@/features/admin/smart-builder/components/StepCategoryFormModal.vue';
import StepCategoryViewModal from '@/features/admin/smart-builder/components/StepCategoryViewModal.vue';
import StepCategoryDeleteModal from '@/features/admin/smart-builder/components/StepCategoryDeleteModal.vue';
import {
  parsePositiveIntOrNull,
  parsePositiveInt,
  parsePageSize,
  parseStatusFilter,
  extractStepCategoryFieldErrors,
  parseOptionalNonNegativeInt
} from '@/features/admin/smart-builder/stepCategoryHelpers';
import type { StepCategoryFieldErrors, StatusFilter } from '@/features/admin/smart-builder/stepCategoryHelpers';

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
const filterBarRef = ref<InstanceType<typeof StepCategoryFilterBar> | null>(null);
const formModalRef = ref<InstanceType<typeof StepCategoryFormModal> | null>(null);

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
    filterBarRef.value?.focusSearch();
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
    formModalRef.value?.focusStepSearch();
  }
};

// Paginated Product Category Selector (strictly gated by category_api.category_view)
// Note: useCategoryService().getCategoriesList falls back to mock categories on HTTP errors,
// so checking canViewCategories before invoking it is mandatory.
const categorySearchQuery = ref('');
const isModalCategoryOpen = ref(false);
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
    formModalRef.value?.focusCategorySearch();
  }
};

// Reordering (drag & drop, Up/Down, save/discard) lives in useStepCategoryReorder
const {
  initialMappingsSnapshot,
  isSavingOrder,
  totalPages,
  canReorderMappings,
  hasUnsavedOrderChanges,
  reorderDisabledReason,
  suggestedAllInOnePageSize,
  handleShowAllForReorder,
  moveMappingUp,
  moveMappingDown,
  handleDiscardOrder,
  handleSaveOrder,
  getRowAttrs,
  getRowClass
} = useStepCategoryReorder({
  mappings,
  totalCount,
  currentPage,
  itemsPerPage,
  statusFilter,
  selectedStepId,
  canEditMapping,
  fetchMappings: () => fetchMappings()
});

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
        formModalRef.value?.focusStepIdInput();
      }
    } else if (canViewCategories.value) {
      openPickerAfterClick(() => isModalCategoryOpen.value, toggleModalCategoryDropdown);
    }
    return;
  }
  if (canViewCategories.value) {
    formModalRef.value?.focusEditCategoryButton();
  } else {
    formModalRef.value?.focusDisplayOrderInput();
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
  const toolbarStepContainer = filterBarRef.value?.toolbarContainer;
  const modalStepContainer = formModalRef.value?.stepContainer;
  const modalCategoryContainer = formModalRef.value?.categoryContainer;
  if (
    isToolbarStepOpen.value &&
    toolbarStepContainer &&
    target &&
    !toolbarStepContainer.contains(target)
  ) {
    isToolbarStepOpen.value = false;
  }
  if (
    isModalStepOpen.value &&
    modalStepContainer &&
    target &&
    !modalStepContainer.contains(target)
  ) {
    isModalStepOpen.value = false;
  }
  if (
    isModalCategoryOpen.value &&
    modalCategoryContainer &&
    target &&
    !modalCategoryContainer.contains(target)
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

        <StepCategoryFilterBar
          ref="filterBarRef"
          v-model:open="isToolbarStepOpen"
          v-model:filter-text="toolbarStepFilterText"
          v-model:manual-step-id="manualStepIdInput"
          v-model:status="statusFilter"
          v-model:items-per-page="itemsPerPage"
          :can-view-steps="canViewSteps"
          :selected-step-id="selectedStepId"
          :selected-step-label="getStepDisplayLabel(selectedStepId)"
          :locked="hasUnsavedOrderChanges || isSavingOrder"
          :total-count="totalCount"
          :steps="filteredToolbarSteps"
          :steps-loading="stepPagination.isLoading.value"
          :steps-loaded-count="stepPagination.items.value.length"
          :has-more-steps="stepPagination.hasMore.value"
          :is-fetching-more-steps="stepPagination.isFetchingNextPage.value"
          :steps-error="stepPagination.error.value"
          @toggle="toggleToolbarStepDropdown"
          @select-step="handleSelectToolbarStep"
          @apply-manual-id="handleApplyManualStepId"
          @clear-manual-id="handleClearManualStepId"
          @load-more="stepPagination.loadNextPage"
        />

        <p v-if="manualStepError" class="text-xs font-semibold text-destructive px-1">
          {{ manualStepError }}
        </p>

        <!-- Missing Step Context Prompt (only when user lacks view_builderstep and no ?step= is set) -->
        <StepCategoryStepContextPrompt
          v-if="!canViewSteps && selectedStepId === null"
          v-model:manual-step-id="manualStepIdInput"
          :perm-view-step="PERM_VIEW_STEP"
          @apply-manual-id="handleApplyManualStepId"
        />

        <template v-else>
          <StepCategoryReorderNotices
            :reorder-disabled-reason="reorderDisabledReason"
            :is-loading="isLoading"
            :error-msg="errorMsg"
            :status-filter="statusFilter"
            :suggested-all-in-one-page-size="suggestedAllInOnePageSize"
            :has-unsaved-order-changes="hasUnsavedOrderChanges"
            :is-saving-order="isSavingOrder"
            :selected-step-label="getStepDisplayLabel(selectedStepId)"
            @show-all-statuses="statusFilter = 'all'"
            @show-all-on-one-page="handleShowAllForReorder"
            @discard="handleDiscardOrder"
            @save="handleSaveOrder"
          />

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
          <StepCategoryTable
            v-else
            v-model:current-page="currentPage"
            :mappings="mappings"
            :is-loading="isLoading"
            :total-pages="totalPages"
            :total-count="totalCount"
            :items-per-page="itemsPerPage"
            :selected-step-id="selectedStepId"
            :has-unsaved-order-changes="hasUnsavedOrderChanges"
            :is-saving-order="isSavingOrder"
            :toggling-active-mapping-id="togglingActiveMappingId"
            :can-reorder-mappings="canReorderMappings"
            :can-view-mappings="canViewMappings"
            :can-edit-mapping="canEditMapping"
            :can-delete-mapping="canDeleteMapping"
            :can-launch-create="canLaunchCreate"
            :get-step-display-label="getStepDisplayLabel"
            :row-attrs="getRowAttrs"
            :row-class="getRowClass"
            @view="modalState.openView"
            @edit="modalState.openEdit"
            @delete="modalState.openDelete"
            @create="modalState.openCreate()"
            @move-up="moveMappingUp"
            @move-down="moveMappingDown"
            @select-step="handleSelectToolbarStep"
            @toggle-active="handleToggleMappingActive"
          />
        </template>
      </template>
    </div>

    <!-- Create / Edit Step Category Modal -->
    <StepCategoryFormModal
      ref="formModalRef"
      v-model:builder-step-id="formBuilderStepId"
      v-model:category-id="formCategoryId"
      v-model:include-descendants="formIncludeDescendants"
      v-model:display-order="formDisplayOrder"
      v-model:step-open="isModalStepOpen"
      v-model:category-open="isModalCategoryOpen"
      v-model:step-filter-text="modalStepFilterText"
      v-model:category-search="categorySearchQuery"
      :is-open="isFormOpen"
      :is-create="modalState.isCreate.value"
      :is-edit="modalState.isEdit.value"
      :is-resolving="modalState.isResolving.value"
      :entity="modalState.activeEntity.value"
      :can-view-steps="canViewSteps"
      :can-view-categories="canViewCategories"
      :perm-view-category="PERM_VIEW_CATEGORY"
      :field-errors="fieldErrors"
      :form-error="formError"
      :is-submitting="isSubmitting"
      :form-category-ids="formCategoryIds"
      :steps="filteredModalSteps"
      :steps-loading="stepPagination.isLoading.value"
      :steps-loaded-count="stepPagination.items.value.length"
      :has-more-steps="stepPagination.hasMore.value"
      :is-fetching-more-steps="stepPagination.isFetchingNextPage.value"
      :steps-error="stepPagination.error.value"
      :categories="categoryPagination.items.value"
      :categories-loading="categoryPagination.isLoading.value"
      :has-more-categories="categoryPagination.hasMore.value"
      :is-fetching-more-categories="categoryPagination.isFetchingNextPage.value"
      :categories-error="categoryPagination.error.value"
      :get-step-display-label="getStepDisplayLabel"
      :get-category-display-label="getCategoryDisplayLabel"
      :is-category-already-mapped="isCategoryAlreadyMapped"
      :is-category-selected-for-create="isCategorySelectedForCreate"
      @close="modalState.closeModal()"
      @submit="handleSubmit"
      @clear-error="clearFieldError"
      @toggle-step="toggleModalStepDropdown"
      @toggle-category="toggleModalCategoryDropdown"
      @select-step="handleSelectModalStep"
      @select-category="handleSelectModalCategory"
      @toggle-category-selection="toggleCreateCategorySelection"
      @remove-category-selection="removeCreateCategorySelection"
      @load-more-steps="stepPagination.loadNextPage"
      @load-more-categories="categoryPagination.loadNextPage"
    />

    <!-- View Step Category Details Modal -->
    <StepCategoryViewModal
      :is-open="isViewOpen"
      :is-resolving="modalState.isResolving.value"
      :entity="modalState.activeEntity.value"
      :can-delete-mapping="canDeleteMapping"
      :can-edit-mapping="canEditMapping"
      :get-step-display-label="getStepDisplayLabel"
      @close="modalState.closeModal()"
      @edit="modalState.openEdit"
      @delete="modalState.openDelete"
    />

    <!-- Soft-Delete Confirmation Modal -->
    <StepCategoryDeleteModal
      :is-open="isDeleteOpen"
      :is-resolving="modalState.isResolving.value"
      :entity="modalState.activeEntity.value"
      :delete-error="deleteError"
      :is-deleting="isDeleting"
      :get-step-display-label="getStepDisplayLabel"
      @close="modalState.closeModal()"
      @confirm="handleDelete"
    />
  </NuxtLayout>
</template>
