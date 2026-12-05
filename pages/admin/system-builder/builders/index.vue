<!-- File: /pages/admin/system-builder/builders/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import {
  Cpu,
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
  Clock
} from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import { cn, decodeHtmlEntities, formatDate, formatDateTime, getSlugValidationError, lowercaseInputValue } from '@/utils';
import type {
  SystemBuilder,
  CreateSystemBuilderPayload,
  UpdateSystemBuilderPayload
} from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import BuilderStepsAccordion from '@/components/admin/BuilderStepsAccordion.vue';

definePageMeta({
  layout: false
});

useSeoMeta({
  title: 'System Builders',
  robots: 'noindex, nofollow'
});

const PERM_VIEW = 'system_builder_api.view_builder';
const PERM_ADD = 'system_builder_api.add_builder';
const PERM_CHANGE = 'system_builder_api.change_builder';
const PERM_DELETE = 'system_builder_api.delete_builder';

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};

interface BuilderFieldErrors {
  name?: string;
  slug?: string;
  description?: string;
  is_active?: string;
}

const extractFieldErrors = (err: unknown): BuilderFieldErrors => {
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

  const parsed: BuilderFieldErrors = {};
  const keys: Array<keyof BuilderFieldErrors> = ['name', 'slug', 'description', 'is_active'];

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

const builders = ref<SystemBuilder[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);
const togglingSlug = ref<string | null>(null);

const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));

const modalState = useAdminModalState<SystemBuilder>({
  idParam: 'slug',
  getItemId: (item) => item.slug,
  getItems: async (identifier) => {
    const slug = String(identifier).trim();
    if (!slug) return null;

    const rawMode = route.query.modal ?? route.query.action;
    const mode = typeof rawMode === 'string' ? rawMode.trim() : '';
    if (mode === 'view' && !canView.value) return null;
    if (mode === 'edit' && !canEdit.value) return null;
    if (mode === 'delete' && !canDelete.value) return null;

    return await builderService.getBuilder(slug);
  },
  onResolveError: (_identifier, err) => {
    if (err) {
      handleApiError(err, 'Failed to load builder details.');
    }
    modalState.closeModal({ replace: true });
  }
});

// Create / Edit form state
const formName = ref('');
const formSlug = ref('');
const formDescription = ref('');
const formIsActive = ref(true);
const formError = ref<string | null>(null);
const fieldErrors = ref<BuilderFieldErrors>({});
const isSubmitting = ref(false);
const liveSlugError = computed(() => fieldErrors.value.slug || getSlugValidationError(formSlug.value));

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

const resetForm = (entity?: SystemBuilder | null) => {
  formName.value = entity ? decodeHtmlEntities(entity.name || '') : '';
  formSlug.value = entity?.slug ?? '';
  formDescription.value = entity?.description ? decodeHtmlEntities(entity.description) : '';
  formIsActive.value = entity ? Boolean(entity.is_active) : true;
  formError.value = null;
  fieldErrors.value = {};
};

const clearFieldError = (field: keyof BuilderFieldErrors) => {
  if (fieldErrors.value[field]) {
    const { [field]: _removed, ...rest } = fieldErrors.value;
    fieldErrors.value = rest;
  }
  if (formError.value) {
    formError.value = null;
  }
};

const nameInputRef = ref<HTMLInputElement | null>(null);

// Put the cursor in Name as soon as the Create/Edit modal has rendered.
const focusNameInput = async () => {
  await nextTick();
  nameInputRef.value?.focus();
};

watch(
  () => modalState.isCreate.value,
  (isOpen) => {
    if (isOpen) {
      resetForm();
      focusNameInput();
    }
  },
  { immediate: true }
);

