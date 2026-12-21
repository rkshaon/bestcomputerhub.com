<!-- File: /features/admin/price-watch/components/CompetitorLinkModal.vue -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Link2, Loader2 } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import { usePriceWatchService } from '@/composables/usePriceWatchService';
import { toastSuccess, handleApiError } from '@/composables/useToast';
import type {
  Competitor,
  CompetitorProductLink,
  LinkProductSummary
} from '@/types';

/**
 * Add or edit a competitor product link (issue #542).
 *
 * Saving only records the URL - it never fetches a price; the answer
 * arrives later through the background refresh.
 */
const props = defineProps<{
  isOpen: boolean;
  mode: 'create' | 'edit';
  product: LinkProductSummary | null;
  link: CompetitorProductLink | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const priceWatchService = usePriceWatchService();
const competitors = ref<Competitor[]>([]);
const competitorId = ref<string>('');
const url = ref('');
const formError = ref<string | null>(null);
const isSubmitting = ref(false);
const isLoadingCompetitors = ref(false);

const isEditMode = computed(() => props.mode === 'edit');

// In edit mode, `link` comes from useAdminModalState's activeEntity, which
// resolves asynchronously (it fetches the link list) after isOpen already
// turns true - so it can still be null on the tick the dialog opens. Track
// which link we last pre-filled the form for, keyed by id, so the watcher
// below can safely re-fire once the entity actually arrives without
// re-running (and clobbering in-progress input) on every unrelated change.
const prefilledFor = ref<string | null>(null);

// Competitor options load when the dialog opens (demand-driven).
watch(
  [() => props.isOpen, () => props.link],
  async ([open, link]) => {
    if (!open) {
      prefilledFor.value = null;
      return;
    }

    if (competitors.value.length === 0) {
      isLoadingCompetitors.value = true;
      try {
        const response = await priceWatchService.getCompetitors({
          page_size: 200,
          is_active: true
        });
        competitors.value = response.results ?? [];
      } catch (err: unknown) {
        handleApiError(err, 'Failed to load competitors.');
      } finally {
        isLoadingCompetitors.value = false;
      }
    }

    if (isEditMode.value && !link) {
      // Entity hasn't resolved yet - this watcher re-fires once it has.
      return;
    }

    const key = isEditMode.value ? `edit:${link!.id}` : 'create';
    if (prefilledFor.value === key) return;
    prefilledFor.value = key;

    formError.value = null;
    url.value = link?.url ?? '';
    competitorId.value = link ? String(link.competitor.id) : '';
    if (!competitorId.value && competitors.value.length === 1) {
      competitorId.value = String(competitors.value[0]!.id);
    }
  },
  { immediate: true }
);

const submit = async () => {
  if (isSubmitting.value) return;
  if (!competitorId.value) {
    formError.value = 'Choose a competitor.';
    return;
  }
  if (!/^https?:\/\//i.test(url.value.trim())) {
    formError.value = 'Enter a full http(s) product URL.';
    return;
  }

  isSubmitting.value = true;
  formError.value = null;
  try {
    if (isEditMode.value && props.link) {
      await priceWatchService.updateLink(props.link.id, {
        competitor: competitorId.value,
        url: url.value.trim()
      });
    } else {
      await priceWatchService.createLink({
        product: props.product!.id,
        competitor: competitorId.value,
        url: url.value.trim()
      });
    }
    toastSuccess(
      'Competitor product linked. Its price will be collected by the next background refresh.'
    );
    emit('saved');
    emit('close');
  } catch (err: unknown) {
    handleApiError(err, 'Failed to save the competitor link.');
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
          <Link2 class="w-5 h-5" />
        </div>
        <div>
          <h3 class="text-lg font-bold text-foreground">
            {{ isEditMode ? 'Edit competitor link' : 'Link a competitor product' }}
          </h3>
          <p class="text-xs text-muted-foreground mt-1 leading-relaxed">
            Saving only records the URL — the price is collected later by
            the background refresh, never instantly.
          </p>
        </div>
      </div>

      <div v-if="product" class="text-xs text-muted-foreground">
        Product: <span class="font-bold text-foreground">{{ product.name }}</span>
      </div>

      <div class="space-y-1.5">
        <label class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Competitor</label>
        <select
          v-model="competitorId"
          :disabled="isLoadingCompetitors"
          class="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="" disabled>
            {{ isLoadingCompetitors ? 'Loading…' : 'Select a competitor' }}
          </option>
          <option
            v-for="competitor in competitors"
            :key="competitor.id"
            :value="String(competitor.id)"
          >
            {{ competitor.name }}
          </option>
        </select>
      </div>

      <div class="space-y-1.5">
        <label class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Competitor product URL</label>
        <input
          v-model="url"
          type="url"
          placeholder="https://…"
          class="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm outline-none focus:ring-2 focus:ring-primary/20"
        />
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
          :disabled="isSubmitting || isLoadingCompetitors"
          @click="submit"
        >
          <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
          <span>{{ isEditMode ? 'Save link' : 'Link product' }}</span>
        </UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
