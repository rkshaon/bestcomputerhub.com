<!-- File: /features/admin/categories/components/CategoryBulkDeleteModal.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Trash2, Loader2, AlertTriangle } from 'lucide-vue-next';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';
import { describeSkipped, type BulkDeleteResult } from '@/utils/categoryBulkDelete';

// Shows what deleting the selected categories would do (a dry run from the
// backend) before anything is deleted. The backend owns the rule; this only
// displays its answer.
interface Props {
  isOpen: boolean;
  selectedCount: number;
  isPreviewing: boolean;
  isDeleting: boolean;
  preview: BulkDeleteResult | null;
  errorMessage?: string;
}

const props = withDefaults(defineProps<Props>(), { errorMessage: '' });

defineEmits<{
  (e: 'close'): void;
  (e: 'confirm'): void;
}>();

const deletableCount = computed(() => props.preview?.deleted_count ?? 0);
const skippedCount = computed(() => props.preview?.skipped_count ?? 0);
const canConfirm = computed(() => !props.isPreviewing && !props.isDeleting && deletableCount.value > 0);
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-lg"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div class="p-6 space-y-5">
      <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
        <Trash2 class="w-6 h-6" />
      </div>

      <div>
        <h3 class="text-lg font-bold text-foreground">
          Delete {{ selectedCount }} {{ selectedCount === 1 ? 'category' : 'categories' }}?
        </h3>
        <p v-if="isPreviewing" class="text-xs text-muted-foreground mt-1.5 flex items-center gap-2">
          <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
          <span>Checking which categories can be deleted...</span>
        </p>
        <p v-else-if="errorMessage" class="text-xs text-destructive mt-1.5 leading-relaxed">{{ errorMessage }}</p>
        <p v-else-if="preview" class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          <span class="font-bold text-foreground">{{ deletableCount }}</span> can be deleted<template v-if="skippedCount">,
            <span class="font-bold text-foreground">{{ skippedCount }}</span> cannot</template>. Only the ones that can be deleted are removed; the others stay as they are.
        </p>
      </div>

      <div v-if="preview && !isPreviewing" class="space-y-4 max-h-72 overflow-y-auto pr-1">
        <div v-if="preview.deleted.length">
          <p class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Will be deleted</p>
          <ul class="space-y-1">
            <li v-for="item in preview.deleted" :key="item.id" class="text-xs text-foreground rounded-lg bg-muted/40 px-3 py-1.5">
              {{ item.name }}
            </li>
          </ul>
        </div>

        <div v-if="preview.skipped.length">
          <p class="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1.5 flex items-center gap-1.5">
            <AlertTriangle class="w-3.5 h-3.5" />
            Cannot be deleted
          </p>
          <ul class="space-y-1.5">
            <li v-for="item in preview.skipped" :key="item.id" class="text-xs rounded-lg border border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 px-3 py-2">
              <p class="font-bold text-foreground">{{ item.name }}</p>
              <ul class="mt-1 list-disc pl-4 text-muted-foreground space-y-0.5">
                <li v-for="reason in describeSkipped(item)" :key="reason">{{ reason }}</li>
              </ul>
            </li>
          </ul>
        </div>

        <p v-if="preview.not_found.length" class="text-xs text-muted-foreground">
          {{ preview.not_found.length }} selected {{ preview.not_found.length === 1 ? 'category no longer exists' : 'categories no longer exist' }}.
        </p>
      </div>

      <div class="flex items-center justify-end gap-3 pt-1">
        <UiButton
          variant="outline"
          class="rounded-xl h-10 px-5 text-xs font-bold cursor-pointer"
          :disabled="isDeleting"
          @click="$emit('close')"
        >
          Cancel
        </UiButton>

        <UiButton
          class="rounded-xl h-10 px-5 text-xs font-bold bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2 cursor-pointer"
          :disabled="!canConfirm"
          @click="$emit('confirm')"
        >
          <Loader2 v-if="isDeleting" class="w-4 h-4 animate-spin" />
          <Trash2 v-else class="w-3.5 h-3.5" />
          <span>Delete {{ deletableCount }} {{ deletableCount === 1 ? 'category' : 'categories' }}</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
