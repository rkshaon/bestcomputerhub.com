<!-- File: /features/admin/content-security/components/ContentScanResultsPanel.vue -->
<script setup lang="ts">
import { Search, X, Eye } from 'lucide-vue-next';
import { cn } from '@/utils';
import UiTable, { type UiTableColumn } from '@/components/ui/UiTable.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import type { ContentScan } from '@/types';

const searchQuery = defineModel<string>('searchQuery', { required: true });
const filterContentType = defineModel<string>('filterContentType', { required: true });
const filterStatus = defineModel<string>('filterStatus', { required: true });
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });
const currentPage = defineModel<number>('currentPage', { required: true });

defineProps<{
  scans: ContentScan[];
  loading: boolean;
  totalPages: number;
  totalCount: number;
}>();

const emit = defineEmits<{
  (e: 'reset'): void;
  (e: 'view-detail', scan: ContentScan): void;
}>();

const scanResultColumns: UiTableColumn<ContentScan>[] = [
  { key: 'id', label: 'Scan ID', width: '90px', headerClass: 'px-4 py-3 whitespace-nowrap', cellClass: 'px-4 py-3 whitespace-nowrap font-mono text-xs font-semibold' },
  { key: 'content_type', label: 'Target / Scope', width: '150px', headerClass: 'px-4 py-3 whitespace-nowrap', cellClass: 'px-4 py-3 whitespace-nowrap text-xs font-semibold' },
  { key: 'status', label: 'Status', width: '130px', headerClass: 'px-4 py-3 whitespace-nowrap', cellClass: 'px-4 py-3 whitespace-nowrap' },
  { key: 'risk_score', label: 'Risk Score', width: '140px', headerClass: 'px-4 py-3 whitespace-nowrap', cellClass: 'px-4 py-3 whitespace-nowrap' },
  { key: 'finding_count', label: 'Findings', width: '100px', headerClass: 'px-4 py-3 whitespace-nowrap', cellClass: 'px-4 py-3 whitespace-nowrap font-mono text-xs' },
  { key: 'scanned_at', label: 'Scanned At', width: '180px', headerClass: 'px-4 py-3 whitespace-nowrap', cellClass: 'px-4 py-3 whitespace-nowrap' },
  { key: 'actions', label: '', width: '60px', headerClass: 'px-4 py-3', cellClass: 'px-4 py-3 text-right' }
];
</script>

<template>
  <div class="space-y-4 animate-in fade-in duration-300">
    <!-- Search & Filters Toolbar -->
    <div class="bg-card border border-border rounded-2xl p-3.5 shadow-xs space-y-3">
      <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <!-- Search Box -->
        <div class="relative flex-1">
          <Search class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input 
            v-model="searchQuery"
            type="text" 
            placeholder="Search content name, ID, or field name..." 
            class="w-full h-9 pl-9 pr-4 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring/20 transition-all"
          />
          <button 
            v-if="searchQuery" 
            @click="searchQuery = ''"
            class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Filter Dropdowns Row -->
        <div class="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <!-- Content Type -->
          <select 
            v-model="filterContentType"
            class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="Product">Products</option>
            <option value="Category">Categories</option>
          </select>

          <!-- Status Filter -->
          <select 
            v-model="filterStatus"
            class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="Critical">Critical</option>
            <option value="High Risk">High Risk</option>
            <option value="Needs Review">Needs Review</option>
            <option value="Clean">Clean</option>
            <option value="Resolved">Resolved</option>
          </select>

          <!-- Page Size Selector -->
          <div class="flex items-center gap-1.5 border-l border-border pl-2 shrink-0">
            <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</span>
            <select 
              v-model="itemsPerPage"
              class="h-9 px-2 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
            >
              <option :value="5">5 / page</option>
              <option :value="10">10 / page</option>
              <option :value="25">25 / page</option>
              <option :value="50">50 / page</option>
            </select>
          </div>

          <!-- Reset Button -->
          <button 
            v-if="searchQuery || filterContentType !== 'all' || filterStatus !== 'all'"
            @click="emit('reset')"
            class="h-9 px-3 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors shrink-0"
            title="Reset all filters"
          >
            Reset
          </button>
        </div>
      </div>
    </div>

    <!-- Main Scan Table -->
    <div class="bg-card border border-border rounded-xl overflow-hidden shadow-xs">
      <UiTable 
        :columns="scanResultColumns" 
        :data="scans"
        empty-text="No content scans found"
        empty-description="No items match your active filters or search criteria."
        :loading="loading"
      >
        <!-- Status Cell -->
        <template #cell-status="{ item }">
          <span 
            :class="cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border whitespace-nowrap',
              item.status === 'Critical' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30' :
              item.status === 'High Risk' ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30' :
              item.status === 'Needs Review' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' :
              item.status === 'Clean' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' :
              'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30'
            )"
          >
            {{ item.status }}
          </span>
        </template>

        <!-- Risk Score Cell -->
        <template #cell-risk_score="{ item }">
          <div class="flex items-center gap-2">
            <div class="w-12 h-2 bg-muted rounded-full overflow-hidden">
              <div 
                :class="cn(
                  'h-full rounded-full',
                  item.risk_score >= 80 ? 'bg-rose-500' :
                  item.risk_score >= 50 ? 'bg-amber-500' : 'bg-emerald-500'
                )"
                :style="{ width: `${item.risk_score}%` }"
              ></div>
            </div>
            <span class="text-xs font-mono font-bold text-foreground">
              {{ item.risk_score }}
            </span>
          </div>
        </template>

        <!-- Scanned At Cell -->
        <template #cell-scanned_at="{ item }">
          <span class="text-xs text-muted-foreground font-mono">
            {{ new Date(item.scanned_at).toLocaleString() }}
          </span>
        </template>

        <!-- Actions Cell -->
        <template #cell-actions="{ item }">
          <div class="flex items-center justify-end gap-1.5">
            <button 
              @click.stop="emit('view-detail', item)"
              class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              title="View scan details"
              aria-label="View scan details"
            >
              <Eye class="w-4 h-4" />
            </button>
          </div>
        </template>
      </UiTable>

      <!-- Pagination Controls -->
      <div class="px-4 py-3 border-t border-border bg-muted/20 flex items-center justify-between">
        <UiPagination 
          :current-page="currentPage"
          :total-pages="totalPages"
          :total-count="totalCount"
          :items-per-page="itemsPerPage"
          item-label="scans"
          @update:current-page="currentPage = $event"
        />
      </div>
    </div>
  </div>
</template>
