<!-- File: /pages/admin/smart-builder/step-groups/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { Plus, AlertCircle, ShieldAlert } from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import { decodeHtmlEntities } from '@/utils';
import type {
  SystemBuilder,
  BuilderStep,
  BuilderStepGroup,
  BuilderStepGroupQueryParams,
  CreateBuilderStepGroupPayload,
  UpdateBuilderStepGroupPayload
} from '@/types';
import UiButton from '@/components/ui/Button.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';
import StepGroupFilterBar from '@/features/admin/smart-builder/step-groups/components/StepGroupFilterBar.vue';
import StepGroupsTable from '@/features/admin/smart-builder/step-groups/components/StepGroupsTable.vue';
import StepGroupFormModal from '@/features/admin/smart-builder/step-groups/components/StepGroupFormModal.vue';
import StepGroupViewModal from '@/features/admin/smart-builder/step-groups/components/StepGroupViewModal.vue';
import StepGroupDeleteModal from '@/features/admin/smart-builder/step-groups/components/StepGroupDeleteModal.vue';
import {
  extractFieldErrors,
  parsePageSize,
  parsePositiveInt,
  parsePositiveIntOrNull,
  parseStatusFilter,
  type GroupFieldErrors,
  type StepGroupStatusFilter
} from '@/features/admin/smart-builder/step-groups/stepGroupForm';


definePageMeta({
  layout: false
});

useSeoMeta({
  title: 'Step Groups',
  robots: 'noindex, nofollow'
});

const PERM_VIEW = 'system_builder_api.view_builderstepgroup';
const PERM_ADD = 'system_builder_api.add_builderstepgroup';
const PERM_CHANGE = 'system_builder_api.change_builderstepgroup';
const PERM_DELETE = 'system_builder_api.delete_builderstepgroup';
const PERM_VIEW_BUILDER = 'system_builder_api.view_builder';
const PERM_VIEW_STEPS = 'system_builder_api.view_builderstep';


const builderService = useSystemBuilderService();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const route = useRoute();
const router = useRouter();

const canView = computed(() => hasPermission(PERM_VIEW));
const canCreate = computed(() => hasPermission(PERM_ADD));
const canEdit = computed(() => hasPermission(PERM_CHANGE));
const canDelete = computed(() => hasPermission(PERM_DELETE));
const canViewBuilders = computed(() => hasPermission(PERM_VIEW_BUILDER));
const canViewSteps = computed(() => hasPermission(PERM_VIEW_STEPS));

const groups = ref<BuilderStepGroup[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);
const togglingGroupId = ref<number | null>(null);

const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));
const builderFilter = ref<number | null>(parsePositiveIntOrNull(route.query.builder));
const statusFilter = ref<StepGroupStatusFilter>(parseStatusFilter(route.query.status));

// Builders, for names in the table and the Builder select/filter.
const builders = ref<SystemBuilder[]>([]);

const fetchBuilders = async () => {
  if (!canViewBuilders.value) return;
  try {
    const res = await builderService.getBuilders({ page: 1, page_size: 1000 });
    builders.value = res.results ?? [];
  } catch {
    builders.value = [];
  }
};

const builderNameById = computed(() => new Map(builders.value.map((b) => [b.id, decodeHtmlEntities(b.name)])));

const getBuilderLabel = (builderId: number): string => {
  const name = builderNameById.value.get(builderId);
  return name ? `${name} (#${builderId})` : `Builder #${builderId}`;
};

const modalState = useAdminModalState<BuilderStepGroup>({
  getItems: async (identifier) => {
    const id = Number(identifier);
    if (!Number.isFinite(id) || id <= 0) return null;

    const rawMode = route.query.modal ?? route.query.action;
    const mode = typeof rawMode === 'string' ? rawMode.trim() : '';
    if (mode === 'view' && !canView.value) return null;
    if (mode === 'edit' && !canEdit.value) return null;
    if (mode === 'delete' && !canDelete.value) return null;

    return await builderService.getBuilderStepGroup(id);
  },
  onResolveError: (_identifier, err) => {
    if (err) {
      handleApiError(err, 'Failed to load step group details.');
    }
    modalState.closeModal({ replace: true });
  }
});

// Create / Edit form state
const formBuilderId = ref('');
const formName = ref('');
const formDisplayOrder = ref('');
const formIsActive = ref(true);
const formError = ref<string | null>(null);
const fieldErrors = ref<GroupFieldErrors>({});
const isSubmitting = ref(false);

