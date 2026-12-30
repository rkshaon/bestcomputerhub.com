<!-- File: /pages/admin/brands/index.vue -->
<script setup lang="ts">
import {
  Plus,
  Search,
  Tag,
  AlertCircle,
  ShieldAlert
} from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useBrandService } from '@/composables/useBrandService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import type { Brand, BrandFormPayload, BrandSummary } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import { toastSuccess, toastError, toastInfo, extractErrorMessage } from '@/composables/useToast';
import Button from '@/components/ui/Button.vue';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useInfinitePagination, type PaginatedResponse } from '@/composables/useInfinitePagination';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';
import BrandStatCards from '@/features/admin/brands/components/BrandStatCards.vue';
import BrandFilterBar from '@/features/admin/brands/components/BrandFilterBar.vue';
import BrandGridCard from '@/features/admin/brands/components/BrandGridCard.vue';
import BrandNameCell from '@/features/admin/brands/components/BrandNameCell.vue';
import BrandStatusCell from '@/features/admin/brands/components/BrandStatusCell.vue';
import BrandRowActions from '@/features/admin/brands/components/BrandRowActions.vue';
import BrandFormModal from '@/features/admin/brands/components/BrandFormModal.vue';
import BrandViewModal from '@/features/admin/brands/components/BrandViewModal.vue';
import BrandDeleteModal from '@/features/admin/brands/components/BrandDeleteModal.vue';
import { useBrandLogoUpload } from '@/features/admin/brands/composables/useBrandLogoUpload';
import { useBrandReorder } from '@/features/admin/brands/composables/useBrandReorder';
import {
  getStorefrontBrandUrl,
  getBrandOrderingParam,
  parseBrandSort,
  DEFAULT_BRAND_SORT,
  type BrandSortOrder
} from '@/features/admin/brands/utils/brandDisplay';
import { getBrandProductCount } from '@/utils/brandProductCount';

definePageMeta({
  layout: false
});

const brandService = useBrandService();
const { canViewModule, canCreateInModule, canEditInModule, canDeleteInModule } = useAdminPermissions();

const canView = computed(() => canViewModule('/admin/brands'));
const canCreate = computed(() => canCreateInModule('/admin/brands'));
const canEdit = computed(() => canEditInModule('/admin/brands'));
const canDelete = computed(() => canDeleteInModule('/admin/brands'));

const route = useRoute();
const router = useRouter();

// State vectors initialized from URL query parameters
const brandsList = ref<Brand[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const searchQuery = ref(route.query.search ? String(route.query.search) : '');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const statusFilter = ref<'all' | 'active' | 'inactive'>((route.query.status as 'all' | 'active' | 'inactive') || 'all');
const noProductFilter = ref<boolean>(route.query.no_product === 'true');
const sortOrder = ref<BrandSortOrder>(parseBrandSort(route.query.ordering));
// Drag-and-drop re-ordering only makes sense in Display order.
const canReorder = computed(() => canEdit.value && sortOrder.value === DEFAULT_BRAND_SORT);
const currentPage = ref(route.query.page ? parseInt(String(route.query.page)) || 1 : 1);
const itemsPerPage = ref(route.query.pageSize ? parseInt(String(route.query.pageSize)) || 10 : 10);
const viewMode = ref<'grid' | 'list'>('list');
const isSubmitPending = ref(false);

// Reusable URL-driven modal state infrastructure
const modalState = useAdminModalState<Brand>({
  getItems: async (id) => {
    return await brandService.getBrandDetails(id, { includeInactive: true });
  },
  onResolveError: (id) => {
    toastError(`Brand #${id} could not be resolved.`);
    modalState.closeModal({ replace: true });
  }
});

const selectedBrand = computed(() => modalState.activeEntity.value);

const isCreateModalOpen = computed(() => modalState.isCreate.value && canCreate.value);
const isEditModalOpen = computed(() => modalState.isEdit.value && canEdit.value);
const isViewModalOpen = computed(() => modalState.isView.value && canView.value);
const isDeleteModalOpen = computed(() => modalState.isDelete.value && canDelete.value && !!modalState.activeEntity.value);


// Form payload states
const formError = ref<string | null>(null);
const formPayload = ref<BrandFormPayload>({
  id: '',
  name: '',
  slug: '',
  description: '',
  is_active: true,
  display_order: 1
});

// Logo file state shared by the create and edit forms
const {
  selectedLogoFile,
  logoPreviewUrl,
  isLogoDragActive,
  handleLogoFileSelect,
  handleLogoDrop,
  removeSelectedLogo
} = useBrandLogoUpload(formError);

watch(() => modalState.activeEntity.value, (newBrand) => {
  if (newBrand && modalState.isEdit.value) {
    formPayload.value = {
      id: String(newBrand.id),
      name: newBrand.name,
      slug: newBrand.slug,
      description: newBrand.description || '',
      is_active: newBrand.is_active !== false,
      display_order: newBrand.display_order !== undefined ? newBrand.display_order : 1
    };
    formError.value = null;
    selectedLogoFile.value = null;
    logoPreviewUrl.value = newBrand.logo || null;
  }
}, { immediate: true });

watch(() => modalState.isCreate.value, (isCr) => {
  if (isCr) {
    formPayload.value = { id: '', name: '', slug: '', description: '', is_active: true, display_order: 1 };
    formError.value = null;
    removeSelectedLogo();
  }
});

// Toast notification broker using global vue-sonner
const triggerToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
  if (type === 'success') {
    toastSuccess(message);
  } else if (type === 'error') {
    toastError(message);
  } else {
    toastInfo(message);
  }
};

