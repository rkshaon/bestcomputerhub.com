<!-- File: /pages/admin/cms/pages/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { 
  Plus, 
  RefreshCw, 
  AlertCircle
} from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useCmsService } from '@/composables/useCmsService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { toastSuccess, toastError, extractErrorMessage } from '@/composables/useToast';
import { buildSectionContentBlock, getRichTextBlockValue } from '@/utils/cms';
import type { CmsPage, CmsPageDetail, PageSectionItem, CreatePagePayload, UpdatePagePayload } from '@/types/cms';
import UiButton from '@/components/ui/Button.vue';
import CmsPagesSummaryCards from '@/features/admin/cms/pages/components/CmsPagesSummaryCards.vue';
import CmsPagesFilterBar from '@/features/admin/cms/pages/components/CmsPagesFilterBar.vue';
import CmsPagesTable from '@/features/admin/cms/pages/components/CmsPagesTable.vue';
import CmsPageCreateModal from '@/features/admin/cms/pages/components/CmsPageCreateModal.vue';
import CmsPageEditModal from '@/features/admin/cms/pages/components/CmsPageEditModal.vue';
import CmsPageViewModal from '@/features/admin/cms/pages/components/CmsPageViewModal.vue';
import CmsPageDeleteModal from '@/features/admin/cms/pages/components/CmsPageDeleteModal.vue';
import CmsCompositionModal from '@/features/admin/cms/pages/components/CmsCompositionModal.vue';
import CmsCreateSectionModal from '@/features/admin/cms/pages/components/CmsCreateSectionModal.vue';
import CmsSectionFormModal from '@/features/admin/cms/pages/components/CmsSectionFormModal.vue';
import { useCmsPageComposition } from '@/features/admin/cms/pages/composables/useCmsPageComposition';
import { useCreatePageSections } from '@/features/admin/cms/pages/composables/useCreatePageSections';
import { getPageStatusKey } from '@/features/admin/cms/pages/helpers';

definePageMeta({
  layout: false
});

const route = useRoute();
const router = useRouter();
const cmsService = useCmsService();
const { canViewModule, canCreateInModule, canEditInModule, canDeleteInModule } = useAdminPermissions();

const canView = computed(() => canViewModule('/admin/cms/pages'));
const canCreate = computed(() => canCreateInModule('/admin/cms/pages'));
const canEdit = computed(() => canEditInModule('/admin/cms/pages'));
const canDelete = computed(() => canDeleteInModule('/admin/cms/pages'));

const pagesList = ref<CmsPage[]>([]);
const totalCount = ref(0);
const totalPages = ref(1);
const isLoading = ref(false);
const fetchError = ref<string | null>(null);
const isDeleting = ref(false);
const isSubmitting = ref(false);
const formError = ref<string | null>(null);

const searchQuery = ref(route.query.search ? String(route.query.search) : '');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const statusFilter = ref<'all' | 'active' | 'archived'>((route.query.status as 'all' | 'active' | 'archived') || 'all');
const currentPage = ref(route.query.page ? parseInt(String(route.query.page)) || 1 : 1);
const itemsPerPage = ref(route.query.pageSize ? parseInt(String(route.query.pageSize)) || 10 : 10);

const newPageForm = ref<CreatePagePayload>({
  title: '',
  slug: '',
  template_key: 'blank',
  seo_title: '',
  seo_description: ''
});

const editPageForm = ref<UpdatePagePayload>({
  title: '',
  slug: '',
  seo_title: '',
  seo_description: ''
});

const modalState = useAdminModalState<CmsPageDetail>({
  getItems: async (id) => {
    return await cmsService.getPageDetail(id);
  },
  onResolveError: (id) => {
    toastError(`CMS Page #${id} could not be retrieved.`);
    modalState.closeModal({ replace: true });
  }
});

const selectedPage = computed(() => modalState.activeEntity.value);

const viewSections = computed<PageSectionItem[]>(() => {
  if (!selectedPage.value?.sections || !Array.isArray(selectedPage.value.sections)) {
    return [];
  }
  return [...selectedPage.value.sections].sort((a, b) => {
    const orderA = a.display_order ?? (a as any).sort_order ?? 0;
    const orderB = b.display_order ?? (b as any).sort_order ?? 0;
    return orderA - orderB;
  });
});

watch(selectedPage, (page) => {
  if (page) {
    if (modalState.isEdit.value) {
      editPageForm.value = {
        title: page.title || '',
        slug: page.slug || '',
        seo_title: page.seo_title || '',
        seo_description: page.seo_description || ''
      };
      formError.value = null;
    }
  }
}, { immediate: true });

