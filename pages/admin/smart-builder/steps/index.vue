<!-- File: /pages/admin/smart-builder/steps/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import {
  Layers,
  Plus,
  RefreshCw,
  AlertCircle,
  ShieldAlert
} from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useToast } from '@/composables/useToast';
import { decodeHtmlEntities, getSlugValidationError } from '@/utils';
import type {
  SystemBuilder,
  BuilderStep,
  BuilderStepGroup,
  BuilderStepQueryParams,
  CreateBuilderStepPayload,
  UpdateBuilderStepPayload
} from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiButton from '@/components/ui/Button.vue';
import BuilderStepFilterBar from '@/features/admin/smart-builder/steps/components/BuilderStepFilterBar.vue';
import BuilderStepReorderNotices from '@/features/admin/smart-builder/steps/components/BuilderStepReorderNotices.vue';
import BuilderStepsTable from '@/features/admin/smart-builder/steps/components/BuilderStepsTable.vue';
import BuilderStepFormModal from '@/features/admin/smart-builder/steps/components/BuilderStepFormModal.vue';
import BuilderStepViewModal from '@/features/admin/smart-builder/steps/components/BuilderStepViewModal.vue';
import BuilderStepDeleteModal from '@/features/admin/smart-builder/steps/components/BuilderStepDeleteModal.vue';
import {
  ALLOWED_PAGE_SIZES,
  useBuilderStepReorder,
  type StepOrderSnapshotItem,
  type StepStatusFilter as StatusFilter
} from '@/features/admin/smart-builder/steps/composables/useBuilderStepReorder';
import {
  extractStepFieldErrors,
  parseOptionalNonNegativeInt,
  parsePositiveIntOrNull,
  type StepFieldErrors
} from '@/features/admin/smart-builder/steps/stepForm';

definePageMeta({
  layout: false
});

useSeoMeta({
  title: 'Builder Steps',
  robots: 'noindex, nofollow'
});

const PERM_VIEW = 'system_builder_api.view_builderstep';
const PERM_ADD = 'system_builder_api.add_builderstep';
const PERM_CHANGE = 'system_builder_api.change_builderstep';
const PERM_DELETE = 'system_builder_api.delete_builderstep';
const PERM_VIEW_BUILDER = 'system_builder_api.view_builder';
const PERM_VIEW_GROUPS = 'system_builder_api.view_builderstepgroup';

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

const builderService = useSystemBuilderService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const route = useRoute();
const router = useRouter();

// Independent RBAC gates
const canViewSteps = computed(() => hasPermission(PERM_VIEW));
const canViewGroups = computed(() => hasPermission(PERM_VIEW_GROUPS));
const canCreateStep = computed(() => hasPermission(PERM_ADD));
const canEditStep = computed(() => hasPermission(PERM_CHANGE));
const canDeleteStep = computed(() => hasPermission(PERM_DELETE));
const canViewBuilders = computed(() => hasPermission(PERM_VIEW_BUILDER));

