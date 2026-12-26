// File: /composables/useBlogService.ts
import { ref } from 'vue';
import { blogPosts } from '@/mock/data';
import { useApiClient } from './useApiClient';
import { extractErrorMessage } from './useToast';
import type {
  BlogPost,
  BlogPostItem,
  BlogCategory,
  BlogCategoryQueryParams,
  PaginatedBlogCategories,
  BlogTag,
  BlogTagDetail,
  BlogPostTag,
  BlogTagQueryParams,
  CreateBlogTagPayload,
  UpdateBlogTagPayload,
  PaginatedBlogTags,
  BlogPostQueryParams,
  PaginatedBlogPosts,
  MostViewedBlogPostQueryParams,
  PaginatedMostViewedBlogPosts,
  AssignBlogPostCategoriesPayload,
  AssignBlogPostCategoriesResponse,
  RemoveBlogPostCategoryResponse
} from '@/types';

const isLoading = ref(false);
const errorMsg = ref<string | null>(null);

/**
 * Evaluates whether a blog tag fails backend naming rules when the API omits a per-item boolean flag.
 * Uses the raw stored tag name (before HTML entity decoding) so migrated entities like &amp; are detected.
 */
export const isBlogTagInappropriate = (tag: Pick<BlogTag, 'name' | 'inappropriate'>): boolean => {
  if (typeof tag?.inappropriate === 'boolean') {
    return tag.inappropriate;
  }

  const rawName = typeof tag?.name === 'string' ? tag.name : '';
  const trimmed = rawName.trim();
  if (!trimmed || rawName !== trimmed) {
    return true;
  }

  // Disallow non-regular whitespace (e.g. NBSP) and repeated spaces
  if (/[^\S ]/.test(rawName) || / {2,}/.test(rawName)) {
    return true;
  }

  // Must contain at least one ASCII letter or digit
  if (!/[A-Za-z0-9]/.test(rawName)) {
    return true;
  }

  // Only allow ASCII letters, digits, spaces, hyphens, '&', and '.'
  if (/[^A-Za-z0-9 .&-]/.test(rawName)) {
    return true;
  }

  // Disallow repeated punctuation
  if (/(?:\.\.|--|&&|\.\s*\.|-\s*-|&\s*&)/.test(rawName)) {
    return true;
  }

  return false;
};

