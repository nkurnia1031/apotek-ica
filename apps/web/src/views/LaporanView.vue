<script setup>
import { ref, computed } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, catLabel } from '@/utils/format'
import IconSvg from '@/components/IconSvg.vue'

const store = useApotekStore()
const period = ref('harian')
const showReversed = ref(false)
const exportingExcel = ref(false)

const baseSales = computed(() =>
  store.sales.filter(s => period.value === 'harian' ? s.tanggal === store.activeDate : s.tanggal.startsWith(store.activeMonth))
)
const baseExpenses = computed(() =>
  store.expenses.filter(e => period.value === 'harian' ? e.tanggal === store.activeDate : e.tanggal.startsWith(store.activeMonth))
)
const repSales = computed(() => showReversed.value ? baseSales.value : baseSales.value.filter(s => s.status === 'active'))
const repExpenses = computed(() => showReversed.value ? baseExpenses.value : baseExpenses.value.filter(e => e.status === 'active'))
const sum = computed(() => store.summarize(baseSales.value, baseExpenses.value))

async function handleExportExcel() {
  if (exportingExcel.value) return
  exportingExcel.value = true
  try {
    const { exportReportExcel } = await import('@/utils/exportExcel')
    await exportReportExcel({
      period: period.value,
      activeDate: store.activeDate,
      activeMonth: store.activeMonth,
      sales: repSales.value,
      expenses: repExpenses.value,
      summary: sum.value,
      getActorName: store.getActorName
    })
    store.notify(`Excel laporan ${period.value === 'harian' ? store.activeDate : store.activeMonth} diunduh.`)
  } catch (err) {
    store.notify(`Gagal export Excel: ${err?.message || 'error'}`, 'error')
  } finally {
    exportingExcel.value = false
  }
}

