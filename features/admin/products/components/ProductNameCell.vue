<!-- File: /features/admin/products/components/ProductNameCell.vue -->
<script setup lang="ts">
import { Star, ShoppingCart } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';
import type { Product } from '@/types';
import {
  getProductImageAlt,
  getProductRating,
  getProductReviews
} from '@/features/admin/products/utils/productDisplay';

defineProps<{
  product: Product;
  imageUrl: string;
  canView: boolean;
}>();

defineEmits<{
  (e: 'image-error'): void;
  (e: 'view'): void;
}>();
</script>

<template>
  <div class="flex items-start gap-3.5">
    <button
      v-if="canView"
      type="button"
      @click="$emit('view')"
      class="w-12 h-12 rounded-xl bg-muted border border-border overflow-hidden shrink-0 flex items-center justify-center relative mt-0.5 cursor-pointer hover:border-primary/50 transition-colors"
      title="View Product Details"
    >
      <img
        :src="imageUrl"
        :alt="getProductImageAlt(product)"
        @error="$emit('image-error')"
        class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </button>
    <div v-else class="w-12 h-12 rounded-xl bg-muted border border-border overflow-hidden shrink-0 flex items-center justify-center relative mt-0.5">
      <img
        :src="imageUrl"
        :alt="getProductImageAlt(product)"
        @error="$emit('image-error')"
        class="w-full h-full object-cover"
      />
    </div>
    <div class="min-w-0 flex-1 space-y-0.5">
      <div class="flex items-start gap-2">
        <button
          v-if="canView"
          type="button"
          @click="$emit('view')"
          class="text-sm font-bold text-foreground hover:text-primary transition-colors leading-snug text-left cursor-pointer"
          title="View Product Details"
        >
          {{ decodeHtmlEntities(product.name) }}
        </button>
        <span v-else class="text-sm font-bold text-foreground leading-snug">
          {{ decodeHtmlEntities(product.name) }}
        </span>
        <span v-if="product.in_cart" class="shrink-0 text-primary mt-0.5" title="In Cart">
          <ShoppingCart class="w-3.5 h-3.5" />
        </span>
      </div>
      <div class="flex items-center gap-2 flex-wrap text-xs text-muted-foreground pt-0.5">
        <span class="font-semibold uppercase tracking-wider text-[10px] text-muted-foreground/80">
          {{ decodeHtmlEntities(product.brand) }}
        </span>
        <span v-if="getProductRating(product) > 0" class="flex items-center gap-1 text-amber-500 font-bold text-[11px]">
          <Star class="w-3 h-3 fill-amber-500" />
          <span>{{ getProductRating(product).toFixed(1) }}</span>
          <span class="text-muted-foreground font-normal text-[10px]">({{ getProductReviews(product) }})</span>
        </span>
      </div>
    </div>
  </div>
</template>