// Infinite scroll pagination composable for Grid View
const {
  items: gridBrands,
  totalCount: gridTotalCount,
  isLoading: isGridLoading,
  isFetchingNextPage: isGridFetchingNext,
  hasMore: gridHasMore,
  error: gridError,
  fetchFirstPage: fetchGridFirstPage,
  loadNextPage: loadGridNextPage,
  refresh: refreshGridPagination,
  reset: resetGridPagination
} = useInfinitePagination<Brand>({
  fetcher: async (params): Promise<PaginatedResponse<Brand>> => {
    if (viewMode.value !== 'grid' || !canView.value) {
      return { results: [], count: 0, next: null, previous: null };
    }
    const res = await brandService.getBrandsPaginatedList({
      page: params.page,
      page_size: 12,
      search: searchQuery.value,
      status: statusFilter.value,
      includeInactive: true,
      noProduct: noProductFilter.value,
      ordering: getBrandOrderingParam(sortOrder.value)
    });
    const results: Brand[] = res.results.map(b => ({
      ...b,
      is_active: b.is_active !== undefined ? b.is_active : true
    }));
    const pageNum = res.page ?? params.page;
    const totalPagesNum = res.pages ?? (Math.ceil(res.count / 12) || 1);
    return {
      results,
      count: res.count,
      next: pageNum < totalPagesNum ? `?page=${pageNum + 1}` : null,
      previous: pageNum > 1 ? `?page=${pageNum - 1}` : null
    };
  },
  search: searchQuery,
  extraParams: computed(() => ({ status: statusFilter.value, no_product: noProductFilter.value, ordering: sortOrder.value })),
  autoFetch: false
});

// Summary cards: real totals from the backend, not the rows currently loaded.
const brandSummary = ref<BrandSummary>({ total: 0, active: 0, inactive: 0 });
const fetchSummary = async () => {
  if (!canView.value) return;
  try {
    brandSummary.value = await brandService.getBrandSummary();
  } catch {
    // The cards keep their last values; the list reports its own errors.
  }
};

// Data integration lifecycles
const fetchRegistry = async () => {
  if (viewMode.value !== 'list') return;
  if (!canView.value) {
    brandsList.value = [];
    totalCount.value = 0;
    return;
  }
  isLoading.value = true;
  try {
    const res = await brandService.getBrandsPaginatedList({
      page: currentPage.value,
      page_size: itemsPerPage.value,
      search: debouncedSearchQuery.value,
      status: statusFilter.value,
      includeInactive: true,
      noProduct: noProductFilter.value,
      ordering: getBrandOrderingParam(sortOrder.value)
    });
    // Default the is_active if undefined
    brandsList.value = (res.results || []).map(b => ({
      ...b,
      is_active: b.is_active !== undefined ? b.is_active : true
    }));
    totalCount.value = res.count || 0;
  } catch (error: any) {
    triggerToast(error.message || 'System error on catalog polling.', 'error');
  } finally {
    isLoading.value = false;
  }
};

