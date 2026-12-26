// File: /features/admin/blog/posts/composables/useBlogPostForm.ts
import { ref, computed, watch, nextTick } from 'vue';
import type { ComputedRef, Ref } from 'vue';
import { useBlogService } from '@/composables/useBlogService';
import { useCategoryService } from '@/composables/useCategoryService';
import { useUserService } from '@/composables/useUserService';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { useAuthStore } from '@/stores/auth';
import { toastSuccess, toastError, handleApiError } from '@/composables/useToast';
import { decodeHtmlEntities } from '@/utils';
import type { BlogPostItem, BlogCategory, Category, BlogTag, UserItem } from '@/types';

interface UseBlogPostFormOptions {
  modalState: ReturnType<typeof useAdminModalState<BlogPostItem>>;
  canEditPost: ComputedRef<boolean>;
  postsList: Ref<BlogPostItem[]>;
  isLoading: Ref<boolean>;
  /** Items of the list-filter category picker, used to resolve category names. */
  filterCategories: Ref<Category[]>;
  fetchPosts: () => Promise<void>;
}

/**
 * State and logic of the admin blog post create / edit modal: form fields,
 * the category picker, featured image upload, lazy option loading, hydration
 * from the active post and saving. Returns `blogPostForm`, the binding object
 * `BlogPostFormModal` renders, plus the pieces the page itself needs.
 */
