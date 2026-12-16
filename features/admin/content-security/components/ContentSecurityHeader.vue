<!-- File: /features/admin/content-security/components/ContentSecurityHeader.vue -->
<script setup lang="ts">
import { Shield, Play, RefreshCw, Clock } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';

defineProps<{
  lastScanTimestamp: string;
  canRun: boolean;
  isScanning: boolean;
}>();

const emit = defineEmits<{
  (e: 'run'): void;
}>();
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
    <div class="space-y-1">
      <div class="flex items-center gap-2">
        <div class="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-xs">
          <Shield class="w-4 h-4" />
        </div>
        <h1 class="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-foreground">
          Content Security
        </h1>
        <span class="ml-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
          Active Guard
        </span>
      </div>
      <p class="text-xs sm:text-sm text-muted-foreground">
        Automated threat detection, payload inspection, and content integrity enforcement across products and categories.
      </p>
    </div>

    <!-- Header Actions -->
    <div class="flex items-center gap-3 shrink-0">
      <div class="text-right hidden md:block">
        <p class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Last Scanned</p>
        <p class="text-xs font-semibold text-foreground flex items-center gap-1">
          <Clock class="w-3 h-3 text-muted-foreground" />
          {{ lastScanTimestamp }}
        </p>
      </div>

      <UiButton 
        v-if="canRun"
        @click="emit('run')" 
        :disabled="isScanning"
        class="h-10 px-5 gap-2 font-bold text-xs shadow-md shadow-primary/20 whitespace-nowrap"
      >
        <Play v-if="!isScanning" class="w-3.5 h-3.5 fill-current" />
        <RefreshCw v-else class="w-3.5 h-3.5 animate-spin" />
        <span>{{ isScanning ? 'Scanning Catalog...' : 'Run Scan' }}</span>
      </UiButton>
    </div>
  </div>
</template>