// List & filter state synchronized with URL
const selectedBuilderId = ref<number | null>(parsePositiveIntOrNull(route.query.builder));
const manualBuilderIdInput = ref<string>(selectedBuilderId.value !== null ? String(selectedBuilderId.value) : '');
const manualBuilderError = ref<string | null>(null);
const statusFilter = ref<StatusFilter>(parseStatusFilter(route.query));
const currentPage = ref<number>(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref<number>(parsePageSize(route.query.pageSize));

const steps = ref<BuilderStep[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);
const togglingStepId = ref<number | null>(null);
const togglingRequiredStepId = ref<number | null>(null);

// Paginated Builder Selector (strictly gated by system_builder_api.view_builder)
const builderPagination = useInfinitePagination<SystemBuilder>({
  fetcher: async ({ page }) => {
    return await builderService.getBuilders({
      page,
      page_size: 10
    });
  },
  pageSize: 10,
  dedupeKey: (b) => String(b.id),
  autoFetch: false
});

const toolbarBuilderFilterText = ref('');
const modalBuilderFilterText = ref('');
const isToolbarBuilderOpen = ref(false);
const isModalBuilderOpen = ref(false);
const filterBarRef = ref<InstanceType<typeof BuilderStepFilterBar> | null>(null);
const formModalRef = ref<InstanceType<typeof BuilderStepFormModal> | null>(null);

// Every builder, loaded once for the Builder labels; the dropdown's list is paged and loads lazily.
const allBuilders = ref<SystemBuilder[]>([]);

const fetchAllBuilders = async () => {
  if (!canViewBuilders.value) return;
  try {
    const res = await builderService.getBuilders({ page: 1, page_size: 1000 });
    allBuilders.value = res.results ?? [];
  } catch {
    allBuilders.value = [];
  }
};

const buildersById = computed<Map<number, SystemBuilder>>(() => {
  const map = new Map<number, SystemBuilder>();
  for (const b of [...allBuilders.value, ...builderPagination.items.value]) {
    map.set(Number(b.id), b);
  }
  return map;
});

const getBuilderDisplayLabel = (builderId: number | null | undefined): string => {
  if (builderId === null || builderId === undefined) return '—';
  const match = buildersById.value.get(Number(builderId));
  if (match) {
    return `${decodeHtmlEntities(match.name)} (#${match.id})`;
  }
  return `Builder #${builderId}`;
};

const filterLoadedBuilders = (queryText: string): SystemBuilder[] => {
  const q = queryText.trim().toLowerCase();
  if (!q) return builderPagination.items.value;
  return builderPagination.items.value.filter(
    (b) =>
      decodeHtmlEntities(b.name).toLowerCase().includes(q) ||
      b.slug.toLowerCase().includes(q) ||
      String(b.id) === q
  );
};

const filteredToolbarBuilders = computed(() => filterLoadedBuilders(toolbarBuilderFilterText.value));
const filteredModalBuilders = computed(() => filterLoadedBuilders(modalBuilderFilterText.value));

const ensureBuildersFirstPageLoaded = async () => {
  if (!canViewBuilders.value) return;
  if (builderPagination.items.value.length === 0 && !builderPagination.isLoading.value) {
    await builderPagination.fetchFirstPage();
  }
};

const toggleToolbarBuilderDropdown = async () => {
  if (!canViewBuilders.value || hasUnsavedOrderChanges.value || isSavingOrder.value) return;
  isToolbarBuilderOpen.value = !isToolbarBuilderOpen.value;
  if (isToolbarBuilderOpen.value) {
    isModalBuilderOpen.value = false;
    await ensureBuildersFirstPageLoaded();
    await nextTick();
    filterBarRef.value?.toolbarBuilderSearchRef?.focus();
  }
};

const toggleModalBuilderDropdown = async () => {
  if (!canViewBuilders.value || isSubmitting.value) return;
  isModalBuilderOpen.value = !isModalBuilderOpen.value;
  if (isModalBuilderOpen.value) {
    isToolbarBuilderOpen.value = false;
    await ensureBuildersFirstPageLoaded();
    await nextTick();
    formModalRef.value?.modalBuilderSearchRef?.focus();
  }
};

// Reordering state (following Banners reorder UX with strict safety guards)
const initialStepsSnapshot = ref<StepOrderSnapshotItem[]>([]);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const {
  isSavingOrder,
  canReorderSteps,
  hasUnsavedOrderChanges,
  reorderDisabledReason,
  suggestedAllInOnePageSize,
  handleShowAllForReorder,
  moveStepUp,
  moveStepDown,
  handleDiscardOrder,
  handleSaveOrder,
  getRowAttrs,
  getRowClass
} = useBuilderStepReorder({
  steps,
  initialStepsSnapshot,
  selectedBuilderId,
  statusFilter,
  currentPage,
  itemsPerPage,
  totalCount,
  totalPages,
  canEditStep,
  refetch: () => fetchSteps()
});

// URL-driven modal state (Builder Steps use numeric ID endpoints)
const modalState = useAdminModalState<BuilderStep>({
  getItems: async (identifier) => {
    const stepId = parsePositiveIntOrNull(identifier);
    if (!stepId) return null;

    const rawMode = route.query.modal ?? route.query.action;
    const mode = typeof rawMode === 'string' ? rawMode.trim() : '';
    if (mode === 'view' && !canViewSteps.value) return null;
    if (mode === 'edit' && !canEditStep.value) return null;
    if (mode === 'delete' && !canDeleteStep.value) return null;

    return await builderService.getBuilderStep(stepId);
  },
  onResolveError: (_identifier, err) => {
    if (err) {
      handleApiError(err, 'Failed to load builder step details.');
    }
    modalState.closeModal({ replace: true });
  }
});

// Create / Edit form state
const formBuilderId = ref<string>('');
const formName = ref('');
const formSlug = ref('');
const formDescription = ref('');
const formDisplayOrder = ref<string>('');
const formIsRequired = ref(true);
const formMinQty = ref<string>('1');
const formMaxQty = ref<string>('1');
const formIsActive = ref(true);
const formGroupId = ref('');
const formError = ref<string | null>(null);
const fieldErrors = ref<StepFieldErrors>({});
const isSubmitting = ref(false);
const liveSlugError = computed(() => fieldErrors.value.slug || getSlugValidationError(formSlug.value));

// Step groups (e.g. "Core Components") of every builder: names for the Group column, options for the form.
const allGroups = ref<BuilderStepGroup[]>([]);

const fetchAllGroups = async () => {
  if (!canViewGroups.value) return;
  try {
    allGroups.value = await builderService.getBuilderStepGroups();
  } catch {
    allGroups.value = [];
  }
};

const groupNameById = computed(() => new Map(allGroups.value.map((group) => [group.id, decodeHtmlEntities(group.name)])));

const getGroupLabel = (groupId: number | null | undefined): string =>
  groupId !== null && groupId !== undefined ? (groupNameById.value.get(groupId) ?? `Group #${groupId}`) : '—';

// "New group" under the Group select: add the created group and select it.
const handleGroupCreated = (group: BuilderStepGroup) => {
  allGroups.value = [...allGroups.value, group];
  formGroupId.value = String(group.id);
  clearFieldError('group');
};

const formGroups = computed(() => {
  const builderId = Number(formBuilderId.value);
  return Number.isFinite(builderId) && builderId > 0 ? allGroups.value.filter((group) => group.builder === builderId) : [];
});

// A group belongs to one builder, so changing the create form's builder drops a group from another builder.
watch(formGroups, (options) => {
  if (formGroupId.value && !options.some((group) => String(group.id) === formGroupId.value)) {
    formGroupId.value = '';
  }
});

// Delete modal state
const deleteError = ref<string | null>(null);
const isDeleting = ref(false);

const canLaunchCreate = computed(
  () => canCreateStep.value && (selectedBuilderId.value !== null || canViewBuilders.value)
);

const isFormOpen = computed(() => {
  if (modalState.isCreate.value && canCreateStep.value) return true;
  if (
    modalState.isEdit.value &&
    canEditStep.value &&
    (!!modalState.activeEntity.value || modalState.isResolving.value)
  ) {
    return true;
  }
  return false;
});

const isViewOpen = computed(
  () =>
    modalState.isView.value &&
    canViewSteps.value &&
    (!!modalState.activeEntity.value || modalState.isResolving.value)
);

const isDeleteOpen = computed(
  () =>
    modalState.isDelete.value &&
    canDeleteStep.value &&
    (!!modalState.activeEntity.value || modalState.isResolving.value)
);

const resetForm = (entity?: BuilderStep | null) => {
  isModalBuilderOpen.value = false;
  modalBuilderFilterText.value = '';

  if (entity) {
    formBuilderId.value = String(entity.builder);
    formName.value = decodeHtmlEntities(entity.name || '');
    formSlug.value = entity.slug ?? '';
    formDescription.value = entity.description ? decodeHtmlEntities(entity.description) : '';
    formDisplayOrder.value = String(entity.display_order ?? 1);
    formIsRequired.value = Boolean(entity.is_required);
    formMinQty.value = String(entity.minimum_quantity ?? 1);
    formMaxQty.value = String(entity.maximum_quantity ?? 1);
    formIsActive.value = Boolean(entity.is_active);
    formGroupId.value = entity.group !== null && entity.group !== undefined ? String(entity.group) : '';
  } else {
    formBuilderId.value = selectedBuilderId.value !== null ? String(selectedBuilderId.value) : '';
    formName.value = '';
    formSlug.value = '';
    formDescription.value = '';
    formDisplayOrder.value = '';
    formIsRequired.value = true;
    formMinQty.value = '1';
    formMaxQty.value = '1';
    formIsActive.value = true;
    formGroupId.value = '';
  }
  formError.value = null;
  fieldErrors.value = {};
};

const clearFieldError = (field: keyof StepFieldErrors) => {
  if (fieldErrors.value[field]) {
    const { [field]: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
  if (formError.value) {
    formError.value = null;
  }
};

// Focus the first field the admin still has to fill in once the form modal has rendered:
// the Builder picker (or numeric Builder ID) when no builder is chosen yet, otherwise Name.
const focusFirstFormField = async () => {
  if (typeof window === 'undefined') return;
  await nextTick();
  if (modalState.isCreate.value && !formBuilderId.value) {
    if (canViewBuilders.value) {
      // Deferred past the click that opened the modal, so the outside-click handler
      // does not immediately close the picker again.
      setTimeout(() => {
        if (modalState.isCreate.value && !isModalBuilderOpen.value) toggleModalBuilderDropdown();
      });
    } else {
      formModalRef.value?.builderIdInputRef?.focus();
    }
    return;
  }
  formModalRef.value?.nameInputRef?.focus();
};

watch(
  () => modalState.isCreate.value,
  (isOpen) => {
    if (isOpen) {
      resetForm();
      if (canViewBuilders.value) {
        ensureBuildersFirstPageLoaded();
      }
      focusFirstFormField();
    }
  },
  { immediate: true }
);

watch(
  [() => modalState.isEdit.value, () => modalState.activeEntity.value],
  ([isEdit, entity]) => {
    if (isEdit && entity) {
      resetForm(entity);
      focusFirstFormField();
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

const fetchSteps = async () => {
  if (!canViewSteps.value) {
    steps.value = [];
    initialStepsSnapshot.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    return;
  }

  // Without view_builder permission, require an explicit Builder ID context before listing
  if (!canViewBuilders.value && selectedBuilderId.value === null) {
    steps.value = [];
    initialStepsSnapshot.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    isLoading.value = false;
    return;
  }

  const currentEpoch = ++fetchEpoch;
  isLoading.value = true;
  errorMsg.value = null;

  try {
    const params: BuilderStepQueryParams = {
      page: currentPage.value,
      page_size: itemsPerPage.value
    };
    if (selectedBuilderId.value !== null) {
      params.builder = selectedBuilderId.value;
    }
    if (statusFilter.value === 'active') {
      params.is_active = true;
    } else if (statusFilter.value === 'inactive') {
      params.is_active = false;
    }

    const res = await builderService.getBuilderSteps(params);
    if (currentEpoch !== fetchEpoch) return;

    const list = Array.isArray(res.results) ? res.results : [];
    steps.value = list;
    initialStepsSnapshot.value = list.map((item) => ({
      id: item.id,
      display_order: item.display_order
    }));
    totalCount.value = Number.isFinite(res.count) ? res.count : 0;
  } catch (err: unknown) {
    if (currentEpoch !== fetchEpoch) return;
    errorMsg.value = extractErrorMessage(err, 'Failed to fetch builder steps.');
    steps.value = [];
    initialStepsSnapshot.value = [];
    totalCount.value = 0;
  } finally {
    if (currentEpoch === fetchEpoch) {
      isLoading.value = false;
    }
  }
};

const handleSelectToolbarBuilder = (builderId: number | null) => {
  if (hasUnsavedOrderChanges.value || isSavingOrder.value) return;
  selectedBuilderId.value = builderId;
  manualBuilderIdInput.value = builderId !== null ? String(builderId) : '';
  manualBuilderError.value = null;
  isToolbarBuilderOpen.value = false;
  toolbarBuilderFilterText.value = '';
};

const handleApplyManualBuilderId = () => {
  if (hasUnsavedOrderChanges.value || isSavingOrder.value) return;
  const parsed = parsePositiveIntOrNull(manualBuilderIdInput.value);
  if (parsed === null) {
    manualBuilderError.value = 'Enter a valid positive numeric Builder ID.';
    return;
  }
  manualBuilderError.value = null;
  selectedBuilderId.value = parsed;
};

const handleClearManualBuilderId = () => {
  if (hasUnsavedOrderChanges.value || isSavingOrder.value) return;
  manualBuilderIdInput.value = '';
  manualBuilderError.value = null;
  selectedBuilderId.value = null;
};

const handleSelectModalBuilder = (builderId: number) => {
  formBuilderId.value = String(builderId);
  clearFieldError('builder');
  isModalBuilderOpen.value = false;
  modalBuilderFilterText.value = '';
  // Builder chosen: continue with Name.
  nextTick(() => formModalRef.value?.nameInputRef?.focus());
};

const handleSubmit = async () => {
  const isEditing = modalState.isEdit.value;
  const editingEntity = isEditing ? modalState.activeEntity.value : null;
  const requiredPermission = isEditing ? PERM_CHANGE : PERM_ADD;

  if (!hasPermission(requiredPermission)) {
    formError.value = `Access denied. The ${requiredPermission} permission is required.`;
    return;
  }

  if (isEditing && !editingEntity) {
    formError.value = 'No builder step selected for editing.';
    return;
  }

  const trimmedName = formName.value.trim();
  const trimmedSlug = formSlug.value.trim();
  const trimmedDescription = formDescription.value.trim();
  const parsedBuilder = isEditing ? editingEntity!.builder : parsePositiveIntOrNull(formBuilderId.value);
  const parsedOrder = parseOptionalNonNegativeInt(formDisplayOrder.value);
  const parsedMinQty = parseOptionalNonNegativeInt(formMinQty.value);
  const parsedMaxQty = parseOptionalNonNegativeInt(formMaxQty.value);

  const nextFieldErrors: StepFieldErrors = {};

  if (!isEditing && !parsedBuilder) {
    nextFieldErrors.builder = 'A valid Builder is required.';
  }
  if (!trimmedName) {
    nextFieldErrors.name = 'Step name is required.';
  }
  if (isEditing && !trimmedSlug) {
    nextFieldErrors.slug = 'Slug is required when updating a builder step.';
  }
  const slugFormatError = getSlugValidationError(trimmedSlug);
  if (slugFormatError) {
    nextFieldErrors.slug = slugFormatError;
  }
  if (!parsedOrder.valid) {
    nextFieldErrors.display_order = 'Display order must be a whole number (0 or greater).';
  }
  if (!parsedMinQty.valid) {
    nextFieldErrors.minimum_quantity = 'Minimum quantity must be a whole number (0 or greater).';
  }
  if (!parsedMaxQty.valid) {
    nextFieldErrors.maximum_quantity = 'Maximum quantity must be a whole number (0 or greater).';
  }

  const effectiveMin = parsedMinQty.provided ? parsedMinQty.value : 1;
  const effectiveMax = parsedMaxQty.provided ? parsedMaxQty.value : 1;
  if (
    parsedMinQty.valid &&
    parsedMaxQty.valid &&
    effectiveMin !== undefined &&
    effectiveMax !== undefined &&
    effectiveMax < effectiveMin
  ) {
    nextFieldErrors.maximum_quantity =
      'Maximum quantity must be greater than or equal to minimum quantity.';
  }

  if (Object.keys(nextFieldErrors).length > 0) {
    fieldErrors.value = nextFieldErrors;
    formError.value =
      nextFieldErrors.builder ||
      nextFieldErrors.name ||
      nextFieldErrors.slug ||
      nextFieldErrors.display_order ||
      nextFieldErrors.minimum_quantity ||
      nextFieldErrors.maximum_quantity ||
      'Please correct the highlighted fields.';
    return;
  }

  if (isSubmitting.value) return;
  isSubmitting.value = true;
  formError.value = null;
  fieldErrors.value = {};

  const fallback = isEditing ? 'Failed to update builder step.' : 'Failed to create builder step.';

  try {
    if (isEditing && editingEntity) {
      const payload: UpdateBuilderStepPayload = {
        name: trimmedName,
        slug: trimmedSlug,
        description: trimmedDescription,
        is_required: formIsRequired.value,
        is_active: formIsActive.value
      };
      // Only sent when the Group select was shown, so a user who cannot see groups never clears one.
      if (canViewGroups.value) {
        payload.group = formGroupId.value ? Number(formGroupId.value) : null;
      }
      if (parsedOrder.provided && parsedOrder.value !== undefined) {
        payload.display_order = parsedOrder.value;
      }
      if (parsedMinQty.provided && parsedMinQty.value !== undefined) {
        payload.minimum_quantity = parsedMinQty.value;
      }
      if (parsedMaxQty.provided && parsedMaxQty.value !== undefined) {
        payload.maximum_quantity = parsedMaxQty.value;
      }

      await builderService.updateBuilderStep(editingEntity.id, payload, true);
      toastSuccess('Builder step updated successfully.');
    } else {
      const payload: CreateBuilderStepPayload = {
        builder: parsedBuilder!,
        name: trimmedName,
        is_required: formIsRequired.value
      };
      if (formGroupId.value) {
        payload.group = Number(formGroupId.value);
      }
      if (trimmedSlug) {
        payload.slug = trimmedSlug;
      }
      if (trimmedDescription) {
        payload.description = trimmedDescription;
      }
      if (parsedOrder.provided && parsedOrder.value !== undefined) {
        payload.display_order = parsedOrder.value;
      }
      if (parsedMinQty.provided && parsedMinQty.value !== undefined) {
        payload.minimum_quantity = parsedMinQty.value;
      }
      if (parsedMaxQty.provided && parsedMaxQty.value !== undefined) {
        payload.maximum_quantity = parsedMaxQty.value;
      }

      await builderService.createBuilderStep(payload);
      toastSuccess('Builder step created successfully.');
    }

    await modalState.closeModal();
    await fetchSteps();
  } catch (err: unknown) {
    fieldErrors.value = extractStepFieldErrors(err);
    formError.value = extractErrorMessage(err, fallback);
    handleApiError(err, fallback);
  } finally {
    isSubmitting.value = false;
  }
};

const handleToggleActive = async (step: BuilderStep) => {
  if (!canEditStep.value || togglingStepId.value !== null || isSavingOrder.value) return;

  togglingStepId.value = step.id;
  const nextActive = !step.is_active;

  try {
    const updated = await builderService.updateBuilderStep(step.id, { is_active: nextActive }, true);
    const idx = steps.value.findIndex((item) => item.id === step.id);
    if (idx !== -1) {
      steps.value[idx] = {
        ...steps.value[idx],
        ...updated
      };
    }
    if (modalState.activeEntity.value?.id === step.id) {
      modalState.activeEntity.value = {
        ...modalState.activeEntity.value,
        ...updated
      };
    }
    toastSuccess(updated.is_active ? 'Builder step activated.' : 'Builder step deactivated.');
    if (statusFilter.value !== 'all') {
      await fetchSteps();
    }
  } catch (err: unknown) {
    handleApiError(err, 'Failed to update builder step status.');
  } finally {
    togglingStepId.value = null;
  }
};

const handleToggleRequired = async (step: BuilderStep) => {
  if (!canEditStep.value || togglingRequiredStepId.value !== null || isSavingOrder.value) return;

  togglingRequiredStepId.value = step.id;

  try {
    const updated = await builderService.updateBuilderStep(step.id, { is_required: !step.is_required }, true);
    const idx = steps.value.findIndex((item) => item.id === step.id);
    if (idx !== -1) {
      steps.value[idx] = {
        ...steps.value[idx],
        ...updated
      };
    }
    if (modalState.activeEntity.value?.id === step.id) {
      modalState.activeEntity.value = {
        ...modalState.activeEntity.value,
        ...updated
      };
    }
    toastSuccess(updated.is_required ? 'Builder step is now required.' : 'Builder step is now optional.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to update builder step rule.');
  } finally {
    togglingRequiredStepId.value = null;
  }
};

const handleDelete = async () => {
  if (!hasPermission(PERM_DELETE)) {
    deleteError.value = `Access denied. The ${PERM_DELETE} permission is required to delete a builder step.`;
    return;
  }

  const step = modalState.activeEntity.value;
  if (!step || isDeleting.value) return;

  isDeleting.value = true;
  deleteError.value = null;

  try {
    await builderService.deleteBuilderStep(step.id);
    toastSuccess('Builder step deleted successfully.');
    deleteError.value = null;
    await modalState.closeModal();

    if (steps.value.length === 1 && currentPage.value > 1) {
      currentPage.value -= 1;
    } else {
      await fetchSteps();
    }
  } catch (err: unknown) {
    const message = extractErrorMessage(err, 'Failed to delete builder step.');
    deleteError.value = message;
    handleApiError(err, 'Failed to delete builder step.');
  } finally {
    isDeleting.value = false;
  }
};


// Synchronize filters, pagination, and route query cleanly
let isHydratingFromRoute = false;

watch([selectedBuilderId, statusFilter, itemsPerPage], () => {
  if (isHydratingFromRoute) return;
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    fetchSteps();
  }
});

watch(currentPage, () => {
  if (isHydratingFromRoute) return;
  fetchSteps();
});

watch([selectedBuilderId, statusFilter, currentPage, itemsPerPage], () => {
  const query: Record<string, string | string[] | undefined> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') {
      query[key] = value;
    }
  }

  const nextBuilderStr = selectedBuilderId.value !== null ? String(selectedBuilderId.value) : undefined;
  const nextIsActiveStr =
    statusFilter.value === 'active' ? 'true' : statusFilter.value === 'inactive' ? 'false' : undefined;
  const nextPageStr = currentPage.value !== 1 ? String(currentPage.value) : undefined;
  const nextPageSizeStr = itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined;

  if (
    query.builder === nextBuilderStr &&
    query.is_active === nextIsActiveStr &&
    query.status === undefined &&
    query.page === nextPageStr &&
    query.pageSize === nextPageSizeStr
  ) {
    return;
  }

  if (nextBuilderStr) query.builder = nextBuilderStr;
  else delete query.builder;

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
    const nextBuilder = parsePositiveIntOrNull(q.builder);
    const nextStatus = parseStatusFilter(q);
    const nextPage = parsePositiveInt(q.page, 1);
    const nextPageSize = parsePageSize(q.pageSize);

    const changed =
      selectedBuilderId.value !== nextBuilder ||
      statusFilter.value !== nextStatus ||
      currentPage.value !== nextPage ||
      itemsPerPage.value !== nextPageSize;

    if (!changed) return;

    isHydratingFromRoute = true;
    selectedBuilderId.value = nextBuilder;
    manualBuilderIdInput.value = nextBuilder !== null ? String(nextBuilder) : '';
    statusFilter.value = nextStatus;
    currentPage.value = nextPage;
    itemsPerPage.value = nextPageSize;
    nextTick(() => {
      isHydratingFromRoute = false;
      fetchSteps();
    });
  }
);

const onDocumentClick = (event: MouseEvent) => {
  const target = event.target as Node | null;
  if (
    isToolbarBuilderOpen.value &&
    filterBarRef.value?.toolbarBuilderContainerRef &&
    target &&
    !filterBarRef.value.toolbarBuilderContainerRef.contains(target)
  ) {
    isToolbarBuilderOpen.value = false;
  }
  if (
    isModalBuilderOpen.value &&
    formModalRef.value?.modalBuilderContainerRef &&
    target &&
    !formModalRef.value.modalBuilderContainerRef.contains(target)
  ) {
    isModalBuilderOpen.value = false;
  }
};

const onDocumentKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    if (isToolbarBuilderOpen.value) {
      isToolbarBuilderOpen.value = false;
    }
    if (isModalBuilderOpen.value) {
      isModalBuilderOpen.value = false;
      event.stopPropagation();
    }
  }
};

onMounted(() => {
  if (typeof window !== 'undefined') {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown, true);
  }
  if (canViewSteps.value) {
    fetchSteps();
    fetchAllGroups();
    fetchAllBuilders();
    if (canViewBuilders.value && selectedBuilderId.value !== null) {
      ensureBuildersFirstPageLoaded();
    }
  }
});

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    document.removeEventListener('click', onDocumentClick);
    document.removeEventListener('keydown', onDocumentKeydown, true);
  }
});

