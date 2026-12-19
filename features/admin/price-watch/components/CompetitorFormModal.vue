<!-- File: /features/admin/price-watch/components/CompetitorFormModal.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { Loader2, Tag } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import { usePriceWatchService } from '@/composables/usePriceWatchService';
import { toastSuccess, handleApiError } from '@/composables/useToast';
import type { Competitor, CompetitorFetcherType } from '@/types';

/**
 * Create or edit a competitor (issue #542). Competitors are data:
 * this dialog is how the client records their shops - no store is
 * ever hardcoded.
 */
const props = defineProps<{
  isOpen: boolean;
  mode: 'create' | 'edit';
  competitor: Competitor | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const priceWatchService = usePriceWatchService();
const name = ref('');
const website = ref('');
const fetcherType = ref<CompetitorFetcherType>('DIRECT_HTTP');
const priceSelector = ref('');
const formError = ref<string | null>(null);
const isSubmitting = ref(false);

watch(
  () => props.isOpen,
  (open) => {
    if (!open) return;
    formError.value = null;
    name.value = props.competitor?.name ?? '';
    website.value = props.competitor?.website ?? '';
    fetcherType.value = props.competitor?.fetcher_type ?? 'DIRECT_HTTP';
    priceSelector.value = props.competitor?.price_selector ?? '';
  }
);

const submit = async () => {
  if (isSubmitting.value) return;
  if (!name.value.trim() || !website.value.trim()) {
    formError.value = 'Name and website are required.';
    return;
  }
  isSubmitting.value = true;
  formError.value = null;
  try {
    const payload = {
      name: name.value.trim(),
      website: website.value.trim(),
      fetcher_type: fetcherType.value,
      price_selector: priceSelector.value.trim()
    };
    if (props.mode === 'edit' && props.competitor) {
      await priceWatchService.updateCompetitor(props.competitor.id, payload);
    } else {
      await priceWatchService.createCompetitor(payload);
    }
    toastSuccess('Competitor saved.');
    emit('saved');
    emit('close');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to save the competitor.');
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    max-width="max-w-lg"
    :show-close-button="false"
    @close="$emit('close')"
  >
    <div class="p-6 space-y-5">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Tag class="w-5 h-5" />
        </div>
        <div>
          <h3 class="text-lg font-bold text-foreground">
            {{ mode === 'edit' ? 'Edit competitor' : 'Add a competitor' }}
          </h3>
          <p class="text-xs text-muted-foreground mt-1 leading-relaxed">
            Competitors are data — record the shops you want to watch.
          </p>
        </div>
      </div>

      <div class="space-y-1.5">
        <label class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Name</label>
        <input
          v-model="name"
          type="text"
          placeholder="e.g. Example Shop"
          class="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div class="space-y-1.5">
        <label class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Website</label>
        <input
          v-model="website"
          type="url"
          placeholder="https://…"
          class="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div class="space-y-1.5">
        <label class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Fetcher</label>
        <select
          v-model="fetcherType"
          class="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="DIRECT_HTTP">Direct HTTP</option>
          <option value="BROWSER" disabled>Browser (coming later)</option>
        </select>
      </div>

      <div class="space-y-1.5">
        <label class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          Price selector (optional)
        </label>
        <input
          v-model="priceSelector"
          type="text"
          placeholder="class fragment of the price element"
          class="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:ring-2 focus:ring-primary/20"
        />
        <p class="text-[11px] text-muted-foreground">
          Used only when the standard Open Graph / JSON-LD price markup
          is missing on their pages.
        </p>
      </div>

      <p v-if="formError" class="text-xs text-destructive">{{ formError }}</p>

      <div class="flex items-center justify-end gap-3 pt-2">
        <UiButton
          variant="outline"
          class="rounded-xl h-10 px-5 text-xs font-bold"
          :disabled="isSubmitting"
          @click="$emit('close')"
        >
          Cancel
        </UiButton>
        <UiButton
          class="rounded-xl h-10 px-5 text-xs font-bold gap-2"
          :disabled="isSubmitting"
          @click="submit"
        >
          <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
          <span>{{ mode === 'edit' ? 'Save competitor' : 'Add competitor' }}</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
