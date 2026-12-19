// File: /composables/useCategoryPermissions.ts
import { computed } from 'vue';
import { useAdminPermissions } from './useAdminPermissions';
import type { Category } from '@/types';

// Shared by every category view (List/Grid in pages/admin/categories/index.vue
// and the drill-down view) so the permission strings live in exactly one place.
export const useCategoryPermissions = () => {
  const { hasPermission } = useAdminPermissions();

  const canViewCategory = computed(() => hasPermission(['store.view_category', 'view_category', 'categories.view_category', 'category_api.view_category']));
  const canCreateCategory = computed(() => hasPermission(['store.add_category', 'add_category', 'categories.add_category', 'category_api.add_category']));
  const canEditCategory = computed(() => hasPermission(['store.change_category', 'change_category', 'categories.change_category', 'category_api.change_category']));
  const canDeleteCategory = computed(() => hasPermission(['store.delete_category', 'delete_category', 'categories.delete_category', 'category_api.delete_category']));

  const canMarkCategoryAsMenu = computed(() => hasPermission('category_api.mark_category_as_menu'));
  const canRemoveCategoryFromMenu = computed(() => hasPermission('category_api.remove_category_from_menu'));

  const canToggleCategoryMenu = (cat: Category): boolean => {
    const isCurrentlyMenu = cat.show_in_menu === true || cat.is_menu === true;
    return isCurrentlyMenu ? canRemoveCategoryFromMenu.value : canMarkCategoryAsMenu.value;
  };

  const canMarkCategoryAsFeatured = computed(() => hasPermission(['category_api.mark_category_as_featured', 'mark_category_as_featured', 'store.change_category', 'change_category', 'category_api.change_category']));
  const canRemoveCategoryFromFeatured = computed(() => hasPermission(['category_api.remove_category_from_featured', 'remove_category_from_featured', 'store.change_category', 'change_category', 'category_api.change_category']));

  const canToggleCategoryFeatured = (cat: Category): boolean => {
    const isFeatured = cat.is_featured === true;
    return isFeatured ? canRemoveCategoryFromFeatured.value : canMarkCategoryAsFeatured.value;
  };

  return {
    canViewCategory,
    canCreateCategory,
    canEditCategory,
    canDeleteCategory,
    canMarkCategoryAsMenu,
    canRemoveCategoryFromMenu,
    canToggleCategoryMenu,
    canMarkCategoryAsFeatured,
    canRemoveCategoryFromFeatured,
    canToggleCategoryFeatured,
  };
};
