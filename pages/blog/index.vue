<!-- File: /pages/blog/index.vue -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useAsyncData, useHead, useRoute, useRouter, useRuntimeConfig, useSeoMeta } from '#app';
import { useSiteConfig } from '#imports';
import { Calendar, ArrowRight, Search, FileText, AlertCircle, RefreshCw, FolderOpen, TrendingUp, Eye } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { decodeHtmlEntities } from '@/utils';
import { resolveOriginFromUrl } from '@/utils/cms';
import { useBlogService } from '@/composables/useBlogService';
import { extractErrorMessage } from '@/composables/useToast';
import type { PaginatedBlogCategories, PaginatedBlogPosts, PaginatedMostViewedBlogPosts } from '@/types';
import UiBadge from '@/components/ui/UiBadge.vue';
import UiButton from '@/components/ui/Button.vue';
import UiPagination from '@/components/ui/UiPagination.vue';

const route = useRoute();
const router = useRouter();
const runtimeConfig = useRuntimeConfig();
const siteConfig = useSiteConfig();
const blogService = useBlogService();

const parsePositiveInt = (val: unknown, fallback = 1): number => {
  const raw = Array.isArray(val) ? val[0] : val;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : fallback;
};

const readQueryString = (val: unknown): string => {
  const raw = Array.isArray(val) ? val[0] : val;
  return typeof raw === 'string' ? raw : '';
};

const searchQuery = ref(readQueryString(route.query.search));
const debouncedSearch = refDebounced(searchQuery, 300);
const appliedSearch = ref(searchQuery.value.trim());

const selectedCategorySlug = ref(readQueryString(route.query.category_slug).trim());
const selectedTagSlug = ref(readQueryString(route.query.tag_slug).trim());
const currentPage = ref(parsePositiveInt(route.query.page, 1));
const pageSize = ref(12);

const siteOrigin = computed(() => {
  const fromSite = resolveOriginFromUrl((siteConfig as Record<string, any>)?.url);
  if (fromSite) return fromSite;
  const publicCfg = runtimeConfig.public as Record<string, any>;
  const fromAppUrl = resolveOriginFromUrl(publicCfg?.appUrl);
  if (fromAppUrl) return fromAppUrl;
  return 'https://bestcomputerhub.com';
});

useSeoMeta({
  title: 'Blog & Tech Insights | Best Computer Hub',
  description: 'Read the latest PC hardware reviews, gaming benchmarks, buying guides, and tech news at Best Computer Hub.',
  ogTitle: 'Blog & Tech Insights | Best Computer Hub',
  ogDescription: 'Read the latest PC hardware reviews, gaming benchmarks, buying guides, and tech news at Best Computer Hub.',
  ogImage: '/logo.png',
  ogUrl: computed(() => `${siteOrigin.value}/blog/`),
  robots: computed(() => (appliedSearch.value ? 'noindex, follow' : 'index, follow'))
});

useHead({
  link: [
    {
      rel: 'canonical',
      href: computed(() => `${siteOrigin.value}/blog/`)
    }
  ]
});

const syncRouteQuery = (options?: { push?: boolean }) => {
  const nextQuery: Record<string, any> = { ...route.query };

  if (currentPage.value > 1) {
    nextQuery.page = String(currentPage.value);
  } else {
    delete nextQuery.page;
  }

  if (appliedSearch.value) {
    nextQuery.search = appliedSearch.value;
  } else {
    delete nextQuery.search;
  }

  if (selectedCategorySlug.value) {
    nextQuery.category_slug = selectedCategorySlug.value;
  } else {
    delete nextQuery.category_slug;
  }

  if (selectedTagSlug.value) {
    nextQuery.tag_slug = selectedTagSlug.value;
  } else {
    delete nextQuery.tag_slug;
  }

  if (options?.push) {
    router.push({ query: nextQuery });
  } else {
    router.replace({ query: nextQuery });
  }
};

