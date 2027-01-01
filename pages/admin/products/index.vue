<!-- File: /pages/admin/products/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { refDebounced } from '@vueuse/core';
import { 
  Plus, 
  Search, 
  AlertCircle, 
  Loader2
} from 'lucide-vue-next';
import { useProductService, mergeProductCategories } from '@/composables/useProductService';
import { useCategoryService } from '@/composables/useCategoryService';
import { useBrandService } from '@/composables/useBrandService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { toastSuccess, toastError, handleApiError, extractErrorMessage } from '@/composables/useToast';
import { decodeHtmlEntities } from '@/utils';
import type { Product, ProductOverview, ProductBulkBrandResult, ProductBulkWarrantyResult, ProductBulkDiscountResult, ProductBulkDiscountRemoveResult, ProductBulkDiscountBlockedItem, ProductDiscountPayload, Category, Brand, ProductCategoryRef, PaginatedResponse } from '@/types';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import ProductDetailsModal from '@/components/admin/ProductDetailsModal.vue';
import ProductFormModal from '@/features/admin/products/components/ProductFormModal.vue';
import ProductFilterBar from '@/features/admin/products/components/ProductFilterBar.vue';
import {
  availabilityFromFlags,
  flagsFromAvailability,
  type ProductAvailabilityFilter
} from '@/utils/productAvailabilityFilter';
import ProductCategoryFilter from '@/features/admin/products/components/ProductCategoryFilter.vue';
import ProductBrandFilter from '@/features/admin/products/components/ProductBrandFilter.vue';
import AdminActiveFilters, { type ActiveFilterChip } from '@/components/admin/ui/AdminActiveFilters.vue';
import ProductBulkBrandBar from '@/features/admin/products/components/ProductBulkBrandBar.vue';
import ProductBulkBrandModal from '@/features/admin/products/components/ProductBulkBrandModal.vue';
import ProductBulkWarrantyModal from '@/features/admin/products/components/ProductBulkWarrantyModal.vue';
import ProductBulkDiscountModal from '@/features/admin/products/components/ProductBulkDiscountModal.vue';
import { SET_PRODUCT_DISCOUNT_PERMISSION, describeBulkSetResult, describeBulkRemoveResult, extractBlockedItems } from '@/utils/productDiscount';
import { useRowSelection } from '@/composables/useRowSelection';
import { MAX_BULK_BRAND_PRODUCTS, canSelectMoreForBulkBrand, describeBulkBrandResult } from '@/utils/productBulkBrand';
import { describeBulkWarrantyResult } from '@/utils/productBulkWarranty';
import ProductGridCard from '@/features/admin/products/components/ProductGridCard.vue';
import ProductOverviewCards, { type ProductOverviewCardKey } from '@/features/admin/products/components/ProductOverviewCards.vue';
import { activeProductCard, PRODUCT_CARD_FILTERS } from '@/utils/productOverview';
import ProductNameCell from '@/features/admin/products/components/ProductNameCell.vue';
import ProductCategoryCell from '@/features/admin/products/components/ProductCategoryCell.vue';
import ProductPriceCell from '@/features/admin/products/components/ProductPriceCell.vue';
import ProductStockCell from '@/features/admin/products/components/ProductStockCell.vue';
import ProductAvailabilityMenu, {
  type ProductAvailabilityFlags
} from '@/features/admin/products/components/ProductAvailabilityMenu.vue';
import ProductRowActions from '@/features/admin/products/components/ProductRowActions.vue';
import ProductDeleteModal from '@/features/admin/products/components/ProductDeleteModal.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';
import {
  getProductImageUrl as resolveProductImageUrl,
  getStorefrontProductUrl
} from '@/features/admin/products/utils/productDisplay';

definePageMeta({
  layout: false
});

const baseTableColumns: UiTableColumn<Product>[] = [
  { key: 'name', label: 'Product Details', wrap: true, width: '320px', headerClass: 'px-6 py-4 min-w-[260px] max-w-[400px]', cellClass: 'px-6 py-4 min-w-[260px] max-w-[400px]' },
  { key: 'sku', label: 'SKU', headerClass: 'px-6 py-4 whitespace-nowrap', cellClass: 'px-6 py-4 whitespace-nowrap' },
  { key: 'category', label: 'Category', wrap: true, headerClass: 'px-6 py-4 whitespace-nowrap', cellClass: 'px-6 py-4 min-w-[180px] max-w-[300px] whitespace-normal' },
  { key: 'price', label: 'Price', align: 'right', headerClass: 'px-6 py-4 text-right whitespace-nowrap', cellClass: 'px-6 py-4 text-right whitespace-nowrap' },
  { key: 'stock', label: 'Availability', headerClass: 'px-6 py-4 whitespace-nowrap', cellClass: 'px-6 py-4 whitespace-nowrap' },
  { key: 'actions', label: 'Actions', align: 'right', headerClass: 'px-6 py-4 text-right whitespace-nowrap', cellClass: 'px-6 py-4 text-right whitespace-nowrap' }
];

const productService = useProductService();
const categoryService = useCategoryService();
const brandService = useBrandService();
const { canCreateInModule, canEditInModule, canDeleteInModule, canViewModule, hasPermission } = useAdminPermissions();

const route = useRoute();
const router = useRouter();

const canViewProduct = computed(() => hasPermission('product_api.view_product') || canViewModule('/admin/products'));
const canCreateProduct = computed(() => hasPermission('product_api.add_product') || canCreateInModule('/admin/products'));
const canEditProduct = computed(() => hasPermission('product_api.change_product') || canEditInModule('/admin/products'));
const canDeleteProduct = computed(() => hasPermission('product_api.delete_product') || canDeleteInModule('/admin/products'));
// Bulk selection column, only for users who may edit products.
const tableColumns = computed<UiTableColumn<Product>[]>(() => (
  canEditProduct.value
    ? [{ key: 'select', width: '48px', align: 'center', headerClass: 'px-4 py-4 w-12', cellClass: 'px-4 py-4 w-12' }, ...baseTableColumns]
    : baseTableColumns
));
// Discount controls (bulk bar, On sale is a plain filter) need their own permission.
const canSetDiscount = computed(() => hasPermission(SET_PRODUCT_DISCOUNT_PERMISSION));
const canAddProductImage = computed(() => hasPermission('product_api.add_productimage'));
const canDeleteProductImage = computed(() => hasPermission('product_api.add_productimage'));

