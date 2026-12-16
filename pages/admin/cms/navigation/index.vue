<!-- File: /pages/admin/cms/navigation/index.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, provide } from 'vue';
import {
  Plus,
  RefreshCw,
  AlertCircle,
  ListTree
} from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useCmsService } from '@/composables/useCmsService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { toastSuccess, toastError, extractErrorMessage, handleApiError } from '@/composables/useToast';
import { isValidNavigationTargetUrl } from '@/utils/cms';
import type {
  CmsNavigationMenu,
  CmsNavigationItem,
  CmsPage,
  NavigationLinkType,
  CreateNavigationMenuPayload,
  UpdateNavigationMenuPayload,
  CreateNavigationItemPayload,
  UpdateNavigationItemPayload
} from '@/types/cms';
import type { NavigationTreeItem } from '@/components/admin/NavigationTreeNode.vue';
import type { ItemFormState, NavigationMenuStatusFilter } from '@/features/admin/cms/navigation/types';
import { useNavigationPageResolver } from '@/features/admin/cms/navigation/composables/useNavigationPageResolver';
import { useNavigationTree } from '@/features/admin/cms/navigation/composables/useNavigationTree';
import NavigationMenuFilterBar from '@/features/admin/cms/navigation/components/NavigationMenuFilterBar.vue';
import NavigationMenusTable from '@/features/admin/cms/navigation/components/NavigationMenusTable.vue';
import NavigationItemsWorkspace from '@/features/admin/cms/navigation/components/NavigationItemsWorkspace.vue';
import NavigationMenuFormModal from '@/features/admin/cms/navigation/components/NavigationMenuFormModal.vue';
import NavigationMenuDeleteModal from '@/features/admin/cms/navigation/components/NavigationMenuDeleteModal.vue';
import NavigationItemFormModal from '@/features/admin/cms/navigation/components/NavigationItemFormModal.vue';
import NavigationItemDeleteModal from '@/features/admin/cms/navigation/components/NavigationItemDeleteModal.vue';
import UiButton from '@/components/ui/Button.vue';

definePageMeta({
  layout: false
});

const NAV_PERMISSION = ['cms.manage_cms_navigation', 'cms_api.manage_cms_navigation', 'manage_cms_navigation'];

const route = useRoute();
const router = useRouter();
const cmsService = useCmsService();
const {
  canViewModule,
  canCreateInModule,
  canEditInModule,
  canDeleteInModule,
  hasPermission
} = useAdminPermissions();

const hasManagePermission = computed(() => hasPermission(NAV_PERMISSION));
const canView = computed(() => canViewModule('/admin/cms/navigation') && hasManagePermission.value);
const canCreate = computed(() => canCreateInModule('/admin/cms/navigation') && hasManagePermission.value);
const canEdit = computed(() => canEditInModule('/admin/cms/navigation') && hasManagePermission.value);
const canDelete = computed(() => canDeleteInModule('/admin/cms/navigation') && hasManagePermission.value);

// ---------------------------------------------------------------------------
// Menus List State & Filtering / Pagination
// ---------------------------------------------------------------------------
const menusList = ref<CmsNavigationMenu[]>([]);
const isLoading = ref(false);
const fetchError = ref<string | null>(null);

const initialStatus = route.query.status === 'active' || route.query.status === 'inactive' ? route.query.status : 'all';
const searchQuery = ref(route.query.search ? String(route.query.search) : '');
const debouncedSearchQuery = refDebounced(searchQuery, 300);
const statusFilter = ref<NavigationMenuStatusFilter>(initialStatus);
const currentPage = ref(route.query.page ? parseInt(String(route.query.page), 10) || 1 : 1);
const itemsPerPage = ref(route.query.pageSize ? parseInt(String(route.query.pageSize), 10) || 10 : 10);

const filteredAllMenus = computed<CmsNavigationMenu[]>(() => {
  const q = debouncedSearchQuery.value.trim().toLowerCase();
  return menusList.value.filter((m) => {
    if (statusFilter.value === 'active' && !m.is_active) return false;
    if (statusFilter.value === 'inactive' && m.is_active) return false;
    if (q) {
      const nameMatch = m.name.toLowerCase().includes(q);
      const keyMatch = m.key.toLowerCase().includes(q);
      if (!nameMatch && !keyMatch) return false;
    }
    return true;
  });
});

const totalCount = computed(() => filteredAllMenus.value.length);
const totalPages = computed(() => Math.ceil(totalCount.value / itemsPerPage.value) || 1);
const paginatedMenus = computed<CmsNavigationMenu[]>(() => {
  const safePage = Math.min(Math.max(currentPage.value, 1), totalPages.value);
  const start = (safePage - 1) * itemsPerPage.value;
  return filteredAllMenus.value.slice(start, start + itemsPerPage.value);
});

