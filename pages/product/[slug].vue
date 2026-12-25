<!-- File: /pages/product/[slug].vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';
import { 
  ChevronRight, 
  ArrowLeft, 
  Star, 
  ShoppingCart, 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  Info, 
  Plus, 
  Minus, 
  Zap, 
  Globe,  
  Check, 
  Package, 
  AlertCircle, 
  RefreshCw,
  Layers,
  Clock,
  Home,
  Edit2,
  Loader2,
  Save,
  X,
  ChevronDown,
  Search,
  Images
} from 'lucide-vue-next';
import { formatCurrency, cn, decodeHtmlEntities } from '@/utils';
import { getProductAvailability } from '@/utils/productAvailability';
import { useCartStore } from '@/stores/cart';
import { useUIStore } from '@/stores/ui';
import { useProductService } from '@/composables/useProductService';
import { useCategoryService } from '@/composables/useCategoryService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAuthStore } from '@/stores/auth';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { toastSuccess, toastError, handleApiError, extractErrorMessage } from '@/composables/useToast';
import type { Product, ProductImage, Category, UpdateProductPayload, Brand } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiBreadcrumbs from '@/components/ui/UiBreadcrumbs.vue';
import UiRichTextEditor from '@/components/ui/UiRichTextEditor.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import { buildProductJsonLd } from '@/utils/productJsonLd';
import { metaDescription } from '@/utils/seoText';
import { imageAttrs, thumbnailSrc } from '@/utils/productImageSrcset';
import ProductImageGallery from '@/components/admin/ProductImageGallery.vue';
import ProductAvailabilityMenu, {
  type ProductAvailabilityFlags
} from '@/features/admin/products/components/ProductAvailabilityMenu.vue';
import ProductWarrantyChip from '@/features/admin/products/components/ProductWarrantyChip.vue';
import ProductBrandMenu from '@/features/admin/products/components/ProductBrandMenu.vue';
import UiButton from '@/components/ui/Button.vue';
import ProductStickyBuyBar from '@/components/product/ProductStickyBuyBar.vue';
import ProductDisclaimer from '@/components/product/ProductDisclaimer.vue';
import { useAnalytics } from '@/composables/useAnalytics';

const route = useRoute();
const productService = useProductService();
const categoryService = useCategoryService();
const cartStore = useCartStore();
const uiStore = useUIStore();
const { trackViewItem } = useAnalytics();

const slug = computed(() => (route.params.slug as string) || '');

// Fetch product details via async data using the route slug
const { data: product, pending: isLoading, error, refresh } = await useAsyncData(
  `product-detail-${slug.value}`,
  async () => {
    if (!slug.value) return null;
    return await productService.getProductDetails(slug.value);
  },
  {
    watch: [slug],
    // Deep ref, not Nuxt's default shallowRef (issue #540): the page
    // mutates `product.value` in place for inline edits (availability
    // flags, name, price, …) and the dependent computed caches — the
    // price placeholder rule, the buy-button state, the sticky bar and
    // the JSON-LD — must invalidate on those property writes. With the
    // shallow default the value changed but none of it reflected.
    deep: true
  }
);

// One view_item per product shown (inline-edit refreshes keep the same id).
watch(
  () => product.value?.id,
  (id) => {
    if (id !== undefined && product.value) trackViewItem(product.value);
  },
  { immediate: true }
);

// Fetch product images for gallery: GET /api/v1/products/{id}/product-images/
const { data: fetchedProductImages, refresh: refreshProductImages } = await useAsyncData(
  `product-images-${slug.value}`,
  async () => {
    const targetId = product.value?.id || slug.value;
    if (!targetId) return [];
    try {
      return await productService.getProductImages(targetId);
    } catch (err) {
      if (product.value?.slug && String(targetId) !== String(product.value.slug)) {
        try {
          return await productService.getProductImages(product.value.slug);
        } catch {
          // Ignore fallback error
        }
      }
      return [];
    }
  },
  {
    watch: [slug, () => product.value?.id]
  }
);

// Resolved gallery images: respects display_order with fallback to product data
const galleryImages = computed<ProductImage[]>(() => {
  if (fetchedProductImages.value && fetchedProductImages.value.length > 0) {
    const valid = fetchedProductImages.value.filter(img => Boolean(img && img.image));
    return [...valid].sort((a, b) => {
      const orderA = typeof a.display_order === 'number' ? a.display_order : 999999;
      const orderB = typeof b.display_order === 'number' ? b.display_order : 999999;
      return orderA - orderB;
    });
  }

  // Fallback to existing product images if endpoint returns none
  if (product.value) {
    if (product.value.images && product.value.images.length > 0) {
      return product.value.images
        .filter(Boolean)
        .map((img, idx) => ({
          id: idx,
          image: typeof img === 'string' ? img : (img as any)?.image || '',
          alt_text: product.value?.name || '',
          is_default: idx === 0,
          display_order: idx
        }))
        .filter(img => Boolean(img.image));
    }
    if (product.value.default_image) {
      const defImgUrl = typeof product.value.default_image === 'string'
        ? product.value.default_image
        : product.value.default_image.image;
      const defAlt = typeof product.value.default_image === 'object'
        ? product.value.default_image.alt_text
        : product.value?.name;
      if (defImgUrl) {
        return [{
          id: 0,
          image: defImgUrl,
          alt_text: defAlt || product.value?.name || '',
          is_default: true,
          display_order: 0
        }];
      }
    }
  }

  return [];
});

// Quantity & local state
const quantity = ref(1);
const PRODUCT_TABS = [
  { key: 'description', label: 'Description' },
  { key: 'specification', label: 'Specification' },
  { key: 'reviews', label: 'Reviews' },
  { key: 'faqs', label: 'FAQs' }
] as const;
type ProductTab = (typeof PRODUCT_TABS)[number]['key'];
// Description, Specification, Reviews and FAQs are all rendered on the page at once
// (like startech.com.bd's product pages); the tab bar just jumps to a section, and
// activeTab tracks whichever section is currently in view so the matching tab stays
// highlighted as the user scrolls, the same way startech's does.
const activeTab = ref<ProductTab>(
  route.hash === '#reviews' ? 'reviews' : route.hash === '#faqs' ? 'faqs' : 'description'
);

const scrollToTab = (key: ProductTab) => {
  activeTab.value = key;
  document.getElementById(key)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

// `#reviews` (e.g. the post-login return from "Sign in to Review") scrolls to the
// Reviews section; `#faqs` scrolls to the FAQs section.
let tabSpyObserver: IntersectionObserver | null = null;
onMounted(() => {
  if (route.hash === '#reviews' || route.hash === '#faqs') {
    nextTick(() => {
      document.getElementById(route.hash.slice(1))?.scrollIntoView({ block: 'start' });
    });
  }

  const sections = PRODUCT_TABS
    .map((tab) => document.getElementById(tab.key))
    .filter((el): el is HTMLElement => el !== null);

  tabSpyObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting);
      if (visible.length === 0) return;
      const topMost = visible.reduce((a, b) => (a.boundingClientRect.top < b.boundingClientRect.top ? a : b));
      activeTab.value = topMost.target.id as ProductTab;
    },
    { rootMargin: '-120px 0px -70% 0px', threshold: 0 }
  );
  sections.forEach((el) => tabSpyObserver?.observe(el));
});

onUnmounted(() => {
  tabSpyObserver?.disconnect();
});

const selectedImage = ref<string>('');
const isManageGalleryOpen = ref(false);
const galleryGalleryRef = ref<any>(null);

const canManageGallery = computed(() => {
  if (!authStore.isLoggedIn) return false;
  return hasPermission(['product_api.add_productimage', 'product_api.change_productimage', 'product_api.delete_productimage']);
});

