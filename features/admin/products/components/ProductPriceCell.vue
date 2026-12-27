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
  <div v-if="product.is_on_sale" class="text-[10px] text-rose-500 font-bold" title="Customers pay this price while the discount applies">
    Sale {{ formatCurrency(Number(product.effective_price ?? product.price)) }}<span v-if="product.discount_percent"> (-{{ product.discount_percent }}%)</span>
  </div>
</template>