// State managers initialized from URL query parameters
const viewMode = ref<'grid' | 'list'>((route.query.view === 'grid' ? 'grid' : 'list'));
const productsList = ref<Product[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const fetchError = ref<string | null>(null);
const isDeleting = ref<string | null>(null);

// Parse initial comma-separated ids from a URL query value, e.g.
// ?categories=1,5,8 or ?category=1 (shared by categories and brands).
const parseIdsFromQuery = (queryVal: any): string[] => {
  if (!queryVal) return [];
  if (Array.isArray(queryVal)) {
    return queryVal
      .map(String)
      .flatMap(v => v.split(','))
      .map(s => s.trim())
      .filter(s => s && /^\d+$/.test(s));
  }
  return String(queryVal)
    .split(',')
    .map(s => s.trim())
    .filter(s => s && /^\d+$/.test(s));
};

const searchQuery = ref(route.query.search ? String(route.query.search) : '');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const selectedCategoryIds = ref<string[]>(parseIdsFromQuery(route.query.categories || route.query.category));
const selectedBrandIds = ref<string[]>(parseIdsFromQuery(route.query.brands));
const isZeroFilter = ref<boolean>(route.query.is_zero === 'true');
const isOutOfStockFilter = ref<boolean>(route.query.is_out_of_stock === 'true');
const isInStockFilter = ref<boolean>(route.query.is_in_stock === 'true' && route.query.is_out_of_stock !== 'true');
// The Availability select holds one choice, so a URL that combines the flags resolves to one (out of stock, then in stock, then upcoming).
const isUpcomingFilter = ref<boolean>(route.query.is_upcoming === 'true' && !isOutOfStockFilter.value && !isInStockFilter.value);
// "No image" / "No category" send has_image=false / has_category=false (the dashboard links here).
const noImageFilter = ref<boolean>(route.query.no_image === 'true');
const noCategoryFilter = ref<boolean>(route.query.no_category === 'true');
const noWarrantyFilter = ref<boolean>(route.query.no_warranty === 'true');
const onSaleFilter = ref<boolean>(route.query.on_sale === 'true');
const onSaleParam = computed<boolean | undefined>(() => (onSaleFilter.value ? true : undefined));
const hasImageParam = computed<boolean | undefined>(() => (noImageFilter.value ? false : undefined));
const hasCategoryParam = computed<boolean | undefined>(() => (noCategoryFilter.value ? false : undefined));
const hasWarrantyParam = computed<boolean | undefined>(() => (noWarrantyFilter.value ? false : undefined));

// Out of Stock and In Stock are opposite ends of the same backend flag
// (is_out_of_stock); keep them mutually exclusive so toggling one never
// leaves both pressed and silently zeroing out the result set.
watch(isOutOfStockFilter, (pressed) => {
  if (pressed) isInStockFilter.value = false;
});
watch(isInStockFilter, (pressed) => {
  if (pressed) isOutOfStockFilter.value = false;
});

// The Availability select: one choice over the three flags (the overview cards and URL links set the flags directly).
const availabilityFilter = computed<ProductAvailabilityFilter>({
  get: () => availabilityFromFlags({
    isOutOfStock: isOutOfStockFilter.value,
    isInStock: isInStockFilter.value,
    isUpcoming: isUpcomingFilter.value
  }),
  set: (value) => {
    const flags = flagsFromAvailability(value);
    isOutOfStockFilter.value = flags.isOutOfStock;
    isInStockFilter.value = flags.isInStock;
    isUpcomingFilter.value = flags.isUpcoming;
  }
});

const isZeroParam = computed<boolean | undefined>(() => (isZeroFilter.value ? true : undefined));
const isOutOfStockParam = computed<boolean | undefined>(() => {
  if (isOutOfStockFilter.value) return true;
  if (isInStockFilter.value) return false;
  return undefined;
});
// In Stock means neither flag is set, so it also excludes upcoming products.
const isUpcomingParam = computed<boolean | undefined>(() => {
  if (isUpcomingFilter.value) return true;
  if (isInStockFilter.value) return false;
  return undefined;
});

const currentPage = ref(route.query.page ? parseInt(String(route.query.page)) || 1 : 1);
const itemsPerPage = ref(route.query.pageSize ? parseInt(String(route.query.pageSize)) || 10 : 10);

const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);

// Grid Mode Infinite Pagination State
const {
  items: gridProducts,
  totalCount: gridTotalCount,
  isLoading: isGridLoading,
  isFetchingNextPage: isGridFetchingNext,
  hasMore: gridHasMore,
  error: gridError,
  fetchFirstPage: fetchGridFirstPage,
  loadNextPage: loadGridNextPage,
  refresh: refreshGridPagination,
  reset: resetGridPagination
} = useInfinitePagination<Product>({
  fetcher: async (params): Promise<PaginatedResponse<Product>> => {
    if (viewMode.value !== 'grid') {
      return { results: [], count: 0, page: 1, pages: 1, next: null, previous: null };
    }
    const categoriesParam = selectedCategoryIds.value.length > 0
      ? selectedCategoryIds.value.join(',')
      : undefined;
    const brandsParam = selectedBrandIds.value.length > 0
      ? selectedBrandIds.value.join(',')
      : undefined;

    const response = await productService.getProductsList({
      page: params.page,
      page_size: 12,
      search: (params.search !== undefined ? params.search : debouncedSearchQuery.value).trim() || undefined,
      categories: categoriesParam,
      brands: brandsParam,
      is_zero: isZeroParam.value,
      is_out_of_stock: isOutOfStockParam.value,
      is_upcoming: isUpcomingParam.value,
      has_image: hasImageParam.value,
      has_category: hasCategoryParam.value,
      has_warranty: hasWarrantyParam.value,
      on_sale: onSaleParam.value
    });

    if (response.results && response.results.length > 0) {
      response.results = await enrichProductsWithCategories(response.results);
    }

    return response;
  },
  search: searchQuery,
  extraParams: computed(() => ({
    categories: selectedCategoryIds.value.join(','),
    brands: selectedBrandIds.value.join(','),
    is_zero: isZeroParam.value,
    is_out_of_stock: isOutOfStockParam.value,
    is_upcoming: isUpcomingParam.value,
    has_image: hasImageParam.value,
    has_category: hasCategoryParam.value,
    has_warranty: hasWarrantyParam.value,
    on_sale: onSaleParam.value
  })),
  pageSize: 12,
  dedupeKey: (p) => String(p.id),
  autoFetch: false
});

// URL-driven modal state infrastructure
const modalState = useAdminModalState<Product>({
  getItems: async (id) => {
    return await productService.getProductDetails(String(id));
  },
  onResolveError: (id) => {
    toastError(`Product #${id} could not be resolved.`);
    modalState.closeModal({ replace: true });
  }
});

const selectedProduct = computed(() => modalState.activeEntity.value);

