<!-- File: /components/home/HomeAnnouncementMarquee.vue -->
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  messages?: string[] | null;
}>();

const DEFAULT_MESSAGES = [
  "Welcome to Bangladeshi's Trusted Retail Store",
  'We are open now!',
];

// Rendered twice back-to-back so the CSS animation (translateX(-50%)) loops
// seamlessly, whatever the message count.
const loopedMessages = computed(() => {
  const messages = props.messages && props.messages.length > 0 ? props.messages : DEFAULT_MESSAGES;
  return [...messages, ...messages];
});
</script>

<template>
  <section class="container mx-auto px-4 py-1" aria-label="Store Announcement">
    <div class="bg-card border border-border/60 overflow-hidden rounded-sm flex items-center p-1">
      <div class="overflow-hidden relative w-full flex">
        <div class="animate-marquee whitespace-nowrap flex items-center gap-12 text-sm font-medium text-foreground py-1">
          <span v-for="(message, index) in loopedMessages" :key="index">{{ message }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
@keyframes marquee {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(-50%);
  }
}

.animate-marquee {
  display: inline-flex;
  animation: marquee 30s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .animate-marquee {
    animation: none;
  }
}
</style>
