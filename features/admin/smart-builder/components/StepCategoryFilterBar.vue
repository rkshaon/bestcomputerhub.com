<!-- File: /features/admin/smart-builder/components/StepCategoryFilterBar.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import { FolderTree, Loader2, X, ChevronDown, Check, Search } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import type { BuilderStep } from '@/types';
import UiButton from '@/components/ui/Button.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';
import { ALLOWED_PAGE_SIZES } from '@/features/admin/smart-builder/stepCategoryHelpers';
import type { StatusFilter } from '@/features/admin/smart-builder/stepCategoryHelpers';

interface Props {
  canViewSteps: boolean;
  selectedStepId: number | null;
  selectedStepLabel: string;
  locked: boolean;
  totalCount: number;
  steps: BuilderStep[];
  stepsLoading: boolean;
  stepsLoadedCount: number;
  hasMoreSteps: boolean;
  isFetchingMoreSteps: boolean;
  stepsError: string | null;
}

defineProps<Props>();

defineEmits<{
  (e: 'toggle'): void;
  (e: 'select-step', stepId: number | null): void;
  (e: 'apply-manual-id'): void;
  (e: 'clear-manual-id'): void;
  (e: 'load-more'): void;
}>();

const isToolbarStepOpen = defineModel<boolean>('open', { required: true });
const toolbarStepFilterText = defineModel<string>('filterText', { required: true });
const manualStepIdInput = defineModel<string>('manualStepId', { required: true });
const statusFilter = defineModel<StatusFilter>('status', { required: true });
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });

const toolbarStepContainerRef = ref<HTMLElement | null>(null);
const toolbarStepSearchRef = ref<HTMLInputElement | null>(null);

const focusSearch = () => toolbarStepSearchRef.value?.focus();

defineExpose({ toolbarContainer: toolbarStepContainerRef, focusSearch });
</script>

