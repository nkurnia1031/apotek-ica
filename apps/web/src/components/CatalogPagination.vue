<script setup>
defineProps({
  pagination: { type: Object, required: true },
  itemLabel: { type: String, required: true },
  ariaLabel: { type: String, required: true },
  variant: { type: String, default: 'apotek' }, // 'apotek' | 'racik'
})

const emit = defineEmits(['update:page'])
</script>

<template>
  <nav
    v-if="pagination.hasPagination"
    :aria-label="ariaLabel"
    class="mt-3 pt-2.5 border-t border-line flex flex-wrap items-center justify-between gap-2"
  >
    <span class="font-mono text-[11px] text-muted tabular-nums">
      {{ pagination.startItem }}-{{ pagination.endItem }} dari {{ pagination.totalItems }} {{ itemLabel }} · Hal {{ pagination.page }}/{{ pagination.totalPages }}
    </span>
    <div class="flex items-center gap-1.5">
      <button
        type="button"
        :disabled="!pagination.hasPrev"
        @click="emit('update:page', Math.max(1, pagination.page - 1))"
        class="min-h-[44px] sm:min-h-[34px] px-3 rounded-[4px] border border-line bg-white text-xs font-semibold text-ink disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        :class="variant === 'racik' ? 'hover:border-racik hover:text-racik' : 'hover:border-apotek hover:text-apotek'"
      >Sebelumnya</button>
      <button
        type="button"
        :disabled="!pagination.hasNext"
        @click="emit('update:page', Math.min(pagination.totalPages, pagination.page + 1))"
        class="min-h-[44px] sm:min-h-[34px] px-3 rounded-[4px] border text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        :class="variant === 'racik'
          ? 'border-racik bg-racik-soft/40 text-racik hover:bg-racik hover:text-white'
          : 'border-apotek bg-apotek-soft/40 text-apotek hover:bg-apotek hover:text-white'"
      >Berikutnya</button>
    </div>
  </nav>
</template>