// Delete modal state
const deleteError = ref<string | null>(null);
const isDeleting = ref(false);

const isFormOpen = computed(() => {
  if (modalState.isCreate.value && canCreate.value) return true;
  if (modalState.isEdit.value && canEdit.value && (!!modalState.activeEntity.value || modalState.isResolving.value)) {
    return true;
  }
  return false;
});

const isViewOpen = computed(
  () => modalState.isView.value && canView.value && (!!modalState.activeEntity.value || modalState.isResolving.value)
);

const isDeleteOpen = computed(
  () => modalState.isDelete.value && canDelete.value && (!!modalState.activeEntity.value || modalState.isResolving.value)
);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

const resetForm = (entity?: BuilderStepGroup | null) => {
  formBuilderId.value = entity
    ? String(entity.builder)
    : builderFilter.value !== null ? String(builderFilter.value) : '';
  formName.value = entity ? decodeHtmlEntities(entity.name || '') : '';
  formDisplayOrder.value = entity ? String(entity.display_order) : '';
  formIsActive.value = entity ? Boolean(entity.is_active) : true;
  formError.value = null;
  fieldErrors.value = {};
};

const clearFieldError = (field: keyof GroupFieldErrors) => {
  if (fieldErrors.value[field]) {
    const { [field]: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
  if (formError.value) {
    formError.value = null;
  }
};

const formModalRef = ref<InstanceType<typeof StepGroupFormModal> | null>(null);

// Create starts at Builder unless the list is already filtered to one; Edit starts at Name.
const focusFirstField = async () => {
  await nextTick();
  if (modalState.isCreate.value && !formBuilderId.value) {
    formModalRef.value?.builderSelectRef?.focus();
  } else {
    formModalRef.value?.nameInputRef?.focus();
  }
};

watch(
  () => modalState.isCreate.value,
  (isOpen) => {
    if (isOpen) {
      resetForm();
      focusFirstField();
    }
  },
  { immediate: true }
);

watch(
  [() => modalState.isEdit.value, () => modalState.activeEntity.value],
  ([isEdit, entity]) => {
    if (isEdit && entity) {
      resetForm(entity);
      focusFirstField();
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

// Steps of the group shown in the View modal.
const viewSteps = ref<BuilderStep[]>([]);
const isLoadingViewSteps = ref(false);

watch(
  [() => modalState.isView.value, () => modalState.activeEntity.value?.id],
  async ([isView, groupId]) => {
    viewSteps.value = [];
    if (!isView || !groupId || !canViewSteps.value) return;
    const group = modalState.activeEntity.value;
    if (!group) return;
    isLoadingViewSteps.value = true;
    try {
      const res = await builderService.getBuilderSteps({ builder: group.builder, page: 1, page_size: 1000 });
      viewSteps.value = (res.results ?? []).filter((step) => step.group === group.id);
    } catch {
      viewSteps.value = [];
    } finally {
      isLoadingViewSteps.value = false;
    }
  },
  { immediate: true }
);

const fetchGroups = async () => {
  if (!canView.value) {
    groups.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    return;
  }

  isLoading.value = true;
  errorMsg.value = null;

  try {
    const params: BuilderStepGroupQueryParams = {
      page: currentPage.value,
      page_size: itemsPerPage.value
    };
    if (builderFilter.value !== null) params.builder = builderFilter.value;
    if (statusFilter.value !== 'all') params.is_active = statusFilter.value === 'active';

    const res = await builderService.getBuilderStepGroupsPage(params);
    groups.value = res.results;
    totalCount.value = Number.isFinite(res.count) ? res.count : 0;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to fetch step groups.');
    groups.value = [];
    totalCount.value = 0;
  } finally {
    isLoading.value = false;
  }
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
    formError.value = 'No step group selected for editing.';
    return;
  }

  const trimmedName = formName.value.trim();
  const orderRaw = formDisplayOrder.value.trim();
  const builderId = Number(formBuilderId.value);

  const nextFieldErrors: GroupFieldErrors = {};
  if (!isEditing && !(Number.isFinite(builderId) && builderId > 0)) {
    nextFieldErrors.builder = 'Select a builder.';
  }
  if (!trimmedName) {
    nextFieldErrors.name = 'Group name is required.';
  }
  if (orderRaw && !/^\d+$/.test(orderRaw)) {
    nextFieldErrors.display_order = 'Order must be a whole number (0 or greater).';
  }
  if (isEditing && !orderRaw) {
    nextFieldErrors.display_order = 'Order is required.';
  }

  if (Object.keys(nextFieldErrors).length > 0) {
    fieldErrors.value = nextFieldErrors;
    formError.value =
      nextFieldErrors.builder || nextFieldErrors.name || nextFieldErrors.display_order || 'Please correct the highlighted fields.';
    return;
  }

  if (isSubmitting.value) return;
  isSubmitting.value = true;
  formError.value = null;
  fieldErrors.value = {};

  const fallback = isEditing ? 'Failed to update step group.' : 'Failed to create step group.';

  try {
    if (isEditing && editingEntity) {
      const payload: UpdateBuilderStepGroupPayload = {
        name: trimmedName,
        display_order: Number(orderRaw),
        is_active: formIsActive.value
      };
      await builderService.updateBuilderStepGroup(editingEntity.id, payload);
      toastSuccess('Step group updated.');
    } else {
      const payload: CreateBuilderStepGroupPayload = { builder: builderId, name: trimmedName };
      if (orderRaw) payload.display_order = Number(orderRaw);
      await builderService.createBuilderStepGroup(payload);
      toastSuccess('Step group created.');
    }

    await modalState.closeModal();
    await fetchGroups();
  } catch (err: unknown) {
    fieldErrors.value = extractFieldErrors(err);
    formError.value = extractErrorMessage(err, fallback);
    handleApiError(err, fallback);
  } finally {
    isSubmitting.value = false;
  }
};

const handleToggleActive = async (group: BuilderStepGroup) => {
  if (!canEdit.value || togglingGroupId.value !== null) return;

  togglingGroupId.value = group.id;
  try {
    const updated = await builderService.updateBuilderStepGroup(group.id, { is_active: !group.is_active });
    const idx = groups.value.findIndex((item) => item.id === group.id);
    const current = groups.value[idx];
    if (current) {
      groups.value[idx] = { ...current, ...updated };
    }
    if (modalState.activeEntity.value?.id === group.id) {
      modalState.activeEntity.value = { ...modalState.activeEntity.value, ...updated };
    }
    toastSuccess(updated.is_active ? 'Step group activated.' : 'Step group deactivated.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to update step group status.');
  } finally {
    togglingGroupId.value = null;
  }
};

const handleDelete = async () => {
  if (!hasPermission(PERM_DELETE)) {
    deleteError.value = `Access denied. The ${PERM_DELETE} permission is required to delete a step group.`;
    return;
  }

  const group = modalState.activeEntity.value;
  if (!group || isDeleting.value) return;

  isDeleting.value = true;
  deleteError.value = null;

  try {
    await builderService.deleteBuilderStepGroup(group.id);
    toastSuccess('Step group deleted. Its steps are now ungrouped.');
    await modalState.closeModal();

    if (groups.value.length === 1 && currentPage.value > 1) {
      currentPage.value -= 1;
    } else {
      await fetchGroups();
    }
  } catch (err: unknown) {
    deleteError.value = extractErrorMessage(err, 'Failed to delete step group.');
    handleApiError(err, 'Failed to delete step group.');
  } finally {
    isDeleting.value = false;
  }
};

// Filters and page size go back to page 1; otherwise fetch directly.
watch([itemsPerPage, builderFilter, statusFilter], () => {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    fetchGroups();
  }
});

watch(currentPage, () => {
  fetchGroups();
});

// Keep pagination and filters in the URL query.
watch([currentPage, itemsPerPage, builderFilter, statusFilter], () => {
  const query: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') {
      query[key] = value;
    }
  }

  const next: Record<string, string | undefined> = {
    page: currentPage.value !== 1 ? String(currentPage.value) : undefined,
    pageSize: itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined,
    builder: builderFilter.value !== null ? String(builderFilter.value) : undefined,
    status: statusFilter.value !== 'all' ? statusFilter.value : undefined
  };

  if (Object.entries(next).every(([key, value]) => query[key] === value)) {
    return;
  }

  for (const [key, value] of Object.entries(next)) {
    if (value === undefined) {
      delete query[key];
    } else {
      query[key] = value;
    }
  }

  router.replace({ query });
});

// Sync from URL changes (browser Back / Forward navigation)
watch(
  () => route.query,
  (q) => {
    const nextPage = parsePositiveInt(q.page, 1);
    if (currentPage.value !== nextPage) currentPage.value = nextPage;

    const nextPageSize = parsePageSize(q.pageSize);
    if (itemsPerPage.value !== nextPageSize) itemsPerPage.value = nextPageSize;

    const nextBuilder = parsePositiveIntOrNull(q.builder);
    if (builderFilter.value !== nextBuilder) builderFilter.value = nextBuilder;

    const nextStatus = parseStatusFilter(q.status);
    if (statusFilter.value !== nextStatus) statusFilter.value = nextStatus;
  }
);

onMounted(() => {
  fetchGroups();
  fetchBuilders();
});

</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
          Step Groups
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton v-if="canView" :loading="isLoading" @click="fetchGroups" />
        <AdminHeaderButton v-if="canCreate" variant="primary" :icon="Plus" @click="modalState.openCreate()">Add Group</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <!-- Permission Denied State -->
      <div
        v-if="!canView"
        class="bg-card border border-border rounded-xl p-8 sm:p-10 text-center max-w-xl mx-auto my-8"
      >
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-4">
          <ShieldAlert class="w-6 h-6" />
        </div>
        <h2 class="text-[20px] font-display font-bold text-foreground">Access Restricted</h2>
        <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
          You do not have the <code class="font-mono text-foreground">{{ PERM_VIEW }}</code> permission required to view step groups.
        </p>
      </div>

      <template v-else>
        <StepGroupFilterBar
          v-model:builder-filter="builderFilter"
          v-model:status-filter="statusFilter"
          v-model:items-per-page="itemsPerPage"
          :total-count="totalCount"
          :can-view-builders="canViewBuilders"
          :builders="builders"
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
            <p class="text-lg font-bold text-foreground">Failed to Load Step Groups</p>
            <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
          </div>
          <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchGroups">
            Try Again
          </UiButton>
        </div>

        <!-- Paginated Step Groups Table -->
        <StepGroupsTable
          v-else
          v-model:current-page="currentPage"
          :groups="groups"
          :is-loading="isLoading"
          :toggling-group-id="togglingGroupId"
          :can-view="canView"
          :can-create="canCreate"
          :can-edit="canEdit"
          :can-delete="canDelete"
          :total-pages="totalPages"
          :total-count="totalCount"
          :items-per-page="itemsPerPage"
          :get-builder-label="getBuilderLabel"
          @view="modalState.openView($event)"
          @edit="modalState.openEdit($event)"
          @delete="modalState.openDelete($event)"
          @create="modalState.openCreate()"
          @select-builder="builderFilter = $event"
          @toggle-active="handleToggleActive"
        />
      </template>
    </div>

    <!-- Create / Edit Step Group Modal -->
    <StepGroupFormModal
      ref="formModalRef"
      v-model:builder-id="formBuilderId"
      v-model:name="formName"
      v-model:display-order="formDisplayOrder"
      v-model:is-active="formIsActive"
      :is-open="isFormOpen"
      :is-edit="modalState.isEdit.value"
      :is-create="modalState.isCreate.value"
      :is-resolving="modalState.isResolving.value"
      :has-entity="!!modalState.activeEntity.value"
      :is-submitting="isSubmitting"
      :form-error="formError"
      :field-errors="fieldErrors"
      :builders="builders"
      :get-builder-label="getBuilderLabel"
      @close="modalState.closeModal()"
      @submit="handleSubmit"
      @clear-field="clearFieldError"
    />

    <!-- View Step Group Modal -->
    <StepGroupViewModal
      :is-open="isViewOpen"
      :group="modalState.activeEntity.value"
      :is-resolving="modalState.isResolving.value"
      :steps="viewSteps"
      :is-loading-steps="isLoadingViewSteps"
      :can-view-steps="canViewSteps"
      :can-edit="canEdit"
      :can-delete="canDelete"
      :get-builder-label="getBuilderLabel"
      @close="modalState.closeModal()"
      @edit="modalState.openEdit($event)"
      @delete="modalState.openDelete($event)"
    />

    <!-- Delete Confirmation Modal -->
    <StepGroupDeleteModal
      :is-open="isDeleteOpen"
      :group="modalState.activeEntity.value"
      :is-resolving="modalState.isResolving.value"
      :is-deleting="isDeleting"
      :delete-error="deleteError"
      :get-builder-label="getBuilderLabel"
      @close="modalState.closeModal()"
      @confirm="handleDelete"
    />
  </NuxtLayout>
</template>