const {
  activeCompositionPage,
  compositionSections,
  isCompositionOpen,
  compositionError,
  isSectionSubmitting,
  sectionFormModalOpen,
  editingSectionId,
  sectionForm,
  richTextContent,
  richTextAlignment,
  openComposition,
  handleEditSectionTypeChange,
  openAddSectionModal,
  openEditSectionModal,
  handleSaveSection,
  handleDeleteSection,
  handleDuplicateSection,
  handleMoveSection
} = useCmsPageComposition(selectedPage);

const {
  createSections,
  isCreateSectionModalOpen,
  editingCreateSectionIndex,
  currentCreateSection,
  handleSectionTypeChange,
  openAddCreateSectionModal,
  openEditCreateSectionModal,
  saveCreateSection,
  removeCreateSection,
  duplicateCreateSection,
  moveCreateSection
} = useCreatePageSections();

const fetchPages = async () => {
  isLoading.value = true;
  fetchError.value = null;
  try {
    const res = await cmsService.getPagesList({
      page: currentPage.value,
      page_size: itemsPerPage.value,
      search: debouncedSearchQuery.value || undefined,
      archived: statusFilter.value === 'archived' ? true : undefined
    });
    pagesList.value = res.results || [];
    totalCount.value = res.count || 0;
    totalPages.value = res.pages || Math.ceil(totalCount.value / itemsPerPage.value) || 1;
  } catch (err: any) {
    fetchError.value = extractErrorMessage(err, 'Failed to retrieve CMS pages list.');
  } finally {
    isLoading.value = false;
  }
};

const updateRouteAndFetch = () => {
  const query: Record<string, string | number | undefined> = {
    ...route.query,
    page: currentPage.value > 1 ? currentPage.value : undefined,
    pageSize: itemsPerPage.value !== 10 ? itemsPerPage.value : undefined,
    search: searchQuery.value.trim() || undefined,
    status: statusFilter.value !== 'all' ? statusFilter.value : undefined
  };

  Object.keys(query).forEach((key) => {
    if (query[key] === undefined) delete query[key];
  });

  router.push({ query });
  fetchPages();
};

watch(debouncedSearchQuery, () => {
  currentPage.value = 1;
  updateRouteAndFetch();
});

watch(statusFilter, () => {
  currentPage.value = 1;
  updateRouteAndFetch();
});

watch(currentPage, () => {
  updateRouteAndFetch();
});

watch(() => modalState.isCreate.value, (isCr) => {
  if (isCr) {
    newPageForm.value = {
      title: '',
      slug: '',
      template_key: 'blank',
      seo_title: '',
      seo_description: ''
    };
    createSections.value = [];
    formError.value = null;
  }
});

const createModalRef = ref<InstanceType<typeof CmsPageCreateModal> | null>(null);

const scrollCreateModalToTop = () => {
  createModalRef.value?.scrollToTop();
};

const handleCreatePage = async () => {
  if (isSubmitting.value) return;

  if (!newPageForm.value.title?.trim() || !newPageForm.value.slug?.trim()) {
    formError.value = 'Title and slug are required fields.';
    scrollCreateModalToTop();
    return;
  }
  if (!canCreate.value) {
    toastError('You do not have permission to create CMS pages.');
    return;
  }

  isSubmitting.value = true;
  formError.value = null;

  try {
    const payload: CreatePagePayload = {
      title: newPageForm.value.title,
      slug: newPageForm.value.slug,
      seo_title: newPageForm.value.seo_title,
      seo_description: newPageForm.value.seo_description
    };

    if (createSections.value.length > 0) {
      payload.sections = createSections.value.map(s => ({
        name: s.name || 'Section',
        global_section: null,
        content: buildSectionContentBlock(
          s.section_type,
          s.section_type === 'rich_text' ? getRichTextBlockValue(s.value) : s.value
        )
      }));
    } else {
      payload.template_key = newPageForm.value.template_key || 'blank';
    }

    await cmsService.createPage(payload);
    toastSuccess(`CMS Page "${newPageForm.value.title}" successfully created.`);
    modalState.closeModal();
    await fetchPages();
  } catch (err: any) {
    formError.value = extractErrorMessage(err, 'Failed to create CMS page.');
    toastError(formError.value);
    scrollCreateModalToTop();
  } finally {
    isSubmitting.value = false;
  }
};