export const useBlogService = () => {
  const apiClient = useApiClient();

  /**
   * Fetch paginated list of blog posts (GET /api/v1/blog/posts/)
   */
  const getBlogPosts = async (params?: BlogPostQueryParams): Promise<PaginatedBlogPosts> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const queryObj: Record<string, any> = {};
      if (params) {
        if (params.author) queryObj.author = params.author;
        if (params.categories !== undefined && params.categories !== null && String(params.categories).trim() !== '') {
          const catsVal = Array.isArray(params.categories)
            ? params.categories.filter(Boolean).join(',')
            : String(params.categories).trim();
          if (catsVal) queryObj.categories = catsVal;
        } else if (params.category !== undefined && params.category !== null && String(params.category).trim() !== '') {
          queryObj.category = params.category;
        }
        if (params.category_slug?.trim()) queryObj.category_slug = params.category_slug.trim();
        if (params.page !== undefined && params.page !== null) queryObj.page = params.page;
        if (params.page_size !== undefined && params.page_size !== null) queryObj.page_size = params.page_size;
        if (params.published_after) queryObj.published_after = params.published_after;
        if (params.published_before) queryObj.published_before = params.published_before;
        if (params.search?.trim()) queryObj.search = params.search.trim();
        if (params.status) queryObj.status = params.status;
        if (params.tag !== undefined && params.tag !== null && String(params.tag).trim() !== '') {
          queryObj.tag = params.tag;
        }
        if (params.tag_slug?.trim()) queryObj.tag_slug = params.tag_slug.trim();
      }

      const data = await apiClient.request<PaginatedBlogPosts>('/api/v1/blog/posts/', {
        method: 'GET',
        params: queryObj
      });

      return data;
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Failed to retrieve blog posts.');
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Fetch paginated list of blog categories (GET /api/v1/blog/posts/categories/)
   * Avoids module-level singleton loading/error refs so callers remain independent.
   */
  const getBlogCategories = async (params?: BlogCategoryQueryParams): Promise<PaginatedBlogCategories> => {
    const queryObj: Record<string, number> = {};
    if (params) {
      if (params.page !== undefined && params.page !== null) queryObj.page = params.page;
      if (params.page_size !== undefined && params.page_size !== null) queryObj.page_size = params.page_size;
    }

    const data = await apiClient.request<PaginatedBlogCategories>('/api/v1/blog/posts/categories/', {
      method: 'GET',
      params: queryObj
    });

    const results = Array.isArray(data?.results) ? data.results : [];
    const count = typeof data?.count === 'number' ? data.count : results.length;

    return {
      count,
      next: data?.next ?? null,
      previous: data?.previous ?? null,
      results
    };
  };

  /**
   * Fetch paginated list of most viewed blog posts (GET /api/v1/blog/posts/most-viewed/)
   * Avoids module-level singleton loading/error refs so callers remain independent.
   */
  const getMostViewedBlogPosts = async (
    params?: MostViewedBlogPostQueryParams
  ): Promise<PaginatedMostViewedBlogPosts> => {
    const queryObj: Record<string, number> = {};
    if (params) {
      if (params.page !== undefined && params.page !== null) queryObj.page = params.page;
      if (params.page_size !== undefined && params.page_size !== null) queryObj.page_size = params.page_size;
    }

    const data = await apiClient.request<PaginatedMostViewedBlogPosts>('/api/v1/blog/posts/most-viewed/', {
      method: 'GET',
      params: queryObj
    });

    const results = Array.isArray(data?.results) ? data.results : [];
    const count = typeof data?.count === 'number' ? data.count : results.length;

    return {
      count,
      next: data?.next ?? null,
      previous: data?.previous ?? null,
      results
    };
  };

  /**
   * Fetch a single blog post by ID (GET /api/v1/blog/posts/{id}/)
   */
  const getBlogPost = async (id: number | string): Promise<BlogPostItem> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const data = await apiClient.request<BlogPostItem>(`/api/v1/blog/posts/${id}/`, {
        method: 'GET'
      });
      return data;
    } catch (err: any) {
      const msg = extractErrorMessage(err, `Failed to retrieve blog post #${id}.`);
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Fetch tags for a specific blog post by ID or slug (GET /api/v1/blog/posts/{id}/tags/)
   * Avoids module-level singleton loading/error refs so callers remain independent.
   */
  const getBlogPostTags = async (idOrSlug: number | string): Promise<BlogPostTag[]> => {
    const normalizedId = String(idOrSlug ?? '').trim();
    if (!normalizedId) {
      return [];
    }

    const data = await apiClient.request<BlogPostTag[] | { results?: BlogPostTag[] }>(
      `/api/v1/blog/posts/${encodeURIComponent(normalizedId)}/tags/`,
      {
        method: 'GET'
      }
    );

    if (Array.isArray(data)) {
      return data;
    }

    if (data && typeof data === 'object' && Array.isArray(data.results)) {
      return data.results;
    }

    return [];
  };

  /**
   * Helper to build FormData for blog post requests
   */
  const buildBlogPostFormData = (payload: any): FormData => {
    const formData = new FormData();
    if (payload.title !== undefined) {
      formData.append('title', payload.title.trim());
    }
    if (payload.content !== undefined) {
      formData.append('content', payload.content);
    }
    if (payload.summary !== undefined) {
      formData.append('summary', payload.summary.trim());
    }
    if (payload.author !== undefined && payload.author !== null) {
      formData.append('author', payload.author.toString());
    }
    if (payload.featured_image instanceof File) {
      formData.append('featured_image', payload.featured_image);
    }
    if (payload.featured_image_alt_text !== undefined) {
      formData.append('featured_image_alt_text', payload.featured_image_alt_text);
    }
    if (payload.seo_title !== undefined) {
      formData.append('seo_title', payload.seo_title);
    }
    if (payload.seo_description !== undefined) {
      formData.append('seo_description', payload.seo_description);
    }
    if (payload.seo_focus_keyword !== undefined) {
      formData.append('seo_focus_keyword', payload.seo_focus_keyword);
    }
    if (payload.seo_noindex !== undefined) {
      formData.append('seo_noindex', payload.seo_noindex ? 'true' : 'false');
    }
    if (payload.seo_nofollow !== undefined) {
      formData.append('seo_nofollow', payload.seo_nofollow ? 'true' : 'false');
    }

    if (Array.isArray(payload.categories)) {
      payload.categories.forEach((catId: any) => {
        formData.append('categories', catId.toString());
      });
    }

    if (Array.isArray(payload.tags)) {
      payload.tags.forEach((tagId: any) => {
        formData.append('tags', tagId.toString());
      });
    }

    return formData;
  };

  /**
   * Assign categories to an existing blog post (POST /api/v1/blog/posts/{id}/categories/)
   */
  const assignBlogPostCategories = async (
    id: number | string,
    categoryIds: number[]
  ): Promise<AssignBlogPostCategoriesResponse> => {
    const normalizedId = String(id ?? '').trim();
    if (!normalizedId) {
      throw new Error('Blog post identifier is required to assign categories.');
    }

    isLoading.value = true;
    errorMsg.value = null;

    try {
      const payload: AssignBlogPostCategoriesPayload = {
        category_ids: (Array.isArray(categoryIds) ? categoryIds : [])
          .map((catId) => Number(catId))
          .filter((catId) => Number.isFinite(catId) && catId > 0)
      };

      const data = await apiClient.request<AssignBlogPostCategoriesResponse>(
        `/api/v1/blog/posts/${encodeURIComponent(normalizedId)}/categories/`,
        {
          method: 'POST',
          body: payload
        }
      );
      return data;
    } catch (err: any) {
      const msg = extractErrorMessage(err, `Failed to assign categories to blog post #${normalizedId}.`);
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Remove a single category from a blog post (DELETE /api/v1/blog/posts/{blogPostId}/categories/{categoryId}/)
   */
  const removeBlogPostCategory = async (
    blogPostId: number | string,
    categoryId: number | string
  ): Promise<RemoveBlogPostCategoryResponse> => {
    const normalizedPostId = String(blogPostId ?? '').trim();
    const normalizedCategoryId = String(categoryId ?? '').trim();
    if (!normalizedPostId || !normalizedCategoryId) {
      throw new Error('Blog post and category identifiers are required.');
    }

    isLoading.value = true;
    errorMsg.value = null;

    try {
      const data = await apiClient.request<RemoveBlogPostCategoryResponse>(
        `/api/v1/blog/posts/${encodeURIComponent(normalizedPostId)}/categories/${encodeURIComponent(normalizedCategoryId)}/`,
        {
          method: 'DELETE'
        }
      );
      return data;
    } catch (err: any) {
      const msg = extractErrorMessage(
        err,
        `Failed to remove category #${normalizedCategoryId} from blog post #${normalizedPostId}.`
      );
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Update an existing blog post (PATCH /api/v1/blog/posts/{id}/)
   */
  const updateBlogPost = async (id: number | string, payload: any): Promise<BlogPostItem> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const formData = buildBlogPostFormData(payload);
      const data = await apiClient.request<BlogPostItem>(`/api/v1/blog/posts/${id}/`, {
        method: 'PATCH',
        body: formData
      });
      return data;
    } catch (err: any) {
      const msg = extractErrorMessage(err, `Failed to update blog post #${id}.`);
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Create a new blog post (POST /api/v1/blog/posts/)
   */
  const createBlogPost = async (payload: any): Promise<BlogPostItem> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const formData = buildBlogPostFormData(payload);
      const data = await apiClient.request<BlogPostItem>('/api/v1/blog/posts/', {
        method: 'POST',
        body: formData
      });
      return data;
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Failed to create blog post.');
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Fetch paginated list of blog tags (GET /api/v1/blog/tags/)
   */
  const getBlogTags = async (params?: BlogTagQueryParams): Promise<PaginatedBlogTags> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const queryObj: Record<string, any> = {};
      if (params) {
        if (params.page !== undefined && params.page !== null) queryObj.page = params.page;
        if (params.page_size !== undefined && params.page_size !== null) queryObj.page_size = params.page_size;
        if (params.search?.trim()) queryObj.search = params.search.trim();
        if (typeof params.is_active === 'boolean') queryObj.is_active = params.is_active;
        if (params.no_blog_post === true) queryObj.no_blog_post = 'true';
        if (typeof params.inappropriate === 'boolean') queryObj.inappropriate = params.inappropriate;
      }

      const data = await apiClient.request<PaginatedBlogTags | BlogTag[]>('/api/v1/blog/tags/', {
        method: 'GET',
        params: queryObj
      });

      let results: BlogTag[] = [];
      let count = 0;
      let nextUrl: string | null = null;
      let previousUrl: string | null = null;

      if (Array.isArray(data)) {
        results = data;
        count = data.length;
      } else if (data && typeof data === 'object' && 'results' in data) {
        results = data.results || [];
        count = typeof data.count === 'number' ? data.count : results.length;
        nextUrl = data.next || null;
        previousUrl = data.previous || null;
      }

      return {
        count,
        next: nextUrl,
        previous: previousUrl,
        results
      };
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Failed to retrieve blog tags.');
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Create a new blog tag (POST /api/v1/blog/tags/)
   */
  const createBlogTag = async (payload: CreateBlogTagPayload): Promise<BlogTag> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const data = await apiClient.request<BlogTag>('/api/v1/blog/tags/', {
        method: 'POST',
        body: payload
      });
      return data;
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Failed to create blog tag.');
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Update an existing blog tag (PATCH /api/v1/blog/tags/{id}/)
   */
  const updateBlogTag = async (id: number, payload: UpdateBlogTagPayload): Promise<BlogTag> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const data = await apiClient.request<BlogTag>(`/api/v1/blog/tags/${id}/`, {
        method: 'PATCH',
        body: payload
      });
      return data;
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Failed to update blog tag.');
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Delete a blog tag (DELETE /api/v1/blog/tags/{id}/)
   */
  const deleteBlogTag = async (id: number): Promise<void> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      await apiClient.request<void>(`/api/v1/blog/tags/${id}/`, {
        method: 'DELETE'
      });
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Failed to delete blog tag.');
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Fix an inappropriate blog tag name on the backend (POST /api/v1/blog/tags/{id}/fix-name/)
   * Avoids module-level singleton loading/error refs so row actions remain independent.
   */
  const fixBlogTagName = async (id: number | string): Promise<BlogTagDetail> => {
    const normalizedId = String(id ?? '').trim();
    if (!normalizedId) {
      throw new Error('Blog tag ID is required to fix tag name.');
    }

    const data = await apiClient.request<BlogTagDetail>(
      `/api/v1/blog/tags/${encodeURIComponent(normalizedId)}/fix-name/`,
      {
        method: 'POST'
      }
    );

    return data;
  };

  /**
   * Delete an existing blog post (DELETE /api/v1/blog/posts/{id}/)
   */
  const deleteBlogPost = async (id: number | string): Promise<void> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      await apiClient.request<void>(`/api/v1/blog/posts/${id}/`, {
        method: 'DELETE'
      });
    } catch (err: any) {
      const msg = extractErrorMessage(err, `Failed to delete blog post #${id}.`);
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Unpublish an existing blog post (POST /api/v1/blog/posts/{id}/unpublish/)
   */
  const unpublishBlogPost = async (id: number | string): Promise<BlogPostItem> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const data = await apiClient.request<BlogPostItem>(`/api/v1/blog/posts/${id}/unpublish/`, {
        method: 'POST'
      });
      return data;
    } catch (err: any) {
      const msg = extractErrorMessage(err, `Failed to unpublish blog post #${id}.`);
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Publish an existing blog post (POST /api/v1/blog/posts/{id}/publish/)
   */
  const publishBlogPost = async (id: number | string): Promise<BlogPostItem> => {
    isLoading.value = true;
    errorMsg.value = null;

    try {
      const data = await apiClient.request<BlogPostItem>(`/api/v1/blog/posts/${id}/publish/`, {
        method: 'POST'
      });
      return data;
    } catch (err: any) {
      const msg = extractErrorMessage(err, `Failed to publish blog post #${id}.`);
      errorMsg.value = msg;
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const getPosts = (params?: { 
    category?: string; 
    query?: string;
    tag?: string;
  }) => {
    let filtered = [...blogPosts];

    if (params?.category) {
      filtered = filtered.filter(p => p.category.toLowerCase() === params.category?.toLowerCase());
    }

    if (params?.tag) {
      filtered = filtered.filter(p => p.tags.includes(params.tag!));
    }

    if (params?.query) {
      const q = params.query.toLowerCase();
      filtered = filtered.filter(p => 
        p.title.toLowerCase().includes(q) || 
        p.excerpt.toLowerCase().includes(q)
      );
    }

    return filtered;
  };

  const getPostBySlug = (slug: string): BlogPost | undefined => {
    return blogPosts.find(p => p.slug === slug);
  };

  const getRecentPosts = (limit = 3): BlogPost[] => {
    return [...blogPosts].sort((a, b) => 
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    ).slice(0, limit);
  };

  const getCategories = (): string[] => {
    return Array.from(new Set(blogPosts.map(p => p.category)));
  };

  return {
    getBlogPosts,
    getBlogCategories,
    getMostViewedBlogPosts,
    getBlogPost,
    getBlogPostTags,
    updateBlogPost,
    assignBlogPostCategories,
    assignBlogCategories: assignBlogPostCategories,
    removeBlogPostCategory,
    removeBlogCategory: removeBlogPostCategory,
    createBlogPost,
    deleteBlogPost,
    unpublishBlogPost,
    publishBlogPost,
    getBlogTags,
    createBlogTag,
    updateBlogTag,
    deleteBlogTag,
    fixBlogTagName,
    getPosts,
    getPostBySlug,
    getRecentPosts,
    getCategories,
    isLoading,
    errorMsg
  };
};

