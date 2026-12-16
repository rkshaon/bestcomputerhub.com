<!-- File: /features/admin/cms/pages/components/CmsPagesFilterBar.vue -->
<script setup lang="ts">
import UiSearchInput from '@/components/ui/UiSearchInput.vue';

const searchQuery = defineModel<string>('search', { required: true });
const statusFilter = defineModel<'all' | 'active' | 'archived'>('status', { required: true });
</script>

<template>
  <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
      <UiSearchInput 
        v-model="searchQuery" 
        placeholder="Search pages by title or slug..." 
        class="w-full sm:w-80"
      />
  
      <div class="flex items-center gap-2">
        <label class="text-xs font-semibold text-muted-foreground shrink-0 hidden md:inline">Status:</label>
        <select
          v-model="statusFilter"
          class="h-9 px-3 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 cursor-pointer w-full sm:w-36"
        >
          <option value="all">All Pages</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      </div>
    </div>
  </div>
</template>
