<!-- File: /features/admin/cms/navigation/components/NavigationMenuFilterBar.vue -->
<script setup lang="ts">
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import type { NavigationMenuStatusFilter } from '@/features/admin/cms/navigation/types';

const searchQuery = defineModel<string>('search', { required: true });
const statusFilter = defineModel<NavigationMenuStatusFilter>('status', { required: true });
const itemsPerPage = defineModel<number>('itemsPerPage', { required: true });
</script>

<template>
  <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
      <UiSearchInput
        v-model="searchQuery"
        placeholder="Search menus by name or key..."
        class="w-full sm:w-80"
      />

      <select
        v-model="statusFilter"
        aria-label="Filter menus by status"
        class="h-9 px-3 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
      >
        <option value="all">All Statuses</option>
        <option value="active">Active Only</option>
        <option value="inactive">Inactive Only</option>
      </select>
    </div>

    <div class="flex items-center gap-1.5 self-end sm:self-center border-l-0 sm:border-l border-border sm:pl-3">
      <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</span>
      <select
        v-model.number="itemsPerPage"
        aria-label="Menus per page"
        class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
      >
        <option :value="5">5 / page</option>
        <option :value="10">10 / page</option>
        <option :value="25">25 / page</option>
        <option :value="50">50 / page</option>
        <option :value="100">100 / page</option>
        <option :value="1000">1000 / page</option>
      </select>
    </div>
  </div>
</template>
