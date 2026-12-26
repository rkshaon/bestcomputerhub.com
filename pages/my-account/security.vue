<script setup lang="ts">
import ChangePasswordForm from '@/components/ChangePasswordForm.vue';
</script>

<template>
  <div class="space-y-8 animate-in fade-in duration-500">
    <h1 class="text-2xl sm:text-[26px] font-display font-bold">Security Settings</h1>
    
    <div class="bg-card border rounded-[2.5rem] p-8 md:p-10">
      <ChangePasswordForm />
    </div>
  </div>
</template>