// Synchronize selected image based on is_default and gallery images
watch(
  galleryImages,
  (images) => {
    if (images.length > 0) {
      const currentExists = images.some(img => img.image === selectedImage.value);
      if (!currentExists || !selectedImage.value) {
        const defaultImg = images.find(img => img.is_default) || images[0];
        selectedImage.value = defaultImg?.image || '';
      }
    } else {
      selectedImage.value = '';
    }
  },
  { immediate: true }
);

// Availability check: is_active === false OR deleted_at !== null
const isUnavailable = computed(() => {
  if (!product.value) return false;
  return product.value.is_active === false || (product.value.deleted_at !== undefined && product.value.deleted_at !== null);
});

// Brand extraction computed properties (Strictly from product.brand / product.brandObj without fallback)
const productBrandName = computed(() => {
  if (!product.value) return '';
  const b = product.value.brand;
  if (typeof b === 'object' && b !== null) {
    return b.name || '';
  }
  if (typeof b === 'string' && b.trim()) {
    return b.trim();
  }
  return product.value.brandObj?.name || '';
});

const productBrandSlug = computed(() => {
  if (!product.value) return '';
  const b = product.value.brand;
  if (typeof b === 'object' && b !== null) {
    return b.slug || '';
  }
  return product.value.brandObj?.slug || '';
});

// Format date utility for price history records
const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return String(dateStr);
  }
};

// The main image is shown about 420px wide on tablets and up, nearly full width on phones.
const selectedImageAttrs = computed(() => {
  const current = galleryImages.value.find((img) => img.image === selectedImage.value);
  return imageAttrs(current, selectedImage.value, '(min-width: 640px) 420px, 92vw');
});

// Resolved alt text for currently selected image
const selectedImageAlt = computed(() => {
  const current = galleryImages.value.find(img => img.image === selectedImage.value);
  if (current && current.alt_text && current.alt_text.trim()) {
    return current.alt_text.trim();
  }
  return product.value?.name ? decodeHtmlEntities(product.value.name) : 'Product image';
});

// Dynamic SEO metadata
useSeoMeta({
  title: () => product.value ? `${decodeHtmlEntities(product.value.name)} | Best Computer Hub` : 'Product Details | Best Computer Hub',
  description: () => metaDescription(product.value?.short_description || product.value?.description, 'Authentic hardware and computing components at Best Computer Hub. Official warranty and express fulfillment.'),
  ogTitle: () => decodeHtmlEntities(product.value?.name) || 'Product Details',
  ogDescription: () => metaDescription(product.value?.short_description || product.value?.description, 'Shop authentic computer components with official warranty at Best Computer Hub.'),
  ogImage: () => selectedImage.value || '/logo.png'
});
useHead({
  link: [{ rel: 'canonical', href: computed(() => `https://bestcomputerhub.com${route.path}`) }]
});

// schema.org Product data for search engines (price, availability, rating).
const productJsonLd = computed(() => {
  if (!product.value || isUnavailable.value) return '';
  const origin = 'https://bestcomputerhub.com';
  const images = galleryImages.value
    .map((img) => img.image)
    .filter((src): src is string => Boolean(src))
    .map((src) => new URL(src, origin).href);
  return JSON.stringify(buildProductJsonLd(product.value, { url: `${origin}${route.path}`, images }));
});
useHead({
  script: computed(() =>
    productJsonLd.value ? [{ type: 'application/ld+json', key: 'product-jsonld', innerHTML: productJsonLd.value }] : []
  )
});

// Category and Origin resolution
const originCategory = computed(() => {
  if (product.value?.origin && typeof product.value.origin === 'object') {
    return product.value.origin;
  }
  return null;
});

// Extract the leaf/actual category from product.categories (the last object in the hierarchical array)
const targetCategoryIdentifier = computed(() => {
  if (!product.value || !Array.isArray(product.value.categories) || product.value.categories.length === 0) {
    return null;
  }

  // Iterate backwards to find the first category that is not the product itself
  for (let i = product.value.categories.length - 1; i >= 0; i--) {
    const cat = product.value.categories[i];
    if (!cat) continue;

    let catId = '';
    let catSlug = '';

    if (typeof cat === 'object') {
      catId = cat.id !== undefined && cat.id !== null ? String(cat.id) : '';
      catSlug = cat.slug ? String(cat.slug) : '';
    } else if (typeof cat === 'number' || typeof cat === 'string') {
      catId = String(cat);
      catSlug = String(cat);
    }

    // Ignore if this category represents the product itself
    if (
      (catSlug && catSlug.toLowerCase() === slug.value.toLowerCase()) ||
      (product.value.slug && catSlug.toLowerCase() === product.value.slug.toLowerCase()) ||
      (product.value.id && catId === String(product.value.id))
    ) {
      continue;
    }

    // Found a valid category that is not the product itself
    if (typeof cat === 'object') {
      if (cat.id !== undefined && cat.id !== null && cat.id !== '') {
        return cat.id;
      }
      if (cat.slug) {
        return cat.slug;
      }
    } else {
      return cat;
    }
  }

  return null;
});

// Category path hierarchy fetched via Category Path API: GET /api/v1/categories/path/
const { data: categoryPath } = await useAsyncData(
  `product-category-path-${slug.value}`,
  async () => {
    const target = targetCategoryIdentifier.value;
    if (!target) return [];
    try {
      return await categoryService.getCategoryPath(target);
    } catch (e) {
      console.warn('Failed to load category path for product:', e);
      return [];
    }
  },
  {
    watch: [targetCategoryIdentifier]
  }
);

interface BreadcrumbItem {
  name: string;
  url: string;
}

const categoryBreadcrumbs = computed<BreadcrumbItem[]>(() => {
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
  } else if (originCategory.value?.name) {
    items.push({
      name: originCategory.value.name,
      url: originCategory.value.slug ? `/product-category/${originCategory.value.slug}/` : '/products/'
    });
  } else if (product.value?.category && typeof product.value.category === 'string' && product.value.category !== 'General') {
    items.push({
      name: product.value.category,
      url: '/products/'
    });
  }

  return items;
});

const categoryName = computed(() => {
  if (categoryPath.value && categoryPath.value.length > 0) {
    const lastItem = categoryPath.value[categoryPath.value.length - 1];
    if (lastItem?.name) return lastItem.name;
  }
  if (originCategory.value?.name) return originCategory.value.name;
  if (product.value?.category && typeof product.value.category === 'string' && product.value.category !== 'General') {
    return product.value.category;
  }
  return 'Catalog';
});

const categoryUrl = computed(() => {
  if (categoryBreadcrumbs.value.length > 0) {
    const lastBc = categoryBreadcrumbs.value[categoryBreadcrumbs.value.length - 1];
    if (lastBc?.url) return lastBc.url;
  }
  if (originCategory.value?.slug) {
    return `/product-category/${originCategory.value.slug}/`;
  }
  return '/products/';
});

// Structured attributes (backend `attributes`) grouped into specification sections.
// Group order follows the backend attribute order; an empty group is "General".
const attributeSpecGroups = computed(() => {
  const groups: Array<{ name: string; rows: Array<{ id: number; label: string; value: string }> }> = [];
  for (const attribute of product.value?.attributes ?? []) {
    if (!attribute.values.length) continue;
    const groupName = attribute.group.trim() || 'General';
    let group = groups.find((g) => g.name === groupName);
    if (!group) {
      group = { name: groupName, rows: [] };
      groups.push(group);
    }
    group.rows.push({
      id: attribute.id,
      label: attribute.unit ? `${attribute.name} (${attribute.unit})` : attribute.name,
      value: attribute.values.map((v) => v.value).join(', ')
    });
  }
  return groups;
});