const fetchMenus = async () => {
  if (!canView.value) return;
  isLoading.value = true;
  fetchError.value = null;
  try {
    menusList.value = await cmsService.getNavigationMenus();
  } catch (err: any) {
    fetchError.value = extractErrorMessage(err, 'Failed to retrieve navigation menus.');
  } finally {
    isLoading.value = false;
  }
};

const syncMenuListQuery = () => {
  const query: Record<string, string | number | undefined> = {
    ...route.query,
    page: currentPage.value > 1 ? currentPage.value : undefined,
    pageSize: itemsPerPage.value !== 10 ? itemsPerPage.value : undefined,
    search: debouncedSearchQuery.value.trim() || undefined,
    status: statusFilter.value !== 'all' ? statusFilter.value : undefined
  };
  Object.keys(query).forEach((k) => {
    if (query[k] === undefined) delete query[k];
  });
  router.replace({ query });
};

watch(debouncedSearchQuery, () => {
  currentPage.value = 1;
  syncMenuListQuery();
});

watch(statusFilter, () => {
  currentPage.value = 1;
  syncMenuListQuery();
});

watch(itemsPerPage, () => {
  currentPage.value = 1;
  syncMenuListQuery();
});

watch(currentPage, () => {
  syncMenuListQuery();
});

// ---------------------------------------------------------------------------
// Menu CRUD Modals (URL-driven via useAdminModalState)
// ---------------------------------------------------------------------------
const modalState = useAdminModalState<CmsNavigationMenu>({
  getItems: async (id) => {
    return await cmsService.getNavigationMenuDetail(id);
  },
  onResolveError: (id) => {
    toastError(`Navigation Menu #${id} could not be retrieved.`);
    modalState.closeModal({ replace: true });
  }
});

const modalMenuEntity = computed(() => modalState.activeEntity.value);

const isMenuSubmitting = ref(false);
const isDeletingMenu = ref(false);
const menuFormError = ref<string | null>(null);
const hasManuallyEditedMenuKey = ref(false);

const menuForm = ref<CreateNavigationMenuPayload>({
  name: '',
  key: ''
});

const slugifyKey = (val: string): string => {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/[\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '');
};

const handleMenuNameInput = () => {
  if (modalState.isCreate.value && !hasManuallyEditedMenuKey.value) {
    menuForm.value.key = slugifyKey(menuForm.value.name);
  }
};

const handleMenuKeyInput = () => {
  hasManuallyEditedMenuKey.value = true;
};

const openCreateMenuModal = () => {
  if (!canCreate.value) {
    toastError('You do not have permission to create navigation menus.');
    return;
  }
  menuFormError.value = null;
  hasManuallyEditedMenuKey.value = false;
  menuForm.value = { name: '', key: '' };
  modalState.openCreate();
};

const openEditMenuModal = (menu: CmsNavigationMenu) => {
  if (!canEdit.value) {
    toastError('You do not have permission to edit navigation menus.');
    return;
  }
  menuFormError.value = null;
  hasManuallyEditedMenuKey.value = true;
  menuForm.value = { name: menu.name, key: menu.key };
  modalState.openEdit(menu.id);
};

const openDeleteMenuModal = (menu: CmsNavigationMenu) => {
  if (!canDelete.value) {
    toastError('You do not have permission to delete navigation menus.');
    return;
  }
  modalState.openDelete(menu.id);
};

watch(
  () => [modalState.isCreate.value, modalState.isEdit.value, modalState.isDelete.value] as const,
  ([isCreate, isEdit, isDelete]) => {
    if (isCreate) {
      if (!canCreate.value) {
        toastError('You do not have permission to create navigation menus.');
        modalState.closeModal({ replace: true });
        return;
      }
      menuFormError.value = null;
      hasManuallyEditedMenuKey.value = false;
      menuForm.value = { name: '', key: '' };
    } else if (isEdit) {
      if (!canEdit.value) {
        toastError('You do not have permission to edit navigation menus.');
        modalState.closeModal({ replace: true });
        return;
      }
      menuFormError.value = null;
      hasManuallyEditedMenuKey.value = true;
    } else if (isDelete) {
      if (!canDelete.value) {
        toastError('You do not have permission to delete navigation menus.');
        modalState.closeModal({ replace: true });
      }
    }
  },
  { immediate: true }
);

watch(modalMenuEntity, (menu) => {
  if (menu && modalState.isEdit.value) {
    menuForm.value = {
      name: menu.name || '',
      key: menu.key || ''
    };
    menuFormError.value = null;
    hasManuallyEditedMenuKey.value = true;
  }
}, { immediate: true });

const validateMenuForm = (): boolean => {
  const trimmedName = menuForm.value.name.trim();
  const trimmedKey = menuForm.value.key.trim();

  if (!trimmedName) {
    menuFormError.value = 'Menu name is required.';
    return false;
  }
  if (!trimmedKey) {
    menuFormError.value = 'Menu key is required.';
    return false;
  }
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(trimmedKey)) {
    menuFormError.value = 'Menu key may only contain letters, numbers, hyphens, and underscores (starting with a letter or number).';
    return false;
  }
  menuFormError.value = null;
  return true;
};

