<!-- File: /features/admin/components/AdminBarChart.vue -->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  Tooltip,
  Legend,
  type ChartData,
  type ChartDataset,
  type ChartOptions,
  type TooltipItem
} from 'chart.js';
import { Bar } from 'vue-chartjs';
import { useUIStore } from '@/stores/ui';
import { cn } from '@/utils';
import { parseHslChannelsToCss } from '@/utils/chart';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  Tooltip,
  Legend
);

export interface AdminBarChartDataset {
  label: string;
  data: Array<number | null>;
  backgroundColor?: string;
  hoverBackgroundColor?: string;
  borderColor?: string;
  themeRole?: 'primary' | 'muted';
  borderWidth?: number;
  borderRadius?: number;
  maxBarThickness?: number;
}

export interface BarTooltipFormatterContext {
  datasetLabel: string;
  dataIndex: number;
  datasetIndex: number;
}

interface Props {
  labels: string[];
  datasets: AdminBarChartDataset[];
  options?: ChartOptions<'bar'>;
  heightClass?: string;
  showLegend?: boolean;
  emptyMessage?: string;
  ariaLabel?: string;
  yAxisFormatter?: (value: number) => string;
  tooltipValueFormatter?: (value: number, context: BarTooltipFormatterContext) => string;
  tooltipTitleFormatter?: (label: string, index: number) => string;
}

const props = withDefaults(defineProps<Props>(), {
  options: undefined,
  heightClass: 'h-64',
  showLegend: false,
  emptyMessage: 'No chart data available.',
  ariaLabel: 'Bar chart',
  yAxisFormatter: undefined,
  tooltipValueFormatter: undefined,
  tooltipTitleFormatter: undefined
});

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
        primary: 'hsl(199 89% 60%)',
        primaryBar: 'hsl(199 89% 60% / 0.82)',
        mutedBar: 'hsl(215 20% 45% / 0.7)',
        mutedHover: 'hsl(215 20% 55%)',
        text: 'hsl(215 20% 65%)',
        foreground: 'hsl(210 40% 96%)',
        border: 'hsl(217 25% 24% / 0.7)',
        tooltipBg: 'hsl(217 33% 17% / 0.96)',
        tooltipBorder: 'hsl(217 25% 24%)'
      }
    : {
        primary: 'hsl(213 83% 53%)',
        primaryBar: 'hsl(213 83% 53% / 0.85)',
        mutedBar: 'hsl(215 20% 75% / 0.8)',
        mutedHover: 'hsl(215 20% 65%)',
        text: 'hsl(221 13% 46%)',
        foreground: 'hsl(220 43% 11%)',
        border: 'hsl(214 32% 91% / 0.9)',
        tooltipBg: 'hsl(0 0% 100% / 0.96)',
        tooltipBorder: 'hsl(214 32% 91%)'
      };

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return fallback;
  }

  const styles = window.getComputedStyle(document.documentElement);
  return {
    primary: parseHslChannelsToCss(styles.getPropertyValue('--primary')) || fallback.primary,
    primaryBar: parseHslChannelsToCss(styles.getPropertyValue('--primary'), dark ? 0.82 : 0.85) || fallback.primaryBar,
    mutedBar: fallback.mutedBar,
    mutedHover: fallback.mutedHover,
    text: parseHslChannelsToCss(styles.getPropertyValue('--muted-foreground')) || fallback.text,
    foreground: parseHslChannelsToCss(styles.getPropertyValue('--foreground')) || fallback.foreground,
    border: parseHslChannelsToCss(styles.getPropertyValue('--border'), dark ? 0.65 : 0.85) || fallback.border,
    tooltipBg: parseHslChannelsToCss(styles.getPropertyValue('--popover'), 0.96) || fallback.tooltipBg,
    tooltipBorder: parseHslChannelsToCss(styles.getPropertyValue('--border')) || fallback.tooltipBorder
  };
});

const hasData = computed(() => {
  if (!Array.isArray(props.labels) || props.labels.length === 0) return false;
  if (!Array.isArray(props.datasets) || props.datasets.length === 0) return false;
  return props.datasets.some(
    (dataset) => Array.isArray(dataset.data) && dataset.data.some((point) => point !== null && Number.isFinite(point))
  );
});

const chartData = computed<ChartData<'bar', Array<number | null>, string>>(() => {
  const tokens = resolvedTokens.value;

  const normalizedDatasets: ChartDataset<'bar', Array<number | null>>[] = props.datasets.map((dataset, index) => {
    const isMuted = dataset.themeRole === 'muted' || (dataset.themeRole !== 'primary' && index > 0);
    const backgroundColor = dataset.backgroundColor || (isMuted ? tokens.mutedBar : tokens.primaryBar);
    const hoverBackgroundColor = dataset.hoverBackgroundColor || (isMuted ? tokens.mutedHover : tokens.primary);
    const borderColor = dataset.borderColor || (isMuted ? tokens.mutedHover : tokens.primary);

    return {
      label: dataset.label,
      data: dataset.data,
      backgroundColor,
      hoverBackgroundColor,
      borderColor,
      borderWidth: dataset.borderWidth ?? 0,
      borderRadius: dataset.borderRadius ?? 6,
      borderSkipped: 'bottom',
      maxBarThickness: dataset.maxBarThickness ?? 36,
      barPercentage: 0.8,
      categoryPercentage: 0.85
    };
  });

  return {
    labels: props.labels,
    datasets: normalizedDatasets
  };
});

