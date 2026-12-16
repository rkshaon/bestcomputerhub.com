<!-- File: /pages/admin/blog/posts/index.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { Plus } from 'lucide-vue-next';
import { useBlogService } from '@/composables/useBlogService';
import { useCategoryService } from '@/composables/useCategoryService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useAuthStore } from '@/stores/auth';
import { toastSuccess, toastError, handleApiError } from '@/composables/useToast';
import { decodeHtmlEntities } from '@/utils';
import { useBlogPostForm } from '@/features/admin/blog/posts/composables/useBlogPostForm';
import BlogPostFormModal from '@/components/admin/blog/BlogPostFormModal.vue';
import BlogPostViewModal from '@/components/admin/blog/BlogPostViewModal.vue';
import BlogPostDeleteModal from '@/components/admin/blog/BlogPostDeleteModal.vue';
import BlogPostFilterBar from '@/features/admin/blog/posts/components/BlogPostFilterBar.vue';
import BlogPostTable from '@/features/admin/blog/posts/components/BlogPostTable.vue';
import type { BlogPostItem, Category } from '@/types';
import UiPagination from '@/components/ui/UiPagination.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({
  layout: false
});

const blogService = useBlogService();
const categoryService = useCategoryService();
const authStore = useAuthStore();
const { hasPermission } = useAdminPermissions();
const route = useRoute();
const router = useRouter();

// State management
const postsList = ref<BlogPostItem[]>([]);

// Modal setup
const modalState = useAdminModalState<BlogPostItem>({
  getItems: async (id) => {
    return await blogService.getBlogPost(Number(id));
  },
  onResolveError: (id) => {
    toastError(`Blog post #${id} could not be resolved.`);
    modalState.closeModal({ replace: true });
  }
});

// Permissions
const canViewPost = computed(() => hasPermission('blog_api.view_blogpost'));
const canEditPost = computed(() => hasPermission('blog_api.change_blogpost'));
const canDeletePost = computed(() => hasPermission('blog_api.delete_blogpost'));

// Selected post for view modal
const selectedPost = computed<BlogPostItem | null>(() => modalState.activeEntity.value);

// Delete modal state
const selectedPostForDelete = ref<BlogPostItem | null>(null);
const isDeleting = ref(false);

const postToDelete = computed<BlogPostItem | null>(() => {
  return modalState.activeEntity.value || selectedPostForDelete.value || null;
});

watch(
  () => [modalState.isEdit.value, canEditPost.value, authStore.isInitialized] as const,
  ([isOpen, canEdit, isInitialized]) => {
    if (isOpen && isInitialized && !canEdit) {
      toastError('You do not have permission to edit blog posts.');
      modalState.closeModal({ replace: true });
    }
  },
  { immediate: true }
);

watch(() => modalState.isDelete.value, (isOpen) => {
  if (isOpen && !canDeletePost.value) {
    toastError('You do not have permission to delete blog posts.');
    modalState.closeModal({ replace: true });
  }
  if (!isOpen) {
    if (!modalState.isView.value && !modalState.isEdit.value) {
      selectedPostForDelete.value = null;
    }
  }
}, { immediate: true });

// View Modal mapped categories
const viewMappedCategories = computed(() => {
  if (!selectedPost.value) return [];
  if (Array.isArray(selectedPost.value.categories) && selectedPost.value.categories.length > 0) {
    return selectedPost.value.categories.map((c: any) => {
      if (typeof c === 'object' && c !== null && c.name) {
        return { id: c.id, name: c.name, slug: c.slug };
      }
      const numId = Number(c);
      const fromList = categoriesList.value.find((cat: any) => Number(cat.id) === numId);
      if (fromList) return { id: numId, name: fromList.name, slug: fromList.slug };
      const fromPagination = categoryPagination.items.value.find((cat: any) => Number(cat.id) === numId);
      if (fromPagination) return { id: numId, name: fromPagination.name, slug: fromPagination.slug };
      return { id: numId, name: `Category #${numId}`, slug: '' };
    });
  }
  return [];
});

// View Modal mapped tags
const viewMappedTags = computed(() => {
  if (!selectedPost.value) return [];
  if (Array.isArray(selectedPost.value.tags) && selectedPost.value.tags.length > 0) {
    return selectedPost.value.tags.map((t: any) => {
      if (typeof t === 'object' && t !== null && t.name) {
        return { id: t.id, name: t.name, slug: t.slug };
      }
      const numId = Number(t);
      const fromList = tagsList.value.find((tag: any) => Number(tag.id) === numId);
      if (fromList) return { id: numId, name: fromList.name, slug: fromList.slug };
      return { id: numId, name: `Tag #${numId}`, slug: '' };
    });
  }
  return [];
});


