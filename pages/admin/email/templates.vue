<!-- File: /pages/admin/email/templates.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { AlertCircle, Plus, Loader2, Pencil, Trash2, Search, Eye } from 'lucide-vue-next';
import { refDebounced } from '@vueuse/core';
import { useEmailService } from '@/composables/useEmailService';
import { useAdminPermissions } from '@/composables/useAdminPermissions';
import { useAdminModalState } from '@/composables/useAdminModalState';
import { useToast } from '@/composables/useToast';
import type { EmailTemplate, EmailTemplatePreview } from '@/types';
import type { UiTableColumn } from '@/components/ui/UiTable.vue';
import UiTable from '@/components/ui/UiTable.vue';
import UiSearchInput from '@/components/ui/UiSearchInput.vue';
import UiPagination from '@/components/ui/UiPagination.vue';
import UiButton from '@/components/ui/Button.vue';
import UiAdminModal from '@/components/ui/UiAdminModal.vue';
import UiRichTextEditor from '@/components/ui/UiRichTextEditor.vue';
import AdminEmailTabs from '@/components/admin/email/AdminEmailTabs.vue';
import AdminHeaderActions from '@/components/admin/ui/AdminHeaderActions.vue';
import AdminHeaderButton from '@/components/admin/ui/AdminHeaderButton.vue';
import AdminRefreshButton from '@/components/admin/ui/AdminRefreshButton.vue';

definePageMeta({ layout: false });
useSeoMeta({ title: 'Email Templates', robots: 'noindex, nofollow' });

const PERM_VIEW = 'email_api.view_emailtemplate';
const PERM_ADD = 'email_api.add_emailtemplate';
const PERM_CHANGE = 'email_api.change_emailtemplate';
const PERM_DELETE = 'email_api.delete_emailtemplate';

const ALLOWED_PAGE_SIZES = [5, 10, 25, 50, 100, 1000] as const;

const emailService = useEmailService();
const { toastSuccess, handleApiError, extractErrorMessage } = useToast();
const { hasPermission } = useAdminPermissions();
const route = useRoute();
const router = useRouter();

const canView = computed(() => hasPermission(PERM_VIEW));
const canCreate = computed(() => hasPermission(PERM_ADD));
const canEdit = computed(() => hasPermission(PERM_CHANGE));
const canDelete = computed(() => hasPermission(PERM_DELETE));
// The backend's `preview` action has no custom permission mapping, so it falls through to the
// default POST permission (add_emailtemplate), not change_emailtemplate. Someone who can only
// edit templates would get a 403 from Preview if it were gated on `canEdit` instead.
const canPreview = computed(() => hasPermission(PERM_ADD));

const templates = ref<EmailTemplate[]>([]);
const totalCount = ref(0);
const isLoading = ref(true);
const errorMsg = ref<string | null>(null);

const parsePositiveInt = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};
const parsePageSize = (value: unknown): number => {
  const parsed = parsePositiveInt(value, 10);
  return (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsed) ? parsed : 10;
};

const searchQuery = ref(typeof route.query.search === 'string' ? route.query.search : '');
const debouncedSearch = refDebounced(searchQuery, 300);
const currentPage = ref(parsePositiveInt(route.query.page, 1));
const itemsPerPage = ref(parsePageSize(route.query.pageSize));
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / itemsPerPage.value)));

const fetchTemplates = async () => {
  if (!canView.value) {
    templates.value = [];
    totalCount.value = 0;
    return;
  }
  isLoading.value = true;
  errorMsg.value = null;
  try {
    const res = await emailService.getEmailTemplates({ page: currentPage.value, page_size: itemsPerPage.value, search: debouncedSearch.value });
    templates.value = res.results ?? [];
    totalCount.value = res.count ?? 0;
  } catch (err: unknown) {
    errorMsg.value = extractErrorMessage(err, 'Failed to load the email templates.');
  } finally {
    isLoading.value = false;
  }
};

const updateRouteQuery = () => {
  const query: Record<string, string | undefined> = {
    ...route.query as Record<string, string>,
    page: currentPage.value > 1 ? String(currentPage.value) : undefined,
    pageSize: itemsPerPage.value !== 10 ? String(itemsPerPage.value) : undefined,
    search: searchQuery.value.trim() || undefined
  };
  Object.keys(query).forEach((key) => { if (query[key] === undefined) delete query[key]; });
  router.push({ query });
};

