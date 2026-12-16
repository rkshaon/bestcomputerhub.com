<!-- File: /features/admin/smart-builder/steps/components/BuilderStepsTable.vue -->
<script setup lang="ts">
import { Layers, Plus, Eye, Pencil, Power, Trash2, Loader2, GripVertical, ArrowUp, ArrowDown } from 'lucide-vue-next';
import { cn, decodeHtmlEntities } from '@/utils';
import type { BuilderStep } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';

interface Props {
  columns: UiTableColumn<BuilderStep>[];
  steps: BuilderStep[];
  isLoading: boolean;
  rowAttrs: (item: BuilderStep) => Record<string, any>;
  rowClass: (item: BuilderStep) => string;
  selectedBuilderId: number | null;
  hasUnsavedOrderChanges: boolean;
  isSavingOrder: boolean;
  canViewSteps: boolean;
  canEditStep: boolean;
  canDeleteStep: boolean;
  canLaunchCreate: boolean;
  togglingStepId: number | null;
  togglingRequiredStepId: number | null;
  totalPages: number;
  totalCount: number;
  itemsPerPage: number;
  getBuilderLabel: (builderId: number | null | undefined) => string;
  getGroupLabel: (groupId: number | null | undefined) => string;
}

defineProps<Props>();

defineEmits<{
  (e: 'move-up', index: number): void;
  (e: 'move-down', index: number): void;
  (e: 'view', id: number): void;
  (e: 'edit', id: number): void;
  (e: 'delete', id: number): void;
  (e: 'create'): void;
  (e: 'select-builder', builderId: number): void;
  (e: 'toggle-required', step: BuilderStep): void;
  (e: 'toggle-active', step: BuilderStep): void;
}>();

const currentPage = defineModel<number>('currentPage', { required: true });
</script>

