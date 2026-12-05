<!-- File: /pages/blog/[slug].vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue';
import {
  useRoute,
  useAsyncData,
  useRuntimeConfig,
  useRequestEvent,
  useSeoMeta,
  useHead
} from '#app';
import { useSiteConfig } from '#imports';
import { setResponseStatus } from 'h3';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Share2,
  Tag as TagIcon,
  ChevronRight,
  ChevronDown,
  AlertCircle,
  RefreshCw,
  BookOpen,
  Copy,
  Check,
  Type,
  List,
  ShoppingBag,
  FolderOpen,
  TrendingUp,
  Eye,
  User,
  Edit2,
  Loader2,
  Plus,
  X,
  Search
} from 'lucide-vue-next';
import { decodeHtmlEntities, cn } from '@/utils';
import { resolveOriginFromUrl, sanitizeCmsHtml, normalizeCmsRichTextHtml } from '@/utils/cms';
import { useBlogService } from '@/composables/useBlogService';
import { useCategoryService } from '@/composables/useCategoryService';
import { useProductService } from '@/composables/useProductService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useToast } from '@/composables/useToast';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import type {
  BlogPostItem,
  BlogCategory,
  BlogPostTag,
  Category,
  MostViewedBlogPost,
  Product
} from '@/types';
import UiBreadcrumbs from '@/components/ui/UiBreadcrumbs.vue';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiButton from '@/components/ui/Button.vue';
import UiRichTextEditor from '@/components/ui/UiRichTextEditor.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import CommerceRelatedProductCard from '@/components/commerce/RelatedProductCard.vue';

const route = useRoute();
const runtimeConfig = useRuntimeConfig();
const siteConfig = useSiteConfig();
const blogService = useBlogService();
const categoryService = useCategoryService();
const productService = useProductService();
const { toastSuccess, handleApiError } = useToast();
const { hasPermission, canEditInModule } = useAdminPermissions();

const param = computed(() => {
  const raw = route.params.slug;
  return String(Array.isArray(raw) ? raw[0] || '' : raw || '').trim();
});

function getHttpStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as Record<string, any>;
  const candidate = e.status ?? e.statusCode ?? e.response?.status ?? e.data?.statusCode ?? e.data?.status;
  return typeof candidate === 'number' ? candidate : undefined;
}

const mediaOrigin = computed(() => {
  const publicCfg = runtimeConfig.public as Record<string, any>;
  return resolveOriginFromUrl(publicCfg?.mediaBase || publicCfg?.apiBase);
});

const siteOrigin = computed(() => {
  const fromSite = resolveOriginFromUrl((siteConfig as Record<string, any>)?.url);
  if (fromSite) return fromSite;
  const publicCfg = runtimeConfig.public as Record<string, any>;
  const fromAppUrl = resolveOriginFromUrl(publicCfg?.appUrl);
  if (fromAppUrl) return fromAppUrl;
  return 'https://bestcomputerhub.com';
});

// Fetch main blog post details using ID or slug fallback
const { data: post, pending: isLoading, error, refresh } = await useAsyncData<BlogPostItem | null>(
  () => `blog-post-detail-${param.value}`,
  async () => {
    const val = param.value;
    if (!val) return null;

    try {
      // 1. First attempt direct GET /api/v1/blog/posts/{id}/
      return await blogService.getBlogPost(val);
    } catch (firstErr: any) {
      // 2. If param is a non-numeric slug, query published post list to resolve ID
      if (isNaN(Number(val))) {
        try {
          const listRes = await blogService.getBlogPosts({
            search: val,
            status: 'PUBLISHED',
            page_size: 50
          });
          const matched = listRes.results.find(p => p.slug === val || String(p.id) === val);
          if (matched && matched.id) {
            return await blogService.getBlogPost(matched.id);
          }
        } catch {
          // Ignore secondary fallback error
        }
      }
      throw firstErr;
    }
  },
  {
    watch: [param]
  }
);

// Emit genuine HTTP 404 (or backend error status) on SSR when the post is missing
if (import.meta.server && !isLoading.value && (error.value || !post.value)) {
  const event = useRequestEvent();
  if (event) {
    const errStatus = getHttpStatus(error.value);
    const resolvedStatus = errStatus && errStatus >= 400 ? errStatus : 404;
    setResponseStatus(event, resolvedStatus);
  }
}

// Fetch blog post tags separately after the post loads (GET /api/v1/blog/posts/{id}/tags/)
const resolvePostTagsIdentifier = (
  currentPost: BlogPostItem | null | undefined,
  routeSlug: string
): number | string | null => {
  if (!currentPost) return null;
  const rawId: unknown = currentPost.id;
  if (typeof rawId === 'number' && Number.isFinite(rawId)) {
    return rawId;
  }
  if (typeof rawId === 'string' && rawId.trim() !== '') {
    return rawId.trim();
  }
  const postSlug = typeof currentPost.slug === 'string' ? currentPost.slug.trim() : '';
  if (postSlug) return postSlug;
  const normalizedRouteSlug = routeSlug.trim();
  return normalizedRouteSlug || null;
};

const normalizeFetchedTags = (tags: unknown): BlogPostTag[] => {
  if (!Array.isArray(tags)) return [];
  return tags.filter(
    (tag): tag is BlogPostTag =>
      Boolean(tag && typeof tag === 'object' && typeof tag.name === 'string' && tag.name.trim().length > 0)
  );
};

const getTagBlogUrl = (slug?: string | null): string | null => {
  const normalizedSlug = typeof slug === 'string' ? slug.trim() : '';
  if (!normalizedSlug) return null;
  return `/blog/?tag_slug=${encodeURIComponent(normalizedSlug)}`;
};

const tagsTargetId = computed<number | string | null>(() => {
  if (isLoading.value || error.value || !post.value) return null;
  return resolvePostTagsIdentifier(post.value, param.value);
});

const postTags = ref<BlogPostTag[]>([]);
const isTagsLoading = ref(false);
let activeTagsRequestId = 0;

const { data: ssrPostTags } = await useAsyncData<BlogPostTag[]>(
  () => `blog-post-tags-${tagsTargetId.value ?? 'none'}`,
  async () => {
    const targetId = tagsTargetId.value;
    if (targetId === null) return [];
    const requestId = ++activeTagsRequestId;
    try {
      const fetched = await blogService.getBlogPostTags(targetId);
      const normalized = normalizeFetchedTags(fetched);
      if (requestId !== activeTagsRequestId || tagsTargetId.value !== targetId) {
        return postTags.value;
      }
      return normalized;
    } catch {
      return [];
    }
  },
  {
    default: () => []
  }
);

postTags.value = normalizeFetchedTags(ssrPostTags.value);

// Immediately clear stale tags when navigating between blog post routes
watch(
  param,
  () => {
    activeTagsRequestId += 1;
    postTags.value = [];
    isTagsLoading.value = false;
  },
  { flush: 'sync' }
);

// Refresh tags whenever the active post resolves or changes on client navigation/retry
watch(
  tagsTargetId,
  async (targetId) => {
    const requestId = ++activeTagsRequestId;
    postTags.value = [];

    if (targetId === null) {
      isTagsLoading.value = false;
      return;
    }

    isTagsLoading.value = true;
    try {
      const fetched = await blogService.getBlogPostTags(targetId);
      if (requestId !== activeTagsRequestId || tagsTargetId.value !== targetId) {
        return;
      }
      postTags.value = normalizeFetchedTags(fetched);
    } catch {
      if (requestId !== activeTagsRequestId) {
        return;
      }
      postTags.value = [];
    } finally {
      if (requestId === activeTagsRequestId) {
        isTagsLoading.value = false;
      }
    }
  },
  { flush: 'sync' }
);

// 1. Sidebar Widget A: Most Viewed Blog Posts (GET /api/v1/blog/posts/most-viewed/)
const { data: mostViewedResponse } = await useAsyncData(
  'blog-detail-most-viewed',
  async () => {
    try {
      return await blogService.getMostViewedBlogPosts({ page: 1, page_size: 5 });
    } catch {
      return null;
    }
  }
);

// 2. Sidebar Widget B: Blog Categories (GET /api/v1/blog/posts/categories/)
const { data: categoriesResponse } = await useAsyncData(
  'blog-detail-categories',
  async () => {
    try {
      return await blogService.getBlogCategories({ page: 1, page_size: 8 });
    } catch {
      return null;
    }
  }
);