// Watch permission enforcement for URL modal triggers
watch(
  [() => modalState.activeMode.value, canViewProduct, canDeleteProduct, canCreateProduct, canEditProduct],
  ([mode, viewAllowed, deleteAllowed, createAllowed, editAllowed]) => {
    if (mode === 'view' && !viewAllowed) {
      toastError('You do not have permission to view product details.');
      modalState.closeModal({ replace: true });
    } else if (mode === 'delete' && !deleteAllowed) {
      toastError('You do not have permission to delete products.');
      modalState.closeModal({ replace: true });
    } else if (mode === 'create' && !createAllowed) {
      toastError('You do not have permission to create products.');
      modalState.closeModal({ replace: true });
    } else if (mode === 'edit' && !editAllowed) {
      toastError('You do not have permission to edit products.');
      modalState.closeModal({ replace: true });
    }
  }
);

// Category search and infinite-scrolling picker options for List filter
const categorySearchQuery = ref('');
const categoryFilterRef = ref<{ close: (restoreFocus?: boolean) => void } | null>(null);

const categoryPagination = useInfinitePagination<Category>({
  fetcher: async (params) => {
    return await categoryService.getCategoriesList({
      page: params.page,
      page_size: 10,
      search: params.search
    });
  },
  search: categorySearchQuery,
  pageSize: 10,
  dedupeKey: (c) => String(c.id),
  autoFetch: false
});

const onCategoryDropdownOpen = () => {
  if (categoryPagination.items.value.length === 0) {
    categoryPagination.refresh();
  }
};

const closeCategoryDropdown = () => {
  categoryFilterRef.value?.close();
};

const toggleCategorySelection = (categoryId: string | number) => {
  const idStr = String(categoryId);
  const index = selectedCategoryIds.value.indexOf(idStr);
  if (index > -1) {
    selectedCategoryIds.value.splice(index, 1);
  } else {
    selectedCategoryIds.value.push(idStr);
  }
};

const clearCategorySelection = () => {
  selectedCategoryIds.value = [];
};

// Brand search and infinite-scrolling picker options for List filter
const brandSearchQuery = ref('');
const brandFilterRef = ref<{ close: (restoreFocus?: boolean) => void } | null>(null);

const brandPagination = useInfinitePagination<Brand>({
  fetcher: async (params) => {
    return await brandService.getBrandsPaginatedList({
      page: params.page,
      page_size: 10,
      search: params.search
    });
  },
  search: brandSearchQuery,
  pageSize: 10,
  dedupeKey: (b) => String(b.id),
  autoFetch: false
});

const onBrandDropdownOpen = () => {
  if (brandPagination.items.value.length === 0) {
    brandPagination.refresh();
  }
};

const toggleBrandSelection = (brandId: string | number) => {
  const idStr = String(brandId);
  const index = selectedBrandIds.value.indexOf(idStr);
  if (index > -1) {
    selectedBrandIds.value.splice(index, 1);
  } else {
    selectedBrandIds.value.push(idStr);
  }
};

const clearBrandSelection = () => {
  selectedBrandIds.value = [];
};

const brandNameById = (brandId: string): string => {
  if (brandId === '0') return 'No brand';
  const found = brandPagination.items.value.find(b => String(b.id) === brandId);
  if (found?.name) return decodeHtmlEntities(found.name);
  if (knownBrandNames.value[brandId]) return knownBrandNames.value[brandId];
  return `Brand #${brandId}`;
};

const removeBrandFilter = (brandId: string) => {
  const index = selectedBrandIds.value.indexOf(brandId);
  if (index > -1) selectedBrandIds.value.splice(index, 1);
};

const brandFilterChips = computed<ActiveFilterChip[]>(() =>
  selectedBrandIds.value.map((id) => ({ key: id, label: brandNameById(id) }))
);

const clearAllFilters = () => {
  searchQuery.value = '';
  selectedCategoryIds.value = [];
  selectedBrandIds.value = [];
  isZeroFilter.value = false;
  isOutOfStockFilter.value = false;
  isInStockFilter.value = false;
  isUpcomingFilter.value = false;
  noImageFilter.value = false;
  noCategoryFilter.value = false;
  noWarrantyFilter.value = false;
  onSaleFilter.value = false;
};

const hasActiveFilters = computed(() => !!searchQuery.value || selectedCategoryIds.value.length > 0 || selectedBrandIds.value.length > 0 || isZeroFilter.value || isOutOfStockFilter.value || isInStockFilter.value || isUpcomingFilter.value || noImageFilter.value || noCategoryFilter.value || noWarrantyFilter.value || onSaleFilter.value);

const knownCategoryNames = ref<Record<string, string>>({});
const knownBrandNames = ref<Record<string, string>>({});

const recordKnownFilterNames = (products: Product[]) => {
  if (!Array.isArray(products) || products.length === 0) return;

  let nextCategoryMap: Record<string, string> | null = null;
  const registerCategory = (id: unknown, name: unknown) => {
    const idStr = String(id ?? '').trim();
    const decoded = decodeHtmlEntities(typeof name === 'string' ? name : String(name ?? '')).trim();
    if (!idStr || idStr === '0' || !decoded) return;
    if (knownCategoryNames.value[idStr] !== decoded) {
      if (!nextCategoryMap) nextCategoryMap = { ...knownCategoryNames.value };
      nextCategoryMap[idStr] = decoded;
    }
  };

  let nextBrandMap: Record<string, string> | null = null;
  const registerBrand = (id: unknown, name: unknown) => {
    const idStr = String(id ?? '').trim();
    const decoded = decodeHtmlEntities(typeof name === 'string' ? name : String(name ?? '')).trim();
    if (!idStr || idStr === '0' || !decoded) return;
    if (knownBrandNames.value[idStr] !== decoded) {
      if (!nextBrandMap) nextBrandMap = { ...knownBrandNames.value };
      nextBrandMap[idStr] = decoded;
    }
  };

  for (const product of products) {
    if (Array.isArray(product.categories)) {
      for (const cat of product.categories) {
        if (cat && typeof cat === 'object') {
          registerCategory(cat.id, cat.name);
        }
      }
    }
    if (product.origin && typeof product.origin === 'object') {
      registerCategory(product.origin.id, product.origin.name);
    }
    if (product.brandObj && typeof product.brandObj === 'object') {
      registerBrand(product.brandObj.id, product.brandObj.name);
    }
  }

  if (nextCategoryMap) {
    knownCategoryNames.value = nextCategoryMap;
  }
  if (nextBrandMap) {
    knownBrandNames.value = nextBrandMap;
  }
};

