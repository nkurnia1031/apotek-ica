<script setup>
import { ref, computed } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, catLabel } from '@/utils/format'
import IconSvg from '@/components/IconSvg.vue'

const store = useApotekStore()
const period = ref('harian')
const showReversed = ref(false)
const payTarget = ref(null)
const payForm = ref({ nominal: 0, metode: 'cash', catatan: '' })
const paySupTarget = ref(null)
const paySupForm = ref({ nominal: 0, catatan: '' })

const baseSales = computed(() =>
  store.sales.filter(s => period.value === 'harian' ? s.tanggal === store.activeDate : s.tanggal.startsWith(store.activeMonth))
)
const baseExpenses = computed(() =>
  store.expenses.filter(e => period.value === 'harian' ? e.tanggal === store.activeDate : e.tanggal.startsWith(store.activeMonth))
)
const repSales = computed(() => showReversed.value ? baseSales.value : baseSales.value.filter(s => s.status === 'active'))
const repExpenses = computed(() => showReversed.value ? baseExpenses.value : baseExpenses.value.filter(e => e.status === 'active'))
const sum = computed(() =>
  store.summarize(
    baseSales.value,
    baseExpenses.value,
    (d) => period.value === 'harian' ? d === store.activeDate : (d || '').startsWith(store.activeMonth)
  )
)

function openPay(sale) {
  payTarget.value = sale
  payForm.value = { nominal: store.getRemainingDebt(sale), metode: 'cash', catatan: '' }
}

function confirmPay() {
  if (!payForm.value.nominal || Number(payForm.value.nominal) <= 0) {
    return store.notify('Nominal bayar harus > 0', 'error')
  }
  store.payDebt(payTarget.value.id, payForm.value)
  payTarget.value = null
}

function openPaySupplier(receipt) {
  paySupTarget.value = receipt
  paySupForm.value = { nominal: store.getRemainingSupplierDebt(receipt), catatan: '' }
}

function confirmPaySupplier() {
  if (!paySupForm.value.nominal || Number(paySupForm.value.nominal) <= 0) {
    return store.notify('Nominal bayar harus > 0', 'error')
  }
  store.paySupplierDebt(paySupTarget.value.id, paySupForm.value)
  paySupTarget.value = null
}

