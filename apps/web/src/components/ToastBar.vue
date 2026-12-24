<script setup>
import { useApotekStore } from '@/stores/apotek'
const store = useApotekStore()
</script>

<template>
  <div v-if="store.toast.show" class="fixed bottom-16 md:bottom-5 right-4 z-[70] pointer-events-none">
    <div
      class="px-3.5 py-2 text-xs font-semibold rounded-[4px] border font-mono"
      :class="store.toast.kind === 'error'
        ? 'bg-danger text-white border-danger'
        : 'bg-ink text-paper border-ink'"
    >
      {{ store.toast.message }}
    </div>
  </div>
</template>