function exportCsv() {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const rows = [['Tipe', 'Tanggal', 'ID', 'Keterangan / Resep', 'Metode / Kategori', 'Diskon (Rp)', 'Nominal (Rp)', 'Status', 'Oleh']]
  repSales.value.forEach(s => rows.push([
    'PEMASUKAN',
    s.tanggal,
    s.id,
    s.items.map(i => i.qty > 1 ? `${i.nama} (${i.qty})` : i.nama).join(' + '),
    s.metode.toUpperCase(),
    s.diskonNominal || 0,
    s.total,
    s.status,
    store.getActorName(s.dibuatOleh)
  ]))
  repExpenses.value.forEach(e => rows.push(['PENGELUARAN', e.tanggal, e.id, e.keterangan, catLabel(e.kategori), 0, e.nominal, e.status, store.getActorName(e.dibuatOleh)]))
  rows.push([], ['RINGKASAN', period.value === 'harian' ? store.activeDate : store.activeMonth, '', 'Total Cash', '', '', sum.value.totalCash, '', ''])
  rows.push(['RINGKASAN', '', '', 'Total Transfer', '', '', sum.value.totalTransfer, '', ''])
  rows.push(['RINGKASAN', '', '', 'Total Diskon', '', '', sum.value.totalDiskon, '', ''])
  rows.push(['RINGKASAN', '', '', 'Total Pemasukan', '', '', sum.value.totalPemasukan, '', ''])
  rows.push(['RINGKASAN', '', '', 'Total Pengeluaran', '', '', sum.value.totalPengeluaran, '', ''])
  rows.push(['RINGKASAN', '', '', 'Sisa / Bersih', '', '', sum.value.sisa, '', ''])

  const blob = new Blob(['\uFEFF' + rows.map(r => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `laporan-apotek-${period.value === 'harian' ? store.activeDate : store.activeMonth}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  store.notify('CSV diunduh.')
}
</script>

<template>
  <div class="space-y-4">
    <div class="panel px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <div class="inline-flex border border-line rounded-[4px] overflow-hidden bg-white">
          <button @click="period = 'harian'" class="px-3 py-1 text-xs font-semibold" :class="period === 'harian' ? 'bg-ink text-paper' : 'text-muted'">Harian</button>
          <button @click="period = 'bulanan'" class="px-3 py-1 text-xs font-semibold border-l border-line" :class="period === 'bulanan' ? 'bg-ink text-paper' : 'text-muted'">Bulanan</button>
        </div>
        <input v-if="period === 'harian'" v-model="store.activeDate" type="date" class="field w-auto py-1 text-xs font-mono" />
        <input v-else v-model="store.activeMonth" type="month" class="field w-auto py-1 text-xs font-mono" />
        <label class="inline-flex items-center gap-1.5 text-xs text-muted cursor-pointer ml-1">
          <input v-model="showReversed" type="checkbox" /> Tampilkan batal
        </label>
      </div>
      <div class="flex items-center gap-2">
        <button @click="handleExportExcel" :disabled="exportingExcel" class="btn-primary py-1.5">
          <IconSvg name="download" cls="w-3.5 h-3.5" />
          {{ exportingExcel ? 'Menyiapkan...' : 'Export Excel (.xlsx)' }}
        </button>
        <button @click="exportCsv" class="btn-ghost py-1.5 text-xs">
          CSV
        </button>
      </div>
    </div>

    <!-- 5 KPI Ledger Strip -->
    <div class="panel grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 divide-y lg:divide-y-0 divide-x divide-line overflow-hidden">
      <div class="p-3"><div class="label">Total Cash</div><div class="font-mono font-bold text-sm tabular-nums text-apotek">{{ formatRp(sum.totalCash) }}</div></div>
      <div class="p-3"><div class="label">Total Transfer</div><div class="font-mono font-bold text-sm tabular-nums text-transfer">{{ formatRp(sum.totalTransfer) }}</div></div>
      <div class="p-3"><div class="label">Diskon</div><div class="font-mono font-bold text-sm tabular-nums text-muted">{{ formatRp(sum.totalDiskon) }}</div></div>
      <div class="p-3 bg-danger-soft/50"><div class="label text-danger">Pengeluaran</div><div class="font-mono font-bold text-sm tabular-nums text-danger">{{ formatRp(sum.totalPengeluaran) }}</div></div>
      <div class="col-span-2 md:col-span-1 p-3 bg-apotek text-white">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-white/75 mb-1">Sisa / Bersih</div>
        <div class="font-mono font-bold text-sm tabular-nums">{{ formatRp(sum.sisa) }}</div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="panel overflow-hidden">
        <div class="px-3 py-2 bg-paper/70 border-b border-line text-xs font-bold uppercase tracking-wider">Pemasukan Penjualan</div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead><tr><th class="th">Tgl</th><th class="th">Resep / Produk</th><th class="th">Bayar</th><th class="th text-right">Harga</th></tr></thead>
            <tbody>
              <tr v-if="!repSales.length"><td colspan="4" class="td text-center text-xs text-muted py-6">Kosong.</td></tr>
              <tr v-for="s in repSales" :key="s.id" :class="s.status === 'reversed' ? 'bg-danger-soft/40 text-muted line-through' : ''">
                <td class="td font-mono text-xs whitespace-nowrap">{{ s.tanggal }}</td>
                <td class="td text-xs">
                  <div>{{ s.items.map(i => i.qty > 1 ? `${i.nama} (${i.qty})` : i.nama).join(', ') }}</div>
                  <div v-if="s.diskonNominal > 0" class="font-mono text-[10px] text-muted">
                    Disc −{{ formatRp(s.diskonNominal) }}
                  </div>
                </td>
                <td class="td font-mono text-[10px] uppercase font-semibold">{{ s.metode }}</td>
                <td class="td text-right font-mono text-xs font-semibold tabular-nums">{{ formatRp(s.total) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel overflow-hidden">
        <div class="px-3 py-2 bg-paper/70 border-b border-line text-xs font-bold uppercase tracking-wider">Pengeluaran</div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead><tr><th class="th">Tgl</th><th class="th">Keterangan</th><th class="th text-right">Nominal</th></tr></thead>
            <tbody>
              <tr v-if="!repExpenses.length"><td colspan="3" class="td text-center text-xs text-muted py-6">Kosong.</td></tr>
              <tr v-for="e in repExpenses" :key="e.id" :class="e.status === 'reversed' ? 'bg-danger-soft/40 text-muted line-through' : ''">
                <td class="td font-mono text-xs whitespace-nowrap">{{ e.tanggal }}</td>
                <td class="td text-xs">{{ e.keterangan }}</td>
                <td class="td text-right font-mono text-xs font-semibold tabular-nums">{{ formatRp(e.nominal) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
