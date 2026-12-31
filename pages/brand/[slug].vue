<!-- File: /pages/brand/[slug].vue -->
<script setup lang="ts">
import { ref, computed, reactive, watch, onMounted, nextTick, toRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  RefreshCw,
  ArrowLeft,
  Tag,
  AlertCircle,
  Search,
  Loader2,
  Edit2
} from 'lucide-vue-next';
import { refDebounced, useDebounceFn } from '@vueuse/core';
import { useProductService } from '@/composables/useProductService';
import { useBrandService } from '@/composables/useBrandService';
import { useAttributeService } from '@/composables/useAttributeService';
import { useAuthStore } from '@/stores/auth';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { useAnalytics } from '@/composables/useAnalytics';
import { cn, decodeHtmlEntities } from '@/utils';
import {
  parseAttributeSelections,
  mergeAttributeSelectionsIntoQuery,
  toggleAttributeSelection,
  countAttributeSelections,
  attributeSelectionsKey
} from '@/utils/attributeFilters';
import { PRODUCT_SORT_OPTIONS, DEFAULT_PRODUCT_SORT } from '@/utils/productSort';
import { flattenCategoryTree, categoryIndentClass } from '@/utils/categoryTree';
import { parseListingOrdering, parseListingPage } from '@/utils/listingQuery';
import { buildListingLocation } from '@/utils/listingLocation';
import type { Product, Brand, Category, AttributeFacet, AttributeSelections } from '@/types';
import CommerceProductCard from '@/components/commerce/ProductCard.vue';
import CommerceCategoryAttributeFilters from '@/components/commerce/CategoryAttributeFilters.vue';
import CommerceListingFilters from '@/components/commerce/ListingFilters.vue';
import CommerceListingSearch from '@/components/commerce/ListingSearch.vue';
import { availabilityListParams, type ProductAvailabilityFilter } from '@/utils/productAvailabilityFilter';
import CommerceListingToolbar from '@/components/commerce/ListingToolbar.vue';
import UiBreadcrumbs from '@/components/ui/UiBreadcrumbs.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiRichTextEditor from '@/components/ui/UiRichTextEditor.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import { metaDescription } from '@/utils/seoText';

const route = useRoute();
const router = useRouter();
const productService = useProductService();
const brandService = useBrandService();
const attributeService = useAttributeService();
const authStore = useAuthStore();
const { hasPermission } = useAdminPermissions();
const { toastSuccess, handleApiError } = useToast();

const brandSlug = computed(() => (route.params.slug as string) || '');

// Brand details fetched from GET /api/v1/brands/{brand-slug}/
const brandDetail = ref<Brand | null>(null);
const isBrandLoading = ref(true);
// Set when the lookup threw, so a failed request is never reported as "not found".
const brandLookupFailed = ref(false);
// The lookup finished and returned nothing: the slug is not a known brand.
const isBrandNotFound = computed(() => !isBrandLoading.value && !brandLookupFailed.value && !brandDetail.value);

const isOwnerOrStaff = computed(() => {
  if (!authStore.isLoggedIn || !authStore.user) return false;
  const roleUpper = (authStore.user.role || '').toString().trim().toUpperCase();
  if (roleUpper === 'OWNER' || roleUpper === 'STAFF') return true;
  if (Boolean(authStore.user.is_staff || authStore.user.is_superuser || authStore.user.is_superadmin)) return true;
  return false;
});

const canEditBrandFromStorefront = computed(() => {
  return isOwnerOrStaff.value && (hasPermission('store.change_brand') || hasPermission('change_brand') || hasPermission('brands.change_brand'));
});

// Inline editing state
const editingField = ref<'name' | 'description' | null>(null);
const isFieldSaving = ref<'name' | 'description' | null>(null);

const editNameValue = ref('');
const editDescValue = ref('');

const nameInputRef = ref<HTMLInputElement | null>(null);

const cleanHtmlForComparison = (html: string): string => {
  if (!html) return '';
  let cleaned = html
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();

  const emptyParagraphPattern = /^(<p>\s*(<br\s*\/?>)?\s*<\/p>|<br\s*\/?>|\s*)+$/gi;
  if (emptyParagraphPattern.test(cleaned)) {
    return '';
  }

  cleaned = cleaned
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();

  return cleaned;
};

