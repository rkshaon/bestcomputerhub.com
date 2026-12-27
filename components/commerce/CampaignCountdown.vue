<!-- File: /components/commerce/CampaignCountdown.vue -->
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { getCountdown } from '@/utils/campaign';

/**
 * Counts down to a campaign's end. The server's clock is the reference: the
 * gap between `serverTime` and this device's clock at load is kept, so a
 * wrong device clock does not shorten or stretch the sale. Server rendering
 * shows the first value; the timer starts in the browser.
 */
const props = defineProps<{
  endsAt: string;
  /** The server's time when the data was loaded; the device clock is used when absent. */
  serverTime?: string | null;
}>();

const emit = defineEmits<{ (e: 'ended'): void }>();

const offsetMs = ref(0);
const now = ref(new Date());
let timer: ReturnType<typeof setInterval> | null = null;
let announced = false;

const countdown = computed(() => getCountdown(props.endsAt, now.value));

const tick = () => {
  now.value = new Date(Date.now() + offsetMs.value);
  if (countdown.value.ended && !announced) {
    announced = true;
    emit('ended');
  }
};

onMounted(() => {
  const server = props.serverTime ? new Date(props.serverTime).getTime() : Number.NaN;
  offsetMs.value = Number.isFinite(server) ? server - Date.now() : 0;
  tick();
  timer = setInterval(tick, 1000);
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
});

const pad = (n: number) => String(n).padStart(2, '0');
const units = computed(() => [
  { label: 'Days', value: String(countdown.value.days) },
  { label: 'Hours', value: pad(countdown.value.hours) },
  { label: 'Minutes', value: pad(countdown.value.minutes) },
  { label: 'Seconds', value: pad(countdown.value.seconds) }
]);
</script>

<template>
  <div
    class="flex items-center gap-2 sm:gap-3"
    role="timer"
    :aria-label="countdown.ended ? 'Campaign ended' : 'Time left in the campaign'"
    data-testid="campaign-countdown"
  >
    <template v-if="!countdown.ended">
      <div
        v-for="unit in units"
        :key="unit.label"
        class="min-w-[3.5rem] sm:min-w-[4.5rem] rounded-xl bg-card border border-border px-2 py-2 text-center"
      >
        <div class="text-xl sm:text-2xl font-extrabold tabular-nums text-foreground">{{ unit.value }}</div>
        <div class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{{ unit.label }}</div>
      </div>
    </template>
    <p v-else class="text-sm font-bold text-muted-foreground">This campaign has ended.</p>
  </div>
</template>
