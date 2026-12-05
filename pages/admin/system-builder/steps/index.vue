<!-- File: /pages/admin/system-builder/steps/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import {
  Layers,
  Plus,
  RefreshCw,
  Eye,
  Pencil,
  Power,
  Trash2,
  AlertCircle,
  Loader2,
  X,
  ShieldAlert,
  FileText,
  FolderTree,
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
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useToast } from '@/composables/useToast';
import { cn, decodeHtmlEntities, formatDateTime, getSlugValidationError, lowercaseInputValue } from '@/utils';
import type {
  SystemBuilder,
  BuilderStep,
  BuilderStepGroup,
  BuilderStepQueryParams,
  CreateBuilderStepPayload,
  UpdateBuilderStepPayload
} from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import UiButton from '@/components/ui/Button.vue';
import BuilderStepCategoriesPanel from '@/components/admin/BuilderStepCategoriesPanel.vue';
import StepGroupQuickAdd from '@/components/admin/StepGroupQuickAdd.vue';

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

interface StepFieldErrors {
  builder?: string;
  group?: string;
  name?: string;
  slug?: string;
  description?: string;
  display_order?: string;
  is_required?: string;
  minimum_quantity?: string;
  maximum_quantity?: string;
  is_active?: string;
}

const STEP_ERROR_FIELDS: Array<keyof StepFieldErrors> = [
  'builder',
  'group',
  'name',
  'slug',
  'description',
  'display_order',
  'is_required',
  'minimum_quantity',
  'maximum_quantity',
  'is_active'
];

const extractStepFieldErrors = (err: unknown): StepFieldErrors => {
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

  const parsed: StepFieldErrors = {};
  for (const key of STEP_ERROR_FIELDS) {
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
const { hasPermission } = useAdminPermissions();
const { toastSuccess, toastError, handleApiError, extractErrorMessage } = useToast();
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
const toolbarBuilderContainerRef = ref<HTMLElement | null>(null);
const modalBuilderContainerRef = ref<HTMLElement | null>(null);
const toolbarBuilderSearchRef = ref<HTMLInputElement | null>(null);
const modalBuilderSearchRef = ref<HTMLInputElement | null>(null);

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
    toolbarBuilderSearchRef.value?.focus();
  }
};

const toggleModalBuilderDropdown = async () => {
  if (!canViewBuilders.value || isSubmitting.value) return;
  isModalBuilderOpen.value = !isModalBuilderOpen.value;
  if (isModalBuilderOpen.value) {
    isToolbarBuilderOpen.value = false;
    await ensureBuildersFirstPageLoaded();
    await nextTick();
    modalBuilderSearchRef.value?.focus();
  }
};

// Reordering state (following Banners reorder UX with strict safety guards)
interface StepOrderSnapshotItem {
  id: number;
  display_order: number;
}

const initialStepsSnapshot = ref<StepOrderSnapshotItem[]>([]);
const draggedStepId = ref<number | null>(null);
const dragOverStepId = ref<number | null>(null);
const isSavingOrder = ref(false);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const canReorderSteps = computed(() => {
  if (!canEditStep.value) return false;
  if (selectedBuilderId.value === null) return false;
  if (statusFilter.value !== 'all') return false;
  if (currentPage.value !== 1) return false;
  if (totalPages.value > 1) return false;
  if (steps.value.length < 2) return false;
  if (steps.value.length !== totalCount.value) return false;
  return true;
});

const hasUnsavedOrderChanges = computed(() => {
  if (!canReorderSteps.value) return false;
  if (initialStepsSnapshot.value.length === 0 || steps.value.length !== initialStepsSnapshot.value.length) {
    return false;
  }
  return steps.value.some((step, idx) => step.id !== initialStepsSnapshot.value[idx]?.id);
});

const reorderDisabledReason = computed<string | null>(() => {
  if (!canEditStep.value || selectedBuilderId.value === null || totalCount.value <= 1) return null;
  if (canReorderSteps.value) return null;
  if (statusFilter.value !== 'all') {
    return 'Clear the active/inactive status filter to safely reorder all sibling steps for this builder.';
  }
  if (currentPage.value !== 1 || totalPages.value > 1 || steps.value.length !== totalCount.value) {
    return 'Reordering is disabled while steps span multiple pages so an incomplete sibling sequence is never saved.';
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

const nameInputRef = ref<HTMLInputElement | null>(null);
const builderIdInputRef = ref<HTMLInputElement | null>(null);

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
      builderIdInputRef.value?.focus();
    }
    return;
  }
  nameInputRef.value?.focus();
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
  nextTick(() => nameInputRef.value?.focus());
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

// Drag & drop + accessible Up/Down Reordering handlers
const applyLocalStepReorder = (fromIndex: number, toIndex: number) => {
  if (!canReorderSteps.value || isSavingOrder.value) return;
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= steps.value.length || toIndex >= steps.value.length) return;
  if (fromIndex === toIndex) return;

  const list = [...steps.value];
  const [moved] = list.splice(fromIndex, 1);
  if (!moved) return;

  list.splice(toIndex, 0, moved);
  steps.value = list.map((item, idx) => ({
    ...item,
    display_order: idx + 1
  }));
};

