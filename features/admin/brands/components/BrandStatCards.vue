<!-- File: /features/admin/brands/components/BrandStatCards.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Tag, ShieldCheck, AlertCircle, Package, PackageX } from 'lucide-vue-next';

const props = defineProps<{
  total: number;
  active: number;
  inactive: number;
  withProducts?: number;
  withoutProducts?: number;
}>();

const cards = computed(() => [
  { label: 'Total Brands', value: props.total, icon: Tag, tone: 'bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400' },
  { label: 'Active Brands', value: props.active, icon: ShieldCheck, tone: 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400' },
  { label: 'Inactive Brands', value: props.inactive, icon: AlertCircle, tone: 'bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400' },
  { label: 'With Products', value: props.withProducts ?? '—', icon: Package, tone: 'bg-sky-100 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400' },
  { label: 'Without Products', value: props.withoutProducts ?? '—', icon: PackageX, tone: 'bg-rose-100 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400' },
]);
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
    <UiCard v-for="card in cards" :key="card.label" class="flex items-center gap-3.5 p-3.5 rounded-xl">
      <div :class="['w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-inner', card.tone]">
        <component :is="card.icon" class="w-5 h-5" />
      </div>
      <div>
        <p class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">{{ card.label }}</p>
        <p class="text-2xl font-display font-extrabold tracking-tight text-foreground leading-tight">{{ card.value }}</p>
      </div>
    </UiCard>
  </div>
</template>
