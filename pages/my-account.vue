<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import {
  User,
  Package,
  MapPin,
  LogOut,
  ChevronRight,
  ShieldCheck
} from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useEmailVerification } from '@/composables/useEmailVerification';
import AccountPhoneVerification from '@/components/account/AccountPhoneVerification.vue';

useSeoMeta({
  title: 'My Account',
  description: 'Manage your profile, saved addresses, track orders, and update security settings at Best Computer Hub.'
});

const route = useRoute();
const authStore = useAuthStore();
const { emailVerified, loadingResend, fetchStatus, resendEmail, resetStatus } = useEmailVerification();

const displayName = computed(
  () => authStore.user?.full_name || authStore.user?.name || authStore.user?.username || 'My Account'
);

const isEmailVerified = computed<boolean | null>(() => {
  if (emailVerified.value !== null) return emailVerified.value;
  if (typeof authStore.user?.email_verified === 'boolean') return authStore.user.email_verified;
  return null;
});

const showEmailNotice = computed(() => isEmailVerified.value === false && !!authStore.user?.email);
const showPhoneNotice = computed(() => !!authStore.user?.phone && authStore.user?.phone_verified === false);

onMounted(() => {
  if (authStore.isLoggedIn) {
    fetchStatus();
  }
});

watch(
  () => [authStore.isLoggedIn, authStore.user?.id, authStore.user?.email] as const,
  ([loggedIn, userId, email], [prevLoggedIn, prevUserId, prevEmail]) => {
    if (!loggedIn) {
      resetStatus();
      return;
    }
    if (loggedIn !== prevLoggedIn || userId !== prevUserId || email !== prevEmail) {
      fetchStatus();
    }
  }
);

// Breadcrumb for the grey strip under the header (standard storefront page layout).
const breadcrumbs = computed(() => {
  const path = route.path.replace(/\/+$/, '');
  const items = [{ name: 'My Account', url: '/my-account/' }];
  if (path.startsWith('/my-account/orders')) {
    items.push({ name: 'Order History', url: '/my-account/orders/' });
    if (path !== '/my-account/orders') items.push({ name: 'Order Details', url: route.path });
  } else if (path === '/my-account/addresses') {
    items.push({ name: 'Saved Addresses', url: route.path });
  } else if (path === '/my-account/security') {
    items.push({ name: 'Security', url: route.path });
  }
  return items;
});

const handleLogout = async () => {
  await authStore.logout(route.fullPath);
};
</script>

<template>
  <div class="min-h-screen pb-16 sm:pb-20 bg-background">
    <!-- Breadcrumb strip -->
    <div class="bg-muted/30 border-b">
      <div class="container mx-auto px-4 py-2 sm:py-2.5">
        <UiBreadcrumbs :items="breadcrumbs" />
      </div>
    </div>

    <div class="container mx-auto px-4 mt-4 sm:mt-6 lg:mt-8 space-y-6">
      <!-- Account identity -->
      <div class="bg-card border border-border rounded-2xl p-4 sm:p-6">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div class="text-center md:text-left space-y-2">
            <p class="text-xl font-display font-bold text-foreground">{{ displayName }}</p>
            <div class="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span v-if="authStore.user?.username" class="font-medium">@{{ authStore.user.username }}</span>
              <span v-if="authStore.user?.email" class="break-all">{{ authStore.user.email }}</span>
            </div>
            <!-- Email and phone verification notices share one row; each shows only while unverified. -->
            <div v-if="showEmailNotice || showPhoneNotice" class="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-2">
              <template v-if="showEmailNotice">
                <UiBadge variant="warning">Email Not Verified</UiBadge>
                <UiButton
                  variant="outline"
                  size="sm"
                  class="rounded-full text-xs font-bold"
                  :disabled="loadingResend"
                  @click="resendEmail"
                >
                  {{ loadingResend ? 'Sending...' : 'Resend Verification Email' }}
                </UiButton>
              </template>
              <AccountPhoneVerification
                v-if="showPhoneNotice"
                notice
                :phone="authStore.user?.phone"
                :verified="authStore.user?.phone_verified"
                @verified="authStore.fetchUserProfile()"
              />
            </div>
          </div>

          <div class="flex items-center justify-center md:justify-end shrink-0">
            <UiButton variant="outline" class="rounded-full" @click="handleLogout">
              <LogOut class="w-4 h-4 mr-2" aria-hidden="true" /> Logout
            </UiButton>
          </div>
        </div>
      </div>

      <!-- Content Area -->
      <div class="flex flex-col lg:flex-row gap-8">
        <!-- Sidebar Navigation -->
        <aside class="lg:w-80 shrink-0">
          <div class="bg-card border border-border rounded-[2.5rem] overflow-hidden p-3 sticky top-24 shadow-sm">
            <nav class="space-y-1" aria-label="Account navigation">
              <NuxtLink
                to="/my-account/"
                exact-active-class="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                class="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all group text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <User class="w-4 h-4 shrink-0" aria-hidden="true" /> Profile Settings <ChevronRight class="w-4 h-4 ml-auto opacity-40" aria-hidden="true" />
              </NuxtLink>
              <NuxtLink
                to="/my-account/orders/"
                active-class="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                class="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all group text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Package class="w-4 h-4 shrink-0" aria-hidden="true" /> Order History <ChevronRight class="w-4 h-4 ml-auto opacity-40" aria-hidden="true" />
              </NuxtLink>
              <NuxtLink
                to="/my-account/addresses/"
                active-class="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                class="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all group text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <MapPin class="w-4 h-4 shrink-0" aria-hidden="true" /> Saved Addresses <ChevronRight class="w-4 h-4 ml-auto opacity-40" aria-hidden="true" />
              </NuxtLink>
              <NuxtLink
                to="/my-account/security/"
                active-class="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                class="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all group text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <ShieldCheck class="w-4 h-4 shrink-0" aria-hidden="true" /> Security <ChevronRight class="w-4 h-4 ml-auto opacity-40" aria-hidden="true" />
              </NuxtLink>
            </nav>
          </div>
        </aside>

        <!-- Main Content (the layout already provides the main landmark) -->
        <div class="flex-grow min-w-0">
          <NuxtPage />
        </div>
      </div>
    </div>
  </div>
</template>
