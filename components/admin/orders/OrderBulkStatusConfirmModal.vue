<!-- File: /components/admin/orders/OrderBulkStatusConfirmModal.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { AlertTriangle, CheckCircle2, Loader2, XCircle } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';

export interface OrderBulkStatusProgress {
  completed: number;
  total: number;
}

export interface OrderBulkStatusResults {
  succeeded: number;
  failed: Array<{ orderNumber: string; error: string }>;
  /** Orders skipped because the run was stopped. */
  notProcessed: number;
}

const props = defineProps<{
  isOpen: boolean;
  phase: 'confirm' | 'processing' | 'done';
  targetLabel: string;
  selectedCount: number;
  maxSteps: number;
  progress: OrderBulkStatusProgress;
  results: OrderBulkStatusResults | null;
  /** Failed and not-processed orders that a retry could still update. */
  retryableCount: number;
  isStopping: boolean;
}>();

const emit = defineEmits<{
  (e: 'confirm'): void;
  (e: 'close'): void;
  (e: 'stop'): void;
  (e: 'retry'): void;
}>();

const progressPercent = computed(() => {
  if (!props.progress.total) return 0;
  return Math.round((props.progress.completed / props.progress.total) * 100);
});
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-md"
    :show-close-button="false"
    :close-on-backdrop="phase !== 'processing'"
    :close-on-escape="phase !== 'processing'"
    @close="emit('close')"
  >
    <div class="p-6 space-y-6">
      <!-- Confirm -->
      <template v-if="phase === 'confirm'">
        <div class="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <AlertTriangle class="w-6 h-6" />
        </div>
        <div>
          <h3 class="text-lg font-bold text-foreground">Confirm Bulk Status Change</h3>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            You're about to move <span class="font-bold text-foreground">{{ selectedCount }}</span>
            {{ selectedCount === 1 ? 'order' : 'orders' }} to
            <span class="font-bold text-foreground">{{ targetLabel }}</span>.
            Orders not already one step away will be walked through every
            required status in between (up to {{ maxSteps }} {{ maxSteps === 1 ? 'step' : 'steps' }} each),
            since the backend only allows one status change at a time. This cannot be undone,
            but you can stop a run, and retry any orders that fail.
          </p>
        </div>
        <div class="flex items-center justify-end gap-3 pt-2">
          <UiButton variant="outline" class="rounded-xl h-10 px-5 text-xs font-bold" @click="emit('close')">
            Cancel
          </UiButton>
          <UiButton class="rounded-xl h-10 px-5 text-xs font-bold" @click="emit('confirm')">
            Change Status
          </UiButton>
        </div>
      </template>

      <!-- Processing -->
      <template v-else-if="phase === 'processing'">
        <div class="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
          <Loader2 class="w-6 h-6 animate-spin" />
        </div>
        <div>
          <h3 class="text-lg font-bold text-foreground">Updating Orders&hellip;</h3>
          <p class="text-xs text-muted-foreground mt-1.5">
            Step {{ progress.completed }} of {{ progress.total }}. Please keep this page open.
          </p>
        </div>
        <div class="h-2 rounded-full bg-muted overflow-hidden">
          <div
            class="h-full bg-primary transition-all duration-200"
            :style="{ width: `${progressPercent}%` }"
          />
        </div>
        <div class="flex items-center justify-between gap-3 pt-1">
          <p class="text-[11px] text-muted-foreground">
            {{ isStopping ? 'Stopping after the order in progress…' : 'Stopping finishes the order in progress and skips the rest.' }}
          </p>
          <UiButton
            variant="outline"
            class="rounded-xl h-9 px-4 text-xs font-bold shrink-0"
            :disabled="isStopping"
            @click="emit('stop')"
          >
            Stop
          </UiButton>
        </div>
      </template>

      <!-- Done -->
      <template v-else>
        <div
          class="w-12 h-12 rounded-2xl flex items-center justify-center"
          :class="results?.failed.length ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'"
        >
          <CheckCircle2 class="w-6 h-6" />
        </div>
        <div>
          <h3 class="text-lg font-bold text-foreground">Bulk Status Change Complete</h3>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            <span class="font-bold text-foreground">{{ results?.succeeded ?? 0 }}</span>
            {{ (results?.succeeded ?? 0) === 1 ? 'order' : 'orders' }} updated to
            <span class="font-bold text-foreground">{{ targetLabel }}</span>.
            <template v-if="results?.failed.length">
              {{ results.failed.length }} {{ results.failed.length === 1 ? 'order' : 'orders' }} could not be updated.
            </template>
            <template v-if="results?.notProcessed">
              Stopped early: {{ results.notProcessed }} {{ results.notProcessed === 1 ? 'order was' : 'orders were' }} not processed.
            </template>
          </p>
        </div>

        <div v-if="results?.failed.length" class="max-h-40 overflow-y-auto space-y-1.5 rounded-xl border border-destructive/20 bg-destructive/5 p-3">
          <div
            v-for="failure in results.failed"
            :key="failure.orderNumber"
            class="flex items-start gap-2 text-xs"
          >
            <XCircle class="w-3.5 h-3.5 text-destructive shrink-0 mt-0.5" />
            <span>
              <span class="font-mono font-bold text-foreground">{{ failure.orderNumber }}</span>
              <span class="text-muted-foreground"> &mdash; {{ failure.error }}</span>
            </span>
          </div>
        </div>

        <div class="flex items-center justify-end gap-3 pt-2">
          <UiButton
            v-if="retryableCount > 0"
            variant="outline"
            class="rounded-xl h-10 px-5 text-xs font-bold"
            @click="emit('retry')"
          >
            Retry {{ retryableCount }} {{ retryableCount === 1 ? 'order' : 'orders' }}
          </UiButton>
          <UiButton class="rounded-xl h-10 px-5 text-xs font-bold" @click="emit('close')">
            Done
          </UiButton>
        </div>
      </template>
    </div>
  </UiAdminModal>
</template>
