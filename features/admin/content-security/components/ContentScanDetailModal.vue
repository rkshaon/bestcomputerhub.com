<!-- File: /features/admin/content-security/components/ContentScanDetailModal.vue -->
<script setup lang="ts">
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import type { ContentScanDetail } from '@/types';

defineProps<{
  isOpen: boolean;
  scan: ContentScanDetail | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();
</script>

<template>
  <UiAdminModal
    :is-open="isOpen"
    :title="`Scan Details: #${scan?.id || ''}`"
    :subtitle="`${scan?.content_type} Content Inspection Report`"
    max-width="max-w-4xl"
    @close="emit('close')"
  >
    <div v-if="scan" class="p-6 space-y-6 overflow-y-auto max-h-[75vh]">
      <!-- Summary Stats -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="bg-muted/40 p-4 rounded-xl border border-border">
          <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Status</p>
          <p class="text-sm font-bold">{{ scan.status }}</p>
        </div>
        <div class="bg-muted/40 p-4 rounded-xl border border-border">
          <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Risk Score</p>
          <p class="text-sm font-bold">{{ scan.risk_score }}</p>
        </div>
        <div class="bg-muted/40 p-4 rounded-xl border border-border">
          <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Findings</p>
          <p class="text-sm font-bold">{{ scan.findings.length }}</p>
        </div>
        <div class="bg-muted/40 p-4 rounded-xl border border-border">
          <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Scanned At</p>
          <p class="text-sm font-bold">{{ new Date(scan.scanned_at).toLocaleString() }}</p>
        </div>
      </div>

      <!-- Findings List -->
      <div class="space-y-2">
        <h4 class="text-xs font-bold uppercase tracking-wider text-muted-foreground">Detected Findings</h4>
        <div v-if="scan.findings.length === 0" class="p-4 bg-muted/20 text-center text-xs text-muted-foreground rounded-xl">
          No findings detected.
        </div>
        <div v-else class="bg-card border border-border rounded-xl overflow-hidden">
          <table class="w-full text-xs">
            <thead class="bg-muted/40">
              <tr>
                <th class="px-4 py-2 text-left">Category</th>
                <th class="px-4 py-2 text-left">Severity</th>
                <th class="px-4 py-2 text-left">Message</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              <tr v-for="finding in scan.findings" :key="finding.id">
                <td class="px-4 py-2">{{ finding.category }}</td>
                <td class="px-4 py-2">{{ finding.severity }}</td>
                <td class="px-4 py-2">{{ finding.message }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </UiAdminModal>
</template>
