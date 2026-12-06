<!-- File: /components/admin/BuilderStepsAccordion.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue';
import {
  Plus,
  Pencil,
  Eye,
  Trash2,
  AlertCircle,
  Loader2,
  X,
  ChevronDown,
  ChevronRight,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
  ShieldAlert,
  Layers
} from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import { cn, decodeHtmlEntities, getSlugValidationError } from '@/utils';
import type { BuilderStep, BuilderStepGroup, CreateBuilderStepPayload, UpdateBuilderStepPayload } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import BuilderStepCategoriesPanel from '@/components/admin/BuilderStepCategoriesPanel.vue';
import StepFormFields from '@/components/admin/StepFormFields.vue';
import BuilderStepGroupsPanel from '@/components/admin/BuilderStepGroupsPanel.vue';

const props = defineProps<{
  builderId: number;
}>();

const PERM_VIEW = 'system_builder_api.view_builderstep';
const PERM_ADD = 'system_builder_api.add_builderstep';
const PERM_CHANGE = 'system_builder_api.change_builderstep';
const PERM_DELETE = 'system_builder_api.delete_builderstep';
const PERM_VIEW_GROUPS = 'system_builder_api.view_builderstepgroup';

const builderService = useSystemBuilderService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();

const canViewSteps = computed(() => hasPermission(PERM_VIEW));
const canAddStep = computed(() => hasPermission(PERM_ADD));
const canChangeStep = computed(() => hasPermission(PERM_CHANGE));
const canDeleteStep = computed(() => hasPermission(PERM_DELETE));
const canViewGroups = computed(() => hasPermission(PERM_VIEW_GROUPS));

const steps = ref<BuilderStep[]>([]);
const isLoadingSteps = ref(false);
const stepsError = ref<string | null>(null);

const fetchSteps = async () => {
  if (!canViewSteps.value) {
    steps.value = [];
    return;
  }
  isLoadingSteps.value = true;
  stepsError.value = null;
  try {
    const res = await builderService.getBuilderSteps({
      builder: props.builderId,
      page_size: 1000
    });
    const list = Array.isArray(res.results) ? res.results : [];
    steps.value = list;
    initialStepsSnapshot.value = list.map((item) => ({ id: item.id, display_order: item.display_order }));
  } catch (err: unknown) {
    stepsError.value = extractErrorMessage(err, 'Failed to fetch builder steps.');
    steps.value = [];
  } finally {
    isLoadingSteps.value = false;
  }
};

// Step groups (e.g. "Core Components"): managed in <BuilderStepGroupsPanel>, picked in the step form.
const groups = ref<BuilderStepGroup[]>([]);
const isLoadingGroups = ref(false);

const fetchGroups = async () => {
  if (!canViewGroups.value) {
    groups.value = [];
    return;
  }
  isLoadingGroups.value = true;
  try {
    groups.value = await builderService.getBuilderStepGroups(props.builderId);
  } catch (err: unknown) {
    handleApiError(err, 'Failed to fetch step groups.');
    groups.value = [];
  } finally {
    isLoadingGroups.value = false;
  }
};

const groupNameById = computed(() => new Map(groups.value.map((group) => [group.id, decodeHtmlEntities(group.name)])));

// Deleting a group ungroups its steps, so steps are refetched along with the groups.
const handleGroupsChanged = async () => {
  await Promise.all([fetchGroups(), fetchSteps()]);
};

// A group created from a step form ("New group") is appended right away so the form can select it;
// new groups take the next display order, so appending keeps the list ordered.
const handleGroupCreated = (group: BuilderStepGroup) => {
  groups.value = [...groups.value, group];
};

onMounted(() => {
  fetchSteps();
  fetchGroups();
});

// ==========================================
// Expand / collapse (local only, never shared across builders)
// ==========================================

const expandedStepIds = ref<Set<number>>(new Set());

const toggleExpand = (stepId: number) => {
  const next = new Set(expandedStepIds.value);
  if (next.has(stepId)) {
    next.delete(stepId);
  } else {
    next.add(stepId);
  }
  expandedStepIds.value = next;
};