const totalCount = ref<number>(0);
const isLoading = ref<boolean>(false);
const errorMsg = ref<string | null>(null);

// Category search and infinite-scrolling picker options for List filter
const categorySearchQuery = ref('');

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

// Create / edit modal state and logic
const {
  blogPostForm,
  categoriesList,
  tagsList,
  isModalCategoryDropdownOpen,
  modalCategoryDropdownRef,
  closeModalCategoryDropdown
} = useBlogPostForm({
  modalState,
  canEditPost,
  postsList,
  isLoading,
  filterCategories: categoryPagination.items,
  fetchPosts: () => fetchPosts()
});

// Parse initial category IDs from URL query (?categories=1,5,8 or ?category=1)
const parseCategoryIdsFromQuery = (queryVal: any): string[] => {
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

const currentPage = ref(route.query.page ? parseInt(String(route.query.page)) || 1 : 1);
const itemsPerPage = ref(route.query.pageSize ? parseInt(String(route.query.pageSize)) || 10 : 10);

const searchQuery = ref(route.query.search ? String(route.query.search) : '');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const selectedCategoryIds = ref<string[]>(parseCategoryIdsFromQuery(route.query.categories || route.query.category));
const authorId = ref(route.query.author ? parseInt(String(route.query.author)) : undefined);
const tagId = ref(route.query.tag ? parseInt(String(route.query.tag)) : undefined);
const status = ref(route.query.status ? String(route.query.status) : undefined);
const publishedAfter = ref(route.query.published_after ? String(route.query.published_after) : undefined);
const publishedBefore = ref(route.query.published_before ? String(route.query.published_before) : undefined);


const filterBar = ref<InstanceType<typeof BlogPostFilterBar> | null>(null);

const activeCategoriesButtonLabel = computed(() => {
  if (selectedCategoryIds.value.length === 0) {
    return 'All Categories';
  }
  if (selectedCategoryIds.value.length === 1) {
    const singleId = selectedCategoryIds.value[0];
    const found = categoryPagination.items.value.find(c => String(c.id) === singleId)
      || categoriesList.value.find(c => String(c.id) === singleId);
    return found ? decodeHtmlEntities(found.name) : `Category #${singleId}`;
  }
  return `${selectedCategoryIds.value.length} Categories`;
});

const hasActiveFilters = computed(() => {
  return Boolean(
    (searchQuery.value && searchQuery.value.trim() !== '') ||
    selectedCategoryIds.value.length > 0 ||
    status.value !== undefined ||
    publishedAfter.value !== undefined ||
    publishedBefore.value !== undefined ||
    authorId.value !== undefined ||
    tagId.value !== undefined
  );
});

const clearAllFilters = () => {
  searchQuery.value = '';
  selectedCategoryIds.value = [];
  authorId.value = undefined;
  tagId.value = undefined;
  status.value = undefined;
  publishedAfter.value = undefined;
  publishedBefore.value = undefined;
  categorySearchQuery.value = '';
  currentPage.value = 1;
  fetchPosts();
};

// Document click / keyboard listeners for category popover dismiss
const onDocumentClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement | null;
  const bar = filterBar.value;
  if (bar?.isCategoryDropdownOpen && bar.categoryDropdownRef && !bar.categoryDropdownRef.contains(target)) {
    bar.closeCategoryDropdown();
  }
  if (isModalCategoryDropdownOpen.value && modalCategoryDropdownRef.value && !modalCategoryDropdownRef.value.contains(target)) {
    closeModalCategoryDropdown();
  }
};

const onDocumentKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    if (isModalCategoryDropdownOpen.value) {
      closeModalCategoryDropdown(true);
      e.stopPropagation();
    } else if (filterBar.value?.isCategoryDropdownOpen) {
      filterBar.value.closeCategoryDropdown(true);
      e.stopPropagation();
    }
  }
};

