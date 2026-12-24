<!-- File: /features/admin/products/components/ProductBrandFilter.vue -->
<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { Search, Tag, ChevronDown, Check, Loader2 } from 'lucide-vue-next';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import { decodeHtmlEntities } from '@/utils';
import type { Brand } from '@/types';

const props = defineProps<{
  selectedBrandIds: string[];
  buttonLabel: string;
  brands: Brand[];
  isLoading: boolean;
  hasMore: boolean;
  isFetchingNext: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'open'): void;
  (e: 'toggle', brandId: string | number): void;
  (e: 'clear'): void;
  (e: 'load-more'): void;
}>();

// Sentinel id for "no brand assigned" products, selectable alongside
// real brand ids in the same multi-select.
const NO_BRAND_ID = '0';

// Prefers the real API's product_count; falls back to the mock-only
// productCount so counts still show up when developing against mock data.
const brandProductCount = (brand: Brand): number | undefined => {
  return brand.product_count ?? brand.productCount;
};

const brandSearchQuery = defineModel<string>('search', { required: true });

const isBrandDropdownOpen = ref(false);
const brandDropdownRef = ref<HTMLElement | null>(null);
const brandDropdownTriggerRef = ref<HTMLButtonElement | null>(null);
const brandSearchInputRef = ref<HTMLInputElement | null>(null);

const toggleBrandDropdown = async () => {
  isBrandDropdownOpen.value = !isBrandDropdownOpen.value;
  if (isBrandDropdownOpen.value) {
    emit('open');
    await nextTick();
    brandSearchInputRef.value?.focus();
  } else {
    brandDropdownTriggerRef.value?.focus();
  }
};

const closeBrandDropdown = (restoreFocus = false) => {
  if (isBrandDropdownOpen.value) {
    isBrandDropdownOpen.value = false;
    if (restoreFocus) {
      nextTick(() => {
        brandDropdownTriggerRef.value?.focus();
      });
    }
  }
};

const isBrandSelected = (brandId: string | number) => {
  return props.selectedBrandIds.includes(String(brandId));
};

// Document click / keyboard listeners for popover dismiss
const onDocumentClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement | null;
  if (isBrandDropdownOpen.value && brandDropdownRef.value && !brandDropdownRef.value.contains(target)) {
    closeBrandDropdown();
  }
};

const onDocumentKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    if (isBrandDropdownOpen.value) {
      closeBrandDropdown(true);
      e.stopPropagation();
    }
  }
};

onMounted(() => {
  if (typeof window !== 'undefined') {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
  }
});

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    document.removeEventListener('click', onDocumentClick);
    document.removeEventListener('keydown', onDocumentKeydown);
  }
});

defineExpose({ close: closeBrandDropdown });
</script>

