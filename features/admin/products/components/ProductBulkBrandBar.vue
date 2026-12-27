<!-- File: /features/admin/products/components/ProductBulkBrandBar.vue -->
<script setup lang="ts">
import { Tag, ShieldCheck, Percent, X } from 'lucide-vue-next';
import { MAX_BULK_BRAND_PRODUCTS } from '@/utils/productBulkBrand';

/**
 * Bulk action bar of /admin/products: shown while products are selected.
 * Display only: the page owns the selection and opens the brand dialog.
 */
defineProps<{
  selectedCount: number;
  /** 'bar' sits inside the table's header slot, 'card' above the grid. */
  variant?: 'card' | 'bar';
  /** Show the discount buttons (users with product_api.set_product_discount). */
  canDiscount?: boolean;
}>();

defineEmits<{
  (e: 'change-brand'): void;
  (e: 'change-warranty'): void;
  (e: 'set-discount'): void;
  (e: 'remove-discount'): void;
  (e: 'clear'): void;
}>();
</script>

<template>
  <div
    :class="variant === 'bar'
      ? 'px-4 py-2.5 bg-primary/5 border-b border-border flex flex-wrap items-center justify-between gap-3 text-xs'
      : 'bg-card border border-border rounded-xl px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs'"
    role="region"
    aria-label="Bulk actions"
  >
    <div class="flex items-center gap-2 font-medium text-foreground">
      <span class="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-bold bg-primary text-primary-foreground">{{ selectedCount }}</span>
      <span>{{ selectedCount === 1 ? 'product' : 'products' }} selected</span>
      <span class="text-muted-foreground">(up to {{ MAX_BULK_BRAND_PRODUCTS }})</span>
    </div>
    <div class="flex items-center gap-2">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground font-bold hover:bg-primary/90 cursor-pointer"
        @click="$emit('change-brand')"
      >
        <Tag class="w-3.5 h-3.5" /> Change brand
      </button>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground font-bold hover:bg-primary/90 cursor-pointer"
        @click="$emit('change-warranty')"
      >
        <ShieldCheck class="w-3.5 h-3.5" /> Change warranty
      </button>
      <template v-if="canDiscount">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground font-bold hover:bg-primary/90 cursor-pointer"
          @click="$emit('set-discount')"
        >
          <Percent class="w-3.5 h-3.5" /> Set discount
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border font-bold text-foreground hover:bg-muted cursor-pointer"
          @click="$emit('remove-discount')"
        >
          Remove discount
        </button>
      </template>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border font-bold text-muted-foreground hover:bg-muted cursor-pointer"
        @click="$emit('clear')"
      >
        <X class="w-3.5 h-3.5" /> Clear
      </button>
    </div>
  </div>
</template>