const fetchPosts = async () => {
  if (!hasPermission('blog_api.view_blogpost')) {
    errorMsg.value = 'Access denied. The blog_api.view_blogpost permission is required to view blog posts.';
    return;
  }

  isLoading.value = true;
  errorMsg.value = null;

  try {
    const categoriesParam = selectedCategoryIds.value.length > 0
      ? selectedCategoryIds.value.join(',')
      : undefined;

    const searchTerm = searchQuery.value.trim() || undefined;

    const data = await blogService.getBlogPosts({
      page: currentPage.value,
      page_size: itemsPerPage.value,
      search: searchTerm,
      author: authorId.value,
      categories: categoriesParam,
      tag: tagId.value,
      status: status.value as 'DRAFT' | 'PUBLISHED' | undefined,
      published_after: publishedAfter.value,
      published_before: publishedBefore.value,
    });
    postsList.value = data.results;
    totalCount.value = data.count;

    const nextQuery: Record<string, any> = {};
    if (currentPage.value !== 1) nextQuery.page = currentPage.value;
    if (itemsPerPage.value !== 10) nextQuery.pageSize = itemsPerPage.value;
    if (searchTerm) nextQuery.search = searchTerm;
    if (authorId.value) nextQuery.author = authorId.value;
    if (categoriesParam) nextQuery.categories = categoriesParam;
    if (tagId.value) nextQuery.tag = tagId.value;
    if (status.value) nextQuery.status = status.value;
    if (publishedAfter.value) nextQuery.published_after = publishedAfter.value;
    if (publishedBefore.value) nextQuery.published_before = publishedBefore.value;
    if (route.query.modal) nextQuery.modal = route.query.modal;
    if (route.query.id) nextQuery.id = route.query.id;

    router.replace({ query: nextQuery });
  } catch (err: any) {
    errorMsg.value = blogService.errorMsg.value || 'Failed to retrieve blog posts.';
  } finally {
    isLoading.value = false;
  }
};

watch(
  [
    debouncedSearchQuery, 
    () => selectedCategoryIds.value.join(','), 
    authorId, 
    tagId, 
    status, 
    publishedAfter, 
    publishedBefore,
    itemsPerPage
  ], 
  () => {
    currentPage.value = 1;
    fetchPosts();
  }
);

onMounted(async () => {
  await fetchPosts();
  if (selectedCategoryIds.value.length > 0) {
    categoryPagination.refresh();
  }
  if (typeof window !== 'undefined') {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
  }
});

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    document.removeEventListener('click', onDocumentClick);
    document.removeEventListener('keydown', onDocumentKeydown);
  }
});

const totalPages = computed(() => {
  return Math.ceil(totalCount.value / itemsPerPage.value) || 1;
});

const handlePageChange = (page: number) => {
  currentPage.value = page;
  fetchPosts();
};


const triggerDeleteModal = async (post: BlogPostItem) => {
  if (!canDeletePost.value) {
    toastError('You do not have permission to delete blog posts.');
    return;
  }
  selectedPostForDelete.value = post;
  await modalState.openDelete(post.id);
};

const executeDeletePost = async () => {
  const target = postToDelete.value;
  if (!target || !target.id) return;

  if (!canDeletePost.value) {
    toastError('You do not have permission to delete blog posts.');
    return;
  }

  if (isDeleting.value) return;
  isDeleting.value = true;

  try {
    await blogService.deleteBlogPost(target.id);
    toastSuccess(`Blog post "${decodeHtmlEntities(target.title)}" deleted successfully.`);
    await modalState.closeModal();
    selectedPostForDelete.value = null;
    
    // Adjust page if we deleted the last item on current page
    if (postsList.value.length === 1 && currentPage.value > 1) {
      currentPage.value -= 1;
    }
    await fetchPosts();
  } catch (err: any) {
    handleApiError(err, 'Failed to delete blog post.');
  } finally {
    isDeleting.value = false;
  }
};

const isUnpublishing = ref<number | null>(null);

const handleUnpublishPost = async (post: BlogPostItem) => {
  if (post.status !== 'PUBLISHED') {
    toastError('This blog post is not published.');
    return;
  }

  if (!hasPermission('blog_api.unpublish_blog_post')) {
    toastError('You do not have permission to unpublish blog posts.');
    return;
  }

  const confirmMsg = `Are you sure you want to unpublish the blog post "${post.title}"? It will revert to draft status.`;
  if (!confirm(confirmMsg)) {
    return;
  }

  isUnpublishing.value = post.id;
  try {
    const updatedPost = await blogService.unpublishBlogPost(post.id);
    toastSuccess(`Blog post "${post.title}" unpublished successfully.`);
    
    // Update state using the existing list-fetching/state pattern so the status is immediately correct
    const index = postsList.value.findIndex(p => p.id === post.id);
    if (index !== -1) {
      postsList.value[index] = updatedPost;
    } else {
      await fetchPosts();
    }
  } catch (err: any) {
    handleApiError(err, 'Failed to unpublish blog post.');
  } finally {
    isUnpublishing.value = null;
  }
};

