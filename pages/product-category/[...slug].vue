<!-- File: /pages/product-category/[...slug].vue -->
<script setup lang="ts">
import { decodeHtmlEntities } from '@/utils';
import { ref, computed, reactive, onMounted, watch, nextTick, toRef, defineAsyncComponent } from 'vue';
import { SlidersHorizontal, Search, ChevronRight, ChevronDown, Home, ArrowLeft, Menu, Loader2, Edit2, Save, Plus } from 'lucide-vue-next';
import { useRoute, useRouter } from 'vue-router';
import { refDebounced, useDebounceFn } from '@vueuse/core';
import { useProductService } from '@/composables/useProductService';
import { useCategoryService } from '@/composables/useCategoryService';
import { useBrandService } from '@/composables/useBrandService';
import { useAttributeService } from '@/composables/useAttributeService';
import { useAuthStore } from '@/stores/auth';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import { useAnalytics } from '@/composables/useAnalytics';
import { cn } from '@/utils';
import {
  parseAttributeSelections,
  mergeAttributeSelectionsIntoQuery,
  toggleAttributeSelection,
  countAttributeSelections,
  attributeSelectionsKey
} from '@/utils/attributeFilters';
import type { Category, Product, Brand, CategoryPathItem, AttributeFacet, AttributeSelections } from '@/types';
import UiPagination from '@/components/ui/UiPagination.vue';
import CommerceProductCard from '@/components/commerce/ProductCard.vue';
import CommerceCategoryAttributeFilters from '@/components/commerce/CategoryAttributeFilters.vue';
import UiBreadcrumbs from '@/components/ui/UiBreadcrumbs.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiRichTextEditor from '@/components/ui/UiRichTextEditor.vue';
import { metaDescription } from '@/utils/seoText';

const route = useRoute();
const router = useRouter();
const productService = useProductService();
const categoryService = useCategoryService();
const brandService = useBrandService();
const attributeService = useAttributeService();
const authStore = useAuthStore();
const { hasPermission, canEditInModule, canCreateInModule } = useAdminPermissions();
const { toastSuccess, handleApiError } = useToast();

const isOwnerOrStaff = computed(() => {
  if (!authStore.isLoggedIn || !authStore.user) return false;
  const roleUpper = (authStore.user.role || '').toString().trim().toUpperCase();
  if (roleUpper === 'OWNER' || roleUpper === 'STAFF') return true;
  if (Boolean(authStore.user.is_staff || authStore.user.is_superuser || authStore.user.is_superadmin)) return true;
  return false;
});

const canEditCategoryFromStorefront = computed(() => {
  if (!isOwnerOrStaff.value) return false;
  return (
    hasPermission(['store.change_category', 'change_category', 'categories.change_category', 'category_api.change_category']) ||
    canEditInModule('categories') ||
    canEditInModule('/admin/categories')
  );
});

// Add a product from this category page. Same rule as the admin Products
// page's "Add Product" (`product_api.add_product`), limited to Owner/Staff
// like the other storefront admin actions here. The backend create endpoint
// remains the enforcement boundary; this only decides what is shown.
const canAddProductFromStorefront = computed(() => {
  if (!isOwnerOrStaff.value) return false;
  return hasPermission('product_api.add_product') || canCreateInModule('/admin/products');
});

// The admin product form is loaded only once an authorised user opens it,
// so ordinary visitors never download it.
const ProductFormModal = defineAsyncComponent(
  () => import('@/features/admin/products/components/ProductFormModal.vue')
);
const isAddProductOpen = ref(false);
const hasOpenedAddProduct = ref(false);

const openAddProduct = () => {
  if (!canAddProductFromStorefront.value || !activeCategory.value?.id) return;
  hasOpenedAddProduct.value = true;
  isAddProductOpen.value = true;
};

const addProductInitialCategories = computed(() => {
  const current = activeCategory.value;
  return current?.id ? [{ id: current.id, name: decodeHtmlEntities(current.name || '') }] : [];
});

// Inline editing state
const editingField = ref<'name' | 'short_description_title' | 'short_description' | 'description' | null>(null);
const isFieldSaving = ref<'name' | 'short_description_title' | 'short_description' | 'description' | null>(null);

const editNameValue = ref('');
const editShortDescTitleValue = ref('');
const editShortDescValue = ref('');
const editDescValue = ref('');

const nameInputRef = ref<HTMLInputElement | null>(null);
const shortDescTitleInputRef = ref<HTMLInputElement | null>(null);
const shortDescInputRef = ref<HTMLTextAreaElement | null>(null);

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

const startEditing = (field: 'name' | 'short_description_title' | 'short_description' | 'description') => {
  if (!canEditCategoryFromStorefront.value) return;
  
  editingField.value = field;
  
  if (field === 'name') {
    editNameValue.value = activeCategory.value?.name || '';
    nextTick(() => {
      nameInputRef.value?.focus();
    });
  } else if (field === 'short_description_title') {
    editShortDescTitleValue.value = activeCategory.value?.short_description_title || '';
    nextTick(() => {
      shortDescTitleInputRef.value?.focus();
    });
  } else if (field === 'short_description') {
    editShortDescValue.value = activeCategory.value?.short_description || '';
    nextTick(() => {
      shortDescInputRef.value?.focus();
    });
  } else if (field === 'description') {
    editDescValue.value = activeCategory.value?.description || '';
  }
};

const cancelEditing = () => {
  editingField.value = null;
  isFieldSaving.value = null;
};