// 3. Sidebar Widget C: Popular Product Suggestions (GET /api/v1/products/?page_size=2&ordering=popularity)
const { data: productSuggestionsResponse } = await useAsyncData(
  'blog-detail-product-suggestions',
  async () => {
    try {
      return await productService.getProductsList({
        page_size: 2,
        ordering: 'popularity'
      });
    } catch {
      return null;
    }
  }
);

// 4. Published fallback & category-filtered posts for bottom Related Articles (and sidebar fallback)
const primaryCategorySlug = computed(() => post.value?.categories?.[0]?.slug?.trim() || '');

const { data: relatedCategoryPostsResponse } = await useAsyncData(
  () => `blog-detail-category-posts-${primaryCategorySlug.value || 'none'}`,
  async () => {
    if (!primaryCategorySlug.value) return null;
    try {
      return await blogService.getBlogPosts({
        category_slug: primaryCategorySlug.value,
        status: 'PUBLISHED',
        page: 1,
        page_size: 8
      });
    } catch {
      return null;
    }
  },
  {
    watch: [primaryCategorySlug]
  }
);

const { data: fallbackPublishedResponse } = await useAsyncData(
  'blog-detail-published-fallback',
  async () => {
    try {
      return await blogService.getBlogPosts({
        status: 'PUBLISHED',
        page: 1,
        page_size: 10
      });
    } catch {
      return null;
    }
  }
);

interface SidebarPostRow {
  id: number;
  slug: string;
  title: string;
  viewCount?: number;
}

const recommendedSidebarPosts = computed<SidebarPostRow[]>(() => {
  const currentId = post.value?.id;
  const currentSlug = post.value?.slug || param.value;
  const seenIds = new Set<number>();
  const seenSlugs = new Set<string>();
  const items: SidebarPostRow[] = [];

  const mostViewedList: MostViewedBlogPost[] = mostViewedResponse.value?.results || [];
  for (const item of mostViewedList) {
    if (!item?.slug) continue;
    if (currentId !== undefined && item.id === currentId) continue;
    if (currentSlug && item.slug === currentSlug) continue;
    if (seenIds.has(item.id) || seenSlugs.has(item.slug)) continue;

    seenIds.add(item.id);
    seenSlugs.add(item.slug);
    items.push({
      id: item.id,
      slug: item.slug,
      title: decodeHtmlEntities(item.name),
      viewCount: typeof item.view_count === 'number' ? item.view_count : undefined
    });
    if (items.length >= 4) break;
  }

  if (items.length > 0) {
    return items;
  }

  // Fallback to published blog listing if most-viewed returns no usable posts
  const fallbackList: BlogPostItem[] = fallbackPublishedResponse.value?.results || [];
  for (const item of fallbackList) {
    if (!item?.slug) continue;
    if (currentId !== undefined && item.id === currentId) continue;
    if (currentSlug && item.slug === currentSlug) continue;
    if (seenIds.has(item.id) || seenSlugs.has(item.slug)) continue;

    seenIds.add(item.id);
    seenSlugs.add(item.slug);
    items.push({
      id: item.id,
      slug: item.slug,
      title: decodeHtmlEntities(item.title)
    });
    if (items.length >= 4) break;
  }

  return items;
});

const sidebarCategories = computed<BlogCategory[]>(() => {
  return (categoriesResponse.value?.results || []).slice(0, 8);
});

const suggestedProducts = computed<Product[]>(() => {
  return (productSuggestionsResponse.value?.results || []).slice(0, 2);
});

const relatedBottomPosts = computed<BlogPostItem[]>(() => {
  const currentId = post.value?.id;
  const currentSlug = post.value?.slug || param.value;

  const excludedIds = new Set<number>();
  const excludedSlugs = new Set<string>();

  if (currentId !== undefined) excludedIds.add(currentId);
  if (currentSlug) excludedSlugs.add(currentSlug);

  for (const rec of recommendedSidebarPosts.value) {
    excludedIds.add(rec.id);
    excludedSlugs.add(rec.slug);
  }

  const collected: BlogPostItem[] = [];
  const combinedCandidates = [
    ...(relatedCategoryPostsResponse.value?.results || []),
    ...(fallbackPublishedResponse.value?.results || [])
  ];

  for (const candidate of combinedCandidates) {
    if (!candidate?.slug) continue;
    if (excludedIds.has(candidate.id) || excludedSlugs.has(candidate.slug)) continue;

    excludedIds.add(candidate.id);
    excludedSlugs.add(candidate.slug);
    collected.push(candidate);

    if (collected.length >= 3) break;
  }

  return collected;
});

// Breadcrumbs setup
const breadcrumbItems = computed(() => [
  { name: 'Blog', url: '/blog/' },
  {
    name: post.value?.title ? decodeHtmlEntities(post.value.title) : 'Article Detail',
    url: `/blog/${post.value?.slug || param.value}/`
  }
]);

// Author metadata (strictly from post.author)
const authorDisplayName = computed(() => {
  const author = post.value?.author;
  if (!author) return '';
  const name = (author.full_name || author.username || '').trim();
  return name ? decodeHtmlEntities(name) : '';
});

// Visible Excerpt (post.excerpt first, fallback to post.seo_description)
const displayExcerpt = computed(() => {
  const rawExcerpt = post.value?.excerpt?.trim();
  if (rawExcerpt) {
    return decodeHtmlEntities(rawExcerpt.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim());
  }
  const rawSeoDesc = post.value?.seo_description?.trim();
  if (rawSeoDesc) {
    return decodeHtmlEntities(rawSeoDesc);
  }
  return '';
});

// Decoded Featured Image Alt
const featuredImageAlt = computed(() => {
  const rawAlt = post.value?.featured_image_alt_text?.trim();
  if (rawAlt) return decodeHtmlEntities(rawAlt);
  const rawTitle = post.value?.title?.trim();
  if (rawTitle) return decodeHtmlEntities(rawTitle);
  return 'Blog article cover image';
});

// Robots directive computation (seo_noindex, seo_nofollow)
const robotsContent = computed(() => {
  if (error.value || !post.value) return 'noindex, follow';
  const noindex = post.value.seo_noindex ? 'noindex' : 'index';
  const nofollow = post.value.seo_nofollow ? 'nofollow' : 'follow';
  if (noindex === 'index' && nofollow === 'follow') return 'index, follow';
  return `${noindex}, ${nofollow}`;
});

const seoTitle = computed(() => {
  if (!post.value) return 'Article Not Found';
  const raw = post.value.seo_title?.trim() || post.value.title?.trim();
  return raw ? decodeHtmlEntities(raw) : 'Blog Article';
});

const seoDescription = computed(() => {
  if (!post.value) {
    return 'The requested article could not be found at Best Computer Hub.';
  }
  if (post.value.seo_description?.trim()) {
    return decodeHtmlEntities(post.value.seo_description.trim());
  }
  if (post.value.excerpt?.trim()) {
    return decodeHtmlEntities(post.value.excerpt.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim());
  }
  if (post.value.content) {
    const cleanText = decodeHtmlEntities(
      post.value.content.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim()
    );
    return cleanText.slice(0, 160) + (cleanText.length > 160 ? '...' : '');
  }
  return 'Read the latest technology updates and hardware reviews at Best Computer Hub.';
});

const canonicalHref = computed(() => {
  if (!post.value?.slug) return undefined;
  return `${siteOrigin.value}/blog/${post.value.slug}/`;
});

useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ogTitle: seoTitle,
  ogDescription: seoDescription,
  ogType: () => (post.value ? 'article' : 'website'),
  ogUrl: () => canonicalHref.value || `${siteOrigin.value}/blog/`,
  ogImage: () => post.value?.featured_image || '/logo.png',
  robots: robotsContent
});

useHead({
  link: computed(() =>
    canonicalHref.value
      ? [
          {
            rel: 'canonical',
            href: canonicalHref.value
          }
        ]
      : []
  )
});

// Safe Date Formatter
const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return 'Recently Published';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Recently Published';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return 'Recently Published';
  }
};

// Estimated Reading Time
const readingTime = computed(() => {
  if (!post.value?.content) return '3 min read';
  const text = decodeHtmlEntities(post.value.content.replace(/<[^>]*>?/gm, ' '));
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
});

// Sanitized base HTML (sanitized before heading ID injection)
const sanitizedBaseHtml = computed(() => {
  if (!post.value?.content) return '';
  return sanitizeCmsHtml(post.value.content, { mediaOrigin: mediaOrigin.value });
});

// Table of Contents Generator from Sanitized Content Headings
interface TocItem {
  id: string;
  text: string;
  level: number;
}

