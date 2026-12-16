<!-- File: /components/admin/sms/AdminSmsTabs.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { cn } from '@/utils';
import { useAdminPermissions } from '@/composables/useAdminPermissions';

/** Logs · Campaigns · Templates · Lists · Do not message, then the "campaign is sending" banner; at the top of every SMS admin page. */
defineProps<{ active: 'logs' | 'campaigns' | 'templates' | 'lists' | 'blocked' }>();

const { hasPermission } = useAdminPermissions();

const tabs = computed(() =>
  [
    { key: 'logs', label: 'Logs', href: '/admin/sms/', perm: 'sms_api.view_smslog' },
    { key: 'campaigns', label: 'Campaigns', href: '/admin/sms/campaigns/', perm: 'sms_api.view_smscampaign' },
    { key: 'templates', label: 'Templates', href: '/admin/sms/templates/', perm: 'sms_api.view_smstemplate' },
    { key: 'lists', label: 'Lists', href: '/admin/sms/lists/', perm: 'sms_api.view_smscontactlist' },
    { key: 'blocked', label: 'Do not message', href: '/admin/sms/do-not-message/', perm: 'sms_api.view_smsdonotmessage' }
  ].filter((tab) => hasPermission(tab.perm))
);
</script>

<template>
  <div class="space-y-4">
    <nav class="flex items-center gap-1 border-b border-border" aria-label="SMS sections">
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
    <AdminSmsOngoingBanner />
  </div>
</template>
