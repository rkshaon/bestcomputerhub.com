<!-- File: /components/commerce/RelatedProductCard.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Star, ShoppingCart, Package } from 'lucide-vue-next';
import type { Product } from '@/types';
import { formatCurrency, decodeHtmlEntities } from '@/utils';
import { productImageAttrs } from '@/utils/productImageSrcset';
import { getProductAvailability } from '@/utils/productAvailability';
import { campaignBadgeText } from '@/utils/campaign';
import { useCartStore } from '@/stores/cart';

const props = defineProps<{
  product: Product;
}>();

// The card shows the image at about 200px wide.
const cardImage = computed(() => productImageAttrs(props.product, '200px'));

const cartStore = useCartStore();
const availability = computed(() => getProductAvailability(props.product));
</script>

<template>
  <div class="group relative bg-card border rounded-xl overflow-hidden hover:shadow-xl hover:border-primary/20 transition-all duration-300 flex flex-col">
    <!-- Image Area -->
    <div class="h-32 sm:h-36 w-full p-2 overflow-hidden bg-muted/30 relative flex items-center justify-center">
      <img 
        v-if="cardImage"
        :src="cardImage.src"
        :srcset="cardImage.srcset"
        :sizes="cardImage.sizes"
        :alt="decodeHtmlEntities(product.name)"
        class="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-500"
        loading="lazy"
      />
      <div v-else class="w-full h-full flex flex-col items-center justify-center p-4 text-muted-foreground/50">
        <Package class="w-7 h-7 mb-1 stroke-1 text-muted-foreground/40" />
        <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60 text-center line-clamp-1">
          {{ decodeHtmlEntities(product.brand) || 'Tech Hardware' }}
        </span>
      </div>
      
      <!-- Badges -->
      <div class="absolute top-2 left-2 flex flex-col gap-1">
        <span v-if="product.isNew" class="bg-primary text-primary-foreground px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider">New</span>
        <span v-if="product.onSale && availability.priceVisible" class="bg-destructive text-destructive-foreground px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider">{{ product.campaign ? campaignBadgeText(product.campaign.name, product.discount_percent) : (product.discount_percent ? `-${product.discount_percent}%` : 'Sale') }}</span>
        <span v-if="availability.badge" class="bg-muted text-muted-foreground px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border border-border">{{ availability.badge }}</span>
      </div>
    </div>

    <!-- Content Area -->
    <div class="p-2.5 sm:p-3 flex flex-col flex-grow justify-between">
      <div>
        <div class="flex items-center justify-between mb-1">
          <span class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider truncate max-w-[100px]">
            {{ decodeHtmlEntities(product.brand) }}
          </span>
          <div v-if="product.rating" class="flex items-center gap-0.5 text-yellow-500 shrink-0">
            <Star class="w-3 h-3 fill-current" />
            <span class="text-[10px] font-bold text-foreground">{{ product.rating }}</span>
          </div>
        </div>

        <NuxtLink :to="`/product/${product.slug}/`" class="block group/link mb-2">
          <h3 class="font-bold text-sm group-hover/link:text-primary transition-colors line-clamp-3 leading-snug min-h-[3.6rem]">
            {{ decodeHtmlEntities(product.name) }}
          </h3>
        </NuxtLink>
      </div>

      <div class="flex items-center justify-between gap-1 mt-auto pt-1">
        <div class="flex flex-col min-w-0">
          <span v-if="availability.priceVisible && product.originalPrice && product.originalPrice > product.price" class="text-[10px] text-muted-foreground line-through decoration-destructive/30 truncate">
            {{ formatCurrency(product.originalPrice) }}
          </span>
          <span v-if="availability.priceVisible" class="font-display font-bold text-xs sm:text-sm text-primary truncate">
            {{ formatCurrency(product.price) }}
          </span>
          <span v-else class="font-display font-bold text-[10px] sm:text-xs text-muted-foreground truncate">
            {{ availability.priceLabel }}
          </span>
        </div>
        
        <UiButton
          size="icon"
          variant="primary"
          :disabled="availability.buyDisabled"
          @click="cartStore.addToCart(product)"
          class="rounded-lg shrink-0 h-7 w-7 sm:h-8 sm:w-8 disabled:opacity-50 disabled:cursor-not-allowed"
          :title="availability.buyLabel"
          :aria-label="availability.buyLabel"
        >
          <ShoppingCart class="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </UiButton>
      </div>
    </div>
  </div>
</template>