const handleUpdatePage = async () => {
  if (!selectedPage.value) return;
  if (!editPageForm.value.title?.trim() || !editPageForm.value.slug?.trim()) {
    formError.value = 'Title and slug are required fields.';
    return;
  }
  if (!canEdit.value) {
    toastError('You do not have permission to update CMS pages.');
    return;
  }

  isSubmitting.value = true;
  formError.value = null;

  try {
    await cmsService.updatePage(selectedPage.value.id, editPageForm.value);
    toastSuccess(`CMS Page "${editPageForm.value.title}" successfully updated.`);
    modalState.closeModal();
    await fetchPages();
  } catch (err: any) {
    formError.value = extractErrorMessage(err, 'Failed to update CMS page.');
    toastError(formError.value);
  } finally {
    isSubmitting.value = false;
  }
};

const handlePublishPage = async (page: CmsPage) => {
  if (!canEdit.value) {
    toastError('You do not have permission to publish CMS pages.');
    return;
  }
  try {
    await cmsService.publishPage(page.id);
    toastSuccess(`CMS Page "${page.title}" has been published.`);
    await fetchPages();
    if (modalState.isView.value || modalState.isEdit.value) await modalState.resolveEntity();
  } catch (err: any) {
    toastError(extractErrorMessage(err, 'Failed to publish CMS page.'));
  }
};

const handleUnpublishPage = async (page: CmsPage) => {
  if (!canEdit.value) {
    toastError('You do not have permission to unpublish CMS pages.');
    return;
  }
  try {
    await cmsService.unpublishPage(page.id);
    toastSuccess(`CMS Page "${page.title}" has been unpublished.`);
    await fetchPages();
    if (modalState.isView.value || modalState.isEdit.value) await modalState.resolveEntity();
  } catch (err: any) {
    toastError(extractErrorMessage(err, 'Failed to unpublish CMS page.'));
  }
};

const handleArchivePage = async (page: CmsPage) => {
  if (!canEdit.value) {
    toastError('You do not have permission to archive CMS pages.');
    return;
  }
  if (!window.confirm(`Are you sure you want to archive page "${page.title}"?`)) return;

  try {
    await cmsService.archivePage(page.id);
    toastSuccess(`CMS Page "${page.title}" has been archived.`);
    await fetchPages();
  } catch (err: any) {
    toastError(extractErrorMessage(err, 'Failed to archive CMS page.'));
  }
};

const handleRestorePage = async (page: CmsPage) => {
  if (!canEdit.value) {
    toastError('You do not have permission to restore CMS pages.');
    return;
  }
  try {
    await cmsService.restorePage(page.id);
    toastSuccess(`CMS Page "${page.title}" has been restored.`);
    await fetchPages();
  } catch (err: any) {
    toastError(extractErrorMessage(err, 'Failed to restore CMS page.'));
  }
};

const handleDeletePage = async () => {
  const page = selectedPage.value;
  if (!page) return;
  if (!canDelete.value) {
    toastError('You do not have permission to delete CMS pages.');
    return;
  }
  isDeleting.value = true;
  try {
    await cmsService.deletePage(page.id);
    toastSuccess(`CMS Page "${page.title}" has been deleted.`);
    await modalState.closeModal();
    if (pagesList.value.length === 1 && currentPage.value > 1) {
      currentPage.value--;
    }
    await fetchPages();
  } catch (err: any) {
    toastError(extractErrorMessage(err, 'Failed to delete CMS page.'));
  } finally {
    isDeleting.value = false;
  }
};

const publishedCount = computed(() => pagesList.value.filter(p => getPageStatusKey(p) === 'published').length);

