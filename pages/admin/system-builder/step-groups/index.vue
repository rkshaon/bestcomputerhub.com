<!-- File: /pages/admin/system-builder/step-groups/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import {
  LayoutList,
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
  Clock,
  Layers
} from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import { cn, decodeHtmlEntities, formatDate, formatDateTime } from '@/utils';
import type {
  SystemBuilder,
  BuilderStep,
  BuilderStepGroup,
  BuilderStepGroupQueryParams,
  CreateBuilderStepGroupPayload,
  UpdateBuilderStepGroupPayload
} from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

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

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

type StatusFilter = 'all' | 'active' | 'inactive';

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parsePositiveIntOrNull = (value: unknown): number | null => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};

const parseStatusFilter = (value: unknown): StatusFilter =>
  value === 'active' || value === 'inactive' ? value : 'all';

interface GroupFieldErrors {
  builder?: string;
  name?: string;
  display_order?: string;
  is_active?: string;
}

const extractFieldErrors = (err: unknown): GroupFieldErrors => {
  const anyErr = err as Record<string, any> | null | undefined;
  const payload = anyErr?.data || anyErr?.response?._data || anyErr?.response?.data;
  if (!payload || typeof payload !== 'object') return {};

  const source =
    payload.errors && typeof payload.errors === 'object'
      ? (payload.errors as Record<string, unknown>)
      : (payload as Record<string, unknown>);

  const parsed: GroupFieldErrors = {};
  const keys: Array<keyof GroupFieldErrors> = ['builder', 'name', 'display_order', 'is_active'];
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
const statusFilter = ref<StatusFilter>(parseStatusFilter(route.query.status));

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

const builderSelectRef = ref<HTMLSelectElement | null>(null);
const nameInputRef = ref<HTMLInputElement | null>(null);

// Create starts at Builder unless the list is already filtered to one; Edit starts at Name.
const focusFirstField = async () => {
  await nextTick();
  if (modalState.isCreate.value && !formBuilderId.value) {
    builderSelectRef.value?.focus();
  } else {
    nameInputRef.value?.focus();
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

const tableColumns = computed<UiTableColumn<BuilderStepGroup>[]>(() => {
  const cols: UiTableColumn<BuilderStepGroup>[] = [
    { key: 'name', label: 'Group', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'builder', label: 'Builder', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'display_order', label: 'Order', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'is_active', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'created_at', label: 'Created', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' }
  ];

  if (canView.value || canEdit.value || canDelete.value) {
    cols.push({
      key: 'actions',
      label: 'Actions',
      align: 'right',
      headerClass: 'px-4 py-3 text-right',
      cellClass: 'px-4 py-3 text-right'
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
          Step Groups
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
          <span>Add Group</span>
        </UiButton>
        <UiButton
          v-if="canView"
          variant="outline"
          class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs"
          :disabled="isLoading"
          @click="fetchGroups"
        >
          <RefreshCw :class="['w-3.5 h-3.5', isLoading && 'animate-spin']" />
          <span>Refresh</span>
        </UiButton>
      </div>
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
        <!-- Compact List Toolbar -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <LayoutList class="w-4 h-4" />
            </div>
            <div>
              <p class="text-xs font-bold text-foreground">Step Groups</p>
              <p class="text-[11px] text-muted-foreground">
                {{ totalCount }} {{ totalCount === 1 ? 'group' : 'groups' }} total
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 self-end lg:self-center">
            <template v-if="canViewBuilders">
              <label for="step-groups-builder-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                Builder:
              </label>
              <select
                id="step-groups-builder-filter"
                :value="builderFilter === null ? '' : String(builderFilter)"
                class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
                @change="builderFilter = parsePositiveIntOrNull(($event.target as HTMLSelectElement).value)"
              >
                <option value="">All Builders</option>
                <option v-for="builder in builders" :key="builder.id" :value="String(builder.id)">
                  {{ decodeHtmlEntities(builder.name) }}
                </option>
              </select>
            </template>

            <label for="step-groups-status-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
              Status:
            </label>
            <select
              id="step-groups-status-filter"
              v-model="statusFilter"
              class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <label for="step-groups-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
              Show:
            </label>
            <select
              id="step-groups-page-size"
              v-model="itemsPerPage"
              class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              <option v-for="size in ALLOWED_PAGE_SIZES" :key="size" :value="size">
                {{ size }} / page
              </option>
            </select>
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
            <p class="text-lg font-bold text-foreground">Failed to Load Step Groups</p>
            <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
          </div>
          <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchGroups">
            Try Again
          </UiButton>
        </div>

        <!-- Paginated Step Groups Table -->
        <UiTable
          v-else
          :columns="tableColumns"
          :data="groups"
          :loading="isLoading"
          key-field="id"
        >
          <template #cell-name="{ item }">
            <div class="flex items-center gap-3 max-w-md">
              <div class="w-8 h-8 bg-primary/10 text-primary border border-primary/20 rounded-lg flex items-center justify-center shrink-0">
                <LayoutList class="w-4 h-4" />
              </div>
              <button
                type="button"
                class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
                @click="modalState.openView(item.id)"
              >
                {{ decodeHtmlEntities(item.name) }}
              </button>
            </div>
          </template>

          <template #cell-builder="{ item }">
            <button
              type="button"
              class="text-xs font-semibold text-foreground hover:text-primary transition-colors cursor-pointer text-left"
              :title="`Filter groups by ${getBuilderLabel(item.builder)}`"
              @click="builderFilter = item.builder"
            >
              {{ getBuilderLabel(item.builder) }}
            </button>
          </template>

          <template #cell-display_order="{ item }">
            <span class="font-mono text-xs text-muted-foreground">#{{ item.display_order }}</span>
          </template>

          <template #cell-is_active="{ item }">
            <button
              v-if="canEdit"
              type="button"
              role="switch"
              :aria-checked="item.is_active"
              :aria-label="item.is_active ? `Deactivate ${decodeHtmlEntities(item.name)}` : `Activate ${decodeHtmlEntities(item.name)}`"
              :title="item.is_active ? 'Deactivate group' : 'Activate group'"
              :disabled="togglingGroupId !== null"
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
              <Loader2 v-if="togglingGroupId === item.id" class="w-3.5 h-3.5 animate-spin text-muted-foreground" />
              <span
                v-else
                class="text-[10px] uppercase font-bold tracking-widest"
                :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
              >
                {{ item.is_active ? 'Active' : 'Inactive' }}
              </span>
            </button>
            <div v-else class="inline-flex items-center gap-2">
              <span
                :class="cn(
                  'w-2 h-2 rounded-full ring-4',
                  item.is_active ? 'bg-emerald-500 ring-emerald-500/10' : 'bg-muted-foreground/30 ring-muted-foreground/10'
                )"
              />
              <span
                class="text-[10px] uppercase font-bold tracking-widest"
                :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
              >
                {{ item.is_active ? 'Active' : 'Inactive' }}
              </span>
            </div>
          </template>

          <template #cell-created_at="{ item }">
            <span class="font-mono text-xs text-muted-foreground">
              {{ item.created_at ? formatDate(item.created_at) : 'N/A' }}
            </span>
          </template>

          <template #cell-actions="{ item }">
            <div class="flex items-center justify-end gap-1">
              <button
                v-if="canView"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                title="View step group"
                aria-label="View step group"
                @click="modalState.openView(item.id)"
              >
                <Eye class="w-4 h-4" />
              </button>
              <button
                v-if="canEdit"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                title="Edit step group"
                aria-label="Edit step group"
                @click="modalState.openEdit(item.id)"
              >
                <Pencil class="w-4 h-4" />
              </button>
              <button
                v-if="canEdit"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                :title="item.is_active ? 'Deactivate group' : 'Activate group'"
                :aria-label="item.is_active ? 'Deactivate group' : 'Activate group'"
                :disabled="togglingGroupId !== null"
                @click="handleToggleActive(item)"
              >
                <Loader2 v-if="togglingGroupId === item.id" class="w-4 h-4 animate-spin" />
                <Power v-else class="w-4 h-4" />
              </button>
              <button
                v-if="canDelete"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                title="Delete step group"
                aria-label="Delete step group"
                @click="modalState.openDelete(item.id)"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </template>

          <template #empty>
            <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
              <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
                <LayoutList class="w-7 h-7 text-muted-foreground" />
              </div>
              <div>
                <p class="font-display font-medium text-lg text-foreground">No Step Groups Found</p>
                <p class="text-xs max-w-sm mx-auto mt-1">
                  Groups are headings a builder's steps are shown under, e.g. "Core Components" or "Peripherals &amp; Others".
                </p>
              </div>
              <UiButton
                v-if="canCreate"
                variant="primary"
                class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
                @click="modalState.openCreate()"
              >
                <Plus class="w-3.5 h-3.5" />
                <span>Add Group</span>
              </UiButton>
            </div>
          </template>

          <template #footer>
            <UiPagination
              v-model:current-page="currentPage"
              :total-pages="totalPages"
              :total-count="totalCount"
              :items-per-page="itemsPerPage"
              item-label="groups"
              prefix-label="Showing"
              variant="footer"
            />
          </template>
        </UiTable>
      </template>
    </div>

    <!-- Create / Edit Step Group Modal -->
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
        <p class="text-xs font-semibold">Loading step group...</p>
      </div>

      <form
        v-else
        class="w-full relative overflow-hidden flex flex-col cursor-default"
        @submit.prevent="handleSubmit"
      >
        <div class="p-6 border-b border-border flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Groups</span>
            <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
              {{ modalState.isEdit.value ? 'Edit Step Group' : 'Create Step Group' }}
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

          <div>
            <label for="step-group-builder" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Builder <span v-if="modalState.isCreate.value" class="text-destructive">*</span>
            </label>
            <div
              v-if="modalState.isEdit.value"
              class="w-full h-10 px-3.5 flex items-center justify-between bg-muted/30 border border-input rounded-xl text-sm font-medium text-foreground"
            >
              <span class="truncate">{{ getBuilderLabel(Number(formBuilderId)) }}</span>
              <span class="text-[10px] text-muted-foreground">Immutable</span>
            </div>
            <select
              v-else
              id="step-group-builder"
              ref="builderSelectRef"
              v-model="formBuilderId"
              :class="cn(
                'w-full h-10 px-3.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all cursor-pointer',
                fieldErrors.builder ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @change="clearFieldError('builder')"
            >
              <option value="">Select a builder...</option>
              <option v-for="builder in builders" :key="builder.id" :value="String(builder.id)">
                {{ decodeHtmlEntities(builder.name) }}
              </option>
            </select>
            <p v-if="fieldErrors.builder" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.builder }}
            </p>
          </div>

          <div>
            <label for="step-group-name" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Name <span class="text-destructive">*</span>
            </label>
            <input
              id="step-group-name"
              ref="nameInputRef"
              v-model="formName"
              type="text"
              placeholder="e.g. Core Components"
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
            <label for="step-group-order" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Display Order <span v-if="modalState.isEdit.value" class="text-destructive">*</span>
            </label>
            <input
              id="step-group-order"
              v-model="formDisplayOrder"
              type="number"
              min="0"
              step="1"
              :placeholder="modalState.isEdit.value ? '1' : 'Auto'"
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
            <p v-else-if="modalState.isCreate.value" class="text-[11px] text-muted-foreground mt-1">
              Leave blank to place the group after the builder's existing groups.
            </p>
          </div>

          <div v-if="modalState.isEdit.value" class="pt-1">
            <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
              <div>
                <span class="block text-xs font-bold text-foreground">Active Status</span>
                <span class="block text-[11px] text-muted-foreground">
                  Steps of an inactive group are shown under "Other Components" on the storefront.
                </span>
              </div>
              <input
                id="step-group-is-active"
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
            :disabled="isSubmitting || !formName.trim() || (modalState.isCreate.value && !formBuilderId)"
          >
            <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ isSubmitting ? 'Saving...' : (modalState.isEdit.value ? 'Save Changes' : 'Create Group') }}</span>
          </UiButton>
        </div>
      </form>
    </UiAdminModal>

    <!-- View Step Group Modal -->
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
        <p class="text-xs font-semibold">Loading step group...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="w-full relative overflow-hidden flex flex-col">
        <div class="p-6 border-b border-border flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Step Group Details</span>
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

        <div class="p-6 space-y-5 overflow-y-auto">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2 text-xs">
              <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Builder:</span>
              <span class="font-semibold text-foreground">{{ getBuilderLabel(modalState.activeEntity.value.builder) }}</span>
              <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground ml-2">Order:</span>
              <span class="font-mono text-foreground">#{{ modalState.activeEntity.value.display_order }}</span>
            </div>

            <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-border bg-muted/30">
              <span
                :class="cn(
                  'w-2 h-2 rounded-full',
                  modalState.activeEntity.value.is_active ? 'bg-emerald-500' : 'bg-muted-foreground/40'
                )"
              />
              <span
                class="text-[10px] uppercase font-bold tracking-widest"
                :class="modalState.activeEntity.value.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
              >
                {{ modalState.activeEntity.value.is_active ? 'Active' : 'Inactive' }}
              </span>
            </div>
          </div>

          <div v-if="canViewSteps" class="space-y-2">
            <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
              <Layers class="w-3.5 h-3.5" />
              <span>Steps in this group</span>
            </div>
            <div v-if="isLoadingViewSteps" class="flex items-center gap-2 text-xs text-muted-foreground p-3">
              <Loader2 class="w-3.5 h-3.5 animate-spin" />
              <span>Loading steps...</span>
            </div>
            <p v-else-if="viewSteps.length === 0" class="text-xs text-muted-foreground p-3 border border-dashed border-border rounded-xl">
              No steps in this group yet. Pick this group on a step to add it.
            </p>
            <ul v-else class="rounded-xl border border-border/70 divide-y divide-border/70 bg-card overflow-hidden">
              <li v-for="step in viewSteps" :key="step.id" class="px-3 py-2 flex items-center gap-2">
                <span class="w-6 text-[10px] font-mono text-muted-foreground shrink-0">#{{ step.display_order }}</span>
                <NuxtLink
                  :to="{ path: '/admin/system-builder/steps', query: { modal: 'view', id: step.id } }"
                  class="flex-1 min-w-0 text-xs font-bold text-foreground hover:text-primary truncate"
                >
                  {{ decodeHtmlEntities(step.name) }}
                </NuxtLink>
                <span v-if="!step.is_active" class="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">Inactive</span>
              </li>
            </ul>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
              <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                <Clock class="w-3 h-3" />
                <span>Created</span>
              </div>
              <p class="font-mono text-xs font-semibold text-foreground">
                {{ modalState.activeEntity.value.created_at ? formatDateTime(modalState.activeEntity.value.created_at) : 'N/A' }}
              </p>
            </div>
            <div class="p-3.5 rounded-xl border border-border bg-card space-y-1">
              <div class="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                <Clock class="w-3 h-3" />
                <span>Last Updated</span>
              </div>
              <p class="font-mono text-xs font-semibold text-foreground">
                {{ modalState.activeEntity.value.updated_at ? formatDateTime(modalState.activeEntity.value.updated_at) : 'N/A' }}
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
            v-if="canDelete"
            type="button"
            variant="destructive"
            class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
            @click="modalState.openDelete(modalState.activeEntity.value.id)"
          >
            <Trash2 class="w-3.5 h-3.5" />
            <span>Delete Group</span>
          </UiButton>
          <UiButton
            v-if="canEdit"
            type="button"
            variant="primary"
            class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
            @click="modalState.openEdit(modalState.activeEntity.value.id)"
          >
            <Pencil class="w-3.5 h-3.5" />
            <span>Edit Group</span>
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
        <p class="text-xs font-semibold">Loading step group...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="p-6 space-y-5">
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
          <Trash2 class="w-6 h-6" />
        </div>

        <div>
          <h2 class="text-[18px] font-bold text-foreground">Delete Step Group</h2>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            Are you sure you want to delete
            <span class="font-bold text-foreground">"{{ decodeHtmlEntities(modalState.activeEntity.value.name) }}"</span>
            from {{ getBuilderLabel(modalState.activeEntity.value.builder) }}?
          </p>
          <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
            Its steps are kept and become <span class="font-semibold text-foreground">ungrouped</span>.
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
            <span>{{ isDeleting ? 'Deleting...' : 'Delete Group' }}</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
