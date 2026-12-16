<!-- File: /features/admin/cms/navigation/components/NavigationMenusTable.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Edit2, Trash2, ListTree } from 'lucide-vue-next';
import type { CmsNavigationMenu } from '@/types/cms';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';

defineProps<{
  menus: CmsNavigationMenu[];
  loading: boolean;
  selectedMenuId: number | null;
  canEdit: boolean;
  canDelete: boolean;
  totalCount: number;
  totalPages: number;
  itemsPerPage: number;
}>();

defineEmits<{
  (e: 'select', id: number): void;
  (e: 'edit', menu: CmsNavigationMenu): void;
  (e: 'delete', menu: CmsNavigationMenu): void;
}>();

const currentPage = defineModel<number>('currentPage', { required: true });

const tableColumns = computed<UiTableColumn<CmsNavigationMenu>[]>(() => [
  { key: 'name', label: 'Menu Name & Key', width: '300px' },
  { key: 'is_active', label: 'Status', width: '120px', align: 'center' },
  { key: 'items_count', label: 'Navigation Items', width: '190px', align: 'center' },
  { key: 'updated_at', label: 'Last Updated', width: '180px' },
  { key: 'actions', label: 'Actions', width: '110px', align: 'right' }
]);
</script>

<template>
  <div class="bg-card border border-border rounded-xl shadow-xs overflow-hidden">
    <UiTable
      :columns="tableColumns"
      :data="menus"
      :loading="loading"
      key-field="id"
      empty-text="No navigation menus found"
      empty-description="Create a navigation menu (e.g., header or footer) to start organizing storefront links."
      :row-class="(item) => selectedMenuId === item.id ? 'bg-primary/5 hover:bg-primary/10 cursor-pointer' : 'cursor-pointer'"
      @row-click="(item) => $emit('select', item.id)"
    >
      <template #cell-name="{ item }">
        <div class="space-y-1 py-0.5">
          <div class="flex items-center gap-2">
            <p class="font-bold text-xs sm:text-sm text-foreground">{{ item.name }}</p>
            <span
              v-if="selectedMenuId === item.id"
              class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-primary/15 text-primary border border-primary/20"
            >
              Selected
            </span>
          </div>
          <span class="inline-block font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border/60">
            {{ item.key }}
          </span>
        </div>
      </template>

      <template #cell-is_active="{ item }">
        <span
          :class="[
            'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
            item.is_active
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
              : 'bg-muted text-muted-foreground border-border'
          ]"
        >
          <span :class="['w-1.5 h-1.5 rounded-full', item.is_active ? 'bg-emerald-500' : 'bg-muted-foreground/50']"></span>
          <span>{{ item.is_active ? 'Active' : 'Inactive' }}</span>
        </span>
      </template>

      <template #cell-items_count="{ item }">
        <div class="flex items-center justify-center gap-2">
          <span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-muted text-foreground">
            {{ Array.isArray(item.items) ? item.items.length : 0 }} items
          </span>
          <UiButton
            type="button"
            variant="outline"
            size="sm"
            class="h-7 px-2.5 text-[11px] font-bold rounded-lg gap-1 border-border"
            @click.stop="$emit('select', item.id)"
          >
            <ListTree class="w-3 h-3" />
            <span>Manage</span>
          </UiButton>
        </div>
      </template>

      <template #cell-updated_at="{ item }">
        <span class="text-xs text-muted-foreground font-mono">
          {{ item.updated_at ? new Date(item.updated_at).toLocaleString() : '—' }}
        </span>
      </template>

      <template #cell-actions="{ item }">
        <div class="flex items-center justify-end gap-1">
          <UiButton
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg"
            title="Manage Navigation Items"
            aria-label="Manage Navigation Items"
            @click="$emit('select', item.id)"
          >
            <ListTree class="w-3.5 h-3.5" />
          </UiButton>
          <UiButton
            v-if="canEdit"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
            title="Edit Menu"
            aria-label="Edit Menu"
            @click="$emit('edit', item)"
          >
            <Edit2 class="w-3.5 h-3.5" />
          </UiButton>
          <UiButton
            v-if="canDelete"
            variant="ghost"
            size="sm"
            class="h-8 w-8 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10 rounded-lg"
            title="Delete Menu"
            aria-label="Delete Menu"
            @click="$emit('delete', item)"
          >
            <Trash2 class="w-3.5 h-3.5" />
          </UiButton>
        </div>
      </template>
    </UiTable>

    <div v-if="totalCount > 0" class="border-t border-border px-3.5 py-2 bg-card">
      <UiPagination
        v-model:current-page="currentPage"
        :total-pages="totalPages"
        :total-count="totalCount"
        :items-per-page="itemsPerPage"
        item-label="menus"
      />
    </div>
  </div>
</template>