const activeCategoriesButtonLabel = computed(() => {
  if (selectedCategoryIds.value.length === 0) {
    return 'All Categories';
  }
  if (selectedCategoryIds.value.length === 1) {
    const singleId = selectedCategoryIds.value[0];
    const found = categoryPagination.items.value.find(c => String(c.id) === singleId);
    if (found?.name) {
      return decodeHtmlEntities(found.name);
    }
    if (singleId && knownCategoryNames.value[singleId]) {
      return knownCategoryNames.value[singleId];
    }
    return `Category #${singleId}`;
  }
  return `${selectedCategoryIds.value.length} Categories`;
});

// Refresh active view based on current viewMode
// Bulk brand change: checkbox selection of the visible products (table or grid).
const visibleProducts = computed<Product[]>(() => (viewMode.value === 'grid' ? gridProducts.value : productsList.value));
const {
  selectedIds: selectedProductIds,
  isAllSelected: isAllProductsSelected,
  isSomeSelected: isSomeProductsSelected,
  toggleSelect: toggleProductSelect,
  clearSelection: clearProductSelection
} = useRowSelection<Product>(visibleProducts);

const toggleProductSelection = (id: string | number) => {
  const isSelected = selectedProductIds.value.includes(String(id));
  if (!isSelected && !canSelectMoreForBulkBrand(selectedProductIds.value.length)) {
    toastError(`You can change the brand of at most ${MAX_BULK_BRAND_PRODUCTS} products at once.`);
    return;
  }
  toggleProductSelect(id);
};

const toggleSelectAllProducts = () => {
  if (isAllProductsSelected.value) {
    clearProductSelection();
    return;
  }
  const room = MAX_BULK_BRAND_PRODUCTS - selectedProductIds.value.length;
  const toAdd = visibleProducts.value
    .map((p) => String(p.id))
    .filter((id) => !selectedProductIds.value.includes(id));
  selectedProductIds.value = [...selectedProductIds.value, ...toAdd.slice(0, Math.max(room, 0))];
  if (toAdd.length > room) {
    toastError(`Selection is limited to ${MAX_BULK_BRAND_PRODUCTS} products.`);
  }
};

const isBulkBrandOpen = ref(false);
const bulkBrandPreview = ref<ProductBulkBrandResult | null>(null);
const bulkBrandTargetId = ref<number | null>(null);
const isBulkBrandPreviewing = ref(false);
const isBulkBrandApplying = ref(false);
const bulkBrandError = ref<string | null>(null);

const openBulkBrand = () => {
  bulkBrandPreview.value = null;
  bulkBrandError.value = null;
  isBulkBrandOpen.value = true;
};

const closeBulkBrand = () => {
  if (isBulkBrandApplying.value) return;
  isBulkBrandOpen.value = false;
};

// Step 1: dry run, nothing is written until the admin confirms.
const chooseBulkBrand = async (brand: Brand | null) => {
  if (isBulkBrandPreviewing.value) return;
  isBulkBrandPreviewing.value = true;
  bulkBrandError.value = null;
  try {
    bulkBrandTargetId.value = brand ? Number(brand.id) : null;
    bulkBrandPreview.value = await productService.bulkUpdateProductBrand(
      selectedProductIds.value, bulkBrandTargetId.value, true
    );
  } catch (err) {
    bulkBrandError.value = extractErrorMessage(err, 'The brand change could not be previewed.');
  } finally {
    isBulkBrandPreviewing.value = false;
  }
};

// Step 2: apply (all-or-nothing on the server).
const applyBulkBrand = async () => {
  if (isBulkBrandApplying.value) return;
  isBulkBrandApplying.value = true;
  bulkBrandError.value = null;
  try {
    const result = await productService.bulkUpdateProductBrand(
      selectedProductIds.value, bulkBrandTargetId.value, false
    );
    toastSuccess(describeBulkBrandResult(result));
    isBulkBrandOpen.value = false;
    clearProductSelection();
    await refreshActiveView();
  } catch (err) {
    bulkBrandError.value = extractErrorMessage(err, 'The brand could not be changed. Nothing was changed.');
  } finally {
    isBulkBrandApplying.value = false;
  }
};

// Bulk warranty change: same selection, preview-then-apply flow as the brand.
const isBulkWarrantyOpen = ref(false);
const bulkWarrantyPreview = ref<ProductBulkWarrantyResult | null>(null);
const bulkWarrantyTarget = ref('');
const isBulkWarrantyPreviewing = ref(false);
const isBulkWarrantyApplying = ref(false);
const bulkWarrantyError = ref<string | null>(null);

const openBulkWarranty = () => {
  bulkWarrantyPreview.value = null;
  bulkWarrantyError.value = null;
  isBulkWarrantyOpen.value = true;
};

const closeBulkWarranty = () => {
  if (isBulkWarrantyApplying.value) return;
  isBulkWarrantyOpen.value = false;
};

// Step 1: dry run, nothing is written until the admin confirms.
const previewBulkWarranty = async (warranty: string) => {
  if (isBulkWarrantyPreviewing.value) return;
  isBulkWarrantyPreviewing.value = true;
  bulkWarrantyError.value = null;
  try {
    bulkWarrantyTarget.value = warranty;
    bulkWarrantyPreview.value = await productService.bulkUpdateProductWarranty(
      selectedProductIds.value, warranty, true
    );
  } catch (err) {
    bulkWarrantyError.value = extractErrorMessage(err, 'The warranty change could not be previewed.');
  } finally {
    isBulkWarrantyPreviewing.value = false;
  }
};

// Step 2: apply (all-or-nothing on the server).
const applyBulkWarranty = async () => {
  if (isBulkWarrantyApplying.value) return;
  isBulkWarrantyApplying.value = true;
  bulkWarrantyError.value = null;
  try {
    const result = await productService.bulkUpdateProductWarranty(
      selectedProductIds.value, bulkWarrantyTarget.value, false
    );
    toastSuccess(describeBulkWarrantyResult(result));
    isBulkWarrantyOpen.value = false;
    clearProductSelection();
    await refreshActiveView();
  } catch (err) {
    bulkWarrantyError.value = extractErrorMessage(err, 'The warranty could not be changed. Nothing was changed.');
  } finally {
    isBulkWarrantyApplying.value = false;
  }
};

// Bulk discount: set (form, then dry-run preview, then apply) or remove
// (dry-run preview, then apply). All-or-nothing on the server.
const isBulkDiscountOpen = ref(false);
const bulkDiscountMode = ref<'set' | 'remove'>('set');
const bulkDiscountSetPreview = ref<ProductBulkDiscountResult | null>(null);
const bulkDiscountRemovePreview = ref<ProductBulkDiscountRemoveResult | null>(null);
const bulkDiscountBlocked = ref<ProductBulkDiscountBlockedItem[]>([]);
const bulkDiscountPayload = ref<ProductDiscountPayload | null>(null);
const isBulkDiscountPreviewing = ref(false);
const isBulkDiscountApplying = ref(false);
const bulkDiscountError = ref<string | null>(null);

