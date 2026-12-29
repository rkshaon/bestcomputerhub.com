<!-- File: /components/commerce/builder/SystemBuilderWizard.vue -->
<script setup lang="ts">
import { getEffectivePrice } from '@/utils/productPrice';
import { ref, computed, nextTick } from 'vue';
import { useRequestURL } from '#app';
import { ShoppingCart, Loader2, ArrowLeft, Package, X, FileText, FileImage } from 'lucide-vue-next';
import type { SystemBuilderDetail, BuilderStep, BuilderStepGroup } from '@/types';
import { useCartStore } from '@/stores/cart';
import { useToast } from '@/composables/useToast';
import { useBuildSheetExport, type BuildSheetFormat } from '@/composables/useBuildSheetExport';
import { getBuilderPath } from '@/composables/useStorefrontBuilders';
import { formatCurrency, decodeHtmlEntities } from '@/utils';
import { getProductAvailability } from '@/utils/productAvailability';
import { fetchImageAsDataUrl, toFileDateStamp } from '@/utils/fileExport';
import UiBadge from '@/components/ui/UiBadge.vue';
import SystemBuilderStepPanel, { type StepSelection } from './SystemBuilderStepPanel.vue';
import SystemBuilderBuildSheet, { type BuildSheetItem } from './SystemBuilderBuildSheet.vue';

const props = defineProps<{
  builder: SystemBuilderDetail;
  steps: BuilderStep[];
  /** The builder's active step groups in display order; empty means one ungrouped list. */
  groups: BuilderStepGroup[];
}>();

const cartStore = useCartStore();

const orderedSteps = computed(() =>
  [...props.steps].sort((a, b) => a.display_order - b.display_order)
);

interface StepSection {
  key: string;
  title: string | null;
  steps: BuilderStep[];
}

// Steps under their group headings (group order, then step order), followed by ungrouped steps.
// A step whose group is inactive or missing counts as ungrouped.
const sections = computed<StepSection[]>(() => {
  const groups = [...props.groups].sort((a, b) => a.display_order - b.display_order);
  const groupIds = new Set(groups.map((group) => group.id));
  const result: StepSection[] = groups
    .map((group) => ({
      key: `group-${group.id}`,
      title: decodeHtmlEntities(group.name),
      steps: orderedSteps.value.filter((step) => step.group === group.id)
    }))
    .filter((section) => section.steps.length > 0);

  const ungrouped = orderedSteps.value.filter((step) => step.group === null || !groupIds.has(step.group));
  if (ungrouped.length > 0) {
    result.push({ key: 'ungrouped', title: result.length > 0 ? 'Other Components' : null, steps: ungrouped });
  }
  return result;
});

// Choose/Change swaps the build list for that step's product picker; "Back to build" returns.
const pickingStepId = ref<number | null>(null);
const pickingStep = computed(() => orderedSteps.value.find((s) => s.id === pickingStepId.value) ?? null);
const wizardTopRef = ref<HTMLElement | null>(null);

