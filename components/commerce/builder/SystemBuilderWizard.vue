<!-- File: /components/commerce/builder/SystemBuilderWizard.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue';
import { Check, ShoppingCart, Loader2 } from 'lucide-vue-next';
import type { SystemBuilderDetail, BuilderStep, Product } from '@/types';
import { useCartStore } from '@/stores/cart';
import { formatCurrency, decodeHtmlEntities } from '@/utils';
import UiBadge from '@/components/ui/UiBadge.vue';
import SystemBuilderStepPanel, { type StepSelection } from './SystemBuilderStepPanel.vue';

const props = defineProps<{
  builder: SystemBuilderDetail;
  steps: BuilderStep[];
}>();

const cartStore = useCartStore();

const orderedSteps = computed(() =>
  [...props.steps].sort((a, b) => a.display_order - b.display_order)
);

const activeStepId = ref<number | null>(orderedSteps.value[0]?.id ?? null);
const activeStep = computed(() => orderedSteps.value.find((s) => s.id === activeStepId.value) ?? null);

const selections = ref<Record<number, StepSelection | null>>({});

const setSelection = (stepId: number, value: StepSelection | null) => {
  selections.value = { ...selections.value, [stepId]: value };
};

const requiredSteps = computed(() => orderedSteps.value.filter((s) => s.is_required));
const missingRequiredSteps = computed(() =>
  requiredSteps.value.filter((s) => !selections.value[s.id])
);
const canAddToCart = computed(() => missingRequiredSteps.value.length === 0);

const chosenItems = computed(() =>
  orderedSteps.value
    .map((step) => ({ step, selection: selections.value[step.id] ?? null }))
    .filter((entry): entry is { step: BuilderStep; selection: StepSelection } => !!entry.selection)
);

const subtotal = computed(() =>
  chosenItems.value.reduce((sum, entry) => {
    const price = entry.selection.product.current_selling_price ?? entry.selection.product.price;
    return sum + price * entry.selection.quantity;
  }, 0)
);

const isAddingToCart = ref(false);

const addBuildToCart = async () => {
  if (!canAddToCart.value || isAddingToCart.value || chosenItems.value.length === 0) return;
  isAddingToCart.value = true;
  try {
    for (const entry of chosenItems.value) {
      await cartStore.addToCart(entry.selection.product, entry.selection.quantity);
    }
    await navigateTo('/cart/');
  } finally {
    isAddingToCart.value = false;
  }
};
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
    <div class="min-w-0 flex flex-col gap-5">
      <!-- Step tabs -->
      <div class="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        <button
          v-for="step in orderedSteps"
          :key="step.id"
          type="button"
          :class="[
            'shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-xl border text-sm font-semibold whitespace-nowrap transition-colors',
            activeStepId === step.id
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card border-border text-foreground hover:border-primary/40'
          ]"
          @click="activeStepId = step.id"
        >
          <span
            v-if="selections[step.id]"
            class="inline-flex items-center justify-center w-4 h-4 rounded-full bg-success/20 text-success"
          >
            <Check class="w-3 h-3" />
          </span>
          {{ step.name }}
          <span
            v-if="!step.is_required"
            class="text-[10px] uppercase tracking-wide opacity-70"
          >(optional)</span>
        </button>
      </div>

      <!-- Active step -->
      <SystemBuilderStepPanel
        v-if="activeStep"
        :key="activeStep.id"
        :builder-slug="builder.slug"
        :step="activeStep"
        :model-value="selections[activeStep.id] ?? null"
        @update:model-value="setSelection(activeStep.id, $event)"
      />
    </div>

    <!-- Summary -->
    <aside class="bg-card border rounded-2xl p-4 flex flex-col gap-4 lg:sticky lg:top-24">
      <h2 class="text-[18px] font-display font-bold text-foreground">Your Build</h2>

      <p v-if="chosenItems.length === 0" class="text-sm text-muted-foreground">
        Select a product in each step to start building.
      </p>

      <ul v-else class="flex flex-col gap-3 max-h-80 overflow-y-auto pr-1">
        <li
          v-for="entry in chosenItems"
          :key="entry.step.id"
          class="flex items-center justify-between gap-2 text-sm"
        >
          <div class="min-w-0">
            <p class="text-xs text-muted-foreground">{{ entry.step.name }}</p>
            <p class="font-medium text-foreground truncate">
              {{ decodeHtmlEntities(entry.selection.product.name) }}
              <span v-if="entry.selection.quantity > 1" class="text-muted-foreground">&times;{{ entry.selection.quantity }}</span>
            </p>
          </div>
          <p class="font-semibold text-foreground shrink-0">
            {{ formatCurrency((entry.selection.product.current_selling_price ?? entry.selection.product.price) * entry.selection.quantity) }}
          </p>
        </li>
      </ul>

      <div class="border-t pt-3 flex items-center justify-between">
        <span class="text-sm font-semibold text-foreground">Subtotal</span>
        <span class="text-[20px] font-display font-bold text-foreground">{{ formatCurrency(subtotal) }}</span>
      </div>

      <button
        type="button"
        :disabled="!canAddToCart || isAddingToCart || chosenItems.length === 0"
        class="inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-primary text-primary-foreground font-bold uppercase tracking-wide text-sm hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        @click="addBuildToCart"
      >
        <Loader2 v-if="isAddingToCart" class="w-4 h-4 animate-spin" />
        <ShoppingCart v-else class="w-4 h-4" />
        Add Build to Cart
      </button>

      <p v-if="!canAddToCart" class="text-xs text-muted-foreground">
        Choose a product for:
        <UiBadge
          v-for="step in missingRequiredSteps"
          :key="step.id"
          variant="warning"
          class="ml-1"
        >
          {{ step.name }}
        </UiBadge>
      </p>
    </aside>
  </div>
</template>