const refreshActiveView = async () => {
  void fetchSummary();
  if (viewMode.value === 'grid') {
    await refreshGridPagination();
  } else {
    await fetchRegistry();
  }
};

onMounted(async () => {
  void fetchSummary();
  if (viewMode.value === 'grid') {
    await fetchGridFirstPage();
  } else {
    await fetchRegistry();
  }
});

// Watch view mode changes to execute isolated pagination strategy switches
watch(viewMode, async (newMode) => {
  if (newMode === 'grid') {
    resetGridPagination();
    await fetchGridFirstPage();
  } else if (newMode === 'list') {
    currentPage.value = 1;
    await fetchRegistry();
  }
});

// Refetch when debounced search query or status filter changes in List View
watch([debouncedSearchQuery, statusFilter, noProductFilter, sortOrder], async () => {
  if (viewMode.value === 'list') {
    currentPage.value = 1;
    await fetchRegistry();
  }
});

// Refetch when currentPage or itemsPerPage changes in List View
watch([currentPage, itemsPerPage], async () => {
  if (viewMode.value === 'list') {
    await fetchRegistry();
  }
});

// Pagination computed bounds for List View
const totalPages = computed(() => {
  return Math.ceil(totalCount.value / itemsPerPage.value) || 1;
});

// Auto-reset page on itemsPerPage trigger
watch(itemsPerPage, () => {
  currentPage.value = 1;
});

// Update URL parameters when state changes
watch([searchQuery, statusFilter, noProductFilter, sortOrder, currentPage, itemsPerPage, viewMode], () => {
  const query: Record<string, any> = { ...route.query };

  if (searchQuery.value) query.search = searchQuery.value;
  else delete query.search;

  if (statusFilter.value !== 'all') query.status = statusFilter.value;
  else delete query.status;

  if (noProductFilter.value) query.no_product = 'true';
  else delete query.no_product;

  if (sortOrder.value !== DEFAULT_BRAND_SORT) query.ordering = sortOrder.value;
  else delete query.ordering;

  if (viewMode.value === 'list' && currentPage.value !== 1) query.page = String(currentPage.value);
  else delete query.page;

  if (viewMode.value === 'list' && itemsPerPage.value !== 10) query.pageSize = String(itemsPerPage.value);
  else delete query.pageSize;

  router.replace({ query });
});

// Sync state from URL changes (such as browser Back / Forward navigation)
watch(() => route.query, (newQuery) => {
  const newSearch = newQuery.search ? String(newQuery.search) : '';
  if (searchQuery.value !== newSearch) searchQuery.value = newSearch;

  const newStatus = (newQuery.status as any) || 'all';
  if (statusFilter.value !== newStatus) statusFilter.value = newStatus;

  const newNoProduct = newQuery.no_product === 'true';
  if (noProductFilter.value !== newNoProduct) noProductFilter.value = newNoProduct;

  const newSort = parseBrandSort(newQuery.ordering);
  if (sortOrder.value !== newSort) sortOrder.value = newSort;

  const newPage = newQuery.page ? parseInt(String(newQuery.page)) || 1 : 1;
  if (currentPage.value !== newPage) currentPage.value = newPage;

  const newPageSize = newQuery.pageSize ? parseInt(String(newQuery.pageSize)) || 10 : 10;
  if (itemsPerPage.value !== newPageSize) itemsPerPage.value = newPageSize;
});

// Save operations
const handleCreateBrand = async () => {
  if (!canCreate.value) return;
  formError.value = null;
  if (!formPayload.value.name.trim()) {
    formError.value = 'Brand Designation Name is required.';
    return;
  }
  if (!formPayload.value.slug.trim()) {
    formError.value = 'Technical identity Slug is required.';
    return;
  }

  const parsedOrder = Number(formPayload.value.display_order);
  if (isNaN(parsedOrder) || parsedOrder <= 0 || !Number.isInteger(parsedOrder)) {
    formError.value = 'Display Order must be a positive integer.';
    return;
  }

  isSubmitPending.value = true;
  try {
    await brandService.createBrand({
      name: formPayload.value.name,
      slug: formPayload.value.slug,
      description: formPayload.value.description,
      display_order: parsedOrder,
      logo: selectedLogoFile.value
    });
    
    removeSelectedLogo();
    modalState.closeModal();
    triggerToast(`Partner [${formPayload.value.name}] initialized successfully.`);
    await refreshActiveView();
  } catch (err: any) {
    const msg = extractErrorMessage(err, 'Operation failed on brand registration.');
    formError.value = msg;
    triggerToast(msg, 'error');
  } finally {
    isSubmitPending.value = false;
  }
};

