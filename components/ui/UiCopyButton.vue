<!-- File: /components/ui/UiCopyButton.vue -->
<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue';
import { Copy, Check } from 'lucide-vue-next';
import { toastError, toastSuccess } from '@/composables/useToast';

/**
 * A small icon button that copies `value` to the clipboard (a phone number,
 * an email address). Uses the Clipboard API and falls back to a hidden
 * textarea where it is unavailable (for example a page served over plain
 * HTTP). Shows a check mark for a moment and a toast; an error toast if the
 * browser refuses.
 */
const props = withDefaults(defineProps<{
  value: string | null | undefined;
  /** What is being copied, used for the tooltip and the toast: "phone number", "email". */
  label?: string;
}>(), { label: 'text' });

const copied = ref(false);
let resetTimer: ReturnType<typeof setTimeout> | undefined;

const fallbackCopy = (text: string): boolean => {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand('copy');
  } finally {
    document.body.removeChild(area);
  }
};

const copy = async () => {
  const text = (props.value ?? '').trim();
  if (!text) return;
  let ok = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    } else {
      ok = fallbackCopy(text);
    }
  } catch {
    ok = fallbackCopy(text);
  }
  if (!ok) {
    toastError(`Could not copy the ${props.label}. Select it and copy by hand.`);
    return;
  }
  copied.value = true;
  toastSuccess(`Copied the ${props.label}.`);
  clearTimeout(resetTimer);
  resetTimer = setTimeout(() => { copied.value = false; }, 2000);
};

onBeforeUnmount(() => clearTimeout(resetTimer));
</script>

<template>
  <button
    v-if="value"
    type="button"
    class="inline-flex items-center justify-center w-6 h-6 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0 align-middle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    :title="copied ? 'Copied' : `Copy ${label}`"
    :aria-label="`Copy ${label}`"
    @click.stop.prevent="copy"
  >
    <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
    <Copy v-else class="w-3.5 h-3.5" aria-hidden="true" />
  </button>
</template>