const isHtmlEquivalent = (h1: string, h2: string): boolean => {
  return cleanHtmlForComparison(h1) === cleanHtmlForComparison(h2);
};

const isSaveConfirmOpen = ref(false);
const pendingSaveField = ref<string | null>(null);

const requestSave = (field: string) => {
  pendingSaveField.value = field;
  isSaveConfirmOpen.value = true;
};

const confirmSave = () => {
  if (pendingSaveField.value) {
    const field = pendingSaveField.value;
    pendingSaveField.value = null;
    isSaveConfirmOpen.value = false;
    saveField(field as any);
  }
};

const cancelSave = () => {
  pendingSaveField.value = null;
  isSaveConfirmOpen.value = false;
};

const startEditing = (field: 'name' | 'description') => {
  if (!canEditBrandFromStorefront.value) return;
  
  editingField.value = field;
  
  if (field === 'name') {
    editNameValue.value = brandDetail.value?.name || '';
    nextTick(() => {
      nameInputRef.value?.focus();
    });
  } else if (field === 'description') {
    editDescValue.value = brandDetail.value?.description || '';
  }
};

const cancelEditing = () => {
  editingField.value = null;
  isFieldSaving.value = null;
};

const saveField = async (field: 'name' | 'description') => {
  if (isFieldSaving.value === field) return; // Prevent duplicate submissions
  
  const targetBrand = brandDetail.value;
  if (!targetBrand) return;
  
  const targetIdentifier = targetBrand.id;
  if (!targetIdentifier) return;

  let hasChanged = false;
  const payload: any = {};

  if (field === 'name') {
    const newVal = editNameValue.value.trim();
    const oldVal = (targetBrand.name || '').trim();
    if (newVal && newVal !== oldVal) {
      payload.name = newVal;
      hasChanged = true;
    }
  } else if (field === 'description') {
    const newVal = editDescValue.value;
    const oldVal = targetBrand.description || '';
    if (!isHtmlEquivalent(newVal, oldVal)) {
      payload.description = newVal;
      hasChanged = true;
    }
  }

  if (!hasChanged) {
    editingField.value = null;
    return;
  }

  isFieldSaving.value = field;

  try {
    const updated = await brandService.updateBrand(String(targetIdentifier), payload);
    toastSuccess('Brand updated successfully.');
    
    if (brandDetail.value) {
      if (field === 'name') {
        brandDetail.value.name = updated.name;
      } else if (field === 'description') {
        brandDetail.value.description = updated.description;
      }
    }
    
    editingField.value = null;
  } catch (err: any) {
    handleApiError(err, 'Failed to update brand.');
  } finally {
    isFieldSaving.value = null;
  }
};

const handleFocusOut = (event: FocusEvent, field: 'description') => {
  const container = event.currentTarget as HTMLElement | null;
  const relatedTarget = event.relatedTarget as HTMLElement | null;
  
  if (container && relatedTarget && container.contains(relatedTarget)) {
    return;
  }
  
  requestSave(field);
};

// Formatted fallback title if brand object is loading
const brandTitle = computed(() => {
  if (brandDetail.value?.name) {
    return decodeHtmlEntities(brandDetail.value.name);
  }
  if (!brandSlug.value) return 'Brand Catalog';
  return brandSlug.value
    .replace(/-/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase());
});

const cleanShortDescription = computed(() => {
  const desc = brandDetail.value?.description || '';
  if (!desc) {
    return `Explore optimized enterprise-grade technology and premium ${brandTitle.value} options.`;
  }
  // Strip HTML tags for the short text introduction in header
  const stripped = desc.replace(/<[^>]*>/g, ' ')
                      .replace(/\s+/g, ' ')
                      .trim();
  if (stripped.length > 180) {
    return stripped.substring(0, 180) + '...';
  }
  return stripped;
});

