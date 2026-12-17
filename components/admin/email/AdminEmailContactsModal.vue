<!-- File: /components/admin/email/AdminEmailContactsModal.vue -->
<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useEmailService } from '@/composables/useEmailService';
import { useToast } from '@/composables/useToast';
import type { EmailContact, EmailContactList } from '@/types';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiButton from '@/components/ui/Button.vue';

/** The addresses in one list, searchable and paged. Read only. Twin of `AdminSmsContactsModal`. */
const props = defineProps<{ isOpen: boolean; list: EmailContactList | null }>();
const emit = defineEmits<{ (e: 'close'): void }>();

const emailService = useEmailService();
const { extractErrorMessage } = useToast();

const contacts = ref<EmailContact[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = 15;
const query = ref('');
const debounced = refDebounced(query, 300);
const isLoading = ref(false);
const error = ref<string | null>(null);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

const load = async () => {
  if (!props.list) return;
  isLoading.value = true;
  error.value = null;
  try {
    const res = await emailService.getEmailContacts(props.list.id, { page: page.value, page_size: pageSize, search: debounced.value });
    contacts.value = res.results ?? [];
    total.value = res.count ?? 0;
  } catch (err: unknown) {
    error.value = extractErrorMessage(err, 'Failed to load the addresses.');
  } finally {
    isLoading.value = false;
  }
};

watch(
  () => [props.isOpen, props.list?.id],
  () => {
    if (!props.isOpen) return;
    query.value = '';
    page.value = 1;
    contacts.value = [];
    load();
  },
  { immediate: true }
);
watch(debounced, () => {
  page.value = 1;
  load();
});
watch(page, load);
</script>

<template>
  <UiAdminModal :is-open="isOpen" max-width="max-w-lg" :show-close-button="false" @close="emit('close')">
    <div class="w-full flex flex-col max-h-[85vh]">
      <div class="p-6 border-b border-border">
        <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">Email list</span>
        <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">{{ list?.name }}</h2>
        <p class="text-xs text-muted-foreground mt-1">{{ total }} addresses</p>
      </div>
      <div class="p-6 space-y-3 overflow-y-auto">
        <input
          v-model="query"
          type="search"
          placeholder="Search address or name..."
          aria-label="Search the list"
          class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        />
        <p v-if="error" class="text-sm text-destructive" role="alert">{{ error }}</p>
        <div v-else-if="isLoading" class="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 class="w-4 h-4 animate-spin" /> Loading...</div>
        <p v-else-if="!contacts.length" class="text-sm text-muted-foreground">No addresses found.</p>
        <ul v-else class="border border-border rounded-lg divide-y divide-border">
          <li v-for="item in contacts" :key="item.id" class="px-3 py-2 flex items-center justify-between gap-3 text-sm">
            <span class="font-mono text-foreground truncate">{{ item.email }}</span>
            <span class="text-xs text-muted-foreground truncate">{{ item.name || 'no name' }}</span>
          </li>
        </ul>
        <div v-if="totalPages > 1" class="flex items-center justify-between text-xs text-muted-foreground">
          <button type="button" class="font-semibold hover:text-foreground disabled:opacity-40" :disabled="page <= 1" @click="page--">Previous</button>
          <span>Page {{ page }} of {{ totalPages }}</span>
          <button type="button" class="font-semibold hover:text-foreground disabled:opacity-40" :disabled="page >= totalPages" @click="page++">Next</button>
        </div>
      </div>
      <div class="p-6 pt-4 border-t border-border flex justify-end">
        <UiButton type="button" variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="emit('close')">Close</UiButton>
      </div>
    </div>
  </UiAdminModal>
</template>