watch(debouncedSearch, () => { currentPage.value = 1; updateRouteQuery(); fetchTemplates(); });
watch(itemsPerPage, () => { currentPage.value = 1; updateRouteQuery(); fetchTemplates(); });
watch(currentPage, () => { updateRouteQuery(); fetchTemplates(); });

// Restores page/pageSize/search on browser Back/Forward (mirrors pages/admin/attributes/index.vue).
watch(
  () => route.query,
  (q) => {
    const nextPage = parsePositiveInt(q.page, 1);
    if (currentPage.value !== nextPage) currentPage.value = nextPage;
    const nextSize = parsePageSize(q.pageSize);
    if (itemsPerPage.value !== nextSize) itemsPerPage.value = nextSize;
    const nextSearch = typeof q.search === 'string' ? q.search : '';
    if (searchQuery.value !== nextSearch) searchQuery.value = nextSearch;
  }
);

onMounted(fetchTemplates);

const columns: UiTableColumn[] = [
  { key: 'name', label: 'Name' },
  { key: 'subject', label: 'Subject' },
  { key: 'body', label: 'Body' },
  { key: 'actions', label: '', align: 'right' }
];

// Strip tags to judge whether the rich-text editor's HTML is really empty
// (it already collapses a freshly-cleared editor to '', but e.g. several
// empty <p></p> blocks left over from editing aren't caught by that).
const isBlankHtml = (html: string): boolean => !html.replace(/<[^>]*>/g, '').trim();

// Create / edit
const modalState = useAdminModalState<EmailTemplate>({
  getItems: async (id) => {
    const numId = Number(id);
    if (!Number.isFinite(numId) || numId <= 0) return null;
    // Permissions are non-transitive: a delete-only mode must not require canEdit.
    const rawMode = route.query.modal ?? route.query.action;
    const mode = typeof rawMode === 'string' ? rawMode.trim() : '';
    if (mode === 'edit' && !canEdit.value) return null;
    if (mode === 'delete' && !canDelete.value) return null;
    return await emailService.getEmailTemplate(numId);
  },
  onResolveError: (_id, err) => {
    if (err) handleApiError(err, 'Failed to load the template.');
    modalState.closeModal({ replace: true });
  }
});

const isFormOpen = computed(() => {
  if (modalState.isCreate.value) return canCreate.value;
  return modalState.isEdit.value && canEdit.value && (!!modalState.activeEntity.value || modalState.isResolving.value);
});
const isDeleteOpen = computed(
  () => modalState.isDelete.value && canDelete.value && (!!modalState.activeEntity.value || modalState.isResolving.value)
);

const formName = ref('');
const formSubject = ref('');
const formBody = ref('');
const formErrors = ref<Record<string, string>>({});
const isSaving = ref(false);

watch(() => modalState.activeEntity.value, (entity) => {
  if (modalState.isCreate.value) {
    formName.value = '';
    formSubject.value = '';
    formBody.value = '';
  } else if (entity) {
    formName.value = entity.name;
    formSubject.value = entity.subject;
    formBody.value = entity.body;
  }
  formErrors.value = {};
  previewResult.value = null;
  previewError.value = null;
});
watch(() => modalState.isCreate.value, (isCreate) => {
  if (isCreate) {
    formName.value = '';
    formSubject.value = '';
    formBody.value = '';
    formErrors.value = {};
    previewResult.value = null;
    previewError.value = null;
  }
});

const firstError = (value: unknown): string => (Array.isArray(value) ? String(value[0]) : String(value ?? ''));

