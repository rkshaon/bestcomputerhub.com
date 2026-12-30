<script setup lang="ts">
import { Search } from 'lucide-vue-next';

// Product listing search bar: centred at the top of the products container on the category and brand pages.
const props = withDefaults(defineProps<{
  placeholder?: string;
  label?: string;
}>(), {
  placeholder: 'Search products...',
  label: 'Search products'
});

// v-model on the native input keeps Vue's text-input handling (it waits for
// IME composition to finish before updating the search query).
const searchQuery = defineModel<string>({ required: true });
</script>

<template>
  <div class="w-full max-w-xl mx-auto relative">
    <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
    <input
      v-model="searchQuery"
      type="search"
      :placeholder="props.placeholder"
      :aria-label="props.label"
      class="w-full h-11 bg-background border border-border/85 rounded-xl pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
    />
  </div>
</template>
