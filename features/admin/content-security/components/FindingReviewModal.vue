<!-- File: /features/admin/content-security/components/FindingReviewModal.vue -->
<script lang="ts">
export interface FindingActionTarget {
  id: number;
  scan?: number;
  content_type?: string;
  detector?: string;
  category?: string;
  severity?: string;
  matched_value?: string;
  review_status?: string;
  review_note?: string | null;
}
</script>

<script setup lang="ts">
import { CheckCircle2, AlertOctagon, ShieldCheck, Loader2, AlertCircle } from 'lucide-vue-next';
import { cn } from '@/utils';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';

const reviewStatus = defineModel<'FALSE_POSITIVE' | 'CONFIRMED' | ''>('reviewStatus', { required: true });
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
    :title="`Review Finding: #${target?.id || ''}`"
    subtitle="Submit a security review decision and audit note for this detection finding."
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

      <!-- Review Status Selection -->
      <div class="space-y-2">
        <label class="text-xs font-bold text-foreground flex items-center justify-between">
          <span>Review Decision <span class="text-rose-500">*</span></span>
        </label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <!-- FALSE_POSITIVE Option -->
          <label
            :class="cn(
              'flex flex-col gap-1 p-3 rounded-xl border cursor-pointer transition-all',
              reviewStatus === 'FALSE_POSITIVE'
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-950 dark:text-emerald-200 ring-1 ring-emerald-500/40'
                : 'bg-card border-border hover:bg-muted/40 text-foreground'
            )"
          >
            <div class="flex items-center gap-2">
              <input
                type="radio"
                name="review_status"
                value="FALSE_POSITIVE"
                v-model="reviewStatus"
                class="text-emerald-600 focus:ring-emerald-500"
              />
              <div class="flex items-center gap-1.5">
                <CheckCircle2 class="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span class="text-xs font-bold">False Positive</span>
              </div>
            </div>
            <p class="text-[11px] text-muted-foreground pl-5 leading-tight">
              Mark detection as harmless or intended content.
            </p>
          </label>

          <!-- CONFIRMED Option -->
          <label
            :class="cn(
              'flex flex-col gap-1 p-3 rounded-xl border cursor-pointer transition-all',
              reviewStatus === 'CONFIRMED'
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-950 dark:text-rose-200 ring-1 ring-rose-500/40'
                : 'bg-card border-border hover:bg-muted/40 text-foreground'
            )"
          >
            <div class="flex items-center gap-2">
              <input
                type="radio"
                name="review_status"
                value="CONFIRMED"
                v-model="reviewStatus"
                class="text-rose-600 focus:ring-rose-500"
              />
              <div class="flex items-center gap-1.5">
                <AlertOctagon class="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span class="text-xs font-bold">Confirmed Threat</span>
              </div>
            </div>
            <p class="text-[11px] text-muted-foreground pl-5 leading-tight">
              Mark detection as genuinely suspicious or harmful.
            </p>
          </label>
        </div>
      </div>

      <!-- Review Note -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <label class="text-xs font-bold text-foreground">
            Audit Note <span class="text-[10px] font-normal text-muted-foreground">(Optional)</span>
          </label>
          <span :class="cn('text-[10px] font-mono', (reviewNote?.length || 0) > 2000 ? 'text-rose-500 font-bold' : 'text-muted-foreground')">
            {{ reviewNote?.length || 0 }} / 2000
          </span>
        </div>
        <textarea
          v-model="reviewNote"
          rows="3"
          maxlength="2000"
          placeholder="Document rationale, investigation findings, or triage action notes (max 2000 characters)..."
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
          :disabled="submitting || !reviewStatus || (reviewNote?.length || 0) > 2000"
          class="h-9 px-4 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm disabled:opacity-50"
        >
          <Loader2 v-if="submitting" class="w-3.5 h-3.5 animate-spin" />
          <ShieldCheck v-else class="w-3.5 h-3.5" />
          <span>{{ submitting ? 'Submitting...' : 'Submit Review' }}</span>
        </button>
      </div>
    </form>
  </UiAdminModal>
</template>
