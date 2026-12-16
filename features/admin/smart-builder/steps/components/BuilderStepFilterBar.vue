<!-- File: /features/admin/smart-builder/steps/components/BuilderStepFilterBar.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import { Layers, Loader2, X, ChevronDown, Check, Search } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import type { SystemBuilder } from '@/types';
import type { useInfinitePagination } from '@/composables/useInfinitePagination';
import { ALLOWED_PAGE_SIZES, type StepStatusFilter } from '../composables/useBuilderStepReorder';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import UiButton from '@/components/ui/Button.vue';

interface Props {
  canViewBuilders: boolean;
  selectedBuilderId: number | null;
  selectedBuilderLabel: string;
  isLocked: boolean;
  totalCount: number;
  filteredBuilders: SystemBuilder[];
  builderPagination: ReturnType<typeof useInfinitePagination<SystemBuilder>>;
}

defineProps<Props>();

defineEmits<{
  (e: 'toggle'): void;
  (e: 'select', builderId: number | null): void;
  (e: 'apply-manual'): void;
  (e: 'clear-manual'): void;
}>();

const isOpen = defineModel<boolean>('isOpen', { required: true });
const filterText = defineModel<string>('filterText', { required: true });
const manualBuilderIdInput = defineModel<string>('manualBuilderIdInput', { required: true });
const statusFilter = defineModel<StepStatusFilter>('statusFilter', { required: true });
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });

const toolbarBuilderContainerRef = ref<HTMLElement | null>(null);
const toolbarBuilderSearchRef = ref<HTMLInputElement | null>(null);

defineExpose({ toolbarBuilderContainerRef, toolbarBuilderSearchRef });
</script>

<template>
  <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <!-- Left: Builder Context Selector -->
    <div class="flex flex-wrap items-center gap-2.5 min-w-0">
      <div class="flex items-center gap-2 shrink-0">
        <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
          <Layers class="w-4 h-4" />
        </div>
        <span class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Builder:
        </span>
      </div>

      <!-- Case 1: User has system_builder_api.view_builder (Paginated Builder Dropdown) -->
      <div
        v-if="canViewBuilders"
        ref="toolbarBuilderContainerRef"
        class="relative flex items-center gap-1.5 min-w-0"
      >
        <button
          type="button"
          class="h-9 px-3 bg-background border border-input rounded-lg text-xs font-semibold text-foreground flex items-center justify-between gap-2 min-w-[200px] sm:min-w-[240px] max-w-xs hover:bg-muted/40 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          :aria-expanded="isOpen"
          :disabled="isLocked"
          @click="$emit('toggle')"
        >
          <span class="truncate">
            {{ selectedBuilderId !== null ? selectedBuilderLabel : 'All Builders' }}
          </span>
          <ChevronDown :class="['w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform', isOpen && 'rotate-180']" />
        </button>

        <button
          v-if="selectedBuilderId !== null"
          type="button"
          class="h-9 w-9 border border-input rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer disabled:opacity-50"
          title="Clear builder context filter"
          aria-label="Clear builder context filter"
          :disabled="isLocked"
          @click="$emit('select', null)"
        >
          <X class="w-3.5 h-3.5" />
        </button>

        <!-- Paginated Dropdown Menu -->
        <div
          v-if="isOpen"
          class="absolute left-0 top-full mt-1.5 z-40 w-72 sm:w-80 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
        >
          <div class="p-2 border-b border-border bg-muted/20">
            <div class="relative">
              <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref="toolbarBuilderSearchRef"
                v-model="filterText"
                type="text"
                placeholder="Filter loaded builders..."
                class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
              />
            </div>
          </div>

          <div class="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            <button
              type="button"
              :class="cn(
                'w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer',
                selectedBuilderId === null ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
              )"
              @click="$emit('select', null)"
            >
              <span>All Builders</span>
              <Check v-if="selectedBuilderId === null" class="w-3.5 h-3.5 shrink-0" />
            </button>

            <button
              v-for="b in filteredBuilders"
              :key="b.id"
              type="button"
              :class="cn(
                'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                selectedBuilderId === b.id ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
              )"
              @click="$emit('select', b.id)"
            >
              <div class="min-w-0">
                <p class="font-semibold truncate">{{ decodeHtmlEntities(b.name) }}</p>
                <p class="text-[10px] font-mono text-muted-foreground truncate">
                  #{{ b.id }} · {{ b.slug }}{{ b.is_active ? '' : ' · Inactive' }}
                </p>
              </div>
              <Check v-if="selectedBuilderId === b.id" class="w-3.5 h-3.5 shrink-0" />
            </button>

            <div
              v-if="builderPagination.isLoading.value && builderPagination.items.value.length === 0"
              class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
            >
              <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
              <span>Loading builders...</span>
            </div>

            <div
              v-else-if="filteredBuilders.length === 0 && !builderPagination.isLoading.value"
              class="py-3 text-center text-xs text-muted-foreground"
            >
              No loaded builders match your filter.
            </div>

            <UiInfiniteScroll
              :has-more="builderPagination.hasMore.value"
              :is-loading="builderPagination.isFetchingNextPage.value"
              :error="builderPagination.error.value"
              end-text="All builders loaded"
              @load-more="builderPagination.loadNextPage"
              @retry="builderPagination.loadNextPage"
            />
          </div>
        </div>
      </div>

      <!-- Case 2: User lacks view_builder permission (Numeric Builder ID context input) -->
      <form
        v-else
        class="flex flex-wrap items-center gap-2"
        @submit.prevent="$emit('apply-manual')"
      >
        <span
          v-if="selectedBuilderId !== null"
          class="text-xs font-semibold text-foreground px-2.5 py-1.5 rounded-lg bg-muted/50 border border-border"
        >
          Builder #{{ selectedBuilderId }}
        </span>
        <input
          v-model="manualBuilderIdInput"
          type="number"
          min="1"
          step="1"
          placeholder="Builder ID"
          aria-label="Numeric Builder ID"
          class="h-9 w-28 px-2.5 bg-background border border-input rounded-lg text-xs font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20"
          :disabled="isLocked"
        />
        <UiButton
          type="submit"
          variant="outline"
          class="h-9 px-3 rounded-lg text-xs font-bold border-border"
          :disabled="isLocked"
        >
          Apply ID
        </UiButton>
        <button
          v-if="selectedBuilderId !== null"
          type="button"
          class="h-9 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          :disabled="isLocked"
          @click="$emit('clear-manual')"
        >
          Clear
        </button>
      </form>

      <span v-if="selectedBuilderId !== null" class="text-[11px] text-muted-foreground">
        {{ totalCount }} {{ totalCount === 1 ? 'step' : 'steps' }}
      </span>
    </div>

    <!-- Right: Documented is_active Filter & Standard Page-Size Selector -->
    <div class="flex flex-wrap items-center gap-3 self-end lg:self-center">
      <div class="flex items-center gap-2">
        <label for="steps-status-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
          Status:
        </label>
        <select
          id="steps-status-filter"
          v-model="statusFilter"
          :disabled="isLocked"
          class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div class="flex items-center gap-1.5 border-l border-border pl-2.5">
        <label for="steps-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">
          Show:
        </label>
        <select
          id="steps-page-size"
          v-model="itemsPerPage"
          :disabled="isLocked"
          class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <option v-for="size in ALLOWED_PAGE_SIZES" :key="size" :value="size">
            {{ size }} / page
          </option>
        </select>
      </div>
    </div>
  </div>
</template>