const handleSubmitMenu = async () => {
  if (isMenuSubmitting.value) return;
  const isEditMode = modalState.isEdit.value;

  if (isEditMode && !canEdit.value) {
    toastError('You do not have permission to edit navigation menus.');
    return;
  }
  if (!isEditMode && !canCreate.value) {
    toastError('You do not have permission to create navigation menus.');
    return;
  }
  if (!validateMenuForm()) return;

  isMenuSubmitting.value = true;
  menuFormError.value = null;

  try {
    if (isEditMode) {
      const targetMenu = modalMenuEntity.value;
      if (!targetMenu) {
        menuFormError.value = 'Unable to resolve the selected navigation menu.';
        return;
      }
      const patchPayload: UpdateNavigationMenuPayload = {};
      const nextName = menuForm.value.name.trim();
      const nextKey = menuForm.value.key.trim();
      if (nextName !== targetMenu.name) patchPayload.name = nextName;
      if (nextKey !== targetMenu.key) patchPayload.key = nextKey;

      if (Object.keys(patchPayload).length === 0) {
        await modalState.closeModal();
        return;
      }

      const updated = await cmsService.updateNavigationMenu(targetMenu.id, patchPayload);
      toastSuccess(`Navigation Menu "${updated.name}" updated.`);
      await modalState.closeModal();
      await fetchMenus();
      if (selectedMenuId.value === updated.id) {
        await loadSelectedMenuDetail(updated.id, { silent: true });
      }
    } else {
      const payload: CreateNavigationMenuPayload = {
        name: menuForm.value.name.trim(),
        key: menuForm.value.key.trim()
      };
      const created = await cmsService.createNavigationMenu(payload);
      toastSuccess(`Navigation Menu "${created.name}" created.`);
      await modalState.closeModal();
      await fetchMenus();
      await selectMenuById(created.id);
    }
  } catch (err: any) {
    menuFormError.value = extractErrorMessage(err, `Failed to ${isEditMode ? 'update' : 'create'} navigation menu.`);
  } finally {
    isMenuSubmitting.value = false;
  }
};

const handleDeleteMenu = async () => {
  if (isDeletingMenu.value) return;
  const m = modalMenuEntity.value;
  if (!m) return;
  if (!canDelete.value) {
    toastError('You do not have permission to delete navigation menus.');
    return;
  }

  isDeletingMenu.value = true;
  try {
    const deletedId = m.id;
    const deletedName = m.name;
    await cmsService.deleteNavigationMenu(deletedId);
    toastSuccess(`Navigation Menu "${deletedName}" deleted.`);
    await modalState.closeModal();

    if (selectedMenuId.value === deletedId) {
      clearSelectedMenu();
    }
    await fetchMenus();
    if (paginatedMenus.value.length === 0 && currentPage.value > 1) {
      currentPage.value--;
    }
  } catch (err: any) {
    toastError(extractErrorMessage(err, 'Failed to delete navigation menu.'));
  } finally {
    isDeletingMenu.value = false;
  }
};

// ---------------------------------------------------------------------------
// Selected Menu & Navigation Items Tree Workspace
// ---------------------------------------------------------------------------
const initialMenuId = route.query.menuId ? parseInt(String(route.query.menuId), 10) || null : null;
const selectedMenuId = ref<number | null>(initialMenuId);
const selectedMenuDetail = ref<CmsNavigationMenu | null>(null);
const isLoadingItems = ref(false);
const itemsError = ref<string | null>(null);
const itemSearchQuery = ref('');
const expandedItemIds = ref<number[]>([]);
const isReordering = ref(false);
const togglingVisibilityId = ref<number | null>(null);
const editingItem = ref<CmsNavigationItem | null>(null);
const {
  pageSearchQuery,
  resolvedPageCache,
  pagePagination,
  pageLookup,
  ensurePagesLoaded,
  resolveAssignedPageSummary,
  resolveMenuAssignedPages
} = useNavigationPageResolver();

const draggedNavItem = ref<NavigationTreeItem | null>(null);
const dragOverNavItemId = ref<number | null>(null);
provide('draggedNavItem', draggedNavItem);
provide('dragOverNavItemId', dragOverNavItemId);

const syncSelectedMenuQuery = (menuId: number | null) => {
  const query: Record<string, string | number | undefined> = {
    ...route.query,
    menuId: menuId !== null ? menuId : undefined
  };
  Object.keys(query).forEach((k) => {
    if (query[k] === undefined) delete query[k];
  });
  router.replace({ query });
};

