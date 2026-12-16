<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useProductService } from '@/composables/useProductService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useProductImageReplace } from '@/composables/useProductImageReplace';
import { useProductImageMetadata } from '@/composables/useProductImageMetadata';
import { useProductImageSelection } from '@/composables/useProductImageSelection';
import { useProductImageOptimize } from '@/composables/useProductImageOptimize';
import { useProductImageProductNames } from '@/composables/useProductImageProductNames';
import { toastError, toastSuccess, handleApiError } from '@/composables/useToast';
import { useRoute, useRouter } from 'vue-router';
import { isHighResolutionProductImage } from '@/utils/productImage';
import ProductImageCropModal from '@/components/admin/ProductImageCropModal.vue';
import ProductDetailsModal from '@/components/admin/ProductDetailsModal.vue';
import ProductImageStatCards from '@/features/admin/product-images/components/ProductImageStatCards.vue';
import ProductImageFilterBar from '@/features/admin/product-images/components/ProductImageFilterBar.vue';
import ProductImageActiveFilters from '@/features/admin/product-images/components/ProductImageActiveFilters.vue';
import ProductImageGrid from '@/features/admin/product-images/components/ProductImageGrid.vue';
import ProductImageTable from '@/features/admin/product-images/components/ProductImageTable.vue';
import { AlertCircle, RefreshCw, Sparkles } from 'lucide-vue-next';
import UiPagination from '@/components/ui/UiPagination.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';
import type { ProductImage, Product, ProductImageSummaryResponse } from '@/types';

definePageMeta({
  layout: false
});

const productService = useProductService();
const { hasPermission } = useAdminPermissions();

const route = useRoute();
const router = useRouter();

const viewMode = ref<'grid' | 'list'>(route.query.view === 'grid' ? 'grid' : 'list');
const currentPage = ref(route.query.page ? parseInt(String(route.query.page)) || 1 : 1);
const itemsPerPage = ref(route.query.pageSize ? parseInt(String(route.query.pageSize)) || 10 : 10);

// Product multi-select filter state
const parseProductsFromQuery = (queryVal: any): string[] => {
  if (!queryVal) return [];
  if (Array.isArray(queryVal)) {
    return queryVal
      .map(String)
      .flatMap(v => v.split(','))
      .map(s => s.trim())
      .filter(Boolean);
  }
  return String(queryVal)
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
};

const selectedProductIds = ref<string[]>(parseProductsFromQuery(route.query.products));
const isHighResolutionFilter = ref(route.query.is_high_resolution === 'true');
const isRatioMismatchFilter = ref(route.query.is_ratio_mismatch === 'true');

const hasActiveFilters = computed(() => {
  return selectedProductIds.value.length > 0 || isHighResolutionFilter.value || isRatioMismatchFilter.value;
});

const handleSelectAllImages = () => {
  isHighResolutionFilter.value = false;
  isRatioMismatchFilter.value = false;
};

const handleToggleHighResolution = () => {
  isHighResolutionFilter.value = !isHighResolutionFilter.value;
};

const handleToggleRatioMismatch = () => {
  isRatioMismatchFilter.value = !isRatioMismatchFilter.value;
};

const clearAllFilters = () => {
  selectedProductIds.value = [];
  isHighResolutionFilter.value = false;
  isRatioMismatchFilter.value = false;
};

const productsParam = computed(() => {
  return selectedProductIds.value.length > 0 ? selectedProductIds.value.join(',') : undefined;
});

const { registerProducts, getSelectedProductName } = useProductImageProductNames(selectedProductIds);

const removeProductSelection = (id: string) => {
  const index = selectedProductIds.value.indexOf(id);
  if (index > -1) {
    selectedProductIds.value.splice(index, 1);
  }
};

onMounted(async () => {
  await Promise.all([fetchImages(), fetchProductImageSummary()]);
});

const modalState = useAdminModalState<ProductImage>({
  modalParam: 'modal',
  idParam: 'id',
  getItems: async (id) => {
    const idStr = String(id);
    const found = images.value.find((img) => String(img.id) === idStr);
    if (found) return found;

    try {
      const singleImg = await productService.getProductImageDetail(id);
      if (singleImg) return singleImg;
    } catch {
      // Fallthrough to null
    }
    return null;
  },
  onResolveError: (id) => {
    toastError(`Product image #${id} could not be resolved.`);
    modalState.closeModal({ replace: true });
  }
});