export function useBlogPostForm(options: UseBlogPostFormOptions) {
  const { modalState, canEditPost, postsList, isLoading, filterCategories, fetchPosts } = options;
  const blogService = useBlogService();
  const categoryService = useCategoryService();
  const userService = useUserService();
  const authStore = useAuthStore();

  // Form state variables
  const formTitle = ref('');
  const formContent = ref('');
  const formSummary = ref('');
  const formAuthorId = ref<number | null>(null);
  const formFeaturedImage = ref('');
  const originalFeaturedImage = ref('');
  const formFeaturedImageAltText = ref('');
  const formSelectedCategories = ref<number[]>([]);
  const formSelectedTags = ref<number[]>([]);
  const formSeoTitle = ref('');
  const formSeoDescription = ref('');
  const formSeoFocusKeyword = ref('');
  const formSeoNoindex = ref(false);
  const formSeoNofollow = ref(false);

  const isSaving = ref(false);
  const formError = ref<string | null>(null);

  // Option lists
  const categoriesList = ref<Category[]>([]);
  const tagsList = ref<BlogTag[]>([]);
  const usersList = ref<UserItem[]>([]);
  const areOptionsLoaded = ref(false);
  const isOptionsLoading = ref(false);
  const isAuthorManuallyModified = ref(false);

  const postHasAuthor = (post: BlogPostItem | null | undefined): boolean => {
    if (!post || !post.author) return false;
    if (typeof post.author === 'object') {
      const aId = (post.author as any).id;
      if (aId !== undefined && aId !== null && aId !== '' && aId !== 0) {
        return true;
      }
      const username = (post.author as any).username;
      const email = (post.author as any).email;
      const fullName = (post.author as any).full_name;
      return Boolean((username && String(username).trim()) || (email && String(email).trim()) || (fullName && String(fullName).trim()));
    }
    return Boolean(post.author);
  };

  const isAuthorFieldVisible = computed(() => {
    if (modalState.isCreate.value) return true;
    if (modalState.isEdit.value) {
      return postHasAuthor(modalState.activeEntity.value);
    }
    return false;
  });

  const resolveDefaultAuthorId = (): number | null => {
    const currentUserId = authStore.user?.id;
    if (currentUserId === undefined || currentUserId === null || currentUserId === '') {
      return null;
    }
    const matchedUser = usersList.value.find(u => String(u.id) === String(currentUserId));
    if (matchedUser) {
      return Number(matchedUser.id);
    }
    const numId = Number(currentUserId);
    return isNaN(numId) ? null : numId;
  };

  // File upload state variables
  const featuredImageFile = ref<File | null>(null);
  const fileInput = ref<HTMLInputElement | null>(null);
  const previewObjectUrl = ref<string | null>(null);

  const handleFileSelect = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files[0]) {
      const file = target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        toastError('Featured image file size must not exceed 10MB.');
        return;
      }
      featuredImageFile.value = file;
      if (previewObjectUrl.value) {
        URL.revokeObjectURL(previewObjectUrl.value);
      }
      previewObjectUrl.value = URL.createObjectURL(file);
      formFeaturedImage.value = previewObjectUrl.value;
    }
  };

  const triggerFileSelect = () => {
    fileInput.value?.click();
  };

  const removeSelectedFile = () => {
    featuredImageFile.value = null;
    formFeaturedImage.value = originalFeaturedImage.value || '';
    if (previewObjectUrl.value) {
      URL.revokeObjectURL(previewObjectUrl.value);
      previewObjectUrl.value = null;
    }
    if (fileInput.value) {
      fileInput.value.value = '';
    }
  };

  // Modal Category Selector State
  const isModalCategoryDropdownOpen = ref(false);
  const modalCategoryDropdownRef = ref<HTMLElement | null>(null);
  const modalCategoryDropdownTriggerRef = ref<HTMLButtonElement | null>(null);
  const modalCategorySearchInputRef = ref<HTMLInputElement | null>(null);
  const modalCategorySearchQuery = ref('');
  const pendingCategoryIdsToAdd = ref<number[]>([]);
  const isAddingCategories = ref(false);
  const removingCategoryIds = ref<number[]>([]);
  let modalCategoryEpoch = 0;
  const hydratedEditSessionKey = ref<string | null>(null);

  const resolveEditPostIdentifier = (
    targetPost: BlogPostItem | null | undefined,
    fallbackId?: string | number | null
  ): number | string | null => {
    const rawId: unknown = targetPost?.id;
    if (typeof rawId === 'number' && Number.isFinite(rawId) && rawId > 0) {
      return rawId;
    }
    if (typeof rawId === 'string' && rawId.trim() !== '') {
      return rawId.trim();
    }
    const rawSlug = typeof targetPost?.slug === 'string' ? targetPost.slug.trim() : '';
    if (rawSlug) {
      return rawSlug;
    }
    if (fallbackId !== undefined && fallbackId !== null && String(fallbackId).trim() !== '') {
      return typeof fallbackId === 'number' ? fallbackId : String(fallbackId).trim();
    }
    return null;
  };

  const getEditPostIdentityKey = (
    targetPost: BlogPostItem | null | undefined,
    fallbackId?: string | number | null
  ): string => {
    const identifier = resolveEditPostIdentifier(targetPost, fallbackId);
    return identifier !== null ? String(identifier) : '';
  };

  const modalCategoryPagination = useInfinitePagination<Category>({
    fetcher: async (params) => {
      return await categoryService.getCategoriesList({
        page: params.page,
        page_size: 10,
        search: params.search
      });
    },
    search: modalCategorySearchQuery,
    pageSize: 10,
    dedupeKey: (c) => String(c.id),
    autoFetch: false
  });

  const getModalCategoryNameById = (id: number): string => {
    const fromEntity = modalState.activeEntity.value?.categories?.find((c: any) => Number(c?.id ?? c) === id);
    if (fromEntity && typeof fromEntity === 'object' && fromEntity.name) return decodeHtmlEntities(fromEntity.name);
    const fromList = categoriesList.value.find((c: any) => Number(c.id) === id);
    if (fromList && fromList.name) return decodeHtmlEntities(fromList.name);
    const fromModalPagination = modalCategoryPagination.items.value.find((c: any) => Number(c.id) === id);
    if (fromModalPagination && fromModalPagination.name) return decodeHtmlEntities(fromModalPagination.name);
    const fromFilterPagination = filterCategories.value.find((c: any) => Number(c.id) === id);
    if (fromFilterPagination && fromFilterPagination.name) return decodeHtmlEntities(fromFilterPagination.name);
    return `Category #${id}`;
  };

  const assignedEditCategories = computed<Array<{ id: number; name: string; slug?: string }>>(() => {
    const raw = modalState.activeEntity.value?.categories;
    if (!Array.isArray(raw) || raw.length === 0) return [];
    const seen = new Set<number>();
    const result: Array<{ id: number; name: string; slug?: string }> = [];
    for (const c of raw as any[]) {
      const numId = typeof c === 'object' && c !== null ? Number(c.id) : Number(c);
      if (!Number.isInteger(numId) || numId <= 0 || seen.has(numId)) continue;
      seen.add(numId);
      const name =
        typeof c === 'object' && c !== null && typeof c.name === 'string' && c.name.trim()
          ? decodeHtmlEntities(c.name)
          : getModalCategoryNameById(numId);
      const slug = typeof c === 'object' && c !== null && typeof c.slug === 'string' ? c.slug : undefined;
      result.push({ id: numId, name, slug });
    }
    return result;
  });

  const assignedEditCategoryIds = computed<Set<number>>(() => {
    return new Set(assignedEditCategories.value.map((c) => c.id));
  });

  const isRemovingCategory = (catId: number | string): boolean => {
    return removingCategoryIds.value.includes(Number(catId));
  };

  const syncUpdatedPostCategoriesState = (
    targetPost: BlogPostItem,
    nextCategories: BlogCategory[]
  ) => {
    const normalizedCategories = Array.isArray(nextCategories) ? nextCategories : [];
    formSelectedCategories.value = normalizedCategories
      .map((c: any) => Number(c?.id ?? c))
      .filter((id) => Number.isInteger(id) && id > 0);

    if (modalState.activeEntity.value) {
      modalState.activeEntity.value = {
        ...modalState.activeEntity.value,
        categories: normalizedCategories
      };
    }

    const targetIdStr = String(targetPost.id ?? modalState.activeId.value ?? '');
    const postIndex = postsList.value.findIndex((p) => String(p.id) === targetIdStr);
    if (postIndex !== -1 && postsList.value[postIndex]) {
      postsList.value[postIndex] = {
        ...postsList.value[postIndex],
        categories: normalizedCategories
      };
    }
  };

  const closeModalCategoryDropdown = (restoreFocus = false) => {
    if (modalState.isEdit.value && isAddingCategories.value) return;
    if (isModalCategoryDropdownOpen.value) {
      isModalCategoryDropdownOpen.value = false;
      if (modalState.isEdit.value) {
        pendingCategoryIdsToAdd.value = [];
      }
      if (restoreFocus) {
        nextTick(() => {
          modalCategoryDropdownTriggerRef.value?.focus();
        });
      }
    }
  };

  const toggleModalCategoryDropdown = async () => {
    if (modalState.isEdit.value && (!canEditPost.value || isAddingCategories.value)) return;
    if (isModalCategoryDropdownOpen.value) {
      closeModalCategoryDropdown(true);
      return;
    }

    if (modalState.isEdit.value) {
      pendingCategoryIdsToAdd.value = [];
    }
    isModalCategoryDropdownOpen.value = true;
    if (modalCategoryPagination.items.value.length === 0 && !modalCategoryPagination.isLoading.value) {
      modalCategoryPagination.refresh();
    }
    await nextTick();
    modalCategorySearchInputRef.value?.focus();
  };

  const toggleCategory = (catId: string | number) => {
    const numericId = Number(catId);
    if (!Number.isInteger(numericId) || numericId <= 0) return;

    if (modalState.isEdit.value) {
      if (!canEditPost.value || isAddingCategories.value) return;
      if (assignedEditCategoryIds.value.has(numericId)) return;

      const idx = pendingCategoryIdsToAdd.value.indexOf(numericId);
      if (idx === -1) {
        pendingCategoryIdsToAdd.value = [...pendingCategoryIdsToAdd.value, numericId];
      } else {
        pendingCategoryIdsToAdd.value = pendingCategoryIdsToAdd.value.filter((id) => id !== numericId);
      }
      return;
    }

    const index = formSelectedCategories.value.indexOf(numericId);
    if (index === -1) {
      formSelectedCategories.value.push(numericId);
    } else {
      formSelectedCategories.value.splice(index, 1);
    }
  };

  const handleAddModalCategories = async () => {
    if (!modalState.isEdit.value || !canEditPost.value) return;
    if (isAddingCategories.value || removingCategoryIds.value.length > 0 || isSaving.value) return;

    const targetPost = modalState.activeEntity.value;
    const targetIdentifier = resolveEditPostIdentifier(targetPost, modalState.activeId.value);
    if (!targetPost || targetIdentifier === null) return;

    const categoryIdsToSubmit = Array.from(
      new Set(
        pendingCategoryIdsToAdd.value
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0 && !assignedEditCategoryIds.value.has(id))
      )
    );
    if (categoryIdsToSubmit.length === 0) return;

    const requestEpoch = modalCategoryEpoch;
    const requestPostKey = getEditPostIdentityKey(targetPost, modalState.activeId.value);
    isAddingCategories.value = true;

    try {
      const updatedPost = await blogService.assignBlogPostCategories(targetIdentifier, categoryIdsToSubmit);
      if (
        requestEpoch !== modalCategoryEpoch ||
        !modalState.isEdit.value ||
        getEditPostIdentityKey(modalState.activeEntity.value, modalState.activeId.value) !== requestPostKey
      ) {
        return;
      }

      if (updatedPost && Array.isArray(updatedPost.categories)) {
        syncUpdatedPostCategoriesState(targetPost, updatedPost.categories);
      }

      pendingCategoryIdsToAdd.value = [];
      isModalCategoryDropdownOpen.value = false;
      toastSuccess(
        categoryIdsToSubmit.length === 1
          ? 'Category added to blog post.'
          : 'Categories added to blog post.'
      );
    } catch (err: any) {
      if (
        requestEpoch !== modalCategoryEpoch ||
        !modalState.isEdit.value ||
        getEditPostIdentityKey(modalState.activeEntity.value, modalState.activeId.value) !== requestPostKey
      ) {
        return;
      }
      handleApiError(err, 'Failed to add categories to blog post.');
    } finally {
      if (requestEpoch === modalCategoryEpoch) {
        isAddingCategories.value = false;
      }
    }
  };

  const removeModalCategorySelection = (categoryId: number) => {
    const index = formSelectedCategories.value.indexOf(categoryId);
    if (index > -1) {
      formSelectedCategories.value.splice(index, 1);
    }
  };

  const handleRemoveCategory = async (catId: number | string) => {
    const numericId = Number(catId);
    if (!Number.isInteger(numericId) || numericId <= 0) return;

    // In Create mode, simply remove from local form state
    if (modalState.isCreate.value) {
      removeModalCategorySelection(numericId);
      return;
    }

    // In Edit mode, execute the DELETE request against the API
    if (!modalState.isEdit.value) return;
    if (!canEditPost.value) {
      toastError('Permission denied. You do not have permission to modify this blog post.');
      return;
    }
    if (isAddingCategories.value || removingCategoryIds.value.includes(numericId) || isSaving.value) {
      return;
    }

    const targetPost = modalState.activeEntity.value;
    const targetIdentifier = resolveEditPostIdentifier(targetPost, modalState.activeId.value);
    if (!targetPost || targetIdentifier === null) return;

    const requestEpoch = modalCategoryEpoch;
    const requestPostKey = getEditPostIdentityKey(targetPost, modalState.activeId.value);
    removingCategoryIds.value = [...removingCategoryIds.value, numericId];

    try {
      const res = await blogService.removeBlogPostCategory(targetIdentifier, numericId);
      if (
        requestEpoch !== modalCategoryEpoch ||
        !modalState.isEdit.value ||
        getEditPostIdentityKey(modalState.activeEntity.value, modalState.activeId.value) !== requestPostKey
      ) {
        return;
      }

      const updatedCategories: BlogCategory[] =
        res && typeof res === 'object' && Array.isArray(res.categories)
          ? res.categories
          : (modalState.activeEntity.value?.categories || []).filter(
              (c: any) => Number(c?.id ?? c) !== numericId
            );

      syncUpdatedPostCategoriesState(targetPost, updatedCategories);
      toastSuccess('Category removed from blog post.');
    } catch (err: any) {
      if (
        requestEpoch !== modalCategoryEpoch ||
        !modalState.isEdit.value ||
        getEditPostIdentityKey(modalState.activeEntity.value, modalState.activeId.value) !== requestPostKey
      ) {
        return;
      }
      handleApiError(err, 'Failed to remove category from blog post.');
    } finally {
      if (requestEpoch === modalCategoryEpoch) {
        removingCategoryIds.value = removingCategoryIds.value.filter((id) => id !== numericId);
      }
    }
  };

  const clearModalCategorySelection = () => {
    if (modalState.isEdit.value) return;
    formSelectedCategories.value = [];
  };

  const mappedCategories = computed<Array<{ id: number; name: string; slug?: string }>>(() => {
    if (modalState.isEdit.value) {
      return assignedEditCategories.value;
    }
    if (!formSelectedCategories.value || formSelectedCategories.value.length === 0) {
      return [];
    }
    return formSelectedCategories.value.map(catId => {
      const numId = Number(catId);
      return {
        id: numId,
        name: getModalCategoryNameById(numId)
      };
    });
  });

  const toggleTag = (tagId: string | number) => {
    const numericId = Number(tagId);
    const index = formSelectedTags.value.indexOf(numericId);
    if (index === -1) {
      formSelectedTags.value.push(numericId);
    } else {
      formSelectedTags.value.splice(index, 1);
    }
  };

  const loadOptions = async () => {
    if (areOptionsLoaded.value) return;
    isOptionsLoading.value = true;
    try {
      const [catsRes, tagsRes, usersRes] = await Promise.all([
        categoryService.getCategoriesList({ page_size: 100 }),
        blogService.getBlogTags({ page_size: 100 }),
        userService.getUsers({ page_size: 100 })
      ]);
      categoriesList.value = catsRes.results;
      tagsList.value = tagsRes.results;
      usersList.value = usersRes.results;
      areOptionsLoaded.value = true;

      // In Create mode, if the author has not been manually changed by the user, ensure the default author is set and matches options
      if (modalState.isCreate.value && !isAuthorManuallyModified.value) {
        const defaultAuthor = resolveDefaultAuthorId();
        if (defaultAuthor !== null) {
          formAuthorId.value = defaultAuthor;
        }
      }
    } catch (err) {
      console.error('Failed to load form options:', err);
    } finally {
      isOptionsLoading.value = false;
    }
  };

  const resetForm = () => {
    formTitle.value = '';
    formContent.value = '';
    formSummary.value = '';
    isAuthorManuallyModified.value = false;
    formAuthorId.value = resolveDefaultAuthorId();
    formFeaturedImage.value = '';
    originalFeaturedImage.value = '';
    formFeaturedImageAltText.value = '';
    formSelectedCategories.value = [];
    formSelectedTags.value = [];
    formSeoTitle.value = '';
    formSeoDescription.value = '';
    formSeoFocusKeyword.value = '';
    formSeoNoindex.value = false;
    formSeoNofollow.value = false;
    formError.value = null;
    featuredImageFile.value = null;
    isModalCategoryDropdownOpen.value = false;
    modalCategorySearchQuery.value = '';
    pendingCategoryIdsToAdd.value = [];
    isAddingCategories.value = false;
    removingCategoryIds.value = [];
    if (previewObjectUrl.value) {
      URL.revokeObjectURL(previewObjectUrl.value);
      previewObjectUrl.value = null;
    }
    if (fileInput.value) {
      fileInput.value.value = '';
    }
  };

  // Isolate transient modal category state whenever active modal mode or post ID changes
  watch(
    [modalState.activeMode, modalState.activeId],
    () => {
      modalCategoryEpoch += 1;
      pendingCategoryIdsToAdd.value = [];
      isAddingCategories.value = false;
      removingCategoryIds.value = [];
      isModalCategoryDropdownOpen.value = false;
      modalCategorySearchQuery.value = '';
      if (modalState.activeMode.value !== 'edit') {
        hydratedEditSessionKey.value = null;
      }
    },
    { flush: 'sync' }
  );

  // Watch modal state to populate/reset fields lazily
  watch(
    [modalState.activeEntity, modalState.isCreate, modalState.isEdit, modalState.isOpen],
    ([post, isCreate, isEdit, isOpen]) => {
      if (!isOpen) {
        hydratedEditSessionKey.value = null;
        resetForm();
        return;
      }
    
      // Lazy workflow option loading for create and edit
      if (isCreate || isEdit) {
        loadOptions();
        if (modalCategoryPagination.items.value.length === 0) {
          modalCategoryPagination.refresh();
        }
      }

      if (isCreate) {
        hydratedEditSessionKey.value = null;
        resetForm();
        // If user profile is not yet loaded in authStore, fetch it to resolve author
        if (!authStore.user && authStore.isLoggedIn) {
          authStore.fetchUserProfile().then(() => {
            if (modalState.isCreate.value && !isAuthorManuallyModified.value) {
              formAuthorId.value = resolveDefaultAuthorId();
            }
          }).catch(() => {});
        }
      } else if (isEdit && post) {
        const editSessionKey = getEditPostIdentityKey(post, modalState.activeId.value);
        if (hydratedEditSessionKey.value === editSessionKey) {
          // Same open edit session (e.g., category add/remove updated activeEntity.categories):
          // sync only category IDs and leave all unrelated edited form fields untouched.
          formSelectedCategories.value = Array.isArray(post.categories)
            ? post.categories.map((c: any) => Number(c?.id ?? c)).filter((id) => Number.isInteger(id) && id > 0)
            : [];
          return;
        }

        hydratedEditSessionKey.value = editSessionKey;
        isAuthorManuallyModified.value = false;
        formTitle.value = post.title || '';
        formContent.value = post.content || '';
        if (postHasAuthor(post)) {
          if (typeof post.author === 'object' && post.author !== null) {
            formAuthorId.value = post.author.id ? Number(post.author.id) : null;
          } else if (typeof post.author === 'number' || typeof post.author === 'string') {
            formAuthorId.value = Number(post.author) || null;
          } else {
            formAuthorId.value = null;
          }
        } else {
          formAuthorId.value = null;
        }
        formFeaturedImage.value = post.featured_image || '';
        originalFeaturedImage.value = post.featured_image || '';
        formFeaturedImageAltText.value = post.featured_image_alt_text || '';
        formSelectedCategories.value = post.categories ? post.categories.map((c: any) => Number(c?.id ?? c)) : [];
        formSelectedTags.value = post.tags ? post.tags.map((t: any) => Number(t.id)) : [];
        formSummary.value = post.summary || '';
        formSeoTitle.value = post.seo_title || '';
        formSeoDescription.value = post.seo_description || '';
        formSeoFocusKeyword.value = post.seo_focus_keyword || '';
        formSeoNoindex.value = !!post.seo_noindex;
        formSeoNofollow.value = !!post.seo_nofollow;
        featuredImageFile.value = null;
        formError.value = null;
        isModalCategoryDropdownOpen.value = false;
        modalCategorySearchQuery.value = '';
        pendingCategoryIdsToAdd.value = [];
        isAddingCategories.value = false;
        removingCategoryIds.value = [];
        if (previewObjectUrl.value) {
          URL.revokeObjectURL(previewObjectUrl.value);
          previewObjectUrl.value = null;
        }
        if (fileInput.value) {
          fileInput.value.value = '';
        }
      }
    },
    { immediate: true }
  );

  const handleSavePost = async () => {
    if (modalState.isEdit.value && !canEditPost.value) {
      toastError('Permission denied. You do not have permission to edit blog posts.');
      return;
    }
    if (!formTitle.value.trim()) {
      formError.value = 'Title is a required field.';
      toastError('Title is a required field.');
      return;
    }
    if (isAuthorFieldVisible.value && !formAuthorId.value) {
      formError.value = 'Please select an Author.';
      toastError('Please select an Author.');
      return;
    }

    isSaving.value = true;
    formError.value = null;
    try {
      const payload: Record<string, any> = {
        title: formTitle.value,
        content: formContent.value,
        summary: formSummary.value,
        featured_image: featuredImageFile.value,
        featured_image_alt_text: formFeaturedImageAltText.value,
        tags: formSelectedTags.value,
        seo_title: formSeoTitle.value,
        seo_description: formSeoDescription.value,
        seo_focus_keyword: formSeoFocusKeyword.value,
        seo_noindex: formSeoNoindex.value,
        seo_nofollow: formSeoNofollow.value
      };

      if (modalState.isCreate.value) {
        payload.categories = formSelectedCategories.value;
      }

      // Include author only if creating, or if the post has an author and the field is visible
      if (modalState.isCreate.value || (modalState.isEdit.value && isAuthorFieldVisible.value && formAuthorId.value !== null)) {
        payload.author = formAuthorId.value;
      }

      if (modalState.isCreate.value) {
        const createdPost = await blogService.createBlogPost(payload);
        // Synchronize category assignment on newly created post if categories were selected
        if (createdPost?.id && formSelectedCategories.value.length > 0) {
          try {
            const catRes = await blogService.assignBlogPostCategories(createdPost.id, formSelectedCategories.value);
            if (catRes && Array.isArray(catRes.categories)) {
              createdPost.categories = catRes.categories;
            }
          } catch (catErr) {
            console.warn('Post created, but category assignment sync failed:', catErr);
          }
        }
        toastSuccess('Blog post created successfully.');
      } else {
        const postId = String(modalState.activeId.value);
        const updatedPost = await blogService.updateBlogPost(postId, payload);
        const preservedCategories = Array.isArray(updatedPost?.categories)
          ? updatedPost.categories
          : (modalState.activeEntity.value?.categories || []);

        if (modalState.activeEntity.value) {
          modalState.activeEntity.value = {
            ...modalState.activeEntity.value,
            ...updatedPost,
            categories: preservedCategories
          };
        }

        // Update the local posts list array immediately
        const postIndex = postsList.value.findIndex(p => String(p.id) === String(postId));
        const existingPost = postIndex !== -1 ? postsList.value[postIndex] : undefined;
        if (postIndex !== -1 && existingPost) {
          postsList.value[postIndex] = {
            ...existingPost,
            ...updatedPost,
            categories: Array.isArray(updatedPost?.categories) ? updatedPost.categories : existingPost.categories
          };
        }

        toastSuccess('Blog post updated successfully.');
      }
      await modalState.closeModal();
      await fetchPosts();
    } catch (err: any) {
      formError.value = err.message || 'Failed to save blog post changes.';
      handleApiError(err, 'Failed to save blog post.');
    } finally {
      isSaving.value = false;
    }
  };

  // Everything the create/edit modal needs, passed as one object.
  const blogPostForm = {
    assignedEditCategoryIds,
    authStore,
    clearModalCategorySelection,
    closeModalCategoryDropdown,
    featuredImageFile,
    fileInput,
    formAuthorId,
    formContent,
    formError,
    formFeaturedImage,
    formFeaturedImageAltText,
    formSelectedCategories,
    formSelectedTags,
    formSummary,
    formSeoDescription,
    formSeoFocusKeyword,
    formSeoNofollow,
    formSeoNoindex,
    formSeoTitle,
    formTitle,
    handleAddModalCategories,
    handleFileSelect,
    handleRemoveCategory,
    handleSavePost,
    isAddingCategories,
    isAuthorFieldVisible,
    isAuthorManuallyModified,
    isLoading,
    isModalCategoryDropdownOpen,
    isOptionsLoading,
    isRemovingCategory,
    isSaving,
    mappedCategories,
    modalCategoryDropdownRef,
    modalCategoryDropdownTriggerRef,
    modalCategoryPagination,
    modalCategorySearchInputRef,
    modalCategorySearchQuery,
    modalState,
    pendingCategoryIdsToAdd,
    removeSelectedFile,
    removingCategoryIds,
    tagsList,
    toggleCategory,
    toggleModalCategoryDropdown,
    toggleTag,
    triggerFileSelect,
    usersList,
    canEditPost
  };

  return {
    blogPostForm,
    categoriesList,
    tagsList,
    isModalCategoryDropdownOpen,
    modalCategoryDropdownRef,
    closeModalCategoryDropdown
  };
}