const tocAndProcessedContent = computed<{ toc: TocItem[]; html: string }>(() => {
  const baseHtml = sanitizedBaseHtml.value;
  if (!baseHtml) return { toc: [], html: '' };

  const normalizedHtml = normalizeCmsRichTextHtml(baseHtml);
  if (!normalizedHtml) return { toc: [], html: '' };

  const toc: TocItem[] = [];
  let index = 0;

  const html = normalizedHtml.replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi, (fullMatch, levelStr, attrs, innerHtml) => {
    const rawText = String(innerHtml).replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim();
    if (!rawText) return fullMatch;

    const level = parseInt(levelStr, 10);
    const slugPart = rawText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
    const id = `heading-${index++}-${slugPart}`;
    toc.push({ id, text: decodeHtmlEntities(rawText), level });

    const rawAttrs = String(attrs || '').replace(/\s+id\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    const classMatch = rawAttrs.match(/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const existingClass = (classMatch?.[1] ?? classMatch?.[2] ?? '').trim();
    const mergedClass = existingClass ? `${existingClass} scroll-mt-28 md:scroll-mt-32` : 'scroll-mt-28 md:scroll-mt-32';
    const cleanedAttrs = rawAttrs
      .replace(/\s+class\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .trim();
    const attrPrefix = cleanedAttrs ? ` ${cleanedAttrs}` : '';
    return `<h${levelStr}${attrPrefix} id="${id}" class="${mergedClass}">${innerHtml}</h${levelStr}>`;
  });

  return { toc, html };
});

const tableOfContents = computed<TocItem[]>(() => tocAndProcessedContent.value.toc);

const processedContent = computed(() => tocAndProcessedContent.value.html);

// Collapsible TOC state (collapsed by default on mobile; expanded on tablet/desktop mount)
const isTocOpen = ref(false);

const scrollToHeading = (id: string) => {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth' });
  }
};

// Reading progress bar (positioned at bottom edge so it never overlaps global Header or mobile BottomNav)
const scrollProgress = ref(0);
const handleScroll = () => {
  if (typeof window === 'undefined') return;
  const windowHeight = window.innerHeight;
  const documentHeight = document.documentElement.scrollHeight;
  const scrollTop = window.scrollY;
  const maxScroll = documentHeight - windowHeight;
  const pct = maxScroll > 0 ? (scrollTop / maxScroll) * 100 : 0;
  scrollProgress.value = Math.min(100, Math.max(0, pct));
};

// Font size scaling state for long-form reading comfort
const fontSizeMode = ref<'normal' | 'large' | 'xlarge'>('normal');
const toggleFontSize = () => {
  if (fontSizeMode.value === 'normal') fontSizeMode.value = 'large';
  else if (fontSizeMode.value === 'large') fontSizeMode.value = 'xlarge';
  else fontSizeMode.value = 'normal';
};

const fontSizeClass = computed(() => {
  switch (fontSizeMode.value) {
    case 'large':
      return 'text-base sm:text-lg leading-relaxed';
    case 'xlarge':
      return 'text-lg sm:text-xl leading-relaxed';
    default:
      return 'text-sm sm:text-base leading-relaxed';
  }
});

// Share & Copy utilities
const isCopied = ref(false);
const shareArticle = async () => {
  if (typeof navigator !== 'undefined' && navigator.share && post.value) {
    try {
      await navigator.share({
        title: decodeHtmlEntities(post.value.title) || 'Best Computer Hub Journal',
        text: seoDescription.value || '',
        url: window.location.href
      });
      return;
    } catch {
      // Fallback to clipboard
    }
  }
  copyToClipboard();
};

const copyToClipboard = () => {
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    navigator.clipboard.writeText(window.location.href);
    isCopied.value = true;
    toastSuccess('Article link copied to clipboard!');
    setTimeout(() => {
      isCopied.value = false;
    }, 2500);
  }
};

// Storefront Blog Editing authorization via centralized useAdminPermissions()
const canEditBlogPostFromStorefront = computed(() => {
  return hasPermission('blog_api.change_blogpost') || canEditInModule('/admin/blog/posts');
});

// Inline editing state
const editingField = ref<'title' | 'seo_description' | 'content' | null>(null);
const isFieldSaving = ref<'title' | 'seo_description' | 'content' | null>(null);

const editTitleValue = ref('');
const editSeoDescValue = ref('');
const editContentValue = ref('');

const titleInputRef = ref<HTMLInputElement | null>(null);
const seoDescTextareaRef = ref<HTMLTextAreaElement | null>(null);
const contentEditorContainerRef = ref<HTMLElement | null>(null);

const focusActiveEditor = (field: 'title' | 'seo_description' | 'content' | null) => {
  if (!field) return;
  nextTick(() => {
    if (field === 'title') {
      titleInputRef.value?.focus();
    } else if (field === 'seo_description') {
      seoDescTextareaRef.value?.focus();
    } else if (field === 'content') {
      const editable = contentEditorContainerRef.value?.querySelector<HTMLElement>(
        '[contenteditable="true"], textarea'
      );
      editable?.focus();
    }
  });
};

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

const hasFieldChanged = (field: 'title' | 'seo_description' | 'content'): boolean => {
  const targetPost = post.value;
  if (!targetPost) return false;

  if (field === 'title') {
    const newVal = editTitleValue.value.trim();
    const oldVal = (targetPost.title || '').trim();
    return Boolean(newVal && newVal !== oldVal);
  }
  if (field === 'seo_description') {
    const newVal = editSeoDescValue.value.trim();
    const oldVal = (targetPost.seo_description || '').trim();
    return newVal !== oldVal;
  }
  if (field === 'content') {
    const newVal = editContentValue.value;
    const oldVal = targetPost.content || '';
    return !isHtmlEquivalent(newVal, oldVal);
  }
  return false;
};

const isSaveConfirmOpen = ref(false);
const pendingSaveField = ref<'title' | 'seo_description' | 'content' | null>(null);

const requestSave = (field: 'title' | 'seo_description' | 'content') => {
  if (!hasFieldChanged(field)) {
    editingField.value = null;
    return;
  }
  pendingSaveField.value = field;
  isSaveConfirmOpen.value = true;
};

const confirmSave = () => {
  if (pendingSaveField.value) {
    const field = pendingSaveField.value;
    pendingSaveField.value = null;
    isSaveConfirmOpen.value = false;
    saveField(field);
  }
};

const cancelSave = () => {
  const activeField = pendingSaveField.value || editingField.value;
  pendingSaveField.value = null;
  isSaveConfirmOpen.value = false;
  focusActiveEditor(activeField);
};

const startEditing = (field: 'title' | 'seo_description' | 'content') => {
  if (!canEditBlogPostFromStorefront.value) return;

  editingField.value = field;

  if (field === 'title') {
    editTitleValue.value = post.value?.title || '';
    focusActiveEditor('title');
  } else if (field === 'seo_description') {
    editSeoDescValue.value = post.value?.seo_description || '';
    focusActiveEditor('seo_description');
  } else if (field === 'content') {
    editContentValue.value = post.value?.content || '';
    focusActiveEditor('content');
  }
};

const cancelEditing = () => {
  editingField.value = null;
  isFieldSaving.value = null;
};

const saveField = async (field: 'title' | 'seo_description' | 'content') => {
  if (isFieldSaving.value === field) return;

  const targetPost = post.value;
  if (!targetPost?.id) return;

  if (!hasFieldChanged(field)) {
    editingField.value = null;
    return;
  }

  const payload: Record<string, string> = {};
  if (field === 'title') {
    payload.title = editTitleValue.value.trim();
  } else if (field === 'seo_description') {
    payload.seo_description = editSeoDescValue.value.trim();
  } else if (field === 'content') {
    payload.content = editContentValue.value;
  }

  isFieldSaving.value = field;

  try {
    const updated = await blogService.updateBlogPost(targetPost.id, payload);
    toastSuccess('Blog post updated successfully.');

    if (post.value) {
      if (field === 'title') {
        post.value.title = updated.title;
      } else if (field === 'seo_description') {
        post.value.seo_description = updated.seo_description;
      } else if (field === 'content') {
        post.value.content = updated.content;
      }
    }

    editingField.value = null;
  } catch (err: any) {
    handleApiError(err, 'Failed to update blog post.');
  } finally {
    isFieldSaving.value = null;
  }
};

const handleFocusOut = (event: FocusEvent, field: 'content') => {
  const container = event.currentTarget as HTMLElement | null;
  const relatedTarget = event.relatedTarget as HTMLElement | null;

  if (container && relatedTarget && container.contains(relatedTarget)) {
    return;
  }

  requestSave(field);
};