const isCropModalOpen = computed(() => modalState.isOpen.value && modalState.activeMode.value === 'crop');
const selectedImageToCrop = computed(() => modalState.activeEntity.value);

const openCropModal = (item: ProductImage) => {
  modalState.openModal('crop', item.id);
};

const closeCropModal = () => {
  modalState.closeModal();
};

const refreshAfterImageReplacement = async (updatedItem: ProductImage, previousItem?: ProductImage | null) => {
  const existingRow = updatedItem?.id !== undefined && updatedItem?.id !== null
    ? images.value.find((img) => String(img.id) === String(updatedItem.id))
    : null;
  const oldImageUrl = previousItem?.image || existingRow?.image || selectedImageToCrop.value?.image;

  if (oldImageUrl) {
    delete imageMetadataCache[oldImageUrl];
  }
  if (updatedItem?.image) {
    delete imageMetadataCache[updatedItem.image];
    fetchImageMetadata(updatedItem.image);
  }
  await Promise.all([fetchImages(), fetchProductImageSummary()]);
};

const handleImageReplaced = async (updatedItem: ProductImage) => {
  await refreshAfterImageReplacement(updatedItem, selectedImageToCrop.value);
  await modalState.closeModal();
};

const {
  canReplaceImage: canReplaceProductImage,
  isReplacingImage,
  replacingImageId,
  replaceFileInput,
  triggerReplaceImage,
  onReplaceFileChange
} = useProductImageReplace({
  onSuccess: refreshAfterImageReplacement
});

const images = ref<ProductImage[]>([]);

const { imageMetadataCache, fetchImageMetadata } = useProductImageMetadata(images);

const isHighResolutionImage = (imageUrl?: string | null): boolean => isHighResolutionProductImage(imageMetadataCache, imageUrl);

const totalItems = ref(0);
const isFetching = ref(false);
const errorMsg = ref<string | null>(null);

// Product images summary state
const summaryData = ref<ProductImageSummaryResponse>({
  total_products: 0,
  total_product_images: 0,
  high_resolution_images: 0,
  ratio_mismatch_images: 0
});
const isSummaryLoading = ref(false);

const canViewSummary = computed(() => hasPermission('product_api.view_productimage'));
const canChangeProductImages = computed(() => hasPermission(['product_api.change_productimage', 'change_productimage']));
const isRecalculating = ref(false);

const handleRecalculateResolutions = async () => {
  if (isRecalculating.value) return;
  isRecalculating.value = true;
  try {
    const res = await productService.recalculateImageResolutions();
    const count = res?.recalculated ?? res?.count ?? 0;
    toastSuccess(res?.message || `Successfully recalculated resolutions for product images${count ? ` (${count})` : ''}.`);
    await Promise.all([fetchImages(), fetchProductImageSummary()]);
  } catch (err: any) {
    handleApiError(err, 'Failed to recalculate product image resolutions.');
  } finally {
    isRecalculating.value = false;
  }
};

const fetchProductImageSummary = async () => {
  if (!canViewSummary.value) return;
  isSummaryLoading.value = true;
  try {
    const res = await productService.getProductImageSummary();
    if (res) {
      summaryData.value = {
        total_products: Number(res.total_products || 0),
        total_product_images: Number(res.total_product_images || 0),
        high_resolution_images: Number(res.high_resolution_images || 0),
        ratio_mismatch_images: Number(res.ratio_mismatch_images || 0)
      };
    }
  } catch (err: any) {
    console.warn('Product images summary indexing latency:', err?.message || err);
  } finally {
    isSummaryLoading.value = false;
  }
};

const handleRefresh = async () => {
  await Promise.all([fetchImages(), fetchProductImageSummary()]);
};


const {
  selectedImageIds,
  toggleImageSelection,
  selectAllEligibleHighResImages,
  isAllPageSelected,
  isSomePageSelected,
  toggleSelectAllPage,
  clearImageSelection,
  eligibleSelectedImageIds
} = useProductImageSelection(images, isHighResolutionImage);

const { optimizingId, isBulkOptimizing, handleOptimizeImage, handleBulkOptimize } = useProductImageOptimize({
  images,
  selectedImageIds,
  eligibleSelectedImageIds,
  imageMetadataCache,
  fetchImageMetadata,
  refresh: () => Promise.all([fetchImages(), fetchProductImageSummary()])
});