const chartOptions = computed<ChartOptions<'bar'>>(() => {
  const tokens = resolvedTokens.value;
  const userOptions = props.options ?? {};

  const baseOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false
    },
    plugins: {
      legend: {
        display: props.showLegend,
        labels: {
          color: tokens.text,
          usePointStyle: true,
          boxWidth: 8,
          boxHeight: 8,
          font: {
            size: 11,
            weight: 600
          }
        }
      },
      tooltip: {
        enabled: true,
        mode: 'index',
        intersect: false,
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
          title: (items: TooltipItem<'bar'>[]) => {
            const first = items[0];
            if (!first) return '';
            const label = first.label ?? '';
            return props.tooltipTitleFormatter ? props.tooltipTitleFormatter(label, first.dataIndex) : label;
          },
          label: (item: TooltipItem<'bar'>) => {
            const datasetLabel = item.dataset.label || '';
            const rawValue = typeof item.parsed.y === 'number' ? item.parsed.y : Number(item.raw ?? 0);
            const safeValue = Number.isFinite(rawValue) ? rawValue : 0;
            const formatted = props.tooltipValueFormatter
              ? props.tooltipValueFormatter(safeValue, {
                  datasetLabel,
                  dataIndex: item.dataIndex,
                  datasetIndex: item.datasetIndex
                })
              : safeValue.toLocaleString('en-US');

            return datasetLabel ? `${datasetLabel}: ${formatted}` : formatted;
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        },
        border: {
          display: false
        },
        ticks: {
          color: tokens.text,
          maxRotation: 0,
          minRotation: 0,
          autoSkip: true,
          autoSkipPadding: 14,
          maxTicksLimit: 12,
          font: {
            size: 11,
            weight: 500
          }
        }
      },
      y: {
        beginAtZero: true,
        suggestedMax: 1,
        grid: {
          color: tokens.border
        },
        border: {
          display: false
        },
        ticks: {
          color: tokens.text,
          maxTicksLimit: 5,
          precision: 0,
          font: {
            size: 11,
            weight: 500
          },
          callback: (value: string | number) => {
            const num = typeof value === 'number' ? value : Number(value);
            if (!Number.isFinite(num)) return String(value);
            return props.yAxisFormatter ? props.yAxisFormatter(num) : num.toLocaleString('en-US');
          }
        }
      }
    }
  };

  const baseX = (baseOptions.scales?.x ?? {}) as Record<string, unknown>;
  const userX = (userOptions.scales?.x ?? {}) as Record<string, unknown>;
  const baseY = (baseOptions.scales?.y ?? {}) as Record<string, unknown>;
  const userY = (userOptions.scales?.y ?? {}) as Record<string, unknown>;

  return {
    ...baseOptions,
    ...userOptions,
    plugins: {
      ...baseOptions.plugins,
      ...userOptions.plugins,
      legend: {
        ...baseOptions.plugins?.legend,
        ...userOptions.plugins?.legend
      },
      tooltip: {
        ...baseOptions.plugins?.tooltip,
        ...userOptions.plugins?.tooltip
      }
    },
    scales: {
      ...userOptions.scales,
      x: {
        ...baseX,
        ...userX,
        grid: {
          ...((baseX.grid ?? {}) as Record<string, unknown>),
          ...((userX.grid ?? {}) as Record<string, unknown>)
        },
        ticks: {
          ...((baseX.ticks ?? {}) as Record<string, unknown>),
          ...((userX.ticks ?? {}) as Record<string, unknown>)
        }
      },
      y: {
        ...baseY,
        ...userY,
        grid: {
          ...((baseY.grid ?? {}) as Record<string, unknown>),
          ...((userY.grid ?? {}) as Record<string, unknown>)
        },
        ticks: {
          ...((baseY.ticks ?? {}) as Record<string, unknown>),
          ...((userY.ticks ?? {}) as Record<string, unknown>)
        }
      }
    }
  } as ChartOptions<'bar'>;
});
</script>

<template>
  <div :class="cn('relative w-full min-w-0', heightClass)">
    <ClientOnly>
      <template v-if="hasData">
        <Bar
          :data="chartData"
          :options="chartOptions"
          :aria-label="ariaLabel"
          class="w-full h-full"
        />
      </template>
      <div
        v-else
        class="h-full w-full flex items-center justify-center rounded-xl border border-dashed border-border/70 px-4 text-center text-xs text-muted-foreground"
      >
        {{ emptyMessage }}
      </div>

      <template #fallback>
        <div
          class="h-full w-full rounded-xl bg-muted/30 animate-pulse"
          aria-hidden="true"
        />
      </template>
    </ClientOnly>
  </div>
</template>
