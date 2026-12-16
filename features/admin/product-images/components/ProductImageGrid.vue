<script setup lang="ts">
import { Image as ImageIcon, Star, AlertCircle, Loader2, Crop, Sparkles } from 'lucide-vue-next';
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
  itemsPerPage: number;
  hasActiveFilters: boolean;
  selectedImageIds: (string | number)[];
  optimizingId: string | number | null;
  imageMetadataCache: ProductImageMetadataCache;
}>();

const emit = defineEmits<{
  (e: 'clear-filters'): void;
  (e: 'toggle-selection', id: string | number): void;
  (e: 'view-product', productId: string | number): void;
  (e: 'optimize', image: ProductImage): void;
  (e: 'crop', image: ProductImage): void;
}>();

const isNonSquareImage = (imageUrl?: string | null) => isNonSquareProductImage(props.imageMetadataCache, imageUrl);
const isHighResolutionImage = (imageUrl?: string | null) => isHighResolutionProductImage(props.imageMetadataCache, imageUrl);
const isImageSelected = (id: string | number) => props.selectedImageIds.includes(id);
const toggleImageSelection = (id: string | number) => emit('toggle-selection', id);
const openProductDetailsModal = (productId: string | number) => emit('view-product', productId);
const handleOptimizeImage = (img: ProductImage) => emit('optimize', img);
const openCropModal = (img: ProductImage) => emit('crop', img);
const clearAllFilters = () => emit('clear-filters');
</script>

