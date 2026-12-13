<!-- File: /pages/admin/sms/templates.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { RefreshCw, AlertCircle, Plus, Loader2, Pencil, Trash2, Search } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useSmsService } from '@/composables/useSmsService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useToast } from '@/composables/useToast';
import type { SmsTemplate } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import AdminSmsTabs from '@/components/admin/sms/AdminSmsTabs.vue';
import AdminSmsMessageField from '@/components/admin/sms/AdminSmsMessageField.vue';

definePageMeta({ layout: false });
useSeoMeta({ title: 'SMS Templates', robots: 'noindex, nofollow' });

const PERM_VIEW = 'sms_api.view_smstemplate';
const PERM_ADD = 'sms_api.add_smstemplate';
const PERM_CHANGE = 'sms_api.change_smstemplate';
const PERM_DELETE = 'sms_api.delete_smstemplate';

const smsService = useSmsService();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const { hasPermission } = useAdminPermissions();

const canCreate = computed(() => hasPermission(PERM_ADD));
const canEdit = computed(() => hasPermission(PERM_CHANGE));
const canDelete = computed(() => hasPermission(PERM_DELETE));

const templates = ref<SmsTemplate[]>([]);
const totalCount = ref(0);
const isLoading = ref(false);
const errorMsg = ref<string | null>(null);

const searchQuery = ref('');
const debouncedSearch = refDebounced(searchQuery, 300);
const currentPage = ref(1);
const itemsPerPage = 10;
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / itemsPerPage)));

const fetchTemplates = async () => {
  if (!hasPermission(PERM_VIEW)) {
    errorMsg.value = `Access denied. The ${PERM_VIEW} permission is required.`;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const res = await smsService.getSmsTemplates({ page: currentPage.value, page_size: itemsPerPage, search: debouncedSearch.value });
    templates.value = res.results ?? [];
    totalCount.value = res.count ?? 0;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to load the SMS templates.');
  } finally {
    isLoading.value = false;
  }
};

watch(debouncedSearch, () => {
  currentPage.value = 1;
  fetchTemplates();
});
watch(currentPage, fetchTemplates);
onMounted(fetchTemplates);

const columns: UiTableColumn[] = [
  { key: 'name', label: 'Name' },
  { key: 'body', label: 'Message' },
  { key: 'size', label: 'Size' },
  { key: 'actions', label: '', align: 'right' }
];

// Create / edit
const isFormOpen = ref(false);
const editing = ref<SmsTemplate | null>(null);
const formName = ref('');
const formBody = ref('');
const formErrors = ref<Record<string, string>>({});
const isSaving = ref(false);

const openCreate = () => {
  editing.value = null;
  formName.value = '';
  formBody.value = '';
  formErrors.value = {};
  isFormOpen.value = true;
};
const openEdit = (item: SmsTemplate) => {
  editing.value = item;
  formName.value = item.name;
  formBody.value = item.body;
  formErrors.value = {};
  isFormOpen.value = true;
};

const firstError = (value: unknown): string => (Array.isArray(value) ? String(value[0]) : String(value ?? ''));

const save = async () => {
  if (isSaving.value) return;
  formErrors.value = {};
  if (!formName.value.trim()) formErrors.value.name = 'Enter a name.';
  if (!formBody.value.trim()) formErrors.value.body = 'Write the message.';
  if (Object.keys(formErrors.value).length) return;
  isSaving.value = true;
  try {
    const payload = { name: formName.value.trim(), body: formBody.value };
    if (editing.value) await smsService.updateSmsTemplate(editing.value.id, payload);
    else await smsService.createSmsTemplate(payload);
    toastSuccess(editing.value ? 'Template updated.' : 'Template created.');
    isFormOpen.value = false;
    await fetchTemplates();
  } catch (err: unknown) {
    const data = (err as { data?: Record<string, unknown> })?.data;
    if (data && typeof data === 'object' && (data.name || data.body)) {
      if (data.name) formErrors.value.name = firstError(data.name);
      if (data.body) formErrors.value.body = firstError(data.body);
    } else {
      handleApiError(err, 'Failed to save the template.');
    }
  } finally {
    isSaving.value = false;
  }
};

// Delete
const deleting = ref<SmsTemplate | null>(null);
const isDeleting = ref(false);
const confirmDelete = async () => {
  if (!deleting.value || isDeleting.value) return;
  isDeleting.value = true;
  try {
    await smsService.deleteSmsTemplate(deleting.value.id);
    toastSuccess('Template deleted.');
    deleting.value = null;
    await fetchTemplates();
  } catch (err: unknown) {
    handleApiError(err, 'Failed to delete the template.');
  } finally {
    isDeleting.value = false;
  }
};
</script>

