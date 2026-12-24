<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, formatDateTime, ledgerLabel } from '@/utils/format'
import ReverseModal from '@/components/ReverseModal.vue'

const route = useRoute()
const store = useApotekStore()

function resolveTab(t) {
  if (t === 'racikan' || t === 'harga' || t === 'masuk' || t === 'obat') return t
  return 'obat'
}

const activeTab = ref(resolveTab(route.query.tab))
watch(() => route.query.tab, (t) => {
  if (t) activeTab.value = resolveTab(t)
})

const search = ref('')
const filter = ref('all')
const showArchived = ref(false)

const moveModal = ref(null)
const priceModal = ref(null)
const prodModal = ref(null)
const presetModal = ref(null)
const drawerProd = ref(null)
const drawerTab = ref('ledger')
const revLedgerEntry = ref(null)

// Penerimaan Barang (Nota Supplier) state
const receiptForm = ref(createEmptyReceipt())
const detailReceipt = ref(null)
const revReceiptTarget = ref(null)
const paySupTarget = ref(null)
const paySupForm = ref({ nominal: 0, catatan: '' })

function openPaySupplier(rc) {
  paySupTarget.value = rc
  paySupForm.value = { nominal: store.getRemainingSupplierDebt(rc), catatan: '' }
}

function confirmPaySupplier() {
  if (!paySupForm.value.nominal || Number(paySupForm.value.nominal) <= 0) {
    return store.notify('Nominal bayar harus > 0', 'error')
  }
  store.paySupplierDebt(paySupTarget.value.id, paySupForm.value)
  paySupTarget.value = null
}

function createEmptyReceipt() {
  return {
    tanggal: store.activeDate,
    noNota: '',
    supplier: '',
    statusBayar: 'lunas',
    catatan: '',
    items: [{ productId: '', qty: 10, expiredDate: '', hargaBeli: 0 }]
  }
}

function onReceiptProductChange(row) {
  const p = store.products.find(x => x.id === row.productId)
  if (p && p.hargaBeli) row.hargaBeli = p.hargaBeli
}

const receiptEstimatedTotal = computed(() =>
  receiptForm.value.items.reduce((sum, it) => sum + ((Number(it.qty) || 0) * (Number(it.hargaBeli) || 0)), 0)
)

function saveReceipt() {
  const f = receiptForm.value
  if (!f.noNota.trim()) return store.notify('No. nota / faktur supplier wajib', 'error')
  if (!f.supplier.trim()) return store.notify('Nama supplier / PBF wajib', 'error')
  const valid = f.items.filter(it => it.productId && Number(it.qty) >= 1)
  if (!valid.length) return store.notify('Pilih minimal 1 obat masuk', 'error')
  const missingEd = valid.some(it => !it.expiredDate)
  if (missingEd) return store.notify('Isi tanggal expired untuk setiap obat masuk', 'error')
  store.receiveStock(f)
  receiptForm.value = createEmptyReceipt()
}

function confirmReceiptReverse(reason) {
  if (!reason) return store.notify('Isi alasan batal nota supplier', 'error')
  store.reverseReceipt(revReceiptTarget.value.id, reason)
  revReceiptTarget.value = null
}

const filteredRows = computed(() => {
  const query = search.value.trim().toLowerCase()
  return store.stockRows.filter(r => {
    if (!showArchived.value && r.product.aktif === false) return false
    const matchesQuery = !query || r.product.nama.toLowerCase().includes(query) || r.product.kode.toLowerCase().includes(query)
    const matchesFilter = filter.value === 'all' ||
      (filter.value === 'low' && r.stokAkhir > 0 && r.stokAkhir <= r.product.stokMin) ||
      (filter.value === 'empty' && r.stokAkhir <= 0) ||
      (filter.value === 'near_ed' && r.nearestExpiry && (r.nearestExpiry.status === 'near' || r.nearestExpiry.status === 'expired'))
    return matchesQuery && matchesFilter
  })
})

const filteredPresets = computed(() =>
  store.racikanTemplates.filter(t => showArchived.value || t.aktif !== false)
)

function getProdName(pid) {
  const p = store.products.find(x => x.id === pid)
  return p ? `${p.kode} ${p.nama}` : pid
}

function openMove(product, kind) {
  moveModal.value = {
    product,
    kind,
    direction: 'plus',
    qty: 10,
    expiredDate: kind === 'opname' ? store.getDefaultFefoDate(product.id) : '',
    catatan: ''
  }
}
function saveMove() {
  const m = moveModal.value
  if (!m.qty || m.qty < 1) return store.notify('Qty min 1', 'error')
  if (m.kind === 'opname' && !m.catatan.trim()) return store.notify('Alasan opname wajib', 'error')
  store.addStockMove(m.product.id, m.kind, Number(m.qty), m.direction, m.catatan.trim(), m.expiredDate)
  moveModal.value = null
}

function openPrice(product) {
  priceModal.value = { product, newPrice: product.hargaJual, catatan: '' }
}
function savePrice() {
  const p = priceModal.value
  const ok = store.updateProductPrice(p.product.id, Number(p.newPrice), p.catatan.trim())
  if (!ok) return store.notify('Harga baru harus berbeda & > 0', 'error')
  priceModal.value = null
}

