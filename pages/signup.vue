<!-- File: /pages/signup.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import { Mail, Lock, ArrowRight, Loader2, CheckCircle2, Circle, Eye, EyeOff } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useAnalytics } from '@/composables/useAnalytics';
import { isValidLocalPhone, toStoredPhone, LOCAL_PHONE_MESSAGE } from '@/utils/phone';
import { getSafeRedirectTarget } from '@/utils/redirect';
import { checkPasswordPolicy } from '@/utils/passwordPolicy';
import UiPhoneInput from '@/components/ui/UiPhoneInput.vue';

useSeoMeta({
  title: 'Create Account',
  description: 'Create a new account at Best Computer Hub. Fast checkout, order tracking, and authentic computer hardware in Bangladesh.'
});

const authStore = useAuthStore();
const route = useRoute();
const firstName = ref('');
const middleName = ref('');
const lastName = ref('');
const email = ref('');
const phone = ref('');
const password = ref('');
const confirmPassword = ref('');
const showPassword = ref(false);
const showConfirmPassword = ref(false);
const isPasswordFocused = ref(false);
const isLoading = ref(false);
const isSuccess = ref(false);
const error = ref('');

const passwordPolicyChecks = computed(() => checkPasswordPolicy(password.value));
const showPasswordHints = computed(() => isPasswordFocused.value || password.value.length > 0);

// The raw query value, validated and without a default: lets the "Sign in
// instead" link forward it only when the user actually arrived with one (#301).
const requestedRedirect = computed(() => getSafeRedirectTarget(route.query.redirect, ''));
const redirectTarget = computed(() => requestedRedirect.value || '/account');
const loginLink = computed(() => (
  requestedRedirect.value ? `/login/?redirect=${encodeURIComponent(requestedRedirect.value)}` : '/login/'
));

// A logged-in customer opening /signup would otherwise silently swap their
// session to a newly created account with no warning (#295).
if (authStore.isLoggedIn) {
  navigateTo(redirectTarget.value);
}

