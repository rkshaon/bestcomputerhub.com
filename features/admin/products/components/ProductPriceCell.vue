<!-- File: /features/admin/products/components/ProductPriceCell.vue -->
<script setup lang="ts">
import { formatCurrency } from '@/utils';
import type { Product } from '@/types';
import { getProductPrice } from '@/features/admin/products/utils/productDisplay';

defineProps<{
  product: Product;
}>();
</script>

<template>
  <div class="text-sm font-extrabold tracking-tight text-foreground">
    {{ formatCurrency(getProductPrice(product)) }}
  </div>
  <div v-if="product.originalPrice && product.originalPrice > getProductPrice(product)" class="text-[10px] text-rose-500 line-through font-bold">
    {{ formatCurrency(product.originalPrice) }}
  </div>
</template>
