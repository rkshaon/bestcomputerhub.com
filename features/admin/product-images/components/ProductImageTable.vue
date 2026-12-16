<script setup lang="ts">
import { Image as ImageIcon, Star, AlertCircle, Loader2, Crop, Sparkles, RefreshCw } from 'lucide-vue-next';
import UiTable from '@/components/ui/UiTable.vue';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiButton from '@/components/ui/Button.vue';
import {
  formatProductImageDate as formatDate,
  formatProductImageSize as formatSize,
  getProductImageProductId as getProductId,
  getProductImageProductName as getProductName,
  isHighResolutionProductImage,
  isNonSquareProductImage
} from '@/utils/productImage';
import type { ProductImageMetadataCache } from '@/utils/productImage';
import type { ProductImage } from '@/types';

const props = defineProps<{
  images: ProductImage[];
  isFetching: boolean;
  hasActiveFilters: boolean;
  selectedImageIds: (string | number)[];
  isAllPageSelected: boolean;
  isSomePageSelected: boolean;
  optimizingId: string | number | null;
  imageMetadataCache: ProductImageMetadataCache;
  canReplaceProductImage: boolean;
  isReplacingImage: boolean;
  replacingImageId: string | number | null;
}>();

const emit = defineEmits<{
  (e: 'toggle-select-all'): void;
  (e: 'toggle-selection', id: string | number): void;
  (e: 'view-product', productId: string | number): void;
  (e: 'optimize', image: ProductImage): void;
  (e: 'crop', image: ProductImage): void;
  (e: 'replace', image: ProductImage): void;
}>();

const tableColumns: UiTableColumn<ProductImage>[] = [
  { key: 'select', label: '', width: '40px', headerClass: 'px-2 py-3 text-center', cellClass: 'px-2 py-2.5 text-center' },
  { key: 'image', label: 'Image', width: '80px', headerClass: 'px-4 py-3 text-center', cellClass: 'px-4 py-2.5 text-center' },
  { key: 'product', label: 'Product', wrap: true, headerClass: 'px-4 py-3 min-w-[220px] max-w-[320px]', cellClass: 'px-4 py-2.5 min-w-[220px] max-w-[320px]' },
  { key: 'alt_text', label: 'Alt Text', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'resolution', label: 'Resolution', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'size', label: 'Size', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'display_order', label: 'Order', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'is_default', label: 'Default', headerClass: 'px-4 py-3 text-center', cellClass: 'px-4 py-2.5 text-center' },
  { key: 'created_at', label: 'Created At', headerClass: 'px-4 py-3', cellClass: 'px-4 py-2.5' },
  { key: 'actions', label: 'Actions', headerClass: 'px-4 py-3 text-right', cellClass: 'px-4 py-2.5 text-right' }
];

const isNonSquareImage = (imageUrl?: string | null) => isNonSquareProductImage(props.imageMetadataCache, imageUrl);
const isHighResolutionImage = (imageUrl?: string | null) => isHighResolutionProductImage(props.imageMetadataCache, imageUrl);
const isImageSelected = (id: string | number) => props.selectedImageIds.includes(id);
const toggleImageSelection = (id: string | number) => emit('toggle-selection', id);
const toggleSelectAllPage = () => emit('toggle-select-all');
const openProductDetailsModal = (productId: string | number) => emit('view-product', productId);
const handleOptimizeImage = (img: ProductImage) => emit('optimize', img);
const openCropModal = (img: ProductImage) => emit('crop', img);
const triggerReplaceImage = (img: ProductImage) => emit('replace', img);
</script>

