<!-- File: /features/admin/campaigns/components/CampaignEntitySearch.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { refDebounced } from '@vueuse/core';
import { Loader2, Search } from 'lucide-vue-next';

export interface CampaignPickOption {
  id: number;
  name: string;
}

/**
 * Type-ahead used by the campaign pickers. Searching is debounced and only
 * starts once something is typed; the list of options comes from the
 * `search` callback the parent passes (products, categories, brands, ...).
 */
const props = defineProps<{
  placeholder: string;
  label: string;
  search: (query: string) => Promise<CampaignPickOption[]>;
  disabled?: boolean;
}>();

const emit = defineEmits<{ (e: 'pick', option: CampaignPickOption): void }>();

const query = ref('');
const debounced = refDebounced(query, 300);
const options = ref<CampaignPickOption[]>([]);
const isLoading = ref(false);

watch(debounced, async (value) => {
  const text = value.trim();
  if (text.length < 2) {
    options.value = [];
    return;
  }
  isLoading.value = true;
  try {
    options.value = await props.search(text);
  } catch {
    options.value = [];
  } finally {
    isLoading.value = false;
  }
});

const pick = (option: CampaignPickOption) => {
  emit('pick', option);
  query.value = '';
  options.value = [];
};
</script>

<template>
  <div class="relative">
    <label class="sr-only">{{ label }}</label>
    <div class="relative">
      <Search class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <input
        v-model="query"
        type="search"
        :placeholder="placeholder"
        :aria-label="label"
        :disabled="disabled"
        class="w-full h-9 pl-8 pr-8 text-xs font-semibold bg-muted/50 border border-input rounded-lg text-foreground outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
      />
      <Loader2 v-if="isLoading" class="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground" />
    </div>
    <ul
      v-if="options.length > 0"
      class="absolute z-20 mt-1 w-full max-h-56 overflow-auto rounded-lg border border-border bg-card shadow-lg text-xs"
    >
      <li v-for="option in options" :key="option.id">
        <button
          type="button"
          class="w-full text-left px-3 py-2 hover:bg-muted font-medium text-foreground"
          @click="pick(option)"
        >
          {{ option.name }}
        </button>
      </li>
    </ul>
  </div>
</template>
