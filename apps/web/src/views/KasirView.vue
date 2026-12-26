<script setup>
import { ref, computed } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, formatDateTime, uid } from '@/utils/format'
import { getExpiryStatus } from '@/constants/domain'
import ReverseModal from '@/components/ReverseModal.vue'
import IconSvg from '@/components/IconSvg.vue'

const store = useApotekStore()
const mode = ref('produk')
const search = ref('')
const resepSearch = ref('')
const showCustomResep = ref(false)
const showDiskon = ref(false)
const exportingExcel = ref(false)

const cart = ref([])
const paymentMethod = ref('cash')
const diskonTipe = ref('rp')
const diskonNilai = ref(0)
const editSaleId = ref(null)

const customResep = ref({ nama: '', hargaSatuan: 35000, qty: 1, simpanPreset: true })
const detailSale = ref(null)
const reverseTarget = ref(null)
const showLowStockConfirm = ref(false)

const filteredProducts = computed(() => {
  const q = search.value.trim().toLowerCase()
  return q
    ? store.activeProducts.filter(p => p.nama.toLowerCase().includes(q) || p.kode.toLowerCase().includes(q))
    : store.activeProducts
})

const filteredResep = computed(() => {
  const q = resepSearch.value.trim().toLowerCase()
  return q
    ? store.activeRacikanTemplates.filter(t => t.nama.toLowerCase().includes(q))
    : store.activeRacikanTemplates
})

const cartSubtotal = computed(() => cart.value.reduce((s, it) => s + it.hargaSatuan * it.qty, 0))
const diskonNominal = computed(() => {
  const v = Math.max(0, Number(diskonNilai.value) || 0)
  if (diskonTipe.value === 'pct') {
    return Math.min(cartSubtotal.value, Math.round(cartSubtotal.value * Math.min(100, v) / 100))
  }
  return Math.min(cartSubtotal.value, v)
})
const cartTotal = computed(() => Math.max(0, cartSubtotal.value - diskonNominal.value))

const stockWarnings = computed(() => {
  const need = {}
  for (const it of cart.value) {
    if (it.tipe === 'racikan') continue
    for (const c of (it.komponen || [])) need[c.productId] = (need[c.productId] || 0) + c.qty * it.qty
  }
  const returned = {}
  if (editSaleId.value) {
    const origSale = store.sales.find(s => s.id === editSaleId.value && s.status === 'active')
    if (origSale) {
      for (const it of origSale.items) {
        if (it.tipe === 'racikan') continue
        for (const c of (it.komponen || [])) returned[c.productId] = (returned[c.productId] || 0) + c.qty * it.qty
      }
    }
  }
  return Object.entries(need)
    .filter(([pid, q]) => q > (store.getProductStock(pid) + (returned[pid] || 0)))
    .map(([pid, q]) => ({
      nama: store.products.find(x => x.id === pid)?.nama || pid,
      butuh: q,
      sisa: store.getProductStock(pid) + (returned[pid] || 0)
    }))
})

const expiredWarnings = computed(() => {
  const list = []
  for (const it of cart.value) {
    if (it.tipe === 'racikan') continue
    for (const c of (it.komponen || [])) {
      if (!c.expiredDate) continue
      const st = getExpiryStatus(c.expiredDate, store.activeDate)
      if (st.status === 'expired') {
        list.push(`${c.namaProduk} (ED ${c.expiredDate})`)
      }
    }
  }
  return list
})

function addProduct(p) {
  const defaultEd = store.getDefaultFefoDate(p.id)
  const ex = cart.value.find(c => c.tipe === 'produk' && c.productId === p.id && c.komponen[0]?.expiredDate === defaultEd)
  if (ex) ex.qty += 1
  else cart.value.push({
    key: uid('C'), tipe: 'produk', productId: p.id, nama: p.nama, qty: 1, hargaSatuan: p.hargaJual,
    komponen: [{ productId: p.id, kodeProduk: p.kode, namaProduk: p.nama, qty: 1, expiredDate: defaultEd }]
  })
  store.notify(`${p.nama} +1`)
}

