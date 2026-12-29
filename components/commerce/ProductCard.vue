<!-- File: /components/commerce/ProductCard.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Star, ShoppingCart, Package } from 'lucide-vue-next';
import type { Product } from '@/types';
import { formatCurrency, decodeHtmlEntities } from '@/utils';
import { productImageAttrs } from '@/utils/productImageSrcset';
import { getProductAvailability } from '@/utils/productAvailability';
import { campaignBadgeText } from '@/utils/campaign';
import { useCartStore } from '@/stores/cart';
import { useAnalytics } from '@/composables/useAnalytics';

const props = withDefaults(
  defineProps<{
    product: Product;
    showDescription?: boolean;
    /** Analytics list context; when set, opening the product sends `select_item`. */
    listId?: string;
    listName?: string;
    listIndex?: number;
  }>(),
  {
    showDescription: false,
    listId: '',
    listName: '',
    listIndex: undefined
  }
);

const cartStore = useCartStore();
const { trackSelectItem } = useAnalytics();

const availability = computed(() => getProductAvailability(props.product));

// Product grids are 2 columns on phones, 3-5 on wide screens.
const cardImage = computed(() =>
  productImageAttrs(props.product, '(min-width: 1536px) 280px, (min-width: 1280px) 22vw, (min-width: 1024px) 30vw, 50vw')
);

const productUrl = computed(() => `/product/${props.product.slug}/`);

const handleSelect = () => {
  if (props.listId) trackSelectItem(props.listId, props.listName || props.listId, props.product, props.listIndex);
};
</script>

<template>
  <div class="group relative bg-card border rounded-2xl overflow-hidden hover:shadow-2xl hover:border-primary/20 transition-all duration-300 flex flex-col h-full">
    <!-- Image -->
    <NuxtLink
      :to="productUrl"
      :aria-label="decodeHtmlEntities(product.name)"
      class="aspect-square shrink-0 w-full overflow-hidden bg-muted/30 relative flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      @click="handleSelect"
    >
      <img 
        v-if="cardImage"
        :src="cardImage.src"
        :srcset="cardImage.srcset"
        :sizes="cardImage.sizes"
        :alt="decodeHtmlEntities(product.name)"
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        loading="lazy"
      />
      <div v-else class="w-full h-full flex flex-col items-center justify-center p-6 text-muted-foreground/50">
        <Package class="w-10 h-10 stroke-1 mb-2 text-muted-foreground/40" />
        <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60 text-center line-clamp-1">{{ decodeHtmlEntities(product.brand) || 'Tech Hardware' }}</span>
      </div>
      
      <!-- Badges -->
      <div class="absolute top-3 left-3 flex flex-col gap-2">
        <span v-if="product.isNew" class="bg-primary text-primary-foreground px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">New</span>
        <span v-if="product.onSale && availability.priceVisible" class="bg-destructive text-destructive-foreground px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider">{{ product.campaign ? campaignBadgeText(product.campaign.name, product.discount_percent) : (product.discount_percent ? `-${product.discount_percent}%` : 'Sale') }}</span>
        <span v-if="availability.badge" class="bg-muted text-muted-foreground px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border border-border">{{ availability.badge }}</span>
      </div>
    </NuxtLink>

    <!-- Content -->
    <div class="p-2.5 sm:p-3.5 flex-1 flex flex-col">
      <div class="flex items-center justify-between mb-1.5 sm:mb-2">
        <span class="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider truncate max-w-[100px] sm:max-w-none">{{ decodeHtmlEntities(product.brand) }}</span>
        <div class="flex items-center gap-1 text-yellow-500 shrink-0">
          <Star class="w-3 h-3 fill-current" />
          <span class="text-[10px] sm:text-xs font-bold text-foreground">{{ product.rating }}</span>
        </div>
      </div>

      <NuxtLink :to="productUrl" class="block group/link" @click="handleSelect">
        <h3 class="font-bold text-sm line-clamp-3 min-h-[3.6rem] group-hover/link:text-primary transition-colors mb-2 sm:mb-3 leading-snug">
          {{ decodeHtmlEntities(product.name) }}
        </h3>
      </NuxtLink>

      <div 
        v-if="showDescription && product.short_description?.trim()" 
        class="text-[11px] sm:text-xs text-muted-foreground mb-2 sm:mb-3 leading-relaxed [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_li]:leading-normal"
        v-html="product.short_description"
      />

      <div class="mt-auto flex items-end justify-between gap-1">
        <NuxtLink
          :to="productUrl"
          class="flex flex-col min-w-0 group/price focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          @click="handleSelect"
        >
          <span v-if="availability.priceVisible && product.originalPrice" class="text-[10px] sm:text-xs text-muted-foreground line-through decoration-destructive/30 truncate">
            {{ formatCurrency(product.originalPrice) }}
          </span>
          <span v-if="availability.priceVisible" class="font-display font-bold text-sm sm:text-base text-primary group-hover/price:text-primary-hover transition-colors truncate">
            {{ formatCurrency(product.price) }}
          </span>
          <span v-else class="font-display font-bold text-xs sm:text-sm text-muted-foreground truncate">
            {{ availability.priceLabel }}
          </span>
        </NuxtLink>
        
        <UiButton
          size="icon"
          variant="primary"
          :disabled="availability.buyDisabled"
          @click="cartStore.addToCart(product)"
          class="rounded-xl h-8 w-8 sm:h-9 sm:w-9 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          :title="availability.buyLabel"
          :aria-label="availability.buyLabel"
        >
          <ShoppingCart class="w-4 h-4" />
        </UiButton>
      </div>
    </div>
  </div>
</template>