const scrollToWizardTop = async () => {
  await nextTick();
  wizardTopRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const chooseStep = (step: BuilderStep) => {
  pickingStepId.value = step.id;
  scrollToWizardTop();
};

const backToBuild = () => {
  pickingStepId.value = null;
  scrollToWizardTop();
};

const selections = ref<Record<number, StepSelection | null>>({});

const setSelection = (stepId: number, value: StepSelection | null) => {
  selections.value = { ...selections.value, [stepId]: value };
};

// Picking a product returns to the list, except on multi-quantity steps where the quantity is set in the picker.
const handlePickerChange = (step: BuilderStep, value: StepSelection | null) => {
  const isNewProduct = !!value && value.product.id !== selections.value[step.id]?.product.id;
  setSelection(step.id, value);
  if (isNewProduct && step.maximum_quantity <= 1) backToBuild();
};

const getUnitPrice = (selection: StepSelection): number =>
  getEffectivePrice(selection.product);

const getSelectionTotal = (selection: StepSelection): number =>
  getUnitPrice(selection) * selection.quantity;

const requiredSteps = computed(() => orderedSteps.value.filter((s) => s.is_required));
const missingRequiredSteps = computed(() =>
  requiredSteps.value.filter((s) => !selections.value[s.id])
);
const hasUnavailableSelection = computed(() =>
  Object.values(selections.value).some((selection) =>
    selection ? getProductAvailability(selection.product).buyDisabled : false
  )
);
const canAddToCart = computed(() => missingRequiredSteps.value.length === 0 && !hasUnavailableSelection.value);

const chosenItems = computed(() =>
  orderedSteps.value
    .map((step) => ({ step, selection: selections.value[step.id] ?? null }))
    .filter((entry): entry is { step: BuilderStep; selection: StepSelection } => !!entry.selection)
);

const subtotal = computed(() =>
  chosenItems.value.reduce((sum, entry) => sum + getSelectionTotal(entry.selection), 0)
);

// Save the build as a file: the sheet is rendered off-screen only while a file is being made.
const { toastError } = useToast();
const { exportingFormat, exportElement } = useBuildSheetExport();
const buildSheetRef = ref<{ $el: HTMLElement } | null>(null);
const requestUrl = useRequestURL();
const pageUrl = computed(() => `${requestUrl.origin}${getBuilderPath(props.builder.slug)}`);
const sheetData = ref<{ savedAt: string; items: BuildSheetItem[]; logo: string | null } | null>(null);

const SAVE_FORMATS: { format: BuildSheetFormat; label: string; icon: typeof FileText }[] = [
  { format: 'pdf', label: 'PDF', icon: FileText },
  { format: 'jpg', label: 'JPG', icon: FileImage },
  { format: 'png', label: 'PNG', icon: FileImage }
];

const saveBuild = async (format: BuildSheetFormat) => {
  if (exportingFormat.value || chosenItems.value.length === 0) return;
  exportingFormat.value = format;
  try {
    const savedAt = new Date();
    const [logo, ...photos] = await Promise.all([
      fetchImageAsDataUrl('/logo.png'),
      ...chosenItems.value.map((entry) => fetchImageAsDataUrl(entry.selection.product.images?.[0]))
    ]);
    sheetData.value = {
      savedAt: savedAt.toISOString(),
      logo: logo ?? null,
      items: chosenItems.value.map((entry, index) => ({
        key: entry.step.id,
        stepName: decodeHtmlEntities(entry.step.name),
        productName: decodeHtmlEntities(entry.selection.product.name),
        quantity: entry.selection.quantity,
        unitPrice: getUnitPrice(entry.selection),
        lineTotal: getSelectionTotal(entry.selection),
        photo: photos[index] ?? null
      }))
    };
    await nextTick();
    const element = buildSheetRef.value?.$el;
    if (!element) throw new Error('Build sheet did not render');
    await exportElement(element, format, `${props.builder.slug}-build-${toFileDateStamp(savedAt)}`);
  } catch {
    toastError('Could not save your build. Please try again.');
  } finally {
    exportingFormat.value = null;
    sheetData.value = null;
  }
};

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
    <div ref="wizardTopRef" class="min-w-0 flex flex-col gap-5 scroll-mt-28">
      <!-- Product picker for one step -->
      <template v-if="pickingStep">
        <button
          type="button"
          class="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline cursor-pointer"
          @click="backToBuild"
        >
          <ArrowLeft class="w-4 h-4" />
          Back to build
        </button>

        <SystemBuilderStepPanel
          :key="pickingStep.id"
          :builder-slug="builder.slug"
          :step="pickingStep"
          :model-value="selections[pickingStep.id] ?? null"
          @update:model-value="handlePickerChange(pickingStep, $event)"
        />
      </template>

      <!-- Build list, grouped -->
      <template v-else>
        <section
          v-for="section in sections"
          :key="section.key"
          class="bg-card border rounded-2xl overflow-hidden"
        >
          <h2
            v-if="section.title"
            class="px-4 py-3 border-b bg-muted/40 text-[24px] font-display font-bold text-foreground"
          >
            {{ section.title }}
          </h2>

          <ul class="divide-y divide-border">
            <li
              v-for="step in section.steps"
              :key="step.id"
              class="flex items-center gap-3 sm:gap-4 p-4"
            >
              <div class="w-14 h-14 shrink-0 rounded-xl border bg-muted/30 flex items-center justify-center overflow-hidden">
                <img
                  v-if="selections[step.id]?.product.images?.[0]"
                  :src="selections[step.id]?.product.images[0]"
                  :alt="decodeHtmlEntities(selections[step.id]?.product.name)"
                  class="w-full h-full object-contain"
                  loading="lazy"
                />
                <Package v-else class="w-6 h-6 text-muted-foreground/60" />
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2 flex-wrap">
                  <p class="text-sm font-semibold text-foreground">{{ decodeHtmlEntities(step.name) }}</p>
                  <UiBadge v-if="step.is_required" variant="warning">Required</UiBadge>
                  <span v-else class="text-[10px] uppercase tracking-wide text-muted-foreground">Optional</span>
                </div>

                <template v-if="selections[step.id]">
                  <p class="text-sm text-foreground truncate mt-0.5">
                    {{ decodeHtmlEntities(selections[step.id]!.product.name) }}
                    <span v-if="selections[step.id]!.quantity > 1" class="text-muted-foreground">&times;{{ selections[step.id]!.quantity }}</span>
                  </p>
                  <p class="text-sm font-bold text-foreground">{{ formatCurrency(getSelectionTotal(selections[step.id]!)) }}</p>
                  <UiBadge v-if="getProductAvailability(selections[step.id]!.product).badge" :variant="selections[step.id]!.product.is_out_of_stock ? 'error' : 'warning'" class="mt-1">{{ getProductAvailability(selections[step.id]!.product).badge }}</UiBadge>
                </template>
                <p v-else-if="step.description" class="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                  {{ decodeHtmlEntities(step.description) }}
                </p>
              </div>

              <div class="flex items-center gap-1.5 shrink-0">
                <template v-if="selections[step.id]">
                  <button
                    type="button"
                    class="h-9 px-3 rounded-xl border border-border text-sm font-semibold text-foreground hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
                    @click="chooseStep(step)"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    class="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors cursor-pointer"
                    :title="`Remove ${decodeHtmlEntities(step.name)}`"
                    :aria-label="`Remove ${decodeHtmlEntities(step.name)}`"
                    @click="setSelection(step.id, null)"
                  >
                    <X class="w-4 h-4" />
                  </button>
                </template>
                <button
                  v-else
                  type="button"
                  class="h-9 px-4 rounded-xl border border-primary text-sm font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                  @click="chooseStep(step)"
                >
                  Choose
                </button>
              </div>
            </li>
          </ul>
        </section>
      </template>
    </div>

    <!-- Summary -->
    <aside class="bg-card border rounded-2xl p-4 flex flex-col gap-4 lg:sticky lg:top-24">
      <h2 class="text-[24px] font-display font-bold text-foreground">Your Build</h2>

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
            {{ formatCurrency(getSelectionTotal(entry.selection)) }}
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

      <p v-if="missingRequiredSteps.length > 0" class="text-xs text-muted-foreground">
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
      <p v-else-if="hasUnavailableSelection" class="text-xs text-destructive">
        One of your chosen components is currently unavailable (out of stock or upcoming). Replace it to continue.
      </p>

      <div class="border-t pt-3 flex flex-col gap-2">
        <p class="text-xs font-semibold text-muted-foreground">Save your build</p>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="option in SAVE_FORMATS"
            :key="option.format"
            type="button"
            :disabled="chosenItems.length === 0 || exportingFormat !== null"
            :title="`Save build as ${option.label}`"
            :aria-label="`Save build as ${option.label}`"
            class="inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-border text-sm font-semibold text-foreground hover:border-primary/40 hover:text-primary transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-foreground"
            @click="saveBuild(option.format)"
          >
            <Loader2 v-if="exportingFormat === option.format" class="w-4 h-4 animate-spin" />
            <component :is="option.icon" v-else class="w-4 h-4" />
            {{ option.label }}
          </button>
        </div>
      </div>
    </aside>

    <!-- Build sheet for the saved file; off-screen and hidden from assistive tech, mounted only while saving. -->
    <div v-if="sheetData" class="fixed top-0 -left-[10000px] pointer-events-none" aria-hidden="true">
      <SystemBuilderBuildSheet
        ref="buildSheetRef"
        :builder-name="decodeHtmlEntities(builder.name)"
        :saved-at="sheetData.savedAt"
        :items="sheetData.items"
        :subtotal="subtotal"
        :page-url="pageUrl"
        :logo="sheetData.logo"
      />
    </div>
  </div>
</template>