const pageTitle = computed(() => (isBrandNotFound.value ? 'Brand not found' : `${brandTitle.value} Products`));
const pageDescription = computed(() => {
  if (isBrandNotFound.value) return 'This brand does not exist or is no longer available.';
  return metaDescription(
    brandDetail.value?.description,
    `Explore authentic ${brandTitle.value} products at Best Computer Hub. Official warranty, verified specifications, and competitive prices.`
  );
});

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  robots: computed(() => (isBrandNotFound.value ? 'noindex, follow' : undefined))
});
useHead({
  link: [{ rel: 'canonical', href: computed(() => `https://bestcomputerhub.com${route.path}`) }]
});

// Breadcrumbs setup
const breadcrumbs = computed(() => {
  return [
    { name: 'Home', url: '/' },
    { name: 'Products', url: '/products/' },
    { name: isBrandNotFound.value ? 'Brand not found' : brandTitle.value, url: `/brand/${brandSlug.value}/` }
  ];
});


// State for Products
const loadedProducts = ref<Product[]>([]);
const isProductsLoading = ref(true);
const isError = ref(false);
const errorMessage = ref('');
// URL is the source of truth on load: `ordering`, `page` and `attr_*`.
const currentPage = ref(parseListingPage(route.query));
const totalPages = ref(1);
const totalCount = ref(0);
const pageSize = ref(16);
const viewMode = ref<'grid' | 'list'>('grid');

const { trackViewItemList } = useAnalytics();
const listId = computed(() => `brand:${brandSlug.value}`);
watch(loadedProducts, (list) => trackViewItemList(listId.value, pageTitle.value, list), { immediate: true });

const filters = reactive({
  category: '' as string | number,
  minPrice: 0,
  maxPrice: 0,
  availability: 'all' as ProductAvailabilityFilter,
  sort: parseListingOrdering(route.query)
});

// The brand's real price range (GET /api/v1/brands/{id}/price-range/).
const minPriceLimit = ref(0);
const maxPriceLimit = ref(0);
const isResolvingBrand = ref(false);

const isPriceSliderDisabled = computed(() => {
  return minPriceLimit.value >= maxPriceLimit.value || (minPriceLimit.value === 0 && maxPriceLimit.value === 0);
});

const searchQuery = ref('');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const debouncedMinPrice = refDebounced(toRef(filters, 'minPrice'), 300);
const debouncedMaxPrice = refDebounced(toRef(filters, 'maxPrice'), 300);

// Categories that contain this brand's products (GET /api/v1/brands/{id}/categories/).
const brandCategories = ref<Category[]>([]);
const brandCategoryOptions = computed(() => flattenCategoryTree(brandCategories.value));
const isCategoriesLoading = ref(false);

// Attribute filters: URL `attr_<attribute>=<value>,<value>` is the source of truth on load.
const attributeSelections = ref<AttributeSelections>(parseAttributeSelections(route.query));
// Toggles are debounced (300ms); brand changes and resets apply immediately.
const appliedAttributeSelections = ref<AttributeSelections>(attributeSelections.value);
const applyAttributeSelections = useDebounceFn(() => {
  appliedAttributeSelections.value = attributeSelections.value;
}, 300);
watch(attributeSelections, () => applyAttributeSelections());
const attributeFacets = ref<AttributeFacet[]>([]);
const isFacetsLoading = ref(false);
const activeFilterCount = computed(() => countAttributeSelections(attributeSelections.value));
let lastFacetsKey = '';
let facetsRequestId = 0;

const fetchAttributeFacets = async () => {
  const brandId = brandDetail.value?.id;
  if (!brandId) {
    attributeFacets.value = [];
    lastFacetsKey = '';
    return;
  }
  const key = JSON.stringify({
    b: brandId,
    c: filters.category !== '' ? filters.category : undefined,
    q: debouncedSearchQuery.value || undefined,
    a: attributeSelectionsKey(appliedAttributeSelections.value)
  });
  if (key === lastFacetsKey) return;
  lastFacetsKey = key;
  const requestId = ++facetsRequestId;
  isFacetsLoading.value = true;
  try {
    const facets = await attributeService.getAttributeFacets({
      brands: brandId,
      categories: filters.category !== '' ? filters.category : undefined,
      search: debouncedSearchQuery.value || undefined,
      attributes: appliedAttributeSelections.value
    });
    if (requestId === facetsRequestId) attributeFacets.value = facets;
  } catch {
    // Filters are auxiliary: keep the product grid usable and retry on the next change.
    if (requestId === facetsRequestId) {
      attributeFacets.value = [];
      lastFacetsKey = '';
    }
  } finally {
    if (requestId === facetsRequestId) isFacetsLoading.value = false;
  }
};

