<!-- File: /features/admin/content-security/components/FindingDetailModal.vue -->
<script setup lang="ts">
import { ShieldCheck, CheckCircle, Loader2, AlertCircle, Calendar } from 'lucide-vue-next';
import { cn } from '@/utils';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import type { ContentScanFindingDetail } from '@/types';

defineProps<{
  isOpen: boolean;
  loading: boolean;
  finding: ContentScanFindingDetail | null;
  canReview: boolean;
  canResolve: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'review', finding: ContentScanFindingDetail): void;
  (e: 'resolve', finding: ContentScanFindingDetail): void;
}>();

const getFindingReviewStatusBadge = (status?: string | null) => {
  const s = status?.toUpperCase() || 'PENDING';
  switch (s) {
    case 'NEEDS_REVIEW':
    case 'PENDING':
      return { variant: 'warning' as const, label: 'Needs Review', class: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' };
    case 'APPROVED':
    case 'CONFIRMED':
    case 'SUSPICIOUS':
      return { variant: 'error' as const, label: 'Confirmed Risk', class: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30' };
    case 'RESOLVED':
      return { variant: 'info' as const, label: 'Resolved', class: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30' };
    case 'FALSE_POSITIVE':
    case 'SAFE':
    case 'WHITELISTED':
      return { variant: 'success' as const, label: 'Safe / Whitelisted', class: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' };
    default:
      return { variant: 'secondary' as const, label: status || 'Unknown', class: 'bg-muted text-muted-foreground border-border' };
  }
};

const getSeverityBadge = (severity?: string) => {
  switch (severity?.toUpperCase()) {
    case 'CRITICAL':
      return 'bg-rose-500/10 text-rose-600 border-rose-500/20';
    case 'HIGH':
      return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
    case 'MEDIUM':
      return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    case 'LOW':
      return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
    case 'INFO':
    default:
      return 'bg-slate-500/10 text-slate-600 border-slate-500/20';
  }
};

const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(d);
  } catch {
    return String(dateStr);
  }
};
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    :title="loading ? 'Loading Finding...' : (finding ? `Finding #${finding.id}` : 'Finding Details')"
    :subtitle="finding ? `${finding.content_type} Content Security Inspection Details` : 'Detailed security inspection parameters and review lifecycle metadata.'"
    max-width="max-w-3xl"
    @close="emit('close')"
  >
    <!-- Loading State -->
    <div v-if="loading" class="p-12 flex flex-col items-center justify-center gap-3 text-center">
      <Loader2 class="w-8 h-8 animate-spin text-primary" />
      <p class="text-xs font-semibold text-muted-foreground">Retrieving finding details from security engine...</p>
    </div>

    <!-- Error / Not Found State -->
    <div v-else-if="!finding" class="p-12 flex flex-col items-center justify-center gap-3 text-center">
      <div class="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
        <AlertCircle class="w-6 h-6" />
      </div>
      <p class="text-sm font-bold text-foreground">Finding Not Found</p>
      <p class="text-xs text-muted-foreground">Could not load the requested finding details from the security engine.</p>
      <button 
        type="button"
        @click="emit('close')"
        class="mt-2 h-9 px-4 bg-muted hover:bg-muted/80 text-foreground rounded-xl text-xs font-bold transition-colors cursor-pointer"
      >
        Close
      </button>
    </div>

    <!-- Loaded Details State -->
    <div v-else class="p-6 space-y-6 overflow-y-auto max-h-[75vh]">
      <!-- Overview Banner -->
      <div class="bg-muted/40 border border-border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1.5 min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span :class="cn('px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border', getSeverityBadge(finding.severity))">
              {{ finding.severity }} Severity
            </span>
            <span :class="cn('px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border', getFindingReviewStatusBadge(finding.review_status).class)">
              {{ getFindingReviewStatusBadge(finding.review_status).label }}
            </span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-muted text-foreground border border-border">
              {{ finding.detector }}
            </span>
          </div>
          <h3 class="text-base font-bold text-foreground flex items-center gap-2">
            <span>Finding #{{ finding.id }}</span>
            <span class="text-xs font-normal text-muted-foreground font-mono">(Scan #{{ finding.scan }})</span>
          </h3>
          <p class="text-xs text-muted-foreground font-mono">
            Target: <strong class="text-foreground">{{ finding.content_type }}</strong> #{{ finding.object_id }} &bull; Field: <strong class="text-foreground">{{ finding.field_name }}</strong>
          </p>
        </div>
      </div>

      <!-- Finding Information Section -->
      <div class="space-y-2">
        <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Finding Information</span>
        <div class="bg-card border border-border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Finding ID:</span>
            <p class="font-mono text-foreground font-bold pl-1">#{{ finding.id }}</p>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Related Scan ID:</span>
            <p class="font-mono text-foreground font-bold pl-1">Scan #{{ finding.scan }}</p>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Content Type:</span>
            <p class="text-foreground font-medium pl-1">{{ finding.content_type }}</p>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Object ID:</span>
            <p class="font-mono text-foreground font-medium pl-1">{{ finding.object_id }}</p>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Field Name:</span>
            <p class="font-mono text-foreground font-medium pl-1">{{ finding.field_name }}</p>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Detector:</span>
            <p class="text-foreground font-medium pl-1">{{ finding.detector }}</p>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Rule ID Value:</span>
            <p class="font-mono text-foreground font-medium pl-1">{{ finding.rule_id_value || '—' }}</p>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Rule Value:</span>
            <p class="font-mono text-foreground font-medium pl-1">{{ finding.rule_value || '—' }}</p>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Category:</span>
            <p class="text-foreground font-medium pl-1">{{ finding.category || '—' }}</p>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Severity:</span>
            <div class="pl-1">
              <span :class="cn('px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border', getSeverityBadge(finding.severity))">
                {{ finding.severity }}
              </span>
            </div>
          </div>

          <div class="space-y-1 sm:col-span-2">
            <span class="font-semibold text-muted-foreground">Matched Value:</span>
            <div class="bg-muted/50 p-2.5 rounded-lg border border-border">
              <code class="font-mono text-rose-600 dark:text-rose-400 text-xs font-semibold break-all">
                {{ finding.matched_value || '—' }}
              </code>
            </div>
          </div>

          <div class="space-y-1 sm:col-span-2">
            <span class="font-semibold text-muted-foreground">Detection Message:</span>
            <p class="text-foreground font-medium pl-1 leading-relaxed">{{ finding.message || '—' }}</p>
          </div>
        </div>
      </div>

      <!-- Detection Metadata Section -->
      <div class="space-y-2">
        <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Metadata</span>
        <div class="bg-card border border-border rounded-xl p-4">
          <div v-if="finding.metadata && typeof finding.metadata === 'object' && Object.keys(finding.metadata).length > 0">
            <pre class="text-xs font-mono bg-muted/60 p-3 rounded-lg overflow-x-auto text-foreground leading-relaxed">{{ JSON.stringify(finding.metadata, null, 2) }}</pre>
          </div>
          <p v-else class="text-xs text-muted-foreground italic">—</p>
        </div>
      </div>

      <!-- Review Information Section -->
      <div class="space-y-2">
        <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Review Information</span>
        <div class="bg-card border border-border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Review Status:</span>
            <div class="pl-1">
              <span :class="cn('px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border', getFindingReviewStatusBadge(finding.review_status).class)">
                {{ getFindingReviewStatusBadge(finding.review_status).label }}
              </span>
            </div>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Reviewed By:</span>
            <p class="text-foreground font-medium pl-1">{{ finding.reviewed_by || '—' }}</p>
          </div>

          <div class="space-y-1">
            <span class="font-semibold text-muted-foreground">Reviewed At:</span>
            <p class="font-mono text-foreground font-medium pl-1">{{ finding.reviewed_at ? formatDate(finding.reviewed_at) : '—' }}</p>
          </div>

          <div class="space-y-1 sm:col-span-2">
            <span class="font-semibold text-muted-foreground">Review Note:</span>
            <p class="text-foreground font-medium pl-1 leading-relaxed">{{ finding.review_note || '—' }}</p>
          </div>
        </div>
      </div>

      <!-- Audit & Lifecycle Timestamps -->
      <div class="space-y-2">
        <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Timestamps</span>
        <div class="bg-muted/30 border border-border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div class="space-y-1">
            <div class="flex items-center gap-1.5 text-muted-foreground">
              <Calendar class="w-3.5 h-3.5" />
              <span class="font-semibold">Created At:</span>
            </div>
            <p class="font-mono text-foreground font-medium pl-5">{{ formatDate(finding.created_at) }}</p>
          </div>

          <div class="space-y-1">
            <div class="flex items-center gap-1.5 text-muted-foreground">
              <Calendar class="w-3.5 h-3.5" />
              <span class="font-semibold">Updated At:</span>
            </div>
            <p class="font-mono text-foreground font-medium pl-5">{{ formatDate(finding.updated_at) }}</p>
          </div>
        </div>
      </div>

      <!-- Modal Footer -->
      <div class="pt-4 border-t border-border flex items-center justify-between">
        <div class="flex items-center gap-2">
          <button 
            v-if="canReview"
            type="button"
            @click="emit('review', finding)"
            class="h-9 px-4 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
          >
            <ShieldCheck class="w-3.5 h-3.5" />
            <span>Review Finding</span>
          </button>
          <button 
            v-if="canResolve"
            type="button"
            @click="emit('resolve', finding)"
            class="h-9 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
          >
            <CheckCircle class="w-3.5 h-3.5" />
            <span>Resolve Finding</span>
          </button>
        </div>
        <button 
          type="button"
          @click="emit('close')"
          class="h-9 px-4 bg-muted hover:bg-muted/80 text-foreground rounded-xl text-xs font-bold transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  </UiAdminModal>
</template>