const {
  flatMenuItems,
  fullNavigationTree,
  hasActiveItemSearch,
  visibleNavigationTree,
  allParentItemIds,
  getSortedSiblings,
  availableParentOptions
} = useNavigationTree({ selectedMenuDetail, itemSearchQuery, pageLookup, editingItem });

const expandAllItems = () => {
  expandedItemIds.value = [...allParentItemIds.value];
};

const collapseAllItems = () => {
  expandedItemIds.value = [];
};

const toggleExpandItem = (id: number) => {
  if (expandedItemIds.value.includes(id)) {
    expandedItemIds.value = expandedItemIds.value.filter(existing => existing !== id);
  } else {
    expandedItemIds.value = [...expandedItemIds.value, id];
  }
};

const loadSelectedMenuDetail = async (menuId: number, options: { silent?: boolean; autoExpandRoots?: boolean } = {}) => {
  if (!canView.value) return;
  if (!options.silent) {
    isLoadingItems.value = true;
  }
  itemsError.value = null;

  try {
    const detail = await cmsService.getNavigationMenuDetail(menuId);
    selectedMenuDetail.value = detail;

    // Keep menusList item count synced cleanly
    menusList.value = menusList.value.map(m => (m.id === detail.id ? { ...m, ...detail } : m));

    await resolveMenuAssignedPages(detail.items || []);

    if (options.autoExpandRoots) {
      const parentIdsWithChildren = new Set<number>();
      for (const item of detail.items || []) {
        if (item.parent !== null && item.parent !== undefined) {
          parentIdsWithChildren.add(item.parent);
        }
      }
      expandedItemIds.value = Array.from(parentIdsWithChildren);
    }
  } catch (err: any) {
    itemsError.value = extractErrorMessage(err, 'Failed to load navigation menu items.');
  } finally {
    if (!options.silent) {
      isLoadingItems.value = false;
    }
  }
};

const selectMenuById = async (menuId: number) => {
  selectedMenuId.value = menuId;
  itemSearchQuery.value = '';
  syncSelectedMenuQuery(menuId);
  await loadSelectedMenuDetail(menuId, { autoExpandRoots: true });
};

const clearSelectedMenu = () => {
  selectedMenuId.value = null;
  selectedMenuDetail.value = null;
  itemsError.value = null;
  itemSearchQuery.value = '';
  expandedItemIds.value = [];
  syncSelectedMenuQuery(null);
};

// ---------------------------------------------------------------------------
// Sibling-Only Reordering
// ---------------------------------------------------------------------------
const submitSiblingReorder = async (parentId: number | null, orderedSiblingIds: number[]) => {
  if (!selectedMenuDetail.value || !canEdit.value || isReordering.value) return;

  const menuId = selectedMenuDetail.value.id;
  const previousDetail = selectedMenuDetail.value;

  // Apply immediate optimistic sort_order update for smooth UI feedback
  const orderIndexMap = new Map<number, number>();
  orderedSiblingIds.forEach((id, idx) => orderIndexMap.set(id, idx));

  if (selectedMenuDetail.value.items) {
    selectedMenuDetail.value = {
      ...selectedMenuDetail.value,
      items: selectedMenuDetail.value.items.map((item) => {
        const nextIdx = orderIndexMap.get(item.id);
        return nextIdx !== undefined ? { ...item, sort_order: nextIdx } : item;
      })
    };
  }

  isReordering.value = true;
  try {
    await cmsService.reorderNavigationItems(menuId, {
      parent: parentId,
      order: orderedSiblingIds
    });
    toastSuccess('Navigation item order updated.');
    await loadSelectedMenuDetail(menuId, { silent: true });
  } catch (err: any) {
    selectedMenuDetail.value = previousDetail;
    handleApiError(err, 'Failed to reorder navigation items.');
    await loadSelectedMenuDetail(menuId, { silent: true });
  } finally {
    isReordering.value = false;
  }
};

const handleMoveSibling = async ({ item, direction }: { item: NavigationTreeItem; direction: 'up' | 'down' }) => {
  if (!canEdit.value) {
    toastError('You do not have permission to reorder navigation items.');
    return;
  }
  if (hasActiveItemSearch.value || isReordering.value) return;

  const parentId = item.parent ?? null;
  const siblings = getSortedSiblings(parentId);
  const currentIdx = siblings.findIndex(s => s.id === item.id);
  if (currentIdx === -1) return;

  const targetIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
  if (targetIdx < 0 || targetIdx >= siblings.length) return;

  const reordered = [...siblings];
  const [moved] = reordered.splice(currentIdx, 1);
  if (!moved) return;
  reordered.splice(targetIdx, 0, moved);

  await submitSiblingReorder(parentId, reordered.map(s => s.id));
};