watch(
  [() => modalState.isEdit.value, () => modalState.activeEntity.value],
  ([isEdit, entity]) => {
    if (isEdit && entity) {
      resetForm(entity);
      focusNameInput();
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

const fetchBuilders = async () => {
  if (!canView.value) {
    builders.value = [];
    totalCount.value = 0;
    errorMsg.value = null;
    return;
  }

  isLoading.value = true;
  errorMsg.value = null;

  try {
    const res = await builderService.getBuilders({
      page: currentPage.value,
      page_size: itemsPerPage.value
    });
    builders.value = Array.isArray(res.results) ? res.results : [];
    totalCount.value = Number.isFinite(res.count) ? res.count : 0;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to fetch builders.');
    builders.value = [];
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
    formError.value = 'No builder selected for editing.';
    return;
  }

  const trimmedName = formName.value.trim();
  const trimmedSlug = formSlug.value.trim();
  const trimmedDescription = formDescription.value.trim();

  const nextFieldErrors: BuilderFieldErrors = {};
  if (!trimmedName) {
    nextFieldErrors.name = 'Builder name is required.';
  }
  if (isEditing && !trimmedSlug) {
    nextFieldErrors.slug = 'Slug is required when updating a builder.';
  }
  const slugFormatError = getSlugValidationError(trimmedSlug);
  if (slugFormatError) {
    nextFieldErrors.slug = slugFormatError;
  }

  if (Object.keys(nextFieldErrors).length > 0) {
    fieldErrors.value = nextFieldErrors;
    formError.value = nextFieldErrors.name || nextFieldErrors.slug || 'Please correct the highlighted fields.';
    return;
  }

  if (isSubmitting.value) return;
  isSubmitting.value = true;
  formError.value = null;
  fieldErrors.value = {};

  const fallback = isEditing ? 'Failed to update builder.' : 'Failed to create builder.';

  try {
    if (isEditing && editingEntity) {
      const payload: UpdateSystemBuilderPayload = {
        name: trimmedName,
        slug: trimmedSlug,
        description: trimmedDescription,
        is_active: formIsActive.value
      };
      await builderService.updateBuilder(editingEntity.slug, payload, true);
      toastSuccess('Builder updated successfully.');
    } else {
      const payload: CreateSystemBuilderPayload = {
        name: trimmedName
      };
      if (trimmedSlug) {
        payload.slug = trimmedSlug;
      }
      if (trimmedDescription) {
        payload.description = trimmedDescription;
      }
      await builderService.createBuilder(payload);
      toastSuccess('Builder created successfully.');
    }

    await modalState.closeModal();
    await fetchBuilders();
  } catch (err: unknown) {
    fieldErrors.value = extractFieldErrors(err);
    formError.value = extractErrorMessage(err, fallback);
    handleApiError(err, fallback);
  } finally {
    isSubmitting.value = false;
  }
};

const handleToggleActive = async (builder: SystemBuilder) => {
  if (!canEdit.value || togglingSlug.value !== null) return;

  togglingSlug.value = builder.slug;
  const nextActive = !builder.is_active;

  try {
    const updated = await builderService.updateBuilder(builder.slug, { is_active: nextActive }, true);
    const idx = builders.value.findIndex((item) => item.slug === builder.slug);
    if (idx !== -1) {
      builders.value[idx] = {
        ...builders.value[idx],
        ...updated
      };
    }
    if (modalState.activeEntity.value?.slug === builder.slug) {
      modalState.activeEntity.value = {
        ...modalState.activeEntity.value,
        ...updated
      };
    }
    toastSuccess(updated.is_active ? 'Builder activated.' : 'Builder deactivated.');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to update builder status.');
  } finally {
    togglingSlug.value = null;
  }
};

const handleDelete = async () => {
  if (!hasPermission(PERM_DELETE)) {
    deleteError.value = `Access denied. The ${PERM_DELETE} permission is required to delete a builder.`;
    return;
  }

  const builder = modalState.activeEntity.value;
  if (!builder || isDeleting.value) return;

  isDeleting.value = true;
  deleteError.value = null;

  try {
    await builderService.deleteBuilder(builder.slug);
    toastSuccess('Builder deleted successfully.');
    deleteError.value = null;
    await modalState.closeModal();

    if (builders.value.length === 1 && currentPage.value > 1) {
      currentPage.value -= 1;
    } else {
      await fetchBuilders();
    }
  } catch (err: unknown) {
    const message = extractErrorMessage(err, 'Failed to delete builder.');
    deleteError.value = message;
    handleApiError(err, 'Failed to delete builder.');
  } finally {
    isDeleting.value = false;
  }
};

// Reset to page 1 on page size changes; otherwise fetch directly
watch(itemsPerPage, () => {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    fetchBuilders();
  }
});

watch(currentPage, () => {
  fetchBuilders();
});

// Keep pagination parameters synchronized in URL query
watch([currentPage, itemsPerPage], () => {
  const query: Record<string, string | string[] | undefined> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') {
      query[key] = value;
    }
  }

  const nextPageStr = currentPage.value !== 1 ? String(currentPage.value) : undefined;
  const nextPageSizeStr = itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined;

  if (query.page === nextPageStr && query.pageSize === nextPageSizeStr) {
    return;
  }

  if (nextPageStr) {
    query.page = nextPageStr;
  } else {
    delete query.page;
  }

  if (nextPageSizeStr) {
    query.pageSize = nextPageSizeStr;
  } else {
    delete query.pageSize;
  }

  router.replace({ query });
});

// Sync from URL changes (browser Back / Forward navigation)
watch(
  () => route.query,
  (q) => {
    const nextPage = parsePositiveInt(q.page, 1);
    if (currentPage.value !== nextPage) {
      currentPage.value = nextPage;
    }

    const nextPageSize = parsePageSize(q.pageSize);
    if (itemsPerPage.value !== nextPageSize) {
      itemsPerPage.value = nextPageSize;
    }
  }
);

