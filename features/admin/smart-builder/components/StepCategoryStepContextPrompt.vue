<!-- File: /features/admin/smart-builder/components/StepCategoryStepContextPrompt.vue -->
<script setup lang="ts">
import { Layers } from 'lucide-vue-next';
import UiButton from '@/components/ui/Button.vue';

defineProps<{
  permViewStep: string;
}>();

defineEmits<{
  (e: 'apply-manual-id'): void;
}>();

const manualStepIdInput = defineModel<string>('manualStepId', { required: true });
</script>

<template>
  <div
    class="bg-card border border-border rounded-xl p-8 text-center max-w-xl mx-auto my-6 space-y-4"
  >
    <div class="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
      <Layers class="w-6 h-6" />
    </div>
    <div>
      <h2 class="text-[20px] font-display font-bold text-foreground">Builder Step Context Required</h2>
      <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed">
        Your account can manage Step Categories, but does not have
        <code class="font-mono text-foreground">{{ permViewStep }}</code> permission to browse Builder Steps.
        Enter a numeric Builder Step ID to load and manage its category mappings.
      </p>
    </div>
    <form class="flex items-center justify-center gap-2 pt-1" @submit.prevent="$emit('apply-manual-id')">
      <input
        v-model="manualStepIdInput"
        type="number"
        min="1"
        step="1"
        placeholder="e.g. 1"
        aria-label="Enter numeric Builder Step ID"
        class="h-10 w-36 px-3.5 bg-background border border-input rounded-xl text-sm font-mono text-foreground outline-none focus:ring-2 focus:ring-ring/20"
      />
      <UiButton type="submit" variant="primary" class="h-10 px-4 rounded-xl text-xs font-bold">
        Load Categories
      </UiButton>
    </form>
  </div>
</template>
