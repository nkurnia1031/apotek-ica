<script setup>
defineProps({
  name: { type: String, required: true },
  cls: { type: String, default: 'w-4 h-4' }
})
</script>

<template>
  <svg :class="cls" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <template v-if="name === 'kasir'">
      <path d="M3 7h18v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
      <path d="M3 7l2-3h14l2 3" />
      <path d="M8 12h4" />
      <path d="M16 12h.01" />
      <path d="M8 16h8" />
    </template>
    <template v-else-if="name === 'stok'">
      <path d="M4 7l8-4 8 4v10l-8 4-8-4V7Z" />
      <path d="M12 11l8-4" />
      <path d="M12 11v10" />
      <path d="M12 11L4 7" />
    </template>
    <template v-else-if="name === 'pengeluaran'">
      <path d="M4 6h16v12H4z" />
      <path d="M4 10h16" />
      <path d="M15 14h2" />
    </template>
    <template v-else-if="name === 'laporan'">
      <path d="M4 19h16" />
      <path d="M7 16v-5" />
      <path d="M12 16V7" />
      <path d="M17 16v-3" />
    </template>
    <template v-else-if="name === 'audit'">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </template>
    <template v-else-if="name === 'download'">
      <path d="M12 4v11" />
      <path d="M7 10l5 5 5-5" />
      <path d="M5 19h14" />
    </template>
    <template v-else-if="name === 'reset'">
      <path d="M4 12a8 8 0 1 0 3-6.2L4 8" />
      <path d="M4 4v4h4" />
    </template>
    <template v-else-if="name === 'tutorial'">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <polygon points="10 9 15 12 10 15 10 9" />
    </template>
  </svg>
</template>