const saveField = async (field: 'name' | 'short_description_title' | 'short_description' | 'description') => {
  if (isFieldSaving.value === field) return; // Prevent duplicate submissions
  
  const targetCategory = activeCategory.value;
  if (!targetCategory) return;
  
  const targetIdentifier = targetCategory.id;
  if (!targetIdentifier) return;

  let hasChanged = false;
  const payload: any = {};

  if (field === 'name') {
    const newVal = editNameValue.value.trim();
    const oldVal = (targetCategory.name || '').trim();
    if (newVal && newVal !== oldVal) {
      payload.name = newVal;
      hasChanged = true;
    }
  } else if (field === 'short_description_title') {
    const newVal = editShortDescTitleValue.value.trim();
    const oldVal = (targetCategory.short_description_title || '').trim();
    if (newVal !== oldVal) {
      payload.short_description_title = newVal;
      hasChanged = true;
    }
  } else if (field === 'short_description') {
    const newVal = editShortDescValue.value.trim();
    const oldVal = (targetCategory.short_description || '').trim();
    if (newVal !== oldVal) {
      payload.short_description = newVal;
      hasChanged = true;
    }
  } else if (field === 'description') {
    const newVal = editDescValue.value;
    const oldVal = targetCategory.description || '';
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
    const updated = await categoryService.updateCategory(String(targetIdentifier), payload);
    toastSuccess('Category updated successfully.');
    
    if (activeCategory.value) {
      if (field === 'name') {
        activeCategory.value.name = updated.name;
      } else if (field === 'short_description_title') {
        activeCategory.value.short_description_title = updated.short_description_title;
      } else if (field === 'short_description') {
        activeCategory.value.short_description = updated.short_description;
      } else if (field === 'description') {
        activeCategory.value.description = updated.description;
      }
    }
    
    // Update in allCategoriesList if present
    const idx = allCategoriesList.value.findIndex(c => c.id === targetIdentifier);
    if (idx !== -1) {
      const catToUpdate = allCategoriesList.value[idx];
      if (catToUpdate) {
        if (field === 'name') {
          catToUpdate.name = updated.name;
        } else if (field === 'short_description_title') {
          catToUpdate.short_description_title = updated.short_description_title;
        } else if (field === 'short_description') {
          catToUpdate.short_description = updated.short_description;
        } else if (field === 'description') {
          catToUpdate.description = updated.description;
        }
      }
    }

    editingField.value = null;
  } catch (err: any) {
    handleApiError(err, 'Failed to update category.');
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

const canRemoveFromMenu = computed(() => {
  if (!isOwnerOrStaff.value) return false;
  if (!hasPermission(['category_api.remove_category_from_menu', 'remove_category_from_menu', 'category_api.change_category', 'change_category'])) return false;
  const isCurrentlyMenu = activeCategory.value?.show_in_menu === true || activeCategory.value?.is_menu === true;
  return isCurrentlyMenu;
});

const isRemovingFromMenu = ref(false);

const handleRemoveFromMenu = async () => {
  if (!activeCategory.value?.slug || isRemovingFromMenu.value || !canRemoveFromMenu.value) return;

  isRemovingFromMenu.value = true;
  const targetCat = activeCategory.value;
  try {
    const updatedCategory = await categoryService.removeFromMenu(targetCat.slug);
    toastSuccess(`Category [${targetCat.name}] removed from menu.`);

    if (activeCategory.value) {
      activeCategory.value = {
        ...activeCategory.value,
        ...updatedCategory,
        show_in_menu: false,
        is_menu: false
      };
    }

    const idx = allCategoriesList.value.findIndex(c => c.id === targetCat.id || c.slug === targetCat.slug);
    if (idx !== -1) {
      allCategoriesList.value[idx] = {
        ...allCategoriesList.value[idx],
        ...updatedCategory,
        show_in_menu: false,
        is_menu: false
      };
    }
  } catch (err: any) {
    handleApiError(err, 'Failed to remove category from menu.');
  } finally {
    isRemovingFromMenu.value = false;
  }
};

const slugs = computed(() => {
  const s = route.params.slug;
  if (!s) return [];
  const raw = Array.isArray(s) ? s : [s];
  return raw.map(segment => (typeof segment === 'string' ? segment.trim() : '')).filter(Boolean);
});

const categorySlug = computed(() => {
  const arr = slugs.value;
  return arr.length ? arr[arr.length - 1] : '';
});

const allCategoriesList = ref<Category[]>([]);
const isPageLoading = ref(true);

let taxonomyPromise: Promise<Category[]> | null = null;
let hasAttemptedTaxonomyLoad = false;

const loadAllCategories = async (): Promise<Category[]> => {
  if (allCategoriesList.value.length > 0) {
    return allCategoriesList.value;
  }
  if (taxonomyPromise) {
    return taxonomyPromise;
  }

  isPageLoading.value = true;
  hasAttemptedTaxonomyLoad = true;

  taxonomyPromise = (async () => {
    try {
      const listResponse = await categoryService.getCategoriesList({ page_size: 200 });
      if (listResponse && listResponse.results && listResponse.results.length) {
        allCategoriesList.value = listResponse.results;
      } else {
        allCategoriesList.value = productService.getCategories();
      }
    } catch {
      allCategoriesList.value = productService.getCategories();
    } finally {
      isPageLoading.value = false;
      taxonomyPromise = null;
    }
    return allCategoriesList.value;
  })();

  return taxonomyPromise;
};

const activeCategory = ref<Category | null>(null);
const activeCategoryPath = ref<CategoryPathItem[]>([]);
const subcategories = ref<Category[]>([]);
const isSubcategoriesLoading = ref(false);
const selectedSubcategoryId = ref<string | number | null>(null);
let currentSubcategoriesFetchId: string | number | null = null;

const pageTitle = computed(() => {
  if (activeCategory.value?.name) {
    return decodeHtmlEntities(activeCategory.value.name);
  }
  return categorySlug.value ? categorySlug.value.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'Products';
});

const pageDescription = computed(() => {
  return metaDescription(
    activeCategory.value?.description,
    `Explore top quality ${pageTitle.value} at Best Computer Hub in Bangladesh. Authentic products with reliable warranty and fast shipping.`
  );
});

// Attribute-filtered views (`?attr_*=`) are faceted duplicates of the category:
// keep them out of the index while letting crawlers follow product links.
const hasAttributeFilterInUrl = computed(() => Object.keys(route.query).some((key) => key.startsWith('attr_')));

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  robots: computed(() => (hasAttributeFilterInUrl.value ? 'noindex, follow' : undefined))
});
useHead({
  link: [{ rel: 'canonical', href: computed(() => `https://bestcomputerhub.com${route.path}`) }]
});