const productDetailsModalState = useAdminModalState<Product>({
  modalParam: 'product_modal',
  idParam: 'product_id',
  getItems: async (id) => {
    return await productService.getProductDetails(String(id));
  },
  onResolveError: (id) => {
    toastError(`Product #${id} could not be resolved.`);
    productDetailsModalState.closeModal({ replace: true });
  }
});

const viewingProduct = computed(() => productDetailsModalState.activeEntity.value);
const canEditProductInImages = computed(() => hasPermission(['product_api.change_product', 'change_product']));

const openProductDetailsModal = (productId: string | number) => {
  if (productId === undefined || productId === null || productId === '') return;
  productDetailsModalState.openView(productId);
};


const fetchImages = async () => {
  isFetching.value = true;
  errorMsg.value = null;
  try {
    const res = await productService.getAllProductImages(
      currentPage.value,
      itemsPerPage.value,
      productsParam.value,
      {
        is_high_resolution: isHighResolutionFilter.value,
        is_ratio_mismatch: isRatioMismatchFilter.value
      }
    );
    if (res && Array.isArray(res.results)) {
      images.value = res.results;
      totalItems.value = res.count || 0;
    } else {
      images.value = [];
      totalItems.value = 0;
    }
  } catch (err: any) {
    errorMsg.value = err.message || 'Failed to load product images.';
    images.value = [];
    totalItems.value = 0;
  } finally {
    isFetching.value = false;
  }
};

// Sync URL and fetch on state change
const updateRouteAndFetch = () => {
  router.replace({
    query: {
      ...route.query,
      view: viewMode.value === 'grid' ? 'grid' : undefined,
      page: currentPage.value > 1 ? currentPage.value : undefined,
      pageSize: itemsPerPage.value !== 10 ? itemsPerPage.value : undefined,
      products: productsParam.value,
      is_high_resolution: isHighResolutionFilter.value ? 'true' : undefined,
      is_ratio_mismatch: isRatioMismatchFilter.value ? 'true' : undefined
    }
  });
  fetchImages();
};

watch(currentPage, () => {
  updateRouteAndFetch();
});

watch([itemsPerPage, productsParam, isHighResolutionFilter, isRatioMismatchFilter], () => {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  } else {
    updateRouteAndFetch();
  }
});

watch(viewMode, async (newMode) => {
  const query: Record<string, any> = { ...route.query };
  if (newMode === 'grid') {
    query.view = 'grid';
    delete query.page;
    delete query.pageSize;
  } else {
    delete query.view;
    if (currentPage.value > 1) query.page = currentPage.value;
    if (itemsPerPage.value !== 10) query.pageSize = itemsPerPage.value;
  }
  router.replace({ query });
  await fetchImages();
});