const save = async () => {
  if (isSaving.value) return;
  formErrors.value = {};
  if (!formName.value.trim()) formErrors.value.name = 'Enter a name.';
  if (!formSubject.value.trim()) formErrors.value.subject = 'Enter a subject.';
  if (isBlankHtml(formBody.value)) formErrors.value.body = 'Write the message.';
  if (Object.keys(formErrors.value).length) return;
  isSaving.value = true;
  try {
    const payload = { name: formName.value.trim(), subject: formSubject.value.trim(), body: formBody.value };
    if (modalState.isEdit.value && modalState.activeEntity.value) {
      await emailService.updateEmailTemplate(modalState.activeEntity.value.id, payload);
    } else {
      await emailService.createEmailTemplate(payload);
    }
    toastSuccess(modalState.isEdit.value ? 'Template updated.' : 'Template created.');
    await modalState.closeModal();
    await fetchTemplates();
  } catch (err: unknown) {
    const data = (err as { data?: Record<string, unknown> })?.data;
    if (data && typeof data === 'object' && (data.name || data.subject || data.body)) {
      if (data.name) formErrors.value.name = firstError(data.name);
      if (data.subject) formErrors.value.subject = firstError(data.subject);
      if (data.body) formErrors.value.body = firstError(data.body);
    } else {
      handleApiError(err, 'Failed to save the template.');
    }
  } finally {
    isSaving.value = false;
  }
};

// Preview (rendered through the backend, never substituted on the client)
const previewResult = ref<EmailTemplatePreview | null>(null);
const previewError = ref<string | null>(null);
const isPreviewing = ref(false);

const runPreview = async () => {
  if (isPreviewing.value) return;
  previewError.value = null;
  isPreviewing.value = true;
  try {
    previewResult.value = await emailService.previewEmailTemplate({
      subject: formSubject.value,
      body: formBody.value,
      first_name: 'Jamie',
      full_name: 'Jamie Rahman'
    });
  } catch (err: unknown) {
    previewResult.value = null;
    previewError.value = extractErrorMessage(err, 'Failed to render the preview.');
  } finally {
    isPreviewing.value = false;
  }
};