<template>
  <UiTable
    :columns="columns"
    :data="steps"
    :loading="isLoading"
    key-field="id"
    :row-attrs="rowAttrs"
    :row-class="rowClass"
  >
    <!-- Reorder Controls Column (only shown when safe sibling reordering is active) -->
    <template #cell-reorder="{ item, index }">
      <div class="flex items-center justify-center gap-1">
        <span
          class="p-1 rounded text-muted-foreground cursor-grab active:cursor-grabbing"
          title="Drag row to reorder step"
        >
          <GripVertical class="w-4 h-4" />
        </span>
        <div class="flex flex-col gap-0.5">
          <button
            type="button"
            class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
            :disabled="index === 0 || isSavingOrder"
            :title="`Move ${decodeHtmlEntities(item.name)} up`"
            :aria-label="`Move ${decodeHtmlEntities(item.name)} up`"
            @click.stop="$emit('move-up', index)"
          >
            <ArrowUp class="w-3 h-3" />
          </button>
          <button
            type="button"
            class="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-20 disabled:hover:bg-transparent transition-colors cursor-pointer"
            :disabled="index === steps.length - 1 || isSavingOrder"
            :title="`Move ${decodeHtmlEntities(item.name)} down`"
            :aria-label="`Move ${decodeHtmlEntities(item.name)} down`"
            @click.stop="$emit('move-down', index)"
          >
            <ArrowDown class="w-3 h-3" />
          </button>
        </div>
      </div>
    </template>

    <!-- Display Order Column -->
    <template #cell-display_order="{ item }">
      <span class="font-mono tabular-nums text-xs font-bold text-foreground">
        {{ item.display_order }}
      </span>
    </template>

    <!-- Name Column -->
    <template #cell-name="{ item }">
      <div class="min-w-0 max-w-xs">
        <button
          type="button"
          class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
          @click="$emit('view', item.id)"
        >
          {{ decodeHtmlEntities(item.name) }}
        </button>
        <p
          v-if="item.description"
          class="text-[11px] text-muted-foreground line-clamp-1 mt-0.5"
        >
          {{ decodeHtmlEntities(item.description) }}
        </p>
      </div>
    </template>

    <!-- Slug Column -->
    <template #cell-slug="{ item }">
      <code class="font-mono text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-md border border-border/80">
        {{ item.slug }}
      </code>
    </template>

    <!-- Parent Builder Column -->
    <template #cell-builder="{ item }">
      <button
        v-if="selectedBuilderId !== item.builder && !hasUnsavedOrderChanges && !isSavingOrder"
        type="button"
        class="text-xs font-medium text-foreground hover:text-primary transition-colors text-left cursor-pointer"
        :title="`Filter steps by ${getBuilderLabel(item.builder)}`"
        @click="$emit('select-builder', item.builder)"
      >
        {{ getBuilderLabel(item.builder) }}
      </button>
      <span v-else class="text-xs text-muted-foreground">
        {{ getBuilderLabel(item.builder) }}
      </span>
    </template>

    <!-- Required / Optional Column -->
    <template #cell-is_required="{ item }">
      <button
        v-if="canEditStep"
        type="button"
        role="switch"
        :aria-checked="item.is_required"
        :aria-label="item.is_required ? `Make ${decodeHtmlEntities(item.name)} optional` : `Make ${decodeHtmlEntities(item.name)} required`"
        :title="item.is_required ? 'Make step optional' : 'Make step required'"
        :disabled="togglingRequiredStepId !== null || isSavingOrder"
        class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        :class="item.is_required ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-muted'"
        @click="$emit('toggle-required', item)"
      >
        <Loader2 v-if="togglingRequiredStepId === item.id" class="w-3.5 h-3.5 animate-spin" />
        <span>{{ item.is_required ? 'Required' : 'Optional' }}</span>
      </button>
      <span
        v-else
        class="text-xs font-semibold"
        :class="item.is_required ? 'text-primary' : 'text-muted-foreground'"
      >
        {{ item.is_required ? 'Required' : 'Optional' }}
      </span>
    </template>

    <!-- Group Column -->
    <template #cell-group="{ item }">
      <span class="text-xs font-semibold" :class="item.group !== null ? 'text-foreground' : 'text-muted-foreground'">
        {{ getGroupLabel(item.group) }}
      </span>
    </template>

    <!-- Min / Max Quantity Column -->
    <template #cell-quantity="{ item }">
      <span class="font-mono tabular-nums text-xs text-foreground">
        {{ item.minimum_quantity }} – {{ item.maximum_quantity }}
      </span>
    </template>

    <!-- Status Column -->
    <template #cell-is_active="{ item }">
      <button
        v-if="canEditStep"
        type="button"
        role="switch"
        :aria-checked="item.is_active"
        :aria-label="item.is_active ? `Deactivate ${decodeHtmlEntities(item.name)}` : `Activate ${decodeHtmlEntities(item.name)}`"
        :title="item.is_active ? 'Deactivate step' : 'Activate step'"
        :disabled="togglingStepId !== null || isSavingOrder"
        class="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-muted/60 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        @click="$emit('toggle-active', item)"
      >
        <span
          :class="cn(
            'relative inline-flex h-5 w-9 shrink-0 rounded-full border border-border transition-colors',
            item.is_active ? 'bg-primary' : 'bg-muted'
          )"
        >
          <span
            :class="cn(
              'absolute top-0.5 h-3.5 w-3.5 rounded-full bg-background shadow transition-transform',
              item.is_active ? 'translate-x-[18px]' : 'translate-x-0.5'
            )"
          />
        </span>
        <Loader2 v-if="togglingStepId === item.id" class="w-3.5 h-3.5 animate-spin text-muted-foreground" />
        <span
          v-else
          class="text-[11px] font-semibold"
          :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
        >
          {{ item.is_active ? 'Active' : 'Inactive' }}
        </span>
      </button>
      <span
        v-else
        class="text-[11px] font-semibold"
        :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
      >
        {{ item.is_active ? 'Active' : 'Inactive' }}
      </span>
    </template>

    <!-- Actions Column -->
    <template #cell-actions="{ item }">
      <div class="flex items-center justify-end gap-1">
        <button
          v-if="canViewSteps"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title="View step details"
          aria-label="View step details"
          @click="$emit('view', item.id)"
        >
          <Eye class="w-4 h-4" />
        </button>
        <button
          v-if="canEditStep"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="Edit step"
          aria-label="Edit step"
          @click="$emit('edit', item.id)"
        >
          <Pencil class="w-4 h-4" />
        </button>
        <button
          v-if="canEditStep"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          :title="item.is_active ? 'Deactivate step' : 'Activate step'"
          :aria-label="item.is_active ? 'Deactivate step' : 'Activate step'"
          :disabled="togglingStepId !== null || isSavingOrder"
          @click="$emit('toggle-active', item)"
        >
          <Loader2 v-if="togglingStepId === item.id" class="w-4 h-4 animate-spin" />
          <Power v-else class="w-4 h-4" />
        </button>
        <button
          v-if="canDeleteStep"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          title="Delete step"
          aria-label="Delete step"
          @click="$emit('delete', item.id)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </template>

    <!-- Empty State -->
    <template #empty>
      <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
        <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
          <Layers class="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <p class="font-display font-medium text-lg text-foreground">No Builder Steps Found</p>
          <p class="text-xs max-w-sm mx-auto mt-1">
            {{
              selectedBuilderId !== null
                ? `No steps match the current filter for ${getBuilderLabel(selectedBuilderId)}.`
                : 'Create a builder step or adjust your status filter to view configured steps.'
            }}
          </p>
        </div>
        <UiButton
          v-if="canLaunchCreate"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="$emit('create')"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Step</span>
        </UiButton>
      </div>
    </template>

    <!-- Pagination Footer -->
    <template #footer>
      <UiPagination
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="steps"
        prefix-label="Showing"
        variant="footer"
      />
    </template>
  </UiTable>
</template>