// SSR-compatible blog posts fetch; hydrates without a duplicate client request.
const {
  data: postsResponse,
  status: postsStatus,
  error: postsError,
  refresh: refreshPosts
} = await useAsyncData<PaginatedBlogPosts>(
  () =>
    `blog-posts-list-${currentPage.value}-${encodeURIComponent(appliedSearch.value)}-${encodeURIComponent(selectedCategorySlug.value)}-${encodeURIComponent(selectedTagSlug.value)}`,
  () =>
    blogService.getBlogPosts({
      page: currentPage.value,
      page_size: pageSize.value,
      search: appliedSearch.value || undefined,
      category_slug: selectedCategorySlug.value || undefined,
      tag_slug: selectedTagSlug.value || undefined,
      status: 'PUBLISHED'
    })
);

// Independent SSR-compatible fetch for Top 10 blog categories in the sidebar.
const {
  data: categoriesResponse,
  status: categoriesStatus,
  error: categoriesError,
  refresh: refreshCategories
} = await useAsyncData<PaginatedBlogCategories>(
  'blog-sidebar-top-categories',
  () =>
    blogService.getBlogCategories({
      page: 1,
      page_size: 10
    })
);

// Independent SSR-compatible fetch for top 5 most viewed blogs in the sidebar.
const {
  data: mostViewedResponse,
  status: mostViewedStatus,
  error: mostViewedError,
  refresh: refreshMostViewed
} = await useAsyncData<PaginatedMostViewedBlogPosts>(
  'blog-sidebar-most-viewed',
  () =>
    blogService.getMostViewedBlogPosts({
      page: 1,
      page_size: 5
    })
);

const posts = computed(() => postsResponse.value?.results || []);
const totalCount = computed(() => postsResponse.value?.count || 0);
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / pageSize.value)));
const isLoading = computed(() => postsStatus.value === 'pending');
const errorMessage = computed(() =>
  postsError.value
    ? extractErrorMessage(postsError.value, 'Failed to retrieve blog posts. Please try again.')
    : null
);

const topCategories = computed(() => (categoriesResponse.value?.results || []).slice(0, 10));
const isCategoriesLoading = computed(() => categoriesStatus.value === 'pending');
const categoriesErrorMessage = computed(() =>
  categoriesError.value
    ? extractErrorMessage(categoriesError.value, 'Failed to load blog categories.')
    : null
);

const mostViewedPosts = computed(() => (mostViewedResponse.value?.results || []).slice(0, 5));
const isMostViewedLoading = computed(() => mostViewedStatus.value === 'pending');
const mostViewedErrorMessage = computed(() =>
  mostViewedError.value
    ? extractErrorMessage(mostViewedError.value, 'Failed to load most viewed blogs.')
    : null
);

watch(debouncedSearch, (nextVal) => {
  const trimmed = nextVal.trim();
  if (trimmed === appliedSearch.value) return;
  currentPage.value = 1;
  appliedSearch.value = trimmed;
  syncRouteQuery();
});

watch(
  () => [route.query.page, route.query.search, route.query.category_slug, route.query.tag_slug],
  ([newPageQuery, newSearchQuery, newCategorySlugQuery, newTagSlugQuery]) => {
    const nextPage = parsePositiveInt(newPageQuery, 1);
    const nextSearch = readQueryString(newSearchQuery).trim();
    const nextCategorySlug = readQueryString(newCategorySlugQuery).trim();
    const nextTagSlug = readQueryString(newTagSlugQuery).trim();
    const tagChanged = nextTagSlug !== selectedTagSlug.value;
    if (tagChanged) {
      selectedTagSlug.value = nextTagSlug;
    }
    const resolvedPage = tagChanged && newPageQuery === undefined ? 1 : nextPage;
    if (resolvedPage !== currentPage.value) {
      currentPage.value = resolvedPage;
    }
    if (nextSearch !== appliedSearch.value) {
      appliedSearch.value = nextSearch;
      if (nextSearch !== searchQuery.value.trim()) {
        searchQuery.value = nextSearch;
      }
    }
    if (nextCategorySlug !== selectedCategorySlug.value) {
      selectedCategorySlug.value = nextCategorySlug;
    }
  }
);