// Delete (soft delete on the backend: an in-progress or already-sent campaign keeps its copy)
const isDeleting = ref(false);
const confirmDelete = async () => {
  const template = modalState.activeEntity.value;
  if (!template || isDeleting.value) return;
  isDeleting.value = true;
  try {
    await emailService.deleteEmailTemplate(template.id);
    toastSuccess('Template deleted.');
    await modalState.closeModal();
    if (templates.value.length === 1 && currentPage.value > 1) currentPage.value -= 1;
    else await fetchTemplates();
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
        <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">Email</h1>
      </div>
    </template>
    <template #header-actions>
      <AdminHeaderActions>
        <AdminRefreshButton :loading="isLoading" @click="fetchTemplates" />
        <AdminHeaderButton v-if="canCreate" variant="primary" :icon="Plus" @click="modalState.openCreate()">New template</AdminHeaderButton>
      </AdminHeaderActions>
    </template>

    <div class="space-y-4 animate-in fade-in duration-500">
      <AdminEmailTabs active="templates" />

      <p class="text-xs text-muted-foreground leading-relaxed">
        A template is a reusable email for campaigns. Use <code class="font-mono">{first_name}</code>,
        <code class="font-mono">{full_name}</code> and <code class="font-mono">{store}</code> in the subject or body;
        a customer without a name gets "Customer". Editing a template never changes a campaign that already copied it.
      </p>

      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-xs">
        <UiSearchInput v-model="searchQuery" placeholder="Search name, subject or body..." class="w-full sm:w-80" />
        <div class="flex items-center gap-2 self-end sm:self-center">
          <label for="tpl-page-size" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground hidden sm:inline">Show:</label>
          <select
            id="tpl-page-size"
            v-model="itemsPerPage"
            class="h-9 px-2.5 bg-background border border-input rounded-lg text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-ring/20 cursor-pointer"
          >
            <option :value="5">5 / page</option>
            <option :value="10">10 / page</option>
            <option :value="25">25 / page</option>
            <option :value="50">50 / page</option>
            <option :value="100">100 / page</option>
            <option :value="1000">1000 / page</option>
          </select>
        </div>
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
        <template #cell-subject="{ item }">
          <p class="text-xs text-foreground max-w-xs line-clamp-1 break-words" :title="item.subject">{{ item.subject }}</p>
        </template>
        <template #cell-body="{ item }">
          <p class="text-xs text-muted-foreground max-w-md line-clamp-2 break-words">{{ item.body.replace(/<[^>]*>/g, ' ').trim() }}</p>
        </template>
        <template #cell-actions="{ item }">
          <div class="flex items-center justify-end gap-1">
            <button
              v-if="canEdit"
              type="button"
              class="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10"
              :aria-label="`Edit ${item.name}`"
              :title="`Edit ${item.name}`"
              @click="modalState.openEdit(item.id)"
            >
              <Pencil class="w-4 h-4" />
            </button>
            <button
              v-if="canDelete"
              type="button"
              class="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              :aria-label="`Delete ${item.name}`"
              :title="`Delete ${item.name}`"
              @click="modalState.openDelete(item.id)"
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

    <UiAdminModal
      :is-open="isFormOpen"
      max-width="max-w-2xl"
      :title="modalState.isEdit.value ? 'Edit template' : 'New template'"
      subtitle="Email template"
      @close="modalState.closeModal()"
    >
      <form class="w-full flex flex-col max-h-[80vh]" novalidate @submit.prevent="save">
        <div class="p-6 space-y-4 overflow-y-auto">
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
          <div class="space-y-1.5">
            <label for="tpl-subject" class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Subject</label>
            <input
              id="tpl-subject"
              v-model="formSubject"
              type="text"
              maxlength="255"
              class="w-full h-10 px-3 bg-background border border-input rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <p v-if="formErrors.subject" class="text-xs font-semibold text-destructive" role="alert">{{ formErrors.subject }}</p>
          </div>
          <div>
            <UiRichTextEditor
              v-model="formBody"
              label="HTML body"
              placeholder="Write the email body..."
              min-height="min-h-[220px]"
              :error="formErrors.body"
              :helper-text="canPreview ? `This is sent as the email's HTML. The preview below shows how it will actually look in an inbox.` : `This is sent as the email's HTML.`"
            />
          </div>

          <div v-if="canPreview" class="space-y-2 pt-1 border-t border-border">
            <div class="flex items-center justify-between pt-3">
              <span class="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Preview</span>
              <UiButton type="button" variant="outline" class="rounded-lg h-8 px-3 gap-1.5 font-bold text-xs" :disabled="isPreviewing" @click="runPreview">
                <Loader2 v-if="isPreviewing" class="w-3.5 h-3.5 animate-spin" />
                <Eye v-else class="w-3.5 h-3.5" />
                <span>Render preview</span>
              </UiButton>
            </div>
            <p v-if="previewError" class="text-xs font-semibold text-destructive" role="alert">{{ previewError }}</p>
            <div v-if="previewResult" class="border border-border rounded-xl overflow-hidden">
              <p class="px-3 py-2 text-xs font-semibold text-foreground bg-muted/40 border-b border-border">{{ previewResult.subject }}</p>
              <iframe
                sandbox=""
                :srcdoc="previewResult.body"
                title="Email body preview"
                class="w-full h-64 bg-white"
              ></iframe>
            </div>
          </div>
        </div>
        <div class="p-6 pt-4 border-t border-border flex items-center justify-end gap-2">
          <UiButton type="button" variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="modalState.closeModal()">Cancel</UiButton>
          <UiButton type="submit" variant="primary" class="rounded-xl h-10 px-5 gap-1.5 font-bold text-xs" :disabled="isSaving">
            <Loader2 v-if="isSaving" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ modalState.isEdit.value ? 'Save changes' : 'Create template' }}</span>
          </UiButton>
        </div>
      </form>
    </UiAdminModal>

    <UiAdminModal :is-open="isDeleteOpen" max-width="max-w-md" title="Delete this template?" @close="modalState.closeModal()">
      <div class="p-6 space-y-4">
        <p class="text-sm text-muted-foreground">
          "{{ modalState.activeEntity.value?.name }}" will no longer be offered for new campaigns. Campaigns that already used it keep their content.
        </p>
        <div class="flex items-center justify-end gap-2">
          <UiButton variant="outline" class="rounded-xl h-10 px-4 font-bold text-xs" @click="modalState.closeModal()">Keep it</UiButton>
          <UiButton variant="primary" class="rounded-xl h-10 px-4 gap-1.5 font-bold text-xs bg-destructive hover:bg-destructive/90" :disabled="isDeleting" @click="confirmDelete">
            <Loader2 v-if="isDeleting" class="w-3.5 h-3.5 animate-spin" />
            <span>Delete</span>
          </UiButton>
        </div>
      </div>
    </UiAdminModal>
  </NuxtLayout>
</template>
