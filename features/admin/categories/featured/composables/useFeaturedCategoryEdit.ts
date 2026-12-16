// File: /features/admin/categories/featured/composables/useFeaturedCategoryEdit.ts
import { ref } from 'vue';
import { validateFeaturedCategoryIcon } from '@/utils/imageValidation';
import { toastSuccess, extractErrorMessage } from '@/composables/useToast';
import type { FeaturedCategory } from '@/types';

export interface FeaturedEditForm {
  name: string;
  slug: string;
  description: string;
  short_description_title: string;
  short_description: string;
}

interface FeaturedEditService {
  updateCategory: (id: string, payload: FeaturedEditForm) => Promise<unknown>;
  uploadFeaturedCategoryIcon: (id: string, file: File) => Promise<unknown>;
}

// State and submit logic of the edit-category modal on the featured page.
// `onSaved` runs after a successful save (the page reloads its list there).
export function useFeaturedCategoryEdit(
  categoryService: FeaturedEditService,
  onSaved: () => Promise<void>
) {
  const isEditModalOpen = ref(false);
  const editCategoryData = ref<FeaturedCategory | null>(null);
  const editForm = ref<FeaturedEditForm>({
    name: '',
    slug: '',
    description: '',
    short_description_title: '',
    short_description: ''
  });
  const editFormError = ref<string | null>(null);
  const isEditSubmitting = ref(false);
  const selectedIconFile = ref<File | null>(null);
  const iconPreviewUrl = ref<string | null>(null);

  const triggerEditModal = (cat: FeaturedCategory) => {
    editCategoryData.value = cat;
    editForm.value = {
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      short_description_title: cat.short_description_title || '',
      short_description: cat.short_description || ''
    };
    editFormError.value = null;
    selectedIconFile.value = null;
    iconPreviewUrl.value = cat.featured_icon || null;
    isEditModalOpen.value = true;
  };

  const closeEditModal = () => {
    isEditModalOpen.value = false;
    editCategoryData.value = null;
  };

  const handleIconFileSelect = async (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (!target.files || !target.files[0]) return;
    const file = target.files[0];
    const validation = await validateFeaturedCategoryIcon(file);
    if (!validation.valid) {
      editFormError.value = validation.error || 'Invalid icon file.';
      return;
    }
    editFormError.value = null;
    selectedIconFile.value = file;
    if (iconPreviewUrl.value && iconPreviewUrl.value.startsWith('blob:')) {
      URL.revokeObjectURL(iconPreviewUrl.value);
    }
    iconPreviewUrl.value = URL.createObjectURL(file);
  };

  const handleSaveEditCategory = async () => {
    if (!editCategoryData.value) return;
    if (!editForm.value.name.trim()) {
      editFormError.value = 'Category name is required.';
      return;
    }
    if (!editForm.value.slug.trim()) {
      editFormError.value = 'Category slug is required.';
      return;
    }

    isEditSubmitting.value = true;
    editFormError.value = null;

    try {
      const catId = String(editCategoryData.value.id);
      await categoryService.updateCategory(catId, {
        name: editForm.value.name,
        slug: editForm.value.slug,
        description: editForm.value.description,
        short_description_title: editForm.value.short_description_title,
        short_description: editForm.value.short_description
      });

      if (selectedIconFile.value) {
        await categoryService.uploadFeaturedCategoryIcon(catId, selectedIconFile.value);
      }

      toastSuccess(`Category "${editForm.value.name}" updated successfully.`);
      isEditModalOpen.value = false;
      await onSaved();
    } catch (err: any) {
      editFormError.value = extractErrorMessage(err, 'Failed to update category.');
    } finally {
      isEditSubmitting.value = false;
    }
  };

  return {
    isEditModalOpen,
    editCategoryData,
    editForm,
    editFormError,
    isEditSubmitting,
    iconPreviewUrl,
    triggerEditModal,
    closeEditModal,
    handleIconFileSelect,
    handleSaveEditCategory
  };
}
