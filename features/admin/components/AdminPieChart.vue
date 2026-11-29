<!-- File: /features/admin/components/AdminPieChart.vue -->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  Chart as ChartJS,
  ArcElement,
  DoughnutController,
  Tooltip,
  Legend,
  type ChartData,
  type ChartOptions,
  type TooltipItem
} from 'chart.js';
import { Doughnut } from 'vue-chartjs';
import { useUIStore } from '@/stores/ui';
import type { CategorySalesItem } from '@/types/admin';
import { cn, formatCurrency } from '@/utils';
import {
  buildCategorySalesChartData,
  parseHslChannelsToCss,
  type CategorySalesMetric
} from '@/utils/chart';

ChartJS.register(
  ArcElement,
  DoughnutController,
  Tooltip,
  Legend
);

interface Props {
  categories: CategorySalesItem[];
  metric?: CategorySalesMetric;
  emptyMessage?: string;
  ariaLabel?: string;
  legendMaxHeightClass?: string;
  class?: string;
}

const props = withDefaults(defineProps<Props>(), {
  metric: undefined,
  emptyMessage: 'No category sales data available for this period.',
  ariaLabel: 'Sales by category doughnut chart',
  legendMaxHeightClass: 'max-h-48',
  class: ''
});

const emit = defineEmits<{
  'update:metric': [metric: CategorySalesMetric];
}>();

const internalMetric = ref<CategorySalesMetric>(props.metric ?? 'revenue');

watch(
  () => props.metric,
  (nextMetric) => {
    if (nextMetric === 'revenue' || nextMetric === 'units') {
      internalMetric.value = nextMetric;
    }
  }
);

const activeMetric = computed<CategorySalesMetric>(() => props.metric ?? internalMetric.value);

const selectMetric = (nextMetric: CategorySalesMetric) => {
  if (activeMetric.value === nextMetric) return;
  internalMetric.value = nextMetric;
  emit('update:metric', nextMetric);
};

const uiStore = useUIStore();
const themeRevision = ref(0);
let classObserver: MutationObserver | null = null;
let mediaQuery: MediaQueryList | null = null;

const refreshThemeTokens = () => {
  themeRevision.value += 1;
};

const handleSystemThemeChange = () => {
  if (uiStore.themeMode === 'system') {
    nextTick(refreshThemeTokens);
  }
};

onMounted(() => {
  refreshThemeTokens();

  if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
    classObserver = new MutationObserver(() => {
      refreshThemeTokens();
    });
    classObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', handleSystemThemeChange);
  }
});

onBeforeUnmount(() => {
  classObserver?.disconnect();
  classObserver = null;
  mediaQuery?.removeEventListener('change', handleSystemThemeChange);
  mediaQuery = null;
});

watch(
  () => uiStore.themeMode,
  () => {
    nextTick(refreshThemeTokens);
  }
);

const isDarkTheme = computed(() => {
  void themeRevision.value;
  if (typeof document !== 'undefined') {
    return document.documentElement.classList.contains('dark');
  }
  return uiStore.themeMode === 'dark';
});

const resolvedTokens = computed(() => {
  void themeRevision.value;
  const dark = isDarkTheme.value;

  const fallback = dark
    ? {
        cardBg: 'hsl(217 33% 17%)',
        foreground: 'hsl(210 40% 96%)',
        tooltipBg: 'hsl(217 33% 17% / 0.96)',
        tooltipBorder: 'hsl(217 25% 24%)'
      }
    : {
        cardBg: 'hsl(0 0% 100%)',
        foreground: 'hsl(220 43% 11%)',
        tooltipBg: 'hsl(0 0% 100% / 0.96)',
        tooltipBorder: 'hsl(214 32% 91%)'
      };

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return fallback;
  }

  const styles = window.getComputedStyle(document.documentElement);
  return {
    cardBg: parseHslChannelsToCss(styles.getPropertyValue('--card')) || fallback.cardBg,
    foreground: parseHslChannelsToCss(styles.getPropertyValue('--foreground')) || fallback.foreground,
    tooltipBg: parseHslChannelsToCss(styles.getPropertyValue('--popover'), 0.96) || fallback.tooltipBg,
    tooltipBorder: parseHslChannelsToCss(styles.getPropertyValue('--border')) || fallback.tooltipBorder
  };
});

const normalizedChart = computed(() => buildCategorySalesChartData(props.categories, activeMetric.value));

const positiveSegmentCount = computed(() =>
  normalizedChart.value.items.filter((item) => item.value > 0).length
);

const chartData = computed<ChartData<'doughnut', number[], string>>(() => {
  const tokens = resolvedTokens.value;
  const hasMultipleSlices = positiveSegmentCount.value > 1;

  return {
    labels: normalizedChart.value.labels,
    datasets: [
      {
        label: activeMetric.value === 'revenue' ? 'Sales Revenue' : 'Units Sold',
        data: normalizedChart.value.values,
        backgroundColor: normalizedChart.value.colors,
        borderColor: tokens.cardBg,
        borderWidth: hasMultipleSlices ? 2 : 0,
        hoverOffset: hasMultipleSlices ? 4 : 0
      }
    ]
  };
});

