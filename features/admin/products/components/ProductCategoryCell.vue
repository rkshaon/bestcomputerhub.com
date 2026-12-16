<!-- File: /features/admin/products/components/ProductCategoryCell.vue -->
<script setup lang="ts">
import { Layers } from 'lucide-vue-next';
import type { Product, ProductCategoryRef } from '@/types';
import {
  getCategoryName,
  getClickableCategories,
  isUncategorizedProduct
} from '@/features/admin/products/utils/productDisplay';

const props = defineProps<{
  product: Product;
  selectedCategoryIds: string[];
}>();

defineEmits<{
  (e: 'filter', category: ProductCategoryRef): void;
}>();

const isCategorySelected = (categoryId: string | number) => {
  return props.selectedCategoryIds.includes(String(categoryId));
};
</script>

<template>
  <div
    class="flex items-start gap-1.5 text-xs font-medium"
    :class="isUncategorizedProduct(product) ? 'text-muted-foreground italic' : 'text-foreground'"
  >
    <Layers class="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
    <div
      v-if="getClickableCategories(product).length > 0"
      class="flex flex-wrap items-baseline gap-x-1 gap-y-0.5 min-w-0 leading-snug"
    >
      <span
        v-for="(cat, idx) in getClickableCategories(product)"
        :key="`${product.id}-cat-${cat.id}`"
        class="inline-flex items-baseline max-w-full"
      >
        <button
          type="button"
          @click.stop="$emit('filter', cat)"
          :aria-pressed="isCategorySelected(cat.id)"
          :title="`Filter by ${cat.name}`"
          :class="[
            'inline text-left cursor-pointer rounded-sm transition-colors hover:text-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
            isCategorySelected(cat.id) ? 'text-primary font-semibold' : 'text-foreground'
          ]"
        >{{ cat.name }}</button><span
          v-if="idx < getClickableCategories(product).length - 1"
          class="text-muted-foreground select-none"
          aria-hidden="true"
        >,</span>
      </span>
    </div>
    <span v-else>{{ getCategoryName(product) }}</span>
  </div>
</template>
