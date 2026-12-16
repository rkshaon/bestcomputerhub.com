// File: /features/admin/brands/composables/useBrandLogoUpload.ts
import { ref, type Ref } from 'vue';

const MAX_LOGO_BYTES = 5 * 1024 * 1024;

/**
 * Logo file state for the brand form: the selected file, its preview URL
 * (a blob URL, or the saved logo URL when editing) and the dropzone state.
 * Validation messages are written to the shared `formError`.
 */
export function useBrandLogoUpload(formError: Ref<string | null>) {
  const selectedLogoFile = ref<File | null>(null);
  const logoPreviewUrl = ref<string | null>(null);
  const isLogoDragActive = ref(false);

  const setLogoFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      formError.value = 'Selected file must be an image (PNG, JPG, WEBP, SVG, etc.).';
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      formError.value = 'Logo image file size must not exceed 5MB.';
      return;
    }
    formError.value = null;
    selectedLogoFile.value = file;
    if (logoPreviewUrl.value && logoPreviewUrl.value.startsWith('blob:')) {
      URL.revokeObjectURL(logoPreviewUrl.value);
    }
    logoPreviewUrl.value = URL.createObjectURL(file);
  };

  const handleLogoFileSelect = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files[0]) {
      setLogoFile(target.files[0]);
    }
  };

  const handleLogoDrop = (event: DragEvent) => {
    isLogoDragActive.value = false;
    if (event.dataTransfer?.files && event.dataTransfer.files[0]) {
      setLogoFile(event.dataTransfer.files[0]);
    }
  };

  const removeSelectedLogo = () => {
    selectedLogoFile.value = null;
    if (logoPreviewUrl.value && logoPreviewUrl.value.startsWith('blob:')) {
      URL.revokeObjectURL(logoPreviewUrl.value);
    }
    logoPreviewUrl.value = null;
  };

  return {
    selectedLogoFile,
    logoPreviewUrl,
    isLogoDragActive,
    handleLogoFileSelect,
    handleLogoDrop,
    removeSelectedLogo
  };
}