const resetBulkDiscountPreview = () => {
  bulkDiscountSetPreview.value = null;
  bulkDiscountRemovePreview.value = null;
  bulkDiscountBlocked.value = [];
  bulkDiscountError.value = null;
};

const previewBulkDiscountRemove = async () => {
  isBulkDiscountPreviewing.value = true;
  try {
    bulkDiscountRemovePreview.value = await productService.bulkRemoveProductDiscount(selectedProductIds.value, true);
  } catch (err) {
    bulkDiscountError.value = extractErrorMessage(err, 'The change could not be previewed.');
  } finally {
    isBulkDiscountPreviewing.value = false;
  }
};

const openBulkDiscount = (mode: 'set' | 'remove') => {
  bulkDiscountMode.value = mode;
  bulkDiscountPayload.value = null;
  resetBulkDiscountPreview();
  isBulkDiscountOpen.value = true;
  if (mode === 'remove') void previewBulkDiscountRemove();
};

const closeBulkDiscount = () => {
  if (isBulkDiscountApplying.value) return;
  isBulkDiscountOpen.value = false;
};

const previewBulkDiscount = async (payload: ProductDiscountPayload) => {
  if (isBulkDiscountPreviewing.value) return;
  isBulkDiscountPreviewing.value = true;
  bulkDiscountError.value = null;
  try {
    bulkDiscountPayload.value = payload;
    bulkDiscountSetPreview.value = await productService.bulkSetProductDiscount(selectedProductIds.value, payload, true);
  } catch (err) {
    bulkDiscountError.value = extractErrorMessage(err, 'The discount could not be previewed.');
  } finally {
    isBulkDiscountPreviewing.value = false;
  }
};

const applyBulkDiscount = async () => {
  if (isBulkDiscountApplying.value) return;
  isBulkDiscountApplying.value = true;
  bulkDiscountError.value = null;
  try {
    if (bulkDiscountMode.value === 'set' && bulkDiscountPayload.value) {
      const result = await productService.bulkSetProductDiscount(selectedProductIds.value, bulkDiscountPayload.value, false);
      toastSuccess(describeBulkSetResult(result));
    } else {
      const result = await productService.bulkRemoveProductDiscount(selectedProductIds.value, false);
      toastSuccess(describeBulkRemoveResult(result));
    }
    isBulkDiscountOpen.value = false;
    clearProductSelection();
    await refreshActiveView();
  } catch (err) {
    // A product that became blocked since the preview: nothing was changed.
    bulkDiscountBlocked.value = extractBlockedItems(err);
    bulkDiscountError.value = extractErrorMessage(err, 'The discount could not be applied. Nothing was changed.');
  } finally {
    isBulkDiscountApplying.value = false;
  }
};

// Catalog summary cards: whole catalog, independent of the list filters.
const overview = ref<ProductOverview | null>(null);
const isLoadingOverview = ref(false);
const overviewError = ref<string | null>(null);

const fetchOverview = async () => {
  if (!canViewProduct.value) return;
  isLoadingOverview.value = true;
  overviewError.value = null;
  try {
    overview.value = await productService.getProductsOverview();
  } catch (err) {
    overviewError.value = extractErrorMessage(err, 'The products overview could not be loaded.');
  } finally {
    isLoadingOverview.value = false;
  }
};

const activeOverviewCard = computed(() => activeProductCard({
  isZero: isZeroFilter.value,
  isOutOfStock: isOutOfStockFilter.value,
  isInStock: isInStockFilter.value,
  isUpcoming: isUpcomingFilter.value
}));

const selectOverviewCard = (key: ProductOverviewCardKey) => {
  if (key === 'waiting') {
    const o = overview.value;
    navigateTo((o?.pending_reviews ?? 0) > 0 || o?.unanswered_questions == null ? '/admin/reviews' : '/admin/product-questions');
    return;
  }
  if (key === 'attention' || key === 'bestSeller') return;

  const filter = PRODUCT_CARD_FILTERS[key];
  const turnOn = filter !== null && activeOverviewCard.value !== key;
  isZeroFilter.value = false;
  isOutOfStockFilter.value = false;
  isInStockFilter.value = false;
  isUpcomingFilter.value = false;
  if (turnOn && filter === 'isZero') isZeroFilter.value = true;
  if (turnOn && filter === 'isOutOfStock') isOutOfStockFilter.value = true;
  if (turnOn && filter === 'isInStock') isInStockFilter.value = true;
  if (turnOn && filter === 'isUpcoming') isUpcomingFilter.value = true;
};

const refreshActiveView = async () => {
  fetchOverview();
  if (viewMode.value === 'grid') {
    await refreshGridPagination();
  } else {
    await fetchProductsPage();
  }
};

// Enrich a non-empty product list page with assigned categories in a single bulk request
const enrichProductsWithCategories = async (products: Product[]): Promise<Product[]> => {
  if (!Array.isArray(products) || products.length === 0) {
    return products;
  }

  const productIds = Array.from(
    new Set(
      products
        .map((p) => Number(p.id))
        .filter((id) => Number.isInteger(id) && id > 0)
    )
  );
  const slugs = productIds.length === 0
    ? Array.from(new Set(products.map((p) => String(p.slug || '').trim()).filter(Boolean)))
    : [];

  if (productIds.length === 0 && slugs.length === 0) {
    return products;
  }

  try {
    const categoryEntries = await productService.getProductsCategories(
      productIds.length > 0 ? { product_ids: productIds } : { slugs }
    );
    const merged = mergeProductCategories(products, categoryEntries);
    recordKnownFilterNames(merged);
    return merged;
  } catch (err: any) {
    handleApiError(err, 'Unable to load product categories.');
    recordKnownFilterNames(products);
    return products;
  }
};

let listFetchToken = 0;

// Fetch products page from API (GET /api/v1/products/) for List Mode
const fetchProductsPage = async () => {
  const fetchToken = ++listFetchToken;
  isLoading.value = true;
  fetchError.value = null;

  try {
    const categoriesParam = selectedCategoryIds.value.length > 0
      ? selectedCategoryIds.value.join(',')
      : undefined;
    const brandsParam = selectedBrandIds.value.length > 0
      ? selectedBrandIds.value.join(',')
      : undefined;

    const response = await productService.getProductsList({
      page: currentPage.value,
      page_size: itemsPerPage.value,
      search: debouncedSearchQuery.value.trim() || undefined,
      categories: categoriesParam,
      brands: brandsParam,
      is_zero: isZeroParam.value,
      is_out_of_stock: isOutOfStockParam.value,
      is_upcoming: isUpcomingParam.value,
      has_image: hasImageParam.value,
      has_category: hasCategoryParam.value,
      has_warranty: hasWarrantyParam.value,
      on_sale: onSaleParam.value
    });

    const rawResults = response.results || [];
    const enrichedResults = rawResults.length > 0
      ? await enrichProductsWithCategories(rawResults)
      : [];

    if (fetchToken !== listFetchToken) return;

    productsList.value = enrichedResults;
    totalCount.value = response.count || 0;
  } catch (err: any) {
    if (fetchToken !== listFetchToken) return;
    fetchError.value = extractErrorMessage(err, 'Unable to retrieve matching catalog products.');
  } finally {
    if (fetchToken === listFetchToken) {
      isLoading.value = false;
    }
  }
};