const handleReorderDrop = async ({ source, target }: { source: NavigationTreeItem; target: NavigationTreeItem }) => {
  if (!canEdit.value) {
    toastError('You do not have permission to reorder navigation items.');
    return;
  }
  if (hasActiveItemSearch.value || isReordering.value) return;

  const sourceParent = source.parent ?? null;
  const targetParent = target.parent ?? null;

  if (sourceParent !== targetParent) {
    toastError('Items can only be reordered within the same parent level. Use Edit to change an item’s parent.');
    return;
  }

  const siblings = getSortedSiblings(sourceParent);
  const sourceIdx = siblings.findIndex(s => s.id === source.id);
  const targetIdx = siblings.findIndex(s => s.id === target.id);
  if (sourceIdx === -1 || targetIdx === -1 || sourceIdx === targetIdx) return;

  const reordered = [...siblings];
  const [moved] = reordered.splice(sourceIdx, 1);
  if (!moved) return;
  reordered.splice(targetIdx, 0, moved);

  await submitSiblingReorder(sourceParent, reordered.map(s => s.id));
};

// ---------------------------------------------------------------------------
// Quick Visibility Toggle (PATCH)
// ---------------------------------------------------------------------------
const handleToggleVisibility = async (item: NavigationTreeItem) => {
  if (!selectedMenuDetail.value || !canEdit.value) {
    toastError('You do not have permission to update navigation items.');
    return;
  }
  if (togglingVisibilityId.value === item.id) return;

  togglingVisibilityId.value = item.id;
  try {
    await cmsService.updateNavigationItem(selectedMenuDetail.value.id, item.id, {
      is_visible: !item.is_visible
    });
    toastSuccess(`"${item.label}" is now ${!item.is_visible ? 'visible' : 'hidden'}.`);
    await loadSelectedMenuDetail(selectedMenuDetail.value.id, { silent: true });
  } catch (err: any) {
    handleApiError(err, 'Failed to update item visibility.');
  } finally {
    togglingVisibilityId.value = null;
  }
};

// ---------------------------------------------------------------------------
// Create / Edit / Delete Navigation Item Modals
// ---------------------------------------------------------------------------
const isItemModalOpen = ref(false);
const isItemSubmitting = ref(false);
const isLoadingEditItem = ref(false);
const itemFormError = ref<string | null>(null);
const isPagePickerOpen = ref(false);

const itemForm = ref<ItemFormState>({
  label: '',
  parent: null,
  link_type: 'PAGE',
  page: null,
  external_url: '',
  is_visible: true,
  open_in_new_tab: false
});

const selectedPageSummary = computed(() => {
  if (!itemForm.value.page) return null;
  return resolvedPageCache.value[itemForm.value.page] || null;
});

const handleLinkTypeChange = async (nextType: NavigationLinkType) => {
  if (itemForm.value.link_type === nextType) return;
  itemForm.value.link_type = nextType;
  itemFormError.value = null;

  if (nextType === 'PAGE') {
    itemForm.value.external_url = '';
    isPagePickerOpen.value = true;
    await ensurePagesLoaded();
  } else {
    itemForm.value.page = null;
    isPagePickerOpen.value = false;
  }
};

const selectCmsPageOption = (page: CmsPage) => {
  const numId = Number(page.id);
  if (Number.isNaN(numId)) return;
  resolvedPageCache.value = {
    ...resolvedPageCache.value,
    [numId]: {
      id: numId,
      title: page.title,
      slug: page.slug
    }
  };
  itemForm.value.page = numId;
  isPagePickerOpen.value = false;
  itemFormError.value = null;
};

const clearSelectedCmsPage = async () => {
  itemForm.value.page = null;
  isPagePickerOpen.value = true;
  await ensurePagesLoaded();
};

const openCreateItemModal = async (parentId: number | null = null) => {
  if (!selectedMenuDetail.value) return;
  if (!canCreate.value) {
    toastError('You do not have permission to create navigation items.');
    return;
  }

  editingItem.value = null;
  itemFormError.value = null;
  pageSearchQuery.value = '';
  itemForm.value = {
    label: '',
    parent: parentId,
    link_type: 'PAGE',
    page: null,
    external_url: '',
    is_visible: true,
    open_in_new_tab: false
  };
  isPagePickerOpen.value = true;
  isItemModalOpen.value = true;
  await ensurePagesLoaded();
};

