<!-- File: /pages/login.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue';
import { User, Lock, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useAnalytics } from '@/composables/useAnalytics';
import { cn } from '@/utils';
import { getSafeRedirectTarget } from '@/utils/redirect';

useSeoMeta({
  title: 'Sign In',
  description: 'Sign in to your Best Computer Hub account to track orders, manage warranty passes, and access exclusive member prices.',
  robots: 'noindex, nofollow'
});

const authStore = useAuthStore();
const route = useRoute();
const credential = ref('');
const password = ref('');
const showPassword = ref(false);
const isLoading = ref(false);
const error = ref('');

// The raw query value, validated and without a default: lets the "Create an
// account" link forward it only when the user actually arrived with one (#301).
const requestedRedirect = computed(() => getSafeRedirectTarget(route.query.redirect, ''));
const redirectTarget = computed(() => requestedRedirect.value || (authStore.isAdmin ? '/admin' : '/account'));
const signupLink = computed(() => (
  requestedRedirect.value ? `/signup/?redirect=${encodeURIComponent(requestedRedirect.value)}` : '/signup/'
));

const handleLogin = async () => {
  if (!credential.value.trim() || !password.value) {
    error.value = 'Please enter your phone number, email or username and password.';
    toastWarning('Please enter your phone number, email or username and password to log in.');
    return;
  }

  isLoading.value = true;
  error.value = '';

  try {
    await authStore.login({ credential: credential.value.trim(), password: password.value });
    useAnalytics().trackLogin('password');
    toastSuccess('Log in successful. Secure session established.');
    navigateTo(redirectTarget.value);
  } catch (err: any) {
    error.value = authStore.error || extractErrorMessage(err, 'Invalid credentials. Please try again.');
    handleApiError(err, 'Invalid credentials. Please try again.');
  } finally {
    isLoading.value = false;
  }
};

// If already logged in, redirect to target route
if (authStore.isLoggedIn) {
  navigateTo(redirectTarget.value);
}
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

        <!-- Right Section: Login Form -->
        <section
          aria-label="Sign In Form"
          class="md:col-span-7 lg:col-span-6 flex flex-col justify-center p-6 sm:p-8 md:p-10 lg:p-12 bg-card min-w-0"
        >
          <div class="w-full max-w-md mx-auto">
            <div class="mb-6 sm:mb-7 space-y-1.5 text-center md:text-left">
              <h1 class="text-2xl sm:text-[26px] font-display font-extrabold tracking-tight text-foreground">
                Welcome Back
              </h1>
              <p class="text-sm text-muted-foreground">
                Sign in to manage your account and orders.
              </p>
            </div>

            <form @submit.prevent="handleLogin" class="space-y-5">
              <!-- Error Message -->
              <div
                v-if="error"
                role="alert"
                class="bg-destructive/10 border border-destructive/25 text-destructive text-xs font-semibold px-3.5 py-2.5 rounded-xl"
              >
                {{ error }}
              </div>

              <!-- Credential Field -->
              <div class="space-y-2">
                <label for="login-credential" class="block text-xs font-semibold text-foreground">
                  Phone Number, Email or Username
                </label>
                <div class="relative group">
                  <div class="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none">
                    <User class="w-4 h-4" />
                  </div>
                  <input
                    id="login-credential"
                    v-model="credential"
                    type="text"
                    autocomplete="username"
                    aria-describedby="login-credential-hint"
                    placeholder="Enter phone number, email or username"
                    class="w-full h-12 bg-background dark:bg-input border border-input rounded-xl pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors"
                    required
                  />
                </div>
                <p id="login-credential-hint" class="text-xs text-muted-foreground">
                  For a phone number, type it like 01XXXXXXXXX.
                </p>
              </div>

              <!-- Password Field -->
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <label for="login-password" class="text-xs font-semibold text-foreground">
                    Password
                  </label>
                  <NuxtLink
                    to="/forgot-password"
                    class="text-xs font-semibold text-primary hover:text-primary-hover hover:underline transition-colors"
                  >
                    Forgot password?
                  </NuxtLink>
                </div>
                <div class="relative group">
                  <div class="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none">
                    <Lock class="w-4 h-4" />
                  </div>
                  <input
                    id="login-password"
                    v-model="password"
                    :type="showPassword ? 'text' : 'password'"
                    autocomplete="current-password"
                    placeholder="••••••••"
                    :class="cn(
                      'w-full h-12 bg-background dark:bg-input border border-input rounded-xl pl-11 pr-12 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors',
                      !showPassword && password ? 'tracking-widest' : ''
                    )"
                    required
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
              </div>

              <!-- Remember Me -->
              <div class="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  id="remember"
                  class="w-4 h-4 rounded border-input accent-primary text-primary focus:ring-ring/30 cursor-pointer"
                />
                <label for="remember" class="text-xs text-muted-foreground font-medium select-none cursor-pointer">
                  Remember this session for 30 days
                </label>
              </div>

              <!-- Login Button -->
              <UiButton
                type="submit"
                class="w-full h-12 rounded-xl font-semibold text-sm sm:text-base shadow-lg shadow-primary/15 gap-2"
                :disabled="isLoading"
              >
                <div v-if="isLoading" class="flex items-center gap-2">
                  <Loader2 class="w-5 h-5 animate-spin" /> Verifying...
                </div>
                <div v-else class="flex items-center gap-2">
                  Sign In <ArrowRight class="w-5 h-5" />
                </div>
              </UiButton>
            </form>

            <!-- Reassurance & Sign Up Link -->
            <div class="mt-6 pt-5 border-t border-border/70 space-y-3 text-center md:text-left">
              <p class="text-xs text-muted-foreground leading-relaxed">
                Sign in to track orders, manage addresses, and view your purchase history.
              </p>
              <p class="text-sm text-muted-foreground">
                New to Best Computer Hub?
                <NuxtLink :to="signupLink" class="text-primary font-semibold hover:text-primary-hover hover:underline">
                  Create an account
                </NuxtLink>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
