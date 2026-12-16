<!-- File: /features/admin/smart-builder/step-groups/components/StepGroupFilterBar.vue -->
<script setup lang="ts">
import { LayoutList } from 'lucide-vue-next';
import { decodeHtmlEntities } from '@/utils';
import type { SystemBuilder } from '@/types';
import { ALLOWED_PAGE_SIZES, parsePositiveIntOrNull, type StepGroupStatusFilter } from '../stepGroupForm';

interface Props {
  totalCount: number;
  canViewBuilders: boolean;
  builders: SystemBuilder[];
}

defineProps<Props>();

const builderFilter = defineModel<number | null>('builderFilter', { required: true });
const statusFilter = defineModel<StepGroupStatusFilter>('statusFilter', { required: true });
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });
</script>

<template>
  <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <div class="flex items-center gap-2.5">
      <div class="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
        <LayoutList class="w-4 h-4" />
      </div>
      <div>
        <p class="text-xs font-bold text-foreground">Step Groups</p>
        <p class="text-[11px] text-muted-foreground">
          {{ totalCount }} {{ totalCount === 1 ? 'group' : 'groups' }} total
        </p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2 self-end lg:self-center">
      <template v-if="canViewBuilders">
        <label for="step-groups-builder-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
          Builder:
        </label>
        <select
          id="step-groups-builder-filter"
          :value="builderFilter === null ? '' : String(builderFilter)"
          class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
          @change="builderFilter = parsePositiveIntOrNull(($event.target as HTMLSelectElement).value)"
        >
          <option value="">All Builders</option>
          <option v-for="builder in builders" :key="builder.id" :value="String(builder.id)">
            {{ decodeHtmlEntities(builder.name) }}
          </option>
        </select>
      </template>

      <label for="step-groups-status-filter" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
        Status:
      </label>
      <select
        id="step-groups-status-filter"
        v-model="statusFilter"
        class="h-9 px-3 bg-background border border-input rounded-lg outline-none text-[10px] font-bold uppercase tracking-wider cursor-pointer text-foreground focus:ring-2 focus:ring-ring/20"
      >
        <option value="all">All</option>
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </select>

      <label for="step-groups-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground sm:border-l sm:border-border sm:pl-2.5">
        Show:
      </label>
      <select
        id="step-groups-page-size"
        v-model="itemsPerPage"
        class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
      >
        <option v-for="size in ALLOWED_PAGE_SIZES" :key="size" :value="size">
          {{ size }} / page
        </option>
      </select>
    </div>
  </div>
</template>