const openEditItemModal = async (item: NavigationTreeItem) => {
  if (!selectedMenuDetail.value) return;
  if (!canEdit.value) {
    toastError('You do not have permission to edit navigation items.');
    return;
  }

  editingItem.value = item;
  itemFormError.value = null;
  pageSearchQuery.value = '';
  itemForm.value = {
    label: item.label,
    parent: item.parent ?? null,
    link_type: item.link_type,
    page: item.link_type === 'PAGE' ? item.page : null,
    external_url: item.link_type === 'EXTERNAL' ? (item.external_url || '') : '',
    is_visible: item.is_visible,
    open_in_new_tab: item.open_in_new_tab
  };
  isPagePickerOpen.value = item.link_type === 'PAGE' && !item.page;
  isItemModalOpen.value = true;

  // Fetch authoritative item detail & assigned page label if needed
  isLoadingEditItem.value = true;
  try {
    const freshItem = await cmsService.getNavigationItem(selectedMenuDetail.value.id, item.id);
    editingItem.value = freshItem;
    itemForm.value = {
      label: freshItem.label,
      parent: freshItem.parent ?? null,
      link_type: freshItem.link_type,
      page: freshItem.link_type === 'PAGE' ? freshItem.page : null,
      external_url: freshItem.link_type === 'EXTERNAL' ? (freshItem.external_url || '') : '',
      is_visible: freshItem.is_visible,
      open_in_new_tab: freshItem.open_in_new_tab
    };
    if (freshItem.link_type === 'PAGE') {
      await ensurePagesLoaded();
      if (freshItem.page) {
        await resolveAssignedPageSummary(freshItem.page);
      } else {
        isPagePickerOpen.value = true;
      }
    }
  } catch (err: any) {
    toastError(extractErrorMessage(err, 'Failed to load navigation item details.'));
    isItemModalOpen.value = false;
    editingItem.value = null;
    isPagePickerOpen.value = false;
    pageSearchQuery.value = '';
  } finally {
    isLoadingEditItem.value = false;
  }
};

const closeItemModal = () => {
  if (isItemSubmitting.value) return;
  isItemModalOpen.value = false;
  editingItem.value = null;
  itemFormError.value = null;
  isPagePickerOpen.value = false;
  pageSearchQuery.value = '';
};

const validateItemForm = (): boolean => {
  if (!itemForm.value.label.trim()) {
    itemFormError.value = 'Item label is required.';
    return false;
  }

  if (itemForm.value.link_type === 'PAGE') {
    if (!itemForm.value.page || Number.isNaN(Number(itemForm.value.page))) {
      itemFormError.value = 'Please select a CMS page for this navigation item.';
      return false;
    }
  } else {
    const trimmedUrl = itemForm.value.external_url.trim();
    if (!trimmedUrl) {
      itemFormError.value = 'External URL is required.';
      return false;
    }
    if (!isValidNavigationTargetUrl(trimmedUrl)) {
      itemFormError.value = 'Enter an internal path starting with / (e.g. /blog/) or a valid http:// or https:// URL.';
      return false;
    }
  }

  itemFormError.value = null;
  return true;
};

const handleSubmitItem = async () => {
  if (isItemSubmitting.value || !selectedMenuDetail.value) return;

  const isEditMode = editingItem.value !== null;
  if (isEditMode && !canEdit.value) {
    toastError('You do not have permission to edit navigation items.');
    return;
  }
  if (!isEditMode && !canCreate.value) {
    toastError('You do not have permission to create navigation items.');
    return;
  }

  if (!validateItemForm()) return;

  const menuId = selectedMenuDetail.value.id;
  isItemSubmitting.value = true;
  itemFormError.value = null;

  try {
    if (isEditMode && editingItem.value) {
      const linkTypeChanged = editingItem.value.link_type !== itemForm.value.link_type;
      const payload: UpdateNavigationItemPayload =
        itemForm.value.link_type === 'PAGE'
          ? {
              label: itemForm.value.label.trim(),
              parent: itemForm.value.parent ?? null,
              link_type: 'PAGE',
              page: Number(itemForm.value.page),
              ...(linkTypeChanged ? { external_url: null } : {}),
              is_visible: itemForm.value.is_visible,
              open_in_new_tab: itemForm.value.open_in_new_tab
            }
          : {
              label: itemForm.value.label.trim(),
              parent: itemForm.value.parent ?? null,
              link_type: 'EXTERNAL',
              external_url: itemForm.value.external_url.trim(),
              ...(linkTypeChanged ? { page: null } : {}),
              is_visible: itemForm.value.is_visible,
              open_in_new_tab: itemForm.value.open_in_new_tab
            };

      const updated = await cmsService.updateNavigationItem(menuId, editingItem.value.id, payload);
      toastSuccess(`Navigation item "${updated.label}" updated.`);
    } else {
      const payload: CreateNavigationItemPayload =
        itemForm.value.link_type === 'PAGE'
          ? {
              label: itemForm.value.label.trim(),
              parent: itemForm.value.parent ?? null,
              link_type: 'PAGE',
              page: Number(itemForm.value.page),
              is_visible: itemForm.value.is_visible,
              open_in_new_tab: itemForm.value.open_in_new_tab
            }
          : {
              label: itemForm.value.label.trim(),
              parent: itemForm.value.parent ?? null,
              link_type: 'EXTERNAL',
              external_url: itemForm.value.external_url.trim(),
              is_visible: itemForm.value.is_visible,
              open_in_new_tab: itemForm.value.open_in_new_tab
            };

      const created = await cmsService.addNavigationItem(menuId, payload);
      toastSuccess(`Navigation item "${created.label}" added.`);

      if (created.parent && !expandedItemIds.value.includes(created.parent)) {
        expandedItemIds.value = [...expandedItemIds.value, created.parent];
      }
    }

    isItemModalOpen.value = false;
    editingItem.value = null;
    isPagePickerOpen.value = false;
    pageSearchQuery.value = '';
    await loadSelectedMenuDetail(menuId, { silent: true });
  } catch (err: any) {
    itemFormError.value = extractErrorMessage(
      err,
      `Failed to ${isEditMode ? 'update' : 'create'} navigation item.`
    );
  } finally {
    isItemSubmitting.value = false;
  }
};