<template>
  <UiTable
    :columns="tableColumns"
    :data="images"
    :loading="isFetching"
    :row-class="(item) => isNonSquareImage(item.image) ? 'bg-destructive/10 text-destructive-foreground hover:bg-destructive/15' : ''"
    :empty-title="hasActiveFilters ? 'No Matching Images Found' : 'No Product Images Found'"
    :empty-description="hasActiveFilters ? 'No images match the current filter criteria. Try adjusting or clearing your active filters.' : 'There are currently no product images in the global registry.'"
    empty-icon="ImageIcon"
  >
    <template #header(select)>
      <div class="flex items-center justify-center">
        <input
          type="checkbox"
          :checked="isAllPageSelected"
          :indeterminate="isSomePageSelected"
          @change="toggleSelectAllPage"
          class="w-4 h-4 rounded border-border text-primary focus:ring-ring cursor-pointer bg-background shadow-xs"
          title="Select all images on this page"
          aria-label="Select all images on this page"
        />
      </div>
    </template>

    <template #cell(select)="{ item }">
      <input
        type="checkbox"
        :checked="isImageSelected(item.id!)"
        @change="toggleImageSelection(item.id!)"
        class="w-4 h-4 rounded border-border text-primary focus:ring-ring cursor-pointer"
        title="Select image for bulk optimization"
      />
    </template>

    <template #cell(image)="{ item }">
      <div class="w-12 h-12 bg-muted/30 border border-border rounded flex items-center justify-center p-1 mx-auto overflow-hidden">
        <img v-if="item.image" :src="item.image" :alt="item.alt_text || 'Product image'" class="w-full h-full object-contain" />
        <ImageIcon v-else class="w-4 h-4 text-muted-foreground" />
      </div>
    </template>
    
    <template #cell(product)="{ item }">
      <button
        v-if="getProductId(item) !== null"
        type="button"
        @click.stop="openProductDetailsModal(getProductId(item)!)"
        class="text-xs font-bold text-foreground hover:text-primary hover:underline text-left whitespace-normal break-words leading-snug block cursor-pointer transition-colors relative z-10"
        :title="getProductName(item)"
      >
        {{ getProductName(item) }}
      </button>
      <span v-else class="text-xs font-medium text-muted-foreground whitespace-normal break-words leading-snug block">
        {{ getProductName(item) }}
      </span>
    </template>

    <template #cell(alt_text)="{ item }">
      <span class="text-xs text-muted-foreground truncate max-w-[180px] block" :title="item.alt_text">
        {{ item.alt_text || '—' }}
      </span>
    </template>

    <template #cell(resolution)="{ item }">
      <div class="flex flex-col">
        <span class="text-xs font-mono text-muted-foreground whitespace-nowrap inline-flex items-center gap-1">
          <template v-if="item.image && imageMetadataCache[item.image]?.loaded">
            <template v-if="imageMetadataCache[item.image]?.width">
              <span>{{ imageMetadataCache[item.image]?.width }} &times; {{ imageMetadataCache[item.image]?.height }} px</span>
              <AlertCircle
                v-if="isHighResolutionImage(item.image)"
                class="w-3.5 h-3.5 text-amber-500 inline-block shrink-0 cursor-help"
                title="Please keep the image height and width below or equal to 500 pixels."
              />
            </template>
            <template v-else>—</template>
          </template>
          <Loader2 v-else-if="item.image && imageMetadataCache[item.image]?.loading" class="w-3 h-3 animate-spin text-muted-foreground" />
          <template v-else>—</template>
        </span>

        <!-- Always-visible Resolution Warning Message for Table List View -->
        <div v-if="isHighResolutionImage(item.image)" class="mt-1.5 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10px] leading-snug max-w-[240px]">
          <p class="font-bold flex items-center gap-1">
            <AlertCircle class="w-3 h-3 shrink-0 text-amber-500" />
            <span>Image resolution is too large</span>
          </p>
          <p class="mt-0.5 text-[9.5px] text-muted-foreground font-normal whitespace-normal">
            Please replace this image with one where both width and height are 500px or less.
          </p>
        </div>
      </div>
    </template>
    
    <template #cell(size)="{ item }">
      <span class="text-xs font-mono text-muted-foreground whitespace-nowrap inline-flex items-center">
        <template v-if="item.image && imageMetadataCache[item.image]?.loaded">
          {{ formatSize(imageMetadataCache[item.image]?.size) }}
        </template>
        <Loader2 v-else-if="item.image && imageMetadataCache[item.image]?.loading" class="w-3 h-3 animate-spin text-muted-foreground" />
        <template v-else>—</template>
      </span>
    </template>

    <template #cell(display_order)="{ item }">
      <span class="font-mono text-xs text-muted-foreground">{{ item.display_order }}</span>
    </template>

    <template #cell(is_default)="{ item }">
      <div class="flex items-center justify-center">
        <Star v-if="item.is_default" class="w-4 h-4 fill-amber-500 text-amber-500" title="Default" />
        <span v-else class="text-muted-foreground/30">—</span>
      </div>
    </template>

    <template #cell(created_at)="{ item }">
      <span class="text-xs text-muted-foreground font-mono whitespace-nowrap">
        {{ item.created_at ? formatDate(item.created_at) : '—' }}
      </span>
    </template>

    <template #cell(actions)="{ item }">
      <div class="flex items-center justify-end gap-1.5">
        <UiButton
          v-if="isHighResolutionImage(item.image)"
          variant="outline"
          size="sm"
          class="h-7 px-2.5 text-[11px] font-bold border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20 hover:border-blue-500 gap-1 cursor-pointer"
          :disabled="optimizingId === item.id"
          @click="handleOptimizeImage(item)"
        >
          <Loader2 v-if="optimizingId === item.id" class="w-3.5 h-3.5 animate-spin" />
          <Sparkles v-else class="w-3.5 h-3.5" />
          <span>{{ optimizingId === item.id ? 'Optimizing...' : 'Optimize' }}</span>
        </UiButton>
        <UiButton
          v-if="isNonSquareImage(item.image)"
          variant="outline"
          size="sm"
          class="h-7 px-2.5 text-[11px] font-bold border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:border-destructive gap-1 cursor-pointer"
          @click="openCropModal(item)"
        >
          <Crop class="w-3.5 h-3.5" />
          <span>Crop image</span>
        </UiButton>
        <UiButton
          v-if="canReplaceProductImage && item.id !== undefined && item.id !== null"
          variant="outline"
          size="sm"
          class="h-7 px-2.5 text-[11px] font-bold border-border bg-background text-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/50 gap-1 cursor-pointer whitespace-nowrap"
          :disabled="isReplacingImage"
          @click="triggerReplaceImage(item)"
          title="Direct replace image file"
          aria-label="Direct replace image file"
        >
          <Loader2 v-if="isReplacingImage && replacingImageId === item.id" class="w-3.5 h-3.5 animate-spin text-primary" />
          <RefreshCw v-else class="w-3.5 h-3.5" />
          <span>{{ isReplacingImage && replacingImageId === item.id ? 'Replacing...' : 'Direct Replace' }}</span>
        </UiButton>
        <span v-if="!isHighResolutionImage(item.image) && !isNonSquareImage(item.image) && !(canReplaceProductImage && item.id !== undefined && item.id !== null)" class="text-xs text-muted-foreground/40">—</span>
      </div>
    </template>
  </UiTable>
</template>