const handleAttributeToggle = (attributeSlug: string, valueSlug: string) => {
  attributeSelections.value = toggleAttributeSelection(attributeSelections.value, attributeSlug, valueSlug);
};

const clearAttributeFilters = () => {
  attributeSelections.value = {};
};

// Fetch Brand Details (GET /api/v1/brands/{brand-slug}/)
const fetchBrandDetails = async () => {
  if (!brandSlug.value) return;
  brandDetail.value = null; // Clear stale state to prevent using old brand ID during transition
  isBrandLoading.value = true;
  brandLookupFailed.value = false;
  try {
    const data = await brandService.getBrandDetails(brandSlug.value);
    brandDetail.value = data;
  } catch (err: unknown) {
    console.warn('Could not fetch brand details via slug endpoint:', err);
    brandDetail.value = null;
    brandLookupFailed.value = true;
  } finally {
    isBrandLoading.value = false;
  }
};

const fetchBrandCategories = async () => {
  if (!brandDetail.value?.id) {
    brandCategories.value = [];
    return;
  }
  isCategoriesLoading.value = true;
  try {
    const list = await brandService.getCategoriesByBrand(brandDetail.value.id);
    brandCategories.value = Array.isArray(list) ? list : [];
  } catch {
    brandCategories.value = [];
  } finally {
    isCategoriesLoading.value = false;
  }
};

const fetchBrandPriceRange = async () => {
  if (!brandDetail.value?.id) {
    minPriceLimit.value = 0;
    maxPriceLimit.value = 0;
    filters.minPrice = 0;
    filters.maxPrice = 0;
    return;
  }
  try {
    const range = await brandService.getBrandPriceRange(brandDetail.value.id);
    if (range && (range.min_price !== null || range.max_price !== null)) {
      minPriceLimit.value = range.min_price !== null ? Math.floor(Number(range.min_price)) : 0;
      maxPriceLimit.value = range.max_price !== null ? Math.ceil(Number(range.max_price)) : 0;
    } else {
      minPriceLimit.value = 0;
      maxPriceLimit.value = 0;
    }
  } catch (e) {
    console.error('Failed to load brand price range:', e);
    minPriceLimit.value = 0;
    maxPriceLimit.value = 0;
  }
  filters.minPrice = minPriceLimit.value;
  filters.maxPrice = maxPriceLimit.value;
};

let lastFetchedParams = '';

// Fetch Products belonging to the Brand (GET /api/v1/products/?brands={brand-id})
const fetchBrandProducts = async () => {
  if (!brandDetail.value?.id) return;

  const brandIdentifier = String(brandDetail.value.id);
  const maxPrice = Number(filters.maxPrice);
  const minPriceParam = (!isPriceSliderDisabled.value && filters.minPrice > minPriceLimit.value) ? filters.minPrice : undefined;
  const maxPriceParam = (!isPriceSliderDisabled.value && maxPrice < maxPriceLimit.value) ? maxPrice : undefined;

  const currentParams = JSON.stringify({
    brand: brandIdentifier,
    c: filters.category !== '' ? filters.category : undefined,
    q: debouncedSearchQuery.value || undefined,
    min: minPriceParam,
    max: maxPriceParam,
    av: filters.availability,
    s: filters.sort,
    a: attributeSelectionsKey(appliedAttributeSelections.value),
    p: currentPage.value,
    ps: pageSize.value
  });
  if (currentParams === lastFetchedParams) return;
  lastFetchedParams = currentParams;

  isProductsLoading.value = true;
  isError.value = false;
  errorMessage.value = '';

  try {
    const response = await productService.getProductsList({
      brands: brandIdentifier,
      categories: filters.category !== '' ? filters.category : undefined,
      query: debouncedSearchQuery.value || undefined,
      minPrice: minPriceParam,
      maxPrice: maxPriceParam,
      ...availabilityListParams(filters.availability),
      ordering: filters.sort,
      sort: filters.sort,
      attributes: appliedAttributeSelections.value,
      page: currentPage.value,
      page_size: pageSize.value
    });

    loadedProducts.value = response.results;
    totalCount.value = response.count;
    totalPages.value = response.pages;
  } catch (err: unknown) {
    lastFetchedParams = '';
    isError.value = true;
    errorMessage.value = (err instanceof Error && err.message) || 'Failed to load brand products from catalog.';

    // Fallback sync query in mock mode
    try {
      const fallback = productService.getProducts({
        brand: brandIdentifier,
        category: filters.category !== '' ? String(filters.category) : undefined,
        query: debouncedSearchQuery.value,
        minPrice: minPriceParam,
        maxPrice: maxPriceParam,
        sort: filters.sort
      });
      loadedProducts.value = fallback;
      totalCount.value = fallback.length;
      totalPages.value = Math.ceil(fallback.length / pageSize.value) || 1;
      isError.value = false;
    } catch {
      loadedProducts.value = [];
      totalCount.value = 0;
      totalPages.value = 1;
    }
  } finally {
    isProductsLoading.value = false;
  }
};