const formatMetricValue = (value: number, metric: CategorySalesMetric): string => {
  if (metric === 'revenue') {
    return formatCurrency(value);
  }
  const units = Math.round(value);
  return `${units.toLocaleString('en-US')} ${units === 1 ? 'unit' : 'units'}`;
};

const chartOptions = computed<ChartOptions<'doughnut'>>(() => {
  const tokens = resolvedTokens.value;
  const currentMetric = activeMetric.value;
  const percentages = normalizedChart.value.percentages;

  return {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '66%',
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        enabled: true,
        backgroundColor: tokens.tooltipBg,
        titleColor: tokens.foreground,
        bodyColor: tokens.foreground,
        borderColor: tokens.tooltipBorder,
        borderWidth: 1,
        padding: 10,
        cornerRadius: 10,
        displayColors: true,
        boxPadding: 4,
        callbacks: {
          title: (items: TooltipItem<'doughnut'>[]) => {
            return items[0]?.label ?? '';
          },
          label: (item: TooltipItem<'doughnut'>) => {
            const rawValue = typeof item.parsed === 'number' ? item.parsed : Number(item.raw ?? 0);
            const safeValue = Number.isFinite(rawValue) ? rawValue : 0;
            const formattedValue = formatMetricValue(safeValue, currentMetric);
            const pct = percentages[item.dataIndex] ?? 0;
            const metricLabel = currentMetric === 'revenue' ? 'Revenue' : 'Units';
            return `${metricLabel}: ${formattedValue} (${pct}%)`;
          }
        }
      }
    }
  };
});
</script>

<template>
  <div :class="cn('w-full min-w-0 space-y-4', props.class)">
    <!-- Segmented Metric Switcher -->
    <div
      role="group"
      aria-label="Category sales metric"
      class="grid grid-cols-2 gap-1 bg-muted/50 p-1 rounded-xl border border-border"
    >
      <button
        type="button"
        :aria-pressed="activeMetric === 'revenue'"
        @click="selectMetric('revenue')"
        :class="[
          'px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer truncate',
          activeMetric === 'revenue'
            ? 'bg-emerald-600 text-white shadow-xs'
            : 'text-muted-foreground hover:text-foreground'
        ]"
      >
        Sales Revenue
      </button>
      <button
        type="button"
        :aria-pressed="activeMetric === 'units'"
        @click="selectMetric('units')"
        :class="[
          'px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer truncate',
          activeMetric === 'units'
            ? 'bg-blue-600 text-white shadow-xs'
            : 'text-muted-foreground hover:text-foreground'
        ]"
      >
        Units Sold
      </button>
    </div>

    <ClientOnly>
      <div
        v-if="normalizedChart.hasData"
        class="flex flex-col sm:flex-row sm:items-center lg:flex-col lg:items-stretch gap-4 min-w-0"
      >
        <!-- Compact Centered Doughnut Canvas -->
        <div class="relative w-44 h-44 sm:w-48 sm:h-48 lg:w-44 lg:h-44 mx-auto shrink-0">
          <Doughnut
            :data="chartData"
            :options="chartOptions"
            :aria-label="ariaLabel"
            class="w-full h-full"
          />
          <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
            <span class="text-lg font-display font-black tracking-tight text-foreground leading-none tabular-nums">
              {{ normalizedChart.items.length }}
            </span>
            <span class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mt-1">
              {{ normalizedChart.items.length === 1 ? 'Category' : 'Categories' }}
            </span>
          </div>
        </div>

        <!-- Compact Ranked Legend -->
        <ul
          :class="cn('flex-1 min-w-0 divide-y divide-border/60 overflow-y-auto pr-1 custom-submenu-scrollbar', legendMaxHeightClass)"
          aria-label="Category sales breakdown"
        >
          <li
            v-for="item in normalizedChart.items"
            :key="item.id"
            class="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0 text-xs min-w-0"
          >
            <div class="flex items-center gap-2 min-w-0 flex-1">
              <svg class="w-2.5 h-2.5 shrink-0" viewBox="0 0 10 10" aria-hidden="true">
                <circle cx="5" cy="5" r="5" :fill="item.color" />
              </svg>
              <span class="font-medium text-foreground truncate" :title="item.name">
                {{ item.name }}
              </span>
            </div>
            <div class="flex items-center gap-2 shrink-0 tabular-nums text-right">
              <span class="font-bold text-foreground">
                {{ formatMetricValue(item.value, activeMetric) }}
              </span>
              <span class="w-11 text-[11px] font-semibold text-muted-foreground">
                {{ item.percentage }}%
              </span>
            </div>
          </li>
        </ul>
      </div>

      <div
        v-else
        class="h-56 w-full flex items-center justify-center rounded-xl border border-dashed border-border/70 px-4 text-center text-xs text-muted-foreground"
      >
        {{ emptyMessage }}
      </div>

      <template #fallback>
        <div class="flex flex-col sm:flex-row sm:items-center lg:flex-col lg:items-stretch gap-4">
          <div class="w-44 h-44 mx-auto rounded-full bg-muted/30 animate-pulse shrink-0" aria-hidden="true" />
          <div class="flex-1 space-y-2" aria-hidden="true">
            <div class="h-4 rounded bg-muted/30 animate-pulse" />
            <div class="h-4 rounded bg-muted/30 animate-pulse" />
            <div class="h-4 rounded bg-muted/30 animate-pulse" />
          </div>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>