function addRacikanPreset(t) {
  const ex = cart.value.find(c => c.tipe === 'racikan' && c.racikanTemplateId === t.id && c.hargaSatuan === t.hargaDefault)
  if (ex) {
    ex.qty += 1
  } else {
    cart.value.push({
      key: uid('R'),
      tipe: 'racikan',
      racikanTemplateId: t.id,
      nama: t.nama,
      qty: 1,
      hargaSatuan: t.hargaDefault,
      komponen: []
    })
  }
  store.notify(`${t.nama} +1`)
}

function addCustomResep() {
  const r = customResep.value
  const nama = r.nama.trim()
  if (!nama) return store.notify('Isi nama resep / racikan', 'error')
  if (!r.hargaSatuan || r.hargaSatuan <= 0) return store.notify('Harga harus > 0', 'error')

  let templateId
  if (r.simpanPreset) {
    const existing = store.racikanTemplates.find(t => t.aktif !== false && t.nama.toLowerCase() === nama.toLowerCase())
    if (existing) {
      templateId = existing.id
    } else {
      const created = store.addRacikanTemplate({ nama, hargaDefault: Number(r.hargaSatuan) })
      templateId = created?.id
    }
  }

  cart.value.push({
    key: uid('R'),
    tipe: 'racikan',
    racikanTemplateId: templateId,
    nama,
    qty: Math.max(1, Number(r.qty) || 1),
    hargaSatuan: Number(r.hargaSatuan),
    komponen: []
  })
  store.notify(`Resep ${nama} masuk keranjang`)
  customResep.value = { nama: '', hargaSatuan: 35000, qty: 1, simpanPreset: true }
  showCustomResep.value = false
}

function needsBatchPicker(it) {
  if (it.tipe !== 'produk') return false
  const batches = store.getProductBatches(it.productId)
  if (batches.length > 1) return true
  const ed = it.komponen?.[0]?.expiredDate
  if (!ed) return false
  const st = getExpiryStatus(ed, store.activeDate)
  return st.status === 'expired' || st.status === 'near'
}

function stepQty(idx, delta) {
  cart.value[idx].qty += delta
  if (cart.value[idx].qty <= 0) cart.value.splice(idx, 1)
}

function resetCart() {
  cart.value = []
  editSaleId.value = null
  diskonTipe.value = 'rp'
  diskonNilai.value = 0
  showDiskon.value = false
  paymentMethod.value = 'cash'
}

function clearDiskon() {
  diskonNilai.value = 0
  diskonTipe.value = 'rp'
  showDiskon.value = false
}

