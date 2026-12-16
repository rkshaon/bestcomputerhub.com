<!-- File: /features/admin/dashboard/components/DashboardPeriodHeader.vue -->
<script setup lang="ts">
const days = defineModel<number>('days', { required: true });

const periods = [
  { label: '7D', value: 7 },
  { label: '30D', value: 30 },
  { label: '60D', value: 60 },
  { label: '90D', value: 90 },
  { label: '180D', value: 180 },
  { label: '365D', value: 365 },
];
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border rounded-xl px-4 py-3 shadow-sm">
    <div class="flex items-center gap-2.5 flex-wrap">
      <h2 class="text-base sm:text-lg font-display font-bold tracking-tight text-foreground">
        Sales Performance Report
      </h2>
      <span class="text-[11px] font-medium text-muted-foreground">
        Last {{ days }} days
      </span>
    </div>

    <div class="flex items-center gap-1 flex-wrap bg-muted/50 p-1 rounded-xl border border-border">
      <button
        v-for="p in periods"
        :key="p.value"
        type="button"
        @click="days = p.value"
        :class="[
          'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
          days === p.value
            ? 'bg-primary text-primary-foreground shadow-xs'
            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
        ]"
      >
        {{ p.label }}
      </button>
    </div>
  </div>
</template>