function openNewProd() {
  prodModal.value = {
    isEdit: false, id: null,
    kode: `A${String(store.products.length + 1).padStart(4, '0')}`,
    nama: '', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 10000, stokAwal: 20, stokMin: 10, expiredDate: '', catatanHarga: ''
  }
}
function openEditProd(p) {
  prodModal.value = {
    isEdit: true, id: p.id,
    kode: p.kode, nama: p.nama, sediaan: p.sediaan, satuan: p.satuan,
    hargaJual: p.hargaJual, stokMin: p.stokMin ?? 10, catatanHarga: ''
  }
}
function saveProd() {
  const f = prodModal.value
  if (!f.kode.trim() || !f.nama.trim()) return store.notify('Kode & nama barang wajib', 'error')
  const ok = f.isEdit ? store.updateProduct(f.id, f) : store.addProduct(f)
  if (!ok) return
  prodModal.value = null
}

function openNewPreset() {
  presetModal.value = {
    isEdit: false, id: null, nama: '', hargaDefault: 35000,
    komponen: [{ productId: '', qty: 1 }]
  }
}
function openEditPreset(t) {
  presetModal.value = {
    isEdit: true, id: t.id, nama: t.nama, hargaDefault: t.hargaDefault,
    komponen: t.komponen.map(k => ({ productId: k.productId, qty: k.qty }))
  }
}
function savePreset() {
  const f = presetModal.value
  if (!f.nama.trim()) return store.notify('Nama preset wajib', 'error')
  const valid = f.komponen.filter(k => k.productId && Number(k.qty) >= 1)
  if (!valid.length) return store.notify('Pilih minimal 1 bahan obat', 'error')
  if (f.isEdit) store.updateRacikanTemplate(f.id, f)
  else store.addRacikanTemplate(f)
  presetModal.value = null
}

function confirmLedgerReverse(reason) {
  if (!reason) return store.notify('Isi alasan reverse', 'error')
  store.reverseLedgerEntry(revLedgerEntry.value.id, reason)
  revLedgerEntry.value = null
}
</script>

