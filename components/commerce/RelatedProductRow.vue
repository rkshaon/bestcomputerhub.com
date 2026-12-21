<!-- File: /components/commerce/RelatedProductRow.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { ShoppingCart, Package } from 'lucide-vue-next';
import type { Product } from '@/types';
import { formatCurrency, decodeHtmlEntities } from '@/utils';
import { getProductAvailability, UPCOMING_PRICE_LABEL } from '@/utils/productAvailability';
import { useCartStore } from '@/stores/cart';
import UiButton from '@/components/ui/Button.vue';

const props = defineProps<{
  product: Product;
}>();

const cartStore = useCartStore();
const availability = computed(() => getProductAvailability(props.product));

const productUrl = computed(() => `/product/${props.product.slug}/`);
const name = computed(() => decodeHtmlEntities(props.product.name));
const imageUrl = computed(() => props.product.images?.[0] || '');
// Show the regular price struck through only when it is above the selling price.
const regularPrice = computed(() => {
  const original = props.product.originalPrice;
  return typeof original === 'number' && original > props.product.price ? original : null;
});
</script>

<template>
  <div class="group flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/40 transition-colors">
    <NuxtLink
      :to="productUrl"
      class="w-16 h-16 shrink-0 rounded-lg border bg-muted/30 p-1 flex items-center justify-center overflow-hidden"
      tabindex="-1"
      aria-hidden="true"
    >
      <img
        v-if="imageUrl"
        :src="imageUrl"
        alt=""
        class="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
        loading="lazy"
      />
      <Package v-else class="w-6 h-6 stroke-1 text-muted-foreground/50" />
    </NuxtLink>

    <div class="min-w-0 flex-1">
      <NuxtLink :to="productUrl" class="block">
        <p class="text-xs font-bold leading-snug line-clamp-2 group-hover:text-primary transition-colors" :title="name">
          {{ name }}
        </p>
      </NuxtLink>
      <div class="flex items-center justify-between gap-2 mt-1">
        <div class="flex flex-wrap items-baseline gap-x-1.5 min-w-0">
          <span v-if="availability.priceVisible" class="font-display font-bold text-xs sm:text-sm text-primary">{{ formatCurrency(product.price) }}</span>
          <span v-else class="font-display font-bold text-[10px] sm:text-xs text-muted-foreground">{{ UPCOMING_PRICE_LABEL }}</span>
          <span v-if="availability.priceVisible && regularPrice !== null" class="text-[10px] text-muted-foreground line-through">
            {{ formatCurrency(regularPrice) }}
          </span>
        </div>
        <UiButton
          size="icon"
          variant="primary"
          :disabled="availability.buyDisabled"
          class="rounded-lg shrink-0 h-7 w-7 disabled:opacity-50 disabled:cursor-not-allowed"
          :title="availability.buyLabel"
          :aria-label="availability.buyDisabled ? `${name} is ${availability.buyLabel.toLowerCase()}` : `Buy ${name} now`"
          @click="cartStore.addToCart(product)"
        >
          <ShoppingCart class="w-3.5 h-3.5" />
        </UiButton>
      </div>
    </div>
  </div>
</template>
