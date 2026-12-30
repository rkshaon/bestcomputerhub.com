// File: /composables/useBrandService.ts
import { ref } from 'vue';
import { useApiClient } from './useApiClient';
import { useProductService } from './useProductService';
import { extractErrorMessage } from './useToast';
import { isMockModeEnabled } from '@/utils/mockMode';
import { fetchAllPages } from '@/utils/fetchAllPages';
import type { Brand, BrandPriceRange, BrandReorderResult, BrandSummary, Category, CreateBrandPayload, UpdateBrandPayload, PaginatedResponse } from '@/types';

const BRANDS_STORAGE_KEY = 'techcore_mock_brands_registry';

export const useBrandService = () => {
  const apiClient = useApiClient();
  const productService = useProductService();

  const isLoading = ref(false);
  const errorMsg = ref<string | null>(null);

  // Initialize mock state
  const getMockBrands = (): Brand[] => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem(BRANDS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      
      // Default brands with is_active defaulted to true and mock display_order
      const defaults: Brand[] = productService.getBrands().map((b, idx) => ({
        ...b,
        is_active: b.is_active !== undefined ? b.is_active : true,
        display_order: idx + 1
      }));
      
      localStorage.setItem(BRANDS_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    } catch {
      return [];
    }
  };

  const saveMockBrands = (brandsList: Brand[]) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(BRANDS_STORAGE_KEY, JSON.stringify(brandsList));
    } catch {}
  };

  const checkMockMode = (): boolean => {
    return isMockModeEnabled();
  };

  // 1. Get All Brands (Paginated / Filtered or simple list)
  const getBrandsList = async (filters: { search?: string } = {}): Promise<Brand[]> => {
    isLoading.value = true;
    errorMsg.value = null;

    const search = filters.search?.trim();

    const sortByDisplayOrder = (list: Brand[]) => {
      return list.sort((a, b) => {
        const orderA = a.display_order !== undefined ? a.display_order : 999999;
        const orderB = b.display_order !== undefined ? b.display_order : 999999;
        return orderA - orderB;
      });
    };

    if (checkMockMode()) {
      // Simulate artificial latency
      await new Promise(resolve => setTimeout(resolve, 600));
      isLoading.value = false;
      let mockList = getMockBrands();
      if (search) {
        const q = search.toLowerCase();
        mockList = mockList.filter(b =>
          b.name.toLowerCase().includes(q) ||
          b.slug.toLowerCase().includes(q) ||
          (b.description || '').toLowerCase().includes(q)
        );
      }
      return sortByDisplayOrder(mockList);
    }

    try {
      const params = new URLSearchParams();
      if (search) {
        params.append('search', search);
      }
      const endpoint = params.toString() ? `/api/v1/brands/?${params.toString()}` : '/api/v1/brands/';

      const data = await apiClient.request<any>(endpoint, {
        method: 'GET'
      });
      isLoading.value = false;
      let list: Brand[] = [];
      if (Array.isArray(data)) {
        list = data;
      } else if (data && typeof data === 'object') {
        if ('data' in data && Array.isArray(data.data)) {
          list = data.data;
        } else if ('results' in data && Array.isArray(data.results)) {
          list = data.results;
        } else if ('brands' in data && Array.isArray(data.brands)) {
          list = data.brands;
        }
      }
      return sortByDisplayOrder(list);
    } catch (err: any) {
      errorMsg.value = extractErrorMessage(err, 'Failed to retrieve brands registry.');
      isLoading.value = false;
      // Fallback to mock brands if API fails so the system doesn't visually crash
      let fallbackList = getMockBrands();
      if (search) {
        const q = search.toLowerCase();
        fallbackList = fallbackList.filter(b =>
          b.name.toLowerCase().includes(q) ||
          b.slug.toLowerCase().includes(q) ||
          (b.description || '').toLowerCase().includes(q)
        );
      }
      return sortByDisplayOrder(fallbackList);
    }
  };

  // 1.1 Get every active brand, page by page (storefront surfaces that show the whole list, e.g. the home marquee).
  // Unlike getBrandsList, a failed request throws so the caller can tell it from an empty list.
  // `ordering` is the API's (e.g. '-product_count,name,id'); without it the list is in display order. With it the server's
  // order is kept as is (a client-side display-order sort would undo it).
  const getAllBrands = async (options: { ordering?: string } = {}): Promise<Brand[]> => {
    if (checkMockMode()) {
      return getBrandsList();
    }
    const { ordering } = options;
    const list = await fetchAllPages<Brand>((page, size) =>
      apiClient.request<PaginatedResponse<Brand>>('/api/v1/brands/', {
        method: 'GET',
        params: { page, page_size: size, ...(ordering ? { ordering } : {}) }
      })
    );
    if (ordering) return list;
    return list.sort((a, b) => (a.display_order ?? 999999) - (b.display_order ?? 999999));
  };

  // 1.2 Get Paginated Brands List via Generic paginated response
  const getBrandsPaginatedList = async (filters: { page?: number; page_size?: number; search?: string; ordering?: string; status?: string; includeInactive?: boolean; noProduct?: boolean } = {}): Promise<PaginatedResponse<Brand>> => {
    isLoading.value = true;
    errorMsg.value = null;

    const page = filters.page || 1;
    const pageSize = filters.page_size || 5;
    const search = filters.search || '';
    const ordering = filters.ordering || '';
    const status = filters.status || 'all';

    const sortByDisplayOrder = (list: Brand[]) => {
      return list.sort((a, b) => {
        const orderA = a.display_order !== undefined ? a.display_order : 999999;
        const orderB = b.display_order !== undefined ? b.display_order : 999999;
        return orderA - orderB;
      });
    };

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 500));
      isLoading.value = false;

      let list = getMockBrands();
      if (search) {
        list = list.filter(b => 
          b.name.toLowerCase().includes(search.toLowerCase()) || 
          b.slug.toLowerCase().includes(search.toLowerCase()) || 
          (b.description || '').toLowerCase().includes(search.toLowerCase())
        );
      }

      if (filters.noProduct) {
        list = list.filter(b => (b.productCount || 0) === 0);
      }

      if (status && status !== 'all') {
        list = list.filter(b => 
          (status === 'active' && b.is_active !== false) ||
          (status === 'inactive' && b.is_active === false)
        );
      }

      // Sort by ordering field if specified, otherwise display_order
      if (ordering) {
        // The API takes comma-separated terms with a tie-break; the first one decides here.
        const firstTerm = ordering.split(',')[0] ?? '';
        const isDesc = firstTerm.startsWith('-');
        const rawField = isDesc ? firstTerm.substring(1) : firstTerm;
        const field = rawField === 'product_count' ? 'productCount' : rawField;
        list.sort((a: any, b: any) => {
          let valA = a[field];
          let valB = b[field];
          if (valA === undefined || valA === null) valA = '';
          if (valB === undefined || valB === null) valB = '';
          if (typeof valA === 'number' && typeof valB === 'number') {
            return isDesc ? valB - valA : valA - valB;
          }
          const strA = String(valA).toLowerCase();
          const strB = String(valB).toLowerCase();
          if (strA < strB) return isDesc ? 1 : -1;
          if (strA > strB) return isDesc ? -1 : 1;
          return 0;
        });
      } else {
        sortByDisplayOrder(list);
      }

      const totalCount = list.length;
      const totalPages = Math.ceil(totalCount / pageSize) || 1;
      const startIndex = (page - 1) * pageSize;
      const results = list.slice(startIndex, startIndex + pageSize);

      return {
        results,
        count: totalCount,
        page,
        pages: totalPages
      };
    }

    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('page_size', pageSize.toString());
      if (search) params.append('search', search);
      if (ordering) params.append('ordering', ordering);
      if (filters.noProduct) params.append('no_product', 'true');
      // Inactive brands are opt-in (admin brands page only); the server honours it with view_brand.
      if (filters.includeInactive) {
        params.append('include_inactive', 'true');
        if (status === 'active') params.append('is_active', 'true');
        if (status === 'inactive') params.append('is_active', 'false');
      }

      const endpoint = `/api/v1/brands/?${params.toString()}`;
      const data = await apiClient.request<any>(endpoint, {
        method: 'GET'
      });

      isLoading.value = false;

      let results: Brand[] = [];
      let totalCount = 0;
      let totalPages = 1;

      if (data && typeof data === 'object') {
        if ('results' in data && Array.isArray(data.results)) {
          results = data.results;
          totalCount = data.count !== undefined ? data.count : results.length;
          totalPages = data.pages !== undefined ? data.pages : Math.ceil(totalCount / pageSize);
        } else if ('data' in data && Array.isArray(data.data)) {
          results = data.data;
          totalCount = data.total !== undefined ? data.total : results.length;
          totalPages = Math.ceil(totalCount / pageSize);
        } else if (Array.isArray(data)) {
          results = data;
          totalCount = data.length;
          totalPages = Math.ceil(totalCount / pageSize);
        }
      }

      // Only the default order is sorted here; any other `ordering` is the server's and must not be undone.
      if (!ordering) sortByDisplayOrder(results);

      return {
        results,
        count: totalCount,
        page,
        pages: totalPages
      };
    } catch (err: any) {
      errorMsg.value = extractErrorMessage(err, 'Failed to retrieve brands paginated taxonomy.');
      isLoading.value = false;

      // Fallback
      const list = getMockBrands();
      const totalCount = list.length;
      const totalPages = Math.ceil(totalCount / pageSize) || 1;
      const startIndex = (page - 1) * pageSize;
      const results = list.slice(startIndex, startIndex + pageSize);

      return {
        results,
        count: totalCount,
        page,
        pages: totalPages
      };
    }
  };

  // 1.3 Fetch Brands for a specific Category
  const getBrandsByCategory = async (categoryId: string | number): Promise<Brand[]> => {
    if (!categoryId) return [];

    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 200));
      isLoading.value = false;

      const mockProducts = productService.getProducts({ category: String(categoryId) });
      const brandNamesOrSlugs = new Set<string>();
      mockProducts.forEach(p => {
        if (p.brand) {
          const bStr = typeof p.brand === 'object' ? (p.brand.name || p.brand.slug || '') : String(p.brand);
          if (bStr) brandNamesOrSlugs.add(bStr.toLowerCase());
        }
      });

      const allMock = getMockBrands();
      const matched = allMock.filter(b => 
        brandNamesOrSlugs.has(b.name.toLowerCase()) || 
        brandNamesOrSlugs.has(b.slug.toLowerCase())
      );

      return matched.length > 0 ? matched : allMock;
    }

    try {
      const data = await apiClient.request<any>(`/api/v1/brands/category/${categoryId}/`, {
        method: 'GET'
      });

      isLoading.value = false;

      let results: Brand[] = [];
      if (data && typeof data === 'object') {
        if ('results' in data && Array.isArray(data.results)) {
          results = data.results;
        } else if ('data' in data && Array.isArray(data.data)) {
          results = data.data;
        } else if (Array.isArray(data)) {
          results = data;
        }
      }

      // Sort by display_order if available, otherwise by name
      return results.sort((a, b) => {
        const orderA = a.display_order !== undefined ? a.display_order : 999999;
        const orderB = b.display_order !== undefined ? b.display_order : 999999;
        if (orderA !== orderB) return orderA - orderB;
        return (a.name || '').localeCompare(b.name || '');
      });
    } catch (err: any) {
      errorMsg.value = extractErrorMessage(err, 'Failed to retrieve category brands.');
      isLoading.value = false;

      // Fallback matching products in this category
      const mockProducts = productService.getProducts({ category: String(categoryId) });
      const brandNamesOrSlugs = new Set<string>();
      mockProducts.forEach(p => {
        if (p.brand) {
          const bStr = typeof p.brand === 'object' ? (p.brand.name || p.brand.slug || '') : String(p.brand);
          if (bStr) brandNamesOrSlugs.add(bStr.toLowerCase());
        }
      });

      const allMock = getMockBrands();
      const matched = allMock.filter(b => 
        brandNamesOrSlugs.has(b.name.toLowerCase()) || 
        brandNamesOrSlugs.has(b.slug.toLowerCase())
      );

      return matched;
    }
  };

  // 1.4 Price range (min/max effective price) of a brand's products
  const getBrandPriceRange = async (idOrSlug: string | number): Promise<BrandPriceRange | null> => {
    if (!idOrSlug) return null;

    const mockRange = (): BrandPriceRange => {
      const prices = productService
        .getProducts({ brand: String(idOrSlug) })
        .map(p => p.price)
        .filter(p => typeof p === 'number' && !isNaN(p));
      return {
        brand_id: String(idOrSlug),
        min_price: prices.length > 0 ? Math.min(...prices) : null,
        max_price: prices.length > 0 ? Math.max(...prices) : null
      };
    };

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 200));
      return mockRange();
    }

    try {
      return await apiClient.request<BrandPriceRange>(`/api/v1/brands/${idOrSlug}/price-range/`, {
        method: 'GET'
      });
    } catch (err: any) {
      errorMsg.value = extractErrorMessage(err, 'Failed to retrieve brand price range.');
      return mockRange();
    }
  };

  // 1.5 Categories that contain at least one product of a brand
  const getCategoriesByBrand = async (idOrSlug: string | number): Promise<Category[]> => {
    if (!idOrSlug) return [];

    const mockCategories = (): Category[] => {
      const wanted = new Set<string>();
      productService.getProducts({ brand: String(idOrSlug) }).forEach(p => {
        (Array.isArray(p.categories) ? p.categories : []).forEach(c => {
          wanted.add(String(typeof c === 'object' ? (c.id ?? c.slug ?? '') : c).toLowerCase());
        });
        if (p.category) wanted.add(String(p.category).toLowerCase());
      });
      return productService
        .getCategories()
        .filter(c => wanted.has(String(c.id).toLowerCase()) || wanted.has(String(c.slug).toLowerCase()));
    };

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 200));
      return mockCategories();
    }

    try {
      const data = await apiClient.request<any>(`/api/v1/brands/${idOrSlug}/categories/`, {
        method: 'GET'
      });
      if (Array.isArray(data)) return data;
      if (data && typeof data === 'object') {
        if (Array.isArray(data.results)) return data.results;
        if (Array.isArray(data.data)) return data.data;
      }
      return [];
    } catch (err: any) {
      errorMsg.value = extractErrorMessage(err, 'Failed to retrieve brand categories.');
      return mockCategories();
    }
  };

  // 2. Fetch Brand Details
  const getBrandDetails = async (id: string | number, options: { includeInactive?: boolean } = {}): Promise<Brand | null> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 400));
      isLoading.value = false;
      const brandsList = getMockBrands();
      return brandsList.find(b => String(b.id) === String(id)) || null;
    }

    try {
      const data = await apiClient.request<Brand>(`/api/v1/brands/${id}/`, {
        method: 'GET',
        params: options.includeInactive ? { include_inactive: 'true' } : undefined
      });
      isLoading.value = false;
      return data;
    } catch (err: any) {
      errorMsg.value = err.data?.message || err.message || 'Failed to retrieve brand audit.';
      isLoading.value = false;
      // Fallback
      return getMockBrands().find(b => String(b.id) === String(id)) || null;
    }
  };

  // 3. Create Brand
  const createBrand = async (payload: CreateBrandPayload): Promise<Brand> => {
    isLoading.value = true;
    errorMsg.value = null;

    // Standard business validations
    if (!payload.name?.trim()) {
      const err = new Error('Brand name is required');
      errorMsg.value = err.message;
      isLoading.value = false;
      throw err;
    }

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 800));
      isLoading.value = false;

      const brandsList = getMockBrands();
      
      // Slug uniqueness checker
      if (payload.slug?.trim() && brandsList.some(b => b.slug.toLowerCase() === payload.slug!.trim().toLowerCase())) {
        const err = new Error(`Protocol Violation: Brand slug "${payload.slug}" is already registered.`);
        errorMsg.value = err.message;
        throw err;
      }

      let logoUrl = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&h=150&fit=crop&q=80';
      if (payload.logo && payload.logo instanceof File && typeof window !== 'undefined') {
        logoUrl = URL.createObjectURL(payload.logo);
      }

      const newBrand: Brand = {
        id: 'brand_' + Math.floor(Math.random() * 1000000),
        name: payload.name.trim(),
        slug: payload.slug?.trim().toLowerCase() || payload.name.trim().toLowerCase().replace(/\s+/g, '-'),
        description: payload.description?.trim() || '',
        logo: logoUrl,
        productCount: 0,
        is_active: true,
        display_order: payload.display_order
      };

      brandsList.push(newBrand);
      saveMockBrands(brandsList);
      return newBrand;
    }

    try {
      const formData = new FormData();
      formData.append('name', payload.name.trim());

      if (payload.slug?.trim()) {
        formData.append('slug', payload.slug.trim());
      }
      if (payload.description?.trim()) {
        formData.append('description', payload.description.trim());
      }
      if (payload.display_order !== undefined && payload.display_order !== null) {
        formData.append('display_order', payload.display_order.toString());
      }
      if (payload.logo instanceof File) {
        formData.append('logo', payload.logo);
      }

      const data = await apiClient.request<Brand>('/api/v1/brands/', {
        method: 'POST',
        body: formData
      });
      isLoading.value = false;
      return data;
    } catch (err: any) {
      errorMsg.value = extractErrorMessage(err, 'Failed to register brand partner.');
      isLoading.value = false;
      throw err;
    }
  };

  // 4. Edit Brand
  const updateBrand = async (id: string | number, payload: UpdateBrandPayload): Promise<Brand> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (!payload.name?.trim()) {
      const err = new Error('Brand name is required');
      errorMsg.value = err.message;
      isLoading.value = false;
      throw err;
    }

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 800));
      isLoading.value = false;

      const brandsList = getMockBrands();
      const idx = brandsList.findIndex(b => b.id === id);
      const existingBrand = brandsList[idx];
      if (idx === -1 || !existingBrand) {
        throw new Error('Brand not found in administrative mock node.');
      }

      // Check unique slug on other brands
      if (payload.slug && brandsList.some((b, i) => i !== idx && b.slug.toLowerCase() === payload.slug!.toLowerCase())) {
        const err = new Error(`Protocol Violation: Brand slug "${payload.slug}" is already registered.`);
        errorMsg.value = err.message;
        throw err;
      }

      let logoUrl = existingBrand.logo;
      if (payload.logo instanceof File && typeof window !== 'undefined') {
        logoUrl = URL.createObjectURL(payload.logo);
      } else if (payload.logo === null) {
        logoUrl = '';
      }

      const updatedBrand: Brand = {
        id: existingBrand.id,
        name: payload.name.trim(),
        slug: payload.slug?.trim().toLowerCase() || existingBrand.slug,
        description: payload.description?.trim() || '',
        logo: logoUrl,
        productCount: existingBrand.productCount || 0,
        is_active: existingBrand.is_active,
        display_order: payload.display_order
      };

      brandsList[idx] = updatedBrand;
      saveMockBrands(brandsList);
      return updatedBrand;
    }

    try {
      const formData = new FormData();
      formData.append('name', payload.name.trim());

      if (payload.description !== undefined && payload.description !== null) {
        formData.append('description', payload.description.trim());
      }
      if (payload.display_order !== undefined && payload.display_order !== null) {
        formData.append('display_order', payload.display_order.toString());
      }
      if (payload.logo instanceof File) {
        formData.append('logo', payload.logo);
      }

      const data = await apiClient.request<Brand>(`/api/v1/brands/${id}/`, {
        method: 'PATCH',
        body: formData
      });
      isLoading.value = false;
      return data;
    } catch (err: any) {
      errorMsg.value = extractErrorMessage(err, 'Failed to patch brand profile.');
      isLoading.value = false;
      throw err;
    }
  };

  // 5. Delete Brand
  const deleteBrand = async (id: string | number): Promise<boolean> => {
    isLoading.value = true;
    errorMsg.value = null;

    if (checkMockMode()) {
      await new Promise(resolve => setTimeout(resolve, 600));
      isLoading.value = false;

      const brandsList = getMockBrands();
      const filtered = brandsList.filter(b => b.id !== id);
      saveMockBrands(filtered);
      return true;
    }

    try {
      await apiClient.request(`/api/v1/brands/${id}/`, {
        method: 'DELETE'
      });
      isLoading.value = false;
      return true;
    } catch (err: any) {
      errorMsg.value = extractErrorMessage(err, 'Failed to delete partner registry.');
      isLoading.value = false;
      throw err;
    }
  };

  // 6. Reorder brands: POST /api/v1/brands/reorder/ (needs product_api.change_brand).
  // `brandIds` is the new order of the brands the caller shows (all of them or one page); the
  // server saves it all-or-nothing and returns each given brand's new display_order.
  const reorderBrands = async (brandIds: Array<string | number>): Promise<BrandReorderResult[]> => {
    errorMsg.value = null;

    if (checkMockMode()) {
      const ids = brandIds.map(Number);
      const all = getMockBrands().sort((a, b) => (a.display_order ?? 999999) - (b.display_order ?? 999999));
      const wanted = new Set(ids);
      const byId = new Map(all.map(b => [Number(b.id), b]));
      const positions = all.flatMap((b, i) => (wanted.has(Number(b.id)) ? [i] : []));
      positions.forEach((pos, i) => {
        const brand = byId.get(ids[i] as number);
        if (brand) all[pos] = brand;
      });
      all.forEach((b, i) => { b.display_order = i + 1; });
      saveMockBrands(all);
      return ids.map(id => ({ id, display_order: byId.get(id)?.display_order ?? 0 }));
    }

    try {
      return await apiClient.request<BrandReorderResult[]>('/api/v1/brands/reorder/', {
        method: 'POST',
        body: { brand_ids: brandIds.map(Number) }
      });
    } catch (err: any) {
      errorMsg.value = extractErrorMessage(err, 'Failed to save updated brand order.');
      throw err;
    }
  };

  // 7. Summary counts for the admin cards: GET /api/v1/brands/summary/ (needs view_brand).
  const getBrandSummary = async (): Promise<BrandSummary> => {
    if (checkMockMode()) {
      const list = getMockBrands();
      const active = list.filter(b => b.is_active !== false).length;
      return { total: list.length, active, inactive: list.length - active };
    }
    return apiClient.request<BrandSummary>('/api/v1/brands/summary/', { method: 'GET' });
  };

  // 8. Activate or deactivate a brand: POST /api/v1/brands/{id}/activate|deactivate/ (needs change_brand).
  const setBrandActive = async (id: string | number, active: boolean): Promise<Brand> => {
    errorMsg.value = null;

    if (checkMockMode()) {
      const list = getMockBrands();
      const brand = list.find(b => String(b.id) === String(id));
      if (!brand) throw new Error('Brand not found in administrative mock node.');
      brand.is_active = active;
      saveMockBrands(list);
      return brand;
    }

    try {
      return await apiClient.request<Brand>(`/api/v1/brands/${id}/${active ? 'activate' : 'deactivate'}/`, {
        method: 'POST'
      });
    } catch (err: any) {
      errorMsg.value = extractErrorMessage(err, `Failed to ${active ? 'activate' : 'deactivate'} the brand.`);
      throw err;
    }
  };

  return {
    getBrandsList,
    getAllBrands,
    getBrandsPaginatedList,
    getBrandsByCategory,
    getBrandPriceRange,
    getCategoriesByBrand,
    getBrandDetails,
    createBrand,
    updateBrand,
    deleteBrand,
    reorderBrands,
    getBrandSummary,
    setBrandActive,
    isLoading,
    errorMsg
  };
};
