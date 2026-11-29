<!-- File: /features/admin/components/AdminLineChart.vue -->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  LineController,
  Tooltip,
  Legend,
  Filler,
  type ChartData,
  type ChartDataset,
  type ChartOptions,
  type TooltipItem
} from 'chart.js';
import { Line } from 'vue-chartjs';
import { useUIStore } from '@/stores/ui';
import { cn } from '@/utils';
import { parseHslChannelsToCss } from '@/utils/chart';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  LineController,
  Tooltip,
  Legend,
  Filler
);

export interface AdminLineChartDataset {
  label: string;
  data: Array<number | null>;
  borderColor?: string;
  backgroundColor?: string;
  themeRole?: 'primary' | 'muted';
  borderWidth?: number;
  borderDash?: number[];
  fill?: boolean;
  tension?: number;
  pointRadius?: number;
  pointHoverRadius?: number;
}

export interface TooltipFormatterContext {
  datasetLabel: string;
  dataIndex: number;
  datasetIndex: number;
}

interface Props {
  labels: string[];
  datasets: AdminLineChartDataset[];
  options?: ChartOptions<'line'>;
  heightClass?: string;
  showLegend?: boolean;
  emptyMessage?: string;
  ariaLabel?: string;
  yAxisFormatter?: (value: number) => string;
  tooltipValueFormatter?: (value: number, context: TooltipFormatterContext) => string;
  tooltipTitleFormatter?: (label: string, index: number) => string;
}

const props = withDefaults(defineProps<Props>(), {
  options: undefined,
  heightClass: 'h-64',
  showLegend: false,
  emptyMessage: 'No chart data available.',
  ariaLabel: 'Line chart',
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
        primaryFill: 'hsl(199 89% 60% / 0.16)',
        mutedLine: 'hsl(215 20% 45%)',
        text: 'hsl(215 20% 65%)',
        foreground: 'hsl(210 40% 96%)',
        border: 'hsl(217 25% 24% / 0.7)',
        tooltipBg: 'hsl(217 33% 17% / 0.96)',
        tooltipBorder: 'hsl(217 25% 24%)'
      }
    : {
        primary: 'hsl(213 83% 53%)',
        primaryFill: 'hsl(213 83% 53% / 0.12)',
        mutedLine: 'hsl(215 20% 75%)',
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
    primaryFill: parseHslChannelsToCss(styles.getPropertyValue('--primary'), dark ? 0.16 : 0.12) || fallback.primaryFill,
    mutedLine: dark ? '#475569' : '#cbd5e1',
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

const chartData = computed<ChartData<'line', Array<number | null>, string>>(() => {
  const tokens = resolvedTokens.value;

  const normalizedDatasets: ChartDataset<'line', Array<number | null>>[] = props.datasets.map((dataset, index) => {
    const validPointCount = dataset.data.filter((point) => point !== null && Number.isFinite(point)).length;
    const isSinglePoint = validPointCount <= 1;

    const defaultBorderColor =
      dataset.themeRole === 'muted'
        ? tokens.mutedLine
        : dataset.themeRole === 'primary' || index === 0
          ? tokens.primary
          : tokens.mutedLine;

    const borderColor = dataset.borderColor || defaultBorderColor;
    const backgroundColor =
      dataset.backgroundColor ||
      (dataset.fill ? (dataset.themeRole === 'muted' ? 'transparent' : tokens.primaryFill) : borderColor);

    return {
      label: dataset.label,
      data: dataset.data,
      borderColor,
      backgroundColor,
      borderWidth: dataset.borderWidth ?? 2.5,
      borderDash: dataset.borderDash,
      fill: dataset.fill ?? false,
      tension: dataset.tension ?? 0.3,
      pointRadius: dataset.pointRadius ?? (isSinglePoint ? 5 : 2),
      pointHoverRadius: dataset.pointHoverRadius ?? 5,
      pointHitRadius: 12,
      pointBackgroundColor: borderColor,
      pointBorderColor: tokens.tooltipBg,
      pointBorderWidth: isSinglePoint ? 2 : 1
    };
  });

  return {
    labels: props.labels,
    datasets: normalizedDatasets
  };
});

const chartOptions = computed<ChartOptions<'line'>>(() => {
  const tokens = resolvedTokens.value;
  const userOptions = props.options ?? {};

  const baseOptions: ChartOptions<'line'> = {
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
          title: (items: TooltipItem<'line'>[]) => {
            const first = items[0];
            if (!first) return '';
            const label = first.label ?? '';
            return props.tooltipTitleFormatter ? props.tooltipTitleFormatter(label, first.dataIndex) : label;
          },
          label: (item: TooltipItem<'line'>) => {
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
          autoSkip: true,
          maxTicksLimit: 8,
          font: {
            size: 11,
            weight: 500
          }
        }
      },
      y: {
        beginAtZero: true,
        grid: {
          color: tokens.border
        },
        border: {
          display: false
        },
        ticks: {
          color: tokens.text,
          maxTicksLimit: 5,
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
  } as ChartOptions<'line'>;
});
</script>

<template>
  <div :class="cn('relative w-full min-w-0', heightClass)">
    <ClientOnly>
      <template v-if="hasData">
        <Line
          :data="chartData"
          :options="chartOptions"
          :aria-label="ariaLabel"
          class="w-full h-full"
        />
      </template>
      <div
        v-else
        class="h-full w-full flex items-center justify-center rounded-xl border border-dashed border-border/70 text-xs text-muted-foreground"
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
