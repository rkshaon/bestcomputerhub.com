<!-- File: /features/admin/products/components/ProductStockCell.vue -->
<script setup lang="ts">
import { cn } from '@/utils';
import type { Product } from '@/types';
import { getAvailabilityStatus } from '@/features/admin/products/utils/productDisplay';

defineProps<{
  product: Product;
}>();
</script>

<template>
  <span :class="cn(
    'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border inline-block',
    getAvailabilityStatus(product.is_out_of_stock).class
  )">
    {{ getAvailabilityStatus(product.is_out_of_stock).label }}
  </span>
</template>