const updateRouteAndFetch = () => {
  const categoriesParam = selectedCategoryIds.value.length > 0
    ? selectedCategoryIds.value.join(',')
    : undefined;
  const brandsParam = selectedBrandIds.value.length > 0
    ? selectedBrandIds.value.join(',')
    : undefined;

  router.replace({
    query: {
      ...route.query,
      view: viewMode.value === 'grid' ? 'grid' : undefined,
      page: (viewMode.value === 'list' && currentPage.value > 1) ? currentPage.value : undefined,
      pageSize: (viewMode.value === 'list' && itemsPerPage.value !== 10) ? itemsPerPage.value : undefined,
      search: debouncedSearchQuery.value.trim() || undefined,
      categories: categoriesParam,
      category: undefined,
      brands: brandsParam,
      is_zero: isZeroFilter.value ? 'true' : undefined,
      is_out_of_stock: isOutOfStockFilter.value ? 'true' : undefined,
      is_in_stock: isInStockFilter.value ? 'true' : undefined,
      is_upcoming: isUpcomingFilter.value ? 'true' : undefined,
      no_image: noImageFilter.value ? 'true' : undefined,
      no_category: noCategoryFilter.value ? 'true' : undefined,
      no_warranty: noWarrantyFilter.value ? 'true' : undefined,
      on_sale: onSaleFilter.value ? 'true' : undefined
    }
  });
  if (viewMode.value === 'list') {
    fetchProductsPage();
  }
};

// View mode switcher listener with URL query sync and data reset
watch(viewMode, async (newMode) => {
  clearProductSelection();
  const query: Record<string, any> = { ...route.query };
  if (newMode === 'grid') {
    query.view = 'grid';
    delete query.page;
    delete query.pageSize;
  } else {
    delete query.view;
    if (currentPage.value > 1) query.page = currentPage.value;
    if (itemsPerPage.value !== 10) query.pageSize = itemsPerPage.value;
  }
  router.replace({ query });

  if (newMode === 'grid') {
    resetGridPagination();
    await fetchGridFirstPage();
  } else if (newMode === 'list') {
    currentPage.value = 1;
    await fetchProductsPage();
  }
});

// Reset pagination to page 1 whenever filters change in list mode and keep URL query synced
watch([debouncedSearchQuery, () => selectedCategoryIds.value.join(','), () => selectedBrandIds.value.join(','), isZeroFilter, isOutOfStockFilter, isInStockFilter, isUpcomingFilter, noImageFilter, noCategoryFilter, noWarrantyFilter, onSaleFilter, itemsPerPage], () => {
  clearProductSelection();
  if (viewMode.value === 'list') {
    if (currentPage.value !== 1) {
      currentPage.value = 1;
    } else {
      updateRouteAndFetch();
    }
  } else {
    updateRouteAndFetch();
  }
});

watch(currentPage, () => {
  if (viewMode.value === 'list') {
    updateRouteAndFetch();
  }
});

// Image fallback handler
const imageErrorMap = ref<Record<string, boolean>>({});

const handleImageError = (productId: string) => {
  imageErrorMap.value[productId] = true;
};

const getProductImageUrl = (product: Product): string =>
  resolveProductImageUrl(product, !!imageErrorMap.value[product.id]);

// Inline availability change (issue #538): the Availability cell is a
// status menu for product editors and a read-only badge for everyone
// else. Permission-gated here as well as in the template — the backend
// PATCH is the enforcement boundary.
const togglingAvailabilityId = ref<string | null>(null);

const changeAvailability = async (
  product: Product,
  flags: ProductAvailabilityFlags
) => {
  if (!canEditProduct.value) return;
  if (
    product.is_out_of_stock === flags.is_out_of_stock
    && product.is_upcoming === flags.is_upcoming
  ) {
    return;
  }

  togglingAvailabilityId.value = product.id;
  const previous = {
    is_out_of_stock: product.is_out_of_stock,
    is_upcoming: product.is_upcoming
  };
  // Optimistic update with rollback on failure, mirroring the
  // Inventory page's toggle.
  product.is_out_of_stock = flags.is_out_of_stock;
  product.is_upcoming = flags.is_upcoming;

  try {
    await productService.updateProduct(product.id, flags);
    const statusLabel = flags.is_upcoming
      ? 'upcoming'
      : flags.is_out_of_stock ? 'out of stock' : 'in stock';
    toastSuccess(`"${decodeHtmlEntities(product.name)}" marked ${statusLabel}.`);
    fetchOverview();
    // A row that no longer matches the Upcoming, Out of Stock or In Stock filter must leave the list.
    if (
      (isUpcomingFilter.value && !flags.is_upcoming)
      || (isOutOfStockFilter.value && !flags.is_out_of_stock)
      || (isInStockFilter.value && (flags.is_out_of_stock || flags.is_upcoming))
    ) {
      await fetchProductsPage();
    }
  } catch (err: any) {
    product.is_out_of_stock = previous.is_out_of_stock;
    product.is_upcoming = previous.is_upcoming;
    handleApiError(err, 'Failed to update product availability.');
  } finally {
    togglingAvailabilityId.value = null;
  }
};

const applyCategoryFilterFromTable = (category: ProductCategoryRef) => {
  const idStr = String(category.id ?? '').trim();
  if (!idStr || idStr === '0') return;

  const decodedName = decodeHtmlEntities(category.name).trim();
  if (decodedName) {
    knownCategoryNames.value = {
      ...knownCategoryNames.value,
      [idStr]: decodedName
    };
  }

  closeCategoryDropdown();

  const isAlreadyOnlySelected =
    selectedCategoryIds.value.length === 1 && selectedCategoryIds.value[0] === idStr;

  if (isAlreadyOnlySelected) {
    if (viewMode.value === 'list' && currentPage.value !== 1) {
      currentPage.value = 1;
    } else {
      refreshActiveView();
    }
    return;
  }

  selectedCategoryIds.value = [idStr];
};

