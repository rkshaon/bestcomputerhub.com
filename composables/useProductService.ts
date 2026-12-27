// File: /composables/useProductService.ts
import { getProductPriceInfo } from '@/utils/productPrice';
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { products as initialProducts, categories, brands } from '@/mock/data';
import { isMockModeEnabled } from '@/utils/mockMode';
import type {
  Product,
  ProductOverview,
  ProductBulkBrandResult,
  ProductBulkWarrantyResult,
  ProductDiscountPayload,
  ProductBulkDiscountResult,
  ProductBulkDiscountRemoveResult,
  ProductBrandRef,
  ProductCategoryRef,
  ProductImage,
  ProductPriceHistoryItem,
  Category,
  Brand,
  PaginatedResponse,
  ProductFilters,
  CreateProductPayload,
  UpdateProductPayload,
  BulkUploadProductImagesPayload,
  BulkUploadProductImageItem,
  ProductImageSummaryResponse,
  TopSellingProductsReport,
  RestockInsightReport,
  ProductBulkCategoriesItem,
  ProductBulkCategoriesResponse,
  ProductBulkCategoriesQuery
} from '@/types';
import { isNonSquareAspect, isExceedingResolution } from '@/utils/imageValidation';
import { appendAttributeParams } from '@/utils/attributeFilters';
import { useRuntimeConfig } from '#app';

const PRODUCTS_STORAGE_KEY = 'techcore_mock_products_registry';

/**
 * Merges bulk category assignments returned by GET /api/v1/products/categories/
 * onto Product records using product_id or product_slug without mutating inputs.
 */
export const mergeProductCategories = (
  productsList: Product[],
  categoryEntries: ProductBulkCategoriesItem[]
): Product[] => {
  if (!Array.isArray(productsList) || productsList.length === 0) {
    return productsList;
  }

  const byId = new Map<string, ProductCategoryRef[]>();
  const bySlug = new Map<string, ProductCategoryRef[]>();

  for (const entry of categoryEntries || []) {
    if (!entry) continue;
    const normalizedCategories: ProductCategoryRef[] = Array.isArray(entry.categories)
      ? entry.categories
          .filter((c): c is ProductCategoryRef => Boolean(c && typeof c === 'object' && String(c.name || '').trim()))
          .map((c) => ({
            id: c.id,
            name: String(c.name),
            slug: String(c.slug || '')
          }))
      : [];

    if (entry.product_id !== undefined && entry.product_id !== null) {
      byId.set(String(entry.product_id), normalizedCategories);
    }
    if (entry.product_slug) {
      bySlug.set(String(entry.product_slug).trim(), normalizedCategories);
    }
  }

  return productsList.map((product) => {
    const matched =
      byId.get(String(product.id)) ??
      (product.slug ? bySlug.get(String(product.slug).trim()) : undefined);

    if (!matched) {
      return product;
    }

    const joinedNames = matched.map((c) => c.name.trim()).filter(Boolean).join(', ');
    return {
      ...product,
      categories: matched,
      category: joinedNames
    };
  });
};

// Maps backend response product schema if required to match Product interface.
// Module-level (not a composable closure) so it can be imported directly by
// other services - e.g. useSystemBuilderService's step products - without
// instantiating useApiClient/useRuntimeConfig, which breaks outside an SSR
// request context.
export const mapProductResponse = (p: any): Product => {
  if (!p) return p;

  // Fallback images matching Technical Premium design language
  const techImages = [
    'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&h=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&h=600&fit=crop&q=80'
  ];
  const imageIndex = p.id ? (Math.abs(Number(p.id) || 0) % techImages.length) : 0;
  const fallbackImage = techImages[imageIndex] || techImages[0];

  const priceVal = p.current_selling_price !== undefined && p.current_selling_price !== null
    ? Number(p.current_selling_price)
    : Number(p.price ?? 0);
  // `priceVal` is the regular price. A discount that applies now makes `price`
  // (what the customer pays) lower and exposes the regular price as `originalPrice`.
  const priceInfo = getProductPriceInfo(p);

  let defaultImg: any = p.default_image || null;
  let primaryImgUrl = '';

  if (defaultImg) {
    if (typeof defaultImg === 'object' && defaultImg.image) {
      primaryImgUrl = defaultImg.image;
    } else if (typeof defaultImg === 'string') {
      primaryImgUrl = defaultImg;
    }
  } else if (Array.isArray(p.images) && p.images.length > 0) {
    primaryImgUrl = typeof p.images[0] === 'string' ? p.images[0] : (p.images[0]?.image || '');
  } else if (p.image) {
    primaryImgUrl = typeof p.image === 'string' ? p.image : '';
  }

  const categoryNamesFromList = Array.isArray(p.categories)
    ? p.categories
        .map((c: any) => (c && typeof c === 'object' ? String(c.name || '').trim() : ''))
        .filter(Boolean)
    : [];

  let originObj = p.origin || null;
  let catName = categoryNamesFromList.join(', ');
  if (!catName && originObj) {
    if (typeof originObj === 'object') {
      catName = originObj.name || '';
    } else if (typeof originObj === 'string') {
      catName = originObj;
    }
  } else if (!catName && p.category && p.category !== 'General') {
    if (typeof p.category === 'object') {
      catName = p.category.name || '';
    } else if (typeof p.category === 'string') {
      catName = p.category;
    }
  }

  const avgRating = p.average_rating !== undefined && p.average_rating !== null
    ? Number(p.average_rating)
    : Number(p.rating ?? 0);

  const totReviews = p.total_reviews !== undefined && p.total_reviews !== null
    ? Number(p.total_reviews)
    : Number(p.reviewCount ?? p.review_count ?? 0);

  const mappedImages = Array.isArray(p.images) && p.images.length
    ? p.images.map((img: any) => typeof img === 'string' ? img : (img?.image || '')).filter(Boolean)
    : (primaryImgUrl ? [primaryImgUrl] : []);

  const getBrandName = (b: any): string => {
    if (typeof b === 'object' && b !== null) return b.name || '';
    return b ? String(b) : '';
  };

  let brandObj: any = null;
  let brandVal: string | ProductBrandRef = '';

  if (p.brand && typeof p.brand === 'object') {
    brandObj = {
      id: p.brand.id ?? '',
      name: p.brand.name || '',
      slug: p.brand.slug || ''
    };
    brandVal = brandObj;
  } else if (p.brand && String(p.brand).trim()) {
    brandVal = String(p.brand).trim();
    brandObj = {
      id: '',
      name: String(p.brand).trim(),
      slug: String(p.brand).trim().toLowerCase().replace(/\s+/g, '-')
    };
  } else {
    brandObj = null;
    brandVal = '';
  }

  return {
    id: String(p.id ?? ''),
    name: p.name ?? '',
    slug: p.slug || `product-${p.id || 'item'}`,
    legacy_id: p.legacy_id !== undefined ? p.legacy_id : null,
    description: p.description !== undefined && p.description !== null ? String(p.description) : '',
    short_description: p.short_description !== undefined && p.short_description !== null ? String(p.short_description) : '',
    price: priceInfo.isOnSale ? priceInfo.price : priceVal,
    current_selling_price: priceVal,
    originalPrice: priceInfo.originalPrice
      ?? (p.originalPrice ? Number(p.originalPrice) : (p.original_price ? Number(p.original_price) : undefined)),
    effective_price: priceInfo.price,
    discount_percent: priceInfo.discountPercent,
    discount_ends_at: priceInfo.endsAt,
    is_on_sale: priceInfo.isOnSale,
    campaign: p.campaign ?? null,
    scheduled_campaign: p.scheduled_campaign ?? null,
    discount_type: p.discount_type ?? null,
    discount_value: p.discount_value ?? null,
    discount_starts_at: p.discount_starts_at ?? null,
    category: catName,
    subCategory: String(p.subCategory ?? p.sub_category ?? ''),
    brand: brandVal,
    brandObj: brandObj,
    images: mappedImages,
    default_image: defaultImg || (primaryImgUrl ? { image: primaryImgUrl, alt_text: p.name ?? '' } : null),
    origin: originObj || (typeof p.category === 'object' ? p.category : null),
    categories: Array.isArray(p.categories)
      ? p.categories
      : (originObj?.id ? [originObj] : (typeof p.category === 'number' ? [p.category] : [])),
    average_rating: avgRating,
    rating: avgRating,
    total_reviews: totReviews,
    reviewCount: totReviews,
    in_cart: Boolean(p.in_cart),
    is_active: p.is_active !== undefined ? Boolean(p.is_active) : true,
    is_out_of_stock: Boolean(p.is_out_of_stock),
    is_upcoming: Boolean(p.is_upcoming),
    warranty: typeof p.warranty === 'string' ? p.warranty : '',
    specifications: p.specifications ?? {},
    attributes: Array.isArray(p.attributes) ? p.attributes : undefined,
    features: Array.isArray(p.features) ? p.features : [],
    isNew: Boolean(p.isNew ?? p.is_new ?? false),
    isFeatured: Boolean(p.isFeatured ?? p.is_featured ?? false),
    onSale: priceInfo.isOnSale || Boolean(p.onSale ?? p.on_sale ?? false),
    sku: p.sku || `SKU-${p.id || 'N/A'}`,
    created_at: p.created_at || '',
    updated_at: p.updated_at || '',
    deleted_at: p.deleted_at !== undefined ? p.deleted_at : null,
    created_by: p.created_by !== undefined ? p.created_by : null,
    updated_by: p.updated_by !== undefined ? p.updated_by : null
  };
};