// Storefront Category Management state & handlers (guarded by change_blogpost permission)
const getPostIdentityKey = (
  currentPost: BlogPostItem | null | undefined,
  routeSlug: string
): string => {
  const resolved = resolvePostTagsIdentifier(currentPost, routeSlug);
  return resolved !== null ? String(resolved) : '';
};

const isCategoryPickerOpen = ref(false);
const categoryPickerContainerRef = ref<HTMLElement | null>(null);
const categoryPickerTriggerRef = ref<HTMLButtonElement | null>(null);
const categoryPickerSearchInputRef = ref<HTMLInputElement | null>(null);
const categoryPickerSearchQuery = ref('');
const selectedCategoryIdsToAdd = ref<number[]>([]);
const isAddingCategories = ref(false);
const removingCategoryIds = ref<number[]>([]);
let categoryNavigationEpoch = 0;

const assignedCategoryIds = computed<Set<number>>(() => {
  const set = new Set<number>();
  for (const cat of post.value?.categories || []) {
    const idNum = Number(cat?.id);
    if (Number.isInteger(idNum) && idNum > 0) {
      set.add(idNum);
    }
  }
  return set;
});

const categoryPickerPagination = useInfinitePagination<Category>({
  fetcher: async (params) => {
    return await categoryService.getCategoriesList({
      page: params.page,
      page_size: 10,
      search: params.search
    });
  },
  search: categoryPickerSearchQuery,
  pageSize: 10,
  dedupeKey: (cat) => String(cat.id),
  autoFetch: false
});

const closeCategoryPicker = (restoreFocus = false) => {
  if (isAddingCategories.value) return;
  if (isCategoryPickerOpen.value) {
    isCategoryPickerOpen.value = false;
    selectedCategoryIdsToAdd.value = [];
    if (restoreFocus) {
      nextTick(() => {
        categoryPickerTriggerRef.value?.focus();
      });
    }
  }
};

const toggleCategoryPicker = async () => {
  if (!canEditBlogPostFromStorefront.value || isAddingCategories.value) return;
  if (isCategoryPickerOpen.value) {
    closeCategoryPicker(false);
    return;
  }

  selectedCategoryIdsToAdd.value = [];
  isCategoryPickerOpen.value = true;
  if (categoryPickerPagination.items.value.length === 0 && !categoryPickerPagination.isLoading.value) {
    categoryPickerPagination.refresh();
  }
  await nextTick();
  categoryPickerSearchInputRef.value?.focus();
};

const toggleCategoryToAdd = (catId: string | number) => {
  if (isAddingCategories.value) return;
  const numericId = Number(catId);
  if (!Number.isInteger(numericId) || numericId <= 0) return;
  if (assignedCategoryIds.value.has(numericId)) return;

  const idx = selectedCategoryIdsToAdd.value.indexOf(numericId);
  if (idx === -1) {
    selectedCategoryIdsToAdd.value = [...selectedCategoryIdsToAdd.value, numericId];
  } else {
    selectedCategoryIdsToAdd.value = selectedCategoryIdsToAdd.value.filter((id) => id !== numericId);
  }
};

const handleAddCategories = async () => {
  if (!canEditBlogPostFromStorefront.value) return;
  if (isAddingCategories.value || removingCategoryIds.value.length > 0) return;

  const targetPost = post.value;
  const targetIdentifier = resolvePostTagsIdentifier(targetPost, param.value);
  if (!targetPost || targetIdentifier === null) return;

  const categoryIdsToSubmit = Array.from(
    new Set(
      selectedCategoryIdsToAdd.value
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0 && !assignedCategoryIds.value.has(id))
    )
  );
  if (categoryIdsToSubmit.length === 0) return;

  const requestEpoch = categoryNavigationEpoch;
  const requestPostKey = getPostIdentityKey(targetPost, param.value);
  isAddingCategories.value = true;

  try {
    const updatedPost = await blogService.assignBlogPostCategories(targetIdentifier, categoryIdsToSubmit);
    if (requestEpoch !== categoryNavigationEpoch || getPostIdentityKey(post.value, param.value) !== requestPostKey) {
      return;
    }

    if (post.value && updatedPost && Array.isArray(updatedPost.categories)) {
      post.value = {
        ...post.value,
        categories: updatedPost.categories
      };
    }

    selectedCategoryIdsToAdd.value = [];
    isCategoryPickerOpen.value = false;
    toastSuccess(categoryIdsToSubmit.length === 1 ? 'Category added to blog post.' : 'Categories added to blog post.');
  } catch (err: any) {
    if (requestEpoch !== categoryNavigationEpoch || getPostIdentityKey(post.value, param.value) !== requestPostKey) {
      return;
    }
    handleApiError(err, 'Failed to add categories to blog post.');
  } finally {
    if (requestEpoch === categoryNavigationEpoch) {
      isAddingCategories.value = false;
    }
  }
};

const handleRemoveCategory = async (categoryId: number | string) => {
  if (!canEditBlogPostFromStorefront.value) return;
  const numericId = Number(categoryId);
  if (!Number.isInteger(numericId) || numericId <= 0) return;
  if (isAddingCategories.value || removingCategoryIds.value.includes(numericId)) return;

  const targetPost = post.value;
  const targetIdentifier = resolvePostTagsIdentifier(targetPost, param.value);
  if (!targetPost || targetIdentifier === null) return;

  const requestEpoch = categoryNavigationEpoch;
  const requestPostKey = getPostIdentityKey(targetPost, param.value);
  removingCategoryIds.value = [...removingCategoryIds.value, numericId];

  try {
    const res = await blogService.removeBlogPostCategory(targetIdentifier, numericId);
    if (requestEpoch !== categoryNavigationEpoch || getPostIdentityKey(post.value, param.value) !== requestPostKey) {
      return;
    }

    if (post.value) {
      const nextCategories =
        res && typeof res === 'object' && Array.isArray(res.categories)
          ? res.categories
          : (post.value.categories || []).filter((cat) => Number(cat.id) !== numericId);

      post.value = {
        ...post.value,
        categories: nextCategories
      };
    }

    toastSuccess('Category removed from blog post.');
  } catch (err: any) {
    if (requestEpoch !== categoryNavigationEpoch || getPostIdentityKey(post.value, param.value) !== requestPostKey) {
      return;
    }
    handleApiError(err, 'Failed to remove category from blog post.');
  } finally {
    if (requestEpoch === categoryNavigationEpoch) {
      removingCategoryIds.value = removingCategoryIds.value.filter((id) => id !== numericId);
    }
  }
};

const handleCategoryPickerClickOutside = (event: MouseEvent) => {
  if (!isCategoryPickerOpen.value || isAddingCategories.value) return;
  const target = event.target as Node | null;
  if (categoryPickerContainerRef.value && target && !categoryPickerContainerRef.value.contains(target)) {
    closeCategoryPicker(false);
  }
};

const handleCategoryPickerKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isCategoryPickerOpen.value && !isAddingCategories.value) {
    closeCategoryPicker(true);
  }
};

// Reset transient editing/copy/category-management state when navigating reactively between slugs
watch(param, () => {
  editingField.value = null;
  isFieldSaving.value = null;
  isSaveConfirmOpen.value = false;
  pendingSaveField.value = null;
  isCopied.value = false;
  scrollProgress.value = 0;

  categoryNavigationEpoch += 1;
  isCategoryPickerOpen.value = false;
  selectedCategoryIdsToAdd.value = [];
  isAddingCategories.value = false;
  removingCategoryIds.value = [];
});

onMounted(() => {
  isTocOpen.value = window.innerWidth >= 768;
  window.addEventListener('scroll', handleScroll, { passive: true });
  document.addEventListener('mousedown', handleCategoryPickerClickOutside);
  document.addEventListener('keydown', handleCategoryPickerKeydown);
  handleScroll();
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
  document.removeEventListener('mousedown', handleCategoryPickerClickOutside);
  document.removeEventListener('keydown', handleCategoryPickerKeydown);
});
</script>