const executeDeleteProduct = async () => {
  if (!modalState.activeEntity.value) return;
  const targetProduct = modalState.activeEntity.value;

  if (!canDeleteProduct.value) {
    toastError('You do not have permission to delete products.');
    await modalState.closeModal();
    return;
  }

  isDeleting.value = String(targetProduct.id);
  try {
    const targetIdentifier = targetProduct.id ?? targetProduct.slug;
    await productService.deleteProduct(targetIdentifier);
    toastSuccess(`Product "${targetProduct.name}" deleted successfully.`);
    await modalState.closeModal();
    await refreshActiveView();
  } catch (err: any) {
    handleApiError(err, 'Failed to delete product.');
  } finally {
    isDeleting.value = null;
  }
};

onMounted(async () => {
  fetchOverview();
  if (viewMode.value === 'grid') {
    await fetchGridFirstPage();
  } else {
    await fetchProductsPage();
  }
  if (selectedCategoryIds.value.length > 0) {
    categoryPagination.refresh();
  }
  if (selectedBrandIds.value.length > 0) {
    brandPagination.refresh();
  }
});
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-xl font-display font-extrabold tracking-tight text-foreground">
          Products
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton :loading="isLoading || isGridLoading" @click="refreshActiveView" />
        <AdminHeaderButton v-if="canCreateProduct" variant="primary" :icon="Plus" @click="modalState.openCreate()">Add Product</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <ProductOverviewCards
        v-if="canViewProduct"
        :overview="overview"
        :is-loading="isLoadingOverview"
        :error="overviewError"
        :active="activeOverviewCard"
        @retry="fetchOverview"
        @select="selectOverviewCard"
      />

      <!-- Filter Row -->
      <ProductFilterBar
        v-model:search="searchQuery"
        v-model:view-mode="viewMode"
        v-model:is-zero="isZeroFilter"
        v-model:availability="availabilityFilter"
        v-model:no-image="noImageFilter"
        v-model:no-category="noCategoryFilter"
        v-model:no-warranty="noWarrantyFilter"
        v-model:on-sale="onSaleFilter"
        v-model:items-per-page="itemsPerPage"
        :has-active-filters="hasActiveFilters"
        :autofocus-search="!route.query.modal"
        @clear="clearAllFilters"
      >
        <template #category-filter>
          <ProductCategoryFilter
            ref="categoryFilterRef"
            v-model:search="categorySearchQuery"
            :selected-category-ids="selectedCategoryIds"
            :button-label="activeCategoriesButtonLabel"
            :categories="categoryPagination.items.value"
            :is-loading="categoryPagination.isLoading.value"
            :has-more="categoryPagination.hasMore.value"
            :is-fetching-next="categoryPagination.isFetchingNextPage.value"
            :error="categoryPagination.error.value"
            @open="onCategoryDropdownOpen"
            @toggle="toggleCategorySelection"
            @clear="clearCategorySelection"
            @load-more="categoryPagination.loadNextPage"
          />
        </template>

        <template #brand-filter>
          <ProductBrandFilter
            ref="brandFilterRef"
            v-model:search="brandSearchQuery"
            :selected-brand-ids="selectedBrandIds"
            button-label="Brands"
            :brands="brandPagination.items.value"
            :is-loading="brandPagination.isLoading.value"
            :has-more="brandPagination.hasMore.value"
            :is-fetching-next="brandPagination.isFetchingNextPage.value"
            :error="brandPagination.error.value"
            @open="onBrandDropdownOpen"
            @toggle="toggleBrandSelection"
            @clear="clearBrandSelection"
            @load-more="brandPagination.loadNextPage"
          />
        </template>
      </ProductFilterBar>

      <!-- Selected brand filters as removable chips -->
      <AdminActiveFilters :chips="brandFilterChips" @remove="removeBrandFilter" @clear="clearBrandSelection" />

      <!-- Error State Banner -->
      <div v-if="(viewMode === 'list' && fetchError) || (viewMode === 'grid' && gridError && gridProducts.length === 0)" class="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-between gap-4 text-xs font-medium text-destructive">
        <div class="flex items-center gap-2.5">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{{ viewMode === 'list' ? fetchError : gridError }}</span>
        </div>
        <button 
          type="button"
          @click="refreshActiveView"
          class="px-3 py-1.5 rounded-lg bg-destructive text-destructive-foreground font-bold hover:opacity-90 transition-opacity cursor-pointer shrink-0"
        >
          Retry
        </button>
      </div>

      <!-- Grid View -->
      <div v-if="viewMode === 'grid'" class="space-y-6">
        <ProductBulkBrandBar
          v-if="canEditProduct && selectedProductIds.length > 0"
          variant="card"
          :selected-count="selectedProductIds.length"
          @change-brand="openBulkBrand"
          :can-discount="canSetDiscount"
          @change-warranty="openBulkWarranty"
          @set-discount="openBulkDiscount('set')"
          @remove-discount="openBulkDiscount('remove')"
          @clear="clearProductSelection"
        />

        <!-- Initial loading state for Grid View -->
        <div v-if="isGridLoading && gridProducts.length === 0" class="h-64 flex flex-col items-center justify-center gap-3 bg-card border border-border rounded-2xl">
          <Loader2 class="w-8 h-8 animate-spin text-primary" />
          <p class="text-xs font-bold text-muted-foreground uppercase tracking-widest animate-pulse">Loading Products...</p>
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <ProductGridCard
            v-for="product in gridProducts"
            :key="product.id"
            :product="product"
            :image-url="getProductImageUrl(product)"
            :can-view="canViewProduct"
            :can-edit="canEditProduct"
            :can-delete="canDeleteProduct"
            :selectable="canEditProduct"
            :selected="selectedProductIds.includes(String(product.id))"
            @toggle-select="toggleProductSelection(product.id)"
            @image-error="handleImageError(product.id)"
            @view="modalState.openView(product.id)"
            @edit="modalState.openEdit(product.id)"
            @delete="modalState.openDelete(product.id)"
          />

          <!-- Empty State in Grid Mode -->
          <div v-if="gridProducts.length === 0" class="col-span-full py-16 text-center bg-card border border-border rounded-2xl">
            <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground">
              <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
                <Search class="w-7 h-7 text-muted-foreground" />
              </div>
              <div>
                <p class="font-display font-medium text-lg text-foreground">No Products Found</p>
                <p class="text-xs max-w-sm mx-auto mt-1">No items match your query or filter criteria. Try clearing search filters.</p>
              </div>
              <button
                v-if="hasActiveFilters"
                type="button"
                @click="clearAllFilters"
                class="px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        <!-- Infinite Scroll Sentinel for Grid Mode -->
        <UiInfiniteScroll
          :has-more="gridHasMore"
          :is-loading="isGridFetchingNext"
          :error="gridError"
          @load-more="loadGridNextPage"
          @retry="loadGridNextPage"
        />
      </div>

      <!-- Products Table (List View) -->
      <UiTable
        v-else-if="viewMode === 'list'"
        :columns="tableColumns"
        :data="productsList"
        :loading="isLoading"
        key-field="id"
        empty-text="No Products Found"
        empty-description="No items match your query or filter criteria. Try clearing search filters."
      >
      <template #header>
        <ProductBulkBrandBar
          v-if="canEditProduct && selectedProductIds.length > 0"
          variant="bar"
          :selected-count="selectedProductIds.length"
          @change-brand="openBulkBrand"
          :can-discount="canSetDiscount"
          @change-warranty="openBulkWarranty"
          @set-discount="openBulkDiscount('set')"
          @remove-discount="openBulkDiscount('remove')"
          @clear="clearProductSelection"
        />
      </template>

      <template #header-select>
        <div class="flex items-center justify-center" @click.stop>
          <input
            type="checkbox"
            :checked="isAllProductsSelected"
            :indeterminate="isSomeProductsSelected"
            class="w-4 h-4 rounded border-border text-primary focus:ring-primary/20 cursor-pointer accent-primary"
            aria-label="Select all products on this page"
            @change="toggleSelectAllProducts"
          />
        </div>
      </template>

      <template #cell-select="{ item: product }">
        <div class="flex items-center justify-center" @click.stop>
          <input
            type="checkbox"
            :checked="selectedProductIds.includes(String(product.id))"
            class="w-4 h-4 rounded border-border text-primary focus:ring-primary/20 cursor-pointer accent-primary"
            :aria-label="`Select ${decodeHtmlEntities(product.name)}`"
            @change="toggleProductSelection(product.id)"
          />
        </div>
      </template>

      <!-- Product Details Column -->
      <template #cell-name="{ item: product }">
        <ProductNameCell
          :product="product"
          :image-url="getProductImageUrl(product)"
          :can-view="canViewProduct"
          @image-error="handleImageError(product.id)"
          @view="modalState.openView(product.id)"
        />
      </template>

      <!-- SKU Column -->
      <template #cell-sku="{ item: product }">
        <span class="font-mono text-xs font-semibold text-muted-foreground">
          {{ product.sku }}
        </span>
      </template>

      <!-- Category Column -->
      <template #cell-category="{ item: product }">
        <ProductCategoryCell
          :product="product"
          :selected-category-ids="selectedCategoryIds"
          @filter="applyCategoryFilterFromTable"
        />
      </template>

      <!-- Price Column -->
      <template #cell-price="{ item: product }">
        <ProductPriceCell :product="product" />
      </template>

      <!-- Availability Column -->
      <template #cell-stock="{ item: product }">
        <ProductAvailabilityMenu
          v-if="canEditProduct"
          :product="product"
          :toggling="togglingAvailabilityId === product.id"
          @change="(flags) => changeAvailability(product, flags)"
        />
        <ProductStockCell v-else :product="product" />
      </template>

      <!-- Actions Column -->
      <template #cell-actions="{ item: product }">
        <ProductRowActions
          variant="row"
          :storefront-url="getStorefrontProductUrl(product)"
          :can-view="canViewProduct"
          :can-edit="canEditProduct"
          :can-delete="canDeleteProduct"
          @view="modalState.openView(product.id)"
          @edit="modalState.openEdit(product.id)"
          @delete="modalState.openDelete(product.id)"
        />
      </template>

      <!-- Pagination -->
      <template #footer>
        <UiPagination
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-count="totalCount"
          :items-per-page="itemsPerPage"
          item-label="products"
        />
      </template>
    </UiTable>

    <!-- Create / Edit Product Modal -->
    <ProductFormModal
      :is-open="modalState.isCreate.value || (modalState.isEdit.value && (!!modalState.activeEntity.value || modalState.isResolving.value))"
      :mode="modalState.isEdit.value ? 'edit' : 'create'"
      :product="selectedProduct"
      :is-resolving="modalState.isResolving.value"
      @close="modalState.closeModal"
      @saved="refreshActiveView"
    />

    <!-- MODAL: View Product Details -->
    <ProductDetailsModal
      :is-open="modalState.isView.value"
      :is-resolving="modalState.isResolving.value"
      :product="selectedProduct"
      :can-edit="canEditProduct"
      @close="modalState.closeModal"
      @edit="(id) => modalState.openEdit(id)"
    />

    <!-- Delete Confirmation Modal -->
    <ProductBulkBrandModal
      :is-open="isBulkBrandOpen"
      :selected-count="selectedProductIds.length"
      :preview="bulkBrandPreview"
      :is-previewing="isBulkBrandPreviewing"
      :is-applying="isBulkBrandApplying"
      :error="bulkBrandError"
      @close="closeBulkBrand"
      @choose="chooseBulkBrand"
      @back="bulkBrandPreview = null; bulkBrandError = null"
      @apply="applyBulkBrand"
    />

    <ProductBulkDiscountModal
      :is-open="isBulkDiscountOpen"
      :mode="bulkDiscountMode"
      :selected-count="selectedProductIds.length"
      :set-preview="bulkDiscountSetPreview"
      :remove-preview="bulkDiscountRemovePreview"
      :blocked="bulkDiscountBlocked"
      :is-previewing="isBulkDiscountPreviewing"
      :is-applying="isBulkDiscountApplying"
      :error="bulkDiscountError"
      @close="closeBulkDiscount"
      @preview="previewBulkDiscount"
      @back="bulkDiscountSetPreview = null; bulkDiscountBlocked = []; bulkDiscountError = null"
      @apply="applyBulkDiscount"
    />

    <ProductBulkWarrantyModal
      :is-open="isBulkWarrantyOpen"
      :selected-count="selectedProductIds.length"
      :preview="bulkWarrantyPreview"
      :is-previewing="isBulkWarrantyPreviewing"
      :is-applying="isBulkWarrantyApplying"
      :error="bulkWarrantyError"
      @close="closeBulkWarranty"
      @preview="previewBulkWarranty"
      @back="bulkWarrantyPreview = null; bulkWarrantyError = null"
      @apply="applyBulkWarranty"
    />

    <ProductDeleteModal
      :is-open="modalState.isDelete.value && (!!modalState.activeEntity.value || modalState.isResolving.value)"
      :product="modalState.activeEntity.value"
      :is-resolving="modalState.isResolving.value"
      :is-deleting="!!isDeleting"
      @close="modalState.closeModal()"
      @confirm="executeDeleteProduct"
    />


    </div>
  </NuxtLayout>
</template>