const retryFetchProducts = () => {
  lastFetchedParams = '';
  fetchBrandProducts();
};

// Once the brand is resolved, load its price range, categories, products and facets.
watch(() => brandDetail.value?.id, async (newId) => {
  if (!newId) return;
  lastFetchedParams = '';
  lastFacetsKey = '';
  isResolvingBrand.value = true;
  filters.category = '';
  filters.availability = 'all';
  await Promise.all([fetchBrandCategories(), fetchBrandPriceRange()]);
  fetchBrandProducts();
  fetchAttributeFacets();
  // The price range was just written to filters.minPrice/maxPrice; their 300ms
  // debounce would otherwise fire the filters watcher below as a user change and
  // reset the page read from the URL. Hold the guard past that window.
  setTimeout(() => { isResolvingBrand.value = false; }, 350);
}, { immediate: true });

watch(
  [
    debouncedSearchQuery,
    () => filters.category,
    () => filters.availability,
    debouncedMinPrice,
    debouncedMaxPrice,
    () => filters.sort,
    pageSize,
    () => attributeSelectionsKey(appliedAttributeSelections.value)
  ],
  () => {
    if (isResolvingBrand.value) return;
    currentPage.value = 1;
    const { page: _droppedPage, ...queryWithoutPage } = route.query;
    router.replace(buildListingLocation(
      route.path,
      mergeAttributeSelectionsIntoQuery(
        { ...queryWithoutPage, ordering: filters.sort },
        appliedAttributeSelections.value
      ) as typeof route.query,
      route.hash
    ));
    fetchBrandProducts();
    fetchAttributeFacets();
  }
);

const handlePageChange = (newPage: number) => {
  if (newPage < 1 || newPage > totalPages.value || newPage === currentPage.value) return;
  currentPage.value = newPage;
  const query: Record<string, unknown> = { ...route.query };
  if (newPage > 1) query.page = String(newPage);
  else delete query.page;
  router.replace(buildListingLocation(route.path, query as typeof route.query, route.hash));
  fetchBrandProducts();
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 300, behavior: 'smooth' });
  }
};

const resetFilters = () => {
  filters.category = '';
  filters.minPrice = minPriceLimit.value;
  filters.maxPrice = maxPriceLimit.value;
  filters.availability = 'all';
  filters.sort = DEFAULT_PRODUCT_SORT;
  searchQuery.value = '';
  attributeSelections.value = {};
};

const loadBrandData = async () => {
  await fetchBrandDetails();
  if (!brandDetail.value?.id) {
    // Unknown brand: nothing to list, but never leave the skeleton up.
    isProductsLoading.value = false;
  }
};

// A different brand reuses this page: drop the previous brand's selections.
watch(
  () => route.params.slug,
  () => {
    currentPage.value = 1;
    isProductsLoading.value = true;
    searchQuery.value = '';
    attributeSelections.value = {};
    appliedAttributeSelections.value = {};
    brandCategories.value = [];
    attributeFacets.value = [];
    loadBrandData();
  }
);

