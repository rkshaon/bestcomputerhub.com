<!-- File: /pages/admin/smart-builder/builders/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { Plus, AlertCircle, ShieldAlert } from 'lucide-vue-next';
import { useSystemBuilderService } from '@/composables/useSystemBuilderService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import { decodeHtmlEntities, getSlugValidationError } from '@/utils';
import type {
  SystemBuilder,
  CreateSystemBuilderPayload,
  UpdateSystemBuilderPayload
} from '@/types';
import UiButton from '@/components/ui/Button.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';
import { extractFieldErrors, type BuilderFieldErrors } from '@/features/admin/smart-builder/builders/builderForm';
import BuilderListToolbar from '@/features/admin/smart-builder/builders/components/BuilderListToolbar.vue';
import BuildersTable from '@/features/admin/smart-builder/builders/components/BuildersTable.vue';
import BuilderFormModal from '@/features/admin/smart-builder/builders/components/BuilderFormModal.vue';
import BuilderViewModal from '@/features/admin/smart-builder/builders/components/BuilderViewModal.vue';
import BuilderDeleteModal from '@/features/admin/smart-builder/builders/components/BuilderDeleteModal.vue';

definePageMeta({
  layout: false
});

useSeoMeta({
  title: 'Smart Builders',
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

const formModalRef = ref<InstanceType<typeof BuilderFormModal> | null>(null);

// Put the cursor in Name as soon as the Create/Edit modal has rendered.
const focusNameInput = async () => {
  await nextTick();
  formModalRef.value?.focus();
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
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
          Smart Builders
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton v-if="canView" :loading="isLoading" @click="fetchBuilders" />
        <AdminHeaderButton v-if="canCreate" variant="primary" :icon="Plus" @click="modalState.openCreate()">Add Builder</AdminHeaderButton>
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
          You do not have the <code class="font-mono text-foreground">{{ PERM_VIEW }}</code> permission required to view smart builders.
        </p>
      </div>

      <template v-else>
        <BuilderListToolbar v-model:items-per-page="itemsPerPage" :total-count="totalCount" :page-sizes="ALLOWED_PAGE_SIZES" />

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
        <BuildersTable
          v-else
          v-model:current-page="currentPage"
          :builders="builders"
          :is-loading="isLoading"
          :can-view="canView"
          :can-create="canCreate"
          :can-edit="canEdit"
          :can-delete="canDelete"
          :toggling-slug="togglingSlug"
          :total-pages="totalPages"
          :total-count="totalCount"
          :items-per-page="itemsPerPage"
          @view="modalState.openView($event)"
          @edit="modalState.openEdit($event)"
          @delete="modalState.openDelete($event)"
          @toggle-active="handleToggleActive"
          @create="modalState.openCreate()"
        />
      </template>
    </div>

    <!-- Create / Edit Builder Modal -->
    <BuilderFormModal
      ref="formModalRef"
      v-model:name="formName"
      v-model:slug="formSlug"
      v-model:description="formDescription"
      v-model:is-active="formIsActive"
      :is-open="isFormOpen"
      :is-edit="modalState.isEdit.value"
      :is-create="modalState.isCreate.value"
      :is-resolving="modalState.isResolving.value"
      :has-entity="!!modalState.activeEntity.value"
      :form-error="formError"
      :field-errors="fieldErrors"
      :is-submitting="isSubmitting"
      @close="modalState.closeModal()"
      @submit="handleSubmit"
      @clear-field="clearFieldError"
    />

    <!-- View Builder Details Modal -->
    <BuilderViewModal
      :is-open="isViewOpen"
      :is-resolving="modalState.isResolving.value"
      :builder="modalState.activeEntity.value"
      :can-edit="canEdit"
      :can-delete="canDelete"
      @close="modalState.closeModal()"
      @delete="modalState.openDelete($event)"
      @edit="modalState.openEdit($event)"
    />

    <!-- Soft-Delete Confirmation Modal -->
    <BuilderDeleteModal
      :is-open="isDeleteOpen"
      :is-resolving="modalState.isResolving.value"
      :builder="modalState.activeEntity.value"
      :delete-error="deleteError"
      :is-deleting="isDeleting"
      @close="modalState.closeModal()"
      @confirm="handleDelete"
    />
  </NuxtLayout>
</template>