// Normalized specifications for display
const normalizedSpecs = computed(() => {
  if (!product.value?.specifications) return [];
  const specs = product.value.specifications;
  
  if (Array.isArray(specs)) {
    return specs.map((item: any, idx: number) => ({
      key: item.key || item.name || item.label || `Specification ${idx + 1}`,
      value: String(item.value ?? item.val ?? '')
    }));
  }
  
  if (typeof specs === 'object' && specs !== null) {
    return Object.entries(specs).map(([key, val]) => ({
      key,
      value: typeof val === 'object' && val !== null ? JSON.stringify(val) : String(val)
    }));
  }
  
  return [];
});

// Related products: the product's leaf category, loaded page by page in the sidebar.
const RELATED_PAGE_SIZE = 10;

const relatedCategory = computed<string | number | undefined>(() => {
  if (!product.value) return undefined;
  let catFilter: string | number | undefined;

  // Use the last object in product.categories as the leaf category
  if (Array.isArray(product.value.categories) && product.value.categories.length > 0) {
    const lastCat = product.value.categories[product.value.categories.length - 1];
    if (lastCat && typeof lastCat === 'object') {
      catFilter = lastCat.id ?? lastCat.pk;
    } else if (typeof lastCat === 'number' || typeof lastCat === 'string') {
      catFilter = lastCat;
    }
  }

  // Preserve existing safe fallback if product.categories is empty or unavailable
  if (catFilter === undefined || catFilter === '') {
    catFilter = originCategory.value?.id || product.value.category;
  }
  return catFilter;
});

const {
  items: relatedItems,
  hasMore: relatedHasMore,
  isLoading: isRelatedLoading,
  isFetchingNextPage: isRelatedFetchingMore,
  error: relatedError,
  loadNextPage: loadMoreRelated,
  refresh: refreshRelated,
  reset: resetRelated
} = useInfinitePagination<Product>({
  fetcher: ({ page }) =>
    productService.getProductsList({ category: relatedCategory.value, page, page_size: RELATED_PAGE_SIZE }),
  pageSize: RELATED_PAGE_SIZE,
  autoFetch: false,
  dedupeKey: (p) => p.id
});

// The product being viewed belongs to the same category: leave it out.
const relatedProducts = computed(() =>
  relatedItems.value.filter(
    (p) => String(p.id) !== String(product.value?.id) && p.slug !== product.value?.slug
  )
);

// Which product the related list was last loaded for; until it matches, show the skeleton.
const relatedLoadedFor = ref<string | number | null>(null);
const showRelatedSkeleton = computed(
  () => relatedProducts.value.length === 0 && (isRelatedLoading.value || relatedLoadedFor.value !== product.value?.id)
);

// The sidebar only has its own scroll from lg up. Below that it sits in the page flow,
// where loading more on reaching it would keep pushing the footer away: show one page.
const isDesktopLayout = ref(false);
let desktopQuery: MediaQueryList | null = null;
const syncDesktopLayout = () => {
  isDesktopLayout.value = !!desktopQuery?.matches;
};
onMounted(() => {
  desktopQuery = window.matchMedia('(min-width: 1024px)');
  syncDesktopLayout();
  desktopQuery.addEventListener('change', syncDesktopLayout);
});
onUnmounted(() => {
  desktopQuery?.removeEventListener('change', syncDesktopLayout);
});

// Client-only: the related list is not part of the server-rendered page.
watch(
  () => product.value?.id,
  async (id) => {
    if (!import.meta.client) return;
    if (id === undefined) {
      resetRelated();
      return;
    }
    await refreshRelated();
    relatedLoadedFor.value = id;
  },
  { immediate: true }
);

// Actions
const addToCart = () => {
  if (!product.value || availability.value?.buyDisabled) return;
  cartStore.addToCart(product.value, quantity.value);
  toastSuccess(`Added ${quantity.value} × "${product.value.name}" to cart.`);
  uiStore.isCartOpen = true;
};

// The sticky mobile buy bar shows only while the in-page buy button is out of view.
const buyRowRef = ref<HTMLElement | null>(null);
const isBuyRowVisible = ref(true);
let buyRowObserver: IntersectionObserver | null = null;

watch(buyRowRef, (el) => {
  buyRowObserver?.disconnect();
  buyRowObserver = null;
  if (!el || typeof IntersectionObserver === 'undefined') return;
  buyRowObserver = new IntersectionObserver(([entry]) => {
    isBuyRowVisible.value = !!entry?.isIntersecting;
  });
  buyRowObserver.observe(el);
});

onUnmounted(() => buyRowObserver?.disconnect());

const isItemInCart = computed(() => {
  if (!product.value) return false;
  return cartStore.items.some(item => String(item.productId) === String(product.value?.id));
});

// Badge / buy-button / price visibility (upcoming, out of stock, or buyable).
const availability = computed(() =>
  product.value
    ? getProductAvailability(product.value, isItemInCart.value ? 'Add More to Cart' : 'Buy Now')
    : null
);

// Price display placeholder ("Price to be announced" / "Price unavailable"),
// shared with every other catalog surface via getProductAvailability. Null
// when the price shows normally.
const pricePlaceholderLabel = computed(() => availability.value?.priceLabel ?? null);

// Storefront Product Editing state & permission-checks
const authStore = useAuthStore();
const { hasPermission, canEditInModule } = useAdminPermissions();

const canEditProductFromStorefront = computed(() => {
  if (!authStore.isLoggedIn || !authStore.user) return false;
  
  const userRole = authStore.user.role;
  const isOwnerOrStaff = userRole === 'OWNER' || userRole === 'STAFF' || authStore.user.is_staff || authStore.user.is_superuser || authStore.user.is_superadmin;
  if (!isOwnerOrStaff) return false;
  
  return hasPermission('product_api.change_product') || canEditInModule('/admin/products');
});

// Inline editing state
const editingField = ref<'name' | 'short_description' | 'description' | 'specifications' | 'price' | null>(null);
const isFieldSaving = ref<'name' | 'short_description' | 'description' | 'specifications' | 'price' | null>(null);

const editNameValue = ref('');
const editShortDescValue = ref('');
const editDescValue = ref('');
const editSpecsValue = ref('');
const editPriceValue = ref<number>(0);

const nameInputRef = ref<HTMLInputElement | null>(null);
const priceInputRef = ref<HTMLInputElement | null>(null);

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

const startEditing = (field: 'name' | 'short_description' | 'description' | 'specifications' | 'price') => {
  if (!canEditProductFromStorefront.value) return;
  
  editingField.value = field;
  
  if (field === 'name') {
    editNameValue.value = product.value?.name || '';
    nextTick(() => {
      nameInputRef.value?.focus();
    });
  } else if (field === 'short_description') {
    editShortDescValue.value = product.value?.short_description || '';
  } else if (field === 'description') {
    editDescValue.value = product.value?.description || '';
  } else if (field === 'price') {
    editPriceValue.value = product.value?.current_selling_price ?? product.value?.price ?? 0;
    nextTick(() => {
      priceInputRef.value?.focus();
    });
  } else if (field === 'specifications') {
    const specs = product.value?.specifications;
    if (typeof specs === 'string') {
      editSpecsValue.value = specs;
    } else if (typeof specs === 'object' && specs !== null) {
      const entries = Object.entries(specs);
      if (entries.length > 0) {
        const rows = entries
          .map(([k, v]) => `<tr><td class="font-bold border border-border p-2">${k}</td><td class="border border-border p-2">${v}</td></tr>`)
          .join('');
        editSpecsValue.value = `<table class="w-full border-collapse border border-border"><thead><tr class="bg-muted/50"><th class="border border-border p-2 text-left font-bold">Attribute</th><th class="border border-border p-2 text-left font-bold">Specification</th></tr></thead><tbody>${rows}</tbody></table>`;
      } else {
        editSpecsValue.value = '';
      }
    } else {
      editSpecsValue.value = '';
    }
  }
};

