<!-- File: /components/admin/email/AdminEmailTabs.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { cn } from '@/utils';
import { useAdminPermissions } from '@/composables/useAdminPermissions';

/** Logs · Campaigns · Templates · Lists · Do not message, then the "campaign is sending" banner; at the top of every email admin page (mirrors `AdminSmsTabs`). */
defineProps<{ active: 'logs' | 'campaigns' | 'templates' | 'lists' | 'blocked' }>();

const { hasPermission } = useAdminPermissions();

const tabs = computed(() =>
  [
    { key: 'logs', label: 'Logs', href: '/admin/email/', perm: 'email_api.view_emaillog' },
    { key: 'campaigns', label: 'Campaigns', href: '/admin/email/campaigns/', perm: 'email_api.view_emailcampaign' },
    { key: 'templates', label: 'Templates', href: '/admin/email/templates/', perm: 'email_api.view_emailtemplate' },
    { key: 'lists', label: 'Lists', href: '/admin/email/lists/', perm: 'email_api.view_emailcontactlist' },
    { key: 'blocked', label: 'Do not message', href: '/admin/email/do-not-message/', perm: 'email_api.view_emaildonotmessage' }
  ].filter((tab) => hasPermission(tab.perm))
);
</script>

<template>
  <div class="space-y-4">
    <nav class="flex items-center gap-1 border-b border-border" aria-label="Email sections">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.key"
        :to="tab.href"
        :aria-current="tab.key === active ? 'page' : undefined"
        :class="cn(
          'px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 -mb-px transition-colors',
          tab.key === active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
        )"
      >
        {{ tab.label }}
      </NuxtLink>
    </nav>
    <AdminEmailOngoingBanner />
  </div>
</template>