const resolveCategory = async () => {
  // Prevent category resolution when navigating to other routes (e.g. product details)
  if (!route.path.startsWith('/product-category/')) {
    return;
  }
  const targetSlug = categorySlug.value ? categorySlug.value.toLowerCase() : '';
  if (!targetSlug) {
    activeCategory.value = null;
    activeCategoryPath.value = [];
    subcategories.value = [];
    return;
  }

  // If navigating to a different category slug, reset subcategories to prevent showing stale chips
  if (activeCategory.value && activeCategory.value.slug?.toLowerCase() !== targetSlug) {
    activeCategoryPath.value = [];
    subcategories.value = [];
  }

  // Ensure category taxonomy is loaded before resolving to prevent race conditions and duplicate API requests
  if (allCategoriesList.value.length === 0 && !hasAttemptedTaxonomyLoad) {
    await loadAllCategories();
  } else if (taxonomyPromise) {
    await taxonomyPromise;
  }

  // Guard against route navigation during taxonomy fetch
  const currentSlugAfterTaxonomy = (categorySlug.value || '').toLowerCase();
  if (currentSlugAfterTaxonomy !== targetSlug || !route.path.startsWith('/product-category/')) {
    return;
  }

  // Try to resolve using the leaf category slug through getCategoryPath first
  try {
    const pathItems = await categoryService.getCategoryPath(targetSlug);
    if (pathItems && pathItems.length > 0) {
      activeCategoryPath.value = pathItems;
      const leafItem = pathItems[pathItems.length - 1];
      if (leafItem && leafItem.id !== undefined && leafItem.id !== null) {
        // Fetch full details using the resolved authoritative numeric ID
        const detail = await categoryService.getCategoryDetails(String(leafItem.id));
        
        // Guard against route navigation during category details fetch
        const currentSlugAfterDetail = (categorySlug.value || '').toLowerCase();
        if (currentSlugAfterDetail === targetSlug && route.path.startsWith('/product-category/')) {
          if (detail) {
            activeCategory.value = detail;
            return;
          }
        }
      }
    }
  } catch (e) {
    console.error('Failed to resolve category via path API:', e);
  }

  // Recursive search helper to find category by slug in a hierarchy tree (local fallback)
  const findCategoryBySlug = (categories: Category[], slug: string): Category | null => {
    for (const cat of categories) {
      if (cat.slug?.toLowerCase() === slug.toLowerCase()) {
        return cat;
      }
      if (cat.children && cat.children.length > 0) {
        const found = findCategoryBySlug(cat.children, slug);
        if (found) return found;
      }
    }
    return null;
  };

  // 1. Instantly check for match in allCategoriesList (from menu's data/hierarchy list)
  let match = findCategoryBySlug(allCategoriesList.value, targetSlug);
  const foundInTaxonomy = !!match;
  
  // 2. Fall back to static mock categories if not found in list
  if (!match) {
    match = findCategoryBySlug(productService.getCategories(), targetSlug);
  }

  // Set local match immediately so user gets an instant layout & visual response
  if (match) {
    activeCategory.value = { ...match };
  }

  // 3. Call Category Details API to load full rich content/description & ID
  try {
    // If a matching category is found in allCategoriesList, pass its numeric id to avoid redundant search query, else pass targetSlug
    const lookupId = (foundInTaxonomy && match && match.id) ? String(match.id) : targetSlug;
    const detail = await categoryService.getCategoryDetails(lookupId);

    // Guard against route navigation during category details fetch
    const currentSlugAfterDetail = (categorySlug.value || '').toLowerCase();
    if (currentSlugAfterDetail !== targetSlug || !route.path.startsWith('/product-category/')) {
      return;
    }

    if (detail) {
      if (activeCategory.value) {
        // Merge rich details (like full description/guide) onto the basic category object
        const currentId = activeCategory.value.id;
        const detailId = detail.id;
        
        // If current ID is numeric (real) and detail ID is non-numeric (mock), keep the numeric ID
        const isCurrentReal = currentId && /^\d+$/.test(String(currentId));
        const isDetailReal = detailId && /^\d+$/.test(String(detailId));
        
        const mergedId = (isCurrentReal && !isDetailReal) ? currentId : detailId;
        
        activeCategory.value = { ...activeCategory.value, ...detail, id: mergedId };
      } else {
        activeCategory.value = detail;
      }
      return;
    }
  } catch (e) {
    console.error('Failed to load category details via details API:', e);
  }

  // 4. If still not matched at all, try query search by slug
  if (!activeCategory.value && allCategoriesList.value.length > 0) {
    try {
      const searchRes = await categoryService.getCategoriesList({ search: targetSlug, page_size: 10 });
      if (searchRes && searchRes.results && searchRes.results.length) {
        const exactMatch = findCategoryBySlug(searchRes.results, targetSlug);
        if (exactMatch) {
          activeCategory.value = exactMatch;
          if (!allCategoriesList.value.some(c => c.id === exactMatch.id)) {
            allCategoriesList.value.push(exactMatch);
          }
        }
      }
    } catch (e) {
      console.error('Failed to resolve category via search:', e);
    }
  }
};

const category = computed(() => activeCategory.value);

onMounted(() => {
  loadAllCategories();
});

watch(() => route.params.slug, async () => {
  await resolveCategory();
}, { immediate: true, deep: true });

/**
 * Local category breadcrumb hierarchy path computed directly from allCategoriesList taxonomy.
 * Traverses parent-child relationships from the active category up to the root category,
 * eliminating the redundant GET /api/v1/categories/path/ API request.
 */
const categoryPath = computed<CategoryPathItem[]>(() => {
  if (activeCategoryPath.value && activeCategoryPath.value.length > 0) {
    return activeCategoryPath.value;
  }

  const currentCat = category.value;
  const targetId = currentCat?.id ? String(currentCat.id) : '';
  const targetSlug = currentCat?.slug || categorySlug.value || '';

  if (!targetId && !targetSlug && slugs.value.length === 0) {
    return [];
  }

  // Combine taxonomy sources: authoritative allCategoriesList + mock fallback
  const sourceList = [
    ...(allCategoriesList.value || []),
    ...(productService.getCategories() || [])
  ];

  // Map categories by ID and Slug, and index parent relationships from nested tree
  const nodeById = new Map<string, Category>();
  const nodeBySlug = new Map<string, Category>();
  const parentOf = new Map<string, Category>();

  const indexHierarchy = (nodes: Category[], parent?: Category) => {
    for (const node of nodes) {
      if (!node) continue;
      const idKey = node.id !== undefined && node.id !== null ? String(node.id) : '';
      const slugKey = node.slug ? node.slug.toLowerCase() : '';

      if (idKey && !nodeById.has(idKey)) {
        nodeById.set(idKey, node);
      }
      if (slugKey && !nodeBySlug.has(slugKey)) {
        nodeBySlug.set(slugKey, node);
      }

      if (parent) {
        if (idKey && !parentOf.has(idKey)) {
          parentOf.set(idKey, parent);
        }
        if (slugKey && !parentOf.has(slugKey)) {
          parentOf.set(slugKey, parent);
        }
      }

      if (node.children && Array.isArray(node.children) && node.children.length > 0) {
        indexHierarchy(node.children, node);
      }
    }
  };

  indexHierarchy(sourceList);

  const findNode = (identifier: string): Category | null => {
    if (!identifier) return null;
    const lower = identifier.toLowerCase();
    return nodeById.get(identifier) || nodeBySlug.get(lower) || null;
  };

  // Find starting category node in the taxonomy
  let startNode: Category | null = null;
  if (targetId) {
    startNode = findNode(targetId);
  }
  if (!startNode && targetSlug) {
    startNode = findNode(targetSlug);
  }
  if (!startNode && currentCat?.name) {
    startNode = currentCat;
  }

  // If start node cannot be resolved from taxonomy yet, construct initial path from route slugs
  if (!startNode) {
    if (slugs.value.length > 0) {
      return slugs.value.map(s => {
        const matched = findNode(s);
        return {
          id: matched?.id ?? s,
          slug: matched?.slug ?? s,
          name: matched?.name ?? s
        };
      });
    }
    return [];
  }

  // Walk up ancestor lineage from startNode to root
  const trail: CategoryPathItem[] = [];
  const visited = new Set<string>();
  let current: Category | null = startNode;

  while (current) {
    const currentId: string = current.id !== undefined && current.id !== null ? String(current.id) : '';
    const currentSlug: string = current.slug ? current.slug.toLowerCase() : '';
    const cycleKey = currentId || currentSlug;

    if (cycleKey) {
      if (visited.has(cycleKey)) {
        break;
      }
      visited.add(cycleKey);
    }

    trail.unshift({
      id: current.id,
      slug: current.slug,
      name: current.name
    });

    // Determine parent node:
    // 1. From tree relationship (parentOf map)
    let parentNode: Category | null = null;
    if (currentId && parentOf.has(currentId)) {
      parentNode = parentOf.get(currentId)!;
    } else if (currentSlug && parentOf.has(currentSlug)) {
      parentNode = parentOf.get(currentSlug)!;
    }

    // 2. From parentCategoryId property
    if (!parentNode && current.parentCategoryId) {
      const parentIdStr = String(current.parentCategoryId);
      parentNode = findNode(parentIdStr);
    }

    current = parentNode;
  }

  // Edge case: If route has multiple slugs (e.g. /product-category/computers/laptops/gaming-laptops/)
  // but parent relationship links were missing in taxonomy, map each slug segment sequentially
  if (trail.length === 1 && slugs.value.length > 1) {
    const routeTrail: CategoryPathItem[] = [];
    for (const slugSeg of slugs.value) {
      const matched = findNode(slugSeg);
      if (matched) {
        routeTrail.push({
          id: matched.id,
          slug: matched.slug,
          name: matched.name
        });
      } else {
        routeTrail.push({
          id: slugSeg,
          slug: slugSeg,
          name: slugSeg.charAt(0).toUpperCase() + slugSeg.slice(1).replace(/-/g, ' ')
        });
      }
    }
    if (routeTrail.length > 1) {
      return routeTrail;
    }
  }

  return trail;
});

