<!-- File: /components/product/ProductDisclaimer.vue -->
<script setup lang="ts">
// "Disclaimer" chip for the product page chip row. Opens a modal with the same static notice for every
// product; the text lives here on purpose (no backend, no per-product editing).
import { ref } from 'vue';
import { Info } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

const PRODUCT_DISCLAIMER_POINTS = [
  'Stock availability can change. Please confirm availability with us before you order.',
  'Product images are for illustration only. The actual product may differ in size, colour or layout.',
  'Prices can change at any time without notice because technology prices are volatile.',
  'We work to keep the information on this page correct, but cannot guarantee it is free of errors. Please verify important details with us before buying.'
];

const isOpen = ref(false);
</script>

<template>
  <button
    type="button"
    class="inline-flex items-center gap-1.5 px-2 py-0.5 bg-card rounded-md border border-border text-xs font-medium text-primary hover:bg-primary/5 transition-colors cursor-pointer"
    aria-haspopup="dialog"
    @click="isOpen = true"
  >
    <Info class="w-3 h-3 shrink-0" aria-hidden="true" />
    Disclaimer
  </button>

  <UiAdminModal :is-open="isOpen" title="Product Disclaimer" max-width="max-w-lg" @close="isOpen = false">
    <ul class="px-6 py-5 space-y-3 list-disc list-outside pl-10 text-sm text-muted-foreground leading-relaxed overflow-y-auto">
      <li v-for="point in PRODUCT_DISCLAIMER_POINTS" :key="point">{{ point }}</li>
    </ul>
    <div class="px-6 py-4 border-t border-border flex justify-end">
      <UiButton variant="outline" class="rounded-xl h-9 px-4 text-xs font-bold" @click="isOpen = false">Close</UiButton>
    </div>
  </UiAdminModal>
</template>
