<!-- File: /features/admin/products/components/ProductStockCell.vue -->
<script setup lang="ts">
import { cn } from '@/utils';
import type { Product } from '@/types';

defineProps<{
  product: Product;
}>();
</script>

<template>
  <div class="flex flex-col gap-1 min-w-[100px]">
    <div class="flex justify-between text-[11px] font-semibold text-muted-foreground">
      <span>{{ product.stock ?? 0 }} units</span>
    </div>
    <div class="h-1.5 w-full bg-muted rounded-full overflow-hidden">
      <div
        :class="cn(
          'h-full rounded-full transition-all duration-300',
          (product.stock ?? 0) <= 0 ? 'bg-destructive' : (product.stock ?? 0) < 10 ? 'bg-amber-500' : 'bg-emerald-500'
        )"
        :style="{ width: `${Math.min(product.stock ?? 0, 100)}%` }"
      ></div>
    </div>
  </div>
</template>