function exportCsv() {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const rows = [['Tipe', 'Tanggal', 'ID', 'Keterangan / Racikan', 'Metode / Kategori', 'Diskon (Rp)', 'Nominal (Rp)', 'Status', 'Oleh']]
  repSales.value.forEach(s => rows.push([
    'PEMASUKAN',
    s.tanggal,
    s.id,
    s.items.map(i => i.qty > 1 ? `${i.nama} (${i.qty})` : i.nama).join(' + ') + (s.pelangganNama ? ` [${s.pelangganNama}]` : ''),
    s.metode.toUpperCase(),
    s.diskonNominal || 0,
    s.total,
    s.status === 'active' && s.metode === 'hutang' ? s.statusBayar : s.status,
    store.getActorName(s.dibuatOleh)
  ]))
  repExpenses.value.forEach(e => rows.push(['PENGELUARAN', e.tanggal, e.id, e.keterangan, catLabel(e.kategori), 0, e.nominal, e.status, store.getActorName(e.dibuatOleh)]))
  rows.push([], ['RINGKASAN', period.value === 'harian' ? store.activeDate : store.activeMonth, '', 'Total Cash (incl. pelunasan)', '', '', sum.value.totalCash, '', ''])
  rows.push(['RINGKASAN', '', '', 'Total Transfer (incl. pelunasan)', '', '', sum.value.totalTransfer, '', ''])
  rows.push(['RINGKASAN', '', '', 'Total Diskon', '', '', sum.value.totalDiskon, '', ''])
  rows.push(['RINGKASAN', '', '', 'Piutang Belum Lunas (Periode)', '', '', sum.value.totalPiutang, '', ''])
  rows.push(['RINGKASAN', '', '', 'Piutang Belum Lunas (Semua Periode)', '', '', store.totalUnpaidAll, '', ''])
  rows.push(['RINGKASAN', '', '', 'Total Pemasukan Diterima', '', '', sum.value.totalPemasukan, '', ''])
  rows.push(['RINGKASAN', '', '', 'Total Pengeluaran', '', '', sum.value.totalPengeluaran, '', ''])
  rows.push(['RINGKASAN', '', '', 'Sisa / Bersih', '', '', sum.value.sisa, '', ''])

  const blob = new Blob(['\uFEFF' + rows.map(r => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `laporan-apotek-ica-${period.value === 'harian' ? store.activeDate : store.activeMonth}.csv`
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
      <button @click="exportCsv" class="btn-primary py-1.5">
        <IconSvg name="download" cls="w-3.5 h-3.5" />
        Export CSV
      </button>
    </div>

    <!-- 6 KPI Ledger Strip -->
    <div class="panel grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y lg:divide-y-0 divide-x divide-line overflow-hidden">
      <div class="p-3"><div class="label">Total Cash</div><div class="font-mono font-bold text-sm tabular-nums text-apotek">{{ formatRp(sum.totalCash) }}</div></div>
      <div class="p-3"><div class="label">Total Transfer</div><div class="font-mono font-bold text-sm tabular-nums text-transfer">{{ formatRp(sum.totalTransfer) }}</div></div>
      <div class="p-3"><div class="label">Diskon</div><div class="font-mono font-bold text-sm tabular-nums text-muted">{{ formatRp(sum.totalDiskon) }}</div></div>
      <div class="p-3 bg-warn-soft/50">
        <div class="label text-warn">Piutang Periode</div>
        <div class="font-mono font-bold text-sm tabular-nums text-warn">{{ formatRp(sum.totalPiutang) }}</div>
        <div v-if="store.totalUnpaidAll !== sum.totalPiutang" class="font-mono text-[10px] text-warn/80 mt-0.5 tabular-nums">
          Total aktif: {{ formatRp(store.totalUnpaidAll) }}
        </div>
      </div>
      <div class="p-3 bg-danger-soft/50"><div class="label text-danger">Pengeluaran</div><div class="font-mono font-bold text-sm tabular-nums text-danger">{{ formatRp(sum.totalPengeluaran) }}</div></div>
      <div class="p-3 bg-apotek text-white">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-white/75 mb-1">Sisa / Bersih</div>
        <div class="font-mono font-bold text-sm tabular-nums">{{ formatRp(sum.sisa) }}</div>
      </div>
    </div>

    <!-- Daftar Piutang / Terhutang Aktif -->
    <div v-if="store.unpaidSales.length" class="panel overflow-hidden border-warn/40">
      <div class="px-3 py-2 bg-warn-soft/60 border-b border-warn/30 flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-wider text-warn">Piutang / Terhutang Belum Lunas ({{ store.unpaidSales.length }})</span>
        <span class="font-mono text-xs font-bold text-warn tabular-nums">{{ formatRp(store.totalUnpaidAll) }}</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr>
              <th class="th">Pelanggan</th>
              <th class="th">Nota / Tgl</th>
              <th class="th">Jatuh Tempo</th>
              <th class="th text-right">Total</th>
              <th class="th text-right">Terbayar</th>
              <th class="th text-right">Sisa</th>
              <th class="th text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in store.unpaidSales" :key="s.id" class="hover:bg-paper/40">
              <td class="td text-xs font-semibold">{{ s.pelangganNama || '-' }}</td>
              <td class="td font-mono text-xs whitespace-nowrap">{{ s.id }} · {{ s.tanggal }}</td>
              <td class="td font-mono text-xs text-muted whitespace-nowrap">{{ s.jatuhTempo || '-' }}</td>
              <td class="td text-right font-mono text-xs tabular-nums">{{ formatRp(s.total) }}</td>
              <td class="td text-right font-mono text-xs text-apotek tabular-nums">{{ formatRp(s.terbayar) }}</td>
              <td class="td text-right font-mono text-xs font-bold text-warn tabular-nums">{{ formatRp(store.getRemainingDebt(s)) }}</td>
              <td class="td text-right whitespace-nowrap">
                <button @click="openPay(s)" class="btn-primary py-0.5 px-2.5 text-[11px]">Bayar / Lunasi</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Daftar Hutang Supplier Aktif -->
    <div v-if="store.unpaidReceipts.length" class="panel overflow-hidden border-danger/30">
      <div class="px-3 py-2 bg-danger-soft/50 border-b border-danger/20 flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-wider text-danger">Hutang Supplier Belum Lunas ({{ store.unpaidReceipts.length }})</span>
        <span class="font-mono text-xs font-bold text-danger tabular-nums">{{ formatRp(store.totalUnpaidReceiptsAll) }}</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr>
              <th class="th">Supplier</th>
              <th class="th">No. Nota / Tgl</th>
              <th class="th text-right">Total Beli</th>
              <th class="th text-right">Terbayar</th>
              <th class="th text-right">Sisa</th>
              <th class="th text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="rc in store.unpaidReceipts" :key="rc.id" class="hover:bg-paper/40">
              <td class="td text-xs font-semibold">{{ rc.supplier }}</td>
              <td class="td font-mono text-xs whitespace-nowrap">{{ rc.noNota }} · {{ rc.tanggal }}</td>
              <td class="td text-right font-mono text-xs tabular-nums">{{ formatRp(rc.totalBeli) }}</td>
              <td class="td text-right font-mono text-xs text-apotek tabular-nums">{{ formatRp(rc.terbayar) }}</td>
              <td class="td text-right font-mono text-xs font-bold text-danger tabular-nums">{{ formatRp(store.getRemainingSupplierDebt(rc)) }}</td>
              <td class="td text-right whitespace-nowrap">
                <button @click="openPaySupplier(rc)" class="btn-primary py-0.5 px-2.5 text-[11px]">Bayar / Lunasi</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="panel overflow-hidden">
        <div class="px-3 py-2 bg-paper/70 border-b border-line text-xs font-bold uppercase tracking-wider">Pemasukan Penjualan</div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead><tr><th class="th">Tgl</th><th class="th">Racikan / Produk</th><th class="th">Bayar</th><th class="th text-right">Harga</th></tr></thead>
            <tbody>
              <tr v-if="!repSales.length"><td colspan="4" class="td text-center text-xs text-muted py-6">Kosong.</td></tr>
              <tr v-for="s in repSales" :key="s.id" :class="s.status === 'reversed' ? 'bg-danger-soft/40 text-muted line-through' : ''">
                <td class="td font-mono text-xs whitespace-nowrap">{{ s.tanggal }}</td>
                <td class="td text-xs">
                  <div>{{ s.items.map(i => i.qty > 1 ? `${i.nama} (${i.qty})` : i.nama).join(', ') }}</div>
                  <div v-if="s.diskonNominal > 0 || s.pelangganNama" class="font-mono text-[10px] text-muted">
                    <span v-if="s.pelangganNama">{{ s.pelangganNama }}</span>
                    <span v-if="s.pelangganNama && s.diskonNominal > 0"> · </span>
                    <span v-if="s.diskonNominal > 0">Disc −{{ formatRp(s.diskonNominal) }}</span>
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

    <!-- Pay Debt Modal -->
    <div v-if="payTarget" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="payTarget = null">
      <div class="panel max-w-sm w-full p-4 space-y-3">
        <div>
          <h3 class="text-sm font-bold">Bayar / Lunasi Piutang</h3>
          <div class="font-mono text-xs text-muted">{{ payTarget.id }} · {{ payTarget.pelangganNama }}</div>
          <div class="font-mono text-xs text-warn font-semibold mt-0.5">Sisa: {{ formatRp(store.getRemainingDebt(payTarget)) }}</div>
        </div>
        <div><label class="label">Nominal Bayar (Rp)</label><input v-model.number="payForm.nominal" type="number" min="1" :max="store.getRemainingDebt(payTarget)" step="1000" class="field font-mono" /></div>
        <div>
          <label class="label">Metode</label>
          <div class="grid grid-cols-2 border border-line rounded-[4px] overflow-hidden bg-white">
            <button @click="payForm.metode = 'cash'" class="py-1.5 text-xs font-semibold" :class="payForm.metode === 'cash' ? 'bg-apotek text-white' : 'text-muted'">Cash</button>
            <button @click="payForm.metode = 'transfer'" class="py-1.5 text-xs font-semibold border-l border-line" :class="payForm.metode === 'transfer' ? 'bg-transfer text-white' : 'text-muted'">Transfer</button>
          </div>
        </div>
        <div><label class="label">Catatan</label><input v-model="payForm.catatan" class="field text-xs" placeholder="Pelunasan / cicilan..." /></div>
        <div class="flex justify-end gap-2">
          <button @click="payTarget = null" class="btn-ghost">Batal</button>
          <button @click="confirmPay" class="btn-primary">Simpan</button>
        </div>
      </div>
    </div>
    <!-- Pay Supplier Debt Modal -->
    <div v-if="paySupTarget" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="paySupTarget = null">
      <div class="panel max-w-sm w-full p-4 space-y-3">
        <div>
          <h3 class="text-sm font-bold">Bayar / Lunasi Hutang Supplier</h3>
          <div class="font-mono text-xs text-muted">{{ paySupTarget.noNota }} · {{ paySupTarget.supplier }}</div>
          <div class="font-mono text-xs text-danger font-semibold mt-0.5">Sisa: {{ formatRp(store.getRemainingSupplierDebt(paySupTarget)) }}</div>
        </div>
        <div><label class="label">Nominal Bayar (Rp)</label><input v-model.number="paySupForm.nominal" type="number" min="1" :max="store.getRemainingSupplierDebt(paySupTarget)" step="1000" class="field font-mono" /></div>
        <div><label class="label">Catatan</label><input v-model="paySupForm.catatan" class="field text-xs" placeholder="Pelunasan / cicilan..." /></div>
        <p class="text-[11px] text-muted">Pembayaran otomatis tercatat sebagai Pengeluaran kategori Belanja Sales.</p>
        <div class="flex justify-end gap-2">
          <button @click="paySupTarget = null" class="btn-ghost">Batal</button>
          <button @click="confirmPaySupplier" class="btn-primary">Simpan</button>
        </div>
      </div>
    </div>
  </div>
</template>