// ==========================================
// Add / Edit Step (inline, non-modal form)
// ==========================================

interface StepFieldErrors {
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

const isStepFormOpen = ref(false);
const stepFormMode = ref<'create' | 'edit'>('create');
const editingStepId = ref<number | null>(null);

const formName = ref('');
const formSlug = ref('');
const formDescription = ref('');
const formDisplayOrder = ref('');
const formIsRequired = ref(true);
const formMinQty = ref('1');
const formMaxQty = ref('1');
const formIsActive = ref(true);
const formGroupId = ref('');
const formError = ref<string | null>(null);
const fieldErrors = ref<StepFieldErrors>({});
const isSubmittingStep = ref(false);
const isSlugInvalid = computed(() => getSlugValidationError(formSlug.value) !== null);

const clearFieldError = (field: keyof StepFieldErrors) => {
  if (fieldErrors.value[field]) {
    const { [field]: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
  if (formError.value) formError.value = null;
};

const createStepFieldsRef = ref<InstanceType<typeof StepFormFields> | null>(null);

const openAddStepForm = async () => {
  stepFormMode.value = 'create';
  editingStepId.value = null;
  formName.value = '';
  formSlug.value = '';
  formDescription.value = '';
  formDisplayOrder.value = '';
  formIsRequired.value = true;
  formMinQty.value = '1';
  formMaxQty.value = '1';
  formIsActive.value = true;
  formGroupId.value = '';
  formError.value = null;
  fieldErrors.value = {};
  isStepFormOpen.value = true;
  await nextTick();
  createStepFieldsRef.value?.focusName();
};

const editStepFieldsRefs = ref<InstanceType<typeof StepFormFields>[]>([]);

const openEditStepForm = async (step: BuilderStep) => {
  stepFormMode.value = 'edit';
  editingStepId.value = step.id;
  formName.value = decodeHtmlEntities(step.name || '');
  formSlug.value = step.slug ?? '';
  formDescription.value = step.description ? decodeHtmlEntities(step.description) : '';
  formDisplayOrder.value = String(step.display_order ?? 1);
  formIsRequired.value = Boolean(step.is_required);
  formMinQty.value = String(step.minimum_quantity ?? 1);
  formMaxQty.value = String(step.maximum_quantity ?? 1);
  formIsActive.value = Boolean(step.is_active);
  formGroupId.value = step.group !== null && step.group !== undefined ? String(step.group) : '';
  formError.value = null;
  fieldErrors.value = {};
  isStepFormOpen.value = true;
  await nextTick();
  // Rendered inside the step v-for, so the ref is an array; only the step being edited renders it.
  editStepFieldsRefs.value[0]?.focusName();
};

const closeStepForm = () => {
  isStepFormOpen.value = false;
  editingStepId.value = null;
};

const parseOptionalNonNegativeInt = (raw: string): { valid: boolean; provided: boolean; value?: number } => {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, provided: false };
  if (!/^\d+$/.test(trimmed)) return { valid: false, provided: true };
  const num = parseInt(trimmed, 10);
  if (!Number.isSafeInteger(num) || num < 0) return { valid: false, provided: true };
  return { valid: true, provided: true, value: num };
};

const extractStepFieldErrors = (err: unknown): StepFieldErrors => {
  const anyErr = err as Record<string, any> | null | undefined;
  const payload = anyErr?.data || anyErr?.response?._data || anyErr?.response?.data;
  if (!payload || typeof payload !== 'object') return {};
  const source =
    payload.errors && typeof payload.errors === 'object' ? (payload.errors as Record<string, unknown>) : (payload as Record<string, unknown>);
  const parsed: StepFieldErrors = {};
  const keys: Array<keyof StepFieldErrors> = [
    'group', 'name', 'slug', 'description', 'display_order', 'is_required', 'minimum_quantity', 'maximum_quantity', 'is_active'
  ];
  for (const key of keys) {
    const val = source[key];
    if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'string' && val[0].trim()) {
      parsed[key] = val[0].trim();
    } else if (typeof val === 'string' && val.trim()) {
      parsed[key] = val.trim();
    }
  }
  return parsed;
};

const handleSubmitStep = async () => {
  const isEditing = stepFormMode.value === 'edit';
  const requiredPermission = isEditing ? PERM_CHANGE : PERM_ADD;

  if (!hasPermission(requiredPermission)) {
    formError.value = `Access denied. The ${requiredPermission} permission is required.`;
    return;
  }

  const trimmedName = formName.value.trim();
  const trimmedSlug = formSlug.value.trim();
  const trimmedDescription = formDescription.value.trim();
  const parsedOrder = parseOptionalNonNegativeInt(formDisplayOrder.value);
  const parsedMinQty = parseOptionalNonNegativeInt(formMinQty.value);
  const parsedMaxQty = parseOptionalNonNegativeInt(formMaxQty.value);

  const nextFieldErrors: StepFieldErrors = {};
  if (!trimmedName) nextFieldErrors.name = 'Step name is required.';
  if (isEditing && !trimmedSlug) nextFieldErrors.slug = 'Slug is required when updating a builder step.';
  const slugFormatError = getSlugValidationError(trimmedSlug);
  if (slugFormatError) nextFieldErrors.slug = slugFormatError;
  if (!parsedOrder.valid) nextFieldErrors.display_order = 'Display order must be a whole number (0 or greater).';
  if (!parsedMinQty.valid) nextFieldErrors.minimum_quantity = 'Minimum quantity must be a whole number (0 or greater).';
  if (!parsedMaxQty.valid) nextFieldErrors.maximum_quantity = 'Maximum quantity must be a whole number (0 or greater).';

  const effectiveMin = parsedMinQty.provided ? parsedMinQty.value : 1;
  const effectiveMax = parsedMaxQty.provided ? parsedMaxQty.value : 1;
  if (parsedMinQty.valid && parsedMaxQty.valid && effectiveMin !== undefined && effectiveMax !== undefined && effectiveMax < effectiveMin) {
    nextFieldErrors.maximum_quantity = 'Maximum quantity must be greater than or equal to minimum quantity.';
  }

  if (Object.keys(nextFieldErrors).length > 0) {
    fieldErrors.value = nextFieldErrors;
    formError.value =
      nextFieldErrors.name ||
      nextFieldErrors.slug ||
      nextFieldErrors.display_order ||
      nextFieldErrors.minimum_quantity ||
      nextFieldErrors.maximum_quantity ||
      'Please correct the highlighted fields.';
    return;
  }

  if (isSubmittingStep.value) return;
  isSubmittingStep.value = true;
  formError.value = null;
  fieldErrors.value = {};

  const fallback = isEditing ? 'Failed to update builder step.' : 'Failed to create builder step.';

  try {
    if (isEditing && editingStepId.value !== null) {
      const payload: UpdateBuilderStepPayload = {
        name: trimmedName,
        slug: trimmedSlug,
        description: trimmedDescription,
        is_required: formIsRequired.value,
        is_active: formIsActive.value
      };
      if (parsedOrder.provided && parsedOrder.value !== undefined) payload.display_order = parsedOrder.value;
      if (parsedMinQty.provided && parsedMinQty.value !== undefined) payload.minimum_quantity = parsedMinQty.value;
      if (parsedMaxQty.provided && parsedMaxQty.value !== undefined) payload.maximum_quantity = parsedMaxQty.value;
      // Only sent when the Group select was shown, so a user who cannot see groups never clears one.
      if (canViewGroups.value) payload.group = formGroupId.value ? Number(formGroupId.value) : null;

      await builderService.updateBuilderStep(editingStepId.value, payload, true);
      toastSuccess('Builder step updated successfully.');
    } else {
      const payload: CreateBuilderStepPayload = {
        builder: props.builderId,
        name: trimmedName,
        is_required: formIsRequired.value
      };
      if (trimmedSlug) payload.slug = trimmedSlug;
      if (trimmedDescription) payload.description = trimmedDescription;
      if (parsedOrder.provided && parsedOrder.value !== undefined) payload.display_order = parsedOrder.value;
      if (parsedMinQty.provided && parsedMinQty.value !== undefined) payload.minimum_quantity = parsedMinQty.value;
      if (parsedMaxQty.provided && parsedMaxQty.value !== undefined) payload.maximum_quantity = parsedMaxQty.value;
      if (formGroupId.value) payload.group = Number(formGroupId.value);

      await builderService.createBuilderStep(payload);
      toastSuccess('Builder step created successfully.');
    }

    closeStepForm();
    await fetchSteps();
  } catch (err: unknown) {
    fieldErrors.value = extractStepFieldErrors(err);
    formError.value = extractErrorMessage(err, fallback);
    handleApiError(err, fallback);
  } finally {
    isSubmittingStep.value = false;
  }
};

// ==========================================
// Active toggle
// ==========================================

const togglingStepId = ref<number | null>(null);

const handleToggleActive = async (step: BuilderStep) => {
  if (!canChangeStep.value || togglingStepId.value !== null) return;
  togglingStepId.value = step.id;
  try {
    const updated = await builderService.updateBuilderStep(step.id, { is_active: !step.is_active }, true);
    const idx = steps.value.findIndex((s) => s.id === step.id);
    if (idx !== -1) steps.value[idx] = { ...steps.value[idx], ...updated };
    toastSuccess(updated.is_active ? 'Builder step activated.' : 'Builder step deactivated.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to update builder step status.');
  } finally {
    togglingStepId.value = null;
  }
};

// ==========================================
// Required / Optional toggle
// ==========================================

const togglingRequiredStepId = ref<number | null>(null);

const handleToggleRequired = async (step: BuilderStep) => {
  if (!canChangeStep.value || togglingRequiredStepId.value !== null) return;
  togglingRequiredStepId.value = step.id;
  try {
    const updated = await builderService.updateBuilderStep(step.id, { is_required: !step.is_required }, true);
    const idx = steps.value.findIndex((s) => s.id === step.id);
    if (idx !== -1) steps.value[idx] = { ...steps.value[idx], ...updated };
    toastSuccess(updated.is_required ? 'Builder step is now required.' : 'Builder step is now optional.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to update builder step rule.');
  } finally {
    togglingRequiredStepId.value = null;
  }
};

// ==========================================
// Delete confirmation (URL-driven dialog; only one BuilderStepsAccordion
// instance exists at a time, so static query keys are safe here)
// ==========================================

const stepDeleteModalState = useAdminModalState<BuilderStep>({
  modalParam: 'stepDeleteModal',
  idParam: 'stepDeleteId',
  getItems: async (id) => {
    if (!canDeleteStep.value) return null;
    return steps.value.find((s) => s.id === Number(id)) ?? null;
  },
  onResolveError: () => {
    stepDeleteModalState.closeModal({ replace: true });
  }
});

const isStepDeleteOpen = computed(
  () => stepDeleteModalState.isDelete.value && canDeleteStep.value && !!stepDeleteModalState.activeEntity.value
);

const deleteStepError = ref<string | null>(null);
const isDeletingStep = ref(false);

const handleDeleteStep = async () => {
  const step = stepDeleteModalState.activeEntity.value;
  if (!step || isDeletingStep.value) return;

  isDeletingStep.value = true;
  deleteStepError.value = null;

  try {
    await builderService.deleteBuilderStep(step.id);
    toastSuccess('Builder step deleted successfully.');
    await stepDeleteModalState.closeModal();
    await fetchSteps();
  } catch (err: unknown) {
    const message = extractErrorMessage(err, 'Failed to delete builder step.');
    deleteStepError.value = message;
    handleApiError(err, 'Failed to delete builder step.');
  } finally {
    isDeletingStep.value = false;
  }
};

// ==========================================
// Reordering (always this builder's whole, already-loaded step list)
// ==========================================

interface StepOrderSnapshotItem {
  id: number;
  display_order: number;
}

const initialStepsSnapshot = ref<StepOrderSnapshotItem[]>([]);
const draggedStepId = ref<number | null>(null);
const dragOverStepId = ref<number | null>(null);
const isSavingOrder = ref(false);

const canReorderSteps = computed(() => canChangeStep.value && steps.value.length >= 2);

const hasUnsavedOrderChanges = computed(() => {
  if (!canReorderSteps.value) return false;
  if (initialStepsSnapshot.value.length === 0 || steps.value.length !== initialStepsSnapshot.value.length) return false;
  return steps.value.some((step, idx) => step.id !== initialStepsSnapshot.value[idx]?.id);
});

const applyLocalStepReorder = (fromIndex: number, toIndex: number) => {
  if (!canReorderSteps.value || isSavingOrder.value) return;
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= steps.value.length || toIndex >= steps.value.length) return;
  if (fromIndex === toIndex) return;

