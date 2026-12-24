<script setup>
import AppShell from '@/components/AppShell.vue'
import ToastBar from '@/components/ToastBar.vue'
</script>

<template>
  <AppShell>
    <router-view />
  </AppShell>
  <ToastBar />
</template>
