<!-- File: /features/admin/dashboard/components/DashboardTrafficCard.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { Globe, LinkIcon, Unlink, MapPin } from 'lucide-vue-next';
import type { TrafficChannel, TrafficCountry, TrafficReport } from '@/types';
import UiCard from '@/components/ui/UiCard.vue';
import DashboardPanelError from '@/features/admin/dashboard/components/DashboardPanelError.vue';
import { formatPeriodDateRange } from '@/features/admin/dashboard/formatters';

const props = defineProps<{
  trafficData: TrafficReport | null;
  performanceDays: number;
  isLoading: boolean;
  error: string | null;
}>();

defineEmits<{ (e: 'retry'): void }>();

const isConfigured = computed(() => Boolean(props.trafficData?.configured));
const dateRange = computed(() => formatPeriodDateRange(props.trafficData?.period));

const channels = computed<TrafficChannel[]>(() =>
  Array.isArray(props.trafficData?.channels) ? props.trafficData.channels : []
);
const countries = computed<TrafficCountry[]>(() =>
  Array.isArray(props.trafficData?.countries) ? props.trafficData.countries : []
);

const formatSessions = (value: number | null | undefined): string => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)).toLocaleString('en-US') : '0';
};

const formatConversionRate = (value: number | null | undefined): string => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? `${parsed.toFixed(1)}%` : '—';
};
</script>

<template>
  <UiCard class="lg:col-span-12 min-w-0 p-4 sm:p-5 rounded-xl flex flex-col gap-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-border pb-3.5">
      <div>
        <h3 class="text-base font-display font-bold flex items-center gap-2">
          <Globe class="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          Traffic &amp; Conversion
        </h3>
        <p class="text-xs text-muted-foreground mt-0.5">
          <template v-if="isLoading">Loading sessions for the last {{ performanceDays }} days...</template>
          <template v-else-if="isConfigured">Sessions and conversion rate from Google Analytics 4, last {{ performanceDays }} days</template>
          <template v-else>Not connected to Google Analytics 4 yet</template>
        </p>
      </div>
      <span
        v-if="!isLoading && isConfigured && dateRange"
        class="text-[11px] text-muted-foreground tabular-nums shrink-0"
      >
        {{ dateRange }}
      </span>
    </div>

    <DashboardPanelError
      v-if="error"
      :message="error"
      min-height-class="min-h-[160px]"
      :disabled="isLoading"
      :spinning="isLoading"
      @retry="$emit('retry')"
    />

    <div v-else-if="isLoading" class="grid grid-cols-1 sm:grid-cols-2 gap-4" role="status" aria-label="Loading traffic report">
      <div v-for="n in 2" :key="n" class="h-20 rounded-xl bg-muted/60 animate-pulse" />
    </div>

    <!-- GA4 not set up for this deployment: an honest state, not an error. -->
    <div
      v-else-if="!isConfigured"
      class="flex flex-col items-center justify-center text-center py-6 min-h-[140px]"
    >
      <Unlink class="w-8 h-8 text-muted-foreground/50 mb-2 stroke-[1.5]" aria-hidden="true" />
      <p class="text-xs font-bold text-foreground">GA4 is not connected yet.</p>
      <p class="text-xs text-muted-foreground mt-1 max-w-sm">
        Once a Google Analytics 4 property and service account are configured on the backend, real sessions, traffic sources and countries will appear here.
      </p>
    </div>

    <template v-else>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="rounded-xl bg-muted/40 p-4">
          <p class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Total Sessions</p>
          <p class="text-2xl font-display font-black tracking-tight">{{ formatSessions(trafficData?.total_sessions) }}</p>
        </div>
        <div class="rounded-xl bg-muted/40 p-4">
          <p class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Conversion Rate</p>
          <p class="text-2xl font-display font-black tracking-tight">{{ formatConversionRate(trafficData?.conversion_rate) }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <h4 class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
            <LinkIcon class="w-3.5 h-3.5" aria-hidden="true" />
            Top Channels
          </h4>
          <ul v-if="channels.length" class="space-y-1.5">
            <li
              v-for="channel in channels"
              :key="channel.channel"
              class="flex items-center justify-between gap-2 text-xs"
            >
              <span class="text-foreground font-medium truncate">{{ channel.channel }}</span>
              <span class="text-muted-foreground tabular-nums shrink-0">{{ formatSessions(channel.sessions) }}</span>
            </li>
          </ul>
          <p v-else class="text-xs text-muted-foreground">No channel data for this period.</p>
        </div>

        <div>
          <h4 class="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
            <MapPin class="w-3.5 h-3.5" aria-hidden="true" />
            Top Countries
          </h4>
          <ul v-if="countries.length" class="space-y-1.5">
            <li
              v-for="country in countries"
              :key="country.country"
              class="flex items-center justify-between gap-2 text-xs"
            >
              <span class="text-foreground font-medium truncate">{{ country.country }}</span>
              <span class="text-muted-foreground tabular-nums shrink-0">{{ formatSessions(country.sessions) }}</span>
            </li>
          </ul>
          <p v-else class="text-xs text-muted-foreground">No country data for this period.</p>
        </div>
      </div>
    </template>
  </UiCard>
</template>
