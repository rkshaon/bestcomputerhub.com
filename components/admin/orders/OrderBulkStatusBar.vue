<!-- File: /components/admin/orders/OrderBulkStatusBar.vue -->
<script setup lang="ts">
import { Loader2, X } from 'lucide-vue-next';
import AdminFilterSelect from '@/components/admin/ui/AdminFilterSelect.vue';
import type { OrderStatusOption } from '@/types/order';

defineProps<{
  selectedCount: number;
  targetOptions: OrderStatusOption[];
  isApplying: boolean;
  /** Why Apply is unavailable for this selection ('' when it is available). */
  blockedReason?: string;
}>();

const emit = defineEmits<{
  (e: 'apply'): void;
  (e: 'clear'): void;
}>();

const target = defineModel<string>('target', { required: true });
</script>

<template>
  <div class="px-4 py-2.5 bg-primary/5 border-b border-border flex flex-wrap items-center justify-between gap-3 text-xs">
    <div class="flex items-center gap-2 font-medium text-foreground">
      <span class="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-bold bg-primary text-primary-foreground">
        {{ selectedCount }}
      </span>
      <span>{{ selectedCount === 1 ? 'order' : 'orders' }} selected</span>
    </div>

    <div class="flex items-center gap-2">
      <template v-if="targetOptions.length > 0">
        <AdminFilterSelect v-model="target" aria-label="Change status to" :disabled="isApplying">
          <option value="">Change status to&hellip;</option>
          <option v-for="status in targetOptions" :key="status.value" :value="status.value">
            {{ status.label }}
          </option>
        </AdminFilterSelect>

        <UiButton
          size="sm"
          variant="primary"
          class="h-8 px-3 text-xs gap-1.5 font-bold"
          :disabled="!target || isApplying || !!blockedReason"
          @click="emit('apply')"
        >
          <Loader2 v-if="isApplying" class="w-3.5 h-3.5 animate-spin" />
          <span>Apply</span>
        </UiButton>
      </template>
      <span v-else class="text-muted-foreground font-medium">
        No common next status for this selection.
      </span>

      <button
        type="button"
        @click="emit('clear')"
        :disabled="isApplying"
        class="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
        title="Clear selection"
        aria-label="Clear selection"
      >
        <X class="w-4 h-4" />
      </button>
    </div>
    <p
      v-if="blockedReason"
      class="basis-full text-xs font-medium text-amber-700 dark:text-amber-400"
      role="status"
    >
      {{ blockedReason }}
    </p>
  </div>
</template>
