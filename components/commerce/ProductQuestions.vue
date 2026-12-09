<!-- File: /components/commerce/ProductQuestions.vue -->
<script setup lang="ts">
import { ref, computed, reactive, watch } from 'vue';
import { ChevronDown, MessageCircleQuestion, Loader2, X, CheckCircle2, Clock } from 'lucide-vue-next';
import { cn, formatDate } from '@/utils';
import { useAuthStore } from '@/stores/auth';
import { useProductQuestionService } from '@/composables/useProductQuestionService';
import { useInfinitePagination } from '@/composables/useInfinitePagination';
import { toastSuccess, extractErrorMessage } from '@/composables/useToast';
import type { ProductQuestion, AskProductQuestionPayload } from '@/types';
import UiButton from '@/components/ui/Button.vue';
import UiInfiniteScroll from '@/components/ui/UiInfiniteScroll.vue';

interface Props {
  productId: number | string;
  productName: string;
}

const props = defineProps<Props>();

const PAGE_SIZE = 10;
const QUESTION_MAX_LENGTH = 1000;
const NAME_MAX_LENGTH = 150;
// Mirrors the backend: separators removed, optional leading +, 7-15 digits.
const PHONE_PATTERN = /^\+?\d{7,15}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const authStore = useAuthStore();
const questionService = useProductQuestionService();

// ── Question list (published + the signed-in asker's own pending ones) ────
const {
  items: questions,
  hasMore,
  isLoading: isListLoading,
  isFetchingNextPage,
  error: listError,
  loadNextPage,
  refresh: refreshQuestions
} = useInfinitePagination<ProductQuestion>({
  fetcher: ({ page }) => questionService.getProductQuestions(props.productId, { page, page_size: PAGE_SIZE }),
  pageSize: PAGE_SIZE,
  dedupeKey: (question) => question.id
});

const isPending = (question: ProductQuestion) => question.status === 'PENDING';

// Answered questions open/close individually; the first one starts open.
const openIds = ref<Set<number>>(new Set());
const isOpen = (question: ProductQuestion) => openIds.value.has(question.id);

watch(
  questions,
  (list) => {
    if (openIds.value.size > 0) return;
    const first = list.find((q) => !isPending(q));
    if (first) openIds.value = new Set([first.id]);
  },
  { immediate: true }
);
const toggle = (question: ProductQuestion) => {
  const next = new Set(openIds.value);
  if (next.has(question.id)) next.delete(question.id);
  else next.add(question.id);
  openIds.value = next;
};

const answeredCount = computed(() => questions.value.filter((q) => !isPending(q)).length);

// ── Ask form ──────────────────────────────────────────────────────────────
const isGuest = computed(() => !authStore.isLoggedIn);
const isFormOpen = ref(false);
const isSubmitting = ref(false);
const guestSubmitted = ref(false);
const form = reactive({ question: '', name: '', email: '', phone: '' });
const formErrors = reactive({ question: '', name: '', email: '', phone: '', contact: '', general: '' });

const clearErrors = () => {
  formErrors.question = '';
  formErrors.name = '';
  formErrors.email = '';
  formErrors.phone = '';
  formErrors.contact = '';
  formErrors.general = '';
};

const resetForm = () => {
  form.question = '';
  form.name = '';
  form.email = '';
  form.phone = '';
  clearErrors();
};

const openForm = () => {
  resetForm();
  guestSubmitted.value = false;
  isFormOpen.value = true;
};

const closeForm = () => {
  isFormOpen.value = false;
  resetForm();
};

const normalisedPhone = computed(() => form.phone.trim().replace(/[\s\-().]/g, ''));

const validateForm = () => {
  clearErrors();
  if (!form.question.trim()) formErrors.question = 'Please write your question.';
  if (isGuest.value) {
    if (!form.name.trim()) formErrors.name = 'Please enter your name.';
    const email = form.email.trim();
    const phone = normalisedPhone.value;
    if (!email && !phone) formErrors.contact = 'Enter an email address or a phone number.';
    if (email && !EMAIL_PATTERN.test(email)) formErrors.email = 'Enter a valid email address.';
    if (phone && !PHONE_PATTERN.test(phone)) formErrors.phone = 'Enter a valid phone number (7-15 digits).';
  }
  return !Object.values(formErrors).some(Boolean);
};