const totalPages = computed(() => Math.ceil(totalItems.value / itemsPerPage.value) || 1);
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-xl font-display font-extrabold tracking-tight text-foreground">
          Product Images
        </h1>
      </div>
    </template>

    <template #header-actions>
      <AdminHeaderActions>
        <AdminHeaderButton :icon="Sparkles" title="Select all high-resolution images on this page" @click="selectAllEligibleHighResImages">Select High-Res</AdminHeaderButton>
        <AdminHeaderButton v-if="selectedImageIds.length > 0" variant="danger-outline" @click="clearImageSelection">Clear ({{ selectedImageIds.length }})</AdminHeaderButton>
        <AdminHeaderButton
          v-if="canChangeProductImages"
          :icon="RefreshCw"
          :loading="isRecalculating"
          :disabled="isRecalculating || isFetching"
          title="Recalculate resolution and metadata for all product images"
          @click="handleRecalculateResolutions"
        >Recalculate Resolutions</AdminHeaderButton>
        <AdminRefreshButton :loading="isFetching || isSummaryLoading" @click="handleRefresh" />
        <AdminHeaderButton
          v-if="eligibleSelectedImageIds.length > 0"
          variant="primary"
          :icon="Sparkles"
          :loading="isBulkOptimizing"
          :disabled="isBulkOptimizing"
          @click="handleBulkOptimize"
        >Bulk Optimize ({{ eligibleSelectedImageIds.length }})</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <!-- Active Analytics row -->
      <ProductImageStatCards
        v-if="canViewSummary"
        :summary="summaryData"
        :is-high-resolution-filter="isHighResolutionFilter"
        :is-ratio-mismatch-filter="isRatioMismatchFilter"
        @select-all="handleSelectAllImages"
        @toggle-high-resolution="handleToggleHighResolution"
        @toggle-ratio-mismatch="handleToggleRatioMismatch"
      />

      <div class="bg-card border border-border rounded-xl shadow-xs overflow-hidden flex flex-col">
        <ProductImageFilterBar
          v-model:view-mode="viewMode"
          v-model:selected-product-ids="selectedProductIds"
          v-model:is-high-resolution-filter="isHighResolutionFilter"
          v-model:is-ratio-mismatch-filter="isRatioMismatchFilter"
          v-model:items-per-page="itemsPerPage"
          :is-all-page-selected="isAllPageSelected"
          :is-some-page-selected="isSomePageSelected"
          :get-product-name="getSelectedProductName"
          @toggle-select-all="toggleSelectAllPage"
          @products-loaded="registerProducts"
        />

        <ProductImageActiveFilters
          v-if="hasActiveFilters"
          :selected-product-ids="selectedProductIds"
          :is-high-resolution-filter="isHighResolutionFilter"
          :is-ratio-mismatch-filter="isRatioMismatchFilter"
          :get-product-name="getSelectedProductName"
          @remove-product="removeProductSelection"
          @clear-high-resolution="isHighResolutionFilter = false"
          @clear-ratio-mismatch="isRatioMismatchFilter = false"
          @clear-all="clearAllFilters"
        />

        <div v-if="errorMsg" class="p-4 border-b border-border bg-destructive/10 text-destructive flex items-center gap-2 text-sm font-medium">
          <AlertCircle class="w-4 h-4" />
          {{ errorMsg }}
        </div>

        <ProductImageGrid
          v-if="viewMode === 'grid'"
          :images="images"
          :is-fetching="isFetching"
          :items-per-page="itemsPerPage"
          :has-active-filters="hasActiveFilters"
          :selected-image-ids="selectedImageIds"
          :optimizing-id="optimizingId"
          :image-metadata-cache="imageMetadataCache"
          @clear-filters="clearAllFilters"
          @toggle-selection="toggleImageSelection"
          @view-product="openProductDetailsModal"
          @optimize="handleOptimizeImage"
          @crop="openCropModal"
        />

        <ProductImageTable
          v-else
          :images="images"
          :is-fetching="isFetching"
          :has-active-filters="hasActiveFilters"
          :selected-image-ids="selectedImageIds"
          :is-all-page-selected="isAllPageSelected"
          :is-some-page-selected="isSomePageSelected"
          :optimizing-id="optimizingId"
          :image-metadata-cache="imageMetadataCache"
          :can-replace-product-image="canReplaceProductImage"
          :is-replacing-image="isReplacingImage"
          :replacing-image-id="replacingImageId"
          @toggle-select-all="toggleSelectAllPage"
          @toggle-selection="toggleImageSelection"
          @view-product="openProductDetailsModal"
          @optimize="handleOptimizeImage"
          @crop="openCropModal"
          @replace="triggerReplaceImage"
        />

        <UiPagination
          v-model:current-page="currentPage"
          :total-pages="totalPages"
          :total-count="totalItems"
          :items-per-page="itemsPerPage"
          item-label="images"
        />
      </div>
    </div>

    <!-- Hidden input for direct image replacement -->
    <input
      type="file"
      ref="replaceFileInput"
      accept="image/jpeg,image/png,image/webp,image/gif"
      class="hidden"
      @change="onReplaceFileChange"
    />

    <!-- Product Details Modal (Reused) -->
    <ProductDetailsModal
      :is-open="productDetailsModalState.isView.value"
      :is-resolving="productDetailsModalState.isResolving.value"
      :product="viewingProduct"
      :can-edit="canEditProductInImages"
      @close="productDetailsModalState.closeModal"
      @edit="(id) => {
        productDetailsModalState.closeModal();
        router.push({ path: '/admin/products', query: { modal: 'edit', id: String(id) } });
      }"
    />

    <!-- Product Image Crop Modal -->
    <ProductImageCropModal
      :is-open="isCropModalOpen"
      :image-item="selectedImageToCrop"
      @close="closeCropModal"
      @success="handleImageReplaced"
    />
  </NuxtLayout>
</template>
