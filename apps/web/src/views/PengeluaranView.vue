<script setup>
import { ref, computed, watch } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, catLabel } from '@/utils/format'
import { EXPENSE_CATEGORIES, RECORD_STATUS } from '@/constants/domain'
import ReverseModal from '@/components/ReverseModal.vue'

const store = useApotekStore()
const form = ref({ tanggal: store.activeDate, keterangan: '', nominal: '', kategori: 'belanja_sales' })
const listDate = ref(store.activeDate)
const catFilter = ref('all')
const revTarget = ref(null)

watch(() => store.activeDate, (d) => {
  form.value.tanggal = d
  listDate.value = d
})

const dateExpenses = computed(() =>
  store.expenses
    .filter(e => !listDate.value || e.tanggal === listDate.value)
    .slice()
    .sort((a, b) => new Date(b.dibuatPada) - new Date(a.dibuatPada))
)

const filtered = computed(() =>
  dateExpenses.value.filter(e => catFilter.value === 'all' || e.kategori === catFilter.value)
)

const filteredActiveTotal = computed(() =>
  filtered.value
    .filter(e => e.status === RECORD_STATUS.ACTIVE)
    .reduce((sum, e) => sum + e.nominal, 0)
)

function submit() {
  if (!form.value.keterangan.trim()) return store.notify('Isi keterangan', 'error')
  if (!form.value.nominal || Number(form.value.nominal) <= 0) return store.notify('Nominal > 0', 'error')
  store.addExpense(form.value)
  listDate.value = form.value.tanggal
  form.value.keterangan = ''
  form.value.nominal = ''
}

function confirmReverse(reason) {
  if (!reason) return store.notify('Isi alasan batal', 'error')
  store.reverseExpense(revTarget.value.id, reason)
  revTarget.value = null
}
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-4 panel p-4 space-y-3">
      <h2 class="text-xs font-bold uppercase tracking-wider">Input Pengeluaran</h2>
      <div><label class="label">Tanggal</label><input v-model="form.tanggal" type="date" class="field font-mono text-xs" /></div>
      <div><label class="label">Keterangan</label><input v-model="form.keterangan" class="field text-xs" placeholder="Sales Madu Enak, Bensin..." /></div>
      <div><label class="label">Nominal (Rp)</label><input v-model="form.nominal" type="number" min="0" step="500" class="field font-mono text-xs" /></div>
      <div>
        <label class="label">Kategori</label>
        <select v-model="form.kategori" class="field text-xs">
          <option v-for="cat in EXPENSE_CATEGORIES" :key="cat.value" :value="cat.value">{{ cat.label }}</option>
        </select>
      </div>
      <button @click="submit" class="btn-primary w-full py-2">Simpan</button>
    </div>

    <div class="lg:col-span-8 panel overflow-hidden">
      <div class="px-3 py-2.5 border-b border-line bg-paper/50 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="text-xs font-bold uppercase tracking-wider">Daftar {{ listDate || 'Semua' }}</span>
          <span class="ml-2 font-mono text-xs text-danger font-semibold">{{ formatRp(filteredActiveTotal) }}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <input v-model="listDate" type="date" class="field w-auto py-1 text-xs font-mono" aria-label="Filter Tanggal Pengeluaran" />
          <select v-model="catFilter" class="field w-auto py-1 text-xs">
            <option value="all">Semua</option>
            <option v-for="cat in EXPENSE_CATEGORIES" :key="cat.value" :value="cat.value">{{ cat.label }}</option>
          </select>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr>
              <th class="th">Keterangan</th>
              <th class="th">Kategori</th>
              <th class="th text-right">Nominal</th>
              <th class="th">Status</th>
              <th class="th text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!filtered.length"><td colspan="5" class="td text-center text-xs text-muted py-6">Kosong.</td></tr>
            <tr v-for="e in filtered" :key="e.id" :class="e.status === 'reversed' ? 'bg-danger-soft/50 text-muted' : 'hover:bg-paper/40'">
              <td class="td">
                <div class="text-sm font-medium" :class="e.status === 'reversed' ? 'line-through' : ''">{{ e.keterangan }}</div>
                <div class="font-mono text-[10px] text-muted">{{ store.getActorName(e.dibuatOleh) }}<span v-if="e.reversalReason"> · Batal: {{ e.reversalReason }}</span></div>
              </td>
              <td class="td text-xs text-muted">{{ catLabel(e.kategori) }}</td>
              <td class="td text-right font-mono text-xs font-semibold tabular-nums" :class="e.status === 'reversed' ? 'line-through' : ''">{{ formatRp(e.nominal) }}</td>
              <td class="td font-mono text-[10px] font-semibold uppercase">
                <span v-if="e.status === 'active'" class="text-apotek">AKTIF</span>
                <span v-else class="text-danger">BATAL</span>
              </td>
              <td class="td text-right">
                <button v-if="e.status === 'active'" @click="revTarget = e" class="btn-danger py-0.5 px-2 text-[11px]">Reverse</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <ReverseModal
      :open="Boolean(revTarget)"
      :title="revTarget ? `Reverse &quot;${revTarget.keterangan}&quot;` : ''"
      placeholder="Salah nominal / batal pengeluaran..."
      @close="revTarget = null"
      @confirm="confirmReverse"
    />
  </div>
</template>