const applyServerErrors = (err: unknown) => {
  const status = (err as { status?: number; statusCode?: number })?.status
    ?? (err as { statusCode?: number })?.statusCode;
  if (status === 429) {
    formErrors.general = 'You have asked several questions in a short time. Please try again later.';
    return;
  }
  const data = (err as { data?: { errors?: Record<string, unknown> } & Record<string, unknown> })?.data;
  const fields = (data?.errors ?? data) as Record<string, unknown> | undefined;
  const first = (value: unknown) => (Array.isArray(value) && typeof value[0] === 'string' ? value[0] : '');
  if (fields && typeof fields === 'object') {
    formErrors.question = first(fields.question);
    formErrors.name = first(fields.name);
    formErrors.email = first(fields.email);
    formErrors.phone = first(fields.phone);
    formErrors.contact = first(fields.contact);
  }
  if (!formErrors.question && !formErrors.name && !formErrors.email && !formErrors.phone && !formErrors.contact) {
    formErrors.general = extractErrorMessage(err, 'Failed to send your question. Please try again.');
  }
};

const submitQuestion = async () => {
  if (isSubmitting.value || !validateForm()) return;

  const payload: AskProductQuestionPayload = { question: form.question.trim() };
  if (isGuest.value) {
    payload.name = form.name.trim();
    if (form.email.trim()) payload.email = form.email.trim();
    if (normalisedPhone.value) payload.phone = normalisedPhone.value;
  }

  isSubmitting.value = true;
  try {
    await questionService.askProductQuestion(props.productId, payload);
    toastSuccess('Thanks! Your question has been sent.');
    const wasGuest = isGuest.value;
    closeForm();
    if (wasGuest) {
      // A guest's question is not listed until it is answered.
      guestSubmitted.value = true;
    } else {
      await refreshQuestions();
    }
  } catch (err: unknown) {
    applyServerErrors(err);
  } finally {
    isSubmitting.value = false;
  }
};

const inputClass = 'w-full h-10 px-3.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring';
</script>

