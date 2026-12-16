<!-- File: /features/admin/content-security/components/ContentSecurityMainTabs.vue -->
<script setup lang="ts">
import { SlidersHorizontal, AlertTriangle, AlertCircle, Code2 } from 'lucide-vue-next';
import { cn } from '@/utils';

export type ContentSecurityMainTab = 'overview' | 'results' | 'findings' | 'rules';

const mainTab = defineModel<ContentSecurityMainTab>({ required: true });

defineProps<{
  scanIssueCount: number;
  findingsCount: number;
  rulesTotal: number;
  canViewFindings: boolean;
}>();
</script>

<template>
  <div class="flex items-center gap-2 border-b border-border">
    <button
      @click="mainTab = 'overview'"
      :class="cn(
        'flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap',
        mainTab === 'overview'
          ? 'border-primary text-primary font-extrabold'
          : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
      )"
    >
      <SlidersHorizontal class="w-4 h-4" />
      <span>Overview</span>
    </button>

    <button
      @click="mainTab = 'results'"
      :class="cn(
        'flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap',
        mainTab === 'results'
          ? 'border-primary text-primary font-extrabold'
          : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
      )"
    >
      <AlertTriangle class="w-4 h-4" />
      <span>Scan Results</span>
      <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 ml-1">
        {{ scanIssueCount }}
      </span>
    </button>

    <button
      v-if="canViewFindings"
      @click="mainTab = 'findings'"
      :class="cn(
        'flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap',
        mainTab === 'findings'
          ? 'border-primary text-primary font-extrabold'
          : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
      )"
    >
      <AlertCircle class="w-4 h-4" />
      <span>Findings</span>
      <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 ml-1">
        {{ findingsCount }}
      </span>
    </button>

    <button
      @click="mainTab = 'rules'"
      :class="cn(
        'flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap',
        mainTab === 'rules'
          ? 'border-primary text-primary font-extrabold'
          : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
      )"
    >
      <Code2 class="w-4 h-4" />
      <span>Detection Rules</span>
      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground border border-border ml-1">
        {{ rulesTotal }}
      </span>
    </button>
  </div>
</template>