const onPageChange = (newPage: number) => {
  if (newPage === currentPage.value) return;
  currentPage.value = newPage;
  syncRouteQuery({ push: true });
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

const isCategorySelected = (slug?: string | null): boolean => {
  if (!slug) return false;
  return selectedCategorySlug.value === slug.trim();
};

const selectCategory = (slug?: string | null) => {
  const normalizedSlug = typeof slug === 'string' ? slug.trim() : '';
  if (!normalizedSlug || normalizedSlug === selectedCategorySlug.value) return;
  currentPage.value = 1;
  selectedCategorySlug.value = normalizedSlug;
  syncRouteQuery({ push: true });
};

const clearCategory = () => {
  if (!selectedCategorySlug.value) return;
  currentPage.value = 1;
  selectedCategorySlug.value = '';
  syncRouteQuery({ push: true });
};

const selectAllCategories = () => {
  const hasDirtySearchInput = searchQuery.value !== '';
  const hasActiveState =
    currentPage.value !== 1 ||
    appliedSearch.value !== '' ||
    selectedCategorySlug.value !== '' ||
    selectedTagSlug.value !== '' ||
    hasDirtySearchInput;

  currentPage.value = 1;
  searchQuery.value = '';
  appliedSearch.value = '';
  selectedCategorySlug.value = '';
  selectedTagSlug.value = '';

  if (route.path !== '/blog/' || Object.keys(route.query).length > 0) {
    router.push({ path: '/blog/', query: {} });
  } else if (hasActiveState) {
    refreshPosts();
  }
};

const clearTag = () => {
  if (!selectedTagSlug.value) return;
  currentPage.value = 1;
  selectedTagSlug.value = '';
  syncRouteQuery({ push: true });
};

const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return '—';
  }
};

const clearSearch = () => {
  searchQuery.value = '';
  if (currentPage.value === 1 && appliedSearch.value === '') return;
  currentPage.value = 1;
  appliedSearch.value = '';
  syncRouteQuery();
};
</script>

