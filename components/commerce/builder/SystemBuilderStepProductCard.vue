<!-- File: /components/commerce/builder/SystemBuilderStepProductCard.vue -->
<script setup lang="ts">
import { getEffectivePrice } from '@/utils/productPrice';
import { computed } from 'vue';
import { Star, Package, Check, ExternalLink } from 'lucide-vue-next';
import type { Product } from '@/types';
import { formatCurrency, decodeHtmlEntities } from '@/utils';
import { getProductAvailability } from '@/utils/productAvailability';

const props = defineProps<{
  product: Product;
  selected: boolean;
}>();

const emit = defineEmits<{
  (e: 'select', product: Product): void;
}>();

const availability = computed(() => getProductAvailability(props.product));
</script>

<template>
  <div
    :class="[
      'group relative bg-card border rounded-2xl overflow-hidden flex flex-col h-full transition-all',
      selected
        ? 'border-primary ring-2 ring-primary/30 shadow-md'
        : 'hover:border-primary/30 hover:shadow-lg'
    ]"
  >
    <span
      v-if="selected"
      class="absolute top-3 right-3 z-10 inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground"
      aria-hidden="true"
    >
      <Check class="w-3.5 h-3.5" />
    </span>
    <span
      v-if="availability.badge"
      class="absolute top-3 left-3 z-10 bg-muted text-muted-foreground px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border border-border"
    >
      {{ availability.badge }}
    </span>

    <div class="aspect-square shrink-0 w-full overflow-hidden bg-muted/30 relative flex items-center justify-center">
      <img
        v-if="product.images && product.images.length > 0 && product.images[0]"
        :src="product.images[0]"
        :alt="decodeHtmlEntities(product.name)"
        class="w-full h-full object-cover"
        loading="lazy"
      />
      <div v-else class="w-full h-full flex flex-col items-center justify-center p-6 text-muted-foreground/50">
        <Package class="w-10 h-10 stroke-1 mb-2 text-muted-foreground/40" />
      </div>
    </div>

    <div class="p-3 flex flex-col gap-1.5 flex-1">
      <p class="text-sm font-semibold text-foreground line-clamp-2 leading-snug" :title="decodeHtmlEntities(product.name)">
        {{ decodeHtmlEntities(product.name) }}
      </p>

      <div v-if="(product.total_reviews ?? 0) > 0" class="flex items-center gap-1 text-xs text-muted-foreground">
        <Star class="w-3 h-3 fill-warning text-warning" />
        <span>{{ (product.average_rating ?? 0).toFixed(1) }}</span>
        <span>({{ product.total_reviews }})</span>
      </div>

      <p class="text-base font-bold text-foreground mt-auto">
        {{ availability.priceVisible ? formatCurrency(getEffectivePrice(product)) : availability.priceLabel }}
      </p>

      <div class="flex items-center gap-2 mt-1">
        <button
          type="button"
          :disabled="availability.buyDisabled"
          :class="[
            'flex-1 inline-flex items-center justify-center h-9 px-3 rounded-lg text-xs font-bold uppercase tracking-wide transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
            selected
              ? 'bg-primary/10 text-primary border border-primary/40'
              : 'bg-primary text-primary-foreground hover:bg-primary-hover'
          ]"
          @click="emit('select', product)"
        >
          {{ availability.buyDisabled ? availability.buyLabel : (selected ? 'Selected' : 'Select') }}
        </button>
        <NuxtLink
          :to="`/product/${product.slug}/`"
          target="_blank"
          rel="noopener"
          title="View product details in a new tab"
          :aria-label="`View details for ${decodeHtmlEntities(product.name)}`"
          class="inline-flex items-center justify-center h-9 w-9 shrink-0 rounded-lg border border-input text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
        >
          <ExternalLink class="w-3.5 h-3.5" />
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