const moveStepUp = (index: number) => {
  applyLocalStepReorder(index, index - 1);
};

const moveStepDown = (index: number) => {
  applyLocalStepReorder(index, index + 1);
};

const handleDragStart = (event: DragEvent, step: BuilderStep) => {
  if (!canReorderSteps.value || isSavingOrder.value) return;
  draggedStepId.value = step.id;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(step.id));
  }
};

const handleDragOver = (event: DragEvent, targetStep: BuilderStep) => {
  event.preventDefault();
  if (!canReorderSteps.value || isSavingOrder.value) return;
  if (draggedStepId.value !== null && draggedStepId.value !== targetStep.id) {
    dragOverStepId.value = targetStep.id;
  }
};

const handleDragLeave = (_event: DragEvent, targetStep: BuilderStep) => {
  if (dragOverStepId.value === targetStep.id) {
    dragOverStepId.value = null;
  }
};

const handleDrop = (event: DragEvent, targetStep: BuilderStep) => {
  event.preventDefault();
  if (!canReorderSteps.value || isSavingOrder.value) return;
  if (draggedStepId.value === null || draggedStepId.value === targetStep.id) {
    draggedStepId.value = null;
    dragOverStepId.value = null;
    return;
  }

  const srcIndex = steps.value.findIndex((s) => s.id === draggedStepId.value);
  const tgtIndex = steps.value.findIndex((s) => s.id === targetStep.id);

  if (srcIndex !== -1 && tgtIndex !== -1) {
    applyLocalStepReorder(srcIndex, tgtIndex);
  }

  draggedStepId.value = null;
  dragOverStepId.value = null;
};

const handleDragEnd = () => {
  draggedStepId.value = null;
  dragOverStepId.value = null;
};

const handleDiscardOrder = () => {
  if (!initialStepsSnapshot.value.length || isSavingOrder.value) return;
  const map = new Map(steps.value.map((s) => [s.id, s]));
  const restored: BuilderStep[] = [];

  for (const snap of initialStepsSnapshot.value) {
    const existing = map.get(snap.id);
    if (existing) {
      restored.push({
        ...existing,
        display_order: snap.display_order
      });
    }
  }

  for (const step of steps.value) {
    if (!initialStepsSnapshot.value.some((snap) => snap.id === step.id)) {
      restored.push(step);
    }
  }

  steps.value = restored;
  toastSuccess('Step display order changes discarded.');
};

const handleSaveOrder = async () => {
  if (!canReorderSteps.value || !hasUnsavedOrderChanges.value || isSavingOrder.value) return;

  if (!canEditStep.value) {
    toastError('You do not have permission to reorder builder steps.');
    return;
  }

  // Defensive sibling-builder integrity check
  const activeBuilder = selectedBuilderId.value;
  if (activeBuilder === null || steps.value.some((s) => Number(s.builder) !== activeBuilder)) {
    toastError('Steps can only be reordered within a single Builder.');
    await fetchSteps();
    return;
  }

  let firstChangedIdx = -1;
  let lastChangedIdx = -1;
  for (let i = 0; i < steps.value.length; i++) {
    const step = steps.value[i];
    const snap = initialStepsSnapshot.value[i];
    if (!step) continue;
    const isChanged = !snap || step.id !== snap.id || snap.display_order !== i + 1;
    if (isChanged) {
      if (firstChangedIdx === -1) firstChangedIdx = i;
      lastChangedIdx = i;
    }
  }

  if (firstChangedIdx === -1) return;

  isSavingOrder.value = true;
  try {
    for (let i = firstChangedIdx; i <= lastChangedIdx; i++) {
      const targetStep = steps.value[i];
      if (!targetStep) continue;
      await builderService.reorderBuilderStep(targetStep.id, { display_order: i + 1 });
    }
    toastSuccess('Step display order saved successfully.');
    await fetchSteps();
  } catch (err: unknown) {
    handleApiError(err, 'Failed to save step display order.');
    await fetchSteps();
  } finally {
    isSavingOrder.value = false;
  }
};