// Delete Navigation Item Confirmation
const isDeleteItemModalOpen = ref(false);
const deletingItem = ref<NavigationTreeItem | null>(null);
const isDeletingItem = ref(false);

const openDeleteItemModal = (item: NavigationTreeItem) => {
  if (!canDelete.value) {
    toastError('You do not have permission to delete navigation items.');
    return;
  }
  deletingItem.value = item;
  isDeleteItemModalOpen.value = true;
};

const closeDeleteItemModal = () => {
  if (isDeletingItem.value) return;
  isDeleteItemModalOpen.value = false;
  deletingItem.value = null;
};

const handleDeleteItem = async () => {
  if (isDeletingItem.value || !selectedMenuDetail.value || !deletingItem.value) return;
  if (!canDelete.value) {
    toastError('You do not have permission to delete navigation items.');
    return;
  }

  const menuId = selectedMenuDetail.value.id;
  const target = deletingItem.value;
  isDeletingItem.value = true;

  try {
    await cmsService.deleteNavigationItem(menuId, target.id);
    toastSuccess(`Navigation item "${target.label}" deleted.`);
    isDeleteItemModalOpen.value = false;
    deletingItem.value = null;
    await loadSelectedMenuDetail(menuId, { silent: true });
  } catch (err: any) {
    toastError(extractErrorMessage(err, 'Failed to delete navigation item.'));
  } finally {
    isDeletingItem.value = false;
  }
};

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------
const refreshAll = async () => {
  await fetchMenus();
  if (selectedMenuId.value !== null) {
    await loadSelectedMenuDetail(selectedMenuId.value);
  }
};