<template>
  <section class="space-y-4 sm:space-y-6" aria-labelledby="product-questions-heading">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 bg-muted/20 p-4 sm:p-6 rounded-2xl sm:rounded-[2.5rem] border">
      <div class="space-y-1 sm:space-y-2">
        <h3 id="product-questions-heading" class="text-[20px] font-display font-bold">Questions &amp; Answers</h3>
        <p class="text-xs sm:text-sm text-muted-foreground">
          <template v-if="answeredCount > 0">
            {{ answeredCount }}{{ hasMore ? '+' : '' }} answered {{ answeredCount === 1 ? 'question' : 'questions' }} about this product.
          </template>
          <template v-else>Have a question about this product? Ask, and our team will answer.</template>
        </p>
      </div>
      <UiButton
        v-if="!isFormOpen"
        variant="outline"
        class="rounded-full font-bold px-6 sm:px-8 h-10 sm:h-12 border-primary/20 text-primary hover:bg-primary/5 text-xs sm:text-sm w-full sm:w-auto shrink-0"
        @click="openForm"
      >
        <MessageCircleQuestion class="w-4 h-4 mr-2" />
        Ask a Question
      </UiButton>
    </div>

    <!-- Guest confirmation -->
    <div
      v-if="guestSubmitted && !isFormOpen"
      class="flex items-start gap-3 p-4 rounded-2xl border border-primary/20 bg-primary/5 text-sm"
      role="status"
    >
      <CheckCircle2 class="w-5 h-5 text-primary shrink-0 mt-0.5" />
      <p class="text-muted-foreground leading-relaxed">
        <span class="font-bold text-foreground">Your question has been received.</span>
        It will appear here once our team has answered it.
      </p>
    </div>

    <!-- Ask form -->
    <form
      v-if="isFormOpen"
      class="p-4 sm:p-6 bg-card border rounded-2xl sm:rounded-[2rem] space-y-4"
      novalidate
      @submit.prevent="submitQuestion"
    >
      <div class="flex items-start justify-between gap-3">
        <div>
          <h4 class="text-[18px] font-bold">Ask a question</h4>
          <p class="text-xs text-muted-foreground mt-0.5">
            Questions are shown publicly once answered.
          </p>
        </div>
        <button
          type="button"
          class="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          aria-label="Cancel question"
          title="Cancel question"
          @click="closeForm"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="space-y-1.5">
        <label for="question-text" class="text-sm font-bold">Your question <span class="text-destructive">*</span></label>
        <textarea
          id="question-text"
          v-model="form.question"
          rows="4"
          :maxlength="QUESTION_MAX_LENGTH"
          :placeholder="`What would you like to know about ${productName}?`"
          :aria-invalid="Boolean(formErrors.question)"
          class="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-sm leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <p v-if="formErrors.question" class="text-xs text-destructive">{{ formErrors.question }}</p>
      </div>

      <template v-if="isGuest">
        <div class="space-y-1.5">
          <label for="question-name" class="text-sm font-bold">Your name <span class="text-destructive">*</span></label>
          <input
            id="question-name"
            v-model="form.name"
            type="text"
            autocomplete="name"
            :maxlength="NAME_MAX_LENGTH"
            :aria-invalid="Boolean(formErrors.name)"
            :class="inputClass"
          />
          <p v-if="formErrors.name" class="text-xs text-destructive">{{ formErrors.name }}</p>
        </div>

        <fieldset class="space-y-2">
          <legend class="text-sm font-bold">
            How can we reach you? <span class="text-destructive">*</span>
          </legend>
          <p class="text-xs text-muted-foreground">Enter an email address, a phone number, or both. They are never shown publicly.</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <label for="question-email" class="text-xs font-bold text-muted-foreground">Email</label>
              <input
                id="question-email"
                v-model="form.email"
                type="email"
                autocomplete="email"
                :aria-invalid="Boolean(formErrors.email || formErrors.contact)"
                :class="inputClass"
              />
              <p v-if="formErrors.email" class="text-xs text-destructive">{{ formErrors.email }}</p>
            </div>
            <div class="space-y-1.5">
              <label for="question-phone" class="text-xs font-bold text-muted-foreground">Phone</label>
              <input
                id="question-phone"
                v-model="form.phone"
                type="tel"
                autocomplete="tel"
                inputmode="tel"
                :aria-invalid="Boolean(formErrors.phone || formErrors.contact)"
                :class="inputClass"
              />
              <p v-if="formErrors.phone" class="text-xs text-destructive">{{ formErrors.phone }}</p>
            </div>
          </div>
          <p v-if="formErrors.contact" class="text-xs text-destructive">{{ formErrors.contact }}</p>
        </fieldset>
      </template>

      <p v-if="formErrors.general" class="text-sm text-destructive" role="alert">{{ formErrors.general }}</p>

      <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
        <UiButton type="button" variant="ghost" class="rounded-full h-10 px-5 text-xs font-bold" @click="closeForm">
          Cancel
        </UiButton>
        <UiButton type="submit" class="rounded-full h-10 px-6 text-xs font-bold" :disabled="isSubmitting">
          <Loader2 v-if="isSubmitting" class="w-4 h-4 mr-2 animate-spin" />
          Send Question
        </UiButton>
      </div>
    </form>

    <!-- Questions -->
    <div v-if="isListLoading && questions.length === 0" class="space-y-3" aria-busy="true">
      <div v-for="n in 3" :key="n" class="h-16 rounded-2xl border bg-muted/30 animate-pulse" />
    </div>

    <p v-else-if="listError && questions.length === 0" class="text-sm text-muted-foreground text-center py-6">
      Questions could not be loaded right now.
      <button type="button" class="text-primary font-bold hover:underline cursor-pointer" @click="refreshQuestions">Try again</button>
    </p>

    <p v-else-if="questions.length === 0" class="text-sm text-muted-foreground text-center py-6">
      No questions about this product yet.
    </p>

    <div v-else class="space-y-3">
      <article
        v-for="item in questions"
        :key="item.id"
        class="bg-card border rounded-2xl overflow-hidden"
      >
        <!-- Own question still waiting for an answer -->
        <div v-if="isPending(item)" class="p-4 sm:p-5 space-y-2">
          <p class="font-bold text-sm sm:text-base leading-snug break-words whitespace-pre-line">{{ item.question }}</p>
          <p class="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
            <Clock class="w-3.5 h-3.5" />
            Your question · Awaiting answer · <time :datetime="item.created_at">{{ formatDate(item.created_at) }}</time>
          </p>
        </div>

        <template v-else>
          <button
            type="button"
            class="w-full flex items-start justify-between gap-3 p-4 sm:p-5 text-left cursor-pointer hover:bg-muted/30 transition-colors"
            :aria-expanded="isOpen(item)"
            :aria-controls="`question-answer-${item.id}`"
            @click="toggle(item)"
          >
            <span class="font-bold text-sm sm:text-base leading-snug break-words whitespace-pre-line">{{ item.question }}</span>
            <ChevronDown :class="cn('w-5 h-5 shrink-0 text-muted-foreground transition-transform', isOpen(item) && 'rotate-180')" />
          </button>
          <div
            v-show="isOpen(item)"
            :id="`question-answer-${item.id}`"
            class="px-4 sm:px-5 pb-4 sm:pb-5 space-y-2"
          >
            <p class="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line break-words">{{ item.answer }}</p>
            <p v-if="item.source === 'CUSTOMER'" class="text-[11px] text-muted-foreground">
              Asked by {{ item.asker_name || 'a customer' }} · <time :datetime="item.created_at">{{ formatDate(item.created_at) }}</time>
            </p>
          </div>
        </template>
      </article>

      <UiInfiniteScroll
        :has-more="hasMore"
        :is-loading="isFetchingNextPage"
        :error="listError"
        :show-end-text="false"
        @load-more="loadNextPage"
        @retry="loadNextPage"
      />
    </div>
  </section>
</template>