onMounted(() => {
  loadBrandData();
});
</script>

<template>
  <div class="min-h-screen pb-2 bg-background">
    <!-- Breadcrumbs & Brand Header -->
    <div class="bg-card border-b py-6 transition-all duration-300">
      <div class="container mx-auto px-4">
        <!-- Breadcrumbs Navigation -->
        <UiBreadcrumbs class="mb-2 sm:mb-2.5" :items="breadcrumbs" />

        <!-- Brand Title & Info -->
        <div class="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          <div class="min-w-0 flex-1 flex items-start gap-4">
            <!-- Brand Logo when available -->
            <div
              v-if="brandDetail?.logo"
              class="w-16 h-16 rounded-2xl bg-background p-2 border border-border/80 shadow-sm flex items-center justify-center shrink-0 overflow-hidden"
            >
              <img
                :src="brandDetail.logo"
                :alt="brandTitle"
                class="w-full h-full object-contain"
              />
            </div>
            <div v-else class="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
              <Tag class="w-7 h-7" />
            </div>

            <div class="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
              <!-- Brand Name Heading / Editor -->
              <div class="relative group/edit">
                <template v-if="editingField === 'name'">
                  <div class="flex items-center gap-2">
                    <input
                      v-model="editNameValue"
                      ref="nameInputRef"
                      type="text"
                      @blur="requestSave('name')"
                      @keydown.enter="saveField('name')"
                      @keydown.esc="cancelEditing"
                      :disabled="isFieldSaving === 'name'"
                      class="text-2xl sm:text-[26px] font-display font-bold tracking-tight text-foreground transition-all bg-background border border-input rounded-xl px-3 py-1.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                    />
                    <div v-if="isFieldSaving === 'name'" class="shrink-0">
                      <Loader2 class="w-5 h-5 animate-spin text-primary" />
                    </div>
                  </div>
                </template>
                <template v-else>
                  <h1 class="text-2xl sm:text-[26px] font-display font-bold tracking-tight text-foreground transition-all flex items-center gap-2.5">
                    <span>{{ isBrandNotFound ? 'Brand not found' : brandTitle }}</span>
                    <button
                      v-if="canEditBrandFromStorefront && !isBrandNotFound"
                      @click="startEditing('name')"
                      class="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
                      title="Edit Brand Name"
                      aria-label="Edit Brand Name"
                    >
                      <Edit2 class="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </h1>
                </template>
              </div>

              <p class="w-full text-muted-foreground text-sm text-[14px] leading-relaxed break-words">
                {{ isBrandNotFound ? 'This brand does not exist or is no longer available.' : cleanShortDescription }}
              </p>

              <!-- Inactive Status Notice -->
              <div v-if="brandDetail && brandDetail.is_active === false" class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-medium">
                <AlertCircle class="w-4 h-4 shrink-0" />
                <span>This brand is currently marked as inactive in the catalog system.</span>
              </div>
            </div>
          </div>

          <div class="shrink-0 flex items-center">
            <NuxtLink
              to="/products/"
              class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground border border-border/60 hover:bg-muted/50 transition-colors shadow-sm whitespace-nowrap"
            >
              <ArrowLeft class="w-3.5 h-3.5" />
              All Products
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Section -->
    <div v-if="!isBrandNotFound" class="container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8 pb-6">
      <div class="flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
        <!-- Sidebar Filters -->
        <CommerceListingFilters
          :max-price="filters.maxPrice"
          v-model:availability="filters.availability"
          :min-price-limit="minPriceLimit"
          :max-price-limit="maxPriceLimit"
          :price-slider-disabled="isPriceSliderDisabled"
          :active-filter-count="activeFilterCount + (filters.availability !== 'all' ? 1 : 0)"
          panel-id="brand-filter-panel"
          @update:max-price="filters.maxPrice = Number($event)"
          @reset="resetFilters"
        >
          <template #extra>
            <!-- Categories containing this brand's products -->
            <div class="space-y-3">
              <h4 class="text-base font-semibold tracking-tight text-foreground">Categories</h4>

              <!-- Loading State -->
              <div v-if="isCategoriesLoading" class="space-y-2 py-1">
                <div v-for="i in 4" :key="i" class="flex items-center gap-3 animate-pulse">
                  <div class="w-4 h-4 rounded-full bg-muted"></div>
                  <div class="h-3.5 bg-muted rounded w-24"></div>
                </div>
              </div>

              <!-- Dynamic Categories List -->
              <div v-else-if="brandCategoryOptions.length > 0" class="space-y-2">
                <label
                  v-for="{ category: cat, depth } in brandCategoryOptions"
                  :key="cat.id || cat.slug || cat.name"
                  :class="cn('flex items-center gap-3 cursor-pointer group/label', categoryIndentClass(depth))"
                >
                  <input
                    type="radio"
                    name="category_filter"
                    :value="cat.id"
                    v-model="filters.category"
                    class="w-4 h-4 rounded-full border-muted text-primary focus:ring-primary"
                  />
                  <span class="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover/label:text-foreground transition-colors">
                    {{ decodeHtmlEntities(cat.name) }}
                  </span>
                </label>
                <label class="flex items-center gap-3 cursor-pointer group/label">
                  <input
                    type="radio"
                    name="category_filter"
                    value=""
                    v-model="filters.category"
                    class="w-4 h-4 rounded-full border-muted text-primary focus:ring-primary"
                  />
                  <span class="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover/label:text-foreground transition-colors">
                    All Categories
                  </span>
                </label>
              </div>

              <!-- Empty State -->
              <div v-else class="text-sm text-muted-foreground py-1">
                No category filters for this brand.
              </div>
            </div>
          </template>

          <template #attributes>
            <!-- Attribute Filters (backend facets) -->
            <CommerceCategoryAttributeFilters
              :facets="attributeFacets"
              :selections="attributeSelections"
              :loading="isFacetsLoading"
              @toggle="handleAttributeToggle"
              @clear="clearAttributeFilters"
            />
          </template>
        </CommerceListingFilters>

        <!-- Product Grid Area -->
        <div class="flex-1 min-w-0 w-full space-y-8">
          <!-- Product Toolbar Area -->
          <CommerceListingToolbar
            v-model:page-size="pageSize"
            v-model:sort="filters.sort"
            v-model:view-mode="viewMode"
            :sort-options="PRODUCT_SORT_OPTIONS"
            show-view-toggle
          >
            <template #search>
              <CommerceListingSearch v-model="searchQuery" placeholder="Search this brand..." label="Search this brand" />
            </template>
          </CommerceListingToolbar>

          <!-- Grid of Products / Skeletons -->
          <div
            v-if="isProductsLoading"
            :class="cn(
              'grid gap-3 sm:gap-6',
              viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'
            )"
          >
            <div v-for="i in 10" :key="i" class="bg-card rounded-2xl border p-3 sm:p-6 space-y-4 animate-pulse">
              <div class="aspect-video bg-muted rounded-xl w-full"></div>
              <div class="space-y-2">
                <div class="h-4 bg-muted rounded w-1/3"></div>
                <div class="h-6 bg-muted rounded w-3/4"></div>
              </div>
              <div class="flex items-center justify-between pt-4">
                <div class="h-6 bg-muted rounded w-1/4"></div>
                <div class="h-8 bg-muted rounded-full w-1/4"></div>
              </div>
            </div>
          </div>

          <!-- Error State -->
          <div v-else-if="isError" class="p-8 sm:p-12 text-center bg-card border rounded-3xl max-w-lg mx-auto space-y-4 my-8 shadow-sm">
            <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
              <RefreshCw class="w-6 h-6 animate-spin" />
            </div>
            <h2 class="text-2xl font-bold font-display text-foreground">Unable to Load Products</h2>
            <p class="text-xs text-muted-foreground leading-relaxed">{{ errorMessage }}</p>
            <button
              @click="retryFetchProducts"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
            >
              <RefreshCw class="w-4 h-4" /> Try Again
            </button>
          </div>

          <!-- Products Listing Render -->
          <div v-else-if="loadedProducts.length > 0">
            <div
              :class="cn(
                'grid gap-3 sm:gap-6',
                viewMode === 'grid' ? 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1'
              )"
            >
              <CommerceProductCard
                v-for="(product, index) in loadedProducts"
                :key="product.id"
                :product="product"
                :show-description="true"
                :list-id="listId"
                :list-name="pageTitle"
                :list-index="index"
              />
            </div>

            <!-- Modern Paginated Controls using UiPagination -->
            <UiPagination
              v-if="totalPages > 1"
              :current-page="currentPage"
              @update:current-page="handlePageChange"
              :total-pages="totalPages"
              :total-count="totalCount"
              :items-per-page="pageSize"
              variant="card"
              class="mt-8 py-3 sm:py-4 px-5 sm:px-6"
            />
          </div>

          <!-- Empty State -->
          <div v-else class="py-24 flex flex-col items-center justify-center text-center space-y-6 bg-card border border-dashed rounded-2xl p-12 max-w-2xl mx-auto">
            <div class="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
              <Search class="w-6 h-6 text-muted-foreground animate-pulse" />
            </div>
            <div class="space-y-2">
              <h3 class="text-xl font-bold tracking-tight text-foreground">No matches found</h3>
              <p class="text-muted-foreground max-w-sm text-sm">
                Try loosening your limits or searching a different term inside this brand workspace.
              </p>
            </div>
            <UiButton variant="outline" @click="resetFilters">Clear All Filters</UiButton>
          </div>

          <!-- Bottom Rich Brand Details Section -->
          <div
            v-if="canEditBrandFromStorefront || (brandDetail?.description && (brandDetail.description.includes('<') || brandDetail.description.length > 200))"
            class="bg-card border border-border/80 rounded-2xl p-6 space-y-4 shadow-2xs"
          >
            <div class="flex items-center justify-between border-b pb-4">
              <h2 class="text-2xl font-display font-bold tracking-tight text-foreground">
                Detailed Guide to {{ brandDetail?.name || 'this Brand' }}
              </h2>

              <div v-if="canEditBrandFromStorefront" class="shrink-0">
                <button
                  v-if="editingField !== 'description'"
                  @click="startEditing('description')"
                  class="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                  title="Edit Description"
                >
                  <Edit2 class="w-3.5 h-3.5" />
                  <span>Edit Description</span>
                </button>
                <div v-else-if="isFieldSaving === 'description'" class="flex items-center gap-1.5 text-xs text-amber-500 font-bold uppercase tracking-wider">
                  <Loader2 class="w-3.5 h-3.5 animate-spin" /> Saving...
                </div>
              </div>
            </div>

            <div v-if="editingField === 'description'">
              <div @focusout="handleFocusOut($event, 'description')" class="w-full">
                <UiRichTextEditor
                  v-model="editDescValue"
                  min-height="min-h-[220px]"
                  :disabled="isFieldSaving === 'description'"
                  placeholder="Enter brand detailed description..."
                />
              </div>
            </div>
            <div v-else>
              <div
                v-if="brandDetail?.description"
                class="prose prose-slate dark:prose-invert max-w-none"
                v-html="brandDetail.description"
              />
              <p v-else class="text-sm text-muted-foreground italic">
                No detailed description available. Click "Edit Description" to add one.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Save Confirmation Modal -->
    <UiAdminModal
      :is-open="isSaveConfirmOpen"
      max-width="max-w-md"
      :show-close-button="false"
      @close="cancelSave"
    >
      <div class="p-6 space-y-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Edit2 class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-base font-bold text-foreground">Confirm Save Changes</h3>
            <p class="text-xs text-muted-foreground mt-0.5">Are you sure you want to save your edits to this field?</p>
          </div>
        </div>
        <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
          <button 
            type="button" 
            @click="cancelSave" 
            class="h-9 px-4 bg-muted hover:bg-muted/80 text-foreground rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Cancel & Continue Editing
          </button>
          <button 
            type="button" 
            @click="confirmSave" 
            class="h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Confirm & Save
          </button>
        </div>
      </div>
    </UiAdminModal>
  </div>
</template>
