<!-- File: /features/admin/categories/featured/components/FeaturedUnsavedOrderBanner.vue -->
<script setup lang="ts">
import { Sparkles, RotateCcw, Save, Loader2 } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';

defineProps<{
  isSaving: boolean;
}>();

defineEmits<{
  (e: 'discard'): void;
  (e: 'save'): void;
}>();
</script>

<template>
  <div
    class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs animate-in fade-in slide-in-from-top-2 duration-300"
  >
    <div class="flex items-center gap-2.5">
      <div class="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
        <Sparkles class="w-4 h-4 text-amber-600 dark:text-amber-400 fill-amber-500" />
      </div>
      <div>
        <p class="text-xs font-bold">Unsaved Category Order</p>
        <p class="text-[11px] opacity-80">You have rearranged featured categories. Save your changes to apply the new order to the storefront.</p>
      </div>
    </div>
    <div class="flex items-center gap-2 shrink-0 self-end sm:self-auto">
      <UiButton
        variant="outline"
        size="sm"
        class="rounded-xl h-8 px-3 text-xs font-bold border-amber-500/30 hover:bg-amber-500/20 cursor-pointer"
        @click="$emit('discard')"
        :disabled="isSaving"
      >
        <RotateCcw class="w-3.5 h-3.5 mr-1" />
        <span>Discard</span>
      </UiButton>
      <UiButton
        size="sm"
        class="rounded-xl h-8 px-4 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white dark:bg-amber-500 dark:hover:bg-amber-600 gap-1.5 cursor-pointer shadow-xs"
        @click="$emit('save')"
        :disabled="isSaving"
      >
        <Loader2 v-if="isSaving" class="w-3.5 h-3.5 animate-spin" />
        <Save v-else class="w-3.5 h-3.5" />
        <span>Save Order</span>
      </UiButton>
    </div>
  </div>
</template>