const cancelEditing = () => {
  editingField.value = null;
  isFieldSaving.value = null;
};

const saveField = async (field: 'name' | 'short_description' | 'description' | 'specifications' | 'price') => {
  if (isFieldSaving.value === field) return; // Prevent duplicate submissions
  
  const targetProduct = product.value;
  if (!targetProduct) return;
  
  const targetIdentifier = targetProduct.id ?? targetProduct.slug ?? slug.value;
  if (!targetIdentifier) return;
  
  let hasChanged = false;
  const payload: Partial<UpdateProductPayload> = {};
  
  if (field === 'name') {
    const newVal = editNameValue.value.trim();
    const oldVal = (targetProduct.name || '').trim();
    if (newVal && newVal !== oldVal) {
      payload.name = newVal;
      hasChanged = true;
    }
  } else if (field === 'short_description') {
    const newVal = editShortDescValue.value;
    const oldVal = targetProduct.short_description || '';
    if (!isHtmlEquivalent(newVal, oldVal)) {
      payload.short_description = newVal;
      hasChanged = true;
    }
  } else if (field === 'description') {
    const newVal = editDescValue.value;
    const oldVal = targetProduct.description || '';
    if (!isHtmlEquivalent(newVal, oldVal)) {
      payload.description = newVal;
      hasChanged = true;
    }
  } else if (field === 'specifications') {
    const newVal = editSpecsValue.value;
    let oldVal = '';
    const specs = targetProduct.specifications;
    if (typeof specs === 'string') {
      oldVal = specs;
    } else if (typeof specs === 'object' && specs !== null) {
      const entries = Object.entries(specs);
      if (entries.length > 0) {
        const rows = entries
          .map(([k, v]) => `<tr><td class="font-bold border border-border p-2">${k}</td><td class="border border-border p-2">${v}</td></tr>`)
          .join('');
        oldVal = `<table class="w-full border-collapse border border-border"><thead><tr class="bg-muted/50"><th class="border border-border p-2 text-left font-bold">Attribute</th><th class="border border-border p-2 text-left font-bold">Specification</th></tr></thead><tbody>${rows}</tbody></table>`;
      }
    }
    
    if (!isHtmlEquivalent(newVal, oldVal)) {
      payload.specifications = newVal;
      hasChanged = true;
    }
  } else if (field === 'price') {
    const newVal = editPriceValue.value;
    const oldVal = targetProduct.current_selling_price ?? targetProduct.price ?? 0;
    if (newVal !== oldVal) {
      payload.current_selling_price = newVal;
      hasChanged = true;
    }
  }

  if (!hasChanged) {
    editingField.value = null;
    return;
  }

  isFieldSaving.value = field;

  try {
    const updated = await productService.updateProduct(String(targetIdentifier), payload);
    toastSuccess('Product updated successfully.');
    
    if (product.value) {
      if (field === 'name') {
        product.value.name = updated.name;
      } else if (field === 'short_description') {
        product.value.short_description = updated.short_description;
      } else if (field === 'description') {
        product.value.description = updated.description;
      } else if (field === 'specifications') {
        product.value.specifications = updated.specifications;
      } else if (field === 'price') {
        if (updated.current_selling_price !== undefined) {
          product.value.current_selling_price = updated.current_selling_price;
        }
      }
    }
    
    editingField.value = null;
  } catch (err: any) {
    handleApiError(err, 'Failed to update product.');
  } finally {
    isFieldSaving.value = null;
  }
};

// Inline availability edit (issue #540): authorized editors flip the
// product's availability (In Stock / Out of Stock / Coming Soon) from the
// availability chip, the same status menu the admin products table uses.
// Triple-gated like every other inline edit on this page, and refused in
// the handler as well — the backend PATCH is the enforcement boundary.
const isAvailabilitySaving = ref(false);

const changeAvailability = async (flags: ProductAvailabilityFlags) => {
  if (!canEditProductFromStorefront.value || isAvailabilitySaving.value) return;

  const targetProduct = product.value;
  if (!targetProduct) return;
  if (
    targetProduct.is_out_of_stock === flags.is_out_of_stock
    && targetProduct.is_upcoming === flags.is_upcoming
  ) {
    return;
  }

  const targetIdentifier = targetProduct.id ?? targetProduct.slug ?? slug.value;
  if (!targetIdentifier) return;

  isAvailabilitySaving.value = true;
  try {
    // Strict minimal PATCH: only the availability flags (both, since the
    // menu sets exactly one state — e.g. Coming Soon clears Out of Stock).
    const updated = await productService.updateProduct(String(targetIdentifier), flags);
    toastSuccess('Product updated successfully.');

    if (product.value) {
      if (updated.is_out_of_stock !== undefined) {
        product.value.is_out_of_stock = updated.is_out_of_stock;
      }
      if (updated.is_upcoming !== undefined) {
        product.value.is_upcoming = updated.is_upcoming;
      }
      // A flag change can hide the price block (and its inline price
      // edit) through the page's price-placeholder rule.
      if (editingField.value === 'price') {
        editingField.value = null;
      }
    }
  } catch (err: any) {
    handleApiError(err, 'Failed to update product.');
  } finally {
    isAvailabilitySaving.value = false;
  }
};

// Inline brand edit (issue #659): authorized editors change the product's
// brand from the Brand chip, the same searchable picker pattern the admin
// product form uses (ProductBrandMenu.vue). Triple-gated like every other
// inline edit on this page, and refused in the handler too — the backend
// PATCH is the enforcement boundary.
const isBrandSaving = ref(false);

const changeBrand = async (brand: Brand | null) => {
  if (!canEditProductFromStorefront.value || isBrandSaving.value) return;

  const targetProduct = product.value;
  if (!targetProduct) return;

  const targetIdentifier = targetProduct.id ?? targetProduct.slug ?? slug.value;
  if (!targetIdentifier) return;

  isBrandSaving.value = true;
  try {
    // Strict minimal PATCH: only the brand field. The write endpoint
    // returns `brand` as a bare id rather than a nested object, so the
    // optimistic update below is built from the already-known `brand`
    // (picked from the same list the picker fetched) instead of the
    // PATCH response.
    await productService.updateProduct(String(targetIdentifier), {
      brand: brand ? Number(brand.id) : null
    });
    toastSuccess('Product updated successfully.');

    if (product.value) {
      product.value.brandObj = brand
        ? { id: Number(brand.id), name: brand.name, slug: brand.slug }
        : null;
      product.value.brand = product.value.brandObj ?? '';
    }
  } catch (err: any) {
    handleApiError(err, 'Failed to update product brand.');
  } finally {
    isBrandSaving.value = false;
  }
};

// Inline warranty edit (issue #674): short free text, same triple gate and
// strict minimal PATCH as the brand edit above.
const isWarrantySaving = ref(false);

const changeWarranty = async (value: string) => {
  if (!canEditProductFromStorefront.value || isWarrantySaving.value) return;

  const targetProduct = product.value;
  if (!targetProduct) return;

  const targetIdentifier = targetProduct.id ?? targetProduct.slug ?? slug.value;
  if (!targetIdentifier) return;

  isWarrantySaving.value = true;
  try {
    const updated = await productService.updateProduct(String(targetIdentifier), { warranty: value });
    toastSuccess('Product updated successfully.');
    if (product.value) {
      product.value.warranty = typeof updated?.warranty === 'string' ? updated.warranty : value;
    }
  } catch (err: any) {
    handleApiError(err, 'Failed to update product warranty.');
  } finally {
    isWarrantySaving.value = false;
  }
};

