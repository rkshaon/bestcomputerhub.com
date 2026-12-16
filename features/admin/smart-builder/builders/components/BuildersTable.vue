<!-- File: /features/admin/smart-builder/builders/components/BuildersTable.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Cpu, Plus, Eye, Pencil, Power, Trash2, Loader2 } from 'lucide-vue-next';
import { cn, decodeHtmlEntities, formatDate } from '@/utils';
import type { SystemBuilder } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';

/**
 * Paginated builders table: name/slug/status/created cells, the status switch,
 * row actions, empty state and pagination footer. Presentational; the page
 * owns the data, permissions and every action (emits `view`, `edit`, `delete`,
 * `toggle-active`, `create`; `v-model:current-page`).
 */
const props = defineProps<{
  builders: SystemBuilder[];
  isLoading: boolean;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  togglingSlug: string | null;
  totalPages: number;
  totalCount: number;
  itemsPerPage: number;
}>();

const emit = defineEmits<{
  (e: 'view', slug: string): void;
  (e: 'edit', slug: string): void;
  (e: 'delete', slug: string): void;
  (e: 'toggle-active', builder: SystemBuilder): void;
  (e: 'create'): void;
}>();

const currentPage = defineModel<number>('currentPage', { required: true });

const tableColumns = computed<UiTableColumn<SystemBuilder>[]>(() => {
  const cols: UiTableColumn<SystemBuilder>[] = [
    { key: 'name', label: 'Builder', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'slug', label: 'Slug', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'is_active', label: 'Status', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' },
    { key: 'created_at', label: 'Created', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3' }
  ];

  if (props.canView || props.canEdit || props.canDelete) {
    cols.push({
      key: 'actions',
      label: 'Actions',
      align: 'right',
      headerClass: 'px-4 py-3 text-right',
      cellClass: 'px-4 py-3 text-right'
    });
  }

  return cols;
});
</script>

<template>
  <UiTable
    :columns="tableColumns"
    :data="builders"
    :loading="isLoading"
    key-field="id"
  >
    <!-- Name Column -->
    <template #cell-name="{ item }">
      <div class="flex items-start gap-3 max-w-md">
        <div class="w-8 h-8 bg-primary/10 text-primary border border-primary/20 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
          <Cpu class="w-4 h-4" />
        </div>
        <div class="min-w-0">
          <button
            type="button"
            class="text-xs font-bold text-foreground hover:text-primary transition-colors text-left leading-tight cursor-pointer"
            @click="emit('view', item.slug)"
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
      </div>
    </template>

    <!-- Slug Column -->
    <template #cell-slug="{ item }">
      <code class="font-mono text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-md border border-border/80 font-semibold">
        {{ item.slug }}
      </code>
    </template>

    <!-- Status Column -->
    <template #cell-is_active="{ item }">
      <button
        v-if="canEdit"
        type="button"
        role="switch"
        :aria-checked="item.is_active"
        :aria-label="item.is_active ? `Deactivate ${decodeHtmlEntities(item.name)}` : `Activate ${decodeHtmlEntities(item.name)}`"
        :title="item.is_active ? 'Deactivate builder' : 'Activate builder'"
        :disabled="togglingSlug !== null"
        class="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-muted/60 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        @click="emit('toggle-active', item)"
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
        <Loader2 v-if="togglingSlug === item.slug" class="w-3.5 h-3.5 animate-spin text-muted-foreground" />
        <span
          v-else
          class="text-[10px] uppercase font-bold tracking-widest"
          :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
        >
          {{ item.is_active ? 'Active' : 'Inactive' }}
        </span>
      </button>
      <div v-else class="inline-flex items-center gap-2">
        <span
          :class="cn(
            'w-2 h-2 rounded-full ring-4',
            item.is_active
              ? 'bg-emerald-500 ring-emerald-500/10'
              : 'bg-muted-foreground/30 ring-muted-foreground/10'
          )"
        />
        <span
          class="text-[10px] uppercase font-bold tracking-widest"
          :class="item.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'"
        >
          {{ item.is_active ? 'Active' : 'Inactive' }}
        </span>
      </div>
    </template>

    <!-- Created Column -->
    <template #cell-created_at="{ item }">
      <span class="font-mono text-xs text-muted-foreground">
        {{ formatDate(item.created_at) }}
      </span>
    </template>

    <!-- Actions Column (rendered inside UiTable overflow popover) -->
    <template #cell-actions="{ item }">
      <div class="flex items-center justify-end gap-1">
        <button
          v-if="canView"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title="View builder details"
          aria-label="View builder details"
          @click="emit('view', item.slug)"
        >
          <Eye class="w-4 h-4" />
        </button>
        <button
          v-if="canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          title="Edit builder"
          aria-label="Edit builder"
          @click="emit('edit', item.slug)"
        >
          <Pencil class="w-4 h-4" />
        </button>
        <button
          v-if="canEdit"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          :title="item.is_active ? 'Deactivate builder' : 'Activate builder'"
          :aria-label="item.is_active ? 'Deactivate builder' : 'Activate builder'"
          :disabled="togglingSlug !== null"
          @click="emit('toggle-active', item)"
        >
          <Loader2 v-if="togglingSlug === item.slug" class="w-4 h-4 animate-spin" />
          <Power v-else class="w-4 h-4" />
        </button>
        <button
          v-if="canDelete"
          type="button"
          class="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          title="Delete builder"
          aria-label="Delete builder"
          @click="emit('delete', item.slug)"
        >
          <Trash2 class="w-4 h-4" />
        </button>
      </div>
    </template>

    <!-- Empty State -->
    <template #empty>
      <div class="flex flex-col items-center justify-center gap-4 text-muted-foreground py-12">
        <div class="w-16 h-16 rounded-2xl bg-muted/50 border border-border flex items-center justify-center">
          <Cpu class="w-7 h-7 text-muted-foreground" />
        </div>
        <div>
          <p class="font-display font-medium text-lg text-foreground">No Builders Found</p>
          <p class="text-xs max-w-sm mx-auto mt-1">
            Create your first smart builder configuration to organize PC builder steps and component categories.
          </p>
        </div>
        <UiButton
          v-if="canCreate"
          variant="primary"
          class="rounded-xl h-9 px-4 gap-1.5 font-bold text-xs"
          @click="emit('create')"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Add Builder</span>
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
        item-label="builders"
        prefix-label="Showing"
        variant="footer"
      />
    </template>
  </UiTable>
</template>