const handleSignUp = async () => {
  if (!firstName.value.trim() || !email.value || !phone.value.trim() || !password.value || !confirmPassword.value) {
    error.value = 'Please fill in all required fields';
    toastWarning('Please fill in all required fields.');
    return;
  }

  if (!isValidLocalPhone(phone.value)) {
    error.value = LOCAL_PHONE_MESSAGE;
    toastError(LOCAL_PHONE_MESSAGE);
    return;
  }

  if (password.value !== confirmPassword.value) {
    error.value = 'Passwords do not match';
    toastError('Passwords do not match.');
    return;
  }

  // Pre-check the rules the backend's password validators can actually fail
  // on client-side, so an obviously-too-weak password doesn't need a round
  // trip to find out (#299). Similarity/common-password checks still only
  // surface from the backend's own response.
  const failedCheck = checkPasswordPolicy(password.value).find((check) => check.checkable && !check.met);
  if (failedCheck) {
    error.value = failedCheck.label;
    toastError(failedCheck.label);
    return;
  }

  isLoading.value = true;
  error.value = '';

  try {
    const { sessionEstablished } = await authStore.signUp({
      first_name: firstName.value,
      middle_name: middleName.value,
      last_name: lastName.value,
      email: email.value,
      password: password.value,
      confirm_password: confirmPassword.value,
      phone: toStoredPhone(phone.value)
    });
    isSuccess.value = true;
    useAnalytics().trackSignUp('email');

    if (sessionEstablished) {
      toastSuccess('Account created successfully.');
      navigateTo(redirectTarget.value);
    } else {
      // The account was created, but starting the session failed — not a
      // sign-up failure, so route to a plain login instead (#293).
      toastSuccess('Account created. Please log in to continue.');
      navigateTo(`/login/?redirect=${encodeURIComponent(redirectTarget.value)}`);
    }
  } catch (err: any) {
    error.value = authStore.error || extractErrorMessage(err, 'Sign up failed. Please try again.');
    handleApiError(err, 'Sign up failed. Please try again.');
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <div class="w-full min-h-[calc(100vh-10rem)] py-6 sm:py-10 lg:py-14 px-4 flex items-center justify-center bg-background relative overflow-x-hidden">
    <div class="w-full max-w-4xl lg:max-w-5xl mx-auto relative z-10">
      <div class="grid grid-cols-1 md:grid-cols-12 items-stretch bg-card text-card-foreground border border-border rounded-2xl md:rounded-3xl shadow-xl overflow-hidden">
        <!-- Left Section: Brand Showcase -->
        <section
          aria-label="Best Computer Hub Brand"
          class="md:col-span-5 lg:col-span-6 relative flex flex-col items-center justify-center text-center px-6 py-7 sm:py-8 md:p-10 lg:p-14 border-b md:border-b-0 md:border-r border-border bg-gradient-to-br from-primary-soft via-background to-secondary/70 dark:from-[#0B192E] dark:via-[#0F213D] dark:to-[#091526] overflow-hidden min-w-0"
        >
          <!-- Subtle Ambient Depth Echoing the Round Crest -->
          <div class="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
            <div class="w-56 h-56 md:w-72 md:h-72 lg:w-80 lg:h-80 rounded-full bg-primary/10 dark:bg-primary/15 blur-3xl"></div>
            <div class="absolute w-44 h-44 md:w-64 md:h-64 lg:w-72 lg:h-72 rounded-full border border-primary/15 dark:border-primary/20"></div>
          </div>

          <NuxtLink
            to="/"
            aria-label="Best Computer Hub Home"
            class="relative z-10 group inline-flex flex-col items-center rounded-2xl p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <img
              src="/bch-round-transparent-logo.png"
              alt="Best Computer Hub"
              width="208"
              height="208"
              decoding="async"
              class="w-20 h-20 sm:w-24 sm:h-24 md:w-36 md:h-36 lg:w-48 lg:h-48 aspect-square object-contain drop-shadow-md transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </NuxtLink>

          <p class="relative z-10 mt-3 md:mt-6 font-display text-lg sm:text-xl md:text-2xl font-extrabold tracking-tight text-foreground">
            Best Computer <span class="text-primary">Hub</span>
          </p>
          <p class="relative z-10 mt-1.5 text-xs md:text-sm text-muted-foreground max-w-[28ch] hidden sm:block">
            Bangladesh's Trusted Retail Store
          </p>
        </section>

        <!-- Right Section: Sign Up Form -->
        <section
          aria-label="Create Account Form"
          class="md:col-span-7 lg:col-span-6 relative flex flex-col justify-center p-6 sm:p-8 md:p-8 lg:p-12 bg-card min-w-0"
        >
          <!-- Success Overlay -->
          <div
            v-if="isSuccess"
            role="status"
            aria-live="polite"
            class="absolute inset-0 bg-card/95 backdrop-blur-md z-20 flex flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in duration-500"
          >
            <div class="w-20 h-20 bg-success/10 text-success rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 class="w-10 h-10" />
            </div>
            <h2 class="text-2xl font-bold mb-2 text-foreground">Account Created!</h2>
            <p class="text-sm text-muted-foreground mb-8 max-w-sm">Welcome aboard, {{ firstName }}. We're setting up your account...</p>
            <div class="flex items-center gap-2 text-primary font-bold">
              <Loader2 class="w-4 h-4 animate-spin" /> Redirecting...
            </div>
          </div>

          <div class="w-full max-w-md mx-auto">
            <div class="mb-6 space-y-1.5 text-center md:text-left">
              <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
                Create Account
              </h1>
              <p class="text-sm text-muted-foreground">
                Join Best Computer Hub today
              </p>
            </div>

            <form @submit.prevent="handleSignUp" class="space-y-4">
              <!-- Error Message -->
              <div
                v-if="error"
                role="alert"
                class="bg-destructive/10 border border-destructive/25 text-destructive text-xs font-semibold px-3.5 py-2.5 rounded-xl"
              >
                {{ error }}
              </div>

              <!-- Name Fields -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div class="space-y-1.5">
                  <label for="signup-first-name" class="block text-xs font-semibold text-foreground">First Name</label>
                  <input
                    id="signup-first-name"
                    v-model="firstName"
                    type="text"
                    autocomplete="given-name"
                    placeholder="John"
                    class="w-full h-11 bg-background dark:bg-input border border-input rounded-xl px-3.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors"
                    required
                  />
                </div>
                <div class="space-y-1.5">
                  <label for="signup-middle-name" class="block text-xs font-semibold text-foreground">Middle Name</label>
                  <input
                    id="signup-middle-name"
                    v-model="middleName"
                    type="text"
                    autocomplete="additional-name"
                    placeholder="Michael"
                    class="w-full h-11 bg-background dark:bg-input border border-input rounded-xl px-3.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors"
                  />
                </div>
                <div class="space-y-1.5">
                  <label for="signup-last-name" class="block text-xs font-semibold text-foreground">Last Name</label>
                  <input
                    id="signup-last-name"
                    v-model="lastName"
                    type="text"
                    autocomplete="family-name"
                    placeholder="Doe"
                    class="w-full h-11 bg-background dark:bg-input border border-input rounded-xl px-3.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors"
                  />
                </div>
              </div>

              <!-- Email Field -->
              <div class="space-y-1.5">
                <label for="signup-email" class="block text-xs font-semibold text-foreground">Email</label>
                <div class="relative group">
                  <div class="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none">
                    <Mail class="w-4 h-4" />
                  </div>
                  <input
                    id="signup-email"
                    v-model="email"
                    type="email"
                    autocomplete="email"
                    placeholder="name@example.com"
                    class="w-full h-11 bg-background dark:bg-input border border-input rounded-xl pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors"
                    required
                  />
                </div>
              </div>

              <!-- Phone Field -->
              <div class="space-y-1.5">
                <label for="signup-phone" class="block text-xs font-semibold text-foreground">Mobile Number</label>
                <UiPhoneInput id="signup-phone" v-model="phone" required />
              </div>

              <!-- Password Field -->
              <div class="space-y-1.5">
                <label for="signup-password" class="block text-xs font-semibold text-foreground">Password</label>
                <div class="relative group">
                  <div class="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none">
                    <Lock class="w-4 h-4" />
                  </div>
                  <input
                    id="signup-password"
                    v-model="password"
                    :type="showPassword ? 'text' : 'password'"
                    autocomplete="new-password"
                    placeholder="••••••••"
                    :class="[
                      'w-full h-11 bg-background dark:bg-input border border-input rounded-xl pl-11 pr-12 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors',
                      !showPassword && password ? 'tracking-widest' : ''
                    ]"
                    required
                    @focus="isPasswordFocused = true"
                    @blur="isPasswordFocused = false"
                  />
                  <button
                    type="button"
                    @click="showPassword = !showPassword"
                    :aria-label="showPassword ? 'Hide password' : 'Show password'"
                    class="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Eye v-if="!showPassword" class="w-4 h-4" />
                    <EyeOff v-else class="w-4 h-4" />
                  </button>
                </div>
                <ul v-if="showPasswordHints" class="mt-1.5 space-y-1">
                  <li
                    v-for="check in passwordPolicyChecks"
                    :key="check.label"
                    class="flex items-center gap-1.5 text-xs"
                    :class="check.checkable ? (check.met ? 'text-success' : 'text-muted-foreground') : 'text-muted-foreground'"
                  >
                    <CheckCircle2 v-if="check.checkable && check.met" class="w-3.5 h-3.5 shrink-0" />
                    <Circle v-else class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ check.label }}</span>
                  </li>
                </ul>
              </div>

              <!-- Confirm Password Field -->
              <div class="space-y-1.5">
                <label for="signup-confirm-password" class="block text-xs font-semibold text-foreground">Confirm Password</label>
                <div class="relative group">
                  <div class="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none">
                    <Lock class="w-4 h-4" />
                  </div>
                  <input
                    id="signup-confirm-password"
                    v-model="confirmPassword"
                    :type="showConfirmPassword ? 'text' : 'password'"
                    autocomplete="new-password"
                    placeholder="••••••••"
                    :class="[
                      'w-full h-11 bg-background dark:bg-input border border-input rounded-xl pl-11 pr-12 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors',
                      !showConfirmPassword && confirmPassword ? 'tracking-widest' : ''
                    ]"
                    required
                  />
                  <button
                    type="button"
                    @click="showConfirmPassword = !showConfirmPassword"
                    :aria-label="showConfirmPassword ? 'Hide password' : 'Show password'"
                    class="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Eye v-if="!showConfirmPassword" class="w-4 h-4" />
                    <EyeOff v-else class="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div class="pt-2">
                <UiButton
                  type="submit"
                  class="w-full h-12 rounded-xl font-semibold text-sm sm:text-base shadow-lg shadow-primary/15 gap-2"
                  :disabled="isLoading || isSuccess"
                >
                  <div v-if="isLoading" class="flex items-center gap-2">
                    <Loader2 class="w-5 h-5 animate-spin" /> Creating Account...
                  </div>
                  <div v-else class="flex items-center gap-2">
                    Complete Sign Up <ArrowRight class="w-5 h-5" />
                  </div>
                </UiButton>
              </div>
            </form>

            <div class="mt-6 pt-5 border-t border-border/70 space-y-3 text-center md:text-left">
              <p class="text-xs text-muted-foreground leading-relaxed">
                By signing up, you agree to our
                <NuxtLink to="/terms/" class="text-primary font-medium hover:underline">Terms of Service</NuxtLink> and
                <NuxtLink to="/privacy-policy/" class="text-primary font-medium hover:underline">Privacy Policy</NuxtLink>
              </p>
              <p class="text-sm text-muted-foreground">
                Already have an account?
                <NuxtLink :to="loginLink" class="text-primary font-semibold hover:text-primary-hover hover:underline">
                  Sign in instead
                </NuxtLink>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