const handleUpdateBrand = async () => {
  if (!canEdit.value) return;
  formError.value = null;
  if (!formPayload.value.name.trim()) {
    formError.value = 'Brand Name is required.';
    return;
  }
  if (!formPayload.value.slug.trim()) {
    formError.value = 'Brand Slug is required.';
    return;
  }

  const parsedOrder = Number(formPayload.value.display_order);
  if (isNaN(parsedOrder) || parsedOrder <= 0 || !Number.isInteger(parsedOrder)) {
    formError.value = 'Display Order must be a positive integer.';
    return;
  }

  isSubmitPending.value = true;
  try {
    await brandService.updateBrand(formPayload.value.id, {
      name: formPayload.value.name,
      slug: formPayload.value.slug,
      description: formPayload.value.description,
      display_order: parsedOrder,
      logo: selectedLogoFile.value === null && logoPreviewUrl.value === null ? null : selectedLogoFile.value
    });

    modalState.closeModal();
    removeSelectedLogo();
    triggerToast(`Brand [${formPayload.value.name}] updated successfully.`);
    await refreshActiveView();
  } catch (err: any) {
    const msg = extractErrorMessage(err, 'Operation failed on brand modification.');
    formError.value = msg;
    triggerToast(msg, 'error');
  } finally {
    isSubmitPending.value = false;
  }
};

const executeDeleteBrand = async () => {
  if (!canDelete.value) return;
  const brand = modalState.activeEntity.value;
  if (!brand) return;
  isSubmitPending.value = true;
  try {
    await brandService.deleteBrand(brand.id);
    triggerToast(`Brand [${brand.name}] has been successfully deleted.`, 'info');
    await refreshActiveView();
    if (currentPage.value > totalPages.value) {
      currentPage.value = Math.max(1, totalPages.value);
    }
    modalState.closeModal();
  } catch (err: any) {
    const msg = extractErrorMessage(err, 'Delete action failed.');
    triggerToast(msg, 'error');
  } finally {
    isSubmitPending.value = false;
  }
};

// --- DRAG-AND-DROP REORDERING LOGIC ---
const {
  draggedBrandId,
  dragOverBrandId,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDragEnd,
  onDrop,
  getTableRowClass,
  getTableRowAttrs
} = useBrandReorder({ brandService, viewMode, gridBrands, brandsList, isLoading, refreshActiveView, canEdit, canReorder });

// --- ACTIVATE / DEACTIVATE ---
const toggleBrandActive = async (brand: Brand) => {
  if (!canEdit.value) return;
  const activate = brand.is_active === false;
  try {
    await brandService.setBrandActive(brand.id, activate);
    triggerToast(`Brand [${brand.name}] ${activate ? 'activated' : 'deactivated'}.`, 'info');
    await refreshActiveView();
  } catch (err: any) {
    triggerToast(extractErrorMessage(err, `Failed to ${activate ? 'activate' : 'deactivate'} the brand.`), 'error');
  }
};