const tableColumns = computed<UiTableColumn<BuilderStep>[]>(() => {
  const cols: UiTableColumn<BuilderStep>[] = [];

  if (canReorderSteps.value) {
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
    { key: 'name', label: 'Step', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'slug', label: 'Slug', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'builder', label: 'Builder', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    ...(canViewGroups.value ? [{ key: 'group', label: 'Group', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' }] : []),
    { key: 'is_required', label: 'Rule', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'quantity', label: 'Qty (Min–Max)', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
    { key: 'is_active', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' }
  );

  if (canViewSteps.value || canEditStep.value || canDeleteStep.value) {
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
          Builder Steps
        </h1>
      </div>
    </template>

    <template #header-actions>
      <div class="flex flex-wrap items-center gap-2">
        <UiButton
          v-if="canCreateStep"
          variant="primary"
          class="rounded-xl h-9 px-3.5 gap-1.5 font-bold text-xs"
          :disabled="!canLaunchCreate || hasUnsavedOrderChanges || isSavingOrder"
          :title="!canLaunchCreate ? 'Enter a valid Builder ID first to create a step' : 'Add Builder Step'"
          @click="modalState.openCreate()"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Step</span>
        </UiButton>
        <UiButton
          v-if="canViewSteps"
          variant="outline"
          class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs"
          :disabled="isLoading || isSavingOrder || hasUnsavedOrderChanges || (!canViewBuilders && selectedBuilderId === null)"
          @click="fetchSteps"
        >
          <RefreshCw :class="['w-3.5 h-3.5', isLoading && 'animate-spin']" />
          <span>Refresh</span>
        </UiButton>
      </div>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <!-- Permission Denied State -->
      <div
        v-if="!canViewSteps"
        class="bg-card border border-border rounded-xl p-8 sm:p-10 text-center max-w-xl mx-auto my-8"
      >
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-4">
          <ShieldAlert class="w-6 h-6" />
        </div>
        <h2 class="text-[20px] font-display font-bold text-foreground">Access Restricted</h2>
        <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
          You do not have the <code class="font-mono text-foreground">{{ PERM_VIEW }}</code> permission required to view builder steps.
        </p>
      </div>

      <template v-else>
        <!-- Builder Context & Filters Bar -->
        <BuilderStepFilterBar
          ref="filterBarRef"
          v-model:is-open="isToolbarBuilderOpen"
          v-model:filter-text="toolbarBuilderFilterText"
          v-model:manual-builder-id-input="manualBuilderIdInput"
          v-model:status-filter="statusFilter"
          v-model:items-per-page="itemsPerPage"
          :can-view-builders="canViewBuilders"
          :selected-builder-id="selectedBuilderId"
          :selected-builder-label="getBuilderDisplayLabel(selectedBuilderId)"
          :is-locked="hasUnsavedOrderChanges || isSavingOrder"
          :total-count="totalCount"
          :filtered-builders="filteredToolbarBuilders"
          :builder-pagination="builderPagination"
          @toggle="toggleToolbarBuilderDropdown"
          @select="handleSelectToolbarBuilder"
          @apply-manual="handleApplyManualBuilderId"
          @clear-manual="handleClearManualBuilderId"
        />

        <p v-if="manualBuilderError" class="text-xs font-semibold text-destructive px-1">
          {{ manualBuilderError }}
        </p>

        <!-- Missing Builder Context Prompt (only when user lacks view_builder and no ?builder= is set) -->
        <div
          v-if="!canViewBuilders && selectedBuilderId === null"
          class="bg-card border border-border rounded-xl p-8 text-center max-w-xl mx-auto my-6 space-y-4"
        >
          <div class="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <Layers class="w-6 h-6" />
          </div>
          <div>
            <h2 class="text-[20px] font-display font-bold text-foreground">Builder Context Required</h2>
            <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
              Your account can manage Builder Steps, but does not have <code class="font-mono text-foreground">{{ PERM_VIEW_BUILDER }}</code> permission to browse Builders. Enter a numeric Builder ID to load and manage its steps.
            </p>
          </div>
          <form class="flex items-center justify-center gap-2 pt-1" @submit.prevent="handleApplyManualBuilderId">
            <input
              v-model="manualBuilderIdInput"
              type="number"
              min="1"
              step="1"
              placeholder="e.g. 1"
              aria-label="Enter numeric Builder ID"
              class="h-10 w-36 px-3.5 bg-background border border-input rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20"
            />
            <UiButton type="submit" variant="primary" class="h-10 px-4 rounded-xl text-xs font-bold">
              Load Steps
            </UiButton>
          </form>
        </div>

        <template v-else>
          <!-- Reorder Limitation Notice (when editing single builder steps across partial filter/pages) -->
          <BuilderStepReorderNotices
            :reorder-disabled-reason="reorderDisabledReason"
            :is-loading="isLoading"
            :error-msg="errorMsg"
            :status-filter="statusFilter"
            :suggested-all-in-one-page-size="suggestedAllInOnePageSize"
            :has-unsaved-order-changes="hasUnsavedOrderChanges"
            :is-saving-order="isSavingOrder"
            :builder-label="getBuilderDisplayLabel(selectedBuilderId)"
            @show-all-statuses="statusFilter = 'all'"
            @show-all-on-page="handleShowAllForReorder"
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
              <p class="text-lg font-bold text-foreground">Failed to Load Builder Steps</p>
              <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
            </div>
            <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchSteps">
              Try Again
            </UiButton>
          </div>

          <!-- Paginated Builder Steps Table -->
          <BuilderStepsTable
            v-else
            v-model:current-page="currentPage"
            :columns="tableColumns"
            :steps="steps"
            :is-loading="isLoading"
            :row-attrs="getRowAttrs"
            :row-class="getRowClass"
            :selected-builder-id="selectedBuilderId"
            :has-unsaved-order-changes="hasUnsavedOrderChanges"
            :is-saving-order="isSavingOrder"
            :can-view-steps="canViewSteps"
            :can-edit-step="canEditStep"
            :can-delete-step="canDeleteStep"
            :can-launch-create="canLaunchCreate"
            :toggling-step-id="togglingStepId"
            :toggling-required-step-id="togglingRequiredStepId"
            :total-pages="totalPages"
            :total-count="totalCount"
            :items-per-page="itemsPerPage"
            :get-builder-label="getBuilderDisplayLabel"
            :get-group-label="getGroupLabel"
            @move-up="moveStepUp"
            @move-down="moveStepDown"
            @view="modalState.openView"
            @edit="modalState.openEdit"
            @delete="modalState.openDelete"
            @create="modalState.openCreate()"
            @select-builder="handleSelectToolbarBuilder"
            @toggle-required="handleToggleRequired"
            @toggle-active="handleToggleActive"
          />
        </template>
      </template>
    </div>

    <!-- Create / Edit Builder Step Modal -->
    <BuilderStepFormModal
      ref="formModalRef"
      v-model:builder-id="formBuilderId"
      v-model:name="formName"
      v-model:slug="formSlug"
      v-model:description="formDescription"
      v-model:display-order="formDisplayOrder"
      v-model:min-qty="formMinQty"
      v-model:max-qty="formMaxQty"
      v-model:is-required="formIsRequired"
      v-model:is-active="formIsActive"
      v-model:group-id="formGroupId"
      v-model:is-builder-open="isModalBuilderOpen"
      v-model:filter-text="modalBuilderFilterText"
      :is-open="isFormOpen"
      :is-edit="modalState.isEdit.value"
      :is-create="modalState.isCreate.value"
      :is-resolving="modalState.isResolving.value"
      :step="modalState.activeEntity.value"
      :is-submitting="isSubmitting"
      :form-error="formError"
      :field-errors="fieldErrors"
      :live-slug-error="liveSlugError"
      :can-view-builders="canViewBuilders"
      :can-view-groups="canViewGroups"
      :form-groups="formGroups"
      :filtered-builders="filteredModalBuilders"
      :builder-pagination="builderPagination"
      :get-builder-display-label="getBuilderDisplayLabel"
      @close="modalState.closeModal()"
      @submit="handleSubmit"
      @toggle-builder-dropdown="toggleModalBuilderDropdown"
      @select-builder="handleSelectModalBuilder"
      @group-created="handleGroupCreated"
      @clear-error="clearFieldError"
    />

    <!-- View Step Details Modal -->
    <BuilderStepViewModal
      :is-open="isViewOpen"
      :step="modalState.activeEntity.value"
      :is-resolving="modalState.isResolving.value"
      :builder-label="getBuilderDisplayLabel(modalState.activeEntity.value?.builder)"
      :group-label="getGroupLabel(modalState.activeEntity.value?.group)"
      :can-view-groups="canViewGroups"
      :can-edit-step="canEditStep"
      :can-delete-step="canDeleteStep"
      :toggling-required-step-id="togglingRequiredStepId"
      :is-saving-order="isSavingOrder"
      @close="modalState.closeModal()"
      @toggle-required="handleToggleRequired"
      @edit="modalState.openEdit"
      @delete="modalState.openDelete"
    />

    <!-- Soft-Delete Confirmation Modal -->
    <BuilderStepDeleteModal
      :is-open="isDeleteOpen"
      :step="modalState.activeEntity.value"
      :is-resolving="modalState.isResolving.value"
      :is-deleting="isDeleting"
      :delete-error="deleteError"
      @close="modalState.closeModal()"
      @confirm="handleDelete"
    />
  </NuxtLayout>
</template>