<template>
  <div class="p-4 bg-card flex-1">
    <div v-if="isFetching && images.length === 0" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      <div v-for="i in itemsPerPage" :key="i" class="rounded-xl border border-border bg-muted/20 animate-pulse aspect-square"></div>
    </div>
    <div v-else-if="images.length === 0" class="flex flex-col items-center justify-center py-16 text-center">
      <div class="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
        <ImageIcon class="w-6 h-6 text-muted-foreground/50" />
      </div>
      <h3 class="text-sm font-semibold text-foreground">
        {{ hasActiveFilters ? 'No Matching Images Found' : 'No Product Images Found' }}
      </h3>
      <p class="text-xs text-muted-foreground mt-1 max-w-sm">
        {{ hasActiveFilters ? 'No images match the current filter criteria. Try adjusting or clearing your active filters.' : 'There are currently no product images in the global registry.' }}
      </p>
      <UiButton
        v-if="hasActiveFilters"
        variant="outline"
        size="sm"
        class="mt-3 text-xs cursor-pointer"
        @click="clearAllFilters"
      >
        Clear Filters
      </UiButton>
    </div>
    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      <div
        v-for="img in images"
        :key="img.id"
        :class="[
          'group relative rounded-xl border overflow-hidden flex flex-col transition-all duration-300',
          isNonSquareImage(img.image)
            ? 'border-destructive/40 bg-destructive/10 text-destructive-foreground shadow-2xs hover:border-destructive'
            : 'border-border bg-background hover:border-primary/50 hover:shadow-md'
        ]"
      >
        <div class="relative aspect-square w-full bg-muted/10 flex items-center justify-center p-4 border-b border-border">
          <img v-if="img.image" :src="img.image" :alt="img.alt_text || 'Product image'" class="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110" />
          <ImageIcon v-else class="w-8 h-8 text-muted-foreground/50" />
          <div v-if="img.is_default" class="absolute top-2 left-2 flex items-center justify-center w-6 h-6 rounded-full bg-background shadow-xs border border-border text-amber-500 z-10" title="Default Image">
            <Star class="w-3.5 h-3.5 fill-amber-500" />
          </div>
          <div class="absolute top-2 right-2 z-10">
            <input
              type="checkbox"
              :checked="isImageSelected(img.id!)"
              @change="toggleImageSelection(img.id!)"
              class="w-4 h-4 rounded border-border text-primary focus:ring-ring cursor-pointer bg-background shadow-xs"
              title="Select image for bulk optimization"
            />
          </div>
        </div>
        <div class="p-3 flex flex-col gap-1.5 flex-1 justify-between">
          <div class="flex flex-col gap-0.5">
            <button
              v-if="getProductId(img) !== null"
              type="button"
              @click.stop="openProductDetailsModal(getProductId(img)!)"
              class="text-xs font-bold text-foreground hover:text-primary hover:underline text-left line-clamp-2 leading-tight cursor-pointer transition-colors relative z-10"
              :title="getProductName(img)"
            >
              {{ getProductName(img) }}
            </button>
            <span v-else class="text-xs font-medium text-muted-foreground line-clamp-2 leading-tight">
              {{ getProductName(img) }}
            </span>
            <span v-if="img.alt_text && img.alt_text !== getProductName(img)" class="text-[10px] text-muted-foreground truncate" :title="img.alt_text">
              Alt: {{ img.alt_text }}
            </span>
          </div>
          <div class="flex flex-col gap-2 mt-1 pt-2 border-t border-border/50">
            <div class="flex items-center justify-between gap-2">
              <div class="flex flex-col">
                <span class="text-[9px] uppercase tracking-wider font-bold text-muted-foreground">Res</span>
                <span class="text-[10px] font-mono text-foreground font-medium inline-flex items-center gap-1">
                  <template v-if="img.image && imageMetadataCache[img.image]?.loaded">
                    <template v-if="imageMetadataCache[img.image]?.width">
                      <span>{{ imageMetadataCache[img.image]?.width }}&times;{{ imageMetadataCache[img.image]?.height }}</span>
                      <AlertCircle
                        v-if="isHighResolutionImage(img.image)"
                        class="w-3 h-3 text-amber-500 inline-block shrink-0 cursor-help"
                        title="Please keep the image height and width below or equal to 500 pixels."
                      />
                    </template>
                    <template v-else>—</template>
                  </template>
                  <Loader2 v-else-if="img.image && imageMetadataCache[img.image]?.loading" class="w-3 h-3 animate-spin text-muted-foreground" />
                  <template v-else>—</template>
                </span>
              </div>
              <div class="flex flex-col items-end text-right">
                <span class="text-[9px] uppercase tracking-wider font-bold text-muted-foreground">Size</span>
                <span class="text-[10px] font-mono text-foreground font-medium inline-flex items-center">
                  <template v-if="img.image && imageMetadataCache[img.image]?.loaded">
                    {{ formatSize(imageMetadataCache[img.image]?.size) }}
                  </template>
                  <Loader2 v-else-if="img.image && imageMetadataCache[img.image]?.loading" class="w-3 h-3 animate-spin text-muted-foreground" />
                  <template v-else>—</template>
                </span>
              </div>
            </div>
            
            <div class="flex items-center justify-between gap-2 border-t border-border/30 pt-1.5 mt-0.5">
              <div class="flex flex-col">
                <span class="text-[9px] uppercase tracking-wider font-bold text-muted-foreground">Order</span>
                <span class="text-[10px] font-mono text-foreground font-medium">{{ img.display_order }}</span>
              </div>
              <div class="flex flex-col items-end text-right">
                <span class="text-[9px] uppercase tracking-wider font-bold text-muted-foreground">Created</span>
                <span class="text-[10px] font-mono text-foreground font-medium whitespace-nowrap">{{ img.created_at ? formatDate(img.created_at) : '—' }}</span>
              </div>
            </div>

            <!-- Always-visible Resolution Warning Message -->
            <div v-if="isHighResolutionImage(img.image)" class="mt-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10px] leading-snug">
              <p class="font-bold flex items-center gap-1">
                <AlertCircle class="w-3 h-3 shrink-0 text-amber-500" />
                <span>Image resolution is too large</span>
              </p>
              <p class="mt-0.5 text-[9.5px] text-muted-foreground font-normal">
                Please replace this image with one where both width and height are 500px or less.
              </p>
            </div>

            <!-- Always-visible Optimize Image Action for High Resolution Images -->
            <UiButton
              v-if="isHighResolutionImage(img.image)"
              variant="outline"
              size="sm"
              class="w-full h-7 mt-2 text-[11px] font-bold border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20 hover:border-blue-500 gap-1.5 cursor-pointer justify-center"
              :disabled="optimizingId === img.id"
              @click="handleOptimizeImage(img)"
            >
              <Loader2 v-if="optimizingId === img.id" class="w-3.5 h-3.5 animate-spin" />
              <Sparkles v-else class="w-3.5 h-3.5" />
              <span>{{ optimizingId === img.id ? 'Optimizing...' : 'Optimize image' }}</span>
            </UiButton>

            <!-- Always-visible Crop Image Action for Non-Square Images -->
            <UiButton
              v-if="isNonSquareImage(img.image)"
              variant="outline"
              size="sm"
              class="w-full h-7 mt-2 text-[11px] font-bold border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:border-destructive gap-1.5 cursor-pointer justify-center"
              @click="openCropModal(img)"
            >
              <Crop class="w-3.5 h-3.5" />
              <span>Crop image</span>
            </UiButton>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