<template>
  <div class="space-y-4">
    <!-- Sub-tab Navigation -->
    <div class="panel px-3 py-2 flex flex-wrap items-center justify-between gap-2">
      <div class="inline-flex flex-wrap border border-line rounded-[4px] overflow-hidden bg-white">
        <button @click="activeTab = 'obat'" class="px-2.5 sm:px-3 py-1.5 text-xs font-semibold" :class="activeTab === 'obat' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'">Daftar Obat</button>
        <button @click="activeTab = 'masuk'" class="px-2.5 sm:px-3 py-1.5 text-xs font-semibold border-l border-line" :class="activeTab === 'masuk' ? 'bg-apotek text-white' : 'text-muted hover:text-ink'">Barang Masuk</button>
        <button @click="activeTab = 'racikan'" class="px-2.5 sm:px-3 py-1.5 text-xs font-semibold border-l border-line" :class="activeTab === 'racikan' ? 'bg-racik text-white' : 'text-muted hover:text-ink'">Preset Racikan ({{ store.activeRacikanTemplates.length }})</button>
        <button @click="activeTab = 'harga'" class="px-2.5 sm:px-3 py-1.5 text-xs font-semibold border-l border-line" :class="activeTab === 'harga' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'">Riwayat Harga</button>
      </div>

      <div class="flex items-center gap-2">
        <label v-if="activeTab === 'obat' || activeTab === 'racikan'" class="inline-flex items-center gap-1.5 text-xs text-muted cursor-pointer">
          <input v-model="showArchived" type="checkbox" /> Tampilkan arsip
        </label>
        <button v-if="activeTab === 'obat'" @click="activeTab = 'masuk'" class="btn-ghost py-1.5">+ Nota Supplier</button>
        <button v-if="activeTab === 'obat'" @click="openNewProd" class="btn-primary py-1.5">+ Barang Baru</button>
        <button v-else-if="activeTab === 'racikan'" @click="openNewPreset" class="btn-primary py-1.5">+ Preset Racikan</button>
      </div>
    </div>

    <!-- SUB-TAB 1: DAFTAR OBAT -->
    <template v-if="activeTab === 'obat'">
      <div class="flex flex-wrap items-center gap-2">
        <input v-model="search" placeholder="Cari kode / nama..." class="field sm:w-64 py-1.5 text-xs" />
        <div class="inline-flex flex-wrap border border-line rounded-[4px] overflow-hidden bg-white">
          <button
            v-for="f in [
              { id: 'all', l: 'Semua' },
              { id: 'low', l: 'Menipis' },
              { id: 'empty', l: 'Habis' },
              { id: 'near_ed', l: `Dekat ED (${store.nearExpiryCount})` }
            ]"
            :key="f.id"
            @click="filter = f.id"
            class="px-2.5 py-1.5 text-xs font-semibold border-r last:border-r-0 border-line"
            :class="filter === f.id ? (f.id === 'near_ed' ? 'bg-warn text-white' : 'bg-ink text-paper') : 'text-muted'"
          >{{ f.l }}</button>
        </div>
      </div>

      <div class="panel overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr>
                <th class="th">Kode</th>
                <th class="th">Nama Barang</th>
                <th class="th">Satuan</th>
                <th class="th text-right">Harga</th>
                <th class="th">ED Terdekat</th>
                <th class="th text-right">Akhir</th>
                <th class="th">Status</th>
                <th class="th text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!filteredRows.length"><td colspan="8" class="td text-center text-xs text-muted py-6">Tidak ada data obat sesuai filter.</td></tr>
              <tr v-for="r in filteredRows" :key="r.product.id" :class="r.product.aktif === false ? 'bg-paper/80 opacity-60' : 'hover:bg-paper/40'">
                <td class="td font-mono text-xs text-muted whitespace-nowrap">{{ r.product.kode }}</td>
                <td class="td text-sm font-medium">
                  <span :class="r.product.aktif === false ? 'line-through' : ''">{{ r.product.nama }}</span>
                  <span v-if="r.product.aktif === false" class="ml-1.5 font-mono text-[10px] text-danger">[ARSIP]</span>
                </td>
                <td class="td font-mono text-[11px] text-muted whitespace-nowrap">{{ r.product.sediaan }}/{{ r.product.satuan }}</td>
                <td class="td text-right font-mono text-xs tabular-nums whitespace-nowrap">{{ formatRp(r.product.hargaJual) }}</td>
                <td class="td font-mono text-xs whitespace-nowrap">
                  <template v-if="r.nearestExpiry">
                    <span
                      :class="r.nearestExpiry.status === 'expired' ? 'text-danger font-bold' : r.nearestExpiry.status === 'near' ? 'text-warn font-semibold' : 'text-ink'"
                    >{{ r.nearestExpiry.expiredDate }}</span>
                    <span
                      v-if="r.nearestExpiry.status === 'expired'"
                      class="ml-1 text-[10px] px-1 py-0.5 rounded-[4px] bg-danger-soft text-danger font-semibold"
                    >EXP</span>
                    <span
                      v-else-if="r.nearestExpiry.status === 'near'"
                      class="ml-1 text-[10px] px-1 py-0.5 rounded-[4px] bg-warn-soft text-warn font-semibold"
                    >{{ r.nearestExpiry.daysLeft }}h</span>
                  </template>
                  <span v-else class="text-muted">-</span>
                </td>
                <td class="td text-right font-mono text-xs font-bold tabular-nums" :class="r.stokAkhir <= 0 ? 'text-danger' : r.stokAkhir <= r.product.stokMin ? 'text-warn' : ''">{{ r.stokAkhir }}</td>
                <td class="td font-mono text-[10px] font-semibold uppercase whitespace-nowrap">
                  <span v-if="r.product.aktif === false" class="text-muted">ARSIP</span>
                  <span v-else-if="r.stokAkhir <= 0" class="text-danger">HABIS</span>
                  <span v-else-if="r.stokAkhir <= r.product.stokMin" class="text-warn">TIPIS</span>
                  <span v-else class="text-apotek">AMAN</span>
                </td>
                <td class="td text-right whitespace-nowrap space-x-1">
                  <template v-if="r.product.aktif !== false">
                    <button @click="openMove(r.product, 'masuk')" class="btn-ghost py-0.5 px-2 text-[11px]">+ Stok</button>
                    <button @click="openMove(r.product, 'opname')" class="btn-ghost py-0.5 px-2 text-[11px]">Opname</button>
                    <button @click="openPrice(r.product)" class="btn-ghost py-0.5 px-2 text-[11px]">Harga</button>
                    <button @click="openEditProd(r.product)" class="btn-ghost py-0.5 px-2 text-[11px]">Edit</button>
                    <button @click="drawerProd = r.product; drawerTab = 'ledger'" class="btn-primary py-0.5 px-2 text-[11px]">Jejak</button>
                    <button @click="store.archiveProduct(r.product.id)" class="btn-danger py-0.5 px-2 text-[11px]">Arsip</button>
                  </template>
                  <template v-else>
                    <button @click="drawerProd = r.product; drawerTab = 'ledger'" class="btn-ghost py-0.5 px-2 text-[11px]">Jejak</button>
                    <button @click="store.restoreProduct(r.product.id)" class="btn-primary py-0.5 px-2 text-[11px]">Pulihkan</button>
                  </template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- SUB-TAB 2: BARANG MASUK / NOTA SUPPLIER -->
    <template v-else-if="activeTab === 'masuk'">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <!-- Form Penerimaan Barang -->
        <div class="lg:col-span-5 panel p-3.5 space-y-3">
          <div>
            <h2 class="text-xs font-bold uppercase tracking-wider">Catat Barang Masuk (Nota Supplier)</h2>
            <p class="text-[11px] text-muted mt-0.5">Stok langsung masuk per tanggal expired (FEFO) dan tercatat di kartu stok.</p>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="label">Tgl Belanja / Terima</label>
              <input v-model="receiptForm.tanggal" type="date" class="field text-xs font-mono" />
            </div>
            <div>
              <label class="label">No. Nota / Faktur</label>
              <input v-model="receiptForm.noNota" class="field text-xs font-mono" placeholder="mis. FAK-089" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label class="label">Nama Supplier / PBF</label>
              <input v-model="receiptForm.supplier" class="field text-xs" placeholder="mis. PBF Kimia Farma / Sales Dodo" />
            </div>
            <div>
              <label class="label">Status Bayar Supplier</label>
              <div class="grid grid-cols-2 border border-line rounded-[4px] overflow-hidden bg-white">
                <button @click="receiptForm.statusBayar = 'lunas'" class="py-1.5 text-xs font-semibold" :class="receiptForm.statusBayar === 'lunas' ? 'bg-apotek text-white' : 'text-muted'">Lunas</button>
                <button @click="receiptForm.statusBayar = 'hutang'" class="py-1.5 text-xs font-semibold border-l border-line" :class="receiptForm.statusBayar === 'hutang' ? 'bg-warn text-white' : 'text-muted'">Tempo</button>
              </div>
            </div>
          </div>

          <div>
            <label class="label">Catatan (Opsional)</label>
            <input v-model="receiptForm.catatan" class="field text-xs" placeholder="mis. Kiriman pagi / bonus 1 strip" />
          </div>

          <!-- Daftar Item Masuk -->
          <div class="border border-line rounded-[4px] bg-paper/60 p-2.5 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="label mb-0">Daftar Obat Masuk</span>
              <button @click="receiptForm.items.push({ productId: '', qty: 10, expiredDate: '', hargaBeli: 0 })" class="text-xs font-semibold text-apotek hover:underline">+ Item</button>
            </div>

            <div v-for="(it, idx) in receiptForm.items" :key="idx" class="border border-line/80 bg-white rounded-[4px] p-2 space-y-1.5">
              <div class="flex items-center gap-1.5">
                <select v-model="it.productId" @change="onReceiptProductChange(it)" class="field flex-1 min-w-0 text-xs py-1.5">
                  <option value="" disabled>Pilih obat...</option>
                  <option v-for="p in store.activeProducts" :key="p.id" :value="p.id">{{ p.kode }} — {{ p.nama }}</option>
                </select>
                <button v-if="receiptForm.items.length > 1" @click="receiptForm.items.splice(idx, 1)" class="btn-ghost px-2 py-1.5 text-xs shrink-0">×</button>
              </div>
              <div class="grid grid-cols-3 gap-1.5">
                <div>
                  <label class="block text-[10px] font-mono text-muted mb-0.5">Qty</label>
                  <input v-model.number="it.qty" type="number" min="1" class="field text-xs font-mono text-center py-1" />
                </div>
                <div>
                  <label class="block text-[10px] font-mono text-muted mb-0.5">Tgl Expired</label>
                  <input v-model="it.expiredDate" type="date" class="field text-xs font-mono py-1 px-1.5" />
                </div>
                <div>
                  <label class="block text-[10px] font-mono text-muted mb-0.5">Hrg Beli (Rp)</label>
                  <input v-model.number="it.hargaBeli" type="number" min="0" step="500" class="field text-xs font-mono text-right py-1" placeholder="0" />
                </div>
              </div>
            </div>
          </div>

          <div class="flex items-center justify-between text-xs font-mono pt-1 border-t border-line">
            <span class="text-muted">Estimasi Total Beli</span>
            <span class="font-bold text-sm tabular-nums">{{ formatRp(receiptEstimatedTotal) }}</span>
          </div>

          <button @click="saveReceipt" class="btn-primary w-full py-2.5 text-xs">Simpan Nota & Tambah Stok</button>
        </div>

        <!-- Riwayat Nota Supplier -->
        <div class="lg:col-span-7 panel overflow-hidden">
          <div class="px-3 py-2.5 border-b border-line bg-paper/50 flex items-center justify-between">
            <h2 class="text-xs font-bold uppercase tracking-wider">Riwayat Nota Supplier</h2>
            <span class="font-mono text-[11px] text-muted">{{ store.sortedReceipts.length }} nota</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th class="th">Tanggal</th>
                  <th class="th">No. Nota & Supplier</th>
                  <th class="th">Item & ED</th>
                  <th class="th text-right">Total Beli</th>
                  <th class="th">Status</th>
                  <th class="th text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!store.sortedReceipts.length"><td colspan="6" class="td text-center text-xs text-muted py-6">Belum ada nota barang masuk.</td></tr>
                <tr v-for="rc in store.sortedReceipts" :key="rc.id" :class="rc.status === 'reversed' ? 'bg-danger-soft/50 text-muted' : 'hover:bg-paper/40'">
                  <td class="td font-mono text-xs whitespace-nowrap">{{ rc.tanggal }}</td>
                  <td class="td text-xs">
                    <div class="font-mono font-semibold" :class="rc.status === 'reversed' ? 'line-through' : ''">{{ rc.noNota }}</div>
                    <div class="text-[11px] text-muted">{{ rc.supplier }}</div>
                  </td>
                  <td class="td text-xs">
                    <div v-for="it in rc.items" :key="it.productId + it.expiredDate" class="font-mono text-[11px]">
                      {{ it.namaProduk }} <span class="text-apotek font-semibold">+{{ it.qty }}</span>
                      <span v-if="it.expiredDate" class="text-muted"> · ED {{ it.expiredDate }}</span>
                    </div>
                  </td>
                  <td class="td text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">{{ formatRp(rc.totalBeli) }}</td>
                  <td class="td font-mono text-[10px] font-semibold uppercase whitespace-nowrap">
                    <span v-if="rc.status === 'reversed'" class="text-danger">BATAL</span>
                    <template v-else-if="rc.statusBayar === 'hutang' || rc.statusBayar === 'cicil'">
                      <span class="text-warn">{{ rc.statusBayar === 'cicil' ? 'CICIL' : 'TEMPO' }}</span>
                      <div class="text-[10px] text-danger font-normal normal-case tabular-nums">Sisa {{ formatRp(store.getRemainingSupplierDebt(rc)) }}</div>
                    </template>
                    <span v-else class="text-apotek">LUNAS</span>
                  </td>
                  <td class="td text-right whitespace-nowrap space-x-1">
                    <button v-if="rc.status === 'active' && store.getRemainingSupplierDebt(rc) > 0" @click="openPaySupplier(rc)" class="btn-primary py-0.5 px-2 text-[11px]">Bayar</button>
                    <button @click="detailReceipt = rc" class="btn-ghost py-0.5 px-2 text-[11px]">Detail</button>
                    <button v-if="rc.status === 'active'" @click="revReceiptTarget = rc" class="btn-danger py-0.5 px-2 text-[11px]">Hapus</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>

    <!-- SUB-TAB 3: PRESET RACIKAN & KOMPONEN -->
    <template v-else-if="activeTab === 'racikan'">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <div v-for="t in filteredPresets" :key="t.id" class="panel p-3.5 flex flex-col justify-between gap-3" :class="t.aktif === false ? 'opacity-60 bg-paper' : ''">
          <div class="space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="text-sm font-bold truncate" :class="t.aktif === false ? 'line-through' : ''">{{ t.nama }}</div>
                <div class="font-mono text-xs font-semibold text-apotek tabular-nums">{{ formatRp(t.hargaDefault) }} / paket</div>
              </div>
              <span class="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] border shrink-0" :class="t.aktif === false ? 'bg-paper text-muted border-line' : 'bg-racik-soft text-racik border-racik/30'">
                {{ t.aktif === false ? 'ARSIP' : `${t.komponen.length} BAHAN` }}
              </span>
            </div>

            <div class="bg-paper/70 border border-line rounded-[4px] p-2 space-y-1">
              <div class="font-mono text-[10px] text-muted uppercase">Komponen Potong Stok:</div>
              <div v-for="k in t.komponen" :key="k.productId" class="flex items-center justify-between text-xs font-mono">
                <span class="truncate">{{ getProdName(k.productId) }}</span>
                <span class="font-semibold text-danger shrink-0 ml-2">−{{ k.qty }}</span>
              </div>
            </div>
          </div>

          <div class="flex items-center justify-end gap-1.5 pt-2 border-t border-line/70">
            <template v-if="t.aktif !== false">
              <button @click="openEditPreset(t)" class="btn-ghost py-1 px-2.5 text-[11px]">Edit</button>
              <button @click="store.archiveRacikanTemplate(t.id)" class="btn-danger py-1 px-2.5 text-[11px]">Arsipkan</button>
            </template>
            <button v-else @click="store.restoreRacikanTemplate(t.id)" class="btn-primary py-1 px-2.5 text-[11px]">Pulihkan</button>
          </div>
        </div>
      </div>
    </template>

    <!-- SUB-TAB 4: RIWAYAT HARGA GLOBAL -->
    <template v-else>
      <div class="panel overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr>
                <th class="th">Waktu</th>
                <th class="th">Obat</th>
                <th class="th text-right">Harga Lama</th>
                <th class="th text-right">Harga Baru</th>
                <th class="th">Oleh</th>
                <th class="th">Catatan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!store.priceHistory.length"><td colspan="6" class="td text-center text-xs text-muted py-6">Belum ada riwayat perubahan harga.</td></tr>
              <tr v-for="ph in store.priceHistory" :key="ph.id" class="hover:bg-paper/40">
                <td class="td font-mono text-xs whitespace-nowrap">{{ formatDateTime(ph.diubahPada) }}</td>
                <td class="td text-xs font-medium"><span class="font-mono text-muted mr-1">{{ ph.kodeProduk }}</span>{{ ph.namaProduk }}</td>
                <td class="td text-right font-mono text-xs text-muted line-through tabular-nums">{{ formatRp(ph.hargaLama) }}</td>
                <td class="td text-right font-mono text-xs font-bold text-apotek tabular-nums">{{ formatRp(ph.hargaBaru) }}</td>
                <td class="td text-xs">{{ store.getActorName(ph.diubahOleh) }}</td>
                <td class="td text-xs text-muted">{{ ph.catatan || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- Detail Nota Supplier Modal -->
    <div v-if="detailReceipt" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="detailReceipt = null">
      <div class="panel max-w-md w-full p-4 space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="font-mono text-xs font-bold">{{ detailReceipt.noNota }} · {{ detailReceipt.id }}</div>
            <div class="text-xs text-muted">{{ detailReceipt.supplier }} · {{ detailReceipt.tanggal }} · {{ store.getActorName(detailReceipt.dibuatOleh) }}</div>
          </div>
          <button @click="detailReceipt = null" class="btn-ghost px-2 py-0.5">×</button>
        </div>
        <div v-if="detailReceipt.status === 'reversed'" class="p-2 rounded-[4px] bg-danger-soft border border-danger/30 text-xs text-danger">
          <strong>Dibatalkan (Reverse)</strong> oleh {{ store.getActorName(detailReceipt.reversedBy) }}. Alasan: {{ detailReceipt.reversalReason }}
        </div>
        <div class="space-y-1.5">
          <div v-for="it in detailReceipt.items" :key="it.productId + it.expiredDate" class="border border-line rounded-[4px] p-2 flex items-center justify-between text-xs">
            <div>
              <div class="font-semibold">{{ it.kodeProduk }} {{ it.namaProduk }}</div>
              <div class="font-mono text-[11px] text-muted">ED: {{ it.expiredDate || '-' }} · Beli {{ formatRp(it.hargaBeli) }}</div>
            </div>
            <div class="font-mono font-bold text-apotek">+{{ it.qty }}</div>
          </div>
        </div>
        <div class="flex justify-between text-xs font-mono font-bold border-t border-line pt-2">
          <span>Total Beli</span>
          <span>{{ formatRp(detailReceipt.totalBeli) }}</span>
        </div>
      </div>
    </div>

    <!-- Stock Move Modal -->
    <div v-if="moveModal" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="moveModal = null">
      <div class="panel max-w-sm w-full p-4 space-y-3">
        <div>
          <h3 class="text-sm font-bold">{{ moveModal.kind === 'masuk' ? 'Restock Cepat' : 'Koreksi Opname' }}</h3>
          <div class="font-mono text-xs text-muted">{{ moveModal.product.kode }} {{ moveModal.product.nama }}</div>
        </div>
        <div v-if="moveModal.kind === 'opname'" class="grid grid-cols-2 border border-line rounded-[4px] overflow-hidden">
          <button @click="moveModal.direction = 'plus'" class="py-1.5 text-xs font-semibold" :class="moveModal.direction === 'plus' ? 'bg-apotek text-white' : 'bg-white text-muted'">Tambah (+)</button>
          <button @click="moveModal.direction = 'minus'" class="py-1.5 text-xs font-semibold border-l border-line" :class="moveModal.direction === 'minus' ? 'bg-danger text-white' : 'bg-white text-muted'">Kurang (−)</button>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="label">Qty</label><input v-model.number="moveModal.qty" type="number" min="1" class="field font-mono text-xs" /></div>
          <div><label class="label">Tgl Expired</label><input v-model="moveModal.expiredDate" type="date" class="field font-mono text-xs" /></div>
        </div>
        <div v-if="store.getProductBatches(moveModal.product.id).length" class="flex flex-wrap gap-1">
          <button
            v-for="b in store.getProductBatches(moveModal.product.id)"
            :key="b.expiredDate || 'none'"
            type="button"
            @click="moveModal.expiredDate = b.expiredDate"
            class="px-1.5 py-0.5 text-[10px] font-mono rounded-[4px] border border-line bg-paper hover:border-ink"
          >{{ b.expiredDate || 'Tanpa ED' }} ({{ b.qty }})</button>
        </div>
        <div><label class="label">Catatan {{ moveModal.kind === 'opname' ? '(Wajib)' : '' }}</label><input v-model="moveModal.catatan" class="field text-xs" /></div>
        <div class="flex justify-end gap-2">
          <button @click="moveModal = null" class="btn-ghost">Batal</button>
          <button @click="saveMove" class="btn-primary">Simpan</button>
        </div>
      </div>
    </div>

    <!-- Edit Price Modal -->
    <div v-if="priceModal" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="priceModal = null">
      <div class="panel max-w-sm w-full p-4 space-y-3">
        <div>
          <h3 class="text-sm font-bold">Edit Harga Jual</h3>
          <div class="font-mono text-xs text-muted">{{ priceModal.product.kode }} · Sekarang {{ formatRp(priceModal.product.hargaJual) }}</div>
        </div>
        <div><label class="label">Harga Baru (Rp)</label><input v-model.number="priceModal.newPrice" type="number" min="1" step="500" class="field font-mono" /></div>
        <div><label class="label">Catatan</label><input v-model="priceModal.catatan" class="field text-xs" placeholder="Penyesuaian supplier..." /></div>
        <div class="text-[11px] text-muted">Dicatat oleh <strong>{{ store.currentActor.nama }}</strong>. Nota lama tidak berubah.</div>
        <div class="flex justify-end gap-2">
          <button @click="priceModal = null" class="btn-ghost">Batal</button>
          <button @click="savePrice" class="btn-primary">Simpan</button>
        </div>
      </div>
    </div>

    <!-- Add / Edit Product Modal -->
    <div v-if="prodModal" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="prodModal = null">
      <div class="panel max-w-sm w-full p-4 space-y-2.5">
        <h3 class="text-sm font-bold">{{ prodModal.isEdit ? 'Edit Data Obat' : 'Barang Baru' }}</h3>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="label">Kode</label><input v-model="prodModal.kode" class="field font-mono text-xs" /></div>
          <div v-if="!prodModal.isEdit"><label class="label">Stok Awal</label><input v-model.number="prodModal.stokAwal" type="number" min="0" class="field font-mono text-xs" /></div>
          <div v-else><label class="label">Stok Minimal</label><input v-model.number="prodModal.stokMin" type="number" min="0" class="field font-mono text-xs" /></div>
        </div>
        <div><label class="label">Nama Obat</label><input v-model="prodModal.nama" class="field text-xs" /></div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="label">Sediaan</label><select v-model="prodModal.sediaan" class="field text-xs"><option>STRIP</option><option>SIRUP</option><option>CREAM</option><option>SALEP</option><option>PIECES</option><option>BOTOL</option></select></div>
          <div><label class="label">Satuan</label><select v-model="prodModal.satuan" class="field text-xs"><option>BOX</option><option>BOTOL</option><option>TUBE</option><option>BUNGKUS</option><option>STRIP</option><option>PIECES</option></select></div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="label">Harga Jual (Rp)</label><input v-model.number="prodModal.hargaJual" type="number" min="0" step="500" class="field font-mono text-xs" /></div>
          <div v-if="!prodModal.isEdit"><label class="label">ED Stok Awal</label><input v-model="prodModal.expiredDate" type="date" class="field font-mono text-xs" /></div>
        </div>
        <div v-if="prodModal.isEdit">
          <label class="label">Catatan Harga (jika berubah)</label>
          <input v-model="prodModal.catatanHarga" class="field text-xs" placeholder="Opsional..." />
        </div>
        <div class="flex justify-end gap-2 pt-1">
          <button @click="prodModal = null" class="btn-ghost">Batal</button>
          <button @click="saveProd" class="btn-primary">{{ prodModal.isEdit ? 'Simpan Perubahan' : 'Simpan' }}</button>
        </div>
      </div>
    </div>

    <!-- Add / Edit Racikan Preset Modal -->
    <div v-if="presetModal" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="presetModal = null">
      <div class="panel max-w-md w-full p-4 space-y-3 max-h-[85vh] overflow-y-auto">
        <h3 class="text-sm font-bold">{{ presetModal.isEdit ? 'Edit Preset Racikan' : 'Tambah Preset Racikan Baru' }}</h3>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div class="sm:col-span-2">
            <label class="label">Nama Preset</label>
            <input v-model="presetModal.nama" class="field text-xs" placeholder="mis. R Batuk Anak" />
          </div>
          <div>
            <label class="label">Harga Default</label>
            <input v-model.number="presetModal.hargaDefault" type="number" min="0" step="500" class="field font-mono text-xs" />
          </div>
        </div>

        <div class="border border-line rounded-[4px] bg-paper/60 p-2.5 space-y-2">
          <div class="flex items-center justify-between">
            <span class="label mb-0">Komponen Bahan Obat</span>
            <button @click="presetModal.komponen.push({ productId: '', qty: 1 })" class="text-xs font-semibold text-apotek hover:underline">+ Bahan</button>
          </div>
          <div v-for="(k, idx) in presetModal.komponen" :key="idx" class="flex items-center gap-2">
            <select v-model="k.productId" class="field flex-1 min-w-0 text-xs py-1.5">
              <option value="" disabled>Pilih obat...</option>
              <option v-for="p in store.activeProducts" :key="p.id" :value="p.id">{{ p.kode }} — {{ p.nama }}</option>
            </select>
            <input v-model.number="k.qty" type="number" min="1" class="field w-16 shrink-0 text-xs text-center font-mono py-1.5" />
            <button @click="presetModal.komponen.splice(idx, 1)" class="btn-ghost px-2.5 py-1.5 text-xs shrink-0">×</button>
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <button @click="presetModal = null" class="btn-ghost">Batal</button>
          <button @click="savePreset" class="btn-primary">Simpan Preset</button>
        </div>
      </div>
    </div>

    <!-- Product Ledger & FEFO Batch Drawer -->
    <div v-if="drawerProd" class="fixed inset-0 z-50 bg-ink/40 flex justify-end" @click.self="drawerProd = null">
      <div class="bg-surface border-l border-line w-full max-w-lg h-full flex flex-col">
        <div class="px-4 py-3 border-b border-line flex items-center justify-between bg-paper/50">
          <div>
            <div class="font-mono text-[11px] text-muted">{{ drawerProd.kode }}</div>
            <div class="text-sm font-bold">{{ drawerProd.nama }}</div>
            <div class="font-mono text-[11px] text-muted">Stok {{ store.getProductStock(drawerProd.id) }} · {{ formatRp(drawerProd.hargaJual) }}</div>
          </div>
          <button @click="drawerProd = null" class="btn-ghost px-2 py-0.5">×</button>
        </div>
        <div class="px-4 border-b border-line flex gap-4">
          <button @click="drawerTab = 'ledger'" class="py-2 text-xs font-semibold border-b-2" :class="drawerTab === 'ledger' ? 'border-apotek text-apotek' : 'border-transparent text-muted'">Batch & Kartu Stok ({{ store.getProductLedger(drawerProd.id).length }})</button>
          <button @click="drawerTab = 'price'" class="py-2 text-xs font-semibold border-b-2" :class="drawerTab === 'price' ? 'border-apotek text-apotek' : 'border-transparent text-muted'">Riwayat Harga ({{ store.getProductPriceHistory(drawerProd.id).length }})</button>
        </div>
        <div class="flex-1 overflow-y-auto p-3 space-y-2.5">
          <template v-if="drawerTab === 'ledger'">
            <!-- FEFO Batch Breakdown -->
            <div class="border border-line rounded-[4px] bg-paper/70 p-2.5 space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="font-mono text-[10px] font-bold uppercase text-muted">Stok per Tanggal Expired (FEFO)</span>
                <span class="font-mono text-[10px] text-muted">{{ store.getProductBatches(drawerProd.id).length }} batch</span>
              </div>
              <div v-if="!store.getProductBatches(drawerProd.id).length" class="text-xs text-muted">Stok kosong.</div>
              <div v-for="b in store.getProductBatches(drawerProd.id)" :key="b.expiredDate || 'none'" class="flex items-center justify-between text-xs font-mono bg-white border border-line/70 rounded-[4px] px-2 py-1">
                <div class="flex items-center gap-1.5">
                  <span>{{ b.expiredDate || 'Tanpa Tanggal ED' }}</span>
                  <span v-if="b.status === 'expired'" class="text-[10px] px-1 rounded-[4px] bg-danger-soft text-danger font-semibold">EXPIRED</span>
                  <span v-else-if="b.status === 'near'" class="text-[10px] px-1 rounded-[4px] bg-warn-soft text-warn font-semibold">DEKAT ED ({{ b.daysLeft }}h)</span>
                </div>
                <span class="font-bold tabular-nums" :class="b.qty <= 0 ? 'text-danger' : 'text-apotek'">{{ b.qty }}</span>
              </div>
            </div>

            <!-- Append-Only Stock Ledger -->
            <div v-for="e in store.getProductLedger(drawerProd.id)" :key="e.id" class="border border-line rounded-[4px] p-2.5 flex justify-between gap-3" :class="store.isEntryReversed(e.id) ? 'bg-paper opacity-70' : ''">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-semibold uppercase">
                  <span :class="e.qtyDelta >= 0 ? 'text-apotek' : 'text-danger'">{{ ledgerLabel(e.tipe) }}</span>
                  <span v-if="e.expiredDate" class="px-1 rounded-[4px] bg-paper border border-line text-ink">ED {{ e.expiredDate }}</span>
                  <span v-if="store.isEntryReversed(e.id)" class="text-muted">[REVERSED]</span>
                </div>
                <div class="text-xs font-medium mt-0.5">{{ e.labelSumber }}</div>
                <div v-if="e.catatan" class="text-[11px] text-muted">{{ e.catatan }}</div>
                <div class="font-mono text-[10px] text-muted mt-0.5">{{ formatDateTime(e.dibuatPada) }} · {{ store.getActorName(e.dibuatOleh) }}</div>
              </div>
              <div class="text-right shrink-0">
                <div class="font-mono text-sm font-bold tabular-nums" :class="e.qtyDelta >= 0 ? 'text-apotek' : 'text-danger'">{{ e.qtyDelta >= 0 ? '+' : '' }}{{ e.qtyDelta }}</div>
                <button v-if="['masuk','opname_plus','opname_minus'].includes(e.tipe) && e.referensiTipe !== 'receipt' && !store.isEntryReversed(e.id)" @click="revLedgerEntry = e" class="text-[10px] font-semibold text-danger hover:underline">Hapus</button>
              </div>
            </div>
          </template>
          <template v-else>
            <div v-if="!store.getProductPriceHistory(drawerProd.id).length" class="py-8 text-center text-xs text-muted">Belum ada perubahan harga.</div>
            <div v-for="ph in store.getProductPriceHistory(drawerProd.id)" :key="ph.id" class="border border-line rounded-[4px] p-2.5 space-y-0.5">
              <div class="font-mono text-xs font-bold tabular-nums">
                <span class="text-muted line-through">{{ formatRp(ph.hargaLama) }}</span> → <span class="text-apotek">{{ formatRp(ph.hargaBaru) }}</span>
              </div>
              <div v-if="ph.catatan" class="text-xs text-muted">{{ ph.catatan }}</div>
              <div class="font-mono text-[10px] text-muted">{{ store.getActorName(ph.diubahOleh) }} · {{ formatDateTime(ph.diubahPada) }}</div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <ReverseModal
      :open="Boolean(revLedgerEntry)"
      :title="revLedgerEntry ? `Hapus mutasi ${revLedgerEntry.qtyDelta >= 0 ? '+' : ''}${revLedgerEntry.qtyDelta}?` : ''"
      description="Konsep reverse: entri lama tetap tercatat, sistem membuat mutasi balik otomatis."
      placeholder="Salah input stok / koreksi..."
      @close="revLedgerEntry = null"
      @confirm="confirmLedgerReverse"
    />

    <ReverseModal
      :open="Boolean(revReceiptTarget)"
      :title="revReceiptTarget ? `Hapus Nota Supplier ${revReceiptTarget.noNota}?` : ''"
      description="Konsep reverse: nota supplier tetap tercatat sebagai batal, dan stok pada batch expired terkait dikurangi balik otomatis."
      placeholder="Salah input nota / barang retur..."
      @close="revReceiptTarget = null"
      @confirm="confirmReceiptReverse"
    />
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
