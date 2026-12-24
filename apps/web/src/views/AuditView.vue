<script setup>
import { ref, computed } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, formatDateTime, catLabel, ledgerLabel } from '@/utils/format'

const store = useApotekStore()
const search = ref('')
const typeFilter = ref('all')
const actorFilter = ref('all')

const allLogs = computed(() => {
  const items = []
  for (const s of store.sales) {
    items.push({ key: `s-${s.id}`, type: 'sale', tag: 'NOTA', cls: 'text-apotek', title: `${s.id} (${s.metode.toUpperCase()}) ${formatRp(s.total)}`, detail: s.items.map(i => `${i.nama} ×${i.qty}`).join(', '), actor: s.dibuatOleh, ts: s.dibuatPada })
    if (s.status === 'reversed') {
      items.push({ key: `sr-${s.id}`, type: 'sale', tag: 'REV NOTA', cls: 'text-danger', title: `Batal ${s.id}`, detail: s.reversalReason, actor: s.reversedBy, ts: s.reversedAt })
    }
  }
  for (const l of store.stockLedger) {
    if (l.tipe === 'stok_awal' && l.referensiId === 'INIT-2026-12') continue
    items.push({ key: `l-${l.id}`, type: 'stock', tag: ledgerLabel(l.tipe).toUpperCase(), cls: l.qtyDelta >= 0 ? 'text-apotek' : 'text-racik', title: `${l.namaProduk} (${l.qtyDelta >= 0 ? '+' : ''}${l.qtyDelta})`, detail: `${l.labelSumber}${l.catatan ? ' · ' + l.catatan : ''}`, actor: l.dibuatOleh, ts: l.dibuatPada })
  }
  for (const p of store.priceHistory) {
    items.push({ key: `p-${p.id}`, type: 'price', tag: 'HARGA', cls: 'text-transfer', title: `${p.namaProduk}: ${formatRp(p.hargaLama)} → ${formatRp(p.hargaBaru)}`, detail: p.catatan || 'Update harga jual', actor: p.diubahOleh, ts: p.diubahPada })
  }
  for (const e of store.expenses) {
    items.push({ key: `e-${e.id}`, type: 'expense', tag: 'KELUAR', cls: 'text-warn', title: `${e.keterangan} ${formatRp(e.nominal)}`, detail: catLabel(e.kategori), actor: e.dibuatOleh, ts: e.dibuatPada })
    if (e.status === 'reversed') {
      items.push({ key: `er-${e.id}`, type: 'expense', tag: 'REV KELUAR', cls: 'text-danger', title: `Batal ${e.keterangan}`, detail: e.reversalReason, actor: e.reversedBy, ts: e.reversedAt })
    }
  }
  return items.sort((a, b) => new Date(b.ts) - new Date(a.ts))
})

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return allLogs.value.filter(e => {
    const mt = typeFilter.value === 'all' || e.type === typeFilter.value
    const ma = actorFilter.value === 'all' || e.actor === actorFilter.value
    const mq = !q || e.title.toLowerCase().includes(q) || (e.detail || '').toLowerCase().includes(q) || e.actor.toLowerCase().includes(q)
    return mt && ma && mq
  })
})
</script>

<template>
  <div class="space-y-4">
    <div class="panel p-3 flex flex-col sm:flex-row gap-2">
      <input v-model="search" placeholder="Cari TRX, racikan, barang, alasan..." class="field text-xs flex-1" />
      <select v-model="typeFilter" class="field text-xs sm:w-44">
        <option value="all">Semua Tipe</option>
        <option value="sale">Nota & Reversal</option>
        <option value="stock">Ledger Stok</option>
        <option value="price">Riwayat Harga</option>
        <option value="expense">Pengeluaran</option>
      </select>
      <select v-model="actorFilter" class="field text-xs sm:w-40">
        <option value="all">Semua Actor</option>
        <option v-for="a in store.actors" :key="a.id" :value="a.nama">{{ a.nama }}</option>
      </select>
    </div>

    <div class="panel divide-y divide-line/70">
      <div v-if="!filtered.length" class="p-8 text-center text-xs text-muted">Tidak ada log.</div>
      <div v-for="l in filtered" :key="l.key" class="px-3.5 py-2.5 flex items-start justify-between gap-3 hover:bg-paper/40">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-[10px] font-bold uppercase" :class="l.cls">{{ l.tag }}</span>
            <span class="text-xs font-semibold">{{ l.title }}</span>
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
