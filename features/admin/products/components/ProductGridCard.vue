<!-- File: /features/admin/products/components/ProductGridCard.vue -->
<script setup lang="ts">
import { Layers, Star, ShoppingCart } from 'lucide-vue-next';
import { formatCurrency, cn, decodeHtmlEntities } from '@/utils';
import type { Product } from '@/types';
import ProductRowActions from '@/features/admin/products/components/ProductRowActions.vue';
import {
  getProductImageAlt,
  getCategoryName,
  isUncategorizedProduct,
  getProductPrice,
  getProductRating,
  getProductReviews,
  getStockStatus,
  getStorefrontProductUrl
} from '@/features/admin/products/utils/productDisplay';

defineProps<{
  product: Product;
  imageUrl: string;
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
}>();

defineEmits<{
  (e: 'image-error'): void;
  (e: 'view'): void;
  (e: 'edit'): void;
  (e: 'delete'): void;
}>();
</script>

<template>
  <div
    class="bg-card text-card-foreground border border-border rounded-2xl p-4 sm:p-5 shadow-xs hover:border-primary/40 hover:shadow-md transition-all duration-300 flex flex-col justify-between group"
  >
    <div class="space-y-3.5">
      <!-- Top row: Image & Status Badges -->
      <div class="flex items-start justify-between gap-3">
        <div class="w-14 h-14 rounded-xl bg-muted border border-border overflow-hidden shrink-0 flex items-center justify-center relative">
          <img
            :src="imageUrl"
            :alt="getProductImageAlt(product)"
            @error="$emit('image-error')"
            class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>

        <div class="flex flex-col items-end gap-1.5">
          <span :class="cn(
            'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border inline-block',
            getStockStatus(product.stock).class
          )">
            {{ getStockStatus(product.stock).label }}
          </span>
          <div v-if="product.in_cart" class="flex items-center gap-1">
            <span class="p-1 rounded-md bg-primary/10 text-primary" title="In Cart">
              <ShoppingCart class="w-3 h-3" />
            </span>
          </div>
        </div>
      </div>

      <!-- Brand & Category -->
      <div class="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
        <span class="font-semibold uppercase tracking-wider text-[10px] text-muted-foreground/80 bg-muted/60 px-2 py-0.5 rounded border border-border/50">
          {{ decodeHtmlEntities(product.brand) }}
        </span>
        <span
          class="flex items-center gap-1 text-[11px] text-muted-foreground truncate max-w-[140px]"
          :class="isUncategorizedProduct(product) && 'italic'"
          :title="getCategoryName(product)"
        >
          <Layers class="w-3 h-3 shrink-0" />
          <span class="truncate">{{ getCategoryName(product) }}</span>
        </span>
      </div>

      <!-- Name -->
      <h3 class="text-sm font-bold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
        {{ decodeHtmlEntities(product.name) }}
      </h3>

      <!-- SKU & Rating -->
      <div class="flex items-center justify-between gap-2 text-xs pt-0.5">
        <span class="font-mono text-[11px] text-muted-foreground">
          {{ product.sku }}
        </span>
        <div v-if="getProductRating(product) > 0" class="flex items-center gap-1 text-amber-500 font-bold text-xs">
          <Star class="w-3 h-3 fill-amber-500" />
          <span>{{ getProductRating(product).toFixed(1) }}</span>
          <span class="text-muted-foreground font-normal text-[10px]">({{ getProductReviews(product) }})</span>
        </div>
      </div>

      <!-- Price & Inventory Indicator -->
      <div class="pt-3 border-t border-border/60 flex items-end justify-between gap-2">
        <div>
          <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">Price</span>
          <div class="flex items-baseline gap-1.5">
            <span class="text-base font-extrabold text-foreground tracking-tight">
              {{ formatCurrency(getProductPrice(product)) }}
            </span>
            <span v-if="product.originalPrice && product.originalPrice > getProductPrice(product)" class="text-[10px] text-rose-500 line-through font-bold">
              {{ formatCurrency(product.originalPrice) }}
            </span>
          </div>
        </div>
        <div class="text-right">
          <span class="text-[11px] font-semibold text-muted-foreground block">{{ product.stock ?? 0 }} units</span>
          <div class="w-16 h-1.5 bg-muted rounded-full overflow-hidden mt-1 ml-auto">
            <div
              :class="cn(
                'h-full rounded-full transition-all duration-300',
                (product.stock ?? 0) <= 0 ? 'bg-destructive' : (product.stock ?? 0) < 10 ? 'bg-amber-500' : 'bg-emerald-500'
              )"
              :style="{ width: `${Math.min(product.stock ?? 0, 100)}%` }"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Card Actions Footer -->
    <div class="mt-4 pt-3 border-t border-border/60 flex items-center justify-between">
      <span class="text-[10px] font-mono font-semibold text-muted-foreground">
        ID: #{{ product.id }}
      </span>
      <ProductRowActions
        variant="card"
        :storefront-url="getStorefrontProductUrl(product)"
        :can-view="canView"
        :can-edit="canEdit"
        :can-delete="canDelete"
        @view="$emit('view')"
        @edit="$emit('edit')"
        @delete="$emit('delete')"
      />
    </div>
  </div>
</template>