onMounted(async () => {
  if (canView.value) {
    await fetchPages();
  }
});
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-xl font-display font-extrabold tracking-tight text-foreground">
          CMS Pages
        </h1>
      </div>
    </template>

    <template #header-actions>
      <div class="flex items-center gap-2">
        <UiButton 
          variant="outline" 
          class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs"
          @click="fetchPages"
          :disabled="isLoading"
        >
          <RefreshCw :class="['w-3.5 h-3.5', isLoading && 'animate-spin']" />
          <span>Refresh</span>
        </UiButton>

        <UiButton 
          v-if="canCreate"
          class="rounded-xl h-9 px-3.5 gap-1.5 shadow-md shadow-primary/10 bg-primary text-primary-foreground font-bold text-xs"
          @click="modalState.openCreate()"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>New Page</span>
        </UiButton>
      </div>
    </template>

    <!-- Permission Guard -->
    <div v-if="!canView" class="p-8 text-center bg-card border border-border rounded-2xl shadow-xs">
      <AlertCircle class="w-12 h-12 text-destructive mx-auto mb-3" />
      <h2 class="text-lg font-bold text-foreground mb-1">Access Restricted</h2>
      <p class="text-sm text-muted-foreground">You do not have permission to view CMS Pages.</p>
    </div>

    <div v-else class="space-y-4 animate-in fade-in duration-500">
      <CmsPagesSummaryCards :total-count="totalCount" :published-count="publishedCount" />

      <CmsPagesFilterBar v-model:search="searchQuery" v-model:status="statusFilter" />

      <!-- Error State -->
      <div v-if="fetchError" class="p-4 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center justify-between text-destructive">
        <div class="flex items-center gap-3">
          <AlertCircle class="w-5 h-5 shrink-0" />
          <span class="text-xs font-medium">{{ fetchError }}</span>
        </div>
        <UiButton variant="outline" size="sm" class="h-8 text-xs border-destructive/30" @click="fetchPages">
          Retry
        </UiButton>
      </div>

      <CmsPagesTable
        v-model:current-page="currentPage"
        :pages="pagesList"
        :loading="isLoading"
        :can-edit="canEdit"
        :can-delete="canDelete"
        :total-count="totalCount"
        :total-pages="totalPages"
        :items-per-page="itemsPerPage"
        @view="modalState.openView($event)"
        @edit="modalState.openEdit($event)"
        @compose="openComposition"
        @publish="handlePublishPage"
        @unpublish="handleUnpublishPage"
        @archive="handleArchivePage"
        @restore="handleRestorePage"
        @delete="modalState.openDelete($event)"
      />
    </div>

    <CmsPageCreateModal
      ref="createModalRef"
      :is-open="modalState.isCreate.value"
      :form="newPageForm"
      :sections="createSections"
      :form-error="formError"
      :is-submitting="isSubmitting"
      @close="modalState.closeModal()"
      @submit="handleCreatePage"
      @add-section="openAddCreateSectionModal"
      @edit-section="openEditCreateSectionModal"
      @duplicate-section="duplicateCreateSection"
      @remove-section="removeCreateSection"
      @move-section="moveCreateSection"
    />

    <CmsCreateSectionModal
      :is-open="isCreateSectionModalOpen"
      :is-editing="editingCreateSectionIndex !== null"
      :section="currentCreateSection"
      @close="isCreateSectionModalOpen = false"
      @save="saveCreateSection"
      @type-change="handleSectionTypeChange"
    />

    <CmsPageEditModal
      :is-open="modalState.isEdit.value"
      :form="editPageForm"
      :page="selectedPage"
      :sections="compositionSections"
      :form-error="formError"
      :is-submitting="isSubmitting"
      @close="modalState.closeModal()"
      @submit="handleUpdatePage"
      @publish="handlePublishPage"
      @unpublish="handleUnpublishPage"
      @add-section="openAddSectionModal"
      @edit-section="openEditSectionModal"
      @duplicate-section="handleDuplicateSection"
      @delete-section="handleDeleteSection"
      @move-section="handleMoveSection"
    />

    <CmsPageViewModal
      :is-open="modalState.isView.value"
      :page="selectedPage"
      :view-sections="viewSections"
      :can-edit="canEdit"
      @close="modalState.closeModal()"
      @edit="modalState.openEdit($event)"
      @publish="handlePublishPage"
      @unpublish="handleUnpublishPage"
    />

    <CmsCompositionModal
      :is-open="isCompositionOpen"
      :page="activeCompositionPage"
      :sections="compositionSections"
      :error="compositionError"
      @close="isCompositionOpen = false"
      @refresh="openComposition(activeCompositionPage!)"
      @add-section="openAddSectionModal"
      @edit-section="openEditSectionModal"
      @duplicate-section="handleDuplicateSection"
      @delete-section="handleDeleteSection"
      @move-section="handleMoveSection"
    />

    <CmsSectionFormModal
      v-model:rich-text-content="richTextContent"
      v-model:rich-text-alignment="richTextAlignment"
      :is-open="sectionFormModalOpen"
      :is-editing="!!editingSectionId"
      :is-submitting="isSectionSubmitting"
      :form="sectionForm"
      @close="sectionFormModalOpen = false"
      @save="handleSaveSection"
      @type-change="handleEditSectionTypeChange"
    />

    <CmsPageDeleteModal
      :is-open="modalState.isDelete.value"
      :page="selectedPage"
      :is-deleting="isDeleting"
      @close="modalState.closeModal()"
      @confirm="handleDeletePage"
    />
  </NuxtLayout>
</template>
