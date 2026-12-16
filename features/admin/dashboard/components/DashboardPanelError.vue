<!-- File: /features/admin/dashboard/components/DashboardPanelError.vue -->
<script setup lang="ts">
import { AlertCircle, RotateCw } from 'lucide-vue-next';

withDefaults(defineProps<{
  message: string;
  minHeightClass?: string;
  disabled?: boolean;
  spinning?: boolean;
}>(), {
  minHeightClass: 'min-h-[240px]',
  disabled: false,
  spinning: false
});

defineEmits<{
  (e: 'retry'): void;
}>();
</script>

<template>
  <div
    :class="[
      'flex-1 flex flex-col items-center justify-center gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-5 text-center text-destructive text-xs font-bold',
      minHeightClass
    ]"
  >
    <div class="flex items-center gap-2">
      <AlertCircle class="w-4 h-4 shrink-0" />
      <span>{{ message }}</span>
    </div>
    <button
      type="button"
      @click="$emit('retry')"
      :disabled="disabled"
      class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background/80 hover:bg-background border border-destructive/30 text-destructive text-xs font-bold transition-colors cursor-pointer"
    >
      <RotateCw class="w-3.5 h-3.5" :class="{ 'animate-spin': spinning }" />
      <span>Retry</span>
    </button>
  </div>
</template>
