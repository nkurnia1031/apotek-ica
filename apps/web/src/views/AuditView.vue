<script setup>
import { ref, computed } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatDateTime } from '@/utils/format'

const store = useApotekStore()
const search = ref('')
const typeFilter = ref('all')
const actorFilter = ref('all')
const dateFrom = ref('')
const dateTo = ref('')

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  return store.auditLogs.filter(entry => {
    const matchesType = typeFilter.value === 'all' || entry.type === typeFilter.value
    const matchesActor = actorFilter.value === 'all' || entry.actorId === actorFilter.value
    const matchesFrom = !dateFrom.value || (entry.date && entry.date >= dateFrom.value)
    const matchesTo = !dateTo.value || (entry.date && entry.date <= dateTo.value)
    const matchesQuery = !query ||
      entry.title.toLowerCase().includes(query) ||
      (entry.detail || '').toLowerCase().includes(query) ||
      entry.actor.toLowerCase().includes(query)
    return matchesType && matchesActor && matchesFrom && matchesTo && matchesQuery
  })
})
</script>

<template>
  <div class="space-y-4">
    <div class="panel p-3 flex flex-wrap items-center gap-2">
      <input v-model="search" placeholder="Cari TRX, racikan, barang, alasan..." class="field text-xs flex-1 min-w-[180px]" />
      <select v-model="typeFilter" class="field text-xs w-auto sm:w-40">
        <option value="all">Semua Tipe</option>
        <option value="sale">Nota & Reversal</option>
        <option value="stock">Ledger Stok</option>
        <option value="price">Riwayat Harga</option>
        <option value="expense">Pengeluaran</option>
      </select>
      <select v-model="actorFilter" class="field text-xs w-auto sm:w-36">
        <option value="all">Semua Actor</option>
        <option v-for="a in store.actors" :key="a.id" :value="a.id">{{ a.nama }}</option>
      </select>
      <input v-model="dateFrom" type="date" class="field text-xs font-mono w-auto" aria-label="Dari Tanggal" title="Dari Tanggal" />
      <input v-model="dateTo" type="date" class="field text-xs font-mono w-auto" aria-label="Sampai Tanggal" title="Sampai Tanggal" />
      <button v-if="dateFrom || dateTo" @click="dateFrom = ''; dateTo = ''" class="btn-ghost text-xs py-1">Reset Tgl</button>
    </div>

    <div class="panel divide-y divide-line/70">
      <div v-if="!filtered.length" class="p-8 text-center text-xs text-muted">Tidak ada log.</div>
      <div v-for="l in filtered" :key="l.key" class="px-3.5 py-2.5 flex items-start justify-between gap-3 hover:bg-paper/40">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-[10px] font-bold uppercase" :class="l.cls">{{ l.tag }}</span>
            <span class="text-xs font-semibold">{{ l.title }}</span>
            <router-link :to="l.route" class="font-mono text-[10px] text-apotek hover:underline">
              {{ l.routeLabel }}
            </router-link>
          </div>
          <div class="text-xs text-muted mt-0.5">{{ l.detail }}</div>
        </div>
        <div class="text-right shrink-0 font-mono text-[10px] text-muted">
          <div>{{ formatDateTime(l.ts) }}</div>
          <div class="text-ink font-medium">{{ l.actor }}</div>
        </div>
      </div>
    </div>
  </div>
</template>
