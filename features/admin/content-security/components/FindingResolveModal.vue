<!-- File: /features/admin/content-security/components/FindingResolveModal.vue -->
<script setup lang="ts">
import { CheckCircle, Loader2, AlertCircle } from 'lucide-vue-next';
import { cn } from '@/utils';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import type { FindingActionTarget } from '@/features/admin/content-security/components/FindingReviewModal.vue';

const reviewNote = defineModel<string>('reviewNote', { required: true });

defineProps<{
  isOpen: boolean;
  target: FindingActionTarget | null;
  submitting: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submit'): void;
}>();
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    :title="`Resolve Finding: #${target?.id || ''}`"
    subtitle="Mark this security finding as addressed and resolved in the system."
    max-width="max-w-xl"
    @close="emit('close')"
  >
    <form v-if="target" @submit.prevent="emit('submit')" class="p-6 space-y-5">
      <!-- Target Finding Summary Card -->
      <div class="bg-muted/40 border border-border rounded-xl p-3.5 space-y-2 text-xs">
        <div class="flex items-center justify-between text-muted-foreground">
          <span class="font-semibold">Target Entity:</span>
          <span class="font-mono text-foreground font-bold">{{ target.content_type || '—' }} (ID: {{ target.id }})</span>
        </div>
        <div class="flex items-center justify-between text-muted-foreground">
          <span class="font-semibold">Detector / Category:</span>
          <span class="text-foreground font-medium">{{ target.detector || 'DETECTOR' }} &bull; {{ target.category || 'Security Finding' }}</span>
        </div>
        <div v-if="target.matched_value" class="space-y-1 pt-1 border-t border-border/50">
          <span class="font-semibold text-muted-foreground">Matched Snippet:</span>
          <p class="font-mono text-[11px] bg-background/80 border border-border/60 rounded px-2 py-1 text-foreground break-all">
            {{ target.matched_value }}
          </p>
        </div>
      </div>

      <!-- Resolution Confirmation Info -->
      <div class="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-2.5">
        <CheckCircle class="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div class="space-y-0.5">
          <p class="font-bold">Mark Finding as Resolved</p>
          <p class="text-[11px] text-muted-foreground leading-relaxed">
            This action confirms the identified security violation has been remediated or cleared. The finding review status will be updated to <span class="font-bold text-foreground">Resolved</span>.
          </p>
        </div>
      </div>

      <!-- Resolution Note -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <label class="text-xs font-bold text-foreground">
            Resolution Note <span class="text-[10px] font-normal text-muted-foreground">(Optional)</span>
          </label>
          <span :class="cn('text-[10px] font-mono', (reviewNote?.length || 0) > 2000 ? 'text-rose-500 font-bold' : 'text-muted-foreground')">
            {{ reviewNote?.length || 0 }} / 2000
          </span>
        </div>
        <textarea
          v-model="reviewNote"
          rows="3"
          maxlength="2000"
          placeholder="Document remediation steps or resolution summary (max 2000 characters)..."
          class="w-full p-3 bg-background border border-input rounded-xl text-xs font-medium text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all resize-none"
        ></textarea>
      </div>

      <!-- Form Error Banner -->
      <div v-if="error" class="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
        <AlertCircle class="w-4 h-4 shrink-0" />
        <span>{{ error }}</span>
      </div>

      <!-- Modal Footer Actions -->
      <div class="pt-4 border-t border-border flex items-center justify-end gap-2.5">
        <button
          type="button"
          @click="emit('close')"
          :disabled="submitting"
          class="h-9 px-4 bg-muted hover:bg-muted/80 text-foreground rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          :disabled="submitting || (reviewNote?.length || 0) > 2000"
          class="h-9 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm disabled:opacity-50"
        >
          <Loader2 v-if="submitting" class="w-3.5 h-3.5 animate-spin" />
          <CheckCircle v-else class="w-3.5 h-3.5" />
          <span>{{ submitting ? 'Resolving...' : 'Confirm Resolution' }}</span>
        </button>
      </div>
    </form>
  </UiAdminModal>
</template>