const getRowAttrs = (item: BuilderStep) => {
  if (!canReorderSteps.value || isSavingOrder.value) {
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

const getRowClass = (item: BuilderStep) => {
  if (draggedStepId.value !== null && draggedStepId.value === item.id) {
    return 'opacity-40 bg-muted/60 dark:bg-muted/40';
  }
  if (dragOverStepId.value !== null && dragOverStepId.value === item.id) {
    return 'border-t-2 border-primary bg-primary/5 dark:bg-primary/10';
  }
  return '';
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
    toolbarBuilderContainerRef.value &&
    target &&
    !toolbarBuilderContainerRef.value.contains(target)
  ) {
    isToolbarBuilderOpen.value = false;
  }
  if (
    isModalBuilderOpen.value &&
    modalBuilderContainerRef.value &&
    target &&
    !modalBuilderContainerRef.value.contains(target)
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
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
          <!-- Left: Builder Context Selector -->
          <div class="flex flex-wrap items-center gap-2.5 min-w-0">
            <div class="flex items-center gap-2 shrink-0">
              <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <Layers class="w-4 h-4" />
              </div>
              <span class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Builder:
              </span>
            </div>

            <!-- Case 1: User has system_builder_api.view_builder (Paginated Builder Dropdown) -->
            <div
              v-if="canViewBuilders"
              ref="toolbarBuilderContainerRef"
              class="relative flex items-center gap-1.5 min-w-0"
            >
              <button
                type="button"
                class="h-9 px-3 bg-background border border-input rounded-lg text-xs font-semibold text-foreground flex items-center justify-between gap-2 min-w-[200px] sm:min-w-[240px] max-w-xs hover:bg-muted/40 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                :aria-expanded="isToolbarBuilderOpen"
                :disabled="hasUnsavedOrderChanges || isSavingOrder"
                @click="toggleToolbarBuilderDropdown"
              >
                <span class="truncate">
                  {{ selectedBuilderId !== null ? getBuilderDisplayLabel(selectedBuilderId) : 'All Builders' }}
                </span>
                <ChevronDown :class="['w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform', isToolbarBuilderOpen && 'rotate-180']" />
              </button>

              <button
                v-if="selectedBuilderId !== null"
                type="button"
                class="h-9 w-9 border border-input rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer disabled:opacity-50"
                title="Clear builder context filter"
                aria-label="Clear builder context filter"
                :disabled="hasUnsavedOrderChanges || isSavingOrder"
                @click="handleSelectToolbarBuilder(null)"
              >
                <X class="w-3.5 h-3.5" />
              </button>

              <!-- Paginated Dropdown Menu -->
              <div
                v-if="isToolbarBuilderOpen"
                class="absolute left-0 top-full mt-1.5 z-40 w-72 sm:w-80 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
              >
                <div class="p-2 border-b border-border bg-muted/20">
                  <div class="relative">
                    <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref="toolbarBuilderSearchRef"
                      v-model="toolbarBuilderFilterText"
                      type="text"
                      placeholder="Filter loaded builders..."
                      class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                    />
                  </div>
                </div>

                <div class="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
                  <button
                    type="button"
                    :class="cn(
                      'w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      selectedBuilderId === null ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
                    )"
                    @click="handleSelectToolbarBuilder(null)"
                  >
                    <span>All Builders</span>
                    <Check v-if="selectedBuilderId === null" class="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <button
                    v-for="b in filteredToolbarBuilders"
                    :key="b.id"
                    type="button"
                    :class="cn(
                      'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      selectedBuilderId === b.id ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
                    )"
                    @click="handleSelectToolbarBuilder(b.id)"
                  >
                    <div class="min-w-0">
                      <p class="font-semibold truncate">{{ decodeHtmlEntities(b.name) }}</p>
                      <p class="text-[10px] font-mono text-muted-foreground truncate">
                        #{{ b.id }} · {{ b.slug }}{{ b.is_active ? '' : ' · Inactive' }}
                      </p>
                    </div>
                    <Check v-if="selectedBuilderId === b.id" class="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <div
                    v-if="builderPagination.isLoading.value && builderPagination.items.value.length === 0"
                    class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
                  >
                    <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                    <span>Loading builders...</span>
                  </div>

                  <div
                    v-else-if="filteredToolbarBuilders.length === 0 && !builderPagination.isLoading.value"
                    class="py-3 text-center text-xs text-muted-foreground"
                  >
                    No loaded builders match your filter.
                  </div>

                  <UiInfiniteScroll
                    :has-more="builderPagination.hasMore.value"
                    :is-loading="builderPagination.isFetchingNextPage.value"
                    :error="builderPagination.error.value"
                    end-text="All builders loaded"
                    @load-more="builderPagination.loadNextPage"
                    @retry="builderPagination.loadNextPage"
                  />
                </div>
              </div>
            </div>

            <!-- Case 2: User lacks view_builder permission (Numeric Builder ID context input) -->
            <form
              v-else
              class="flex flex-wrap items-center gap-2"
              @submit.prevent="handleApplyManualBuilderId"
            >
              <span
                v-if="selectedBuilderId !== null"
                class="text-xs font-semibold text-foreground px-2.5 py-1.5 rounded-lg bg-muted/50 border border-border"
              >
                Builder #{{ selectedBuilderId }}
              </span>
              <input
                v-model="manualBuilderIdInput"
                type="number"
                min="1"
                step="1"
                placeholder="Builder ID"
                aria-label="Numeric Builder ID"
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
                v-if="selectedBuilderId !== null"
                type="button"
                class="h-9 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                :disabled="hasUnsavedOrderChanges || isSavingOrder"
                @click="handleClearManualBuilderId"
              >
                Clear
              </button>
            </form>

            <span v-if="selectedBuilderId !== null" class="text-[11px] text-muted-foreground">
              {{ totalCount }} {{ totalCount === 1 ? 'step' : 'steps' }}
            </span>
          </div>

          <!-- Right: Documented is_active Filter & Standard Page-Size Selector -->
          <div class="flex flex-wrap items-center gap-3 self-end lg:self-center">
            <div class="flex items-center gap-2">
              <label for="steps-status-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                Status:
              </label>
              <select
                id="steps-status-filter"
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
              <label for="steps-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">
                Show:
              </label>
              <select
                id="steps-page-size"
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

          <!-- Unsaved Reorder Changes Banner (mirrors Banners reorder UX) -->
          <div
            v-if="hasUnsavedOrderChanges"
            class="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex flex-wrap items-center justify-between gap-3 text-amber-800 dark:text-amber-300 shadow-xs"
          >
            <div class="flex items-center gap-2.5">
              <AlertCircle class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span class="text-xs font-bold">
                You have unsaved step display order changes for {{ getBuilderDisplayLabel(selectedBuilderId) }}.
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
              <p class="text-lg font-bold text-foreground">Failed to Load Builder Steps</p>
              <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
            </div>
            <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchSteps">
              Try Again
            </UiButton>
          </div>

          <!-- Paginated Builder Steps Table -->
          <UiTable
            v-else
            :columns="tableColumns"
            :data="steps"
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
                  title="Drag row to reorder step"
                >
                  <GripVertical class="w-4 h-4" />
                </span>
                <div class="flex flex-col gap-0.5">
                  <button
                    type="button"
                    class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
                    :disabled="index === 0 || isSavingOrder"
                    :title="`Move ${decodeHtmlEntities(item.name)} up`"
                    :aria-label="`Move ${decodeHtmlEntities(item.name)} up`"
                    @click.stop="moveStepUp(index)"
                  >
                    <ArrowUp class="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
                    :disabled="index === steps.length - 1 || isSavingOrder"
                    :title="`Move ${decodeHtmlEntities(item.name)} down`"
                    :aria-label="`Move ${decodeHtmlEntities(item.name)} down`"
                    @click.stop="moveStepDown(index)"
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

            <!-- Name Column -->
            <template #cell-name="{ item }">
              <div class="min-w-0 max-w-xs">
                <button
                  type="button"
                  class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
                  @click="modalState.openView(item.id)"
                >
                  {{ decodeHtmlEntities(item.name) }}
                </button>
                <p
                  v-if="item.description"
                  class="text-[11px] text-muted-foreground line-clamp-1 mt-0.5"
                >
                  {{ decodeHtmlEntities(item.description) }}
                </p>
              </div>
            </template>

            <!-- Slug Column -->
            <template #cell-slug="{ item }">
              <code class="font-mono text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-md border border-border/80">
                {{ item.slug }}
              </code>
            </template>

            <!-- Parent Builder Column -->
            <template #cell-builder="{ item }">
              <button
                v-if="selectedBuilderId !== item.builder && !hasUnsavedOrderChanges && !isSavingOrder"
                type="button"
                class="text-xs font-medium text-foreground hover:text-primary transition-colors text-left cursor-pointer"
                :title="`Filter steps by ${getBuilderDisplayLabel(item.builder)}`"
                @click="handleSelectToolbarBuilder(item.builder)"
              >
                {{ getBuilderDisplayLabel(item.builder) }}
              </button>
              <span v-else class="text-xs text-muted-foreground">
                {{ getBuilderDisplayLabel(item.builder) }}
              </span>
            </template>

            <!-- Required / Optional Column -->
            <template #cell-is_required="{ item }">
              <button
                v-if="canEditStep"
                type="button"
                role="switch"
                :aria-checked="item.is_required"
                :aria-label="item.is_required ? `Make ${decodeHtmlEntities(item.name)} optional` : `Make ${decodeHtmlEntities(item.name)} required`"
                :title="item.is_required ? 'Make step optional' : 'Make step required'"
                :disabled="togglingRequiredStepId !== null || isSavingOrder"
                class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                :class="item.is_required ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted'"
                @click="handleToggleRequired(item)"
              >
                <Loader2 v-if="togglingRequiredStepId === item.id" class="w-3.5 h-3.5 animate-spin" />
                <span>{{ item.is_required ? 'Required' : 'Optional' }}</span>
              </button>
              <span
                v-else
                class="text-xs font-semibold"
                :class="item.is_required ? 'text-primary' : 'text-muted-foreground'"
              >
                {{ item.is_required ? 'Required' : 'Optional' }}
              </span>
            </template>

            <!-- Group Column -->
            <template #cell-group="{ item }">
              <span class="text-xs font-semibold" :class="item.group !== null ? 'text-foreground' : 'text-muted-foreground'">
                {{ getGroupLabel(item.group) }}
              </span>
            </template>

            <!-- Min / Max Quantity Column -->
            <template #cell-quantity="{ item }">
              <span class="font-mono tabular-nums text-xs text-foreground">
                {{ item.minimum_quantity }} – {{ item.maximum_quantity }}
              </span>
            </template>

            <!-- Status Column -->
            <template #cell-is_active="{ item }">
              <button
                v-if="canEditStep"
                type="button"
                role="switch"
                :aria-checked="item.is_active"
                :aria-label="item.is_active ? `Deactivate ${decodeHtmlEntities(item.name)}` : `Activate ${decodeHtmlEntities(item.name)}`"
                :title="item.is_active ? 'Deactivate step' : 'Activate step'"
                :disabled="togglingStepId !== null || isSavingOrder"
                class="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-muted/60 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                @click="handleToggleActive(item)"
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
                <Loader2 v-if="togglingStepId === item.id" class="w-3.5 h-3.5 animate-spin text-muted-foreground" />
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
                  v-if="canViewSteps"
                  type="button"
                  class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                  title="View step details"
                  aria-label="View step details"
                  @click="modalState.openView(item.id)"
                >
                  <Eye class="w-4 h-4" />
                </button>
                <button
                  v-if="canEditStep"
                  type="button"
                  class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                  title="Edit step"
                  aria-label="Edit step"
                  @click="modalState.openEdit(item.id)"
                >
                  <Pencil class="w-4 h-4" />
                </button>
                <button
                  v-if="canEditStep"
                  type="button"
                  class="p-1.5 rounded-lg text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  :title="item.is_active ? 'Deactivate step' : 'Activate step'"
                  :aria-label="item.is_active ? 'Deactivate step' : 'Activate step'"
                  :disabled="togglingStepId !== null || isSavingOrder"
                  @click="handleToggleActive(item)"
                >
                  <Loader2 v-if="togglingStepId === item.id" class="w-4 h-4 animate-spin" />
                  <Power v-else class="w-4 h-4" />
                </button>
                <button
                  v-if="canDeleteStep"
                  type="button"
                  class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                  title="Delete step"
                  aria-label="Delete step"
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
                  <Layers class="w-7 h-7 text-muted-foreground" />
                </div>
                <div>
                  <p class="font-display font-medium text-lg text-foreground">No Builder Steps Found</p>
                  <p class="text-xs max-w-sm mx-auto mt-1">
                    {{
                      selectedBuilderId !== null
                        ? `No steps match the current filter for ${getBuilderDisplayLabel(selectedBuilderId)}.`
                        : 'Create a builder step or adjust your status filter to view configured steps.'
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
                  <span>Add Step</span>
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
                item-label="steps"
                prefix-label="Showing"
                variant="footer"
              />
            </template>
          </UiTable>
        </template>
      </template>
    </div>

    <!-- Create / Edit Builder Step Modal -->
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
        <p class="text-xs font-semibold">Loading step details...</p>
      </div>

      <form
        v-else
        class="w-full relative overflow-hidden flex flex-col cursor-default"
        @submit.prevent="handleSubmit"
      >
        <div class="p-6 border-b border-border flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Builder Steps</span>
            <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
              {{ modalState.isEdit.value ? 'Edit Builder Step' : 'Create Builder Step' }}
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

          <!-- Builder Field: Required on Create, Immutable on Edit -->
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Builder <span v-if="modalState.isCreate.value" class="text-destructive">*</span>
            </label>

            <!-- Immutable display in Edit mode -->
            <div
              v-if="modalState.isEdit.value && modalState.activeEntity.value"
              class="h-10 px-3.5 bg-muted/40 border border-border rounded-xl text-sm font-medium text-muted-foreground flex items-center justify-between"
            >
              <span class="truncate">{{ getBuilderDisplayLabel(modalState.activeEntity.value.builder) }}</span>
              <span class="text-[11px] text-muted-foreground shrink-0 ml-2">Immutable</span>
            </div>

            <!-- Paginated Builder Picker in Create mode (when user has view_builder permission) -->
            <div v-else-if="canViewBuilders" ref="modalBuilderContainerRef" class="relative">
              <button
                type="button"
                :class="cn(
                  'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-left flex items-center justify-between gap-2 transition-colors cursor-pointer',
                  fieldErrors.builder ? 'border-destructive' : 'border-input'
                )"
                :disabled="isSubmitting"
                @click="toggleModalBuilderDropdown"
              >
                <span :class="formBuilderId ? 'text-foreground truncate' : 'text-muted-foreground'">
                  {{ formBuilderId ? getBuilderDisplayLabel(Number(formBuilderId)) : 'Select a Builder...' }}
                </span>
                <ChevronDown :class="['w-4 h-4 text-muted-foreground shrink-0 transition-transform', isModalBuilderOpen && 'rotate-180']" />
              </button>

              <div
                v-if="isModalBuilderOpen"
                class="absolute left-0 right-0 top-full mt-1.5 z-50 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
              >
                <div class="p-2 border-b border-border bg-muted/20">
                  <div class="relative">
                    <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref="modalBuilderSearchRef"
                      v-model="modalBuilderFilterText"
                      type="text"
                      placeholder="Filter loaded builders..."
                      class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
                    />
                  </div>
                </div>

                <div class="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
                  <button
                    v-for="b in filteredModalBuilders"
                    :key="b.id"
                    type="button"
                    :class="cn(
                      'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      formBuilderId === String(b.id) ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
                    )"
                    @click="handleSelectModalBuilder(b.id)"
                  >
                    <div class="min-w-0">
                      <p class="font-semibold truncate">{{ decodeHtmlEntities(b.name) }}</p>
                      <p class="text-[10px] font-mono text-muted-foreground truncate">
                        #{{ b.id }} · {{ b.slug }}
                      </p>
                    </div>
                    <Check v-if="formBuilderId === String(b.id)" class="w-3.5 h-3.5 shrink-0" />
                  </button>

                  <div
                    v-if="builderPagination.isLoading.value && builderPagination.items.value.length === 0"
                    class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
                  >
                    <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
                    <span>Loading builders...</span>
                  </div>

                  <div
                    v-else-if="filteredModalBuilders.length === 0 && !builderPagination.isLoading.value"
                    class="py-3 text-center text-xs text-muted-foreground"
                  >
                    No loaded builders match your filter.
                  </div>

                  <UiInfiniteScroll
                    :has-more="builderPagination.hasMore.value"
                    :is-loading="builderPagination.isFetchingNextPage.value"
                    :error="builderPagination.error.value"
                    end-text="All builders loaded"
                    @load-more="builderPagination.loadNextPage"
                    @retry="builderPagination.loadNextPage"
                  />
                </div>
              </div>
            </div>

            <!-- Numeric Builder ID input when user lacks view_builder permission -->
            <input
              v-else
              id="step-builder-id"
              ref="builderIdInputRef"
              v-model="formBuilderId"
              type="number"
              min="1"
              step="1"
              required
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                fieldErrors.builder ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @input="clearFieldError('builder')"
            />

            <p v-if="fieldErrors.builder" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.builder }}
            </p>
          </div>

          <div>
            <label for="step-name" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Name <span class="text-destructive">*</span>
            </label>
            <input
              id="step-name"
              ref="nameInputRef"
              v-model="formName"
              type="text"
              placeholder="e.g. Processor (CPU)"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                fieldErrors.name ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              required
              @input="clearFieldError('name')"
            />
            <p v-if="fieldErrors.name" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.name }}
            </p>
          </div>

          <div>
            <label for="step-slug" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Slug <span v-if="modalState.isEdit.value" class="text-destructive">*</span>
            </label>
            <input
              id="step-slug"
              :value="formSlug"
              type="text"
              :placeholder="modalState.isEdit.value ? 'e.g. processor-cpu' : 'Optional — auto-generated from name if omitted'"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                liveSlugError ? 'border-destructive' : 'border-input'
              )"
              :aria-invalid="liveSlugError ? 'true' : 'false'"
              :disabled="isSubmitting"
              :required="modalState.isEdit.value"
              @input="formSlug = lowercaseInputValue($event); clearFieldError('slug')"
            />
            <p v-if="liveSlugError" class="text-[11px] font-medium text-destructive mt-1">
              {{ liveSlugError }}
            </p>
          </div>

          <div v-if="canViewGroups">
            <label for="step-group" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Group
            </label>
            <select
              id="step-group"
              v-model="formGroupId"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all cursor-pointer disabled:opacity-60',
                fieldErrors.group ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting || !formBuilderId"
              @change="clearFieldError('group')"
            >
              <option value="">{{ formBuilderId ? 'No group' : 'Select a builder first' }}</option>
              <option v-for="group in formGroups" :key="group.id" :value="String(group.id)">
                {{ decodeHtmlEntities(group.name) }}{{ group.is_active ? '' : ' (inactive)' }}
              </option>
            </select>
            <p v-if="fieldErrors.group" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.group }}
            </p>
            <StepGroupQuickAdd
              :builder-id="formBuilderId ? Number(formBuilderId) : null"
              :disabled="isSubmitting"
              @created="handleGroupCreated"
            />
          </div>

          <div>
            <label for="step-description" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Description
            </label>
            <textarea
              id="step-description"
              v-model="formDescription"
              rows="2"
              placeholder="Instructions or component guidance for this step..."
              :class="cn(
                'w-full px-3.5 py-2 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-y',
                fieldErrors.description ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @input="clearFieldError('description')"
            />
            <p v-if="fieldErrors.description" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.description }}
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label for="step-display-order" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                Display Order
              </label>
              <input
                id="step-display-order"
                v-model="formDisplayOrder"
                type="number"
                min="0"
                step="1"
                :placeholder="modalState.isCreate.value ? 'Auto' : '1'"
                :class="cn(
                  'w-full h-10 px-3 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                  fieldErrors.display_order ? 'border-destructive' : 'border-input'
                )"
                :disabled="isSubmitting"
                @input="clearFieldError('display_order')"
              />
              <p v-if="fieldErrors.display_order" class="text-[11px] font-medium text-destructive mt-1">
                {{ fieldErrors.display_order }}
              </p>
            </div>

            <div>
              <label for="step-min-qty" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                Min Qty
              </label>
              <input
                id="step-min-qty"
                v-model="formMinQty"
                type="number"
                min="0"
                step="1"
                placeholder="1"
                :class="cn(
                  'w-full h-10 px-3 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                  fieldErrors.minimum_quantity ? 'border-destructive' : 'border-input'
                )"
                :disabled="isSubmitting"
                @input="clearFieldError('minimum_quantity')"
              />
              <p v-if="fieldErrors.minimum_quantity" class="text-[11px] font-medium text-destructive mt-1">
                {{ fieldErrors.minimum_quantity }}
              </p>
            </div>

            <div>
              <label for="step-max-qty" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                Max Qty
              </label>
              <input
                id="step-max-qty"
                v-model="formMaxQty"
                type="number"
                min="0"
                step="1"
                placeholder="1"
                :class="cn(
                  'w-full h-10 px-3 bg-background border rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all',
                  fieldErrors.maximum_quantity ? 'border-destructive' : 'border-input'
                )"
                :disabled="isSubmitting"
                @input="clearFieldError('maximum_quantity')"
              />
              <p v-if="fieldErrors.maximum_quantity" class="text-[11px] font-medium text-destructive mt-1">
                {{ fieldErrors.maximum_quantity }}
              </p>
            </div>
          </div>

          <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
            <div>
              <span class="block text-xs font-bold text-foreground">Required Step</span>
              <span class="block text-[11px] text-muted-foreground">
                Require customers to select at least the minimum quantity in this step.
              </span>
            </div>
            <input
              id="step-is-required"
              v-model="formIsRequired"
              type="checkbox"
              class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer"
              :disabled="isSubmitting"
              @change="clearFieldError('is_required')"
            />
          </label>

          <!-- is_active is read-only on creation and editable only on update -->
          <div v-if="modalState.isEdit.value">
            <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
              <div>
                <span class="block text-xs font-bold text-foreground">Active Status</span>
                <span class="block text-[11px] text-muted-foreground">
                  Controls whether this step is active in the builder.
                </span>
              </div>
              <input
                id="step-is-active"
                v-model="formIsActive"
                type="checkbox"
                class="rounded border-input text-primary focus:ring-ring w-4 h-4 cursor-pointer"
                :disabled="isSubmitting"
                @change="clearFieldError('is_active')"
              />
            </label>
            <p v-if="fieldErrors.is_active" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.is_active }}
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
            :disabled="isSubmitting || !formName.trim() || (modalState.isCreate.value && !formBuilderId) || getSlugValidationError(formSlug) !== null"
          >
            <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ isSubmitting ? 'Saving...' : (modalState.isEdit.value ? 'Save Changes' : 'Create Step') }}</span>
          </UiButton>
        </div>
      </form>
    </UiAdminModal>

    <!-- View Step Details Modal -->
    <UiAdminModal
      :is-open="isViewOpen"
      max-width="max-w-3xl"
      :show-close-button="false"
      @close="modalState.closeModal()"
    >
      <div
        v-if="modalState.isResolving.value && !modalState.activeEntity.value"
        class="p-10 flex flex-col items-center justify-center gap-3 text-muted-foreground"
      >
        <Loader2 class="w-6 h-6 animate-spin text-primary" />
        <p class="text-xs font-semibold">Loading step details...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="w-full relative overflow-hidden flex flex-col">
        <div class="p-6 border-b border-border flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Details</span>
            <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
              {{ decodeHtmlEntities(modalState.activeEntity.value.name) }}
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
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2">
              <span class="text-muted-foreground font-semibold">Builder:</span>
              <span class="font-bold text-foreground">{{ getBuilderDisplayLabel(modalState.activeEntity.value.builder) }}</span>
              <template v-if="canViewGroups">
                <span class="text-muted-foreground/50">·</span>
                <span class="text-muted-foreground font-semibold">Group:</span>
                <span class="font-bold text-foreground">{{ getGroupLabel(modalState.activeEntity.value.group) }}</span>
              </template>
            </div>
            <div class="flex items-center gap-2 text-xs">
              <button
                v-if="canEditStep"
                type="button"
                role="switch"
                :aria-checked="modalState.activeEntity.value.is_required"
                :aria-label="modalState.activeEntity.value.is_required ? 'Make step optional' : 'Make step required'"
                :title="modalState.activeEntity.value.is_required ? 'Make step optional' : 'Make step required'"
                :disabled="togglingRequiredStepId !== null || isSavingOrder"
                class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                :class="modalState.activeEntity.value.is_required ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted'"
                @click="handleToggleRequired(modalState.activeEntity.value)"
              >
                <Loader2 v-if="togglingRequiredStepId === modalState.activeEntity.value.id" class="w-3.5 h-3.5 animate-spin" />
                <span>{{ modalState.activeEntity.value.is_required ? 'Required' : 'Optional' }}</span>
              </button>
              <span
                v-else
                class="font-semibold"
                :class="modalState.activeEntity.value.is_required ? 'text-primary' : 'text-muted-foreground'"
              >
                {{ modalState.activeEntity.value.is_required ? 'Required' : 'Optional' }}
              </span>
              <span class="text-muted-foreground/50">·</span>
              <span
                class="font-semibold"
                :class="modalState.activeEntity.value.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
              >
                {{ modalState.activeEntity.value.is_active ? 'Active' : 'Inactive' }}
              </span>
            </div>
          </div>

          <div class="flex items-center gap-2 text-xs">
            <span class="text-muted-foreground font-semibold">Slug:</span>
            <code class="font-mono text-xs text-foreground bg-muted px-2 py-0.5 rounded-md border border-border">
              {{ modalState.activeEntity.value.slug }}
            </code>
          </div>

          <div class="grid grid-cols-3 gap-3">
            <div class="p-3 rounded-xl border border-border bg-card">
              <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Display Order</p>
              <p class="font-mono tabular-nums text-sm font-bold text-foreground mt-0.5">
                {{ modalState.activeEntity.value.display_order }}
              </p>
            </div>
            <div class="p-3 rounded-xl border border-border bg-card">
              <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Min Quantity</p>
              <p class="font-mono tabular-nums text-sm font-bold text-foreground mt-0.5">
                {{ modalState.activeEntity.value.minimum_quantity }}
              </p>
            </div>
            <div class="p-3 rounded-xl border border-border bg-card">
              <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Max Quantity</p>
              <p class="font-mono tabular-nums text-sm font-bold text-foreground mt-0.5">
                {{ modalState.activeEntity.value.maximum_quantity }}
              </p>
            </div>
          </div>

          <div class="p-4 rounded-xl border border-border bg-muted/20 space-y-1.5">
            <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
              <FileText class="w-3.5 h-3.5" />
              <span>Description</span>
            </div>
            <p
              v-if="modalState.activeEntity.value.description"
              class="text-sm text-foreground leading-relaxed whitespace-pre-line"
            >
              {{ decodeHtmlEntities(modalState.activeEntity.value.description) }}
            </p>
            <p v-else class="text-xs text-muted-foreground italic">
              No description provided.
            </p>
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

          <!-- Same inline categories section as each step in the builder details modal -->
          <div class="pt-3 border-t border-border space-y-2">
            <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
              <FolderTree class="w-3.5 h-3.5" />
              <span>Product Categories</span>
            </div>
            <BuilderStepCategoriesPanel
              :key="modalState.activeEntity.value.id"
              :step="modalState.activeEntity.value"
            />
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
            v-if="canDeleteStep"
            type="button"
            variant="destructive"
            class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
            @click="modalState.openDelete(modalState.activeEntity.value.id)"
          >
            <Trash2 class="w-3.5 h-3.5" />
            <span>Delete Step</span>
          </UiButton>
          <UiButton
            v-if="canEditStep"
            type="button"
            variant="primary"
            class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
            @click="modalState.openEdit(modalState.activeEntity.value.id)"
          >
            <Pencil class="w-3.5 h-3.5" />
            <span>Edit Step</span>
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
        <p class="text-xs font-semibold">Loading step details...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="p-6 space-y-5">
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
          <Trash2 class="w-6 h-6" />
        </div>

        <div>
          <h2 class="text-[18px] font-bold text-foreground">Delete Builder Step</h2>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            Are you sure you want to delete
            <span class="font-bold text-foreground">"{{ decodeHtmlEntities(modalState.activeEntity.value.name) }}"</span>
            (<code class="font-mono text-foreground">{{ modalState.activeEntity.value.slug }}</code>)?
          </p>
          <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
            This performs a <span class="font-semibold text-foreground">soft delete</span>. Steps with active category mappings cannot be deleted until those mappings are deactivated or removed.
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
            <span>{{ isDeleting ? 'Deleting...' : 'Delete Step' }}</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