interface BreadcrumbItem {
  name: string;
  url: string;
}

// Breadcrumbs trail
const breadcrumbs = computed<BreadcrumbItem[]>(() => {
  const items: BreadcrumbItem[] = [];
  const path = categoryPath.value;

  if (Array.isArray(path) && path.length > 0) {
    // Render the returned path in its provided order:
    // Parent Category → Sub Category → Current Category
    path.forEach((catItem, idx) => {
      const slugPath = path.slice(0, idx + 1).map(c => c.slug).filter(Boolean).join('/');
      items.push({
        name: catItem.name,
        url: `/product-category/${slugPath}/`
      });
    });
  } else if (category.value?.name) {
    items.push({
      name: category.value.name,
      url: `/product-category/${category.value.slug || categorySlug.value}/`
    });
  }

  return items;
});

const initialSort = (route.query.ordering || route.query.sort) as string;
const validOrderingValues = ['price_low', 'price_high', 'popularity', 'rating', 'latest', 'name_asc', 'name_desc'];

const filters = reactive({
  brand: '' as string | number,
  minPrice: 0,
  maxPrice: 10000,
  sort: validOrderingValues.includes(initialSort) ? initialSort : 'price_high'
});

const minPriceLimit = ref(0);
const maxPriceLimit = ref(10000);
const isResolvingCategory = ref(false);

const isPriceSliderDisabled = computed(() => {
  return minPriceLimit.value >= maxPriceLimit.value || (minPriceLimit.value === 0 && maxPriceLimit.value === 0);
});

const searchQuery = ref('');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const debouncedMinPrice = refDebounced(toRef(filters, 'minPrice'), 300);
const debouncedMaxPrice = refDebounced(toRef(filters, 'maxPrice'), 300);

const categoryBrands = ref<Brand[]>([]);
const isBrandsLoading = ref(false);

// Attribute filters: URL `attr_<attribute>=<value>,<value>` is the source of truth on load.
const attributeSelections = ref<AttributeSelections>(parseAttributeSelections(route.query));
// Toggles are debounced (300ms); category changes and resets apply immediately.
const appliedAttributeSelections = ref<AttributeSelections>(attributeSelections.value);
const applyAttributeSelections = useDebounceFn(() => {
  appliedAttributeSelections.value = attributeSelections.value;
}, 300);
watch(attributeSelections, () => applyAttributeSelections());
const attributeFacets = ref<AttributeFacet[]>([]);
const isFacetsLoading = ref(false);
const activeAttributeFilterCount = computed(() => countAttributeSelections(attributeSelections.value));
const isMobileFiltersOpen = ref(false);
let lastFacetsKey = '';
let facetsRequestId = 0;

