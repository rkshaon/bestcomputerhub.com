<!-- File: /components/admin/sms/AdminSmsPeriodToggle.vue -->
<script setup lang="ts">
import { cn } from '@/utils';
import { SUMMARY_PERIODS } from '@/utils/smsCampaign';
import type { SmsSummaryPeriod } from '@/types';

/** Today · 7 days · 30 days · All time: the window of the SMS summary cards (`v-model`). */
defineProps<{ modelValue: SmsSummaryPeriod }>();
const emit = defineEmits<{ (e: 'update:modelValue', value: SmsSummaryPeriod): void }>();
</script>

<template>
  <div class="inline-flex items-center gap-1 p-1 rounded-lg bg-muted/60 border border-border" role="group" aria-label="Summary period">
    <button
      v-for="period in SUMMARY_PERIODS"
      :key="period.value"
      type="button"
      :aria-pressed="modelValue === period.value"
      :class="cn(
        'h-7 px-2.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer',
        modelValue === period.value ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
      )"
      @click="emit('update:modelValue', period.value)"
    >
      {{ period.label }}
    </button>
  </div>
</template>
