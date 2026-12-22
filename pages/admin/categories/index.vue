<!-- File: /pages/admin/categories/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { 
  Plus, 
  Search, 
  Filter, 
  Layers, 
  ChevronRight, 
  ChevronLeft, 
  AlertCircle, 
  Upload, 
  List,
  GripVertical,
  Sparkles
} from 'lucide-vue-next';
import CategoryDrillDown from '@/components/admin/CategoryDrillDown.vue';
import CategoryFormModal from '@/features/admin/categories/components/CategoryFormModal.vue';
import CategoryFeaturedIconModal from '@/features/admin/categories/components/CategoryFeaturedIconModal.vue';
import CategoryViewModal from '@/features/admin/categories/components/CategoryViewModal.vue';
import CategoryBulkImportModal from '@/features/admin/categories/components/CategoryBulkImportModal.vue';
import CategoryFilterBar from '@/features/admin/categories/components/CategoryFilterBar.vue';
import CategoryDeleteModal from '@/features/admin/categories/components/CategoryDeleteModal.vue';
import CategoryBulkDeleteModal from '@/features/admin/categories/components/CategoryBulkDeleteModal.vue';
import CategoryUnfeatureModal from '@/features/admin/categories/components/CategoryUnfeatureModal.vue';
import CategoryStatCards from '@/features/admin/categories/components/CategoryStatCards.vue';
import CategoryBulkActionBar from '@/features/admin/categories/components/CategoryBulkActionBar.vue';
import CategoryGridCard from '@/features/admin/categories/components/CategoryGridCard.vue';
import CategoryRowActions from '@/features/admin/categories/components/CategoryRowActions.vue';
import CategoryNameCell from '@/features/admin/categories/components/CategoryNameCell.vue';
import CategoryMenuStatusCell from '@/features/admin/categories/components/CategoryMenuStatusCell.vue';
import { useCategorySelection } from '@/features/admin/categories/composables/useCategorySelection';
import { useCategoryReorder } from '@/features/admin/categories/composables/useCategoryReorder';
import { useCategoryService } from '@/composables/useCategoryService';
import { useProductService } from '@/composables/useProductService';
import { useCategoryPermissions } from '@/composables/useCategoryPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import UiRichTextEditor from '@/components/ui/UiRichTextEditor.vue';
import { decodeHtmlEntities } from '@/utils';
import { refDebounced } from '@vueuse/core';
import type { Category, CategorySummaryResponse, CategoryFilters } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import { toastSuccess, toastError, toastInfo, handleApiError, extractErrorMessage } from '@/composables/useToast';
import { describeBulkDeleteBlock, summarizeBulkDelete, blockersFromPreview, extractDeleteBlockReasons, type BulkDeleteResult } from '@/utils/categoryBulkDelete';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({
  layout: false
});