const isPublishing = ref<number | null>(null);

const handlePublishPost = async (post: BlogPostItem) => {
  if (post.status === 'PUBLISHED') {
    toastError('This blog post is already published.');
    return;
  }

  if (!hasPermission('blog_api.publish_blog_post')) {
    toastError('You do not have permission to publish blog posts.');
    return;
  }

  const confirmMsg = `Are you sure you want to publish the blog post "${post.title}"? It will become visible to the public.`;
  if (!confirm(confirmMsg)) {
    return;
  }

  isPublishing.value = post.id;
  try {
    const updatedPost = await blogService.publishBlogPost(post.id);
    toastSuccess(`Blog post "${post.title}" published successfully.`);
    
    // Update state using the existing list-fetching/state pattern so the status is immediately correct
    const index = postsList.value.findIndex(p => p.id === post.id);
    if (index !== -1) {
      postsList.value[index] = updatedPost;
    } else {
      await fetchPosts();
    }
  } catch (err: any) {
    handleApiError(err, 'Failed to publish blog post.');
  } finally {
    isPublishing.value = null;
  }
};
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-xl font-display font-extrabold tracking-tight text-foreground">
          Blog Posts
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton :loading="isLoading" @click="fetchPosts" />
        <AdminHeaderButton v-if="hasPermission('blog_api.add_blogpost')" variant="primary" :icon="Plus" @click="modalState.openCreate()">Create Blog Post</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4">

      <!-- Filters -->
      <BlogPostFilterBar
        ref="filterBar"
        v-model:search="searchQuery"
        v-model:category-search="categorySearchQuery"
        v-model:category-ids="selectedCategoryIds"
        v-model:status="status"
        v-model:published-after="publishedAfter"
        v-model:published-before="publishedBefore"
        v-model:author-id="authorId"
        v-model:tag-id="tagId"
        v-model:items-per-page="itemsPerPage"
        :categories="categoryPagination.items.value"
        :is-categories-loading="categoryPagination.isLoading.value"
        :has-more-categories="categoryPagination.hasMore.value"
        :is-fetching-next-categories="categoryPagination.isFetchingNextPage.value"
        :categories-error="categoryPagination.error.value"
        :active-categories-button-label="activeCategoriesButtonLabel"
        :has-active-filters="hasActiveFilters"
        @load-more="categoryPagination.loadNextPage"
        @refresh-categories="categoryPagination.refresh"
        @clear-filters="clearAllFilters"
      />

      <BlogPostTable
        :posts="postsList"
        :loading="isLoading"
        :has-active-filters="hasActiveFilters"
        :can-view-post="canViewPost"
        :can-edit-post="canEditPost"
        :can-delete-post="canDeletePost"
        :can-publish-post="hasPermission('blog_api.publish_blog_post')"
        :can-unpublish-post="hasPermission('blog_api.unpublish_blog_post')"
        :is-publishing="isPublishing"
        :is-unpublishing="isUnpublishing"
        @view="modalState.openView($event)"
        @edit="modalState.openEdit($event)"
        @publish="handlePublishPost"
        @unpublish="handleUnpublishPost"
        @delete="triggerDeleteModal"
        @clear-filters="clearAllFilters"
      />

      <UiPagination
        :current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        @update:current-page="handlePageChange"
      />
    </div>

    <!-- Create/Edit Blog Post Modal -->
    <BlogPostFormModal :form="blogPostForm" />

    <!-- View Blog Post Modal (Read-Only) -->
    <BlogPostViewModal
      :is-open="modalState.isView.value"
      :is-resolving="modalState.isResolving.value"
      :post="selectedPost"
      :can-edit="canEditPost"
      :categories="viewMappedCategories"
      :tags="viewMappedTags"
      @close="modalState.closeModal()"
      @edit="modalState.openEdit($event)"
    />

    <!-- Delete Confirmation Modal -->
    <BlogPostDeleteModal
      :is-open="modalState.isDelete.value && (!!postToDelete || modalState.isResolving.value)"
      :is-resolving="modalState.isResolving.value"
      :is-deleting="isDeleting"
      :post="postToDelete"
      @close="modalState.closeModal()"
      @confirm="executeDeletePost"
    />
  </NuxtLayout>
</template>
