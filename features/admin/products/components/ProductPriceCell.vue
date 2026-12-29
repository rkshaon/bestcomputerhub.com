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
  <NuxtLink
    v-if="product.campaign"
    :to="`/admin/campaigns/${product.campaign.id}`"
    class="block text-[10px] font-bold text-emerald-600 hover:underline"
    title="This campaign's price applies now"
    data-testid="product-live-campaign"
  >
    In campaign: {{ product.campaign.name }}
  </NuxtLink>
  <NuxtLink
    v-if="product.scheduled_campaign"
    :to="`/admin/campaigns/${product.scheduled_campaign.id}`"
    class="block text-[10px] font-semibold text-amber-600 hover:underline"
    title="This campaign has not started yet"
    data-testid="product-scheduled-campaign"
  >
    Scheduled: {{ product.scheduled_campaign.name }}
  </NuxtLink>
</template>
