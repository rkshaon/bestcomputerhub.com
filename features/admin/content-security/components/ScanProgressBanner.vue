<!-- File: /features/admin/content-security/components/ScanProgressBanner.vue -->
<script setup lang="ts">
import { ShieldCheck } from 'lucide-vue-next';

defineProps<{
  scanStepText: string;
  scanProgress: number;
}>();
</script>

<template>
  <div
    class="bg-card border border-primary/30 rounded-2xl p-4 sm:p-5 shadow-lg relative overflow-hidden animate-in fade-in duration-300"
  >
    <div class="absolute -right-12 -top-12 w-40 h-40 bg-primary/10 rounded-full blur-2xl"></div>
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 relative z-10">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-sm animate-pulse">
          <ShieldCheck class="w-5 h-5" />
        </div>
        <div>
          <h3 class="text-sm font-bold text-foreground">Executing Full Security Inspection</h3>
          <p class="text-xs text-muted-foreground font-mono">{{ scanStepText }}</p>
        </div>
      </div>
      <div class="text-right font-mono font-bold text-sm text-primary shrink-0">
        {{ scanProgress }}%
      </div>
    </div>
    <!-- Progress Bar -->
    <div class="w-full h-2 bg-muted rounded-full overflow-hidden relative z-10">
      <div 
        class="h-full bg-primary transition-all duration-500 rounded-full"
        :style="{ width: `${scanProgress}%` }"
      ></div>
    </div>
  </div>
</template>