const handleFocusOut = (event: FocusEvent, field: 'short_description' | 'description' | 'specifications') => {
  const container = event.currentTarget as HTMLElement | null;
  const relatedTarget = event.relatedTarget as HTMLElement | null;
  
  if (container && relatedTarget && container.contains(relatedTarget)) {
    return;
  }
  
  requestSave(field);
};
</script>

<template>
  <div class="pb-16 sm:pb-20">
    <!-- Breadcrumbs -->
    <div class="bg-muted/30 border-b">
      <div class="container mx-auto px-4 py-2 sm:py-2.5">
        <UiBreadcrumbs :items="[...categoryBreadcrumbs, { name: product?.name || slug, url: route.path }]" />
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="container mx-auto px-4 mt-6 sm:mt-8 lg:mt-12">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 xl:gap-16">
        <div class="space-y-4">
          <div class="aspect-square rounded-2xl sm:rounded-3xl bg-muted/40 animate-pulse border"></div>
          <div class="flex gap-3">
            <div v-for="i in 4" :key="i" class="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-muted/40 animate-pulse border"></div>
          </div>
        </div>
        <div class="space-y-6">
          <div class="h-4 w-28 bg-muted/60 rounded animate-pulse"></div>
          <div class="h-8 sm:h-12 w-4/5 bg-muted/60 rounded animate-pulse"></div>
          <div class="h-20 w-full bg-muted/40 rounded animate-pulse"></div>
          <div class="h-32 w-full bg-muted/30 rounded-2xl animate-pulse"></div>
        </div>
      </div>
    </div>

    <!-- Error / Not Found / Unavailable State -->
    <div v-else-if="error || !product || isUnavailable" class="container mx-auto px-4 mt-12 sm:mt-16 text-center max-w-lg">
      <div class="p-8 sm:p-12 rounded-3xl bg-card border shadow-sm space-y-6">
        <div class="w-16 h-16 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle class="w-8 h-8" />
        </div>
        <div class="space-y-2">
          <h1 class="text-2xl font-bold font-display">Product Unavailable</h1>
          <p class="text-sm text-muted-foreground leading-relaxed">
            The requested product identifier <span class="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">{{ slug }}</span> is currently unavailable or unlisted in the catalog.
          </p>
        </div>
        <div class="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <UiButton variant="outline" @click="refresh" class="w-full sm:w-auto gap-2">
            <RefreshCw class="w-4 h-4" /> Retry Query
          </UiButton>
          <UiButton to="/products/" class="w-full sm:w-auto gap-2">
            <ArrowLeft class="w-4 h-4" /> Browse Catalog
          </UiButton>
        </div>
      </div>
    </div>

    <!-- Product Loaded Content -->
    <div v-else class="container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 xl:gap-8 items-start">
        <!-- Product details: gallery, info and tabs (scrolls with the page).
             Same white card as the Related products panel beside it. -->
        <div class="lg:col-span-8 xl:col-span-9 min-w-0 bg-card border rounded-2xl p-3 sm:p-5 lg:p-6">
          <div class="grid grid-cols-1 xl:grid-cols-2 gap-8 xl:gap-10">
            <!-- Gallery / Image View -->
            <div class="space-y-3 sm:space-y-4">
              <div class="flex flex-col-reverse sm:flex-row items-center sm:items-start justify-center sm:justify-start gap-2 sm:gap-3">
                <!-- Image Thumbnails (if multiple images exist) -->
                <div 
                  v-if="galleryImages.length > 1" 
                  class="flex sm:flex-col gap-2 sm:gap-3 overflow-x-auto sm:overflow-y-auto max-h-[500px] shrink-0 custom-submenu-scrollbar pb-2 sm:pb-0 pr-0 sm:pr-1 w-full sm:w-auto justify-center sm:justify-start"
                >
                  <button 
                    v-for="(img, idx) in galleryImages" 
                    :key="img.id ?? idx" 
                    @click="img.image && (selectedImage = img.image)"
                    :class="[
                      'w-16 h-16 sm:w-20 sm:h-20 md:w-20 md:h-20 shrink-0 rounded-xl sm:rounded-2xl overflow-hidden border-2 transition-all p-1 bg-muted/20 cursor-pointer',
                      selectedImage === img.image ? 'border-primary ring-2 ring-primary/20' : 'border-muted hover:border-primary/50'
                    ]"
                    :aria-label="img.alt_text ? `View ${img.alt_text}` : `View product image ${idx + 1}`"
                  >
                    <img 
                      :src="thumbnailSrc(img)" 
                      :alt="img.alt_text || `${decodeHtmlEntities(product.name)} thumbnail ${idx + 1}`" 
                      class="w-full h-full object-contain" 
                    />
                  </button>
                </div>

                <!-- Main Product Image -->
                <div class="flex-1 min-w-0 w-full sm:max-w-[380px] lg:max-w-[420px] aspect-square mx-auto sm:mx-0 rounded-2xl sm:rounded-3xl lg:rounded-[2rem] overflow-hidden bg-muted/40 border group relative flex items-center justify-center p-2">
                  <img 
                    v-if="selectedImage" 
                    :src="selectedImageAttrs?.src || selectedImage"
                    :srcset="selectedImageAttrs?.srcset"
                    :sizes="selectedImageAttrs?.sizes"
                    :alt="selectedImageAlt" 
                    class="w-full h-full object-contain transition-transform duration-700 group-hover:scale-105" 
                  />
                  <div v-else class="w-full h-full flex flex-col items-center justify-center p-8 text-center text-muted-foreground/60 space-y-3">
                    <Package class="w-16 h-16 stroke-1 text-muted-foreground/40" />
                    <div class="space-y-1">
                      <p class="font-bold text-sm text-foreground uppercase tracking-wider">{{ decodeHtmlEntities(productBrandName) || decodeHtmlEntities(product.name) }}</p>
                      <p class="text-xs text-muted-foreground">Standard Specification Unit</p>
                    </div>
                  </div>

                  <!-- Badges -->
                  <div class="absolute top-3 left-3 sm:top-6 sm:left-6 flex flex-col gap-2 sm:gap-3">
                    <span v-if="product.isNew" class="bg-primary text-primary-foreground px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-xl">New Arrival</span>
                    <span v-if="!pricePlaceholderLabel && (product.onSale || (product.originalPrice && product.originalPrice > product.price))" class="bg-destructive text-destructive-foreground px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-xl">Promotional Pricing</span>
                    <span v-if="isItemInCart || product.in_cart" class="bg-emerald-600 text-white px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-xl flex items-center gap-1">
                      <Check class="w-3 h-3" /> In Cart
                    </span>
                  </div>
                </div>
              </div>

              <button
                v-if="canManageGallery"
                @click="galleryGalleryRef?.openFullGallery()"
                class="w-full h-10 flex items-center justify-center gap-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 text-sm font-bold cursor-pointer"
              >
                <Images class="w-4 h-4" /> Manage Gallery
              </button>
          
              <ProductImageGallery
                v-if="canManageGallery"
                ref="galleryGalleryRef"
                :product="product"
                :hide-inline-preview="true"
                @gallery-updated="() => refreshProductImages()"
              />
            </div>

            <!-- Info & Actions -->
            <div class="space-y-4 sm:space-y-5 lg:space-y-6">
              <div class="space-y-2 sm:space-y-3">
                <div v-if="product.rating" class="flex flex-wrap items-center gap-2">
                  <div class="flex items-center gap-1.5 px-2.5 py-1 bg-muted/80 rounded-full">
                    <Star class="w-3.5 h-3.5 text-yellow-500 fill-current shrink-0" />
                    <span class="text-xs sm:text-sm font-bold">{{ product.rating }}</span>
                    <span v-if="product.reviewCount" class="text-[11px] sm:text-xs text-muted-foreground">({{ product.reviewCount }} Reviews)</span>
                  </div>
                </div>

                <!-- Product Name Heading / Editor -->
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
                        class="text-2xl font-display font-black tracking-tight leading-snug w-full bg-background border border-input rounded-xl px-3 py-1.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                      />
                      <div v-if="isFieldSaving === 'name'" class="shrink-0">
                        <Loader2 class="w-5 h-5 animate-spin text-primary" />
                      </div>
                    </div>
                  </template>
                  <template v-else>
                    <h1 class="text-2xl font-display font-black tracking-tight leading-snug break-words flex items-center gap-2.5">
                      <span>{{ decodeHtmlEntities(product.name) }}</span>
                      <button 
                        v-if="canEditProductFromStorefront" 
                        @click="startEditing('name')"
                        class="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
                        title="Edit Product Name"
                      >
                        <Edit2 class="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    </h1>
                  </template>
                </div>

                <!-- Metadata & Attributes as Compact Chips -->
                <div class="flex flex-wrap items-center gap-1.5 pt-2 pb-0 border-t mt-1">
                  <!-- Availability Chip (status menu for authorized editors) -->
                  <ProductAvailabilityMenu
                    v-if="canEditProductFromStorefront"
                    :product="product"
                    :toggling="isAvailabilitySaving"
                    @change="changeAvailability"
                  />
                  <div v-else class="inline-flex items-center gap-1.5 px-2 py-0.5 bg-card rounded-md border border-border text-xs">
                    <!--
                    <span class="text-muted-foreground font-medium">Availability:</span>
                    -->
                    <span class="font-semibold text-foreground flex items-center gap-1.5">
                      <span :class="cn('w-1.5 h-1.5 rounded-full shrink-0', product.is_out_of_stock ? 'bg-destructive' : product.is_upcoming ? 'bg-amber-500' : 'bg-emerald-500')"></span>
                      {{ product.is_out_of_stock ? 'Out of Stock' : product.is_upcoming ? 'Coming Soon' : 'In Stock' }}
                    </span>
                  </div>

                  <!-- Brand Chip (editable picker for authorized editors) -->
                  <ProductBrandMenu
                    v-if="canEditProductFromStorefront"
                    :product="product"
                    :toggling="isBrandSaving"
                    @change="changeBrand"
                  />
                  <div v-else class="inline-flex items-center gap-1.5 px-2 py-0.5 bg-card rounded-md border border-border text-xs">
                    <span class="text-muted-foreground font-medium">Brand:</span>
                    <NuxtLink
                      v-if="productBrandName && productBrandSlug"
                      :to="`/brand/${productBrandSlug}/`"
                      class="font-semibold text-primary hover:underline"
                    >
                      {{ decodeHtmlEntities(productBrandName) }}
                    </NuxtLink>
                    <span v-else-if="productBrandName" class="font-semibold text-foreground">
                      {{ decodeHtmlEntities(productBrandName) }}
                    </span>
                    <span v-else class="font-semibold text-muted-foreground/60">
                      N/A
                    </span>
                  </div>

                  <!-- SKU Chip -->
                  <div class="inline-flex items-center gap-1.5 px-2 py-0.5 bg-card rounded-md border border-border text-xs">
                    <span class="text-muted-foreground font-medium">SKU:</span>
                    <span class="font-semibold font-mono text-foreground">
                      {{ product.sku || `ID-${product.id}` }}
                    </span>
                  </div>

                  <!-- Warranty Chip (hidden when empty, except for authorized editors) -->
                  <ProductWarrantyChip
                    :warranty="product.warranty ?? ''"
                    :editable="canEditProductFromStorefront"
                    :saving="isWarrantySaving"
                    @save="changeWarranty"
                  />

                  <!-- Static notice, the same for every product -->
                  <ProductDisclaimer />
                </div>

                <!-- Short Description / Editor -->
                <div class="space-y-1.5 pt-2 border-t mt-1">
                  <div class="flex items-center gap-2" v-if="canEditProductFromStorefront">
                    <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Short Description</span>
                    <button 
                      v-if="editingField !== 'short_description'"
                      @click="startEditing('short_description')"
                      class="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      title="Edit Short Description"
                    >
                      <Edit2 class="w-3 h-3" />
                    </button>
                    <div v-else-if="isFieldSaving === 'short_description'" class="flex items-center gap-1 text-[10px] text-amber-500 font-bold uppercase tracking-wider">
                      <Loader2 class="w-3 h-3 animate-spin" /> Saving...
                    </div>
                  </div>
              
                  <div v-if="editingField === 'short_description'">
                    <div @focusout="handleFocusOut($event, 'short_description')" class="w-full">
                      <UiRichTextEditor 
                        v-model="editShortDescValue"
                        min-height="min-h-[120px]"
                        :disabled="isFieldSaving === 'short_description'"
                        placeholder="Enter short description..."
                      />
                    </div>
                  </div>
                  <div v-else>
                    <div v-if="product.short_description" class="prose prose-sm prose-slate dark:prose-invert max-w-none text-sm text-[14px] text-muted-foreground leading-relaxed" v-html="product.short_description"></div>
                    <div v-else-if="product.description" class="text-sm text-[14px] text-muted-foreground leading-relaxed line-clamp-3" v-html="product.description"></div>
                  </div>
                </div>

                <!-- Value Highlights Grid -->
                <!-- TEMPORARILY DISABLED: Product Detail Value Highlights Grid (Authentic Hardware & Enterprise Reliability) -->
                <!-- Restore when marketing value highlight blocks are required. -->
                <!--
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pt-4 sm:pt-6 border-t mt-4 sm:mt-6">
                  <div class="space-y-1.5 sm:space-y-2">
                    <h4 class="text-xs sm:text-sm font-bold uppercase tracking-widest flex items-center gap-2 text-foreground">
                       <ShieldCheck class="w-4 h-4 text-primary shrink-0" /> Authentic Hardware
                    </h4>
                    <p class="text-xs text-muted-foreground leading-relaxed">Sourced through verified commercial distribution channels with full manufacturer technical compliance.</p>
                  </div>
                  <div class="space-y-1.5 sm:space-y-2">
                    <h4 class="text-xs sm:text-sm font-bold uppercase tracking-widest flex items-center gap-2 text-foreground">
                       <Zap class="w-4 h-4 text-primary shrink-0" /> Enterprise Reliability
                    </h4>
                    <p class="text-xs text-muted-foreground leading-relaxed">Built for continuous operations, tested against standardized workloads to ensure stable thermal and power envelopes.</p>
                  </div>
                </div>
                -->
              </div>

              <!-- Pricing & Actions -->
              <div class="p-3 sm:p-4 lg:p-5 rounded-2xl sm:rounded-3xl bg-muted/30 border border-muted space-y-3 sm:space-y-4">
                <div v-if="pricePlaceholderLabel" class="flex flex-wrap items-baseline gap-2 sm:gap-4">
                  <span class="text-xl sm:text-2xl font-display font-black text-muted-foreground">{{ pricePlaceholderLabel }}</span>
                </div>
                <div v-else class="relative group/edit flex flex-wrap items-baseline gap-2 sm:gap-4">
                  <template v-if="editingField === 'price'">
                    <div class="flex items-center gap-2 w-full sm:w-auto">
                      <div class="relative">
                         <span class="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-slate-400 pointer-events-none">Tk</span>
                         <input 
                          v-model.number="editPriceValue"
                          ref="priceInputRef"
                          type="number"
                          @blur="requestSave('price')"
                          @keydown.enter="saveField('price')"
                          @keydown.esc="cancelEditing"
                          :disabled="isFieldSaving === 'price'"
                          class="text-xl sm:text-2xl font-display font-black tracking-tight leading-snug w-[200px] sm:w-[240px] bg-background border border-input rounded-xl pl-10 sm:pl-12 pr-3 py-1.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                        />
                      </div>
                      <div v-if="isFieldSaving === 'price'" class="flex items-center gap-1.5 text-xs text-amber-500 font-bold uppercase tracking-wider shrink-0 px-2 py-1">
                        <Loader2 class="w-4 h-4 animate-spin" />
                      </div>
                    </div>
                  </template>
                  <template v-else>
                    <div class="flex items-center gap-2">
                      <span class="text-xl sm:text-2xl font-display font-black text-foreground group-hover/edit:text-primary transition-colors">
                        {{ formatCurrency(product.current_selling_price || product.price) }}
                      </span>
                      <button 
                        v-if="canEditProductFromStorefront"
                        @click="startEditing('price')"
                        class="opacity-0 group-hover/edit:opacity-100 p-1.5 sm:p-2 bg-muted hover:bg-primary/20 rounded-lg text-muted-foreground hover:text-primary transition-all cursor-pointer"
                        title="Edit Price"
                      >
                        <Edit2 class="w-4 h-4" />
                      </button>
                    </div>
                    <span v-if="product.originalPrice && product.originalPrice > (product.current_selling_price || product.price)" class="text-xs sm:text-sm text-muted-foreground line-through decoration-destructive/30">
                      {{ formatCurrency(product.originalPrice) }}
                    </span>
                    <span v-if="product.originalPrice && product.originalPrice > (product.current_selling_price || product.price)" class="px-2 py-0.5 bg-green-500/10 text-green-600 dark:text-green-400 text-[11px] font-bold rounded-md">
                      SAVE {{ Math.round((1 - (product.current_selling_price || product.price) / product.originalPrice) * 100) }}%
                    </span>
                  </template>
                </div>

                <!-- Price History Timeline (Public Safe: price & changed_at only) -->
                <div v-if="!pricePlaceholderLabel && product.price_histories && product.price_histories.length > 0" class="space-y-2 text-xs text-muted-foreground bg-background/60 p-2.5 rounded-xl border border-border/40">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2 font-medium text-foreground">
                      <Clock class="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>Price History</span>
                    </div>
                    <span class="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                      {{ product.price_histories.length }} Record{{ product.price_histories.length > 1 ? 's' : '' }}
                    </span>
                  </div>
                  <div class="divide-y divide-border/20 max-h-32 overflow-y-auto pr-1 space-y-1 pt-1 custom-submenu-scrollbar">
                    <div 
                      v-for="(history, idx) in product.price_histories" 
                      :key="idx" 
                      class="flex items-center justify-between py-1 text-[11px]"
                    >
                      <span class="font-bold text-foreground">{{ formatCurrency(Number(history.price)) }}</span>
                      <span class="text-muted-foreground">{{ formatDate(history.changed_at) }}</span>
                    </div>
                  </div>
                </div>

                <div ref="buyRowRef" class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
                  <div class="flex items-center justify-between sm:justify-start gap-3 bg-background border h-10 sm:h-11 rounded-xl px-3 py-1.5 w-full sm:w-auto shrink-0">
                    <button 
                      @click="quantity = Math.max(1, quantity - 1)" 
                      class="p-1.5 hover:bg-muted rounded-lg transition-colors cursor-pointer" 
                      aria-label="Decrease quantity"
                    >
                      <Minus class="w-4 h-4" />
                    </button>
                    <span class="font-bold text-center min-w-[2rem] text-sm">{{ quantity }}</span>
                    <button 
                      @click="quantity++" 
                      class="p-1.5 hover:bg-muted rounded-lg transition-colors cursor-pointer" 
                      aria-label="Increase quantity"
                    >
                      <Plus class="w-4 h-4" />
                    </button>
                  </div>
              
                  <UiButton
                    @click="addToCart"
                    :disabled="availability?.buyDisabled ?? true"
                    class="h-10 sm:h-11 w-full sm:w-auto sm:flex-grow px-4 sm:px-6 gap-2 rounded-xl text-sm sm:text-base font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ShoppingCart class="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    {{ availability?.buyLabel ?? 'Buy Now' }}
                  </UiButton>
                </div>

                <!-- Trust Badges -->
                <!--
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-4 border-t">
                  <div v-for="(item, idx) in [
                    { icon: Truck, text: 'Express Delivery' },
                    { icon: ShieldCheck, text: 'Official Warranty' },
                    { icon: RotateCcw, text: 'Return Policy' },
                    { icon: Info, text: 'All Taxes Included' }
                  ]" :key="idx" class="flex flex-col items-center text-center gap-1.5 p-1.5 rounded-xl">
                    <component :is="item.icon" class="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground shrink-0" />
                    <span class="text-[10px] sm:text-[11px] font-bold uppercase text-muted-foreground leading-tight">{{ item.text }}</span>
                  </div>
                </div>
                -->
              </div>
            </div>
          </div>

          <!-- Details Tabs -->
          <main class="pt-6 sm:pt-8 lg:pt-10 border-t mt-4 sm:mt-6 lg:mt-8">
            <!-- Tabs Navigation: jumps to the section below; activeTab tracks scroll position -->
            <div class="flex border-b scroll-mt-28 overflow-x-auto custom-submenu-scrollbar">
              <button
                v-for="tab in PRODUCT_TABS"
                :key="tab.key"
                @click="scrollToTab(tab.key)"
                :class="cn(
                  'px-4 sm:px-5 lg:px-6 py-2.5 sm:py-3 lg:py-4 text-xs sm:text-sm font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] transition-all relative shrink-0 cursor-pointer',
                  activeTab === tab.key ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                )"
              >
                {{ tab.label }}
                <div v-if="activeTab === tab.key" class="absolute bottom-0 left-0 right-0 h-0.5 sm:h-1 bg-primary rounded-t-full"></div>
              </button>
            </div>

            <!-- Tab Content -->
            <div class="py-4 sm:py-6 lg:py-8 animate-in fade-in slide-in-from-left-4 duration-500">
              <!-- Description Section -->
              <div id="description" class="space-y-6 sm:space-y-8 scroll-mt-28">
                <h3 class="text-[20px] font-display font-bold">Description</h3>
                <div class="flex items-center justify-between border-b pb-2 mb-4" v-if="canEditProductFromStorefront">
                  <span class="text-xs font-bold uppercase tracking-wider text-muted-foreground">Description Control</span>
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
                      placeholder="Enter description..."
                    />
                  </div>
                </div>
                <div v-else>
                  <div class="prose prose-sm prose-slate dark:prose-invert max-w-none">
                    <div v-if="product.description" v-html="product.description" class="text-sm text-[14px] text-muted-foreground leading-relaxed"></div>
                    <p v-else class="text-sm text-[14px] text-muted-foreground leading-relaxed">
                      Authentic hardware component engineered to rigorous enterprise standards with comprehensive manufacturer validation.
                    </p>
                  </div>
                </div>
              </div>

              <!-- Specification Section -->
              <div id="specification" class="space-y-4 sm:space-y-6 scroll-mt-28 mt-8 sm:mt-10">
                <h3 class="text-[20px] font-display font-bold">Specification</h3>
                <div class="flex items-center justify-between border-b pb-2 mb-4" v-if="canEditProductFromStorefront">
                  <span class="text-xs font-bold uppercase tracking-wider text-muted-foreground">Specifications Control</span>
                  <button 
                    v-if="editingField !== 'specifications'"
                    @click="startEditing('specifications')"
                    class="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                    title="Edit Specifications"
                  >
                    <Edit2 class="w-3.5 h-3.5" />
                    <span>Edit Specifications</span>
                  </button>
                  <div v-else-if="isFieldSaving === 'specifications'" class="flex items-center gap-1.5 text-xs text-amber-500 font-bold uppercase tracking-wider">
                    <Loader2 class="w-3.5 h-3.5 animate-spin" /> Saving...
                  </div>
                </div>

                <div v-if="editingField === 'specifications'">
                  <div @focusout="handleFocusOut($event, 'specifications')" class="w-full">
                    <UiRichTextEditor 
                      v-model="editSpecsValue"
                      min-height="min-h-[220px]"
                      :disabled="isFieldSaving === 'specifications'"
                      :allow-tables="true"
                      placeholder="Enter specifications HTML..."
                    />
                  </div>
                </div>
                <div v-else class="space-y-4 sm:space-y-6">
                  <!-- Structured attributes grouped by specification section -->
                  <div v-if="attributeSpecGroups.length > 0" class="bg-card border rounded-2xl sm:rounded-[2.5rem] overflow-hidden">
                    <section v-for="group in attributeSpecGroups" :key="group.name">
                      <h3 class="px-4 sm:px-6 lg:px-8 py-2.5 bg-muted/50 border-b border-muted text-[20px] font-bold tracking-tight text-foreground">
                        {{ group.name }}
                      </h3>
                      <dl class="grid grid-cols-1">
                        <div
                          v-for="row in group.rows"
                          :key="row.id"
                          class="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 px-4 sm:px-6 lg:px-8 gap-1 sm:gap-4 border-b border-muted transition-colors hover:bg-muted/30"
                        >
                          <dt class="text-muted-foreground font-bold uppercase tracking-widest text-[10px] sm:text-xs shrink-0">{{ row.label }}</dt>
                          <dd class="font-bold text-sm sm:text-base text-foreground sm:text-right break-words">{{ row.value }}</dd>
                        </div>
                      </dl>
                    </section>
                  </div>

                  <!-- Legacy specifications: fallback when no structured attributes (always shown to editors) -->
                  <template v-if="attributeSpecGroups.length === 0 || canEditProductFromStorefront">
                  <!-- Render HTML specifications if string -->
                  <div v-if="typeof product.specifications === 'string' && product.specifications.trim()" class="prose prose-slate dark:prose-invert max-w-none">
                    <div v-html="product.specifications" class="text-base text-muted-foreground bg-card border rounded-2xl sm:rounded-[2.5rem] p-4 sm:p-6 overflow-x-auto"></div>
                  </div>

                  <!-- Fallback to normalized specs if it's an array/object -->
                  <div v-else-if="normalizedSpecs.length > 0" class="bg-card border rounded-2xl sm:rounded-[2.5rem] overflow-hidden">
                    <div class="grid grid-cols-1">
                      <div 
                        v-for="(spec, idx) in normalizedSpecs" 
                        :key="spec.key" 
                        :class="cn(
                          'flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 px-4 sm:px-6 lg:px-8 gap-1 sm:gap-4 transition-colors hover:bg-muted/30',
                          idx !== normalizedSpecs.length - 1 && 'border-b border-muted'
                        )"
                      >
                        <span class="text-muted-foreground font-bold uppercase tracking-widest text-[10px] sm:text-xs shrink-0">{{ spec.key }}</span>
                        <span class="font-bold text-sm sm:text-base lg:text-lg text-foreground sm:text-right break-words">{{ spec.value }}</span>
                      </div>
                    </div>
                  </div>

                  <!-- Empty Specs State -->
                  <div v-else-if="attributeSpecGroups.length === 0" class="p-8 sm:p-12 text-center bg-card border rounded-2xl sm:rounded-[2.5rem] space-y-3">
                    <Layers class="w-10 h-10 mx-auto text-muted-foreground/50" />
                    <p class="text-sm font-semibold text-foreground">Detailed technical specifications will be posted shortly.</p>
                    <p class="text-xs text-muted-foreground">Contact technical support for specific electrical or dimensional parameters.</p>
                  </div>
                  </template>
                </div>
              
                <div class="flex items-start sm:items-center gap-3 sm:gap-4 p-4 sm:p-5 lg:p-6 bg-primary/5 rounded-2xl sm:rounded-3xl border border-primary/10">
                   <Info class="w-5 h-5 sm:w-6 sm:h-6 text-primary shrink-0 mt-0.5 sm:mt-0" />
                   <p class="text-xs sm:text-sm text-muted-foreground font-medium leading-relaxed">Specifications are manufacturer certified. Actual system performance may vary with integration topology and environmental parameters.</p>
                </div>
              </div>

              <!-- Reviews Section -->
              <CommerceProductReviews
                id="reviews"
                class="block scroll-mt-28 mt-8 sm:mt-10"
                :product-id="product.id"
                :product-name="decodeHtmlEntities(product.name)"
              />

              <!-- FAQs Section -->
              <CommerceProductQuestions
                id="faqs"
                class="block scroll-mt-28 mt-8 sm:mt-10"
                :product-id="product.id"
                :product-name="decodeHtmlEntities(product.name)"
              />
            </div>
          </main>
        </div>

        <!-- Related products: sticky column with its own scroll on desktop -->
        <aside
          class="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)] flex flex-col bg-card border rounded-2xl overflow-hidden"
          aria-labelledby="related-products-heading"
        >
          <div class="px-4 py-3 border-b shrink-0">
            <h3 id="related-products-heading" class="text-[20px] font-display font-bold">Related <span class="text-primary italic">Products</span></h3>
          </div>

          <div class="flex-1 min-h-0 lg:overflow-y-auto lg:overscroll-contain related-products-scroll p-1.5">
            <div v-if="showRelatedSkeleton" class="space-y-1.5 p-1" aria-busy="true">
              <div v-for="n in 6" :key="n" class="h-[84px] rounded-xl bg-muted/40 animate-pulse" />
            </div>
            <template v-else-if="relatedProducts.length > 0">
              <div class="divide-y divide-border/60">
                <CommerceRelatedProductRow
                  v-for="p in relatedProducts"
                  :key="p.id"
                  :product="p"
                />
              </div>
              <UiInfiniteScroll
                v-if="isDesktopLayout"
                :has-more="relatedHasMore"
                :is-loading="isRelatedFetchingMore"
                :error="relatedError"
                :show-end-text="false"
                @load-more="loadMoreRelated"
                @retry="loadMoreRelated"
              />
            </template>
            <div v-else class="m-2 p-6 bg-muted/20 rounded-xl border border-dashed text-center">
              <p class="text-xs text-muted-foreground">Browse our full hardware catalog for matching components.</p>
            </div>
          </div>

          <div class="p-2 border-t shrink-0">
            <UiButton variant="ghost" class="w-full rounded-full font-bold group h-10 text-xs" :to="categoryUrl">
              View Category Products <ChevronRight class="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </UiButton>
          </div>
        </aside>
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

    <ProductStickyBuyBar
      v-if="product && !isUnavailable"
      :visible="!isBuyRowVisible"
      :price="Number(product.current_selling_price || product.price)"
      :in-cart="isItemInCart"
      :out-of-stock="product.is_out_of_stock"
      :upcoming="product.is_upcoming"
      :price-placeholder="pricePlaceholderLabel"
      @buy="addToCart"
    />
  </div>
</template>

<style scoped>
/* The related column scrolls without a visible scrollbar, like the dashboard's pie-chart legends. */
.related-products-scroll {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.related-products-scroll::-webkit-scrollbar {
  display: none;
}
</style>