  const list = [...steps.value];
  const [moved] = list.splice(fromIndex, 1);
  if (!moved) return;
  list.splice(toIndex, 0, moved);
  steps.value = list.map((item, idx) => ({ ...item, display_order: idx + 1 }));
};

const moveStepUp = (index: number) => applyLocalStepReorder(index, index - 1);
const moveStepDown = (index: number) => applyLocalStepReorder(index, index + 1);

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
  if (dragOverStepId.value === targetStep.id) dragOverStepId.value = null;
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
  if (srcIndex !== -1 && tgtIndex !== -1) applyLocalStepReorder(srcIndex, tgtIndex);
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
    if (existing) restored.push({ ...existing, display_order: snap.display_order });
  }
  steps.value = restored;
  toastSuccess('Step display order changes discarded.');
};

const handleSaveOrder = async () => {
  if (!canReorderSteps.value || !hasUnsavedOrderChanges.value || isSavingOrder.value) return;

  let firstChangedIdx = -1;
  let lastChangedIdx = -1;
  for (let i = 0; i < steps.value.length; i++) {
    const step = steps.value[i];
    const snap = initialStepsSnapshot.value[i];
    if (!step) continue;
    if (!snap || step.id !== snap.id || snap.display_order !== i + 1) {
      if (firstChangedIdx === -1) firstChangedIdx = i;
      lastChangedIdx = i;
    }
  }
  if (firstChangedIdx === -1) return;

  isSavingOrder.value = true;
  try {
    for (let i = firstChangedIdx; i <= lastChangedIdx; i++) {
      const target = steps.value[i];
      if (!target) continue;
      await builderService.reorderBuilderStep(target.id, { display_order: i + 1 });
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
  if (!canReorderSteps.value || isSavingOrder.value) return {};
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
  if (draggedStepId.value === item.id) return 'opacity-40 bg-muted/60 dark:bg-muted/40';
  if (dragOverStepId.value === item.id) return 'border-t-2 border-primary bg-primary/5 dark:bg-primary/10';
  return '';
};
</script>

<template>
  <div class="space-y-3">
    <BuilderStepGroupsPanel
      v-if="canViewGroups"
      :builder-id="builderId"
      :groups="groups"
      :is-loading="isLoadingGroups"
      @changed="handleGroupsChanged"
    />

    <div class="flex items-center justify-between gap-2">
      <h3 class="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
        <Layers class="w-3.5 h-3.5" />
        Builder Steps
      </h3>
      <UiButton
        v-if="canAddStep && !isStepFormOpen"
        type="button"
        variant="outline"
        class="h-8 px-3 rounded-lg text-[11px] font-bold gap-1.5"
        :disabled="hasUnsavedOrderChanges || isSavingOrder"
        @click="openAddStepForm"
      >
        <Plus class="w-3.5 h-3.5" />
        Add Step
      </UiButton>
    </div>

    <!-- Permission Denied -->
    <div v-if="!canViewSteps" class="flex items-center gap-2 text-xs text-muted-foreground p-3 border border-border rounded-xl bg-muted/20">
      <ShieldAlert class="w-4 h-4" />
      <span>You do not have the <code class="font-mono text-foreground">{{ PERM_VIEW }}</code> permission to view this builder's steps.</span>
    </div>

    <template v-else>
      <!-- Loading -->
      <div v-if="isLoadingSteps" class="flex items-center gap-2 text-xs text-muted-foreground p-3">
        <Loader2 class="w-4 h-4 animate-spin" />
        <span>Loading builder steps...</span>
      </div>

      <!-- Error -->
      <div v-else-if="stepsError" class="flex items-center justify-between gap-3 p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-xs">
        <span>{{ stepsError }}</span>
        <UiButton variant="outline" class="h-8 px-3 rounded-lg text-xs font-bold shrink-0" @click="fetchSteps">Retry</UiButton>
      </div>

      <template v-else>
        <!-- Unsaved Reorder Banner -->
        <div
          v-if="hasUnsavedOrderChanges"
          class="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex flex-wrap items-center justify-between gap-2 text-amber-800 dark:text-amber-300"
        >
          <div class="flex items-center gap-2">
            <AlertCircle class="w-3.5 h-3.5 shrink-0" />
            <span class="text-[11px] font-bold">Unsaved step display order changes.</span>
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

        <!-- Add Step Form (inline, not a dialog) -->
        <form v-if="isStepFormOpen && stepFormMode === 'create'" class="p-3.5 border border-border rounded-xl bg-muted/20 space-y-3" @submit.prevent="handleSubmitStep">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-foreground">New Step</span>
            <button type="button" class="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer" title="Cancel" aria-label="Cancel" @click="closeStepForm">
              <X class="w-3.5 h-3.5" />
            </button>
          </div>
          <StepFormFields
            ref="createStepFieldsRef"
            v-model:name="formName"
            v-model:slug="formSlug"
            v-model:description="formDescription"
            v-model:display-order="formDisplayOrder"
            v-model:is-required="formIsRequired"
            v-model:group-id="formGroupId"
            :groups="canViewGroups ? groups : undefined"
            :builder-id="builderId"
            @group-created="handleGroupCreated"
            v-model:min-qty="formMinQty"
            v-model:max-qty="formMaxQty"
            :mode="stepFormMode"
            :field-errors="fieldErrors"
            :form-error="formError"
            :is-submitting="isSubmittingStep"
            @clear-field-error="clearFieldError"
          />
          <div class="flex items-center justify-end gap-2">
            <UiButton type="button" variant="outline" class="h-8 px-3 rounded-lg text-[11px] font-bold" :disabled="isSubmittingStep" @click="closeStepForm">Cancel</UiButton>
            <UiButton type="submit" variant="primary" class="h-8 px-3 rounded-lg text-[11px] font-bold gap-1.5" :disabled="isSubmittingStep || !formName.trim() || isSlugInvalid">
              <Loader2 v-if="isSubmittingStep" class="w-3.5 h-3.5 animate-spin" />
              <span>{{ isSubmittingStep ? 'Saving...' : 'Create Step' }}</span>
            </UiButton>
          </div>
        </form>

        <!-- Steps List -->
        <div v-if="steps.length" class="space-y-1.5">
          <div v-for="(step, index) in steps" :key="step.id" class="rounded-xl border border-border/70 bg-card overflow-hidden">
            <!-- Edit form replaces the row content in place -->
            <form
              v-if="isStepFormOpen && stepFormMode === 'edit' && editingStepId === step.id"
              class="p-3.5 space-y-3"
              @submit.prevent="handleSubmitStep"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-foreground">Edit Step</span>
                <button type="button" class="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer" title="Cancel" aria-label="Cancel" @click="closeStepForm">
                  <X class="w-3.5 h-3.5" />
                </button>
              </div>
              <StepFormFields
                ref="editStepFieldsRefs"
                v-model:name="formName"
                v-model:slug="formSlug"
                v-model:description="formDescription"
                v-model:display-order="formDisplayOrder"
                v-model:is-required="formIsRequired"
                v-model:group-id="formGroupId"
                :groups="canViewGroups ? groups : undefined"
                :builder-id="builderId"
                @group-created="handleGroupCreated"
                v-model:min-qty="formMinQty"
                v-model:max-qty="formMaxQty"
                v-model:is-active="formIsActive"
                :mode="stepFormMode"
                :field-errors="fieldErrors"
                :form-error="formError"
                :is-submitting="isSubmittingStep"
                @clear-field-error="clearFieldError"
              />
              <div class="flex items-center justify-end gap-2">
                <UiButton type="button" variant="outline" class="h-8 px-3 rounded-lg text-[11px] font-bold" :disabled="isSubmittingStep" @click="closeStepForm">Cancel</UiButton>
                <UiButton type="submit" variant="primary" class="h-8 px-3 rounded-lg text-[11px] font-bold gap-1.5" :disabled="isSubmittingStep || !formName.trim() || isSlugInvalid">
                  <Loader2 v-if="isSubmittingStep" class="w-3.5 h-3.5 animate-spin" />
                  <span>{{ isSubmittingStep ? 'Saving...' : 'Save Changes' }}</span>
                </UiButton>
              </div>
            </form>

            <!-- Normal row -->
            <div v-else v-bind="getRowAttrs(step)" :class="cn('flex items-center gap-2 px-3 py-2.5 transition-colors', getRowClass(step))">
              <template v-if="canReorderSteps">
                <span class="p-0.5 text-muted-foreground cursor-grab active:cursor-grabbing" title="Drag to reorder">
                  <GripVertical class="w-3.5 h-3.5" />
                </span>
                <div class="flex flex-col gap-0.5 shrink-0">
                  <button type="button" class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 cursor-pointer" :disabled="index === 0 || isSavingOrder" title="Move up" aria-label="Move step up" @click.stop="moveStepUp(index)">
                    <ArrowUp class="w-3 h-3" />
                  </button>
                  <button type="button" class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 cursor-pointer" :disabled="index === steps.length - 1 || isSavingOrder" title="Move down" aria-label="Move step down" @click.stop="moveStepDown(index)">
                    <ArrowDown class="w-3 h-3" />
                  </button>
                </div>
              </template>

              <button type="button" class="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer shrink-0" :title="expandedStepIds.has(step.id) ? 'Collapse' : 'Expand'" :aria-label="expandedStepIds.has(step.id) ? 'Collapse step' : 'Expand step'" :aria-expanded="expandedStepIds.has(step.id)" @click="toggleExpand(step.id)">
                <ChevronDown v-if="expandedStepIds.has(step.id)" class="w-4 h-4" />
                <ChevronRight v-else class="w-4 h-4" />
              </button>

              <div class="min-w-0 flex-1">
                <p class="text-xs font-bold text-foreground truncate">{{ decodeHtmlEntities(step.name) }}</p>
                <p class="text-[10px] font-mono text-muted-foreground truncate">
                  <span v-if="step.group !== null && groupNameById.has(step.group)" class="font-sans font-semibold text-primary">{{ groupNameById.get(step.group) }} · </span>{{ step.slug }} · Qty {{ step.minimum_quantity }}–{{ step.maximum_quantity }}
                </p>
              </div>

              <button
                v-if="canChangeStep"
                type="button"
                role="switch"
                :aria-checked="step.is_required"
                :disabled="togglingRequiredStepId !== null || isSavingOrder"
                class="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md border transition-colors cursor-pointer disabled:opacity-60"
                :class="step.is_required ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted'"
                :title="step.is_required ? 'Make step optional' : 'Make step required'"
                @click="handleToggleRequired(step)"
              >
                <Loader2 v-if="togglingRequiredStepId === step.id" class="w-3 h-3 animate-spin" />
                <span>{{ step.is_required ? 'Required' : 'Optional' }}</span>
              </button>
              <span v-else class="shrink-0 text-[10px] font-semibold" :class="step.is_required ? 'text-primary' : 'text-muted-foreground'">
                {{ step.is_required ? 'Required' : 'Optional' }}
              </span>

              <button
                v-if="canChangeStep"
                type="button"
                role="switch"
                :aria-checked="step.is_active"
                :disabled="togglingStepId !== null || isSavingOrder"
                class="shrink-0 inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 hover:bg-muted/60 transition-colors cursor-pointer disabled:opacity-60"
                :title="step.is_active ? 'Deactivate step' : 'Activate step'"
                @click="handleToggleActive(step)"
              >
                <span :class="cn('relative inline-flex h-4 w-7 shrink-0 rounded-full border border-border transition-colors', step.is_active ? 'bg-primary' : 'bg-muted')">
                  <span :class="cn('absolute top-0.5 h-3 w-3 rounded-full bg-background shadow transition-transform', step.is_active ? 'translate-x-[13px]' : 'translate-x-0.5')" />
                </span>
                <Loader2 v-if="togglingStepId === step.id" class="w-3 h-3 animate-spin text-muted-foreground" />
                <span v-else class="text-[10px] font-semibold" :class="step.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'">
                  {{ step.is_active ? 'Active' : 'Inactive' }}
                </span>
              </button>
              <span v-else class="shrink-0 text-[10px] font-semibold" :class="step.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'">
                {{ step.is_active ? 'Active' : 'Inactive' }}
              </span>

              <NuxtLink v-if="canViewSteps" :to="{ path: '/admin/system-builder/steps', query: { modal: 'view', id: step.id } }" class="shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer" title="View step" aria-label="View step">
                <Eye class="w-3.5 h-3.5" />
              </NuxtLink>
              <button v-if="canChangeStep" type="button" class="shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer" title="Edit step" aria-label="Edit step" @click="openEditStepForm(step)">
                <Pencil class="w-3.5 h-3.5" />
              </button>
              <button v-if="canDeleteStep" type="button" class="shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer" title="Delete step" aria-label="Delete step" @click="stepDeleteModalState.openDelete(step.id)">
                <Trash2 class="w-3.5 h-3.5" />
              </button>
            </div>

            <BuilderStepCategoriesPanel v-if="expandedStepIds.has(step.id)" :step="step" />
          </div>
        </div>
        <p v-else class="text-xs text-muted-foreground italic p-3 text-center border border-dashed border-border rounded-xl">
          No steps yet for this builder.
        </p>
      </template>
    </template>

    <!-- Delete Confirmation Modal (URL-driven) -->
    <UiAdminModal :is-open="isStepDeleteOpen" max-width="max-w-md" :show-close-button="false" @close="stepDeleteModalState.closeModal()">
      <div v-if="stepDeleteModalState.activeEntity.value" class="p-6 space-y-5">
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
          <Trash2 class="w-6 h-6" />
        </div>
        <div>
          <h2 class="text-[18px] font-bold text-foreground">Delete Builder Step</h2>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            Are you sure you want to delete
            <span class="font-bold text-foreground">"{{ decodeHtmlEntities(stepDeleteModalState.activeEntity.value.name) }}"</span>
            (<code class="font-mono text-foreground">{{ stepDeleteModalState.activeEntity.value.slug }}</code>)?
          </p>
          <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
            This performs a <span class="font-semibold text-foreground">soft delete</span>. Steps with active category mappings cannot be deleted until those mappings are deactivated or removed.
          </p>
        </div>
        <div v-if="deleteStepError" role="alert" class="p-3.5 bg-destructive/10 border border-destructive/20 flex items-start gap-3 rounded-xl text-destructive">
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
          <p class="text-xs font-semibold leading-relaxed">{{ deleteStepError }}</p>
        </div>
        <div class="flex items-center justify-end gap-3 pt-1">
          <UiButton type="button" variant="outline" class="rounded-xl h-9 px-4 font-bold text-xs" :disabled="isDeletingStep" @click="stepDeleteModalState.closeModal()">Cancel</UiButton>
          <UiButton type="button" variant="destructive" class="rounded-xl h-9 px-5 gap-2 font-bold text-xs" :disabled="isDeletingStep" @click="handleDeleteStep">
            <Loader2 v-if="isDeletingStep" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ isDeletingStep ? 'Deleting...' : 'Delete Step' }}</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </div>
</template>
