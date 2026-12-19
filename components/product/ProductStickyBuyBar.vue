<!-- File: /components/product/ProductStickyBuyBar.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { ShoppingCart } from 'lucide-vue-next';
import { formatCurrency } from '@/utils';
import { getProductAvailability } from '@/utils/productAvailability';
import UiButton from '@/components/ui/Button.vue';

/**
 * Mobile-only bar pinned above the bottom navigation on the product page:
 * the price and the buy button, so a shopper reading the description does
 * not have to scroll back up. The page shows it only while its own buy
 * button is out of view. The page passes `pricePlaceholder` (e.g. the
 * upcoming or out-of-stock placeholder) instead of a price whenever the
 * product's price must not be displayed.
 */
const props = defineProps<{
  price: number;
  /** The product is already in the cart: the button says "Add More to Cart". */
  inCart?: boolean;
  visible?: boolean;
  outOfStock?: boolean;
  /** Upcoming product: the buy control is disabled with a "Coming Soon" label. */
  upcoming?: boolean;
  /** When set, shown instead of the price (the price must not be displayed). */
  pricePlaceholder?: string | null;
}>();

defineEmits<{ (e: 'buy'): void }>();

const availability = computed(() =>
  getProductAvailability(
    { is_out_of_stock: Boolean(props.outOfStock), is_upcoming: Boolean(props.upcoming) },
    props.inCart ? 'Add More to Cart' : 'Buy Now'
  )
);
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="translate-y-full opacity-0"
    leave-active-class="transition duration-150 ease-in"
    leave-to-class="translate-y-full opacity-0"
  >
    <div
      v-if="visible"
      class="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] z-40 md:hidden bg-background/95 backdrop-blur-md border-t border-border px-4 py-2 flex items-center gap-3 shadow-[0_-4px_12px_rgba(0,0,0,0.12)]"
      role="region"
      aria-label="Buy this product"
    >
      <div class="min-w-0">
        <p class="text-[10px] uppercase tracking-wider font-bold text-muted-foreground leading-none">Price</p>
        <p v-if="!pricePlaceholder" class="text-base font-black text-primary leading-tight truncate">{{ formatCurrency(price) }}</p>
        <p v-else class="text-xs font-bold text-muted-foreground leading-tight truncate">{{ pricePlaceholder }}</p>
      </div>
      <UiButton
        class="ml-auto h-11 px-5 gap-2 rounded-xl text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="availability.buyDisabled"
        @click="$emit('buy')"
      >
        <ShoppingCart class="w-4 h-4" />
        {{ availability.buyLabel }}
      </UiButton>
    </div>
  </Transition>
</template>