<template>
  <div class="bg-background text-foreground pt-5 sm:pt-8 md:pt-0 pb-16 sm:pb-20">
    <!-- Reading Progress Indicator (bottom-docked above mobile BottomNav to never conflict with Header) -->
    <div
      v-if="!isLoading && post"
      class="fixed bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom,0px))] md:bottom-0 inset-x-0 h-[3px] bg-border/30 z-40 pointer-events-none"
      role="progressbar"
      aria-label="Article reading progress"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="Math.round(scrollProgress)"
    >
      <div
        class="h-full w-full bg-primary origin-left transition-transform duration-150 ease-out"
        :style="{ transform: `scaleX(${scrollProgress / 100})` }"
      ></div>
    </div>

    <!-- Non-Sticky Breadcrumb & Reading Utility Strip (aligned with /product/[slug]/) -->
    <div class="bg-muted/30 border-b">
      <div class="container mx-auto px-4 py-2 sm:py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
        <UiBreadcrumbs :items="breadcrumbItems" class="w-full sm:w-auto min-w-0 sm:flex-1" />

        <div class="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 shrink-0">
          <UiButton
            type="button"
            variant="outline"
            size="sm"
            class="min-h-[36px] sm:min-h-[32px] h-9 sm:h-8 px-3 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground gap-1.5"
            :title="`Adjust Text Size (Current: ${fontSizeMode})`"
            :aria-label="`Adjust article font size, current size ${fontSizeMode}`"
            @click="toggleFontSize"
          >
            <Type class="w-3.5 h-3.5 text-primary shrink-0" />
            <span class="capitalize">{{ fontSizeMode === 'xlarge' ? 'XL' : fontSizeMode }} Font</span>
          </UiButton>

          <UiButton
            to="/blog/"
            variant="ghost"
            size="sm"
            class="min-h-[36px] sm:min-h-[32px] h-9 sm:h-8 px-2.5 rounded-lg text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-primary gap-1.5"
          >
            <ArrowLeft class="w-3.5 h-3.5 shrink-0" />
            <span>All Articles</span>
          </UiButton>
        </div>
      </div>
    </div>

    <!-- Loading State Skeleton (Matches 2-Column 8:4 / 9:3 Structure) -->
    <div v-if="isLoading" class="container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-10 items-start animate-pulse">
        <div class="lg:col-span-8 xl:col-span-9 bg-card border border-border/80 rounded-2xl p-4 sm:p-6 lg:p-8 space-y-6">
          <div class="flex flex-wrap gap-2">
            <div class="h-5 w-24 bg-muted rounded-full"></div>
            <div class="h-5 w-28 bg-muted rounded-md"></div>
            <div class="h-5 w-20 bg-muted rounded-md"></div>
          </div>
          <div class="space-y-2.5">
            <div class="h-8 w-11/12 bg-muted rounded-xl"></div>
            <div class="h-8 w-2/3 bg-muted rounded-xl"></div>
          </div>
          <div class="h-4 w-full bg-muted rounded"></div>
          <div class="aspect-[16/9] w-full bg-muted rounded-xl sm:rounded-2xl"></div>
          <div class="space-y-3 pt-2">
            <div class="h-4 bg-muted rounded w-full"></div>
            <div class="h-4 bg-muted rounded w-11/12"></div>
            <div class="h-4 bg-muted rounded w-5/6"></div>
            <div class="h-4 bg-muted rounded w-full"></div>
          </div>
        </div>

        <div class="lg:col-span-4 xl:col-span-3 space-y-4 sm:space-y-6">
          <div class="bg-card border border-border/80 rounded-2xl p-4 sm:p-5 space-y-3">
            <div class="h-5 w-40 bg-muted rounded"></div>
            <div v-for="i in 4" :key="`sk-post-${i}`" class="h-11 bg-muted/70 rounded-xl"></div>
          </div>
          <div class="bg-card border border-border/80 rounded-2xl p-4 sm:p-5 space-y-3">
            <div class="h-5 w-32 bg-muted rounded"></div>
            <div v-for="i in 4" :key="`sk-cat-${i}`" class="h-10 bg-muted/70 rounded-xl"></div>
          </div>
          <div class="bg-card border border-border/80 rounded-2xl p-4 sm:p-5 space-y-3">
            <div class="h-5 w-36 bg-muted rounded"></div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div v-for="i in 2" :key="`sk-prod-${i}`" class="h-56 bg-muted/70 rounded-xl"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Error / Not Found State -->
    <div v-else-if="error || !post" class="container mx-auto px-4 mt-12 sm:mt-16 max-w-lg text-center">
      <div class="p-8 sm:p-10 rounded-2xl bg-card border border-border/80 shadow-sm space-y-5">
        <div class="w-16 h-16 bg-destructive/10 text-destructive rounded-2xl flex items-center justify-center mx-auto border border-destructive/20">
          <AlertCircle class="w-8 h-8" />
        </div>
        <div class="space-y-2">
          <h1 class="text-[26px] font-display font-bold text-foreground">Article Not Found</h1>
          <p class="text-muted-foreground text-sm leading-relaxed">
            The requested article could not be loaded or may have been updated or moved.
          </p>
        </div>
        <div class="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <UiButton variant="outline" class="gap-2 rounded-xl" @click="refresh">
            <RefreshCw class="w-4 h-4" /> Try Again
          </UiButton>
          <UiButton to="/blog/" class="gap-2 rounded-xl">
            <ArrowLeft class="w-4 h-4" /> Return to Blog
          </UiButton>
        </div>
      </div>
    </div>

    <!-- Article Loaded Content -->
    <template v-else>
      <div class="container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-10 items-start">
          <!-- Main Article Column (Matches Product Details 8/12 -> 9/12) -->
          <div class="lg:col-span-8 xl:col-span-9 min-w-0">
            <div class="bg-card text-card-foreground border border-border/80 rounded-2xl p-4 sm:p-6 lg:p-8 shadow-sm space-y-5 sm:space-y-6">
              <!-- 1–3. Structured Article Header -->
              <header class="border-b border-border pb-4 sm:pb-5 space-y-3 sm:space-y-3.5 text-left">
                <!-- 1. Category Navigation Row -->
                <div class="flex flex-wrap items-center gap-2" aria-label="Article categories">
                  <template v-if="post.categories && post.categories.length > 0">
                    <template v-if="canEditBlogPostFromStorefront">
                      <span
                        v-for="cat in post.categories"
                        :key="cat.id"
                        class="inline-flex items-stretch max-w-full rounded-full bg-primary/10 border border-primary/20 overflow-hidden transition-colors"
                      >
                        <NuxtLink
                          :to="`/blog/?category_slug=${encodeURIComponent(cat.slug)}`"
                          class="inline-flex items-center pl-3 pr-2 py-1 text-[10px] font-bold uppercase tracking-widest text-primary hover:text-primary-hover hover:bg-primary/5 truncate max-w-[190px] sm:max-w-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                        >
                          {{ decodeHtmlEntities(cat.name) }}
                        </NuxtLink>
                        <button
                          type="button"
                          :disabled="isAddingCategories || removingCategoryIds.includes(Number(cat.id))"
                          :aria-label="`Remove category ${decodeHtmlEntities(cat.name)}`"
                          :title="`Remove ${decodeHtmlEntities(cat.name)}`"
                          class="inline-flex items-center justify-center min-w-[30px] min-h-[30px] sm:min-w-[26px] sm:min-h-[26px] px-1.5 border-l border-primary/20 text-primary/75 hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                          @click="handleRemoveCategory(cat.id)"
                        >
                          <Loader2
                            v-if="removingCategoryIds.includes(Number(cat.id))"
                            class="w-3 h-3 animate-spin"
                            aria-hidden="true"
                          />
                          <X v-else class="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    </template>
                    <template v-else>
                      <NuxtLink
                        v-for="cat in post.categories"
                        :key="cat.id"
                        :to="`/blog/?category_slug=${encodeURIComponent(cat.slug)}`"
                        class="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <UiBadge
                          variant="primary"
                          size="xs"
                          class="hover:bg-primary/20 transition-colors"
                        >
                          {{ decodeHtmlEntities(cat.name) }}
                        </UiBadge>
                      </NuxtLink>
                    </template>
                  </template>
                  <NuxtLink
                    v-else
                    to="/blog/"
                    class="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <UiBadge variant="secondary" size="xs">
                      Tech Journal
                    </UiBadge>
                  </NuxtLink>

                  <!-- Storefront Category Management Picker (Visible only with blog_api.change_blogpost) -->
                  <div
                    v-if="canEditBlogPostFromStorefront"
                    ref="categoryPickerContainerRef"
                    class="relative inline-flex items-center"
                  >
                    <button
                      ref="categoryPickerTriggerRef"
                      type="button"
                      :aria-expanded="isCategoryPickerOpen"
                      aria-haspopup="dialog"
                      aria-label="Add categories"
                      :disabled="isAddingCategories"
                      class="inline-flex items-center gap-1 min-h-[30px] sm:min-h-[26px] px-2.5 py-1 rounded-full border border-dashed border-primary/40 bg-background hover:bg-primary/10 hover:border-primary text-[10px] font-bold uppercase tracking-wider text-primary transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      @click="toggleCategoryPicker"
                    >
                      <Plus class="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Add Category</span>
                    </button>

                    <div
                      v-if="isCategoryPickerOpen"
                      class="fixed inset-0 bg-black/40 z-[55] sm:hidden"
                      aria-hidden="true"
                      @click="closeCategoryPicker(true)"
                    ></div>

                    <div
                      v-if="isCategoryPickerOpen"
                      role="dialog"
                      aria-label="Add categories to blog post"
                      class="fixed inset-x-4 top-32 max-h-[calc(100dvh-9.5rem)] overflow-y-auto sm:overflow-visible sm:max-h-none sm:inset-auto sm:absolute sm:left-0 sm:top-full sm:mt-1.5 sm:w-80 z-[60] bg-card text-card-foreground border border-border rounded-xl shadow-lg p-3 space-y-2.5"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-[11px] font-bold uppercase tracking-wider text-foreground">
                          Add Categories
                        </span>
                        <button
                          type="button"
                          :disabled="isAddingCategories"
                          aria-label="Close category picker"
                          class="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          @click="closeCategoryPicker(true)"
                        >
                          <X class="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div class="relative">
                        <Search
                          class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          ref="categoryPickerSearchInputRef"
                          v-model="categoryPickerSearchQuery"
                          type="text"
                          placeholder="Search categories..."
                          aria-label="Search available categories"
                          :disabled="isAddingCategories"
                          class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-primary"
                        />
                      </div>

                      <div class="max-h-48 overflow-y-auto pr-1 space-y-1">
                        <button
                          v-for="cat in categoryPickerPagination.items.value"
                          :key="cat.id"
                          type="button"
                          :disabled="isAddingCategories || assignedCategoryIds.has(Number(cat.id))"
                          :aria-pressed="selectedCategoryIdsToAdd.includes(Number(cat.id))"
                          :class="cn(
                            'w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs text-left transition-colors',
                            assignedCategoryIds.has(Number(cat.id))
                              ? 'opacity-60 bg-muted/40 text-muted-foreground cursor-not-allowed'
                              : selectedCategoryIdsToAdd.includes(Number(cat.id))
                                ? 'bg-primary/10 text-primary font-semibold cursor-pointer'
                                : 'hover:bg-muted text-foreground cursor-pointer'
                          )"
                          @click="toggleCategoryToAdd(cat.id)"
                        >
                          <span class="flex items-center gap-2 min-w-0">
                            <span
                              :class="cn(
                                'w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 transition-colors',
                                assignedCategoryIds.has(Number(cat.id))
                                  ? 'border-border bg-muted text-muted-foreground'
                                  : selectedCategoryIdsToAdd.includes(Number(cat.id))
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-muted-foreground/40 bg-background'
                              )"
                            >
                              <Check
                                v-if="assignedCategoryIds.has(Number(cat.id)) || selectedCategoryIdsToAdd.includes(Number(cat.id))"
                                class="w-2.5 h-2.5 stroke-[3]"
                                aria-hidden="true"
                              />
                            </span>
                            <span class="truncate">{{ decodeHtmlEntities(cat.name) }}</span>
                          </span>
                          <span
                            v-if="assignedCategoryIds.has(Number(cat.id))"
                            class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0"
                          >
                            Assigned
                          </span>
                        </button>

                        <div
                          v-if="categoryPickerPagination.isLoading.value && categoryPickerPagination.items.value.length === 0"
                          class="py-4 flex items-center justify-center gap-2 text-xs text-muted-foreground"
                        >
                          <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" aria-hidden="true" />
                          <span>Loading categories...</span>
                        </div>

                        <div
                          v-else-if="categoryPickerPagination.error.value && categoryPickerPagination.items.value.length === 0"
                          class="py-3 text-center space-y-1.5"
                        >
                          <p class="text-xs text-destructive">{{ categoryPickerPagination.error.value }}</p>
                          <button
                            type="button"
                            class="text-xs font-semibold text-primary hover:underline cursor-pointer"
                            @click="categoryPickerPagination.refresh()"
                          >
                            Try Again
                          </button>
                        </div>

                        <div
                          v-else-if="categoryPickerPagination.items.value.length === 0 && !categoryPickerPagination.isLoading.value"
                          class="py-4 text-center text-xs text-muted-foreground"
                        >
                          No categories found.
                        </div>

                        <UiInfiniteScroll
                          v-if="categoryPickerPagination.items.value.length > 0"
                          :has-more="categoryPickerPagination.hasMore.value"
                          :is-loading="categoryPickerPagination.isFetchingNextPage.value"
                          :error="categoryPickerPagination.error.value"
                          :show-end-text="false"
                          @load-more="categoryPickerPagination.loadNextPage"
                          @retry="categoryPickerPagination.loadNextPage"
                        />
                      </div>

                      <div class="pt-2 border-t border-border/70 flex items-center justify-between gap-2">
                        <span class="text-[11px] text-muted-foreground">
                          {{
                            selectedCategoryIdsToAdd.length > 0
                              ? `${selectedCategoryIdsToAdd.length} selected`
                              : 'Select categories'
                          }}
                        </span>
                        <div class="flex items-center gap-1.5">
                          <UiButton
                            type="button"
                            variant="outline"
                            size="sm"
                            :disabled="isAddingCategories"
                            class="h-8 px-2.5 rounded-lg text-xs font-medium"
                            @click="closeCategoryPicker(true)"
                          >
                            Cancel
                          </UiButton>
                          <UiButton
                            type="button"
                            variant="primary"
                            size="sm"
                            :disabled="isAddingCategories || removingCategoryIds.length > 0 || selectedCategoryIdsToAdd.length === 0"
                            class="h-8 px-2.5 rounded-lg text-xs font-semibold gap-1"
                            @click="handleAddCategories"
                          >
                            <Loader2 v-if="isAddingCategories" class="w-3 h-3 animate-spin" aria-hidden="true" />
                            <span>{{ isAddingCategories ? 'Adding...' : 'Add' }}</span>
                          </UiButton>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 2. Article Title -->
                <div class="relative">
                  <template v-if="editingField === 'title'">
                    <div class="flex items-center gap-2">
                      <input
                        ref="titleInputRef"
                        v-model="editTitleValue"
                        type="text"
                        aria-label="Edit article title"
                        :disabled="isFieldSaving === 'title'"
                        class="text-[26px] sm:text-3xl font-display font-bold tracking-tight leading-snug w-full bg-background border border-input rounded-xl px-3 py-1.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-foreground"
                        @blur="requestSave('title')"
                        @keydown.enter="saveField('title')"
                        @keydown.esc="cancelEditing"
                      />
                      <div v-if="isFieldSaving === 'title'" class="shrink-0">
                        <Loader2 class="w-5 h-5 animate-spin text-primary" />
                      </div>
                    </div>
                  </template>
                  <template v-else>
                    <div class="flex items-start justify-between gap-2.5">
                      <h1 class="text-[26px] sm:text-3xl font-display font-bold tracking-tight leading-snug text-foreground break-words">
                        {{ decodeHtmlEntities(post.title) }}
                      </h1>
                      <button
                        v-if="canEditBlogPostFromStorefront"
                        type="button"
                        class="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer mt-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        title="Edit Blog Title"
                        aria-label="Edit Blog Title"
                        @click="startEditing('title')"
                      >
                        <Edit2 class="w-4 h-4" />
                      </button>
                    </div>
                  </template>
                </div>

                <!-- 3. Publication Metadata -->
                <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground font-medium">
                  <span class="inline-flex items-center gap-1.5">
                    <Calendar class="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>{{ formatDate(post.published_at || post.created_at) }}</span>
                  </span>

                  <span class="inline-flex items-center gap-1.5">
                    <Clock class="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>{{ readingTime }}</span>
                  </span>

                  <span v-if="authorDisplayName" class="inline-flex items-center gap-1.5">
                    <User class="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>{{ authorDisplayName }}</span>
                  </span>
                </div>

                <!-- 4. Editorial Excerpt (or Admin SEO Description Editor) -->
                <div v-if="displayExcerpt || canEditBlogPostFromStorefront">
                  <div v-if="editingField === 'seo_description'" class="space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                        Editing Excerpt / SEO Description
                      </span>
                      <div
                        v-if="isFieldSaving === 'seo_description'"
                        class="flex items-center gap-1 text-[10px] text-warning font-bold uppercase tracking-wider"
                      >
                        <Loader2 class="w-3 h-3 animate-spin" /> Saving...
                      </div>
                    </div>
                    <textarea
                      ref="seoDescTextareaRef"
                      v-model="editSeoDescValue"
                      aria-label="Edit SEO description"
                      :disabled="isFieldSaving === 'seo_description'"
                      rows="3"
                      class="w-full text-sm sm:text-base bg-background border border-input rounded-xl px-3 py-2 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-foreground"
                      placeholder="Enter excerpt / SEO description..."
                      @keydown.esc="cancelEditing"
                      @blur="requestSave('seo_description')"
                    ></textarea>
                  </div>
                  <div v-else-if="displayExcerpt" class="flex items-start justify-between gap-2.5">
                    <p class="text-sm sm:text-base text-muted-foreground leading-relaxed">
                      {{ displayExcerpt }}
                    </p>
                    <button
                      v-if="canEditBlogPostFromStorefront"
                      type="button"
                      class="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      title="Edit SEO Description"
                      aria-label="Edit SEO Description"
                      @click="startEditing('seo_description')"
                    >
                      <Edit2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div v-else-if="canEditBlogPostFromStorefront" class="flex items-center">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1.5 p-1.5 -ml-1.5 rounded-lg hover:bg-muted text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      title="Edit SEO Description"
                      aria-label="Edit SEO Description"
                      @click="startEditing('seo_description')"
                    >
                      <Edit2 class="w-3.5 h-3.5" />
                      <span>Add excerpt</span>
                    </button>
                  </div>
                </div>
              </header>

              <!-- 5. Featured Image -->
              <div
                v-if="post.featured_image"
                class="w-full aspect-[16/9] rounded-xl sm:rounded-2xl overflow-hidden bg-muted/30 border border-border/80"
              >
                <img
                  :src="post.featured_image"
                  :alt="featuredImageAlt"
                  class="w-full h-full object-cover object-center"
                />
              </div>

              <!-- 6. Compact Collapsible Table of Contents -->
              <section
                v-if="tableOfContents.length > 0"
                aria-labelledby="article-toc-heading"
                class="bg-muted/20 border border-border rounded-xl p-4"
              >
                <button
                  type="button"
                  :aria-expanded="isTocOpen"
                  aria-controls="article-toc-nav"
                  class="w-full flex items-center justify-between gap-2 text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  @click="isTocOpen = !isTocOpen"
                >
                  <span id="article-toc-heading" class="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground">
                    <List class="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <span>In This Article</span>
                    <span class="text-xs font-medium text-muted-foreground normal-case tracking-normal">
                      ({{ tableOfContents.length }})
                    </span>
                  </span>
                  <ChevronDown
                    :class="[
                      'w-4 h-4 text-muted-foreground transition-transform duration-200 shrink-0',
                      isTocOpen ? 'rotate-180' : ''
                    ]"
                    aria-hidden="true"
                  />
                </button>

                <nav
                  v-show="isTocOpen"
                  id="article-toc-nav"
                  aria-label="Table of contents"
                  class="mt-3 pt-3 border-t border-border/70 space-y-1"
                >
                  <a
                    v-for="item in tableOfContents"
                    :key="item.id"
                    :href="`#${item.id}`"
                    :class="[
                      'block text-xs sm:text-sm hover:text-primary transition-colors py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      item.level === 3
                        ? 'pl-4 border-l-2 border-border/70 text-muted-foreground font-normal'
                        : 'font-semibold text-foreground'
                    ]"
                    @click.prevent="scrollToHeading(item.id)"
                  >
                    {{ item.text }}
                  </a>
                </nav>
              </section>

              <!-- 7. Article Body (Sanitized HTML + .cms-prose) -->
              <div class="space-y-3">
                <div v-if="editingField === 'content'">
                  <div class="flex items-center justify-between gap-2 mb-2">
                    <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                      Editing Body Content
                    </span>
                    <div
                      v-if="isFieldSaving === 'content'"
                      class="flex items-center gap-1 text-[10px] text-warning font-bold uppercase tracking-wider"
                    >
                      <Loader2 class="w-3 h-3 animate-spin" /> Saving...
                    </div>
                  </div>
                  <div ref="contentEditorContainerRef" class="w-full" @focusout="handleFocusOut($event, 'content')">
                    <UiRichTextEditor
                      v-model="editContentValue"
                      min-height="min-h-[300px]"
                      :disabled="isFieldSaving === 'content'"
                      placeholder="Enter article body content..."
                    />
                  </div>
                </div>

                <div v-else class="flex items-start gap-2">
                  <article
                    class="cms-prose max-w-none flex-1 min-w-0 [&_p]:max-w-3xl [&_ul]:max-w-3xl [&_ol]:max-w-3xl [&_blockquote]:max-w-3xl [&_h1]:max-w-3xl [&_h2]:max-w-3xl [&_h3]:max-w-3xl [&_h4]:max-w-3xl [&_h5]:max-w-3xl [&_h6]:max-w-3xl"
                  >
                    <div v-if="processedContent" :class="['cms-prose-content', fontSizeClass]" v-html="processedContent"></div>
                    <p v-else class="text-muted-foreground italic py-6 text-center">
                      No article content available.
                    </p>
                  </article>
                  <button
                    v-if="canEditBlogPostFromStorefront"
                    type="button"
                    class="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    title="Edit Body Content"
                    aria-label="Edit Body Content"
                    @click="startEditing('content')"
                  >
                    <Edit2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <!-- 8. Tags -->
              <div
                v-if="isTagsLoading"
                class="pt-5 border-t border-border/80 flex flex-wrap gap-2 items-center animate-pulse"
                aria-hidden="true"
              >
                <div class="h-4 w-12 bg-muted rounded"></div>
                <div class="h-7 w-20 bg-muted rounded-md"></div>
                <div class="h-7 w-24 bg-muted rounded-md"></div>
                <div class="h-7 w-16 bg-muted rounded-md"></div>
              </div>

              <div
                v-if="!isTagsLoading && postTags.length > 0"
                class="pt-5 border-t border-border/80 flex flex-wrap gap-2 items-center min-w-0"
              >
                <span class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-0.5 inline-flex items-center gap-1 shrink-0">
                  <TagIcon class="w-3 h-3 text-primary shrink-0" aria-hidden="true" />
                  <span>Tags:</span>
                </span>
                <template
                  v-for="tag in postTags"
                  :key="tag.id ?? tag.slug ?? tag.name"
                >
                  <NuxtLink
                    v-if="getTagBlogUrl(tag.slug)"
                    :to="getTagBlogUrl(tag.slug)!"
                    :aria-label="`View articles tagged ${decodeHtmlEntities(tag.name)}`"
                    class="inline-flex items-center max-w-full min-h-[30px] sm:min-h-[26px] px-2.5 py-1 bg-muted/60 border border-border rounded-md text-[11px] font-medium leading-snug text-muted-foreground hover:border-primary/50 hover:bg-primary/10 hover:text-primary transition-colors break-words [overflow-wrap:anywhere] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    #{{ decodeHtmlEntities(tag.name) }}
                  </NuxtLink>
                  <span
                    v-else
                    class="inline-flex items-center max-w-full min-h-[30px] sm:min-h-[26px] px-2.5 py-1 bg-muted/60 border border-border rounded-md text-[11px] font-medium leading-snug text-muted-foreground break-words [overflow-wrap:anywhere]"
                  >
                    #{{ decodeHtmlEntities(tag.name) }}
                  </span>
                </template>
              </div>

              <!-- 9. Footer Actions -->
              <div class="pt-5 border-t border-border/80 flex flex-wrap items-center justify-between gap-3">
                <UiButton
                  to="/blog/"
                  variant="outline"
                  size="sm"
                  class="min-h-[36px] gap-2 rounded-xl text-xs font-bold uppercase tracking-wider"
                >
                  <ArrowLeft class="w-4 h-4 shrink-0" />
                  <span>All Articles</span>
                </UiButton>

                <div class="flex flex-wrap items-center gap-2">
                  <UiButton
                    type="button"
                    variant="outline"
                    size="sm"
                    class="min-h-[36px] gap-1.5 rounded-xl text-xs font-semibold"
                    title="Copy Article Link"
                    aria-label="Copy Article Link"
                    @click="copyToClipboard"
                  >
                    <Check v-if="isCopied" class="w-3.5 h-3.5 text-success shrink-0" />
                    <Copy v-else class="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{{ isCopied ? 'Link Copied!' : 'Copy Link' }}</span>
                  </UiButton>

                  <UiButton
                    type="button"
                    variant="primary"
                    size="sm"
                    class="min-h-[36px] gap-1.5 rounded-xl text-xs font-bold uppercase tracking-wider"
                    title="Share Article"
                    aria-label="Share Article"
                    @click="shareArticle"
                  >
                    <Share2 class="w-3.5 h-3.5 shrink-0" />
                    <span>Share Article</span>
                  </UiButton>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Sidebar (Matches Product Details 4/12 -> 3/12) -->
          <aside
            aria-label="Blog discovery sidebar"
            class="lg:col-span-4 xl:col-span-3 flex flex-col gap-4 sm:gap-6 lg:self-start"
          >
            <!-- A. Recommended Blog Posts -->
            <section
              aria-labelledby="sidebar-recommended-posts-heading"
              class="order-2 lg:order-none bg-card border border-border/80 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm"
            >
              <div class="flex items-center justify-between gap-2 border-b border-border pb-3">
                <div class="flex items-center gap-2">
                  <TrendingUp class="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  <h2 id="sidebar-recommended-posts-heading" class="text-[18px] font-display font-bold text-foreground leading-tight">
                    Recommended Posts
                  </h2>
                </div>
              </div>

              <ul v-if="recommendedSidebarPosts.length > 0" class="space-y-2">
                <li v-for="item in recommendedSidebarPosts" :key="`${item.id}-${item.slug}`">
                  <NuxtLink
                    :to="`/blog/${item.slug}/`"
                    class="min-h-[44px] px-3 py-2 rounded-xl bg-muted/40 border border-border/60 hover:border-primary/50 hover:bg-muted/70 flex items-center justify-between gap-2.5 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span class="text-xs sm:text-sm font-medium text-foreground group-hover:text-primary transition-colors line-clamp-2">
                      {{ item.title }}
                    </span>
                    <span
                      v-if="item.viewCount !== undefined"
                      class="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums shrink-0"
                    >
                      <Eye class="w-3.5 h-3.5 text-muted-foreground/80" aria-hidden="true" />
                      <span>{{ item.viewCount.toLocaleString() }}</span>
                    </span>
                    <ChevronRight
                      v-else
                      class="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary shrink-0"
                      aria-hidden="true"
                    />
                  </NuxtLink>
                </li>
              </ul>

              <p v-else class="text-xs text-muted-foreground py-2 text-center">
                No recommended articles available.
              </p>
            </section>

            <!-- B. Blog Categories -->
            <section
              aria-labelledby="sidebar-blog-categories-heading"
              class="order-3 lg:order-none bg-card border border-border/80 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm"
            >
              <div class="flex items-center justify-between gap-2 border-b border-border pb-3">
                <div class="flex items-center gap-2">
                  <FolderOpen class="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  <h2 id="sidebar-blog-categories-heading" class="text-[18px] font-display font-bold text-foreground leading-tight">
                    Blog Categories
                  </h2>
                </div>
              </div>

              <ul v-if="sidebarCategories.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                <li v-for="cat in sidebarCategories" :key="cat.id">
                  <NuxtLink
                    :to="`/blog/?category_slug=${encodeURIComponent(cat.slug)}`"
                    class="w-full min-h-[40px] px-3 py-2 rounded-xl border border-border/60 bg-muted/40 hover:border-primary/50 hover:bg-muted/70 flex items-center justify-between gap-2 text-left transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span class="text-xs sm:text-sm font-medium text-foreground group-hover:text-primary truncate">
                      {{ decodeHtmlEntities(cat.name) }}
                    </span>
                    <UiBadge variant="secondary" size="xs" class="tabular-nums shrink-0">
                      {{ cat.blog_post_count }}
                    </UiBadge>
                  </NuxtLink>
                </li>
              </ul>

              <p v-else class="text-xs text-muted-foreground py-2 text-center">
                No blog categories available.
              </p>

              <div class="pt-1 border-t border-border/70">
                <UiButton
                  to="/blog/categories/"
                  variant="outline"
                  size="sm"
                  class="w-full min-h-[40px] rounded-xl gap-1.5 text-xs font-bold uppercase tracking-wider hover:bg-primary hover:text-primary-foreground hover:border-primary"
                >
                  <span>See All Categories</span>
                  <ChevronRight class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </UiButton>
              </div>
            </section>

            <!-- C. Product Suggestions (2 Popular Products via CommerceRelatedProductCard) -->
            <section
              aria-labelledby="sidebar-product-suggestions-heading"
              class="order-1 lg:order-none bg-card border border-border/80 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm"
            >
              <div class="flex items-center justify-between gap-2 border-b border-border pb-3">
                <div class="flex items-center gap-2">
                  <ShoppingBag class="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  <h2 id="sidebar-product-suggestions-heading" class="text-[18px] font-display font-bold text-foreground leading-tight">
                    Product Suggestions
                  </h2>
                </div>
              </div>

              <div
                v-if="suggestedProducts.length > 0"
                class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3"
              >
                <CommerceRelatedProductCard
                  v-for="prod in suggestedProducts"
                  :key="prod.id"
                  :product="prod"
                />
              </div>

              <div v-else class="p-4 bg-muted/20 rounded-xl border border-dashed text-center">
                <p class="text-xs text-muted-foreground">
                  Explore genuine PC hardware, laptops, and components in our catalog.
                </p>
              </div>

              <UiButton
                to="/shop-now/"
                variant="outline"
                size="sm"
                class="w-full rounded-xl gap-1.5 text-xs font-bold uppercase tracking-wider"
              >
                <span>Browse Catalog</span>
                <ChevronRight class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </UiButton>
            </section>
          </aside>
        </div>
      </div>

      <!-- Bottom Related Blog Posts Section (Compact Product-Page Vertical Rhythm) -->
      <section
        v-if="relatedBottomPosts.length > 0"
        aria-labelledby="related-articles-heading"
        class="container mx-auto px-4 pt-6 sm:pt-8 lg:pt-10 mt-6 sm:mt-8 lg:mt-10 border-t space-y-6"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="space-y-1">
            <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
              <BookOpen class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Keep Reading</span>
            </div>
            <h2 id="related-articles-heading" class="text-[24px] font-display font-bold text-foreground">
              Related Blog Posts
            </h2>
          </div>

          <UiButton
            to="/blog/"
            variant="outline"
            size="sm"
            class="rounded-xl gap-1.5 text-xs font-bold uppercase tracking-wider self-start sm:self-auto"
          >
            <span>View All Articles</span>
            <ChevronRight class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </UiButton>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <article
            v-for="item in relatedBottomPosts"
            :key="item.id"
            class="bg-card border border-border/80 rounded-2xl p-4 space-y-3 flex flex-col hover:border-primary/50 transition-all duration-300 hover:shadow-md group"
          >
            <NuxtLink
              :to="`/blog/${item.slug}/`"
              class="block aspect-[16/10] overflow-hidden rounded-xl bg-muted relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <img
                :src="item.featured_image || '/logo.png'"
                :alt="decodeHtmlEntities(item.featured_image_alt_text || item.title || 'Article cover image')"
                :class="[
                  'w-full h-full group-hover:scale-105 transition-transform duration-500',
                  item.featured_image ? 'object-cover' : 'object-contain p-6 opacity-40'
                ]"
                loading="lazy"
              />
            </NuxtLink>

            <div class="space-y-1.5 flex-1">
              <span class="text-[10px] font-bold uppercase tracking-widest text-primary block truncate">
                {{ decodeHtmlEntities(item.categories?.[0]?.name || 'Tech Journal') }}
              </span>
              <NuxtLink
                :to="`/blog/${item.slug}/`"
                class="block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <h3 class="font-display font-bold text-base leading-snug text-foreground group-hover:text-primary transition-colors line-clamp-2">
                  {{ decodeHtmlEntities(item.title) }}
                </h3>
              </NuxtLink>
            </div>

            <div class="pt-2 border-t border-border/70 flex items-center justify-between text-xs text-muted-foreground mt-auto">
              <span>{{ formatDate(item.published_at || item.created_at) }}</span>
              <NuxtLink
                :to="`/blog/${item.slug}/`"
                class="min-h-[36px] px-2.5 py-1.5 -mr-2.5 text-primary font-bold hover:underline inline-flex items-center gap-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>Read</span>
                <ChevronRight class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </NuxtLink>
            </div>
          </article>
        </div>
      </section>
    </template>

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
          <UiButton
            type="button"
            variant="secondary"
            size="sm"
            class="h-9 px-4 rounded-xl text-xs font-bold"
            @click="cancelSave"
          >
            Cancel & Continue Editing
          </UiButton>
          <UiButton
            type="button"
            variant="primary"
            size="sm"
            class="h-9 px-4 rounded-xl text-xs font-bold"
            @click="confirmSave"
          >
            Confirm & Save
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </div>
</template>
