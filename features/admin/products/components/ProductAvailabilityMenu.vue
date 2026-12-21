<!-- File: /features/admin/products/components/ProductAvailabilityMenu.vue -->
<script lang="ts">
export type ProductAvailabilityFlags = {
  is_out_of_stock: boolean;
  is_upcoming: boolean;
};
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onClickOutside, onKeyStroke } from '@vueuse/core';
import { Check, ChevronDown, Loader2 } from 'lucide-vue-next';
import { cn } from '@/utils';
import type { Product } from '@/types';
import { getAvailabilityStatus } from '@/features/admin/products/utils/productDisplay';

/**
 * Interactive availability status menu for admin product rows: the badge
 * triggers a popover with the three availability statuses; selecting one
 * emits the exact flag combination to PATCH — a status setter, so exactly
 * one state at a time (the rare both-flags combo stays reachable through
 * the product form's independent toggles).
 *
 * Permission-gated by the page: render this component only for users who
 * may edit products (`product_api.change_product`); the page's handler
 * refuses without it and the backend PATCH is the enforcement boundary.
 */
const props = defineProps<{
  product: Product;
  /** Per-row busy state while the availability PATCH is in flight. */
  toggling?: boolean;
}>();

const emit = defineEmits<{
  (e: 'change', flags: ProductAvailabilityFlags): void;
}>();

const STATUSES: { label: string; flags: ProductAvailabilityFlags }[] = [
  { label: 'In Stock', flags: { is_out_of_stock: false, is_upcoming: false } },
  { label: 'Out of Stock', flags: { is_out_of_stock: true, is_upcoming: false } },
  { label: 'Coming Soon', flags: { is_upcoming: true, is_out_of_stock: false } }
];

const open = ref(false);
const root = ref<HTMLElement | null>(null);

onClickOutside(root, () => { open.value = false; });
onKeyStroke('Escape', () => { open.value = false; });

// The trigger shows the same three-state badge as the read-only cell.
const status = computed(() => getAvailabilityStatus(props.product));

const isCurrent = (flags: ProductAvailabilityFlags) =>
  props.product.is_out_of_stock === flags.is_out_of_stock &&
  props.product.is_upcoming === flags.is_upcoming;

const choose = (flags: ProductAvailabilityFlags) => {
  open.value = false;
  if (isCurrent(flags)) return;
  emit('change', flags);
};
</script>

<template>
  <div ref="root" class="relative inline-flex">
    <button
      type="button"
      class="inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
      :class="cn(
        'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
        status.class
      )"
      :disabled="toggling"
      aria-haspopup="menu"
      :aria-expanded="open"
      title="Change availability"
      aria-label="Change product availability"
      @click="open = !open"
    >
      <Loader2 v-if="toggling" class="w-3 h-3 animate-spin" />
      <span>{{ status.label }}</span>
      <ChevronDown class="w-3 h-3" />
    </button>

    <div
      v-show="open"
      class="absolute left-0 top-full z-30 mt-1.5 w-48 bg-card border border-border rounded-xl shadow-lg p-1"
      role="menu"
      aria-label="Availability"
    >
      <button
        v-for="option in STATUSES"
        :key="option.label"
        type="button"
        role="menuitemradio"
        :aria-checked="isCurrent(option.flags)"
        :disabled="toggling"
        class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
        @click="choose(option.flags)"
      >
        <Check
          class="w-3.5 h-3.5 shrink-0"
          :class="isCurrent(option.flags) ? 'opacity-100 text-primary' : 'opacity-0'"
        />
        <span>{{ option.label }}</span>
      </button>
    </div>
  </div>
</template>