<template>
  <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <!-- Left: Parent Step Context Selector -->
    <div class="flex flex-wrap items-center gap-2.5 min-w-0">
      <div class="flex items-center gap-2 shrink-0">
        <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
          <FolderTree class="w-4 h-4" />
        </div>
        <span class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Builder Step:
        </span>
      </div>

      <!-- Case 1: User has system_builder_api.view_builderstep (Paginated Step Dropdown) -->
      <div
        v-if="canViewSteps"
        ref="toolbarStepContainerRef"
        class="relative flex items-center gap-1.5 min-w-0"
      >
        <button
          type="button"
          class="h-9 px-3 bg-background border border-input rounded-lg text-xs font-semibold text-foreground flex items-center justify-between gap-2 min-w-[200px] sm:min-w-[240px] max-w-xs hover:bg-muted/40 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          :aria-expanded="isToolbarStepOpen"
          :disabled="locked"
          @click="$emit('toggle')"
        >
          <span class="truncate">
            {{ selectedStepId !== null ? selectedStepLabel : 'All Steps' }}
          </span>
          <ChevronDown :class="['w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform', isToolbarStepOpen && 'rotate-180']" />
        </button>

        <button
          v-if="selectedStepId !== null"
          type="button"
          class="h-9 w-9 border border-input rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer disabled:opacity-50"
          title="Clear builder step filter"
          aria-label="Clear builder step filter"
          :disabled="locked"
          @click="$emit('select-step', null)"
        >
          <X class="w-3.5 h-3.5" />
        </button>

        <!-- Paginated Dropdown Menu -->
        <div
          v-if="isToolbarStepOpen"
          class="absolute left-0 top-full mt-1.5 z-40 w-72 sm:w-80 bg-card border border-border rounded-xl shadow-lg overflow-hidden"
        >
          <div class="p-2 border-b border-border bg-muted/20">
            <div class="relative">
              <Search class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref="toolbarStepSearchRef"
                v-model="toolbarStepFilterText"
                type="text"
                placeholder="Filter loaded steps..."
                class="w-full h-8 pl-8 pr-2.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/20"
              />
            </div>
          </div>

          <div class="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            <button
              type="button"
              :class="cn(
                'w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer',
                selectedStepId === null ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
              )"
              @click="$emit('select-step', null)"
            >
              <span>All Steps</span>
              <Check v-if="selectedStepId === null" class="w-3.5 h-3.5 shrink-0" />
            </button>

            <button
              v-for="s in steps"
              :key="s.id"
              type="button"
              :class="cn(
                'w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer',
                selectedStepId === s.id ? 'bg-primary/10 text-primary font-bold' : 'text-foreground hover:bg-muted'
              )"
              @click="$emit('select-step', s.id)"
            >
              <div class="min-w-0">
                <p class="font-semibold truncate">{{ decodeHtmlEntities(s.name) }}</p>
                <p class="text-[10px] font-mono text-muted-foreground truncate">
                  #{{ s.id }} · {{ s.slug }} · Builder #{{ s.builder }}{{ s.is_active ? '' : ' · Inactive' }}
                </p>
              </div>
              <Check v-if="selectedStepId === s.id" class="w-3.5 h-3.5 shrink-0" />
            </button>

            <div
              v-if="stepsLoading && stepsLoadedCount === 0"
              class="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2"
            >
              <Loader2 class="w-3.5 h-3.5 animate-spin text-primary" />
              <span>Loading steps...</span>
            </div>

            <div
              v-else-if="steps.length === 0 && !stepsLoading"
              class="py-3 text-center text-xs text-muted-foreground"
            >
              No loaded steps match your filter.
            </div>

            <UiInfiniteScroll
              :has-more="hasMoreSteps"
              :is-loading="isFetchingMoreSteps"
              :error="stepsError"
              end-text="All steps loaded"
              @load-more="$emit('load-more')"
              @retry="$emit('load-more')"
            />
          </div>
        </div>
      </div>

      <!-- Case 2: User lacks view_builderstep permission (Numeric Step ID context input) -->
      <form
        v-else
        class="flex flex-wrap items-center gap-2"
        @submit.prevent="$emit('apply-manual-id')"
      >
        <span
          v-if="selectedStepId !== null"
          class="text-xs font-semibold text-foreground px-2.5 py-1.5 rounded-lg bg-muted/50 border border-border"
        >
          Step #{{ selectedStepId }}
        </span>
        <input
          v-model="manualStepIdInput"
          type="number"
          min="1"
          step="1"
          placeholder="Step ID"
          aria-label="Numeric Builder Step ID"
          class="h-9 w-28 px-2.5 bg-background border border-input rounded-lg text-xs font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20"
          :disabled="locked"
        />
        <UiButton
          type="submit"
          variant="outline"
          class="h-9 px-3 rounded-lg text-xs font-bold border-border"
          :disabled="locked"
        >
          Apply ID
        </UiButton>
        <button
          v-if="selectedStepId !== null"
          type="button"
          class="h-9 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          :disabled="locked"
          @click="$emit('clear-manual-id')"
        >
          Clear
        </button>
      </form>

      <span v-if="selectedStepId !== null" class="text-[11px] text-muted-foreground">
        {{ totalCount }} {{ totalCount === 1 ? 'category' : 'categories' }}
      </span>
    </div>

    <!-- Right: Documented is_active List Filter & Standard Page-Size Selector -->
    <div class="flex flex-wrap items-center gap-3 self-end lg:self-center">
      <div class="flex items-center gap-2">
        <label for="step-categories-status-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
          Status:
        </label>
        <select
          id="step-categories-status-filter"
          v-model="statusFilter"
          :disabled="locked"
          class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div class="flex items-center gap-1.5 border-l border-border pl-2.5">
        <label for="step-categories-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">
          Show:
        </label>
        <select
          id="step-categories-page-size"
          v-model="itemsPerPage"
          :disabled="locked"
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