function startEditSale(sale) {
  detailSale.value = null
  editSaleId.value = sale.id
  cart.value = sale.items.map(it => ({
    key: uid('E'),
    tipe: it.tipe,
    productId: it.productId,
    racikanTemplateId: it.racikanTemplateId,
    nama: it.nama,
    qty: it.qty,
    hargaSatuan: it.hargaSatuan,
    komponen: it.tipe === 'racikan' ? [] : (it.komponen || []).map(c => ({ ...c, expiredDate: c.expiredDate || '' }))
  }))
  paymentMethod.value = sale.metode === 'transfer' ? 'transfer' : 'cash'
  diskonTipe.value = sale.diskonTipe || 'rp'
  diskonNilai.value = sale.diskonNilai || 0
  showDiskon.value = (sale.diskonNilai || 0) > 0
  store.notify(`Mode edit ${sale.id}. Nota lama otomatis di-reverse saat simpan.`)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function commitSale() {
  if (editSaleId.value) {
    store.reverseSale(editSaleId.value, 'Diedit menjadi nota baru')
  }
  store.createSale(cart.value, paymentMethod.value, {
    diskonTipe: diskonTipe.value,
    diskonNilai: diskonNilai.value
  })
  resetCart()
  showLowStockConfirm.value = false
}

function saveSale() {
  if (!cart.value.length) return
  if (expiredWarnings.value.length) {
    return store.notify('Ada obat dengan batch EXPIRED. Pilih batch ED lain dulu.', 'error')
  }
  if (stockWarnings.value.length) {
    if (store.blockOnLowStock) {
      return store.notify('Diblokir: stok kurang. Matikan opsi blokir jika ingin lanjut.', 'error')
    }
    showLowStockConfirm.value = true
    return
  }
  commitSale()
}

function openReverse(sale) {
  detailSale.value = null
  reverseTarget.value = sale
}

function confirmReverse(reason) {
  if (!reason) return store.notify('Isi alasan batal', 'error')
  store.reverseSale(reverseTarget.value.id, reason)
  reverseTarget.value = null
}

async function handleExportSalesExcel() {
  if (exportingExcel.value) return
  exportingExcel.value = true
  try {
    const { exportSalesExcel } = await import('@/utils/exportExcel')
    await exportSalesExcel({
      date: store.activeDate,
      sales: store.dailySales,
      summary: store.dailySummary,
      getActorName: store.getActorName
    })
    store.notify(`Excel penjualan ${store.activeDate} diunduh.`)
  } catch (err) {
    store.notify(`Gagal export Excel: ${err?.message || 'error'}`, 'error')
  } finally {
    exportingExcel.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <!-- Compact 3-Cell Daily Strip -->
    <div class="panel grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-line overflow-hidden">
      <div class="p-3">
        <div class="label">Masuk Hari Ini</div>
        <div class="font-mono font-semibold text-sm sm:text-base tabular-nums">{{ formatRp(store.dailySummary.totalPemasukan) }}</div>
      </div>
      <div class="p-3">
        <div class="label">Cash</div>
        <div class="font-mono font-semibold text-sm sm:text-base tabular-nums text-apotek">{{ formatRp(store.dailySummary.totalCash) }}</div>
      </div>
      <div class="p-3">
        <div class="label">Transfer</div>
        <div class="font-mono font-semibold text-sm sm:text-base tabular-nums text-transfer">{{ formatRp(store.dailySummary.totalTransfer) }}</div>
      </div>
    </div>

    <!-- Main POS Split -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <!-- Left: Barang / Resep Picker -->
      <div class="lg:col-span-7 panel overflow-hidden">
        <div class="px-3 py-2.5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-paper/50">
          <div class="inline-flex border border-line rounded-[4px] overflow-hidden bg-white self-start">
            <button @click="mode = 'produk'" class="px-3.5 py-1.5 text-xs font-semibold" :class="mode === 'produk' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'">Barang</button>
            <button @click="mode = 'racikan'" class="px-3.5 py-1.5 text-xs font-semibold border-l border-line" :class="mode === 'racikan' ? 'bg-racik text-white' : 'text-muted hover:text-ink'">Resep / Racikan</button>
          </div>
          <input
            v-if="mode === 'produk'"
            v-model="search"
            type="text"
            placeholder="Cari obat / kode..."
            class="field sm:w-56 py-1.5 text-xs"
          />
          <div v-else class="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
            <input
              v-model="resepSearch"
              type="text"
              placeholder="Cari resep..."
              class="field flex-1 sm:w-44 py-1.5 text-xs"
            />
            <button
              @click="showCustomResep = !showCustomResep"
              class="btn-ghost py-1.5 px-2.5 text-xs shrink-0"
              :class="showCustomResep ? 'border-racik text-racik bg-racik-soft/60' : ''"
            >
              {{ showCustomResep ? 'Tutup Form' : '+ Resep Lain' }}
            </button>
          </div>
        </div>

        <!-- Barang List (1-click add) -->
        <div v-if="mode === 'produk'" class="max-h-[430px] overflow-y-auto divide-y divide-line/60">
          <div v-if="!filteredProducts.length" class="py-8 text-center text-xs text-muted">Obat tidak ditemukan.</div>
          <div
            v-for="p in filteredProducts"
            :key="p.id"
            @click="addProduct(p)"
            class="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-paper/70 cursor-pointer transition-colors"
          >
            <div class="min-w-0">
              <div class="text-sm font-medium truncate">{{ p.nama }}</div>
              <div class="text-[11px] text-muted font-mono flex flex-wrap items-center gap-x-1.5">
                <span>{{ p.kode }}</span>
                <span>·</span>
                <span :class="store.getProductStock(p.id) <= 0 ? 'text-danger font-semibold' : store.getProductStock(p.id) <= p.stokMin ? 'text-warn font-semibold' : 'text-apotek'">
                  Stok {{ store.getProductStock(p.id) }}
                </span>
                <template v-if="store.getNearestExpiry(p.id) && store.getNearestExpiry(p.id).status !== 'ok'">
                  <span>·</span>
                  <span :class="store.getNearestExpiry(p.id).status === 'expired' ? 'text-danger font-bold' : 'text-warn font-semibold'">
                    ED {{ store.getNearestExpiry(p.id).expiredDate }}
                  </span>
                </template>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="font-mono text-xs font-semibold tabular-nums">{{ formatRp(p.hargaJual) }}</span>
              <button type="button" @click.stop="addProduct(p)" class="btn-primary py-1.5 px-3">+</button>
            </div>
          </div>
        </div>

        <!-- Resep / Racikan List (1-click add — NO need to retype!) -->
        <div v-else class="divide-y divide-line/60">
          <!-- Collapsible Custom / New Resep Form -->
          <div v-if="showCustomResep" class="p-3 bg-racik-soft/40 space-y-2.5">
            <div class="flex items-center justify-between">
              <div class="text-xs font-bold text-racik">Tulis Resep Baru / Custom</div>
              <router-link to="/stok?tab=racikan" class="text-[11px] text-muted hover:text-ink underline">Kelola semua resep</router-link>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div class="sm:col-span-6">
                <label class="label">Nama Resep</label>
                <input v-model="customResep.nama" class="field text-xs" placeholder="mis. 1/2 Demam + Pegal" />
              </div>
              <div class="sm:col-span-4">
                <label class="label">Harga (Rp)</label>
                <input v-model.number="customResep.hargaSatuan" type="number" min="0" step="500" class="field text-xs font-mono tabular-nums" />
              </div>
              <div class="sm:col-span-2">
                <label class="label">Qty</label>
                <input v-model.number="customResep.qty" type="number" min="1" class="field text-xs font-mono tabular-nums" />
              </div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="inline-flex items-center gap-1.5 text-xs text-ink cursor-pointer">
                <input v-model="customResep.simpanPreset" type="checkbox" />
                Simpan ke daftar resep (biar nanti tinggal klik)
              </label>
              <button @click="addCustomResep" class="btn-primary py-1.5 px-3.5 text-xs">Tambah ke Keranjang</button>
            </div>
          </div>

          <!-- Clear 1-line helper -->
          <div class="px-3 py-2 bg-paper/40 flex items-center justify-between gap-2 text-[11px] text-muted">
            <span>Klik resep di bawah untuk langsung masuk keranjang — tidak perlu ketik ulang.</span>
            <router-link to="/stok?tab=racikan" class="font-semibold text-apotek hover:underline shrink-0">Kelola Daftar</router-link>
          </div>

          <!-- 1-click Resep Rows -->
          <div class="max-h-[385px] overflow-y-auto divide-y divide-line/60">
            <div v-if="!filteredResep.length" class="py-8 text-center text-xs text-muted">
              Resep tidak ditemukan. Klik <strong>+ Resep Lain</strong> untuk membuat baru.
            </div>
            <div
              v-for="t in filteredResep"
              :key="t.id"
              @click="addRacikanPreset(t)"
              class="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-paper/70 cursor-pointer transition-colors"
            >
              <div class="min-w-0">
                <div class="text-sm font-medium truncate">{{ t.nama }}</div>
                <div class="text-[11px] text-muted font-mono">Resep siap pilih · tidak potong stok obat</div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="font-mono text-xs font-semibold tabular-nums">{{ formatRp(t.hargaDefault) }}</span>
                <button type="button" @click.stop="addRacikanPreset(t)" class="btn-primary py-1.5 px-3">+</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Clean Cart -->
      <div class="lg:col-span-5 panel overflow-hidden lg:sticky lg:top-[4.5rem]">
        <div class="px-3 py-2.5 border-b border-line flex items-center justify-between bg-paper/50">
          <h2 class="text-xs font-bold uppercase tracking-wider">
            {{ editSaleId ? `Edit ${editSaleId}` : 'Keranjang' }}
            <span v-if="cart.length" class="font-mono text-muted font-normal">({{ cart.reduce((s, i) => s + i.qty, 0) }})</span>
          </h2>
          <button v-if="cart.length || editSaleId" @click="resetCart" class="text-[11px] font-semibold text-danger hover:underline">{{ editSaleId ? 'Batal Edit' : 'Kosongkan' }}</button>
        </div>

        <div v-if="editSaleId" class="mx-3 mt-2.5 p-2 rounded-[4px] bg-warn-soft border border-warn/30 text-[11px] text-warn">
          Mode edit: menyimpan akan otomatis membatalkan (reverse) <strong>{{ editSaleId }}</strong> dan membuat nota baru.
        </div>

        <div v-if="!cart.length" class="p-8 text-center text-xs text-muted">
          Belum ada item.<br />Klik <strong>Barang</strong> atau <strong>Resep</strong> di sebelah untuk menambahkan.
        </div>
        <div v-else class="divide-y divide-line/60 max-h-[290px] overflow-y-auto px-3">
          <div v-for="(it, idx) in cart" :key="it.key" class="py-2.5 space-y-1.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="font-mono text-[10px] font-semibold px-1 py-0.5 rounded-[4px] shrink-0" :class="it.tipe === 'racikan' ? 'bg-racik-soft text-racik' : 'bg-paper text-muted'">{{ it.tipe === 'racikan' ? 'RSP' : 'SKU' }}</span>
                  <span class="text-xs font-semibold truncate">{{ it.nama }}</span>
                </div>
                <div class="font-mono text-[11px] text-muted tabular-nums">
                  {{ formatRp(it.hargaSatuan) }} × {{ it.qty }}
                  <span v-if="it.tipe === 'produk' && it.komponen[0]?.expiredDate && !needsBatchPicker(it)" class="text-[10px] text-muted"> · ED {{ it.komponen[0].expiredDate }}</span>
                </div>
              </div>
              <div class="text-right shrink-0">
                <div class="font-mono text-xs font-bold tabular-nums">{{ formatRp(it.hargaSatuan * it.qty) }}</div>
                <button @click="cart.splice(idx, 1)" class="text-[10px] text-danger hover:underline">Hapus</button>
              </div>
            </div>

            <!-- Batch ED selector only shown when multiple batches or near/expired -->
            <div v-if="needsBatchPicker(it)" class="flex items-center gap-1.5">
              <span class="font-mono text-[10px] text-muted shrink-0">Batch ED:</span>
              <select v-model="it.komponen[0].expiredDate" class="field flex-1 min-w-0 py-0.5 px-1.5 text-[11px] font-mono">
                <option v-for="b in store.getProductBatches(it.productId)" :key="b.expiredDate || 'none'" :value="b.expiredDate">
                  {{ b.expiredDate || 'Tanpa ED' }} (sisa {{ b.qty }}){{ b.status === 'expired' ? ' [EXPIRED]' : b.status === 'near' ? ' [DEKAT ED]' : '' }}
                </option>
                <option v-if="!store.getProductBatches(it.productId).length" value="">Tanpa Batch ED</option>
              </select>
            </div>

            <div class="flex items-center gap-1.5">
              <button @click="stepQty(idx, -1)" class="btn-ghost px-2.5 py-0.5 font-mono">−</button>
              <span class="font-mono text-xs font-semibold w-6 text-center">{{ it.qty }}</span>
              <button @click="stepQty(idx, 1)" class="btn-ghost px-2.5 py-0.5 font-mono">+</button>
            </div>
          </div>
        </div>

        <div v-if="expiredWarnings.length" class="mx-3 mt-2 p-2 rounded-[4px] bg-danger-soft border border-danger/30 text-[11px] text-danger font-mono">
          <div class="font-semibold">Batch EXPIRED dipilih:</div>
          <div v-for="ew in expiredWarnings" :key="ew">• {{ ew }}</div>
        </div>

        <div v-if="stockWarnings.length" class="mx-3 mt-2 p-2 rounded-[4px] bg-warn-soft border border-warn/30 text-[11px] text-warn font-mono">
          <div class="font-semibold">Stok kurang:</div>
          <div v-for="w in stockWarnings" :key="w.nama">• {{ w.nama }} ({{ w.butuh }}/{{ w.sisa }})</div>
        </div>

        <div class="p-3 border-t border-line bg-paper/50 space-y-2.5 mt-2">
          <!-- 2-Way Payment Method (Cash / Transfer) -->
          <div class="grid grid-cols-2 border border-line rounded-[4px] overflow-hidden bg-white">
            <button @click="paymentMethod = 'cash'" class="py-2 text-xs font-semibold" :class="paymentMethod === 'cash' ? 'bg-apotek text-white' : 'text-muted'">Cash</button>
            <button @click="paymentMethod = 'transfer'" class="py-2 text-xs font-semibold border-l border-line" :class="paymentMethod === 'transfer' ? 'bg-transfer text-white' : 'text-muted'">Transfer</button>
          </div>

          <!-- Collapsible Diskon -->
          <div v-if="showDiskon" class="flex items-center gap-2">
            <span class="label mb-0 shrink-0">Diskon</span>
            <div class="inline-flex border border-line rounded-[4px] overflow-hidden bg-white shrink-0">
              <button @click="diskonTipe = 'rp'" class="px-2 py-1 text-[11px] font-mono font-semibold" :class="diskonTipe === 'rp' ? 'bg-ink text-paper' : 'text-muted'">Rp</button>
              <button @click="diskonTipe = 'pct'" class="px-2 py-1 text-[11px] font-mono font-semibold border-l border-line" :class="diskonTipe === 'pct' ? 'bg-ink text-paper' : 'text-muted'">%</button>
            </div>
            <input v-model.number="diskonNilai" type="number" min="0" :max="diskonTipe === 'pct' ? 100 : undefined" :step="diskonTipe === 'pct' ? 5 : 1000" class="field flex-1 min-w-0 py-1 text-xs font-mono text-right tabular-nums" placeholder="0" />
            <button @click="clearDiskon" class="text-[11px] text-muted hover:text-danger px-1">×</button>
          </div>
          <div v-else class="flex justify-end">
            <button @click="showDiskon = true" class="text-[11px] font-semibold text-muted hover:text-ink">+ Tambah Diskon</button>
          </div>

          <!-- Totals -->
          <div class="space-y-1 pt-1.5 border-t border-line/70">
            <div v-if="diskonNominal > 0" class="flex items-center justify-between text-xs font-mono text-muted">
              <span>Subtotal</span>
              <span class="tabular-nums">{{ formatRp(cartSubtotal) }}</span>
            </div>
            <div v-if="diskonNominal > 0" class="flex items-center justify-between text-xs font-mono text-danger">
              <span>Diskon {{ diskonTipe === 'pct' ? `(${diskonNilai}%)` : '' }}</span>
              <span class="tabular-nums">−{{ formatRp(diskonNominal) }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="label mb-0">Total Bayar</span>
              <span class="font-mono text-lg font-bold tabular-nums">{{ formatRp(cartTotal) }}</span>
            </div>
          </div>

          <button @click="saveSale" :disabled="!cart.length" class="btn-primary w-full py-2.5 text-xs">
            {{ editSaleId ? 'Simpan Perubahan Nota' : 'Simpan Transaksi' }}
          </button>

          <label class="inline-flex items-center gap-1.5 text-[11px] text-muted cursor-pointer">
            <input v-model="store.blockOnLowStock" type="checkbox" /> Blokir simpan jika stok obat kurang
          </label>
        </div>
      </div>
    </div>

    <!-- Daily Sales Table -->
    <div class="panel overflow-hidden">
      <div class="px-3 py-2.5 border-b border-line bg-paper/50 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <h2 class="text-xs font-bold uppercase tracking-wider">Penjualan {{ store.activeDate }}</h2>
          <span class="font-mono text-[11px] text-muted">({{ store.dailySales.length }} nota)</span>
        </div>
        <button @click="handleExportSalesExcel" :disabled="exportingExcel" class="btn-primary py-1.5 px-3 text-xs">
          <IconSvg name="download" cls="w-3.5 h-3.5" />
          {{ exportingExcel ? 'Menyiapkan...' : 'Export Excel (.xlsx)' }}
        </button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr>
              <th class="th">ID</th>
              <th class="th">Jam</th>
              <th class="th">Item / Resep</th>
              <th class="th">Bayar</th>
              <th class="th text-right">Total</th>
              <th class="th">Status</th>
              <th class="th text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!store.dailySales.length">
              <td colspan="7" class="td text-center text-muted text-xs py-6">Belum ada nota hari ini.</td>
            </tr>
            <tr v-for="s in store.dailySales" :key="s.id" :class="s.status === 'reversed' ? 'bg-danger-soft/50 text-muted' : 'hover:bg-paper/40'">
              <td class="td font-mono text-xs whitespace-nowrap">{{ s.id }}</td>
              <td class="td font-mono text-xs whitespace-nowrap">{{ s.waktu }}</td>
              <td class="td text-xs">
                <div :class="s.status === 'reversed' ? 'line-through' : ''">
                  <span v-for="(it, i) in s.items" :key="it.id">
                    {{ it.nama }}<span v-if="it.qty > 1"> ({{ it.qty }})</span><span v-if="i < s.items.length - 1">, </span>
                  </span>
                </div>
                <div v-if="s.diskonNominal > 0" class="font-mono text-[10px] text-muted mt-0.5">
                  Disc −{{ formatRp(s.diskonNominal) }}
                </div>
              </td>
              <td class="td whitespace-nowrap">
                <span
                  class="font-mono text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[4px] border"
                  :class="s.metode === 'cash' ? 'bg-apotek-soft text-apotek border-apotek/25' : 'bg-transfer-soft text-transfer border-transfer/25'"
                >{{ s.metode }}</span>
              </td>
              <td class="td text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap" :class="s.status === 'reversed' ? 'line-through' : ''">
                {{ formatRp(s.total) }}
              </td>
              <td class="td font-mono text-[10px] font-semibold uppercase whitespace-nowrap">
                <span v-if="s.status === 'reversed'" class="text-danger">BATAL</span>
                <span v-else class="text-apotek">LUNAS</span>
              </td>
              <td class="td text-right whitespace-nowrap space-x-1">
                <button @click="detailSale = s" class="btn-ghost py-0.5 px-2 text-[11px]">Detail</button>
                <button v-if="s.status === 'active'" @click="startEditSale(s)" class="btn-ghost py-0.5 px-2 text-[11px]">Edit</button>
                <button v-if="s.status === 'active'" @click="openReverse(s)" class="btn-danger py-0.5 px-2 text-[11px]">Hapus</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Detail Modal -->
    <div v-if="detailSale" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="detailSale = null">
      <div class="panel max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div class="px-4 py-3 border-b border-line flex items-center justify-between bg-paper/50">
          <div>
            <div class="font-mono text-xs font-bold">{{ detailSale.id }}</div>
            <div class="text-[11px] text-muted">{{ detailSale.tanggal }} {{ detailSale.waktu }} · {{ store.getActorName(detailSale.dibuatOleh) }}</div>
          </div>
          <button @click="detailSale = null" class="btn-ghost px-2 py-0.5">×</button>
        </div>
        <div class="p-4 overflow-y-auto space-y-2.5">
          <div v-if="detailSale.status === 'reversed'" class="p-2.5 rounded-[4px] bg-danger-soft border border-danger/30 text-xs text-danger">
            <strong>Dihapus (Reverse)</strong> oleh {{ store.getActorName(detailSale.reversedBy) }} ({{ formatDateTime(detailSale.reversedAt) }}). Alasan: {{ detailSale.reversalReason }}
          </div>
          <div v-for="it in detailSale.items" :key="it.id" class="border border-line rounded-[4px] p-3 space-y-1.5">
            <div class="flex justify-between text-xs font-semibold">
              <span>{{ it.nama }} ×{{ it.qty }}</span>
              <span class="font-mono tabular-nums">{{ formatRp(it.subtotal) }}</span>
            </div>
            <div v-if="it.komponen?.length" class="bg-paper px-2.5 py-2 rounded-[4px] font-mono text-[11px] space-y-0.5">
              <div class="text-muted text-[10px] uppercase">Potong Stok (FEFO):</div>
              <div v-for="c in it.komponen" :key="c.productId + (c.expiredDate || '')" class="flex justify-between gap-2">
                <span class="truncate">{{ c.kodeProduk }} {{ c.namaProduk }} <span v-if="c.expiredDate" class="text-muted">(ED {{ c.expiredDate }})</span></span>
                <span class="text-danger font-semibold shrink-0">−{{ c.qty * it.qty }}</span>
              </div>
            </div>
            <div v-else class="text-[11px] font-mono text-muted">
              Resep / Racikan · tidak terkait stok obat
            </div>
          </div>
          <div v-if="detailSale.diskonNominal > 0" class="flex justify-between text-xs font-mono px-1">
            <span class="text-muted">Diskon</span>
            <span class="text-danger font-semibold">−{{ formatRp(detailSale.diskonNominal) }}</span>
          </div>
          <div class="flex justify-between text-sm font-mono font-bold px-1 border-t border-line pt-2">
            <span>Total Nota</span>
            <span>{{ formatRp(detailSale.total) }}</span>
          </div>
        </div>
        <div class="px-4 py-2.5 border-t border-line bg-paper/50 flex justify-end gap-2">
          <button v-if="detailSale.status === 'active'" @click="startEditSale(detailSale)" class="btn-ghost">Edit Nota</button>
          <button v-if="detailSale.status === 'active'" @click="openReverse(detailSale)" class="btn-danger-solid">Hapus Nota</button>
          <button @click="detailSale = null" class="btn-ghost">Tutup</button>
        </div>
      </div>
    </div>

    <!-- Low Stock Confirm Modal -->
    <div v-if="showLowStockConfirm" class="fixed inset-0 z-[60] bg-ink/40 flex items-center justify-center p-4" @click.self="showLowStockConfirm = false">
      <div class="panel max-w-md w-full p-4 space-y-3">
        <h3 class="text-sm font-bold">Stok tidak mencukupi</h3>
        <p class="text-xs text-muted">Transaksi tetap bisa disimpan dan akan mencatat stok minus pada ledger:</p>
        <div class="p-2.5 rounded-[4px] bg-warn-soft border border-warn/30 font-mono text-xs text-warn space-y-1">
          <div v-for="w in stockWarnings" :key="w.nama">• {{ w.nama }}: butuh {{ w.butuh }}, sisa {{ w.sisa }}</div>
        </div>
        <div class="flex justify-end gap-2">
          <button @click="showLowStockConfirm = false" class="btn-ghost">Batal</button>
          <button @click="commitSale" class="btn-primary">Tetap Simpan</button>
        </div>
      </div>
    </div>

    <ReverseModal
      :open="Boolean(reverseTarget)"
      :title="reverseTarget ? `Hapus Nota ${reverseTarget.id}?` : ''"
      :description="`Konsep reverse: log lama tetap tersimpan, stok kembali otomatis ke batch expired semula atas nama ${store.currentActor.nama}.`"
      placeholder="Salah input / batal beli..."
      @close="reverseTarget = null"
      @confirm="confirmReverse"
    />
  </div>
</template>