<template>
  <div class="min-h-screen">
    <!-- Breadcrumbs & Title band -->
    <div class="bg-card border-b py-6">
      <div class="container mx-auto px-4">
        <UiBreadcrumbs class="mb-2 sm:mb-2.5" :items="[{ name: 'Blog', url: '/blog/' }]" />
        <h1 class="text-2xl sm:text-[26px] font-display font-bold tracking-tight text-foreground">
          Best Computer Hub Blogs
        </h1>
      </div>
    </div>

    <!-- Filters & Search -->
    <section class="container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8">
      <div class="bg-background border rounded-2xl p-3 sm:px-5 sm:py-3.5 shadow-xl flex flex-col md:flex-row items-center justify-between gap-3 md:gap-4">
        <div class="flex items-center gap-2 text-sm font-bold text-muted-foreground px-2">
          <FileText class="w-4 h-4 text-primary" />
          <span>Latest Articles</span>
          <span v-if="!isLoading" class="text-xs bg-muted text-foreground px-2.5 py-0.5 rounded-full font-mono">
            {{ totalCount }}
          </span>
        </div>

        <div class="relative w-full md:w-96">
          <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            v-model="searchQuery"
            type="text"
            aria-label="Search articles by title or keyword"
            placeholder="Search articles by title or keyword..."
            class="w-full h-11 bg-muted/50 border rounded-full pl-12 pr-6 outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium text-sm"
          />
        </div>
      </div>
    </section>

    <!-- Two-Column Content Area -->
    <section class="container mx-auto px-4 pt-6 pb-6">
      <div class="flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
        <!-- Left: Main Blog Content -->
        <div class="flex-1 min-w-0 w-full">
          <!-- Error State -->
          <div v-if="errorMessage" class="bg-destructive/10 border border-destructive/20 text-destructive rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
            <div class="flex items-center gap-3">
              <AlertCircle class="w-5 h-5 shrink-0" />
              <p class="text-sm font-medium">{{ errorMessage }}</p>
            </div>
            <UiButton variant="outline" size="sm" class="rounded-full gap-2 shrink-0" @click="refreshPosts()">
              <RefreshCw class="w-3.5 h-3.5" />
              Retry
            </UiButton>
          </div>

          <!-- Loading Skeleton Grid -->
          <div v-if="isLoading" class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
            <div v-for="i in 6" :key="i" class="bg-card border rounded-[2rem] p-4 sm:p-5 space-y-3.5 sm:space-y-4 animate-pulse">
              <div class="aspect-[16/9] bg-muted rounded-2xl w-full"></div>
              <div class="space-y-2">
                <div class="h-4 bg-muted rounded-full w-1/3"></div>
                <div class="h-6 bg-muted rounded-full w-5/6"></div>
                <div class="h-6 bg-muted rounded-full w-2/3"></div>
              </div>
              <div class="pt-3 border-t flex justify-between items-center">
                <div class="h-4 bg-muted rounded-full w-1/4"></div>
                <div class="h-4 bg-muted rounded-full w-1/4"></div>
              </div>
            </div>
          </div>

          <!-- Posts Grid -->
          <div v-else-if="posts.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
            <article
              v-for="post in posts"
              :key="post.id"
              class="bg-card border rounded-[2rem] p-4 sm:p-5 space-y-3.5 sm:space-y-4 flex flex-col hover:border-primary/50 transition-all duration-300 hover:shadow-lg group min-w-0"
            >
              <!-- Thumbnail & Categories -->
              <NuxtLink :to="`/blog/${post.slug}/`" class="block w-full aspect-[16/9] overflow-hidden rounded-2xl bg-muted relative">
                <img
                  :src="post.featured_image || '/logo.png'"
                  :alt="post.featured_image_alt_text || decodeHtmlEntities(post.title)"
                  :class="[
                    'w-full h-full group-hover:scale-105 transition-transform duration-500',
                    post.featured_image ? 'object-cover' : 'object-contain p-8 opacity-40'
                  ]"
                  loading="lazy"
                />
                <div v-if="post.categories && post.categories.length > 0" class="absolute top-3 left-3 flex flex-wrap gap-1">
                  <span
                    v-for="cat in post.categories"
                    :key="cat.id"
                    class="bg-background/90 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-primary border shadow-sm"
                  >
                    {{ decodeHtmlEntities(cat.name) }}
                  </span>
                </div>
              </NuxtLink>

              <!-- Post Content -->
              <div class="space-y-2 flex-grow">
                <div class="flex items-center gap-4 text-xs font-semibold text-muted-foreground">
                  <span class="flex items-center gap-1.5">
                    <Calendar class="w-3.5 h-3.5 text-primary" />
                    {{ formatDate(post.published_at || post.created_at) }}
                  </span>
                </div>

                <NuxtLink :to="`/blog/${post.slug}/`" class="block group/title">
                  <h2 class="text-xl font-display font-bold leading-snug group-hover/title:text-primary transition-colors line-clamp-2">
                    {{ decodeHtmlEntities(post.title) }}
                  </h2>
                </NuxtLink>
                <p
                  v-if="post.card_summary"
                  class="text-sm leading-5 text-muted-foreground line-clamp-3"
                >
                  {{ decodeHtmlEntities(post.card_summary) }}
                </p>
              </div>

              <!-- Card Footer -->
              <div class="pt-3 border-t flex items-center justify-between mt-auto">
                <NuxtLink
                  :to="`/blog/${post.slug}/`"
                  class="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline group/link min-h-[36px]"
                >
                  Read Article
                  <ArrowRight class="w-3.5 h-3.5 group-hover/link:translate-x-0.5 transition-transform" />
                </NuxtLink>
              </div>
            </article>
          </div>

          <!-- Empty State -->
          <div v-else-if="!isLoading && !errorMessage && posts.length === 0" class="py-20 flex flex-col items-center text-center space-y-5">
            <div class="w-20 h-20 bg-muted rounded-full flex items-center justify-center">
              <FileText class="w-9 h-9 text-muted-foreground" />
            </div>
            <div class="space-y-2">
              <h2 class="text-2xl font-bold">No articles found</h2>
              <p class="text-muted-foreground max-w-sm text-sm">
                <template v-if="searchQuery && selectedCategorySlug && selectedTagSlug">
                  We couldn't find any articles matching "{{ searchQuery }}" for this category and tag.
                </template>
                <template v-else-if="searchQuery && selectedCategorySlug">
                  We couldn't find any articles matching "{{ searchQuery }}" in this category.
                </template>
                <template v-else-if="searchQuery && selectedTagSlug">
                  We couldn't find any articles matching "{{ searchQuery }}" with this tag.
                </template>
                <template v-else-if="selectedCategorySlug && selectedTagSlug">
                  There are currently no published blog articles matching this category and tag.
                </template>
                <template v-else-if="searchQuery">
                  We couldn't find any articles matching "{{ searchQuery }}". Try clearing your search filter.
                </template>
                <template v-else-if="selectedCategorySlug">
                  There are currently no published blog articles in this category.
                </template>
                <template v-else-if="selectedTagSlug">
                  There are currently no published blog articles with this tag.
                </template>
                <template v-else>
                  There are currently no published blog articles available.
                </template>
              </p>
            </div>
            <div v-if="searchQuery || selectedCategorySlug || selectedTagSlug" class="flex flex-wrap items-center justify-center gap-3">
              <UiButton v-if="searchQuery" variant="outline" class="rounded-full" @click="clearSearch">
                Clear Search
              </UiButton>
              <UiButton v-if="selectedCategorySlug" variant="outline" class="rounded-full" @click="clearCategory">
                All Categories
              </UiButton>
              <UiButton v-if="selectedTagSlug" variant="outline" class="rounded-full" @click="clearTag">
                Clear Tag
              </UiButton>
            </div>
          </div>

          <!-- Pagination -->
          <div v-if="totalCount > 0 && totalPages > 1" class="mt-8">
            <UiPagination
              :current-page="currentPage"
              :total-pages="totalPages"
              :total-count="totalCount"
              :items-per-page="pageSize"
              variant="card"
              class="p-4 sm:px-5 sm:py-4"
              @update:current-page="onPageChange"
            />
          </div>
        </div>

        <!-- Right: Blog Discovery Sidebar -->
        <aside
          aria-label="Blog discovery sidebar"
          class="w-full lg:w-80 xl:w-[340px] shrink-0 lg:self-start grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 items-start gap-5"
        >
          <!-- Widget 1: Top Categories -->
          <section class="bg-card border border-border rounded-[2rem] p-4 sm:p-5 space-y-4 shadow-sm">
            <div class="flex items-center justify-between gap-3 border-b border-border pb-3">
              <div class="flex items-center gap-2.5">
                <FolderOpen class="w-4 h-4 text-primary shrink-0" />
                <h2 class="text-[18px] font-display font-bold text-foreground leading-tight">
                  Top Categories
                </h2>
              </div>
              <UiBadge v-if="!isCategoriesLoading && topCategories.length > 0" variant="primary" size="xs">
                Top {{ topCategories.length }}
              </UiBadge>
            </div>

            <!-- Categories Loading State -->
            <div v-if="isCategoriesLoading" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2 animate-pulse">
              <div
                v-for="i in 6"
                :key="i"
                class="h-11 rounded-xl bg-muted/70 border border-border/40"
              ></div>
            </div>

            <!-- Categories Error State (Isolated from Main Listing) -->
            <div v-else-if="categoriesErrorMessage" class="bg-destructive/10 border border-destructive/20 text-destructive rounded-xl p-4 space-y-3">
              <div class="flex items-start gap-2.5">
                <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
                <p class="text-xs font-medium leading-relaxed">{{ categoriesErrorMessage }}</p>
              </div>
              <UiButton variant="outline" size="sm" class="w-full rounded-xl gap-1.5" @click="refreshCategories()">
                <RefreshCw class="w-3.5 h-3.5" />
                Retry Categories
              </UiButton>
            </div>

            <!-- Categories List -->
            <ul v-else-if="topCategories.length > 0" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2">
              <li>
                <button
                  type="button"
                  :aria-pressed="!selectedCategorySlug"
                  @click="selectAllCategories"
                  :class="[
                    'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    !selectedCategorySlug
                      ? 'bg-primary/10 border-primary text-primary font-semibold'
                      : 'bg-muted/40 border-border/60 text-foreground hover:border-primary/50 hover:bg-muted/70 font-medium'
                  ]"
                >
                  <span class="text-sm truncate">All Categories</span>
                </button>
              </li>
              <li
                v-for="cat in topCategories"
                :key="cat.id"
              >
                <button
                  type="button"
                  :aria-pressed="isCategorySelected(cat.slug)"
                  @click="selectCategory(cat.slug)"
                  :class="[
                    'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isCategorySelected(cat.slug)
                      ? 'bg-primary/10 border-primary text-primary font-semibold'
                      : 'bg-muted/40 border-border/60 text-foreground hover:border-primary/50 hover:bg-muted/70 font-medium'
                  ]"
                >
                  <span class="text-sm truncate">
                    {{ decodeHtmlEntities(cat.name) }}
                  </span>
                  <UiBadge
                    :variant="isCategorySelected(cat.slug) ? 'primary' : 'secondary'"
                    size="sm"
                    class="tabular-nums shrink-0"
                  >
                    {{ cat.blog_post_count }}
                  </UiBadge>
                </button>
              </li>
            </ul>

            <!-- Categories Empty State -->
            <p v-else class="text-xs text-muted-foreground py-2 text-center">
              No blog categories available.
            </p>

            <!-- See All Categories Link -->
            <div class="pt-1 border-t border-border/70">
              <NuxtLink
                to="/blog/categories/"
                class="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-border bg-background hover:bg-primary hover:text-primary-foreground hover:border-primary text-xs font-bold uppercase tracking-wider text-foreground transition-all"
              >
                <span>See All Categories</span>
                <ArrowRight class="w-3.5 h-3.5" />
              </NuxtLink>
            </div>
          </section>

          <!-- Widget 2: Most Viewed Blogs -->
          <section class="bg-card border border-border rounded-[2rem] p-4 sm:p-5 space-y-4 shadow-sm">
            <div class="flex items-center justify-between gap-3 border-b border-border pb-3">
              <div class="flex items-center gap-2.5">
                <TrendingUp class="w-4 h-4 text-primary shrink-0" />
                <h2 class="text-[18px] font-display font-bold text-foreground leading-tight">
                  Most Viewed Blogs
                </h2>
              </div>
              <UiBadge v-if="!isMostViewedLoading && mostViewedPosts.length > 0" variant="primary" size="xs">
                Top {{ mostViewedPosts.length }}
              </UiBadge>
            </div>

            <!-- Most Viewed Loading State -->
            <div v-if="isMostViewedLoading" class="space-y-2 animate-pulse">
              <div
                v-for="i in 5"
                :key="i"
                class="h-12 rounded-xl bg-muted/70 border border-border/40"
              ></div>
            </div>

            <!-- Most Viewed Error State (Isolated from Main Listing & Categories) -->
            <div v-else-if="mostViewedErrorMessage" class="bg-destructive/10 border border-destructive/20 text-destructive rounded-xl p-4 space-y-3">
              <div class="flex items-start gap-2.5">
                <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
                <p class="text-xs font-medium leading-relaxed">{{ mostViewedErrorMessage }}</p>
              </div>
              <UiButton variant="outline" size="sm" class="w-full rounded-xl gap-1.5" @click="refreshMostViewed()">
                <RefreshCw class="w-3.5 h-3.5" />
                Retry Most Viewed
              </UiButton>
            </div>

            <!-- Most Viewed Compact Vertical List -->
            <ul v-else-if="mostViewedPosts.length > 0" class="space-y-2">
              <li v-for="item in mostViewedPosts" :key="item.id">
                <NuxtLink
                  :to="`/blog/${item.slug}/`"
                  class="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-muted/40 border border-border/60 hover:border-primary/50 hover:bg-muted/70 flex items-center justify-between gap-3 transition-colors group"
                >
                  <span class="text-sm font-medium text-foreground group-hover:text-primary transition-colors line-clamp-2">
                    {{ decodeHtmlEntities(item.name) }}
                  </span>
                  <span class="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums shrink-0">
                    <Eye class="w-3.5 h-3.5 text-muted-foreground/80" aria-hidden="true" />
                    <span>{{ (item.view_count ?? 0).toLocaleString() }}</span>
                  </span>
                </NuxtLink>
              </li>
            </ul>

            <!-- Most Viewed Empty State -->
            <p v-else class="text-xs text-muted-foreground py-2 text-center">
              No most viewed blogs available.
            </p>
          </section>
        </aside>
      </div>
    </section>
  </div>
</template>