// --- REUSABLE TABLE CONFIGURATION ---
const tableColumns: UiTableColumn<Brand>[] = [
  { key: 'name', label: 'Brand', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'slug', label: 'Slug', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'is_active', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'display_order', label: 'Display Order', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'productCount', label: 'Products', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
];
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-xl font-display font-extrabold tracking-tight text-foreground">
          Brands
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton v-if="canView" :loading="isLoading || isGridLoading" @click="refreshActiveView" />
        <AdminHeaderButton v-if="canCreate" variant="primary" :icon="Plus" @click="modalState.openCreate()">Add Brand</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">

      <div
        v-if="!canView"
        class="bg-card border border-border rounded-xl p-8 sm:p-10 text-center max-w-xl mx-auto my-8"
      >
        <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-4">
          <ShieldAlert class="w-6 h-6" />
        </div>
        <h2 class="text-[20px] font-display font-bold text-foreground">Access Restricted</h2>
        <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
          You do not have permission to view brands.
        </p>
      </div>

      <template v-else>
      <!-- Active Analytics row -->
      <BrandStatCards :total="brandSummary.total" :active="brandSummary.active" :inactive="brandSummary.inactive" :with-products="brandSummary.with_products" :without-products="brandSummary.without_products" />

      <!-- Filters framework -->
      <BrandFilterBar
        v-model:search-query="searchQuery"
        v-model:view-mode="viewMode"
        v-model:status-filter="statusFilter"
        v-model:no-product-filter="noProductFilter"
        v-model:sort-order="sortOrder"
        v-model:items-per-page="itemsPerPage"
      />

    <!-- Loading, Empty, Error status layout handlers -->
    <div v-if="(viewMode === 'list' && isLoading) || (viewMode === 'grid' && isGridLoading && gridBrands.length === 0)" class="h-64 flex flex-col items-center justify-center gap-3 bg-card border border-border rounded-2xl">
      <span class="animate-spin border-4 border-primary/20 border-t-primary rounded-full w-10 h-10"></span>
      <p class="text-xs font-bold text-muted-foreground uppercase tracking-widest animate-pulse">Querying Database Registry...</p>
    </div>

    <div v-else-if="brandService.errorMsg.value || (viewMode === 'grid' && gridError && gridBrands.length === 0)" class="h-64 flex flex-col items-center justify-center gap-4 p-6 text-center bg-card border border-border rounded-2xl">
      <div class="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
        <AlertCircle class="w-6 h-6" />
      </div>
      <div>
        <p class="text-lg font-bold text-foreground">Network Integration Malfunction</p>
        <p class="text-xs text-muted-foreground max-w-md mx-auto mt-1">{{ brandService.errorMsg.value || gridError }}</p>
      </div>
      <button @click="refreshActiveView" class="bg-primary text-primary-foreground text-xs px-4 py-2 rounded-xl font-bold hover:opacity-90">
        Re-verify Connection
      </button>
    </div>

    <!-- Grid View Mode -->
    <div v-else-if="viewMode === 'grid'" class="space-y-8">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <BrandGridCard
          v-for="brand in gridBrands" 
          :key="brand.id"
          :brand="brand"
          :is-dragged="draggedBrandId === brand.id"
          :is-drag-over="dragOverBrandId === brand.id"
          :reorderable="canReorder"
          :can-edit="canEdit"
          :can-delete="canDelete"
          @dragstart="onDragStart($event, brand.id)"
          @dragover.prevent="onDragOver($event, brand.id)"
          @dragleave="onDragLeave($event, brand.id)"
          @drop="onDrop($event, brand.id)"
          @dragend="onDragEnd($event)"
          @toggle-active="toggleBrandActive(brand)"
          @view="modalState.openView"
          @edit="modalState.openEdit"
          @delete="modalState.openDelete"
        />

        <!-- Empty state in grid mode -->
        <div v-if="gridBrands.length === 0" class="col-span-1 md:col-span-2 lg:col-span-3 py-16 text-center bg-card border border-border rounded-2xl">
          <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground">
            <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
              <Search class="w-7 h-7 text-muted-foreground" />
            </div>
            <div>
              <p class="font-display font-medium text-lg text-foreground">No Brands Found</p>
              <p class="text-xs max-w-sm mx-auto mt-1">No brands matched the filter criteria.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Infinite Scroll Pagination Footer for Grid Mode -->
      <UiInfiniteScroll
        :has-more="gridHasMore"
        :is-loading="isGridFetchingNext"
        :error="gridError"
        @load-more="loadGridNextPage"
        @retry="loadGridNextPage"
      />
    </div>

    <!-- Paginated brand table (List View Mode) -->
    <UiTable
      v-else
      :columns="tableColumns"
      :data="brandsList"
      :loading="isLoading"
      key-field="id"
      :row-class="getTableRowClass"
      :row-attrs="getTableRowAttrs"
    >
      <!-- Brand Identity Column -->
      <template #cell-name="{ item: brand }">
        <BrandNameCell :brand="brand" />
      </template>

      <!-- Slug Column -->
      <template #cell-slug="{ item: brand }">
        <span class="font-mono text-xs text-slate-400 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800 uppercase tracking-wider font-semibold">
          {{ brand.slug }}
        </span>
      </template>

      <!-- Status Lights Column -->
      <template #cell-is_active="{ item: brand }">
        <BrandStatusCell :brand="brand" />
      </template>

      <!-- Display Order Column -->
      <template #cell-display_order="{ item: brand }">
        <span class="font-mono text-xs font-bold text-slate-600 dark:text-slate-400">
          #{{ brand.display_order || 'Unassigned' }}
        </span>
      </template>

      <!-- Products Column -->
      <template #cell-productCount="{ item: brand }">
        <div class="flex items-center gap-2">
          <Tag class="w-3.5 h-3.5 text-slate-300" />
          <span class="text-xs font-black text-slate-900 dark:text-slate-100">{{ getBrandProductCount(brand) }} {{ getBrandProductCount(brand) === 1 ? 'Item' : 'Items' }}</span>
        </div>
      </template>

      <!-- Action triggers Column -->
      <template #cell-actions="{ item: brand }">
        <BrandRowActions
          :can-edit="canEdit"
          :can-delete="canDelete"
          :is-active="brand.is_active !== false"
          :storefront-url="getStorefrontBrandUrl(brand)"
          @toggle-active="toggleBrandActive(brand)"
          @view="modalState.openView(brand.id)"
          @edit="modalState.openEdit(brand.id)"
          @delete="modalState.openDelete(brand.id)"
        />
      </template>

      <!-- Empty list layout -->
      <template #empty>
        <div class="flex flex-col items-center justify-center gap-4 text-slate-400 py-6">
          <div class="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
            <Search class="w-7 h-7 text-slate-300" />
          </div>
          <div>
            <p class="font-display font-medium text-lg text-slate-900 dark:text-slate-100">No Brands Found</p>
            <p class="text-xs max-w-sm mx-auto mt-1">No brands matched the filter criteria.</p>
          </div>
        </div>
      </template>

      <!-- Pagination Footer System -->
      <template #footer>
        <UiPagination
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-count="totalCount"
          :items-per-page="itemsPerPage"
          item-label="brands"
          prefix-label="Showing"
          variant="footer"
        />
      </template>
    </UiTable>
      </template>
    </div>

    <!-- MODAL 1: Create New Partner -->
    <BrandFormModal
      mode="create"
      :is-open="isCreateModalOpen"
      v-model:form="formPayload"
      v-model:is-logo-drag-active="isLogoDragActive"
      :form-error="formError"
      :is-submit-pending="isSubmitPending"
      :selected-logo-file="selectedLogoFile"
      :logo-preview-url="logoPreviewUrl"
      @close="modalState.closeModal()"
      @submit="handleCreateBrand"
      @logo-select="handleLogoFileSelect"
      @logo-drop="handleLogoDrop"
      @logo-remove="removeSelectedLogo"
    />

    <!-- MODAL 2: Edit Brand Details -->
    <BrandFormModal
      mode="edit"
      :is-open="isEditModalOpen"
      v-model:form="formPayload"
      v-model:is-logo-drag-active="isLogoDragActive"
      :form-error="formError"
      :is-submit-pending="isSubmitPending"
      :selected-logo-file="selectedLogoFile"
      :logo-preview-url="logoPreviewUrl"
      @close="modalState.closeModal()"
      @submit="handleUpdateBrand"
      @logo-select="handleLogoFileSelect"
      @logo-drop="handleLogoDrop"
      @logo-remove="removeSelectedLogo"
    />

    <!-- MODAL 3: Read-Only Audit Profile (Details View) -->
    <BrandViewModal
      :is-open="isViewModalOpen"
      :brand="selectedBrand"
      @close="modalState.closeModal()"
    />

    <!-- Delete Confirmation Modal -->
    <BrandDeleteModal
      :is-open="isDeleteModalOpen"
      :brand="modalState.activeEntity.value"
      :is-submit-pending="isSubmitPending"
      @close="modalState.closeModal()"
      @confirm="executeDeleteBrand"
    />
  </NuxtLayout>
</template>