<template>
  <div ref="brandDropdownRef" class="relative">
    <button
      ref="brandDropdownTriggerRef"
      type="button"
      @click.stop="toggleBrandDropdown"
      :aria-expanded="isBrandDropdownOpen"
      class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-xs font-medium cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 transition-all flex items-center justify-between gap-2 min-w-[150px]"
      :class="selectedBrandIds.length > 0 ? 'border-primary/50 text-foreground font-semibold' : 'text-muted-foreground'"
    >
      <div class="flex items-center gap-1.5 truncate">
        <Tag class="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span class="truncate">{{ buttonLabel }}</span>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <span
          v-if="selectedBrandIds.length > 0"
          class="px-1.5 py-0.5 text-[10px] font-bold bg-primary text-primary-foreground rounded-full leading-none"
        >
          {{ selectedBrandIds.length }}
        </span>
        <ChevronDown :class="['w-3.5 h-3.5 transition-transform duration-200', isBrandDropdownOpen && 'rotate-180']" />
      </div>
    </button>

    <!-- Brand Options Popover Menu -->
    <div
      v-if="isBrandDropdownOpen"
      @click.stop
      @keydown.esc.stop="closeBrandDropdown(true)"
      class="absolute left-0 z-30 mt-1.5 w-72 sm:w-80 max-w-[calc(100vw-2rem)] bg-card border border-border rounded-xl shadow-lg p-2 text-xs font-medium animate-in fade-in zoom-in-95 duration-150"
    >
      <!-- Brand Search Input inside Popover -->
      <div class="relative mb-2">
        <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          ref="brandSearchInputRef"
          v-model="brandSearchQuery"
          type="text"
          placeholder="Search brands..."
          class="w-full h-8 pl-8 pr-2.5 text-xs bg-muted/50 border border-input rounded-lg text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring/20"
        />
      </div>

      <!-- Clear / Select All action -->
      <div class="flex items-center justify-between px-1 py-1 mb-1 border-b border-border/60 text-[11px]">
        <span class="text-muted-foreground font-semibold">Filter by Brand</span>
        <button
          v-if="selectedBrandIds.length > 0"
          type="button"
          @click="$emit('clear')"
          class="text-primary hover:underline font-bold cursor-pointer"
        >
          Clear all ({{ selectedBrandIds.length }})
        </button>
      </div>

      <!-- Brands Infinite List -->
      <div class="max-h-60 overflow-y-auto space-y-0.5 p-0.5 scrollbar-thin">
        <button
          type="button"
          @click="$emit('clear')"
          :class="[
            'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer gap-2',
            selectedBrandIds.length === 0 ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted text-foreground'
          ]"
        >
          <div class="flex items-center gap-2 truncate min-w-0">
            <div
              class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
              :class="selectedBrandIds.length === 0 ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background'"
            >
              <Check v-if="selectedBrandIds.length === 0" class="w-3 h-3 stroke-[3]" />
            </div>
            <span class="truncate">All Brands</span>
          </div>
        </button>

        <!-- Products with no brand assigned (sentinel id "0") -->
        <button
          type="button"
          @click="$emit('toggle', NO_BRAND_ID)"
          :class="[
            'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer gap-2',
            isBrandSelected(NO_BRAND_ID) ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted text-foreground'
          ]"
        >
          <div class="flex items-center gap-2 truncate min-w-0">
            <div
              class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
              :class="isBrandSelected(NO_BRAND_ID) ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background'"
            >
              <Check v-if="isBrandSelected(NO_BRAND_ID)" class="w-3 h-3 stroke-[3]" />
            </div>
            <span class="truncate italic text-muted-foreground">No brand</span>
          </div>
        </button>

        <button
          v-for="brand in brands"
          :key="brand.id"
          type="button"
          @click="$emit('toggle', brand.id)"
          :class="[
            'w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer gap-2',
            isBrandSelected(brand.id) ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted text-foreground'
          ]"
        >
          <div class="flex items-center gap-2 truncate min-w-0">
            <div
              class="w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors"
              :class="isBrandSelected(brand.id) ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background'"
            >
              <Check v-if="isBrandSelected(brand.id)" class="w-3 h-3 stroke-[3]" />
            </div>
            <span class="truncate">{{ decodeHtmlEntities(brand.name) }}</span>
          </div>
          <span
            v-if="brandProductCount(brand) !== undefined"
            class="text-[10px] text-muted-foreground font-mono shrink-0 ml-1"
          >
            {{ brandProductCount(brand) }}
          </span>
        </button>

        <!-- Loading spinner when initial loading -->
        <div v-if="isLoading && brands.length === 0" class="py-4 text-center text-muted-foreground flex items-center justify-center gap-2 text-xs">
          <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
          <span>Loading brands...</span>
        </div>

        <!-- Infinite Scroll Sentinel for Next Brand Pages -->
        <UiInfiniteScroll
          :has-more="hasMore"
          :is-loading="isFetchingNext"
          :error="error"
          @load-more="$emit('load-more')"
          @retry="$emit('load-more')"
        />
      </div>
    </div>
  </div>
</template>