export const useProductService = () => {
  const apiClient = useApiClient();
  const isLoading = ref(false);
  const errorMsg = ref<string | null>(null);

  // Initialize mock products in localStorage for state preservation
  const getMockProducts = (): Product[] => {
    if (typeof window === 'undefined') return initialProducts;
    try {
      const stored = localStorage.getItem(PRODUCTS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(initialProducts));
      return initialProducts;
    } catch {
      return initialProducts;
    }
  };

  const saveMockProducts = (updatedList: Product[]) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updatedList));
    } catch {}
  };

  const checkMockMode = (): boolean => {
    return isMockModeEnabled();
  };

  // ==========================================
  // 1. ASYNCHRONOUS PRODUCTS API ACTIONS
  // ==========================================

  // Fetch paginated products collection matching backend capabilities
  const getProductsList = async (params: ProductFilters = {}): Promise<PaginatedResponse<Product>> => {
    isLoading.value = true;
    errorMsg.value = null;

    const page = params.page || 1;
    const pageSize = params.page_size || 10;
    const search = params.search || params.query || '';
    const categoryFilter = params.category;
    const categoriesFilter = params.categories !== undefined && params.categories !== null
      ? (Array.isArray(params.categories) ? params.categories.filter(Boolean).join(',') : String(params.categories).trim())
      : (params.category !== undefined && params.category !== null && params.category !== '' && /^\d+$/.test(String(params.category).trim()) ? String(params.category).trim() : undefined);
    const brandFilter = params.brands !== undefined && params.brands !== null && String(params.brands).trim() !== ''
      ? params.brands
      : (params.brand !== undefined && params.brand !== null && String(params.brand).trim() !== '' ? params.brand : undefined);
    const minPrice = params.minPrice;
    const maxPrice = params.maxPrice;
    const sort = params.sort;
    const ordering = params.ordering;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 500));
      isLoading.value = false;

      let filtered = [...getMockProducts()];

      if (categoriesFilter) {
        const catIds = categoriesFilter.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
        if (catIds.length > 0) {
          filtered = filtered.filter(p => {
            const origId = p.origin?.id !== undefined && p.origin?.id !== null ? String(p.origin.id).toLowerCase() : '';
            const catName = String(p.category || '').toLowerCase();
            const subName = String(p.subCategory || '').toLowerCase();
            const pCategories = Array.isArray(p.categories) ? p.categories.map(c => typeof c === 'object' ? String(c.id ?? c.slug ?? '').toLowerCase() : String(c).toLowerCase()) : [];
            return (origId && catIds.includes(origId)) || catIds.includes(catName) || catIds.includes(subName) || pCategories.some(cid => catIds.includes(cid));
          });
        }
      } else if (categoryFilter) {
        const catStr = String(categoryFilter).toLowerCase();
        filtered = filtered.filter(p => 
          String(p.category).toLowerCase() === catStr || 
          String(p.subCategory).toLowerCase() === catStr
        );
      }

      if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(p => {
          const bStr = typeof p.brand === 'object' && p.brand !== null ? (p.brand.name || '') : String(p.brand || '');
          return p.name.toLowerCase().includes(q) || 
            bStr.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q);
        });
      }

      if (brandFilter) {
        const target = String(brandFilter).trim().toLowerCase();
        const matchedBrand = brands.find((b: Brand) => String(b.id).toLowerCase() === target || b.slug.toLowerCase() === target);
        const targetName = matchedBrand ? matchedBrand.name.toLowerCase() : '';
        const targetSlug = matchedBrand ? matchedBrand.slug.toLowerCase() : '';

        filtered = filtered.filter(p => {
          const bObjId = p.brandObj?.id !== undefined && p.brandObj?.id !== null ? String(p.brandObj.id).trim().toLowerCase() : '';
          const bObjSlug = p.brandObj?.slug ? String(p.brandObj.slug).trim().toLowerCase() : '';
          const bObjName = p.brandObj?.name ? String(p.brandObj.name).trim().toLowerCase() : '';
          const bStr = typeof p.brand === 'object' && p.brand !== null ? (p.brand.name || '') : String(p.brand || '');
          const bSlug = typeof p.brand === 'object' && p.brand !== null ? (p.brand.slug || '') : bStr.trim().toLowerCase().replace(/\s+/g, '-');
          return (
            bObjId === target ||
            bObjSlug === target ||
            bObjName === target ||
            bSlug === target ||
            bStr.trim().toLowerCase() === target ||
            (targetName && bStr.trim().toLowerCase() === targetName) ||
            (targetSlug && bSlug === targetSlug)
          );
        });
      }

      if (minPrice !== undefined) {
        filtered = filtered.filter(p => p.price >= minPrice);
      }

      if (maxPrice !== undefined) {
        filtered = filtered.filter(p => p.price <= maxPrice);
      }

      if (params.isFeatured !== undefined) {
        filtered = filtered.filter(p => p.isFeatured === params.isFeatured);
      }

      if (params.isNew !== undefined) {
        filtered = filtered.filter(p => p.isNew === params.isNew);
      }

      if (params.onSale !== undefined) {
        filtered = filtered.filter(p => p.onSale === params.onSale);
      }

      if (typeof params.is_zero === 'boolean') {
        filtered = filtered.filter(p => (Number(p.current_selling_price ?? p.price ?? 0) === 0) === params.is_zero);
      }

      if (typeof params.is_out_of_stock === 'boolean') {
        filtered = filtered.filter(p => Boolean(p.is_out_of_stock) === params.is_out_of_stock);
      }

      if (typeof params.is_upcoming === 'boolean') {
        filtered = filtered.filter(p => Boolean(p.is_upcoming) === params.is_upcoming);
      }

      // Ordering Sort logic
      const sortKey = ordering || sort;
      if (sortKey === 'price_low' || sortKey === 'price-low-high' || sortKey === 'price') {
        filtered.sort((a, b) => a.price - b.price);
      } else if (sortKey === 'price_high' || sortKey === 'price-high-low' || sortKey === '-price') {
        filtered.sort((a, b) => b.price - a.price);
      } else if (sortKey === 'rating' || sortKey === '-rating') {
        filtered.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
      } else if (sortKey === 'latest' || sortKey === 'newest' || sortKey === '-id') {
        filtered.sort((a, b) => (b.id ? Number(b.id) : 0) - (a.id ? Number(a.id) : 0));
      } else if (sortKey === 'name_asc' || sortKey === 'name') {
        filtered.sort((a, b) => a.name.localeCompare(b.name));
      } else if (sortKey === 'name_desc' || sortKey === '-name') {
        filtered.sort((a, b) => b.name.localeCompare(a.name));
      } else if (sortKey === 'popularity') {
        filtered.sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
      }

      const totalCount = filtered.length;
      const totalPages = Math.ceil(totalCount / pageSize) || 1;
      const startIndex = (page - 1) * pageSize;
      const results = filtered.slice(startIndex, startIndex + pageSize);

      return {
        results,
        count: totalCount,
        page,
        pages: totalPages
      };
    }

    try {
      const qParams = new URLSearchParams();
      qParams.append('page', page.toString());
      qParams.append('page_size', pageSize.toString());

      // Forward categories filter (comma-separated integer IDs)
      if (categoriesFilter) {
        qParams.append('categories', categoriesFilter);
      } else if (categoryFilter !== undefined && categoryFilter !== '') {
        const isNumeric = /^\d+$/.test(categoryFilter.toString());
        if (isNumeric) {
          qParams.append('categories', categoryFilter.toString());
        } else {
          // Append as category_slug and category to support any backend implementation
          qParams.append('category_slug', categoryFilter.toString());
          qParams.append('category', categoryFilter.toString());
        }
      }

      // Forward search keywords
      if (search) {
        qParams.append('search', search);
      }

      if (params.campaign) {
        qParams.append('campaign', params.campaign);
      }

      // Forward brand filter (backend requires: brands=<id>, never brand=<slug>)
      const brandsVal = params.brands !== undefined && params.brands !== null && String(params.brands).trim() !== ''
        ? String(params.brands).trim()
        : (params.brand !== undefined && params.brand !== null && String(params.brand).trim() !== '' ? String(params.brand).trim() : '');
      if (brandsVal) {
        qParams.append('brands', brandsVal);
      }

      // Forward price range filters (standard & alternative casings)
      if (minPrice !== undefined) {
        qParams.append('min_price', minPrice.toString());
        qParams.append('minPrice', minPrice.toString());
      }
      if (maxPrice !== undefined) {
        qParams.append('max_price', maxPrice.toString());
        qParams.append('maxPrice', maxPrice.toString());
      }

      // Forward ordering / sorting options using public contract values
      const targetOrdering = ordering || sort;
      if (targetOrdering) {
        let publicOrdering = targetOrdering;
        if (targetOrdering === 'price-low-high') publicOrdering = 'price_low';
        else if (targetOrdering === 'price-high-low') publicOrdering = 'price_high';
        else if (targetOrdering === 'newest') publicOrdering = 'latest';

        qParams.append('ordering', publicOrdering);
      }

      // Forward boolean is_zero filter strictly (preserve false; omit when undefined)
      if (typeof params.is_zero === 'boolean') {
        qParams.append('is_zero', String(params.is_zero));
      }

      // on_sale=true lists products with a discount applying now (omit when undefined)
      if (typeof params.on_sale === 'boolean') {
        qParams.append('on_sale', String(params.on_sale));
      }

      // Forward boolean is_out_of_stock filter strictly (preserve false; omit when undefined)
      if (typeof params.is_out_of_stock === 'boolean') {
        qParams.append('is_out_of_stock', String(params.is_out_of_stock));
      }

      // has_image / has_category: forward strictly (false lists products missing one)
      if (typeof params.has_image === 'boolean') {
        qParams.append('has_image', String(params.has_image));
      }
      if (typeof params.has_category === 'boolean') {
        qParams.append('has_category', String(params.has_category));
      }
      if (typeof params.has_warranty === 'boolean') {
        qParams.append('has_warranty', String(params.has_warranty));
      }

      // Forward boolean is_upcoming filter strictly (preserve false; omit when undefined)
      if (typeof params.is_upcoming === 'boolean') {
        qParams.append('is_upcoming', String(params.is_upcoming));
      }

      // Forward attribute filters as attr_<attribute-slug>=<value-slug>,...
      appendAttributeParams(qParams, params.attributes);

      const urlSuffix = qParams.toString() ? `?${qParams.toString()}` : '';
      
      // Backend Clarification: ALWAYS append trailing slash to products list API endpoint per enterprise rules
      const response = await apiClient.request<any>(`/api/v1/products/${urlSuffix}`, {
        method: 'GET'
      });

      isLoading.value = false;

      let results: Product[] = [];
      let count = 0;
      let pages = 1;

      if (response && typeof response === 'object') {
        if ('results' in response && Array.isArray(response.results)) {
          results = response.results.map(mapProductResponse);
          count = response.count ?? results.length;
          pages = response.total_pages ?? response.pages ?? Math.ceil(count / pageSize);
        } else if ('data' in response && Array.isArray(response.data)) {
          results = response.data.map(mapProductResponse);
          count = response.total ?? results.length;
          pages = Math.ceil(count / pageSize);
        } else if (Array.isArray(response)) {
          results = response.map(mapProductResponse);
          count = response.length;
          pages = Math.ceil(count / pageSize);
        }
      }

      return {
        results,
        count,
        page,
        pages
      };
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Unable to retrieve matching catalog products.';
      isLoading.value = false;
      throw err;
    }
  };

  /**
   * Fetch assigned categories for a batch of products in one bulk request (GET /api/v1/products/categories/).
   * Accepts either `product_ids` or `slugs` (never both); returns [] without making a request when empty.
   */
  const getProductsCategories = async (
    params: ProductBulkCategoriesQuery
  ): Promise<ProductBulkCategoriesItem[]> => {
    const normalizedIds = Array.from(
      new Set(
        (params?.product_ids || [])
          .map((id) => String(id ?? '').trim())
          .filter((id) => /^\d+$/.test(id) && Number(id) > 0)
      )
    );
    const normalizedSlugs = Array.from(
      new Set(
        (params?.slugs || [])
          .map((slug) => String(slug ?? '').trim())
          .filter(Boolean)
      )
    );

    if (normalizedIds.length > 0 && normalizedSlugs.length > 0) {
      throw new Error('Pass either product_ids or slugs, not both.');
    }

    if (normalizedIds.length === 0 && normalizedSlugs.length === 0) {
      return [];
    }

    if (checkMockMode()) {
      const mockCatalog = getMockProducts();
      const targetProducts =
        normalizedIds.length > 0
          ? mockCatalog.filter((p) => normalizedIds.includes(String(p.id)))
          : mockCatalog.filter((p) => normalizedSlugs.includes(String(p.slug)));

      return targetProducts.map((p) => ({
        product_id: Number(p.id) || 0,
        product_slug: p.slug,
        categories: Array.isArray(p.categories)
          ? p.categories.filter((c): c is ProductCategoryRef => Boolean(c && typeof c === 'object' && c.name))
          : p.category && p.category !== 'General'
            ? [{ id: 0, name: p.category, slug: '' }]
            : []
      }));
    }

    const qParams = new URLSearchParams();
    if (normalizedIds.length > 0) {
      qParams.append('product_ids', normalizedIds.join(','));
    } else {
      qParams.append('slugs', normalizedSlugs.join(','));
    }

    const response = await apiClient.request<ProductBulkCategoriesResponse>(
      `/api/v1/products/categories/?${qParams.toString()}`,
      {
        method: 'GET'
      }
    );

    return Array.isArray(response?.data) ? response.data : [];
  };

  // Fetch detailed product layout
  const getProductDetails = async (idOrSlug: string): Promise<Product> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 400));
      isLoading.value = false;
      const found = getMockProducts().find(p => p.id === idOrSlug || p.slug === idOrSlug);
      if (!found) throw new Error(`Product mapping failed: ID or Slug "${idOrSlug}" not found.`);
      return found;
    }

    try {
      // Backend Clarification: ALWAYS append trailing slash to match enterprise rules
      const response = await apiClient.request<any>(`/api/v1/products/${idOrSlug}/`, {
        method: 'GET'
      });
      isLoading.value = false;
      return mapProductResponse(response);
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical failure loading product specification details.';
      isLoading.value = false;
      throw err;
    }
  };

  // Staff-only price history of one product (needs product_api.view_product):
  // GET /api/v1/products/{id or slug}/price-history/, newest first. The product
  // details response does not carry the history.
  const getProductPriceHistory = (
    idOrSlug: string | number,
    params: { page?: number; page_size?: number } = {}
  ): Promise<PaginatedResponse<ProductPriceHistoryItem>> => {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 1));
    query.set('page_size', String(params.page_size ?? 20));
    return apiClient.request<PaginatedResponse<ProductPriceHistoryItem>>(
      `/api/v1/products/${encodeURIComponent(String(idOrSlug))}/price-history/?${query.toString()}`,
      { method: 'GET' }
    );
  };

  const getAllProductImages = async (
    page: number = 1,
    pageSize: number = 10,
    products?: string,
    filters?: { is_high_resolution?: boolean; is_ratio_mismatch?: boolean }
  ): Promise<PaginatedResponse<ProductImage>> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 300));
      isLoading.value = false;
      const mockProducts = getMockProducts();
      let allImgs: ProductImage[] = [];
      let nextId = 1;

      mockProducts.forEach(p => {
        if (products && products.trim()) {
          const ids = products.split(',').map(s => s.trim());
          if (!ids.includes(String(p.id)) && (!p.slug || !ids.includes(p.slug))) {
            return;
          }
        }
        if (Array.isArray(p.images) && p.images.length > 0) {
          p.images.forEach((img, idx) => {
            const url = typeof img === 'string' ? img : (img as any)?.image;
            if (url) {
              allImgs.push({
                id: nextId++,
                product: p.id,
                image: url,
                alt_text: p.name,
                is_default: idx === 0,
                display_order: idx + 1,
                created_at: new Date().toISOString()
              });
            }
          });
        } else if (p.default_image) {
          const url = typeof p.default_image === 'string' ? p.default_image : (p.default_image as any)?.image;
          if (url) {
            allImgs.push({
              id: nextId++,
              product: p.id,
              image: url,
              alt_text: p.name,
              is_default: true,
              display_order: 1,
              created_at: new Date().toISOString()
            });
          }
        }
      });

      if (filters?.is_high_resolution) {
        allImgs = allImgs.filter(img => {
          if (!img.image) return false;
          let width: number | undefined;
          let height: number | undefined;
          try {
            const parsed = new URL(img.image);
            const w = parsed.searchParams.get('w');
            const h = parsed.searchParams.get('h');
            if (w && !isNaN(Number(w))) width = Number(w);
            if (h && !isNaN(Number(h))) height = Number(h);
          } catch {
            // fallback
          }
          return isExceedingResolution(width, height, 500);
        });
      }

      if (filters?.is_ratio_mismatch) {
        allImgs = allImgs.filter(img => {
          if (!img.image) return false;
          let width: number | undefined;
          let height: number | undefined;
          try {
            const parsed = new URL(img.image);
            const w = parsed.searchParams.get('w');
            const h = parsed.searchParams.get('h');
            if (w && !isNaN(Number(w))) width = Number(w);
            if (h && !isNaN(Number(h))) height = Number(h);
          } catch {
            // fallback
          }
          return isNonSquareAspect(width, height);
        });
      }

      const total = allImgs.length;
      const start = (page - 1) * pageSize;
      const results = allImgs.slice(start, start + pageSize);

      return {
        count: total,
        next: start + pageSize < total ? `?page=${page + 1}` : null,
        previous: page > 1 ? `?page=${page - 1}` : null,
        results,
        page,
        pages: Math.ceil(total / pageSize)
      };
    }

    try {
      const query: Record<string, any> = { page, page_size: pageSize };
      if (products && products.trim()) {
        query.products = products.trim();
      }
      if (filters?.is_high_resolution) {
        query.is_high_resolution = 'true';
      }
      if (filters?.is_ratio_mismatch) {
        query.is_ratio_mismatch = 'true';
      }

      const response = await apiClient.request<PaginatedResponse<ProductImage>>('/api/v1/product-images/', {
        method: 'GET',
        query
      });
      isLoading.value = false;
      return response;
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not fetch product images list.';
      isLoading.value = false;
      throw err;
    }
  };

  // Fetch product images summary: GET /api/v1/product-images/summary/
  const getProductImageSummary = async (): Promise<ProductImageSummaryResponse> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 200));
      isLoading.value = false;
      const mockProducts = getMockProducts();
      const productIds = new Set<string>();
      let totalImages = 0;
      let highResImages = 0;
      let ratioMismatchImages = 0;

      const processImageUrl = (url: string) => {
        let width: number | undefined;
        let height: number | undefined;
        try {
          const parsed = new URL(url);
          const w = parsed.searchParams.get('w');
          const h = parsed.searchParams.get('h');
          if (w && !isNaN(Number(w))) width = Number(w);
          if (h && !isNaN(Number(h))) height = Number(h);
        } catch {
          // not a valid url or simple path
        }
        if (isExceedingResolution(width, height, 500)) {
          highResImages++;
        }
        if (isNonSquareAspect(width, height)) {
          ratioMismatchImages++;
        }
      };

      mockProducts.forEach(p => {
        let hasImages = false;
        if (Array.isArray(p.images) && p.images.length > 0) {
          hasImages = true;
          totalImages += p.images.length;
          p.images.forEach(img => {
            const url = typeof img === 'string' ? img : (img as any)?.image;
            if (url) processImageUrl(url);
          });
        }
        if (p.default_image) {
          if (!hasImages) {
            hasImages = true;
            totalImages += 1;
            const url = typeof p.default_image === 'string' ? p.default_image : (p.default_image as any)?.image;
            if (url) processImageUrl(url);
          }
        }
        if (hasImages) {
          productIds.add(String(p.id));
        }
      });

      return {
        total_products: productIds.size,
        total_product_images: totalImages,
        high_resolution_images: highResImages,
        ratio_mismatch_images: ratioMismatchImages
      };
    }

    try {
      const response = await apiClient.request<ProductImageSummaryResponse>('/api/v1/product-images/summary/', {
        method: 'GET'
      });
      isLoading.value = false;
      return {
        total_products: Number(response?.total_products || 0),
        total_product_images: Number(response?.total_product_images || 0),
        high_resolution_images: Number(response?.high_resolution_images || 0),
        ratio_mismatch_images: Number(response?.ratio_mismatch_images || 0)
      };
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not fetch product images summary.';
      isLoading.value = false;
      throw err;
    }
  };

  // Fetch top selling products report: GET /api/v1/products/top-selling/
  const getTopSellingProducts = async (days: number = 90): Promise<TopSellingProductsReport> => {
    const response = await apiClient.request<
      { success?: boolean; data?: TopSellingProductsReport } & TopSellingProductsReport
    >('/api/v1/products/top-selling/', {
      method: 'GET',
      query: { days }
    });
    const payload = response?.data ?? response;
    return {
      period: payload?.period,
      products: Array.isArray(payload?.products) ? payload.products : []
    };
  };

  // Bulk brand change: POST /api/v1/products/bulk-update-brand/ (needs
  // product_api.change_product). `brandId` null clears the brand; `dryRun`
  // previews without writing. All-or-nothing on the server.
  const bulkUpdateProductBrand = (
    productIds: Array<string | number>,
    brandId: number | null,
    dryRun = false
  ): Promise<ProductBulkBrandResult> =>
    apiClient.request<ProductBulkBrandResult>('/api/v1/products/bulk-update-brand/', {
      method: 'POST',
      body: { product_ids: productIds.map(Number), brand: brandId, dry_run: dryRun }
    });

  // Bulk warranty change: POST /api/v1/products/bulk-update-warranty/ (needs
  // product_api.change_product). An empty `warranty` clears it; `dryRun`
  // previews without writing. All-or-nothing on the server.
  const bulkUpdateProductWarranty = (
    productIds: Array<string | number>,
    warranty: string,
    dryRun = false
  ): Promise<ProductBulkWarrantyResult> =>
    apiClient.request<ProductBulkWarrantyResult>('/api/v1/products/bulk-update-warranty/', {
      method: 'POST',
      body: { product_ids: productIds.map(Number), warranty, dry_run: dryRun }
    });

  // Product discounts (all need product_api.set_product_discount).
  // PUT /products/{id}/discount/ sets or replaces one product's discount and
  // returns the product; DELETE removes it. Give both `starts_at` and `ends_at`
  // for a scheduled discount, neither for a permanent one.
  const setProductDiscount = async (id: string | number, payload: ProductDiscountPayload): Promise<Product> => {
    const response = await apiClient.request<any>(`/api/v1/products/${id}/discount/`, {
      method: 'PUT',
      body: payload
    });
    return mapProductResponse(response?.data ?? response);
  };

  const removeProductDiscount = async (id: string | number): Promise<Product> => {
    const response = await apiClient.request<any>(`/api/v1/products/${id}/discount/`, { method: 'DELETE' });
    return mapProductResponse(response?.data ?? response);
  };

  // Bulk set: 1-100 products, all-or-nothing. A dry run reports what would
  // change and which products are blocked; applying with a blocked product
  // fails with 400 and changes nothing.
  const bulkSetProductDiscount = (
    productIds: Array<string | number>,
    discount: ProductDiscountPayload,
    dryRun = false
  ): Promise<ProductBulkDiscountResult> =>
    apiClient.request<ProductBulkDiscountResult>('/api/v1/products/bulk-set-discount/', {
      method: 'POST',
      body: { product_ids: productIds.map(Number), ...discount, dry_run: dryRun }
    });

  const bulkRemoveProductDiscount = (
    productIds: Array<string | number>,
    dryRun = false
  ): Promise<ProductBulkDiscountRemoveResult> =>
    apiClient.request<ProductBulkDiscountRemoveResult>('/api/v1/products/bulk-remove-discount/', {
      method: 'POST',
      body: { product_ids: productIds.map(Number), dry_run: dryRun }
    });

  // Catalog figures for the products page and dashboard:
  // GET /api/v1/products/reports/overview/ (needs product_api.view_product).
  const getProductsOverview = (): Promise<ProductOverview> =>
    apiClient.request<ProductOverview>('/api/v1/products/reports/overview/', { method: 'GET' });

  // Fetch restock insight report: GET /api/v1/products/reports/restock-insight/
  // A rule-based (velocity vs. stock-on-hand) flag, not an AI prediction.
  const getRestockInsight = async (days: number = 90, coverDays: number = 7): Promise<RestockInsightReport> => {
    const response = await apiClient.request<
      { success?: boolean; data?: RestockInsightReport } & RestockInsightReport
    >('/api/v1/products/reports/restock-insight/', {
      method: 'GET',
      query: { days, cover_days: coverDays }
    });
    const payload = response?.data ?? response;
    return {
      period: payload?.period,
      cover_days: Number(payload?.cover_days ?? coverDays),
      products: Array.isArray(payload?.products) ? payload.products : []
    };
  };

  // Fetch product image gallery: GET /api/v1/products/{id}/product-images/
  const getProductImages = async (idOrSlug: string | number): Promise<ProductImage[]> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 200));
      isLoading.value = false;
      const found = getMockProducts().find(p => String(p.id) === String(idOrSlug) || p.slug === String(idOrSlug));
      if (!found) return [];
      if (Array.isArray(found.images) && found.images.length > 0) {
        return found.images.map((img, idx) => ({
          id: idx + 1,
          image: typeof img === 'string' ? img : (img as any)?.image,
          alt_text: found.name,
          is_default: idx === 0,
          display_order: idx + 1,
          created_at: new Date().toISOString()
        }));
      }
      if (found.default_image) {
        const imgUrl = typeof found.default_image === 'string' ? found.default_image : found.default_image.image;
        const alt = typeof found.default_image === 'object' ? found.default_image.alt_text : found.name;
        if (imgUrl) {
          return [{
            id: 1,
            image: imgUrl,
            alt_text: alt || found.name,
            is_default: true,
            display_order: 1,
            created_at: new Date().toISOString()
          }];
        }
      }
      return [];
    }

    try {
      const response = await apiClient.request<any>(`/api/v1/products/${idOrSlug}/product-images/`, {
        method: 'GET'
      });
      isLoading.value = false;

      let list: any[] = [];
      if (Array.isArray(response)) {
        list = response;
      } else if (response && typeof response === 'object') {
        if (Array.isArray(response.results)) {
          list = response.results;
        } else if (Array.isArray(response.data)) {
          list = response.data;
        }
      }

      return list.map((item: any, idx: number) => ({
        id: item.id ?? idx,
        image: item.image || '',
        alt_text: item.alt_text || '',
        is_default: Boolean(item.is_default),
        display_order: item.display_order !== undefined && item.display_order !== null ? Number(item.display_order) : idx,
        created_at: item.created_at || undefined
      }));
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical failure loading product images.';
      isLoading.value = false;
      throw err;
    }
  };

  const createProductImage = async (payload: { product: string | number; image: File; alt_text?: string; display_order?: number; is_default?: boolean }): Promise<any> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 500));
      isLoading.value = false;
      return {
        id: Math.floor(Math.random() * 100000),
        product: payload.product,
        image: URL.createObjectURL(payload.image),
        alt_text: payload.alt_text || '',
        display_order: payload.display_order ?? 0,
        is_default: payload.is_default || false
      };
    }

    try {
      const formData = new FormData();
      formData.append('product', payload.product.toString());
      formData.append('image', payload.image);
      
      if (payload.alt_text?.trim()) {
        formData.append('alt_text', payload.alt_text.trim());
      }
      if (payload.display_order !== undefined && payload.display_order !== null) {
        formData.append('display_order', payload.display_order.toString());
      }
      if (payload.is_default !== undefined) {
        formData.append('is_default', payload.is_default ? 'true' : 'false');
      }

      const data = await apiClient.request<any>('/api/v1/product-images/', {
        method: 'POST',
        body: formData
      });
      isLoading.value = false;
      return data;
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not upload product image.';
      isLoading.value = false;
      throw err;
    }
  };

  const bulkUploadProductImages = async (payload: BulkUploadProductImagesPayload): Promise<ProductImage[]> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 600));
      isLoading.value = false;
      return payload.images.map((item, idx) => ({
        id: Math.floor(Math.random() * 100000) + idx,
        product: payload.product,
        image: URL.createObjectURL(item.image),
        alt_text: item.alt_text || '',
        display_order: item.display_order ?? idx,
        is_default: Boolean(item.is_default),
        created_at: new Date().toISOString()
      }));
    }

    try {
      const formData = new FormData();
      formData.append('product', payload.product.toString());

      payload.images.forEach((item, index) => {
        formData.append(`images[${index}][image]`, item.image);
        if (item.alt_text?.trim()) {
          formData.append(`images[${index}][alt_text]`, item.alt_text.trim());
        }
        if (item.display_order !== undefined && item.display_order !== null) {
          formData.append(`images[${index}][display_order]`, item.display_order.toString());
        }
        if (item.is_default !== undefined) {
          formData.append(`images[${index}][is_default]`, item.is_default ? 'true' : 'false');
        }
      });

      const response = await apiClient.request<any>('/api/v1/product-images/bulk-upload/', {
        method: 'POST',
        body: formData
      });
      isLoading.value = false;

      let list: any[] = [];
      if (Array.isArray(response)) {
        list = response;
      } else if (response && typeof response === 'object') {
        if (Array.isArray(response.results)) {
          list = response.results;
        } else if (Array.isArray(response.data)) {
          list = response.data;
        }
      }

      return list.map((item: any, idx: number) => ({
        id: item.id ?? idx,
        image: item.image || '',
        alt_text: item.alt_text || '',
        is_default: Boolean(item.is_default),
        display_order: item.display_order !== undefined && item.display_order !== null ? Number(item.display_order) : idx,
        created_at: item.created_at || undefined
      }));
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not bulk upload product images.';
      isLoading.value = false;
      throw err;
    }
  };

  const deleteProductImage = async (id: string | number): Promise<void> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 400));
      isLoading.value = false;
      return;
    }

    try {
      await apiClient.request<void>(`/api/v1/product-images/${id}/`, {
        method: 'DELETE'
      });
      isLoading.value = false;
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not delete product image.';
      isLoading.value = false;
      throw err;
    }
  };

  const updateProductImage = async (id: string | number, payload: { alt_text: string }): Promise<ProductImage> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 400));
      isLoading.value = false;
      return {
        id: Number(id),
        alt_text: payload.alt_text,
        image: '',
        is_default: false,
        display_order: 0
      };
    }

    try {
      const response = await apiClient.request<any>(`/api/v1/product-images/${id}/`, {
        method: 'PATCH',
        body: {
          alt_text: payload.alt_text
        }
      });
      isLoading.value = false;
      return {
        ...response,
        id: response.id ?? id,
        product: response.product,
        image: response.image ?? '',
        alt_text: response.alt_text !== undefined ? response.alt_text : payload.alt_text,
        is_default: Boolean(response.is_default),
        display_order: response.display_order !== undefined && response.display_order !== null ? Number(response.display_order) : 0,
        created_at: response.created_at || undefined
      };
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not update product image.';
      isLoading.value = false;
      throw err;
    }
  };

  const getProductImageDetail = async (id: string | number): Promise<ProductImage | null> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 200));
      isLoading.value = false;
      return null;
    }

    try {
      const response = await apiClient.request<any>(`/api/v1/product-images/${id}/`, {
        method: 'GET'
      });
      isLoading.value = false;
      if (!response) return null;
      return {
        id: response.id ?? id,
        image: response.image || '',
        alt_text: response.alt_text || '',
        is_default: Boolean(response.is_default),
        display_order: response.display_order !== undefined && response.display_order !== null ? Number(response.display_order) : 0,
        created_at: response.created_at || undefined,
        product: response.product
      };
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not fetch product image details.';
      isLoading.value = false;
      return null;
    }
  };

  const reorderProductImage = async (id: string | number, displayOrder: number): Promise<ProductImage> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 300));
      isLoading.value = false;
      return {
        id: Number(id),
        display_order: displayOrder,
        image: '',
        alt_text: '',
        is_default: false
      };
    }

    try {
      const response = await apiClient.request<any>(`/api/v1/product-images/${id}/reorder/`, {
        method: 'POST',
        body: {
          display_order: displayOrder
        }
      });
      isLoading.value = false;
      return {
        id: response.id ?? id,
        image: response.image || '',
        alt_text: response.alt_text || '',
        is_default: Boolean(response.is_default),
        display_order: response.display_order !== undefined && response.display_order !== null ? Number(response.display_order) : displayOrder,
        created_at: response.created_at || undefined
      };
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not reorder product image.';
      isLoading.value = false;
      throw err;
    }
  };

  const setDefaultProductImage = async (id: string | number): Promise<ProductImage> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 300));
      isLoading.value = false;
      return {
        id: Number(id),
        image: '',
        alt_text: '',
        is_default: true,
        display_order: 0
      };
    }

    try {
      const response = await apiClient.request<any>(`/api/v1/product-images/${id}/set-default/`, {
        method: 'POST',
        body: {
          is_default: true
        }
      });
      isLoading.value = false;
      return {
        id: response.id ?? id,
        product: response.product,
        image: response.image || '',
        alt_text: response.alt_text || '',
        is_default: Boolean(response.is_default),
        display_order: response.display_order !== undefined && response.display_order !== null ? Number(response.display_order) : 0,
        created_at: response.created_at || undefined
      };
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not set default product image.';
      isLoading.value = false;
      throw err;
    }
  };

  const replaceProductImage = async (id: string | number, image: File): Promise<ProductImage> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 400));
      isLoading.value = false;
      return {
        id: Number(id),
        image: URL.createObjectURL(image),
        alt_text: '',
        is_default: false,
        display_order: 0
      };
    }

    try {
      const formData = new FormData();
      formData.append('image', image);

      const response = await apiClient.request<any>(`/api/v1/product-images/${id}/replace-image/`, {
        method: 'POST',
        body: formData
      });
      isLoading.value = false;
      return {
        id: response.id ?? id,
        product: response.product,
        image: response.image || '',
        alt_text: response.alt_text || '',
        is_default: Boolean(response.is_default),
        display_order: response.display_order !== undefined && response.display_order !== null ? Number(response.display_order) : 0,
        created_at: response.created_at || undefined
      };
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not replace product image.';
      isLoading.value = false;
      throw err;
    }
  };

  const optimizeProductImage = async (id: string | number): Promise<any> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 400));
      isLoading.value = false;
      return {
        optimized: true,
        original_dimensions: '1920x1080',
        optimized_dimensions: '500x281',
        original_size: '2.5 MB',
        optimized_size: '150 KB'
      };
    }

    try {
      const response = await apiClient.request<any>(`/api/v1/product-images/${id}/optimize/`, {
        method: 'POST'
      });
      isLoading.value = false;
      return response;
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not optimize product image.';
      isLoading.value = false;
      throw err;
    }
  };

  const bulkOptimizeProductImages = async (ids: (string | number)[]): Promise<any> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 600));
      isLoading.value = false;
      return {
        total: ids.length,
        optimized: ids.length,
        skipped: 0,
        failed: 0,
        not_found: 0
      };
    }

    try {
      const qParams = new URLSearchParams();
      ids.forEach(id => {
        qParams.append('ids', String(id));
      });
      const queryStr = qParams.toString() ? `?${qParams.toString()}` : '';

      const response = await apiClient.request<any>(`/api/v1/product-images/bulk-optimize/${queryStr}`, {
        method: 'POST'
      });
      isLoading.value = false;
      return response;
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not bulk optimize product images.';
      isLoading.value = false;
      throw err;
    }
  };

  const recalculateImageResolutions = async (): Promise<any> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 600));
      isLoading.value = false;
      return {
        success: true,
        recalculated: 12,
        message: 'Image resolutions recalculated successfully.'
      };
    }

    try {
      const response = await apiClient.request<any>('/api/v1/product-images/recalculate-resolution/', {
        method: 'POST'
      });
      isLoading.value = false;
      return response;
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical error: Could not recalculate product image resolutions.';
      isLoading.value = false;
      throw err;
    }
  };

  // Administrative / Vendor mutation endpoints
  const createProduct = async (payload: CreateProductPayload | Partial<Product>): Promise<Product> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 600));
      isLoading.value = false;
      
      const list = getMockProducts();
      const generatedSlug = payload.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-') || `prod-${Date.now()}`;
      const productPrice = Number((payload as any).current_selling_price ?? (payload as any).price ?? 0);
      const newProd: Product = {
        id: 'prod_' + Math.floor(Math.random() * 1000000),
        name: payload.name ?? 'Untitled Product',
        slug: generatedSlug,
        description: (payload as any).description ?? '',
        price: productPrice,
        current_selling_price: productPrice,
        originalPrice: (payload as any).originalPrice ? Number((payload as any).originalPrice) : undefined,
        category: (payload as any).category ?? 'components',
        subCategory: (payload as any).subCategory ?? '',
        brand: (payload as any).brand ?? 'TechCore',
        images: (payload as any).images && (payload as any).images.length ? (payload as any).images : ['https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=600&fit=crop&q=80'],
        is_out_of_stock: Boolean((payload as any).is_out_of_stock),
        is_upcoming: Boolean((payload as any).is_upcoming),
        rating: 5.0,
        reviewCount: 0,
        specifications: (payload as any).specifications ?? {},
        features: (payload as any).features ?? [],
        sku: (payload as any).sku ?? `SKU-${Math.floor(Math.random() * 900000 + 100000)}`,
        isNew: true,
        isFeatured: (payload as any).isFeatured ?? false,
        onSale: (payload as any).onSale ?? false
      };
      
      list.push(newProd);
      saveMockProducts(list);
      return newProd;
    }

    try {
      // Backend Clarification: ALWAYS append trailing slash to POST requests
      const response = await apiClient.request<any>('/api/v1/products/', {
        method: 'POST',
        body: payload
      });
      isLoading.value = false;
      return mapProductResponse(response);
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Protocol Failure: Could not register new asset.';
      isLoading.value = false;
      throw err;
    }
  };

  const updateProduct = async (id: string | number, payload: UpdateProductPayload | Partial<Product>): Promise<Product> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 600));
      isLoading.value = false;

      const list = getMockProducts();
      const idx = list.findIndex(p => String(p.id) === String(id) || p.slug === String(id));
      if (idx === -1) throw new Error('Product not registered.');

      const existing = list[idx]!;
      const currentPrice = (payload as any).current_selling_price !== undefined 
        ? Number((payload as any).current_selling_price)
        : ((payload as any).price !== undefined ? Number((payload as any).price) : existing.price);

      const updated: Product = {
        ...existing,
        name: (payload as any).name !== undefined ? (payload as any).name : existing.name,
        price: currentPrice,
        current_selling_price: currentPrice,
        categories: (payload as any).categories !== undefined ? (payload as any).categories : existing.categories,
        description: (payload as any).description !== undefined ? (payload as any).description : existing.description,
        short_description: (payload as any).short_description !== undefined ? (payload as any).short_description : existing.short_description,
        specifications: (payload as any).specifications !== undefined ? (payload as any).specifications : existing.specifications,
        is_out_of_stock: (payload as any).is_out_of_stock !== undefined ? Boolean((payload as any).is_out_of_stock) : existing.is_out_of_stock,
        is_upcoming: (payload as any).is_upcoming !== undefined ? Boolean((payload as any).is_upcoming) : existing.is_upcoming
      };

      list[idx] = updated;
      saveMockProducts(list);
      return updated;
    }

    try {
      // Backend Clarification: ALWAYS append trailing slash to PATCH requests
      const response = await apiClient.request<any>(`/api/v1/products/${id}/`, {
        method: 'PATCH',
        body: payload
      });
      isLoading.value = false;
      return mapProductResponse(response);
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Technical Error: Update operational rejected.';
      isLoading.value = false;
      throw err;
    }
  };

  const deleteProduct = async (id: string | number): Promise<{ success: boolean; message: string }> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 500));
      isLoading.value = false;

      const list = getMockProducts();
      const filtered = list.filter(p => String(p.id) !== String(id) && p.slug !== String(id));
      if (filtered.length === list.length) throw new Error('Asset not registered.');
      saveMockProducts(filtered);
      return { success: true, message: 'Product deleted successfully.' };
    }

    try {
      // Backend Clarification: ALWAYS append trailing slash to DELETE requests
      await apiClient.request<any>(`/api/v1/products/${id}/`, {
        method: 'DELETE'
      });
      isLoading.value = false;
      return { success: true, message: 'Product deleted successfully.' };
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Operation failed: Network error during rejection.';
      isLoading.value = false;
      throw err;
    }
  };


  // ==========================================
  // 2. SYNCHRONOUS FALLBACKS FOR SPA ROUTING
  // ==========================================

  const getProducts = (params?: { 
    category?: string; 
    query?: string;
    brand?: string | number;
    brands?: string | number;
    minPrice?: number;
    maxPrice?: number;
    sort?: string;
  }): Product[] => {
    const activeProducts = getMockProducts();
    let filtered = [...activeProducts];

    if (params?.category) {
      filtered = filtered.filter(p => 
        String(p.category).toLowerCase() === String(params.category).toLowerCase() || 
        String(p.subCategory).toLowerCase() === String(params.category).toLowerCase()
      );
    }

    if (params?.query) {
      const q = params.query.toLowerCase();
      filtered = filtered.filter(p => {
        const bStr = typeof p.brand === 'object' && p.brand !== null ? (p.brand.name || '') : String(p.brand || '');
        return p.name.toLowerCase().includes(q) || 
          bStr.toLowerCase().includes(q);
      });
    }

    const brandParam = params?.brands !== undefined && params?.brands !== null && String(params?.brands).trim() !== ''
      ? params.brands
      : (params?.brand !== undefined && params?.brand !== null && String(params?.brand).trim() !== '' ? params.brand : undefined);

    if (brandParam) {
      const target = String(brandParam).trim().toLowerCase();
      const matchedBrand = getBrands().find(b => String(b.id).toLowerCase() === target || b.slug.toLowerCase() === target);
      const targetName = matchedBrand ? matchedBrand.name.toLowerCase() : '';
      const targetSlug = matchedBrand ? matchedBrand.slug.toLowerCase() : '';

      filtered = filtered.filter(p => {
        const bObjId = p.brandObj?.id !== undefined && p.brandObj?.id !== null ? String(p.brandObj.id).trim().toLowerCase() : '';
        const bStr = typeof p.brand === 'object' && p.brand !== null ? (p.brand.name || '') : String(p.brand || '');
        const bSlug = typeof p.brand === 'object' && p.brand !== null ? (p.brand.slug || '') : bStr.trim().toLowerCase().replace(/\s+/g, '-');
        return (
          bObjId === target ||
          bStr.toLowerCase() === target ||
          bSlug === target ||
          (targetName && bStr.toLowerCase() === targetName) ||
          (targetSlug && bSlug === targetSlug)
        );
      });
    }

    if (params?.minPrice !== undefined) {
      filtered = filtered.filter(p => p.price >= params.minPrice!);
    }

    if (params?.maxPrice !== undefined) {
      filtered = filtered.filter(p => p.price <= params.maxPrice!);
    }

    // Sort logic
    if (params?.sort === 'price-low-high') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (params?.sort === 'price-high-low') {
      filtered.sort((a, b) => b.price - a.price);
    } else if (params?.sort === 'rating') {
      filtered.sort((a, b) => b.rating - a.rating);
    }

    return filtered;
  };

  const getProductBySlug = (slug: string): Product | undefined => {
    return getMockProducts().find(p => p.slug === slug);
  };

  const getProductById = (id: string): Product | undefined => {
    return getMockProducts().find(p => p.id === id);
  };

  const getCategories = (): Category[] => {
    return categories;
  };

  const getFeaturedProducts = (): Product[] => {
    return getMockProducts().filter(p => p.isFeatured);
  };

  const getNewArrivals = (): Product[] => {
    return getMockProducts().filter(p => p.isNew);
  };

  const getOnSaleProducts = (): Product[] => {
    return getMockProducts().filter(p => p.onSale);
  };

  const getBestSellers = (): Product[] => {
    return [...getMockProducts()].sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
  };

  const getBrands = (): Brand[] => {
    return brands;
  };

  return {
    isLoading,
    errorMsg,
    getProductsList,
    getProductsCategories,
    getProductDetails,
    getProductPriceHistory,
    getTopSellingProducts,
    getRestockInsight,
    getProductsOverview,
    bulkUpdateProductBrand,
    bulkUpdateProductWarranty,
    setProductDiscount,
    removeProductDiscount,
    bulkSetProductDiscount,
    bulkRemoveProductDiscount,
    getAllProductImages,
    getProductImageSummary,
    getProductImages,
    getProductImageDetail,
    createProductImage,
    bulkUploadProductImages,
    deleteProductImage,
    updateProductImage,
    reorderProductImage,
    setDefaultProductImage,
    replaceProductImage,
    createProduct,
    updateProduct,
    deleteProduct,
    getProducts,
    getProductBySlug,
    getProductById,
    getCategories,
    getFeaturedProducts,
    getNewArrivals,
    getOnSaleProducts,
    getBestSellers,
    getBrands,
    optimizeProductImage,
    bulkOptimizeProductImages,
    recalculateImageResolutions
  };
};