onMounted(() => {
  fetchBuilders();
});

const tableColumns = computed<UiTableColumn<SystemBuilder>[]>(() => {
  const cols: UiTableColumn<SystemBuilder>[] = [
    { key: 'name', label: 'Builder', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'slug', label: 'Slug', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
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
          System Builders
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
          <span>Add Builder</span>
        </UiButton>
        <UiButton
          v-if="canView"
          variant="outline"
          class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs"
          :disabled="isLoading"
          @click="fetchBuilders"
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
          You do not have the <code class="font-mono text-foreground">{{ PERM_VIEW }}</code> permission required to view system builders.
        </p>
      </div>

      <template v-else>
        <!-- Compact List Toolbar -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Cpu class="w-4 h-4" />
            </div>
            <div>
              <p class="text-xs font-bold text-foreground">
                PC Builder Configurations
              </p>
              <p class="text-[11px] text-muted-foreground">
                {{ totalCount }} {{ totalCount === 1 ? 'builder' : 'builders' }} total
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 self-end sm:self-center">
            <label
              for="builders-page-size"
              class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground"
            >
              Show:
            </label>
            <select
              id="builders-page-size"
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
            <p class="text-lg font-bold text-foreground">Failed to Load Builders</p>
            <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ errorMsg }}</p>
          </div>
          <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchBuilders">
            Try Again
          </UiButton>
        </div>

        <!-- Paginated Builders Table -->
        <UiTable
          v-else
          :columns="tableColumns"
          :data="builders"
          :loading="isLoading"
          key-field="id"
        >
          <!-- Name Column -->
          <template #cell-name="{ item }">
            <div class="flex items-start gap-3 max-w-md">
              <div class="w-8 h-8 bg-primary/10 text-primary border border-primary/20 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                <Cpu class="w-4 h-4" />
              </div>
              <div class="min-w-0">
                <button
                  type="button"
                  class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
                  @click="modalState.openView(item.slug)"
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
            </div>
          </template>

          <!-- Slug Column -->
          <template #cell-slug="{ item }">
            <code class="font-mono text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-md border border-border/80 font-semibold">
              {{ item.slug }}
            </code>
          </template>

          <!-- Status Column -->
          <template #cell-is_active="{ item }">
            <button
              v-if="canEdit"
              type="button"
              role="switch"
              :aria-checked="item.is_active"
              :aria-label="item.is_active ? `Deactivate ${decodeHtmlEntities(item.name)}` : `Activate ${decodeHtmlEntities(item.name)}`"
              :title="item.is_active ? 'Deactivate builder' : 'Activate builder'"
              :disabled="togglingSlug !== null"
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
              <Loader2 v-if="togglingSlug === item.slug" class="w-3.5 h-3.5 animate-spin text-muted-foreground" />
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
                  item.is_active
                    ? 'bg-emerald-500 ring-emerald-500/10'
                    : 'bg-muted-foreground/30 ring-muted-foreground/10'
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

          <!-- Created Column -->
          <template #cell-created_at="{ item }">
            <span class="font-mono text-xs text-muted-foreground">
              {{ formatDate(item.created_at) }}
            </span>
          </template>

          <!-- Actions Column (rendered inside UiTable overflow popover) -->
          <template #cell-actions="{ item }">
            <div class="flex items-center justify-end gap-1">
              <button
                v-if="canView"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                title="View builder details"
                aria-label="View builder details"
                @click="modalState.openView(item.slug)"
              >
                <Eye class="w-4 h-4" />
              </button>
              <button
                v-if="canEdit"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                title="Edit builder"
                aria-label="Edit builder"
                @click="modalState.openEdit(item.slug)"
              >
                <Pencil class="w-4 h-4" />
              </button>
              <button
                v-if="canEdit"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                :title="item.is_active ? 'Deactivate builder' : 'Activate builder'"
                :aria-label="item.is_active ? 'Deactivate builder' : 'Activate builder'"
                :disabled="togglingSlug !== null"
                @click="handleToggleActive(item)"
              >
                <Loader2 v-if="togglingSlug === item.slug" class="w-4 h-4 animate-spin" />
                <Power v-else class="w-4 h-4" />
              </button>
              <button
                v-if="canDelete"
                type="button"
                class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                title="Delete builder"
                aria-label="Delete builder"
                @click="modalState.openDelete(item.slug)"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </template>

          <!-- Empty State -->
          <template #empty>
            <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
              <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
                <Cpu class="w-7 h-7 text-muted-foreground" />
              </div>
              <div>
                <p class="font-display font-medium text-lg text-foreground">No Builders Found</p>
                <p class="text-xs max-w-sm mx-auto mt-1">
                  Create your first system builder configuration to organize PC builder steps and component categories.
                </p>
              </div>
              <UiButton
                v-if="canCreate"
                variant="primary"
                class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
                @click="modalState.openCreate()"
              >
                <Plus class="w-3.5 h-3.5" />
                <span>Add Builder</span>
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
              item-label="builders"
              prefix-label="Showing"
              variant="footer"
            />
          </template>
        </UiTable>
      </template>
    </div>

    <!-- Create / Edit Builder Modal -->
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
        <p class="text-xs font-semibold">Loading builder details...</p>
      </div>

      <form
        v-else
        class="w-full relative overflow-hidden flex flex-col cursor-default"
        @submit.prevent="handleSubmit"
      >
        <div class="p-6 border-b border-border flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">System Builder</span>
            <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">
              {{ modalState.isEdit.value ? 'Edit Builder' : 'Create Builder' }}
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
            <label for="builder-name" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Name <span class="text-destructive">*</span>
            </label>
            <input
              id="builder-name"
              ref="nameInputRef"
              v-model="formName"
              type="text"
              placeholder="e.g. Custom Gaming PC"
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
            <label for="builder-slug" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Slug <span v-if="modalState.isEdit.value" class="text-destructive">*</span>
            </label>
            <input
              id="builder-slug"
              :value="formSlug"
              type="text"
              :placeholder="modalState.isEdit.value ? 'e.g. custom-gaming-pc' : 'Optional — auto-generated from name if omitted'"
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
            <p v-else-if="modalState.isCreate.value" class="text-[11px] text-muted-foreground mt-1">
              Leave blank to let the backend generate a unique slug from the builder name.
            </p>
          </div>

          <div>
            <label for="builder-description" class="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Description
            </label>
            <textarea
              id="builder-description"
              v-model="formDescription"
              rows="3"
              placeholder="Brief overview of this system builder workflow..."
              :class="cn(
                'w-full px-3.5 py-2.5 bg-background border rounded-xl text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-y',
                fieldErrors.description ? 'border-destructive' : 'border-input'
              )"
              :disabled="isSubmitting"
              @input="clearFieldError('description')"
            />
            <p v-if="fieldErrors.description" class="text-[11px] font-medium text-destructive mt-1">
              {{ fieldErrors.description }}
            </p>
          </div>

          <div v-if="modalState.isEdit.value" class="pt-1">
            <label class="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
              <div>
                <span class="block text-xs font-bold text-foreground">Active Status</span>
                <span class="block text-[11px] text-muted-foreground">
                  Controls whether this builder is active.
                </span>
              </div>
              <input
                id="builder-is-active"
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
            :disabled="isSubmitting || !formName.trim() || getSlugValidationError(formSlug) !== null"
          >
            <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ isSubmitting ? 'Saving...' : (modalState.isEdit.value ? 'Save Changes' : 'Create Builder') }}</span>
          </UiButton>
        </div>
      </form>
    </UiAdminModal>

    <!-- View Builder Details Modal -->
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
        <p class="text-xs font-semibold">Loading builder details...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="w-full relative overflow-hidden flex flex-col">
        <div class="p-6 border-b border-border flex items-center justify-between">
          <div>
            <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Builder Details</span>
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
            <div class="flex items-center gap-2">
              <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Slug:</span>
              <code class="font-mono text-xs text-foreground bg-muted px-2.5 py-1 rounded-md border border-border">
                {{ modalState.activeEntity.value.slug }}
              </code>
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

          <div class="pt-2 border-t border-border">
            <BuilderStepsAccordion :builder-id="modalState.activeEntity.value.id" />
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
            @click="modalState.openDelete(modalState.activeEntity.value.slug)"
          >
            <Trash2 class="w-3.5 h-3.5" />
            <span>Delete Builder</span>
          </UiButton>
          <UiButton
            v-if="canEdit"
            type="button"
            variant="primary"
            class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
            @click="modalState.openEdit(modalState.activeEntity.value.slug)"
          >
            <Pencil class="w-3.5 h-3.5" />
            <span>Edit Builder</span>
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
        <p class="text-xs font-semibold">Loading builder details...</p>
      </div>

      <div v-else-if="modalState.activeEntity.value" class="p-6 space-y-5">
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
          <Trash2 class="w-6 h-6" />
        </div>

        <div>
          <h2 class="text-[18px] font-bold text-foreground">Delete System Builder</h2>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            Are you sure you want to delete
            <span class="font-bold text-foreground">"{{ decodeHtmlEntities(modalState.activeEntity.value.name) }}"</span>
            (<code class="font-mono text-foreground">{{ modalState.activeEntity.value.slug }}</code>)?
          </p>
          <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
            This performs a <span class="font-semibold text-foreground">soft delete</span>. Builders that still have active steps cannot be deleted until those steps are deactivated or removed.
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
            <span>{{ isDeleting ? 'Deleting...' : 'Delete Builder' }}</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