onMounted(async () => {
  if (!canView.value) return;
  await fetchMenus();
  if (selectedMenuId.value !== null) {
    await loadSelectedMenuDetail(selectedMenuId.value, { autoExpandRoots: true });
  }
});
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-[20px] sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
          Navigation Menus
        </h1>
      </div>
    </template>

    <template #header-actions>
      <div class="flex items-center gap-2">
        <UiButton
          variant="outline"
          class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs"
          @click="refreshAll"
          :disabled="isLoading || isLoadingItems"
        >
          <RefreshCw :class="['w-3.5 h-3.5', (isLoading || isLoadingItems) && 'animate-spin']" />
          <span>Refresh</span>
        </UiButton>
        <UiButton
          v-if="canCreate"
          class="rounded-xl h-9 px-3.5 gap-1.5 shadow-md shadow-primary/10 bg-primary text-primary-foreground font-bold text-xs"
          @click="openCreateMenuModal"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>New Menu</span>
        </UiButton>
      </div>
    </template>

    <!-- Permission Denied State -->
    <div v-if="!canView" class="p-8 text-center bg-card border border-border rounded-2xl shadow-xs">
      <AlertCircle class="w-12 h-12 text-destructive mx-auto mb-3" />
      <h2 class="text-[20px] font-bold text-foreground mb-1">Access Restricted</h2>
      <p class="text-sm text-muted-foreground">
        You do not have the required <span class="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">manage_cms_navigation</span> permission to manage CMS navigation menus.
      </p>
    </div>

    <div v-else class="space-y-5 animate-in fade-in duration-500">
      <!-- Filter & Page Size Bar -->
      <NavigationMenuFilterBar
        v-model:search="searchQuery"
        v-model:status="statusFilter"
        v-model:items-per-page="itemsPerPage"
      />

      <!-- Fetch Error Banner -->
      <div v-if="fetchError" class="p-4 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center justify-between gap-4 text-destructive">
        <div class="flex items-center gap-3">
          <AlertCircle class="w-5 h-5 shrink-0" />
          <span class="text-xs font-medium">{{ fetchError }}</span>
        </div>
        <UiButton variant="outline" size="sm" class="h-8 text-xs border-destructive/30 shrink-0" @click="fetchMenus">
          Retry
        </UiButton>
      </div>

      <!-- Menus Table -->
      <NavigationMenusTable
        v-model:current-page="currentPage"
        :menus="paginatedMenus"
        :loading="isLoading"
        :selected-menu-id="selectedMenuId"
        :can-edit="canEdit"
        :can-delete="canDelete"
        :total-count="totalCount"
        :total-pages="totalPages"
        :items-per-page="itemsPerPage"
        @select="selectMenuById"
        @edit="openEditMenuModal"
        @delete="openDeleteMenuModal"
      />

      <!-- Selected Menu Prompt (when no menu is open) -->
      <div
        v-if="selectedMenuId === null"
        class="p-6 bg-card border border-dashed border-border rounded-2xl text-center space-y-2"
      >
        <ListTree class="w-8 h-8 text-muted-foreground/50 mx-auto" />
        <h2 class="text-[18px] font-bold text-foreground">Select a Menu to Manage Items</h2>
        <p class="text-xs text-muted-foreground max-w-md mx-auto">
          Click any navigation menu row or choose <span class="font-semibold text-foreground">Manage</span> to organize nested items, link CMS pages or external URLs, and reorder siblings.
        </p>
      </div>

      <!-- Selected Menu Navigation Items Management Workspace -->
      <NavigationItemsWorkspace
        v-else
        v-model:item-search="itemSearchQuery"
        :selected-menu-id="selectedMenuId"
        :selected-menu-detail="selectedMenuDetail"
        :item-count="flatMenuItems.length"
        :all-parent-item-ids="allParentItemIds"
        :expanded-item-ids="expandedItemIds"
        :is-loading-items="isLoadingItems"
        :items-error="itemsError"
        :is-reordering="isReordering"
        :has-active-item-search="hasActiveItemSearch"
        :visible-navigation-tree="visibleNavigationTree"
        :page-lookup="pageLookup"
        :toggling-visibility-id="togglingVisibilityId"
        :can-create="canCreate"
        :can-edit="canEdit"
        :can-delete="canDelete"
        @expand-all="expandAllItems"
        @collapse-all="collapseAllItems"
        @reload="selectedMenuId !== null && loadSelectedMenuDetail(selectedMenuId)"
        @retry="selectedMenuId !== null && loadSelectedMenuDetail(selectedMenuId, { autoExpandRoots: true })"
        @add-item="openCreateItemModal"
        @close="clearSelectedMenu"
        @toggle-expand="toggleExpandItem"
        @edit="openEditItemModal"
        @delete="openDeleteItemModal"
        @toggle-visibility="handleToggleVisibility"
        @move-sibling="handleMoveSibling"
        @reorder-drop="handleReorderDrop"
      />
    </div>

    <NavigationMenuFormModal
      v-model:form="menuForm"
      :is-open="modalState.isCreate.value || modalState.isEdit.value"
      :is-edit="modalState.isEdit.value"
      :is-resolving="modalState.isResolving.value"
      :entity="modalMenuEntity"
      :is-submitting="isMenuSubmitting"
      :error="menuFormError"
      @close="modalState.closeModal()"
      @submit="handleSubmitMenu"
      @name-input="handleMenuNameInput"
      @key-input="handleMenuKeyInput"
    />

    <NavigationMenuDeleteModal
      :is-open="modalState.isDelete.value"
      :menu="modalMenuEntity"
      :is-deleting="isDeletingMenu"
      @close="modalState.closeModal()"
      @confirm="handleDeleteMenu"
    />

    <NavigationItemFormModal
      v-model:form="itemForm"
      v-model:page-picker-open="isPagePickerOpen"
      v-model:page-search="pageSearchQuery"
      :is-open="isItemModalOpen"
      :is-editing="editingItem !== null"
      :subtitle="selectedMenuDetail ? `Menu: ${selectedMenuDetail.name} (${selectedMenuDetail.key})` : ''"
      :is-loading="isLoadingEditItem"
      :is-submitting="isItemSubmitting"
      :error="itemFormError"
      :parent-options="availableParentOptions"
      :selected-page-summary="selectedPageSummary"
      :pages="pagePagination.items.value"
      :pages-loading="pagePagination.isLoading.value"
      :pages-error="pagePagination.error.value"
      :pages-has-more="pagePagination.hasMore.value"
      :pages-fetching-next="pagePagination.isFetchingNextPage.value"
      @close="closeItemModal"
      @submit="handleSubmitItem"
      @link-type-change="handleLinkTypeChange"
      @select-page="selectCmsPageOption"
      @clear-page="clearSelectedCmsPage"
      @ensure-pages="ensurePagesLoaded"
      @retry-pages="pagePagination.fetchFirstPage()"
      @load-more-pages="pagePagination.loadNextPage()"
    />

    <NavigationItemDeleteModal
      :is-open="isDeleteItemModalOpen"
      :item="deletingItem"
      :page-lookup="pageLookup"
      :is-deleting="isDeletingItem"
      @close="closeDeleteItemModal"
      @confirm="handleDeleteItem"
    />
  </NuxtLayout>
</template>