<template>
  <NuxtLayout name="admin">
    <template #header-title>
      <div class="flex items-center gap-2">
        <span class="text-muted-foreground/40 font-light select-none">/</span>
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">SMS</h1>
      </div>
    </template>
    <template #header-actions>
      <UiButton variant="outline" class="rounded-xl h-9 px-3.5 gap-1.5 border-border font-bold text-xs" :disabled="isLoading" @click="fetchTemplates">
        <RefreshCw :class="['w-3.5 h-3.5', isLoading && 'animate-spin']" />
        <span>Refresh</span>
      </UiButton>
      <UiButton v-if="canCreate" variant="primary" class="rounded-xl h-9 px-3.5 gap-1.5 font-bold text-xs" @click="openCreate">
        <Plus class="w-3.5 h-3.5" />
        <span>New template</span>
      </UiButton>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <AdminSmsTabs active="templates" />

      <p class="text-xs text-muted-foreground leading-relaxed">
        A template is a reusable message for campaigns. Use <code class="font-mono">{first_name}</code>,
        <code class="font-mono">{full_name}</code> and <code class="font-mono">{store}</code>; a customer without a name gets "Customer".
        Editing a template never changes a campaign that already copied it.
      </p>

      <div class="bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
        <UiSearchInput v-model="searchQuery" placeholder="Search name or message..." class="w-full sm:w-80" />
      </div>

      <div v-if="errorMsg" class="h-48 flex flex-col items-center justify-center gap-3 p-6 text-center bg-card border border-border rounded-2xl">
        <AlertCircle class="w-8 h-8 text-destructive" />
        <p class="text-sm text-muted-foreground max-w-md">{{ errorMsg }}</p>
        <UiButton variant="primary" class="rounded-xl h-9 px-4 font-bold text-xs" @click="fetchTemplates">Try Again</UiButton>
      </div>

      <UiTable v-else :columns="columns" :data="templates" :loading="isLoading" key-field="id">
        <template #cell-name="{ item }">
          <span class="text-sm font-bold text-foreground">{{ item.name }}</span>
        </template>
        <template #cell-body="{ item }">
          <p class="text-xs text-muted-foreground max-w-md line-clamp-2 break-words" :title="item.body">{{ item.body }}</p>
        </template>
        <template #cell-size="{ item }">
          <span class="text-xs text-muted-foreground tabular-nums">{{ item.size.encoding }} · {{ item.size.parts }} SMS</span>
        </template>
        <template #cell-actions="{ item }">
          <div class="flex items-center justify-end gap-1">
            <button
              v-if="canEdit"
              type="button"
              class="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10"
              :aria-label="`Edit ${item.name}`"
              @click="openEdit(item)"
            >
              <Pencil class="w-4 h-4" />
            </button>
            <button
              v-if="canDelete"
              type="button"
              class="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              :aria-label="`Delete ${item.name}`"
              @click="deleting = item"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </template>
        <template #empty>
          <div class="flex flex-col items-center justify-center gap-3 text-muted-foreground py-12">
            <Search class="w-7 h-7" />
            <p class="font-display font-medium text-lg text-foreground">No templates yet</p>
          </div>
        </template>
        <template #footer>
          <UiPagination
            v-model:current-page="currentPage"
            :total-pages="totalPages"
            :total-count="totalCount"
            :items-per-page="itemsPerPage"
            item-label="templates"
            prefix-label="Showing"
            variant="footer"
          />
        </template>
      </UiTable>
    </div>

    <UiAdminModal :is-open="isFormOpen" max-width="max-w-lg" :show-close-button="false" @close="isFormOpen = false">
      <form class="w-full flex flex-col" novalidate @submit.prevent="save">
        <div class="p-6 border-b border-border">
          <span class="text-[10px] uppercase font-bold tracking-[0.2em] text-primary">SMS template</span>
          <h2 class="text-[20px] font-display font-black tracking-tight text-foreground mt-0.5">{{ editing ? 'Edit template' : 'New template' }}</h2>
        </div>
        <div class="p-6 space-y-4">
          <div class="space-y-1.5">
            <label for="tpl-name" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Name</label>
            <input
              id="tpl-name"
              v-model="formName"
              type="text"
              maxlength="120"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <p v-if="formErrors.name" class="text-xs font-semibold text-destructive" role="alert">{{ formErrors.name }}</p>
          </div>
          <div>
            <AdminSmsMessageField id="tpl-body" v-model="formBody" />
            <p v-if="formErrors.body" class="text-xs font-semibold text-destructive mt-1" role="alert">{{ formErrors.body }}</p>
          </div>
        </div>
        <div class="p-6 pt-0 flex items-center justify-end gap-2">
          <UiButton type="button" variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="isFormOpen = false">Cancel</UiButton>
          <UiButton type="submit" variant="primary" class="rounded-xl h-10 px-5 gap-1.5 font-bold text-xs" :disabled="isSaving">
            <Loader2 v-if="isSaving" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ editing ? 'Save changes' : 'Create template' }}</span>
          </UiButton>
        </div>
      </form>
    </UiAdminModal>

    <UiAdminModal :is-open="!!deleting" max-width="max-w-md" :show-close-button="false" @close="deleting = null">
      <div class="p-6 space-y-4">
        <h2 class="text-lg font-display font-black text-foreground">Delete this template?</h2>
        <p class="text-sm text-muted-foreground">
          "{{ deleting?.name }}" will no longer be offered for new campaigns. Campaigns that already used it keep their message.
        </p>
        <div class="flex items-center justify-end gap-2">
          <UiButton variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="deleting = null">Keep it</UiButton>
          <UiButton variant="primary" class="rounded-xl h-10 px-4 gap-1.5 font-bold text-xs bg-destructive hover:bg-destructive/90" :disabled="isDeleting" @click="confirmDelete">
            <Loader2 v-if="isDeleting" class="w-3.5 h-3.5 animate-spin" />
            <span>Delete</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
