// File: /types/blog.ts

export interface BlogAuthor {
  id: number;
  full_name: string;
  email: string;
  username: string;
}

export interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  blog_post_count: number;
}

export interface BlogCategoryQueryParams {
  page?: number;
  page_size?: number;
}

export interface PaginatedBlogCategories {
  count: number;
  next: string | null;
  previous: string | null;
  results: BlogCategory[];
}

// Mock interface for existing storefront blog
export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  image: string;
  category: string;
  author: {
    name: string;
    avatar: string;
    role: string;
  };
  publishedAt: string;
  readingTime: string;
  tags: string[];
}

// Backend interface for admin blog posts
export interface BlogPostItem {
  id: number;
  title: string;
  slug: string;
  author: BlogAuthor | null;
  status: string;
  published_at: string | null;
  featured_image: string | null;
  featured_image_alt_text: string | null;
  categories: BlogCategory[];
  tags?: BlogTag[];
  created_at: string;
  updated_at?: string;
  excerpt?: string;
  /** Editable card summary (max 160 characters); empty when none was written. */
  summary?: string;
  /** List responses only: the summary, or the start of the content when it is empty. */
  card_summary?: string;
  content?: string;
  seo_title?: string;
  seo_description?: string;
  seo_focus_keyword?: string;
  seo_noindex?: boolean;
  seo_nofollow?: boolean;
}

export interface BlogPostQueryParams {
  author?: number;
  category?: number | string;
  categories?: string | number | (string | number)[];
  category_slug?: string;
  page?: number;
  page_size?: number;
  published_after?: string;
  published_before?: string;
  search?: string;
  status?: 'DRAFT' | 'PUBLISHED';
  tag?: number;
  tag_slug?: string;
}

export interface PaginatedBlogPosts {
  count: number;
  next: string | null;
  previous: string | null;
  results: BlogPostItem[];
}

export interface MostViewedBlogPost {
  id: number;
  slug: string;
  name: string;
  view_count: number;
}

export interface MostViewedBlogPostQueryParams {
  page?: number;
  page_size?: number;
}

export interface PaginatedMostViewedBlogPosts {
  count: number;
  next: string | null;
  previous: string | null;
  results: MostViewedBlogPost[];
}

export interface BlogPostTag {
  id: number;
  name: string;
  slug: string;
}

export interface BlogTag {
  id: number;
  name: string;
  slug: string;
  is_active: boolean;
  created_at: string;
  inappropriate?: boolean;
  legacy_id?: number | null;
  updated_at?: string;
  created_by?: string | null;
  updated_by?: string | null;
}

export interface BlogTagDetail extends BlogTag {
  legacy_id: number | null;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
}

export interface BlogTagQueryParams {
  inappropriate?: boolean;
  is_active?: boolean;
  no_blog_post?: boolean;
  page?: number;
  page_size?: number;
  search?: string;
}

export interface PaginatedBlogTags {
  count: number;
  next: string | null;
  previous: string | null;
  results: BlogTag[];
}

export interface CreateBlogTagPayload {
  name: string;
}

export interface UpdateBlogTagPayload {
  name: string;
}

export interface AssignBlogPostCategoriesPayload {
  category_ids: number[];
}

export type AssignBlogPostCategoriesResponse = BlogPostItem;

export type RemoveBlogPostCategoryResponse =
  | void
  | {
      message?: string;
      categories?: BlogCategory[];
      [key: string]: unknown;
    };