const fetchAttributeFacets = async () => {
  const categoryId = category.value?.id;
  if (!categoryId) {
    attributeFacets.value = [];
    lastFacetsKey = '';
    return;
  }
  const key = JSON.stringify({
    c: categoryId,
    b: filters.brand !== '' ? filters.brand : undefined,
    q: debouncedSearchQuery.value || undefined,
    a: attributeSelectionsKey(appliedAttributeSelections.value)
  });
  if (key === lastFacetsKey) return;
  lastFacetsKey = key;
  const requestId = ++facetsRequestId;
  isFacetsLoading.value = true;
  try {
    const facets = await attributeService.getAttributeFacets({
      categories: categoryId,
      brands: filters.brand !== '' ? filters.brand : undefined,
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

/**
 * Fetches immediate direct children for the active category using the existing
 * categoryService.getCategoryChildrenBatch abstraction.
 *
 * Ensures:
 * - Only requests children when a valid category ID is available
 * - Handles loading state with isSubcategoriesLoading
 * - Resets subcategories to avoid stale state from previous categories
 * - Guards against race conditions and stale async responses
 * - Relies on the authoritative /api/v1/categories/children/?ids={id} endpoint for real categories
 */
const fetchSubcategories = async (): Promise<Category[]> => {
  const currentCat = category.value;
  const targetId = currentCat?.id;

  // Do not make request if there is no valid category ID
  if (targetId === undefined || targetId === null || targetId === '') {
    subcategories.value = [];
    isSubcategoriesLoading.value = false;
    currentSubcategoriesFetchId = null;
    return [];
  }

  const fetchId = targetId;
  currentSubcategoriesFetchId = fetchId;
  isSubcategoriesLoading.value = true;
  subcategories.value = [];

  try {
    const children = await categoryService.getCategoryChildrenBatch([fetchId]);

    // Prevent stale responses from a previous route/category from replacing the current category's children
    if (currentSubcategoriesFetchId !== fetchId || category.value?.id !== fetchId) {
      return [];
    }

    // Fallback resolution for non-numeric mock fixture IDs only (never overrides real production category IDs)
    if ((!children || children.length === 0) && !/^\d+$/.test(String(fetchId))) {
      const mockChildren: Category[] = [];
      const allMock = productService.getCategories();
      
      // Check subCategories array on the mock category
      if (currentCat && Array.isArray(currentCat.subCategories)) {
        for (const subIdentifier of currentCat.subCategories) {
          const subStr = String(subIdentifier).toLowerCase();
          const match = allMock.find(c => String(c.id).toLowerCase() === subStr || c.slug?.toLowerCase() === subStr);
          if (match) mockChildren.push(match);
        }
      }
      
      if (mockChildren.length > 0) {
        subcategories.value = mockChildren;
        return mockChildren;
      }
    }

    subcategories.value = Array.isArray(children) ? children : [];
    return subcategories.value;
  } catch (err) {
    console.error('Failed to load subcategories for category:', fetchId, err);
    if (currentSubcategoriesFetchId === fetchId) {
      subcategories.value = [];
    }
    return [];
  } finally {
    if (currentSubcategoriesFetchId === fetchId) {
      isSubcategoriesLoading.value = false;
    }
  }
};

const currentPathSlugs = computed(() => {
  if (Array.isArray(categoryPath.value) && categoryPath.value.length > 0) {
    return categoryPath.value.map(c => c.slug).filter(Boolean);
  }
  return slugs.value;
});

const getSubcategoryUrl = (subcat: Category): string => {
  let baseSlugs: string[] = [];
  if (currentPathSlugs.value.length > 0) {
    baseSlugs = [...currentPathSlugs.value];
  } else if (category.value?.slug) {
    baseSlugs = [category.value.slug];
  }

  const cleanSubcatSlug = (subcat.slug || '').replace(/^\/+|\/+$/g, '');
  const finalSlugs = baseSlugs[baseSlugs.length - 1] === cleanSubcatSlug 
    ? baseSlugs 
    : [...baseSlugs, cleanSubcatSlug];

  return `/product-category/${finalSlugs.filter(Boolean).join('/')}/`;
};

const isSubcategoryActive = (subcat: Category): boolean => {
  if (selectedSubcategoryId.value !== null && String(selectedSubcategoryId.value) === String(subcat.id)) {
    return true;
  }
  if (categorySlug.value && (String(categorySlug.value) === String(subcat.slug) || String(category.value?.id) === String(subcat.id))) {
    return true;
  }
  return false;
};

const handleSubcategoryClick = (subcat: Category) => {
  selectedSubcategoryId.value = subcat.id;
};

const fetchCategoryBrands = async () => {
  if (!category.value?.id) {
    categoryBrands.value = [];
    return;
  }
  isBrandsLoading.value = true;
  try {
    const brandsList = await brandService.getBrandsByCategory(category.value.id);
    categoryBrands.value = Array.isArray(brandsList) ? brandsList : [];
  } catch {
    categoryBrands.value = [];
  } finally {
    isBrandsLoading.value = false;
  }
};

const fetchCategoryPriceRange = async () => {
  if (!category.value?.id) {
    minPriceLimit.value = 0;
    maxPriceLimit.value = 10000;
    filters.minPrice = 0;
    filters.maxPrice = 10000;
    return;
  }
  try {
    const range = await categoryService.getCategoryPriceRange(category.value.id || category.value.slug);
    if (range && (range.min_price !== null || range.max_price !== null)) {
      minPriceLimit.value = range.min_price !== null ? Math.floor(Number(range.min_price)) : 0;
      maxPriceLimit.value = range.max_price !== null ? Math.ceil(Number(range.max_price)) : 0;
      
      filters.minPrice = minPriceLimit.value;
      filters.maxPrice = maxPriceLimit.value;
    } else {
      minPriceLimit.value = 0;
      maxPriceLimit.value = 0;
      filters.minPrice = 0;
      filters.maxPrice = 0;
    }
  } catch (e) {
    console.error('Failed to load category price range:', e);
    minPriceLimit.value = 0;
    maxPriceLimit.value = 0;
    filters.minPrice = 0;
    filters.maxPrice = 0;
  }
};

const loadedProducts = ref<Product[]>([]);
const isProductsLoading = ref(false);
// Page changes must reach the route (#171): read the starting page from the
// URL, same convention as the admin list pages (route.query.page -> parseInt -> 1).
const currentPage = ref(route.query.page ? parseInt(String(route.query.page)) || 1 : 1);
const totalPages = ref(1);
const totalCount = ref(0);
const pageSize = ref(16);

let lastFetchedParams = '';

const fetchProducts = async () => {
  if (!category.value) {
    loadedProducts.value = [];
    totalCount.value = 0;
    totalPages.value = 1;
    return;
  }

  const minPriceParam = (!isPriceSliderDisabled.value && filters.minPrice > minPriceLimit.value) ? filters.minPrice : undefined;
  const maxPriceParam = (!isPriceSliderDisabled.value && filters.maxPrice < maxPriceLimit.value) ? filters.maxPrice : undefined;

  const currentParams = JSON.stringify({
    cat: category.value.id,
    q: debouncedSearchQuery.value || undefined,
    min: minPriceParam,
    max: maxPriceParam,
    b: filters.brand !== '' ? filters.brand : undefined,
    s: filters.sort,
    a: attributeSelectionsKey(appliedAttributeSelections.value),
    p: currentPage.value,
    ps: pageSize.value
  });

  if (currentParams === lastFetchedParams) {
    return;
  }
  lastFetchedParams = currentParams;

  isProductsLoading.value = true;
  try {
    const res = await productService.getProductsList({
      categories: category.value.id,
      query: debouncedSearchQuery.value || undefined,
      minPrice: minPriceParam,
      maxPrice: maxPriceParam,
      brands: filters.brand !== '' ? filters.brand : undefined,
      ordering: filters.sort,
      sort: filters.sort,
      attributes: appliedAttributeSelections.value,
      page: currentPage.value,
      page_size: pageSize.value
    });
    loadedProducts.value = res.results;
    totalCount.value = res.count;
    totalPages.value = res.pages;
  } catch {
    lastFetchedParams = '';
    // Fallback sync query
    const fallbackProducts = productService.getProducts({
      category: category.value.id || category.value.slug,
      query: debouncedSearchQuery.value,
      minPrice: minPriceParam,
      maxPrice: maxPriceParam,
      brands: filters.brand !== '' ? filters.brand : undefined,
      sort: filters.sort
    });
    loadedProducts.value = fallbackProducts;
    totalCount.value = fallbackProducts.length;
    totalPages.value = Math.ceil(fallbackProducts.length / pageSize.value) || 1;
  } finally {
    isProductsLoading.value = false;
  }
};

watch(() => category.value?.id, async (newId, oldId) => {
  if (!newId) {
    subcategories.value = [];
    isSubcategoriesLoading.value = false;
    currentSubcategoriesFetchId = null;
    return;
  }
  currentPage.value = 1;
  // If category changed, reset brand filter, selected subcategory, and price range
  if (newId !== oldId) {
    lastFetchedParams = '';
    isResolvingCategory.value = true;
    filters.brand = '';
    selectedSubcategoryId.value = null;
    subcategories.value = [];
    // Attribute values are category-specific; keep URL selections only on first load.
    if (oldId !== undefined) {
      attributeSelections.value = {};
      appliedAttributeSelections.value = {};
    }
    
    await Promise.all([
      fetchSubcategories(),
      fetchCategoryBrands(),
      fetchCategoryPriceRange()
    ]);

    // fetchCategoryPriceRange() just set filters.minPrice/maxPrice from the
    // category's own range, which debouncedMinPrice/debouncedMaxPrice (300ms)
    // only see as a "change" after this flag already cleared. Left at the
    // Promise.all boundary, that race let every category load fire the
    // filters watcher below as if the user had changed something, wrongly
    // resetting the page and overwriting an incoming ?page= from the URL
    // (#171). Hold the guard past the debounce window it needs to cover.
    setTimeout(() => { isResolvingCategory.value = false; }, 350);
  }
  fetchProducts();
  fetchAttributeFacets();
}, { immediate: true });

watch(
  [
    debouncedSearchQuery,
    () => filters.brand,
    debouncedMinPrice,
    debouncedMaxPrice,
    () => filters.sort,
    pageSize,
    () => attributeSelectionsKey(appliedAttributeSelections.value)
  ],
  () => {
    if (isResolvingCategory.value) return;
    currentPage.value = 1;
    const { page: _droppedPage, ...queryWithoutPage } = route.query;
    router.replace({
      query: mergeAttributeSelectionsIntoQuery(
        { ...queryWithoutPage, ordering: filters.sort },
        appliedAttributeSelections.value
      ) as typeof route.query
    });
    fetchProducts();
    fetchAttributeFacets();
  }
);

const handlePageChange = (newPage: number) => {
  if (newPage < 1 || newPage > totalPages.value || newPage === currentPage.value) return;
  currentPage.value = newPage;
  const query: Record<string, any> = { ...route.query };
  if (newPage > 1) query.page = String(newPage);
  else delete query.page;
  router.replace({ query });
  fetchProducts();
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 300, behavior: 'smooth' });
  }
};

const products = computed(() => loadedProducts.value);

// After a product is added from this page, reload the list. The fetch is
// de-duplicated by its parameters, so clear the remembered ones first.
const handleProductAdded = async () => {
  lastFetchedParams = '';
  await fetchProducts();
};

const { trackViewItemList } = useAnalytics();
const listId = computed(() => `category:${categorySlug.value}`);
watch(loadedProducts, (list) => trackViewItemList(listId.value, pageTitle.value, list), { immediate: true });

// Reset filters helper
const resetFilters = () => {
  filters.brand = '';
  filters.minPrice = minPriceLimit.value;
  filters.maxPrice = maxPriceLimit.value;
  filters.sort = 'price_high';
  searchQuery.value = '';
  attributeSelections.value = {};
};
</script>

<template>
  <div class="min-h-screen pb-2 bg-background">
    <!-- Breadcrumbs & Category Header -->
    <div class="bg-card border-b py-6 transition-all duration-300">
      <div class="container mx-auto px-4">
        <!-- Breadcrumbs Navigation -->
        <UiBreadcrumbs class="mb-2 sm:mb-2.5" :items="breadcrumbs" />

        <!-- Category Title & Info -->
        <div class="w-full space-y-1.5 sm:space-y-2">
          <!-- Category Short Description Title Heading / Editor & Actions -->
          <div v-if="category?.short_description_title || canEditCategoryFromStorefront || canRemoveFromMenu || canAddProductFromStorefront" class="relative group/edit flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
            <div class="min-w-0 flex-1">
              <template v-if="editingField === 'short_description_title'">
                <div class="flex items-center gap-2">
                  <input 
                    v-model="editShortDescTitleValue"
                    ref="shortDescTitleInputRef"
                    type="text"
                    placeholder="Add a short description title"
                    @blur="requestSave('short_description_title')"
                    @keydown.enter="saveField('short_description_title')"
                    @keydown.esc="cancelEditing"
                    :disabled="isFieldSaving === 'short_description_title'"
                    class="text-[26px] font-display font-black tracking-tight text-foreground transition-all bg-background border border-input rounded-xl px-3 py-1.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none w-full animate-none"
                  />
                  <div v-if="isFieldSaving === 'short_description_title'" class="shrink-0">
                    <Loader2 class="w-5 h-5 animate-spin text-primary" />
                  </div>
                </div>
              </template>
              <template v-else>
                <h1 class="text-[26px] font-display font-black tracking-tight text-foreground transition-all flex items-center gap-2.5">
                  <template v-if="category?.short_description_title">{{ decodeHtmlEntities(category.short_description_title) }}</template>
                  <span 
                    v-else 
                    :class="[
                      'text-muted-foreground/60 italic font-medium text-[26px] select-none',
                      canEditCategoryFromStorefront ? 'cursor-pointer hover:text-muted-foreground/80' : ''
                    ]"
                    @click="canEditCategoryFromStorefront && startEditing('short_description_title')"
                  >Add a short description title</span>
                  <button 
                    v-if="canEditCategoryFromStorefront" 
                    @click="startEditing('short_description_title')"
                    class="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
                    title="Edit Short Description Title"
                    aria-label="Edit Short Description Title"
                  >
                    <Edit2 class="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </h1>
              </template>
            </div>

            <!-- Add Product Action for Authorized Owner/Staff -->
            <div v-if="canAddProductFromStorefront" class="shrink-0 flex items-center">
              <UiButton
                variant="primary"
                class="gap-2 px-4 py-2.5 rounded-xl text-xs font-bold"
                title="Add a product to this category"
                aria-label="Add a product to this category"
                @click="openAddProduct"
              >
                <Plus class="w-4 h-4 shrink-0" />
                <span>Add Product</span>
              </UiButton>
            </div>

            <!-- Remove from Menu Action for Authorized Owner/Staff -->
            <div v-if="canRemoveFromMenu" class="shrink-0 flex items-center">
              <button
                type="button"
                @click="handleRemoveFromMenu"
                :disabled="isRemovingFromMenu"
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none shadow-sm whitespace-nowrap"
                title="Remove from Menu"
                aria-label="Remove from Menu"
              >
                <Loader2 v-if="isRemovingFromMenu" class="w-4 h-4 animate-spin shrink-0" />
                <Menu v-else class="w-4 h-4 shrink-0" />
                <span>Remove from Menu</span>
              </button>
            </div>
          </div>

          <!-- Short Description / Inline Editor -->
          <div v-if="editingField === 'short_description'" class="w-full">
            <div class="flex items-center gap-2 w-full">
              <textarea 
                v-model="editShortDescValue"
                ref="shortDescInputRef"
                rows="2"
                @blur="requestSave('short_description')"
                @keydown.enter.exact.prevent="saveField('short_description')"
                @keydown.esc="cancelEditing"
                :disabled="isFieldSaving === 'short_description'"
                placeholder="Enter short description..."
                class="w-full flex-1 min-w-0 text-sm text-[14px] bg-background border border-input rounded-xl px-3 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-foreground leading-relaxed resize-none"
              ></textarea>
              <div v-if="isFieldSaving === 'short_description'" class="shrink-0">
                <Loader2 class="w-4 h-4 animate-spin text-primary" />
              </div>
            </div>
          </div>
          <div v-else-if="category?.short_description?.trim()" class="w-full flex items-start gap-2">
            <p class="w-full flex-1 min-w-0 text-muted-foreground text-sm text-[14px] leading-relaxed break-words">
              {{ category.short_description }}
            </p>
            <button 
              v-if="canEditCategoryFromStorefront" 
              @click="startEditing('short_description')"
              class="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer mt-0.5"
              title="Edit Short Description"
              aria-label="Edit Short Description"
            >
              <Edit2 class="w-3.5 h-3.5" />
            </button>
          </div>
          <button 
            v-else-if="canEditCategoryFromStorefront"
            type="button"
            @click="startEditing('short_description')"
            class="inline-flex items-center gap-2 text-sm text-[14px] text-muted-foreground/80 hover:text-foreground italic cursor-pointer transition-colors group/edit-empty text-left"
            title="Edit Short Description"
            aria-label="Edit the short description to display"
          >
            <Edit2 class="w-3.5 h-3.5 text-muted-foreground group-hover/edit-empty:text-foreground transition-colors shrink-0" />
            <span>Edit the short description to display</span>
          </button>
        </div>

        <!-- Immediate Subcategory Quick Filter Row -->
        <div v-if="isSubcategoriesLoading || subcategories.length > 0" class="mt-2.5 pt-2 border-t border-border/40">
          <!-- Wrapping Subcategories Container -->
          <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <!-- Loading Skeletons -->
            <template v-if="isSubcategoriesLoading">
              <div v-for="i in 5" :key="i" class="h-5 sm:h-6 w-16 sm:w-20 bg-muted/60 rounded-full animate-pulse"></div>
            </template>

            <!-- Dynamic Subcategory Chips -->
            <template v-else>
              <NuxtLink
                v-for="subcat in subcategories"
                :key="subcat.id || subcat.slug"
                :to="getSubcategoryUrl(subcat)"
                @click="handleSubcategoryClick(subcat)"
                :class="[
                  'inline-flex items-center justify-center min-h-8 sm:min-h-0 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-medium transition-all duration-200 cursor-pointer border select-none max-w-full text-center break-words',
                  isSubcategoryActive(subcat)
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs scale-[1.02]'
                    : 'bg-transparent hover:bg-background text-muted-foreground hover:text-foreground border-border/80 hover:border-border'
                ]"
              >
                {{ decodeHtmlEntities(subcat.name) }}
              </NuxtLink>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Section -->
    <div class="container mx-auto px-4 py-6">
      <div class="flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
        <!-- Sidebar Filters -->
        <aside class="w-full lg:w-64 xl:w-72 shrink-0 space-y-8">
          <div class="flex items-center justify-between gap-4 pb-6 border-b border-border/60">
            <h3 class="h-11 font-display font-bold tracking-tight text-[20px] text-foreground flex items-center gap-2">
              <SlidersHorizontal class="w-4.5 h-4.5 text-primary" />
              Advanced Filters
            </h3>
            <div class="flex items-center gap-3">
              <button
                type="button"
                @click="resetFilters"
                class="text-xs font-bold uppercase tracking-wider text-primary hover:underline transition-all"
              >
                Reset All
              </button>
              <button
                type="button"
                class="lg:hidden inline-flex items-center gap-1.5 h-11 px-3 rounded-xl border border-border/85 text-xs font-bold uppercase tracking-wider text-foreground"
                :aria-expanded="isMobileFiltersOpen"
                aria-controls="category-filter-panel"
                @click="isMobileFiltersOpen = !isMobileFiltersOpen"
              >
                {{ isMobileFiltersOpen ? 'Hide' : 'Show' }}<span v-if="activeAttributeFilterCount > 0"> ({{ activeAttributeFilterCount }})</span>
                <ChevronDown :class="cn('w-4 h-4 transition-transform', isMobileFiltersOpen && 'rotate-180')" />
              </button>
            </div>
          </div>

          <div id="category-filter-panel" :class="cn('space-y-8', isMobileFiltersOpen ? 'block' : 'hidden lg:block')">
          <!-- Search in this Category -->
          <div class="space-y-3">
            <h4 class="text-[18px] font-bold tracking-tight text-foreground">Search Category</h4>
            <div class="relative">
              <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input 
                v-model="searchQuery"
                type="text" 
                placeholder="Search collection..." 
                class="w-full h-11 bg-background border border-border/85 rounded-xl pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
              />
            </div>
          </div>

          <!-- Price Threshold -->
          <div class="space-y-3">
            <h4 class="text-[18px] font-bold tracking-tight text-foreground">Price Threshold</h4>
            <div class="space-y-4">
              <input 
                type="range" 
                v-model="filters.maxPrice" 
                :min="minPriceLimit" 
                :max="maxPriceLimit" 
                :disabled="isPriceSliderDisabled"
                step="100" 
                class="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer accent-primary disabled:opacity-50 disabled:cursor-not-allowed" 
              />
              <div class="flex items-center justify-between text-xs font-bold">
                <span class="bg-muted px-3 py-1 rounded-md">Tk {{ minPriceLimit }}</span>
                <span v-if="!isPriceSliderDisabled" class="text-primary bg-primary/10 px-3 py-1 rounded-md">Up to Tk {{ filters.maxPrice }}</span>
                <span v-else class="text-muted-foreground bg-muted px-3 py-1 rounded-md">No priced items</span>
              </div>
            </div>
          </div>

          <!-- Brands Selection -->
          <div class="space-y-3">
            <h4 class="text-[18px] font-bold tracking-tight text-foreground">Brands</h4>
            
            <!-- Loading State -->
            <div v-if="isBrandsLoading" class="space-y-2 py-1">
              <div v-for="i in 4" :key="i" class="flex items-center gap-3 animate-pulse">
                <div class="w-4 h-4 rounded-full bg-muted"></div>
                <div class="h-3.5 bg-muted rounded w-24"></div>
              </div>
            </div>

            <!-- Dynamic Brands List -->
            <div v-else-if="categoryBrands.length > 0" class="space-y-2">
              <label 
                v-for="brand in categoryBrands" 
                :key="brand.id || brand.slug || brand.name" 
                class="flex items-center gap-3 cursor-pointer group/label"
              >
                <input 
                  type="radio" 
                  name="brand_filter" 
                  :value="brand.id" 
                  v-model="filters.brand"
                  class="w-4 h-4 rounded-full border-muted text-primary focus:ring-primary" 
                />
                <span class="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover/label:text-foreground transition-colors">
                  {{ brand.name }}
                </span>
              </label>
              <label class="flex items-center gap-3 cursor-pointer group/label">
                <input 
                  type="radio" 
                  name="brand_filter" 
                  value="" 
                  v-model="filters.brand"
                  class="w-4 h-4 rounded-full border-muted text-primary focus:ring-primary" 
                />
                <span class="text-xs font-bold uppercase tracking-wider text-muted-foreground group-hover/label:text-foreground transition-colors">
                  All Brands
                </span>
              </label>
            </div>

            <!-- Empty State -->
            <div v-else class="text-sm text-muted-foreground py-1">
              No brand filters for this category.
            </div>
          </div>

          <!-- Attribute Filters (backend facets) -->
          <CommerceCategoryAttributeFilters
            :facets="attributeFacets"
            :selections="attributeSelections"
            :loading="isFacetsLoading"
            @toggle="handleAttributeToggle"
            @clear="clearAttributeFilters"
          />
          </div>
        </aside>

        <!-- Product Grid Area -->
        <div class="flex-1 min-w-0 w-full space-y-8">
          <!-- Product Toolbar Area -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/60">
            <!-- Category Title -->
            <h2 class="text-2xl font-display font-bold tracking-tight text-foreground">
              {{ pageTitle }}
            </h2>

            <!-- Controls: Page-Size & Sorting -->
            <div class="flex items-center gap-2 sm:gap-3 flex-wrap shrink-0">
              <!-- Page Size Selector -->
              <div class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <span class="hidden sm:inline">Show:</span>
                <select 
                  v-model="pageSize"
                  class="h-11 bg-background border border-border/85 rounded-xl px-3 text-xs font-bold uppercase tracking-wider outline-none cursor-pointer focus:ring-2 focus:ring-primary/20 shrink-0"
                  aria-label="Show items per page"
                >
                  <option :value="16">16 / page</option>
                  <option :value="24">24 / page</option>
                  <option :value="48">48 / page</option>
                  <option :value="96">96 / page</option>
                </select>
              </div>

              <!-- Sorting Selector -->
              <select 
                v-model="filters.sort"
                class="h-11 bg-background border border-border/85 rounded-xl px-3 sm:px-4 text-xs font-bold uppercase tracking-wider outline-none cursor-pointer focus:ring-2 focus:ring-primary/20 shrink-0"
                aria-label="Sort products"
              >
                <option value="price_low">Price: Low to High</option>
                <option value="price_high">Price: High to Low</option>
                <option value="popularity">Popularity</option>
                <option value="rating">Rating</option>
                <option value="latest">Latest</option>
                <option value="name_asc">Name: A to Z</option>
                <option value="name_desc">Name: Z to A</option>
              </select>
            </div>
          </div>

          <!-- Grid of Products / Skeletons -->
          <div 
            v-if="isProductsLoading" 
            class="grid gap-3 sm:gap-6 grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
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

          <div v-else-if="products.length > 0">
            <div class="grid gap-3 sm:gap-6 grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <CommerceProductCard
                v-for="(product, index) in products"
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
                Try loosening your limits or searching a different term inside this category workspace.
              </p>
            </div>
            <UiButton variant="outline" @click="resetFilters">Clear All Filters</UiButton>
          </div>

          <!-- Bottom Rich Category Details Section -->
          <div 
            v-if="canEditCategoryFromStorefront || (category?.description && (category.description.includes('<') || category.description.length > 200))" 
            class="bg-card border border-border/80 rounded-2xl p-6 space-y-4 shadow-2xs"
          >
            <div v-if="canEditCategoryFromStorefront" class="flex items-center justify-end border-b pb-2 sm:pb-2.5">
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

            <div v-if="editingField === 'description'">
              <div @focusout="handleFocusOut($event, 'description')" class="w-full">
                <UiRichTextEditor 
                  v-model="editDescValue"
                  min-height="min-h-[220px]"
                  :disabled="isFieldSaving === 'description'"
                  placeholder="Enter category detailed description..."
                />
              </div>
            </div>
            <div v-else>
              <div 
                v-if="category?.description"
                class="prose prose-slate dark:prose-invert max-w-none"
                v-html="category.description"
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

    <!-- Add Product (Owner/Staff with product_api.add_product): the admin
         product form in create mode, with this category preselected. -->
    <ProductFormModal
      v-if="canAddProductFromStorefront && hasOpenedAddProduct"
      :is-open="isAddProductOpen"
      mode="create"
      :initial-categories="addProductInitialCategories"
      @close="isAddProductOpen = false"
      @saved="handleProductAdded"
    />
  </div>
</template>

<style>
:deep(.group\/link h3) {
  @apply text-[20px] !important;
}
.prose > :first-child {
  margin-top: 0 !important;
}
.prose > :last-child {
  margin-bottom: 0 !important;
}
.prose h2 {
  @apply text-[24px] font-bold text-foreground mt-4 sm:mt-5 mb-2;
}
.prose h3 {
  @apply text-[20px] font-bold text-foreground mt-3.5 sm:mt-4 mb-1.5;
}
.prose h4 {
  @apply text-[18px] font-bold text-foreground mt-3 mb-1;
}
.prose p {
  @apply mb-2.5 sm:mb-3 text-muted-foreground leading-relaxed text-xs sm:text-sm;
}
.prose ul {
  @apply list-disc pl-5 mb-3 space-y-1;
}
.prose li {
  @apply text-muted-foreground text-xs sm:text-sm leading-relaxed;
}
.prose a {
  @apply text-primary hover:underline transition-all;
}
</style>