const tableColumns: UiTableColumn<Category>[] = [
  { key: 'reorder', label: '', width: '36px', headerClass: 'w-9 px-2 py-3 text-center', cellClass: 'w-9 px-2 py-2.5 text-center' },
  { key: 'select', label: '', width: '48px', headerClass: 'w-12 px-4 py-3 text-center', cellClass: 'w-12 px-4 py-2.5 text-center' },
  { key: 'name', label: 'Category', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'show_in_menu', label: 'Menu', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
];

const categoryService = useCategoryService();
const productService = useProductService();
const {
  canViewCategory,
  canCreateCategory,
  canEditCategory,
  canDeleteCategory,
  canMarkCategoryAsMenu,
  canToggleCategoryMenu,
  canToggleCategoryFeatured,
} = useCategoryPermissions();

const route = useRoute();
const router = useRouter();

// State managers initialized from URL query parameters
const searchQuery = ref(route.query.search ? String(route.query.search) : '');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const onlyParentsFilter = ref(route.query.is_parent === 'true');
const onlyMenusFilter = ref(route.query.is_menu === 'true');
const parentFilter = ref(route.query.parent ? String(route.query.parent) : 'all'); // 'all', 'none' (main level only), or specific category ID
const menuFilter = ref(route.query.menu ? String(route.query.menu) : (route.query.is_menu === 'true' ? 'menu_only' : 'all')); // 'all', 'menu_only', or specific menu category ID
const noSubcategoryFilter = ref(route.query.no_subcategory === 'true');
const noProductFilter = ref(route.query.no_product === 'true');
const noBlogPostFilter = ref(route.query.no_blog_post === 'true');
const noSupplierFilter = ref(route.query.no_supplier === 'true');
const ordering = ref(route.query.ordering ? String(route.query.ordering) : 'order'); // 'order', '-order', 'name', '-name', 'slug', '-slug'
const currentPage = ref(route.query.page ? parseInt(String(route.query.page)) || 1 : 1);
const itemsPerPage = ref(route.query.pageSize ? parseInt(String(route.query.pageSize)) || 10 : 10);
const viewMode = ref<'grid' | 'list' | 'tree'>('list');

const hasActiveFilters = computed(() => {
  return Boolean(
    searchQuery.value ||
    onlyParentsFilter.value ||
    onlyMenusFilter.value ||
    parentFilter.value !== 'all' ||
    menuFilter.value !== 'all' ||
    noSubcategoryFilter.value ||
    noProductFilter.value ||
    noBlogPostFilter.value ||
    noSupplierFilter.value
  );
});

const clearAllFilters = () => {
  searchQuery.value = '';
  onlyParentsFilter.value = false;
  onlyMenusFilter.value = false;
  parentFilter.value = 'all';
  menuFilter.value = 'all';
  noSubcategoryFilter.value = false;
  noProductFilter.value = false;
  noBlogPostFilter.value = false;
  noSupplierFilter.value = false;
};

const filterBarRef = ref<InstanceType<typeof CategoryFilterBar> | null>(null);
const parentOptions = computed<Category[]>(() => filterBarRef.value?.parentItems ?? []);

// Multi-select or dropdown values for raw root categories
const allCategoriesList = ref<Category[]>([]); // Broad list copy for parent lookup / select dropdowns

// Server-side paginated states
const categoriesList = ref<Category[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

// Category summary statistics
const categorySummary = ref<CategorySummaryResponse>({
  total_categories: 0,
  root_categories: 0,
  sub_categories: 0,
  menu_categories: 0,
  sub_menu_categories: 0
});

// Overlay control triggers
const isEditModalOpen = ref(false);
const isViewModalOpen = ref(false);
const isImportModalOpen = ref(false);
const isSubmitPending = ref(false);
const isDetailsLoading = ref(false);
const selectedCategory = ref<Category | null>(null);

// Featured Icon Modal state & triggers
const isFeaturedIconModalOpen = ref(false);
const featuredIconCategory = ref<Category | null>(null);

const openFeaturedIconModal = (cat: Category) => {
  featuredIconCategory.value = cat;
  isFeaturedIconModalOpen.value = true;
};

const closeFeaturedIconModal = () => {
  isFeaturedIconModalOpen.value = false;
  featuredIconCategory.value = null;
};

const handleFeaturedIconUpdated = async (updatedCat?: Category) => {
  if (updatedCat) {
    const inList = categoriesList.value.find(c => String(c.id) === String(updatedCat.id));
    if (inList) {
      inList.featured_icon = updatedCat.featured_icon;
    }
  }
  await fetchCategoriesPage();
  if (viewMode.value === 'tree' && treeRef.value) {
    await treeRef.value.fetchRoots();
  }
};

// Feature & Unfeature Category state & handlers
const processingFeaturedCategoryId = ref<string | number | null>(null);
const isUnfeatureConfirmOpen = ref(false);
const categoryToUnfeature = ref<Category | null>(null);

const handleToggleFeatured = async (cat: Category) => {
  if (processingFeaturedCategoryId.value) return;

  if (cat.is_featured === true) {
    categoryToUnfeature.value = cat;
    isUnfeatureConfirmOpen.value = true;
  } else {
    if (!cat.featured_icon) {
      toastError('A custom featured icon is required before a category can be featured.');
      return;
    }
    await executeFeatureCategory(cat);
  }
};

const executeFeatureCategory = async (cat: Category) => {
  try {
    processingFeaturedCategoryId.value = cat.id;
    const updatedCategory = await categoryService.featureCategory(cat.id);

    toastSuccess(`Category "${decodeHtmlEntities(cat.name)}" marked as featured.`);

    // Update local state references
    cat.is_featured = updatedCategory.is_featured ?? true;
    cat.featured_display_order = updatedCategory.featured_display_order;

    const inList = categoriesList.value.find(c => String(c.id) === String(cat.id));
    if (inList) {
      inList.is_featured = updatedCategory.is_featured ?? true;
      inList.featured_display_order = updatedCategory.featured_display_order;
    }

    await fetchCategoriesPage();
    if (viewMode.value === 'tree' && treeRef.value) {
      await treeRef.value.fetchRoots();
    }
  } catch (err: any) {
    handleApiError(err, 'Failed to feature category.');
  } finally {
    processingFeaturedCategoryId.value = null;
  }
};

const executeUnfeatureCategory = async () => {
  if (!categoryToUnfeature.value) return;

  const cat = categoryToUnfeature.value;
  try {
    processingFeaturedCategoryId.value = cat.id;
    const updatedCategory = await categoryService.unfeatureCategory(cat.id);

    toastSuccess(`Category "${decodeHtmlEntities(cat.name)}" removed from featured.`);

    // Update local state references
    cat.is_featured = updatedCategory.is_featured ?? false;
    cat.featured_display_order = updatedCategory.featured_display_order;

    const inList = categoriesList.value.find(c => String(c.id) === String(cat.id));
    if (inList) {
      inList.is_featured = updatedCategory.is_featured ?? false;
      inList.featured_display_order = updatedCategory.featured_display_order;
    }

    await fetchCategoriesPage();
    if (viewMode.value === 'tree' && treeRef.value) {
      await treeRef.value.fetchRoots();
    }

    isUnfeatureConfirmOpen.value = false;
    categoryToUnfeature.value = null;
  } catch (err: any) {
    handleApiError(err, 'Failed to unfeature category.');
  } finally {
    processingFeaturedCategoryId.value = null;
  }
};

// URL-driven modal state infrastructure for Category View and Edit
const categoryModalState = useAdminModalState<Category>({
  getItems: async (id) => {
    isDetailsLoading.value = true;
    try {
      const details = await categoryService.getCategoryDetails(String(id));
      if (categoryService.errorMsg.value) {
        toastError(categoryService.errorMsg.value);
        return null;
      }
      return details;
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Failed to retrieve category details.');
      toastError(msg);
      return null;
    } finally {
      isDetailsLoading.value = false;
    }
  },
  onResolveError: (id) => {
    toastError(`Category #${id} could not be resolved.`);
    categoryModalState.closeModal({ replace: true });
  }
});

// Synchronize our existing state flags with categoryModalState
watch(() => categoryModalState.isView.value, (isOpen) => {
  isViewModalOpen.value = isOpen;
  if (!isOpen) {
    selectedCategory.value = null;
  }
}, { immediate: true });

watch(() => categoryModalState.isEdit.value, (isOpen) => {
  isEditModalOpen.value = isOpen;
}, { immediate: true });

// A shared or reloaded ?modal=create link still needs the create permission.
watch(() => categoryModalState.isCreate.value, (isOpen) => {
  if (isOpen && !canCreateCategory.value) {
    toastError('You do not have permission to create categories.');
    categoryModalState.closeModal({ replace: true });
  }
}, { immediate: true });

const isDeleting = ref(false);

const categoryToDelete = computed<Category | null>(() => {
  return categoryModalState.activeEntity.value || selectedCategory.value || null;
});

// Why the open category cannot be deleted, so every reason is shown at once.
// The backend owns the rule: a dry run on open, and the refusal itself as a
// fallback. If the dry run cannot be loaded the modal behaves as before.
const deleteBlockers = ref<string[]>([]);
const isCheckingDelete = ref(false);
let deleteCheckToken = 0;

watch(
  () => [categoryModalState.isDelete.value, categoryToDelete.value?.id] as const,
  async ([isOpen, id]) => {
    const token = ++deleteCheckToken;
    deleteBlockers.value = [];
    isCheckingDelete.value = false;
    if (!isOpen || !id || !canDeleteCategory.value) return;

    isCheckingDelete.value = true;
    try {
      const preview = await categoryService.bulkDeleteCategories([id], true);
      if (token === deleteCheckToken) deleteBlockers.value = blockersFromPreview(preview);
    } catch {
      // Preview unavailable: leave the delete enabled, the backend still enforces the rule.
    } finally {
      if (token === deleteCheckToken) isCheckingDelete.value = false;
    }
  },
  { immediate: true }
);

watch(() => categoryModalState.isDelete.value, (isOpen) => {
  if (isOpen && !canDeleteCategory.value) {
    toastError('You do not have permission to delete categories.');
    categoryModalState.closeModal({ replace: true });
  }
  if (!isOpen) {
    if (!categoryModalState.isView.value && !categoryModalState.isEdit.value) {
      selectedCategory.value = null;
    }
  }
}, { immediate: true });

watch(() => categoryModalState.activeEntity.value, (newEntity) => {
  if (newEntity) {
    selectedCategory.value = newEntity;

    if (categoryModalState.isEdit.value && !canEditCategory.value) {
      toastError('You do not have permission to edit categories.');
      categoryModalState.closeModal({ replace: true });
    }
  }
}, { immediate: true });

const closeViewModal = async () => {
  await categoryModalState.closeModal();
};

const closeEditModal = async () => {
  await categoryModalState.closeModal();
};

const handleCloseFormModal = async () => {
  if (categoryModalState.isCreate.value || categoryModalState.isEdit.value) {
    await categoryModalState.closeModal();
  }
};

// "Show in list" after adding: close the form and filter the list down to
// the new category so it is easy to find on any page or tree level.
const handleShowCreatedInList = async (name: string) => {
  await handleCloseFormModal();
  clearAllFilters();
  viewMode.value = 'list';
  currentPage.value = 1;
  searchQuery.value = name;
};

const handleCategorySaved = async () => {
  await fetchAllCategoriesRawList();
  if (treeRef.value?.refreshRoots) {
    await treeRef.value.refreshRoots();
  }
};

const triggerImportModal = () => {
  isImportModalOpen.value = true;
};

// Uploads a category file for the bulk import modal. Goes through this page's
// category service so its loading/error state behaves as it always did.
const importCategoryFile = (format: 'csv' | 'json' | 'xlsx', file: File) => {
  if (format === 'csv') return categoryService.importCategoriesFromCSV(file);
  if (format === 'json') return categoryService.importCategoriesFromJSON(file);
  return categoryService.importCategoriesFromXLSX(file);
};

// Category Drag and Drop Reordering handlers
const {
  draggedCatId,
  dragOverCatId,
  onCatDragStart,
  onCatDragOver,
  onCatDragLeave,
  onCatDragEnd,
  onCatDrop,
  getTableRowAttrs
} = useCategoryReorder(
  categoriesList,
  (slug, newDisplayOrder) => categoryService.reorderCategory(slug, newDisplayOrder),
  () => fetchCategoriesPage()
);

// Retrieve parent category name by ID (Local state resolution)
const getParentName = (parentId?: string): string => {
  if (!parentId) return 'None (Primary Group)';
  const matched = parentOptions.value.find(c => String(c.id) === parentId)
    || allCategoriesList.value.find(c => String(c.id) === parentId);
  return matched ? matched.name : parentId;
};

// Construct canonical Storefront category URL using full path/hierarchy
const getCategoryStorefrontUrl = (cat: Category): string => {
  const list = allCategoriesList.value.length ? allCategoriesList.value : categoriesList.value;
  return categoryService.getCategoryUrl(cat, list);
};

// Fetch categories with server-side pagination, filters and queries
const fetchCategoriesPage = async () => {
  isLoading.value = true;
  try {
    const filters: CategoryFilters = {
      page: currentPage.value,
      page_size: itemsPerPage.value
    };
    if (searchQuery.value) {
      filters.search = searchQuery.value;
    }
    if (onlyParentsFilter.value) {
      filters.is_parent = true;
    }
    if (onlyMenusFilter.value) {
      filters.is_menu = true;
    }
    if (parentFilter.value === 'none') {
      // "Main Categories Only": the API's `parent` filter takes ids or slugs, not "none".
      filters.is_parent = true;
    } else if (parentFilter.value !== 'all') {
      filters.parent = parentFilter.value;
    }
    if (menuFilter.value !== 'all') {
      if (menuFilter.value === 'menu_only') {
        filters.is_menu = true;
      } else {
        filters.menu = menuFilter.value;
        filters.is_menu = true;
      }
    }
    if (ordering.value && ordering.value !== 'order') {
      filters.ordering = ordering.value;
    }
    if (noSubcategoryFilter.value) {
      filters.no_subcategory = true;
    }
    if (noProductFilter.value) {
      filters.no_product = true;
    }
    if (noBlogPostFilter.value) {
      filters.no_blog_post = true;
    }
    if (noSupplierFilter.value) {
      filters.no_supplier = true;
    }

    const response = await categoryService.getCategoriesList(filters);
    categoriesList.value = response.results;
    totalCount.value = response.count;
  } catch (error: any) {
    console.warn('Categories retrieval pagination error:', error.message);
  } finally {
    isLoading.value = false;
  }
};

// Fetch global category summary statistics
const fetchCategorySummary = async () => {
  try {
    const summary = await categoryService.getCategorySummary();
    if (summary) {
      categorySummary.value = summary;
    }
  } catch (error: any) {
    console.warn('Category summary indexing latency:', error.message);
  }
};

// Fetch broader category hierarchy list for dropdowns and initialize page data
const fetchAllCategoriesRawList = async () => {
  isLoading.value = true;
  try {
    await Promise.all([
      fetchCategorySummary(),
      (async () => {
        const rootRes = await categoryService.getCategoriesList({ is_parent: true, page_size: 10 });
        allCategoriesList.value = rootRes.results;
      })(),
      fetchCategoriesPage()
    ]);
  } catch (error: any) {
    console.warn('Parent categories indexing latency:', error.message);
  } finally {
    isLoading.value = false;
  }
};

// Trigger synchronous reload of page database parameters
const loadCategoriesGrid = async () => {
  await fetchAllCategoriesRawList();
};

// Lifecycles
onMounted(async () => {
  await fetchAllCategoriesRawList();
});

// If searching or filtering, reset page index to 1
watch([
  debouncedSearchQuery,
  onlyParentsFilter,
  onlyMenusFilter,
  parentFilter,
  menuFilter,
  noSubcategoryFilter,
  noProductFilter,
  noBlogPostFilter,
  noSupplierFilter,
  ordering,
  itemsPerPage
], () => {
  currentPage.value = 1;
});

// Update URL parameters and fetch active page when parameters change
watch([
  debouncedSearchQuery,
  onlyParentsFilter,
  onlyMenusFilter,
  parentFilter,
  menuFilter,
  noSubcategoryFilter,
  noProductFilter,
  noBlogPostFilter,
  noSupplierFilter,
  ordering,
  currentPage,
  itemsPerPage
], async () => {
  const query: Record<string, any> = { ...route.query };

  if (searchQuery.value) query.search = searchQuery.value;
  else delete query.search;

  if (onlyParentsFilter.value) {
    query.is_parent = 'true';
  } else {
    delete query.is_parent;
  }

  if (onlyMenusFilter.value) {
    query.is_menu = 'true';
  } else if (menuFilter.value === 'menu_only') {
    query.is_menu = 'true';
  } else {
    delete query.is_menu;
  }

  if (parentFilter.value !== 'all') query.parent = parentFilter.value;
  else delete query.parent;

  if (menuFilter.value !== 'all') {
    if (menuFilter.value === 'menu_only') {
      delete query.menu;
    } else {
      query.menu = menuFilter.value;
    }
  } else {
    delete query.menu;
  }

  if (noSubcategoryFilter.value) query.no_subcategory = 'true';
  else delete query.no_subcategory;

  if (noProductFilter.value) query.no_product = 'true';
  else delete query.no_product;

  if (noBlogPostFilter.value) query.no_blog_post = 'true';
  else delete query.no_blog_post;

  if (noSupplierFilter.value) query.no_supplier = 'true';
  else delete query.no_supplier;

  if (ordering.value !== 'order') query.ordering = ordering.value;
  else delete query.ordering;

  if (currentPage.value !== 1) query.page = String(currentPage.value);
  else delete query.page;

  if (itemsPerPage.value !== 10) query.pageSize = String(itemsPerPage.value);
  else delete query.pageSize;

  router.replace({ query });

  await fetchCategoriesPage();
});

// Sync state from URL changes (such as browser Back / Forward navigation)
watch(() => route.query, async (newQuery) => {
  let needsFetch = false;

  const newSearch = newQuery.search ? String(newQuery.search) : '';
  if (searchQuery.value !== newSearch) {
    searchQuery.value = newSearch;
    needsFetch = true;
  }

  const newOnlyParents = newQuery.is_parent === 'true';
  if (onlyParentsFilter.value !== newOnlyParents) {
    onlyParentsFilter.value = newOnlyParents;
    needsFetch = true;
  }

  const newOnlyMenus = newQuery.is_menu === 'true';
  if (onlyMenusFilter.value !== newOnlyMenus) {
    onlyMenusFilter.value = newOnlyMenus;
    needsFetch = true;
  }

  const newParent = newQuery.parent ? String(newQuery.parent) : 'all';
  if (parentFilter.value !== newParent) {
    parentFilter.value = newParent;
    needsFetch = true;
  }

  const newMenu = newQuery.menu 
    ? String(newQuery.menu) 
    : (newQuery.is_menu === 'true' && !newOnlyMenus ? 'menu_only' : 'all');
  if (menuFilter.value !== newMenu) {
    menuFilter.value = newMenu;
    needsFetch = true;
  }

  const newNoSubcategory = newQuery.no_subcategory === 'true';
  if (noSubcategoryFilter.value !== newNoSubcategory) {
    noSubcategoryFilter.value = newNoSubcategory;
    needsFetch = true;
  }

  const newNoProduct = newQuery.no_product === 'true';
  if (noProductFilter.value !== newNoProduct) {
    noProductFilter.value = newNoProduct;
    needsFetch = true;
  }

  const newNoBlogPost = newQuery.no_blog_post === 'true';
  if (noBlogPostFilter.value !== newNoBlogPost) {
    noBlogPostFilter.value = newNoBlogPost;
    needsFetch = true;
  }

  const newNoSupplier = newQuery.no_supplier === 'true';
  if (noSupplierFilter.value !== newNoSupplier) {
    noSupplierFilter.value = newNoSupplier;
    needsFetch = true;
  }

  const newOrdering = newQuery.ordering ? String(newQuery.ordering) : 'order';
  if (ordering.value !== newOrdering) {
    ordering.value = newOrdering;
    needsFetch = true;
  }

  const newPage = newQuery.page ? parseInt(String(newQuery.page)) || 1 : 1;
  if (currentPage.value !== newPage) {
    currentPage.value = newPage;
    needsFetch = true;
  }

  const newPageSize = newQuery.pageSize ? parseInt(String(newQuery.pageSize)) || 10 : 10;
  if (itemsPerPage.value !== newPageSize) {
    itemsPerPage.value = newPageSize;
    needsFetch = true;
  }

  if (needsFetch) {
    await fetchCategoriesPage();
  }
});

// Modal toggles
// Parent to pre-fill in the add form ('' = none). Set by "Add subcategory".
const createParentId = ref('');

const triggerCreateModal = async () => {
  if (!canCreateCategory.value) {
    toastError('You do not have permission to create categories.');
    return;
  }
  createParentId.value = '';
  await categoryModalState.openCreate();
};

const triggerAddSubcategory = async (parent: Category) => {
  if (!canCreateCategory.value) {
    toastError('You do not have permission to create categories.');
    return;
  }
  createParentId.value = String(parent.id);
  await categoryModalState.openCreate();
};

const triggerEditModal = async (cat: Category) => {
  if (!canEditCategory.value) {
    toastError('You do not have permission to edit categories.');
    return;
  }
  selectedCategory.value = cat;
  await categoryModalState.openEdit(cat.id);
};

const triggerViewModal = async (cat: Category) => {
  if (!canViewCategory.value) {
    toastError('You do not have permission to view categories.');
    return;
  }
  selectedCategory.value = cat; // Populate fallback
  await categoryModalState.openView(cat.id);
};

// DELETE CATEGORY
const deleteCategoryNode = async (cat: Category) => {
  if (!canDeleteCategory.value) {
    toastError('You do not have permission to delete categories.');
    return;
  }
  selectedCategory.value = cat;
  await categoryModalState.openDelete(cat.id);
};

const executeDeleteCategory = async () => {
  const target = categoryToDelete.value;
  if (!target || !target.id) return;

  if (!canDeleteCategory.value) {
    toastError('You do not have permission to delete categories.');
    return;
  }

  if (isDeleting.value) return;
  isDeleting.value = true;

  try {
    await categoryService.deleteCategory(target.id);
    toastInfo(`Category [${target.name}] deleted successfully.`);
    await categoryModalState.closeModal();
    selectedCategory.value = null;
    await fetchAllCategoriesRawList();
    if (treeRef.value?.refreshRoots) {
      await treeRef.value.refreshRoots();
    }
    if (currentPage.value > totalPages.value) {
      currentPage.value = Math.max(1, totalPages.value);
    }
  } catch (err: any) {
    const reasons = extractDeleteBlockReasons(err);
    if (reasons.length) {
      // Refused after the preview (something changed): show every reason in the modal.
      deleteBlockers.value = reasons;
    } else {
      handleApiError(err, 'Could not delete the category. Please try again.');
    }
  } finally {
    isDeleting.value = false;
  }
};

// TOGGLE CATEGORY MENU (Mark as Menu / Remove from Menu)
const togglingMenuSlug = ref<string | null>(null);
const treeRef = ref<any>(null);

const toggleCategoryMenu = async (cat: Category) => {
  if (!cat.slug || togglingMenuSlug.value === cat.slug) return;

  const isCurrentlyMenu = cat.show_in_menu === true || cat.is_menu === true;
  if (!canToggleCategoryMenu(cat)) return;

  togglingMenuSlug.value = cat.slug;
  const parentId = cat.parentCategoryId ? String(cat.parentCategoryId) : undefined;
  const isRoot = !parentId;

  try {
    let updatedCategory: Category;
    if (isCurrentlyMenu) {
      updatedCategory = await categoryService.removeFromMenu(cat.slug);
      toastSuccess(`Category [${cat.name}] removed from menu.`);
    } else {
      updatedCategory = await categoryService.markAsMenu(cat.slug);
      toastSuccess(`Category [${cat.name}] marked as menu.`);
    }

    // Update affected row in the current list (for Grid & List views)
    const index = categoriesList.value.findIndex(c => c.id === cat.id || c.slug === cat.slug);
    if (index !== -1 && updatedCategory) {
      categoriesList.value[index] = {
        ...categoriesList.value[index],
        ...updatedCategory,
        show_in_menu: updatedCategory.show_in_menu,
        is_menu: updatedCategory.is_menu
      };
    }

    // Targeted Tree refresh:
    if (isRoot) {
      // Root category mutation: Refresh roots data using existing root-category API
      if (treeRef.value?.refreshRoots) {
        await treeRef.value.refreshRoots();
      }
    } else if (parentId) {
      // Sub-category mutation: Re-fetch ONLY that parent's children using the existing children API
      await categoryService.refreshChildrenForParent(parentId);
    }

    // Refresh category statistics in background
    await fetchCategorySummary();
  } catch (err: any) {
    handleApiError(err, `Failed to ${isCurrentlyMenu ? 'remove category from' : 'mark category as'} menu.`);
  } finally {
    togglingMenuSlug.value = null;
  }
};

// BULK SELECTION & MENU MANAGEMENT
const {
  selectedCategoryIds,
  isAllSelected,
  isSomeSelected,
  toggleSelectAll,
  toggleSelectCategory,
  clearSelection
} = useCategorySelection(categoriesList);
const isBulkUpdatingMenu = ref(false);

const handleBulkMenuUpdate = async (showInMenu: boolean) => {
  if (!selectedCategoryIds.value.length || isBulkUpdatingMenu.value) return;

  const targetIds = [...selectedCategoryIds.value];
  isBulkUpdatingMenu.value = true;

  try {
    const res = await categoryService.bulkUpdateMenu(targetIds, showInMenu);
    
    const count = res?.updated_count ?? targetIds.length;
    toastSuccess(
      showInMenu
        ? `Successfully marked ${count} ${count === 1 ? 'category' : 'categories'} as menu.`
        : `Successfully removed ${count} ${count === 1 ? 'category' : 'categories'} from menu.`
    );

    // Update affected categories in current list state
    const targetSet = new Set(targetIds.map(String));
    categoriesList.value = categoriesList.value.map(cat => {
      if (targetSet.has(String(cat.id)) || (cat.slug && targetSet.has(cat.slug))) {
        return {
          ...cat,
          show_in_menu: showInMenu,
          is_menu: showInMenu
        };
      }
      return cat;
    });

    // Update affected categories in tree child cache
    for (const parentId in categoryService.categoryChildrenCache.value) {
      const cachedList = categoryService.categoryChildrenCache.value[parentId];
      if (Array.isArray(cachedList)) {
        categoryService.categoryChildrenCache.value[parentId] = cachedList.map(child => {
          if (targetSet.has(String(child.id)) || (child.slug && targetSet.has(child.slug))) {
            return {
              ...child,
              show_in_menu: showInMenu,
              is_menu: showInMenu
            };
          }
          return child;
        });
      }
    }

    // Update root categories in Tree view if mounted
    if (treeRef.value?.rootCategories) {
      treeRef.value.rootCategories = treeRef.value.rootCategories.map((cat: Category) => {
        if (targetSet.has(String(cat.id)) || (cat.slug && targetSet.has(cat.slug))) {
          return {
            ...cat,
            show_in_menu: showInMenu,
            is_menu: showInMenu
          };
        }
        return cat;
      });
    }

    // Clear selection
    clearSelection();

    // Refresh category statistics in background
    await fetchCategorySummary();
  } catch (err: any) {
    handleApiError(
      err,
      showInMenu
        ? 'Failed to mark selected categories as menu.'
        : 'Failed to remove selected categories from menu.'
    );
  } finally {
    isBulkUpdatingMenu.value = false;
  }
};

// BULK DELETE (preview first, then delete what the backend allows)
const isBulkDeleteOpen = ref(false);
const isBulkDeletePreviewing = ref(false);
const isBulkDeleting = ref(false);
const bulkDeletePreview = ref<BulkDeleteResult | null>(null);
const bulkDeleteError = ref('');
const bulkDeleteCount = ref(0);

const openBulkDelete = async () => {
  if (!canDeleteCategory.value) {
    toastError('You do not have permission to delete categories.');
    return;
  }
  const targetIds = [...selectedCategoryIds.value];
  if (!targetIds.length) return;

  const blocked = describeBulkDeleteBlock(targetIds.length);
  if (blocked) {
    toastError(blocked);
    return;
  }

  bulkDeleteCount.value = targetIds.length;
  bulkDeletePreview.value = null;
  bulkDeleteError.value = '';
  isBulkDeleteOpen.value = true;
  isBulkDeletePreviewing.value = true;

  try {
    bulkDeletePreview.value = await categoryService.bulkDeleteCategories(targetIds, true);
  } catch (err: any) {
    bulkDeleteError.value = extractErrorMessage(err, 'Could not check the selected categories. Please try again.');
  } finally {
    isBulkDeletePreviewing.value = false;
  }
};

const closeBulkDelete = () => {
  if (isBulkDeleting.value) return;
  isBulkDeleteOpen.value = false;
};

const executeBulkDelete = async () => {
  if (isBulkDeleting.value || !canDeleteCategory.value) return;
  const targetIds = [...selectedCategoryIds.value];
  if (!targetIds.length) return;

  isBulkDeleting.value = true;
  try {
    const result = await categoryService.bulkDeleteCategories(targetIds, false);
    const message = summarizeBulkDelete(result);
    if (result.skipped_count || result.not_found.length) {
      toastInfo(message);
    } else {
      toastSuccess(message);
    }

    isBulkDeleteOpen.value = false;
    clearSelection();
    await fetchAllCategoriesRawList();
    if (treeRef.value?.refreshRoots) {
      await treeRef.value.refreshRoots();
    }
    if (currentPage.value > totalPages.value) {
      currentPage.value = Math.max(1, totalPages.value);
    }
    await fetchCategorySummary();
  } catch (err: any) {
    handleApiError(err, 'Could not delete the selected categories. Please try again.');
  } finally {
    isBulkDeleting.value = false;
  }
};

watch(viewMode, () => {
  clearSelection();
});

</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-xl font-display font-extrabold tracking-tight text-foreground">
          Categories
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminHeaderButton variant="warning-outline" :icon="Sparkles" to="/admin/categories/featured/">Featured Categories</AdminHeaderButton>
        <AdminHeaderButton :icon="Upload" @click="triggerImportModal">Import categories</AdminHeaderButton>
        <AdminRefreshButton :loading="isLoading" @click="loadCategoriesGrid" />
        <AdminHeaderButton v-if="canCreateCategory" variant="primary" :icon="Plus" @click="triggerCreateModal">Add Category</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">
      
    <CategoryStatCards :summary="categorySummary" />

    <!-- Filter row -->
    <CategoryFilterBar
      ref="filterBarRef"
      v-model:search="searchQuery"
      v-model:view-mode="viewMode"
      v-model:only-parents="onlyParentsFilter"
      v-model:only-menus="onlyMenusFilter"
      v-model:parent="parentFilter"
      v-model:menu="menuFilter"
      v-model:ordering="ordering"
      v-model:items-per-page="itemsPerPage"
      v-model:no-subcategory="noSubcategoryFilter"
      v-model:no-product="noProductFilter"
      v-model:no-blog-post="noBlogPostFilter"
      v-model:no-supplier="noSupplierFilter"
      :categories="allCategoriesList"
      :has-active-filters="hasActiveFilters"
      @refresh="loadCategoriesGrid"
      @clear="clearAllFilters"
    />

    <!-- Core Page States (Loading, Empty, Content) -->
    <div v-if="categoryService.isLoading.value" class="h-64 flex flex-col items-center justify-center gap-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[2.5rem]">
      <span class="animate-spin border-4 border-primary/20 border-t-primary rounded-full w-10 h-10"></span>
      <p class="text-xs font-bold text-slate-400 uppercase tracking-widest animate-pulse">Loading categories...</p>
    </div>

    <div v-else-if="categoryService.errorMsg.value" class="h-64 flex flex-col items-center justify-center gap-4 p-6 text-center bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-[2.5rem]">
      <div class="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/30 text-rose-600 flex items-center justify-center">
        <AlertCircle class="w-6 h-6" />
      </div>
      <div>
        <p class="text-lg font-bold">Categories could not be loaded</p>
        <p class="text-xs text-slate-400 max-w-md mx-auto mt-1">{{ categoryService.errorMsg.value }}</p>
      </div>
      <button @click="loadCategoriesGrid" class="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs px-4 py-2 rounded-xl font-bold hover:opacity-90">
        Try again
      </button>
    </div>

    <!-- Grid View Mode -->
    <div v-else-if="viewMode === 'grid'" class="space-y-6">
      <!-- Bulk Action Bar when items are selected in Grid View -->
      <CategoryBulkActionBar
        v-if="selectedCategoryIds.length > 0"
        :selected-count="selectedCategoryIds.length"
        :is-updating="isBulkUpdatingMenu"
        :can-delete="canDeleteCategory"
        @bulk-menu-update="handleBulkMenuUpdate"
        @bulk-delete="openBulkDelete"
        @clear="clearSelection"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <CategoryGridCard
          v-for="cat in categoriesList"
          :key="cat.id"
          :category="cat"
          :selected="selectedCategoryIds.includes(String(cat.id))"
          :is-dragged="draggedCatId === String(cat.id)"
          :is-drag-over="dragOverCatId === String(cat.id)"
          :parent-name="getParentName(cat.parentCategoryId)"
          @dragstart="onCatDragStart($event, cat)"
          @dragover.prevent="onCatDragOver($event, cat)"
          @dragleave="onCatDragLeave($event, cat)"
          @drop="onCatDrop($event, cat)"
          @dragend="onCatDragEnd($event)"
          @toggle-select="toggleSelectCategory"
        >
          <template #actions>
            <CategoryRowActions
              variant="card"
              :category="cat"
              :storefront-url="getCategoryStorefrontUrl(cat)"
              :toggling-menu-slug="togglingMenuSlug"
              :processing-featured-category-id="processingFeaturedCategoryId"
              :can-toggle-menu="canToggleCategoryMenu(cat)"
              :can-toggle-featured="canToggleCategoryFeatured(cat)"
              :can-view="canViewCategory"
              :can-edit="canEditCategory"
              :can-create="canCreateCategory"
              :can-delete="canDeleteCategory"
              @toggle-menu="toggleCategoryMenu"
              @toggle-featured="handleToggleFeatured"
              @view="triggerViewModal"
              @featured-icon="openFeaturedIconModal"
              @edit="triggerEditModal"
              @add-subcategory="triggerAddSubcategory"
              @delete="deleteCategoryNode"
            />
          </template>
        </CategoryGridCard>

        <!-- Empty state in grid mode -->
        <div v-if="categoriesList.length === 0" class="col-span-1 md:col-span-2 lg:col-span-3 py-16 text-center bg-card border border-border rounded-2xl">
          <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground">
            <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
              <Layers class="w-7 h-7 text-muted-foreground" />
            </div>
            <div>
              <p class="font-display font-medium text-lg text-foreground">No categories found</p>
              <p class="text-xs max-w-sm mx-auto mt-1">{{ searchQuery ? `Nothing matches "${searchQuery}". Try a different search or clear the filters.` : 'There are no categories to show. Use Add Category to create the first one.' }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination for Grid Mode -->
      <div v-if="categoriesList.length > 0" class="pt-2 bg-card border border-border rounded-2xl p-4 shadow-sm">
        <UiPagination
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-count="totalCount"
          :items-per-page="itemsPerPage"
          item-label="classes"
          prefix-label="Displaying"
        />
      </div>
    </div>

    <!-- Drill-down View Mode -->
    <CategoryDrillDown
      v-else-if="viewMode === 'tree'"
      ref="treeRef"
      :toggling-menu-slug="togglingMenuSlug"
      :processing-featured-category-id="processingFeaturedCategoryId"
      :search-query="searchQuery"
      :selected-category-ids="selectedCategoryIds"
      :is-bulk-updating-menu="isBulkUpdatingMenu"
      :can-bulk-delete="canDeleteCategory"
      @toggle-select="toggleSelectCategory"
      @bulk-menu-update="handleBulkMenuUpdate"
      @bulk-delete="openBulkDelete"
      @clear-selection="clearSelection"
      @toggle-menu="toggleCategoryMenu"
      @toggle-featured="handleToggleFeatured"
      @view="triggerViewModal"
      @edit="triggerEditModal"
      @add-subcategory="triggerAddSubcategory"
      @delete="deleteCategoryNode"
      @featured-icon="openFeaturedIconModal"
    />

    <!-- Active List / Table View Mode -->
    <UiTable
      v-else-if="viewMode === 'list'"
      :columns="tableColumns"
      :data="categoriesList"
      :row-attrs="getTableRowAttrs"
      key-field="id"
    >
      <!-- Drag Reorder Handle Cell -->
      <template #cell-reorder="{ item: cat }">
        <div class="flex items-center justify-center text-muted-foreground/30 group-hover:text-muted-foreground/80 cursor-grab active:cursor-grabbing">
          <GripVertical class="w-4 h-4" />
        </div>
      </template>
      <!-- Bulk Action Bar inside Table Header Slot -->
      <template #header>
        <CategoryBulkActionBar
          v-if="selectedCategoryIds.length > 0"
          variant="bar"
          :selected-count="selectedCategoryIds.length"
          :is-updating="isBulkUpdatingMenu"
          :can-delete="canDeleteCategory"
          @bulk-menu-update="handleBulkMenuUpdate"
          @bulk-delete="openBulkDelete"
          @clear="clearSelection"
        />
      </template>

      <!-- Select All Header -->
      <template #header-select>
        <div class="flex items-center justify-center" @click.stop>
          <input
            type="checkbox"
            :checked="isAllSelected"
            :indeterminate="isSomeSelected"
            @change="toggleSelectAll"
            class="w-4 h-4 rounded border-border text-primary focus:ring-primary/20 cursor-pointer accent-primary"
            aria-label="Select all categories on this page"
          />
        </div>
      </template>

      <!-- Select Row Cell -->
      <template #cell-select="{ item: cat }">
        <div class="flex items-center justify-center" @click.stop>
          <input
            type="checkbox"
            :checked="selectedCategoryIds.includes(String(cat.id))"
            @change="toggleSelectCategory(cat.id)"
            class="w-4 h-4 rounded border-border text-primary focus:ring-primary/20 cursor-pointer accent-primary"
            :aria-label="`Select ${decodeHtmlEntities(cat.name)}`"
          />
        </div>
      </template>

      <!-- Category Identifier -->
      <template #cell-name="{ item: cat }">
        <CategoryNameCell :category="cat" />
      </template>

      <!-- Menu Status -->
      <template #cell-show_in_menu="{ item: cat }">
        <CategoryMenuStatusCell :category="cat" />
      </template>

      <!-- Action button overrides -->
      <template #cell-actions="{ item: cat }">
        <CategoryRowActions
          variant="row"
          :category="cat"
          :storefront-url="getCategoryStorefrontUrl(cat)"
          :toggling-menu-slug="togglingMenuSlug"
          :processing-featured-category-id="processingFeaturedCategoryId"
          :can-toggle-menu="canToggleCategoryMenu(cat)"
          :can-toggle-featured="canToggleCategoryFeatured(cat)"
          :can-view="canViewCategory"
          :can-edit="canEditCategory"
          :can-create="canCreateCategory"
          :can-delete="canDeleteCategory"
          @toggle-menu="toggleCategoryMenu"
          @toggle-featured="handleToggleFeatured"
          @view="triggerViewModal"
          @featured-icon="openFeaturedIconModal"
          @edit="triggerEditModal"
          @add-subcategory="triggerAddSubcategory"
          @delete="deleteCategoryNode"
        />
      </template>

      <!-- Empty State Override -->
      <template #empty>
        <div class="flex flex-col items-center justify-center gap-4 text-slate-400 py-6">
          <div class="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
            <Layers class="w-7 h-7 text-slate-300" />
          </div>
          <div>
            <p class="font-display font-medium text-lg text-slate-900 dark:text-slate-100">No categories found</p>
            <p class="text-xs max-w-sm mx-auto mt-1">{{ searchQuery ? `Nothing matches "${searchQuery}". Try a different search or clear the filters.` : 'There are no categories to show. Use Add Category to create the first one.' }}</p>
          </div>
        </div>
      </template>

      <!-- Reusable pagination panel in footer slot -->
      <template #footer>
        <UiPagination
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-count="totalCount"
          :items-per-page="itemsPerPage"
          item-label="classes"
          prefix-label="Displaying"
        />
      </template>
    </UiTable>

    <!-- Create & Edit Category Modal -->
    <CategoryFormModal
      :is-open="categoryModalState.isCreate.value || categoryModalState.isEdit.value"
      :mode="categoryModalState.isCreate.value ? 'create' : 'edit'"
      :category="categoryModalState.activeEntity.value || selectedCategory"
      :categories="allCategoriesList"
      :is-resolving="categoryModalState.isResolving.value"
      :can-set-menu="canMarkCategoryAsMenu"
      :initial-parent-id="createParentId"
      @close="handleCloseFormModal"
      @saved="handleCategorySaved"
      @show-in-list="handleShowCreatedInList"
    />

    <!-- Read-Only Category Inspection Modal -->
    <CategoryViewModal
      :is-open="isViewModalOpen && !!selectedCategory"
      :category="selectedCategory"
      :is-resolving="isDetailsLoading || categoryModalState.isResolving.value"
      :categories="allCategoriesList"
      @close="closeViewModal"
      @view-category="triggerViewModal"
    />

    <!-- MODAL 4: Bulk Category File Import Modal -->
    <CategoryBulkImportModal
      :is-open="isImportModalOpen"
      :import-file="importCategoryFile"
      @close="isImportModalOpen = false"
      @imported="fetchAllCategoriesRawList"
    />

    <!-- Bulk Delete Preview Modal -->
    <CategoryBulkDeleteModal
      :is-open="isBulkDeleteOpen"
      :selected-count="bulkDeleteCount"
      :is-previewing="isBulkDeletePreviewing"
      :is-deleting="isBulkDeleting"
      :preview="bulkDeletePreview"
      :error-message="bulkDeleteError"
      @close="closeBulkDelete"
      @confirm="executeBulkDelete"
    />

    <!-- Delete Confirmation Modal -->
    <CategoryDeleteModal
      :is-open="categoryModalState.isDelete.value && (!!categoryToDelete || categoryModalState.isResolving.value)"
      :category="categoryToDelete"
      :is-resolving="categoryModalState.isResolving.value"
      :is-deleting="isDeleting"
      :blockers="deleteBlockers"
      :is-checking="isCheckingDelete"
      @close="categoryModalState.closeModal()"
      @confirm="executeDeleteCategory"
    />

    <!-- Featured Icon Management Modal -->
    <CategoryFeaturedIconModal
      :is-open="isFeaturedIconModalOpen && !!featuredIconCategory"
      :category="featuredIconCategory"
      @close="closeFeaturedIconModal"
      @updated="handleFeaturedIconUpdated"
    />

    <!-- Unfeature Category Confirmation Modal -->
    <CategoryUnfeatureModal
      :is-open="isUnfeatureConfirmOpen && !!categoryToUnfeature"
      :category="categoryToUnfeature"
      :is-processing="processingFeaturedCategoryId === categoryToUnfeature?.id"
      @close="isUnfeatureConfirmOpen = false; categoryToUnfeature = null;"
      @confirm="executeUnfeatureCategory"
    />

    </div>
  </NuxtLayout>
</template>
