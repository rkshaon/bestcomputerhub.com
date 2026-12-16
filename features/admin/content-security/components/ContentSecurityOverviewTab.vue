<!-- File: /features/admin/content-security/components/ContentSecurityOverviewTab.vue -->
<script setup lang="ts">
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Layers,
  ArrowRight,
  Info,
  ChevronRight
} from 'lucide-vue-next';
import { cn } from '@/utils';
import type { SecurityFinding, OverviewSummaryMetrics } from '@/types';

defineProps<{
  summaryMetrics: OverviewSummaryMetrics;
  recentFindings: SecurityFinding[];
  contentScansCount: number;
}>();

const emit = defineEmits<{
  (e: 'go-to-rules'): void;
  (e: 'go-to-results'): void;
  (e: 'open-finding', finding: SecurityFinding): void;
}>();

const getStatusBadge = (status?: string) => {
  switch (status) {
    case 'Critical':
      return { icon: AlertOctagon, label: 'Critical' };
    case 'High Risk':
      return { icon: ShieldAlert, label: 'High Risk' };
    case 'Needs Review':
      return { icon: AlertTriangle, label: 'Needs Review' };
    case 'Clean':
    default:
      return { icon: ShieldCheck, label: 'Clean' };
  }
};
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-300">
    <!-- Summary Metrics Cards -->
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
      <!-- Total Scanned -->
      <div class="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
        <div class="flex items-center justify-between text-muted-foreground mb-3">
          <span class="text-[10px] font-bold uppercase tracking-widest">Total Scanned</span>
          <Layers class="w-4 h-4" />
        </div>
        <div>
          <p class="text-2xl sm:text-3xl font-display font-extrabold text-foreground">
            {{ summaryMetrics.total.toLocaleString() }}
          </p>
          <p class="text-[11px] text-muted-foreground mt-1 font-medium">
            4,120 Products, 186 Categories
          </p>
        </div>
      </div>

      <!-- Clean Rate -->
      <div class="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
        <div class="flex items-center justify-between text-emerald-600 dark:text-emerald-400 mb-3">
          <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Clean</span>
          <CheckCircle2 class="w-4 h-4" />
        </div>
        <div>
          <p class="text-2xl sm:text-3xl font-display font-extrabold text-emerald-600 dark:text-emerald-400">
            {{ summaryMetrics.clean.toLocaleString() }}
          </p>
          <p class="text-[11px] text-emerald-600/90 dark:text-emerald-400/90 mt-1 font-semibold">
            {{ summaryMetrics.cleanPercent }}% Compliant
          </p>
        </div>
      </div>

      <!-- Needs Review -->
      <div class="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
        <div class="flex items-center justify-between text-amber-600 dark:text-amber-400 mb-3">
          <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Needs Review</span>
          <Info class="w-4 h-4" />
        </div>
        <div>
          <p class="text-2xl sm:text-3xl font-display font-extrabold text-amber-600 dark:text-amber-400">
            {{ summaryMetrics.needsReview }}
          </p>
          <p class="text-[11px] text-muted-foreground mt-1 font-medium">
            Pending manual inspection
          </p>
        </div>
      </div>

      <!-- High Risk -->
      <div class="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
        <div class="flex items-center justify-between text-orange-600 dark:text-orange-400 mb-3">
          <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">High Risk</span>
          <AlertTriangle class="w-4 h-4" />
        </div>
        <div>
          <p class="text-2xl sm:text-3xl font-display font-extrabold text-orange-600 dark:text-orange-400">
            {{ summaryMetrics.high }}
          </p>
          <p class="text-[11px] text-muted-foreground mt-1 font-medium">
            Dangerous links & attributes
          </p>
        </div>
      </div>

      <!-- Critical -->
      <div class="bg-card border border-rose-500/20 bg-rose-500/5 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col justify-between col-span-2 sm:col-span-1">
        <div class="flex items-center justify-between text-rose-600 dark:text-rose-400 mb-3">
          <span class="text-[10px] font-bold uppercase tracking-widest text-rose-600 dark:text-rose-400">Critical</span>
          <AlertOctagon class="w-4 h-4" />
        </div>
        <div>
          <p class="text-2xl sm:text-3xl font-display font-extrabold text-rose-600 dark:text-rose-400">
            {{ summaryMetrics.critical }}
          </p>
          <p class="text-[11px] text-rose-600/90 dark:text-rose-400/90 mt-1 font-semibold">
            Immediate action required
          </p>
        </div>
      </div>
    </div>

    <!-- Middle Grid: Detection Breakdown & Scanner Status -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Detection Method Breakdown -->
      <div class="lg:col-span-4 bg-card border border-border rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
        <div>
          <h3 class="text-sm font-bold text-foreground flex items-center gap-2">
            <ShieldAlert class="w-4 h-4 text-primary" />
            Threats by Detector Type
          </h3>
          <p class="text-xs text-muted-foreground mt-0.5">Distribution of flagged payloads across rules</p>
        </div>

        <div class="space-y-3">
          <div>
            <div class="flex items-center justify-between text-xs font-semibold mb-1">
              <span class="text-foreground">Blacklisted Domains</span>
              <span class="text-muted-foreground">3 items</span>
            </div>
            <div class="w-full h-1.5 bg-muted rounded-full overflow-hidden">
              <div class="h-full bg-rose-500 rounded-full" style="width: 40%"></div>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between text-xs font-semibold mb-1">
              <span class="text-foreground">Dangerous HTML Tags (script/iframe)</span>
              <span class="text-muted-foreground">2 items</span>
            </div>
            <div class="w-full h-1.5 bg-muted rounded-full overflow-hidden">
              <div class="h-full bg-orange-500 rounded-full" style="width: 25%"></div>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between text-xs font-semibold mb-1">
              <span class="text-foreground">Event Handlers & JS Attributes</span>
              <span class="text-muted-foreground">2 items</span>
            </div>
            <div class="w-full h-1.5 bg-muted rounded-full overflow-hidden">
              <div class="h-full bg-amber-500 rounded-full" style="width: 25%"></div>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between text-xs font-semibold mb-1">
              <span class="text-foreground">Spam & Phishing Keywords</span>
              <span class="text-muted-foreground">2 items</span>
            </div>
            <div class="w-full h-1.5 bg-muted rounded-full overflow-hidden">
              <div class="h-full bg-blue-500 rounded-full" style="width: 25%"></div>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-border flex items-center justify-between">
          <span class="text-xs text-muted-foreground font-medium">Active Rule Sets</span>
          <button 
            @click="emit('go-to-rules')" 
            class="text-xs font-bold text-primary hover:underline flex items-center gap-1"
          >
            Configure Rules <ArrowRight class="w-3 h-3" />
          </button>
        </div>
      </div>

      <!-- Recent Findings Compact Section -->
      <div class="lg:col-span-8 bg-card border border-border rounded-2xl p-5 shadow-xs space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold text-foreground flex items-center gap-2">
              <AlertTriangle class="w-4 h-4 text-amber-500" />
              Recent Flagged Findings
            </h3>
            <p class="text-xs text-muted-foreground mt-0.5">Latest high-priority security exceptions</p>
          </div>
          <button 
            @click="emit('go-to-results')"
            class="text-xs font-bold text-primary hover:underline flex items-center gap-1"
          >
            View All ({{ contentScansCount }}) <ArrowRight class="w-3 h-3" />
          </button>
        </div>

        <!-- Compact List of Findings -->
        <div class="divide-y divide-border border border-border rounded-xl overflow-hidden">
          <div 
            v-for="item in recentFindings" 
            :key="item.id"
            @click="emit('open-finding', item)"
            class="p-3.5 hover:bg-muted/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group"
          >
            <div class="flex items-start gap-3 min-w-0">
              <div 
                :class="cn(
                  'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5',
                  item.status === 'Critical' ? 'bg-rose-500/10 text-rose-600' :
                  item.status === 'High Risk' ? 'bg-orange-500/10 text-orange-600' :
                  item.status === 'Needs Review' ? 'bg-amber-500/10 text-amber-600' : 'bg-emerald-500/10 text-emerald-600'
                )"
              >
                <component :is="getStatusBadge(item.status).icon" class="w-4 h-4" />
              </div>
              <div class="min-w-0 space-y-0.5">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate max-w-[280px] sm:max-w-[340px]">
                    {{ item.contentName }}
                  </span>
                  <span class="text-[10px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    {{ item.field }}
                  </span>
                </div>
                <p class="text-xs text-muted-foreground line-clamp-1">
                  {{ item.description }}
                </p>
              </div>
            </div>

            <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/50">
              <div class="text-right">
                <span 
                  :class="cn(
                    'px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border',
                    item.status === 'Critical' ? 'bg-rose-500/10 text-rose-600 border-rose-500/20' :
                    item.status === 'High Risk' ? 'bg-orange-500/10 text-orange-600 border-orange-500/20' :
                    item.status === 'Needs Review' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                  )"
                >
                  {{ item.status }}
                </span>
                <p class="text-[10px] text-muted-foreground mt-0.5">{{ item.scannedAt }}</p>
              </div>
              <button 
                class="p-1.5 rounded-lg text-muted-foreground group-hover:text-primary hover:bg-muted transition-colors"
                title="View finding details"
              >
                <ChevronRight class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
