<script setup>
import { ref, computed } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, formatDateTime, uid } from '@/utils/format'
import { getExpiryStatus } from '@/constants/domain'
import ReverseModal from '@/components/ReverseModal.vue'

const store = useApotekStore()
const mode = ref('produk')
const search = ref('')
const cart = ref([])
const paymentMethod = ref('cash')
const diskonTipe = ref('rp')
const diskonNilai = ref(0)
const pelangganNama = ref('')
const jatuhTempo = ref('')
const dpNominal = ref(0)
const dpMetode = ref('cash')
const editSaleId = ref(null)

const racikan = ref({ templateId: '', nama: '', hargaSatuan: 35000, qty: 1, komponen: [] })
const detailSale = ref(null)
const reverseTarget = ref(null)
const payTarget = ref(null)
const payForm = ref({ nominal: 0, metode: 'cash', catatan: '' })
const showLowStockConfirm = ref(false)

const filteredProducts = computed(() => {
  const q = search.value.trim().toLowerCase()
  return q
    ? store.activeProducts.filter(p => p.nama.toLowerCase().includes(q) || p.kode.toLowerCase().includes(q))
    : store.activeProducts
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
    for (const c of it.komponen) need[c.productId] = (need[c.productId] || 0) + c.qty * it.qty
  }
  const returned = {}
  if (editSaleId.value) {
    const origSale = store.sales.find(s => s.id === editSaleId.value && s.status === 'active')
    if (origSale) {
      for (const it of origSale.items) {
        for (const c of it.komponen) returned[c.productId] = (returned[c.productId] || 0) + c.qty * it.qty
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
    for (const c of it.komponen) {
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
  store.notify(`${p.kode} +1`)
}

function applyTemplate(t) {
  racikan.value = {
    templateId: t.id, nama: t.nama, hargaSatuan: t.hargaDefault, qty: 1,
    komponen: t.komponen.map(k => ({
      productId: k.productId,
      qty: k.qty,
      expiredDate: store.getDefaultFefoDate(k.productId)
    }))
  }
}

function onRacikanCompChange(c) {
  c.expiredDate = store.getDefaultFefoDate(c.productId)
}

function addRacikan() {
  const r = racikan.value
  if (!r.nama.trim()) return store.notify('Isi nama racikan', 'error')
  if (!r.hargaSatuan || r.hargaSatuan <= 0) return store.notify('Harga harus > 0', 'error')
  const valid = r.komponen.filter(k => k.productId && k.qty >= 1)
  if (!valid.length) return store.notify('Pilih min. 1 bahan', 'error')
  cart.value.push({
    key: uid('R'), tipe: 'racikan', racikanTemplateId: r.templateId || undefined,
    nama: r.nama.trim(), qty: Math.max(1, Number(r.qty) || 1), hargaSatuan: Number(r.hargaSatuan),
    komponen: valid.map(k => {
      const p = store.products.find(x => x.id === k.productId)
      if (!p) return null
      return {
        productId: p.id,
        kodeProduk: p.kode,
        namaProduk: p.nama,
        qty: Number(k.qty),
        expiredDate: k.expiredDate || store.getDefaultFefoDate(p.id) || ''
      }
    }).filter(Boolean)
  })
  store.notify(`Racikan ${r.nama.trim()} ditambah`)
  racikan.value = { templateId: '', nama: '', hargaSatuan: 35000, qty: 1, komponen: [] }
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
  paymentMethod.value = 'cash'
  pelangganNama.value = ''
  jatuhTempo.value = ''
  dpNominal.value = 0
  dpMetode.value = 'cash'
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
    komponen: it.komponen.map(c => ({ ...c, expiredDate: c.expiredDate || '' }))
  }))
  paymentMethod.value = sale.metode
  diskonTipe.value = sale.diskonTipe || 'rp'
  diskonNilai.value = sale.diskonNilai || 0
  pelangganNama.value = sale.pelangganNama || ''
  jatuhTempo.value = sale.jatuhTempo || ''
  dpNominal.value = 0
  if (sale.metode === 'hutang' && (sale.terbayar || 0) > 0) {
    store.notify(`Perhatian: ${sale.id} sudah dibayar ${formatRp(sale.terbayar)}. Pembayaran lama akan dibatalkan — isi ulang DP bila perlu.`, 'error')
  } else {
    store.notify(`Mode edit ${sale.id}. Nota lama otomatis di-reverse saat simpan.`)
  }
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function commitSale() {
  if (editSaleId.value) {
    store.reverseSale(editSaleId.value, 'Diedit menjadi nota baru')
  }
  store.createSale(cart.value, paymentMethod.value, {
    diskonTipe: diskonTipe.value,
    diskonNilai: diskonNilai.value,
    pelangganNama: pelangganNama.value,
    jatuhTempo: jatuhTempo.value,
    dpNominal: dpNominal.value,
    dpMetode: dpMetode.value
  })
  resetCart()
  showLowStockConfirm.value = false
}

function saveSale() {
  if (!cart.value.length) return
  if (paymentMethod.value === 'hutang' && !pelangganNama.value.trim()) {
    return store.notify('Nama pelanggan wajib untuk transaksi terhutang', 'error')
  }
  if (expiredWarnings.value.length) {
    return store.notify('Ada obat dengan batch EXPIRED. Pilih batch ED lain dulu.', 'error')
  }
  if (stockWarnings.value.length) {
    if (store.blockOnLowStock) {
      return store.notify('Diblokir: stok kurang. Matikan toggle blokir jika ingin lanjut.', 'error')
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

function openPayModal(sale) {
  detailSale.value = null
  payTarget.value = sale
  payForm.value = { nominal: store.getRemainingDebt(sale), metode: 'cash', catatan: '' }
}

function confirmPayDebt() {
  if (!payForm.value.nominal || Number(payForm.value.nominal) <= 0) {
    return store.notify('Nominal bayar harus > 0', 'error')
  }
  store.payDebt(payTarget.value.id, payForm.value)
  payTarget.value = null
}
</script>

<template>
  <div class="space-y-4">
    <!-- Flat Hairline Ledger Strip -->
    <div class="panel grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 divide-x divide-line overflow-hidden">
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
      <div class="p-3">
        <div class="label">Piutang Aktif</div>
        <div class="font-mono font-semibold text-sm sm:text-base tabular-nums text-warn">{{ formatRp(store.totalUnpaidAll) }}</div>
      </div>
      <div class="col-span-2 lg:col-span-1 p-3">
        <div class="label">Nota Aktif · Diskon</div>
        <div class="font-mono font-semibold text-sm sm:text-base tabular-nums">
          {{ store.dailySummary.activeSalesCount }}
          <span v-if="store.dailySummary.totalDiskon > 0" class="text-xs text-muted font-normal"> · −{{ formatRp(store.dailySummary.totalDiskon) }}</span>
        </div>
      </div>
    </div>

    <!-- Main POS Split -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <!-- Left: Catalog / Racikan -->
      <div class="lg:col-span-7 panel overflow-hidden">
        <div class="px-3 py-2.5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-paper/50">
          <div class="inline-flex border border-line rounded-[4px] overflow-hidden bg-white self-start">
            <button @click="mode = 'produk'" class="px-3 py-1.5 text-xs font-semibold" :class="mode === 'produk' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'">Barang</button>
            <button @click="mode = 'racikan'" class="px-3 py-1.5 text-xs font-semibold border-l border-line" :class="mode === 'racikan' ? 'bg-racik text-white' : 'text-muted hover:text-ink'">Racikan</button>
          </div>
          <input v-if="mode === 'produk'" v-model="search" type="text" placeholder="Cari obat / kode..." class="field sm:w-56 py-1.5 text-xs" />
          <router-link v-else to="/stok?tab=racikan" class="btn-ghost py-1 px-2.5 text-[11px] self-start sm:self-auto">+ Kelola Preset</router-link>
        </div>

        <div v-if="mode === 'produk'" class="max-h-[420px] overflow-y-auto divide-y divide-line/60">
          <div v-if="!filteredProducts.length" class="py-8 text-center text-xs text-muted">Tidak ketemu.</div>
          <div v-for="p in filteredProducts" :key="p.id" class="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-paper/60">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-mono text-[11px] text-muted shrink-0">{{ p.kode }}</span>
                <span class="text-sm font-medium truncate">{{ p.nama }}</span>
              </div>
              <div class="text-[11px] text-muted font-mono flex flex-wrap items-center gap-x-1.5">
                <span>{{ p.sediaan }}/{{ p.satuan }}</span>
                <span>·</span>
                <span :class="store.getProductStock(p.id) <= 0 ? 'text-danger font-semibold' : store.getProductStock(p.id) <= p.stokMin ? 'text-warn font-semibold' : 'text-apotek'">
                  STOK {{ store.getProductStock(p.id) }}
                </span>
                <template v-if="store.getNearestExpiry(p.id)">
                  <span>·</span>
                  <span
                    :class="store.getNearestExpiry(p.id).status === 'expired' ? 'text-danger font-bold' : store.getNearestExpiry(p.id).status === 'near' ? 'text-warn font-semibold' : 'text-muted'"
                  >ED {{ store.getNearestExpiry(p.id).expiredDate }}</span>
                </template>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="font-mono text-xs font-semibold tabular-nums">{{ formatRp(p.hargaJual) }}</span>
              <button @click="addProduct(p)" class="btn-primary py-1.5 px-3">+</button>
            </div>
          </div>
        </div>

        <!-- Racikan Form -->
        <div v-else class="p-3 space-y-3">
          <div>
            <div class="flex items-center justify-between mb-1">
              <div class="label mb-0">Preset Racikan</div>
              <span class="font-mono text-[10px] text-muted">{{ store.activeRacikanTemplates.length }} aktif</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              <button
                v-for="t in store.activeRacikanTemplates"
                :key="t.id"
                @click="applyTemplate(t)"
                class="text-left px-2.5 py-2 rounded-[4px] border text-xs transition-colors"
                :class="racikan.templateId === t.id ? 'border-racik bg-racik-soft text-racik' : 'border-line bg-white hover:border-line-strong'"
              >
                <div class="font-semibold truncate">{{ t.nama }}</div>
                <div class="font-mono text-[11px] tabular-nums">{{ formatRp(t.hargaDefault) }} · {{ t.komponen.length }} bahan</div>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-line pt-3">
            <div class="sm:col-span-2">
              <label class="label">Nama Racikan</label>
              <input v-model="racikan.nama" class="field text-xs" placeholder="mis. R Demam / 1/2 R Pegal" />
            </div>
            <div>
              <label class="label">Harga / Paket</label>
              <input v-model.number="racikan.hargaSatuan" type="number" min="0" step="500" class="field text-xs font-mono tabular-nums" />
            </div>
          </div>

          <div class="flex items-end gap-3">
            <div class="w-24">
              <label class="label">Qty</label>
              <input v-model.number="racikan.qty" type="number" min="1" class="field text-xs font-mono tabular-nums" />
            </div>
            <div class="text-xs font-mono pb-1.5">Subtotal: <strong>{{ formatRp((racikan.hargaSatuan || 0) * (racikan.qty || 0)) }}</strong></div>
          </div>

          <!-- Bahan Potong Stok + Batch ED (FEFO) -->
          <div class="border border-line rounded-[4px] bg-paper/60 p-2.5 space-y-2">
            <div class="flex items-center justify-between">
              <span class="label mb-0">Bahan Potong Stok (FEFO)</span>
              <button @click="racikan.komponen.push({ productId: '', qty: 1, expiredDate: '' })" class="text-xs font-semibold text-apotek hover:underline">+ Bahan</button>
            </div>
            <div v-if="!racikan.komponen.length" class="text-xs text-muted">Pilih preset atau klik + Bahan.</div>
            <div v-for="(c, i) in racikan.komponen" :key="i" class="border border-line/80 bg-white rounded-[4px] p-2 space-y-1.5">
              <div class="flex items-center gap-2">
                <select v-model="c.productId" @change="onRacikanCompChange(c)" class="field flex-1 min-w-0 text-xs py-1.5">
                  <option value="" disabled>Pilih obat...</option>
                  <option v-for="p in store.activeProducts" :key="p.id" :value="p.id">{{ p.kode }} — {{ p.nama }} (Stok {{ store.getProductStock(p.id) }})</option>
                </select>
                <input v-model.number="c.qty" type="number" min="1" class="field w-16 shrink-0 text-xs text-center font-mono py-1.5" aria-label="Qty bahan" />
                <button @click="racikan.komponen.splice(i, 1)" class="btn-ghost px-2.5 py-1.5 text-xs shrink-0" aria-label="Hapus bahan">×</button>
              </div>
              <div v-if="c.productId" class="flex items-center gap-2">
                <span class="font-mono text-[10px] text-muted uppercase shrink-0">Batch ED:</span>
                <select v-model="c.expiredDate" class="field flex-1 min-w-0 text-[11px] font-mono py-1">
                  <option v-for="b in store.getProductBatches(c.productId)" :key="b.expiredDate || 'none'" :value="b.expiredDate">
                    {{ b.expiredDate || 'Tanpa ED' }} (sisa {{ b.qty }}){{ b.status === 'expired' ? ' [EXPIRED]' : b.status === 'near' ? ' [DEKAT ED]' : '' }}
                  </option>
                  <option v-if="!store.getProductBatches(c.productId).length" value="">Tanpa Batch ED</option>
                </select>
              </div>
            </div>
          </div>

          <button @click="addRacikan" class="btn-primary w-full py-2.5">Tambah Racikan ke Keranjang</button>
        </div>
      </div>

      <!-- Right: Cart -->
      <div class="lg:col-span-5 panel overflow-hidden lg:sticky lg:top-[4.5rem]">
        <div class="px-3 py-2.5 border-b border-line flex items-center justify-between bg-paper/50">
          <h2 class="text-xs font-bold uppercase tracking-wider">{{ editSaleId ? `Edit ${editSaleId}` : 'Keranjang' }}</h2>
          <button v-if="cart.length || editSaleId" @click="resetCart" class="text-[11px] font-semibold text-danger hover:underline">{{ editSaleId ? 'Batal Edit' : 'Kosongkan' }}</button>
        </div>

        <div v-if="editSaleId" class="mx-3 mt-2.5 p-2 rounded-[4px] bg-warn-soft border border-warn/30 text-[11px] text-warn">
          Mode edit: menyimpan akan otomatis menandai <strong>{{ editSaleId }}</strong> batal (reverse) dan membuat nota baru.
        </div>

        <div v-if="!cart.length" class="p-6 text-center text-xs text-muted">Kosong. Pilih barang atau racikan.</div>
        <div v-else class="divide-y divide-line/60 max-h-[280px] overflow-y-auto px-3">
          <div v-for="(it, idx) in cart" :key="it.key" class="py-2.5 space-y-1.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="font-mono text-[10px] font-semibold px-1 py-0.5 rounded-[4px] shrink-0" :class="it.tipe === 'racikan' ? 'bg-racik-soft text-racik' : 'bg-paper text-muted'">{{ it.tipe === 'racikan' ? 'RCK' : 'SKU' }}</span>
                  <span class="text-xs font-semibold truncate">{{ it.nama }}</span>
                </div>
                <div class="font-mono text-[11px] text-muted tabular-nums">{{ formatRp(it.hargaSatuan) }} × {{ it.qty }}</div>
              </div>
              <div class="text-right shrink-0">
                <div class="font-mono text-xs font-bold tabular-nums">{{ formatRp(it.hargaSatuan * it.qty) }}</div>
                <button @click="cart.splice(idx, 1)" class="text-[10px] text-danger hover:underline">Hapus</button>
              </div>
            </div>

            <!-- Batch ED selector for SKU -->
            <div v-if="it.tipe === 'produk'" class="flex items-center gap-1.5">
              <span class="font-mono text-[10px] text-muted shrink-0">ED:</span>
              <select v-model="it.komponen[0].expiredDate" class="field flex-1 min-w-0 py-0.5 px-1.5 text-[11px] font-mono">
                <option v-for="b in store.getProductBatches(it.productId)" :key="b.expiredDate || 'none'" :value="b.expiredDate">
                  {{ b.expiredDate || 'Tanpa ED' }} (sisa {{ b.qty }}){{ b.status === 'expired' ? ' [EXPIRED]' : b.status === 'near' ? ' [DEKAT ED]' : '' }}
                </option>
                <option v-if="!store.getProductBatches(it.productId).length" value="">Tanpa Batch ED</option>
              </select>
            </div>

            <!-- Racikan components + ED -->
            <div v-else class="pl-2 border-l-2 border-racik/40 text-[10px] font-mono text-muted space-y-0.5">
              <div v-for="c in it.komponen" :key="c.productId + (c.expiredDate || '')">
                −{{ c.qty * it.qty }} {{ c.namaProduk }}
                <span v-if="c.expiredDate" class="text-ink">· ED {{ c.expiredDate }}</span>
              </div>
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
          <!-- Diskon Controls -->
          <div class="flex items-center gap-2">
            <span class="label mb-0 shrink-0">Diskon</span>
            <div class="inline-flex border border-line rounded-[4px] overflow-hidden bg-white shrink-0">
              <button @click="diskonTipe = 'rp'" class="px-2 py-1 text-[11px] font-mono font-semibold" :class="diskonTipe === 'rp' ? 'bg-ink text-paper' : 'text-muted'">Rp</button>
              <button @click="diskonTipe = 'pct'" class="px-2 py-1 text-[11px] font-mono font-semibold border-l border-line" :class="diskonTipe === 'pct' ? 'bg-ink text-paper' : 'text-muted'">%</button>
            </div>
            <input v-model.number="diskonNilai" type="number" min="0" :max="diskonTipe === 'pct' ? 100 : undefined" :step="diskonTipe === 'pct' ? 5 : 1000" class="field flex-1 min-w-0 py-1 text-xs font-mono text-right tabular-nums" placeholder="0" />
          </div>

          <!-- 3-Way Payment Method -->
          <div class="grid grid-cols-3 border border-line rounded-[4px] overflow-hidden bg-white">
            <button @click="paymentMethod = 'cash'" class="py-1.5 text-xs font-semibold" :class="paymentMethod === 'cash' ? 'bg-apotek text-white' : 'text-muted'">Cash</button>
            <button @click="paymentMethod = 'transfer'" class="py-1.5 text-xs font-semibold border-l border-line" :class="paymentMethod === 'transfer' ? 'bg-transfer text-white' : 'text-muted'">Transfer</button>
            <button @click="paymentMethod = 'hutang'" class="py-1.5 text-xs font-semibold border-l border-line" :class="paymentMethod === 'hutang' ? 'bg-warn text-white' : 'text-muted'">Terhutang</button>
          </div>

          <!-- Hutang / Kasbon Fields -->
          <div v-if="paymentMethod === 'hutang'" class="p-2.5 rounded-[4px] bg-warn-soft/70 border border-warn/30 space-y-2">
            <div>
              <label class="label text-warn">Nama Pelanggan (Wajib)</label>
              <input v-model="pelangganNama" class="field text-xs py-1" placeholder="mis. Bu Siti / Pak RT" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="label text-warn">Jatuh Tempo</label>
                <input v-model="jatuhTempo" type="date" class="field text-xs py-1 font-mono" />
              </div>
              <div>
                <label class="label text-warn">DP Awal (Rp)</label>
                <input v-model.number="dpNominal" type="number" min="0" step="1000" class="field text-xs py-1 font-mono" placeholder="0" />
              </div>
            </div>
            <div v-if="dpNominal > 0" class="flex items-center gap-2 text-[11px]">
              <span class="text-warn font-semibold">DP via:</span>
              <button @click="dpMetode = 'cash'" class="px-2 py-0.5 rounded-[4px] border text-[11px]" :class="dpMetode === 'cash' ? 'bg-apotek text-white border-apotek' : 'bg-white border-line'">Cash</button>
              <button @click="dpMetode = 'transfer'" class="px-2 py-0.5 rounded-[4px] border text-[11px]" :class="dpMetode === 'transfer' ? 'bg-transfer text-white border-transfer' : 'bg-white border-line'">Transfer</button>
            </div>
          </div>

          <label class="inline-flex items-center gap-1.5 text-[11px] text-muted cursor-pointer">
            <input v-model="store.blockOnLowStock" type="checkbox" /> Blokir simpan jika stok kurang
          </label>

          <!-- Totals -->
          <div class="space-y-1 pt-1 border-t border-line/70">
            <div v-if="diskonNominal > 0" class="flex items-center justify-between text-xs font-mono text-muted">
              <span>Subtotal</span>
              <span class="tabular-nums">{{ formatRp(cartSubtotal) }}</span>
            </div>
            <div v-if="diskonNominal > 0" class="flex items-center justify-between text-xs font-mono text-danger">
              <span>Diskon {{ diskonTipe === 'pct' ? `(${diskonNilai}%)` : '' }}</span>
              <span class="tabular-nums">−{{ formatRp(diskonNominal) }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="label mb-0">{{ paymentMethod === 'hutang' ? 'Total Tagihan' : 'Total Bayar' }}</span>
              <span class="font-mono text-lg font-bold tabular-nums">{{ formatRp(cartTotal) }}</span>
            </div>
          </div>

          <button @click="saveSale" :disabled="!cart.length" class="btn-primary w-full py-2.5 text-xs">
            {{ editSaleId ? 'Simpan Perubahan Nota' : paymentMethod === 'hutang' ? 'Simpan Piutang & Potong Stok' : 'Simpan & Potong Stok' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Daily Sales Table -->
    <div class="panel overflow-hidden">
      <div class="px-3 py-2.5 border-b border-line bg-paper/50 flex items-center justify-between">
        <h2 class="text-xs font-bold uppercase tracking-wider">Nota {{ store.activeDate }}</h2>
        <span class="font-mono text-[11px] text-muted">{{ store.dailySales.length }} baris</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr>
              <th class="th">ID</th>
              <th class="th">Jam</th>
              <th class="th">Item / Pelanggan</th>
              <th class="th">Bayar</th>
              <th class="th text-right">Total</th>
              <th class="th">Status</th>
              <th class="th text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!store.dailySales.length">
              <td colspan="7" class="td text-center text-muted text-xs py-6">Belum ada nota.</td>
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
                <div v-if="s.metode === 'hutang' || s.diskonNominal > 0" class="font-mono text-[10px] text-muted mt-0.5">
                  <span v-if="s.pelangganNama" class="text-warn font-semibold">{{ s.pelangganNama }}</span>
                  <span v-if="s.pelangganNama && s.diskonNominal > 0"> · </span>
                  <span v-if="s.diskonNominal > 0">Disc −{{ formatRp(s.diskonNominal) }}</span>
                </div>
              </td>
              <td class="td whitespace-nowrap">
                <span
                  class="font-mono text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[4px] border"
                  :class="s.metode === 'cash' ? 'bg-apotek-soft text-apotek border-apotek/25' : s.metode === 'transfer' ? 'bg-transfer-soft text-transfer border-transfer/25' : 'bg-warn-soft text-warn border-warn/30'"
                >{{ s.metode }}</span>
              </td>
              <td class="td text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap" :class="s.status === 'reversed' ? 'line-through' : ''">
                <div>{{ formatRp(s.total) }}</div>
                <div v-if="s.metode === 'hutang' && s.status === 'active' && store.getRemainingDebt(s) > 0" class="text-[10px] text-warn">Sisa {{ formatRp(store.getRemainingDebt(s)) }}</div>
              </td>
              <td class="td font-mono text-[10px] font-semibold uppercase whitespace-nowrap">
                <span v-if="s.status === 'reversed'" class="text-danger">BATAL</span>
                <span v-else-if="s.metode === 'hutang' && s.statusBayar !== 'lunas'" class="text-warn">{{ s.statusBayar === 'cicil' ? 'CICIL' : 'TERHUTANG' }}</span>
                <span v-else class="text-apotek">LUNAS</span>
              </td>
              <td class="td text-right whitespace-nowrap space-x-1">
                <button v-if="s.status === 'active' && s.metode === 'hutang' && store.getRemainingDebt(s) > 0" @click="openPayModal(s)" class="btn-primary py-0.5 px-2 text-[11px]">Bayar</button>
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
          <div v-if="detailSale.metode === 'hutang'" class="p-2.5 rounded-[4px] bg-warn-soft border border-warn/30 text-xs space-y-1">
            <div class="font-semibold text-warn">Piutang: {{ detailSale.pelangganNama }} <span v-if="detailSale.jatuhTempo" class="font-mono font-normal">(Tempo {{ detailSale.jatuhTempo }})</span></div>
            <div class="font-mono text-[11px]">Terbayar {{ formatRp(detailSale.terbayar) }} / {{ formatRp(detailSale.total) }} · Sisa <strong>{{ formatRp(store.getRemainingDebt(detailSale)) }}</strong></div>
            <div v-if="detailSale.payments?.length" class="pt-1 border-t border-warn/20 space-y-0.5 font-mono text-[10px]">
              <div v-for="pay in detailSale.payments" :key="pay.id" class="flex justify-between">
                <span>{{ pay.tanggal }} · {{ pay.metode.toUpperCase() }} ({{ pay.catatan }})</span>
                <span class="font-semibold text-apotek">+{{ formatRp(pay.nominal) }}</span>
              </div>
            </div>
          </div>
          <div v-for="it in detailSale.items" :key="it.id" class="border border-line rounded-[4px] p-3 space-y-1.5">
            <div class="flex justify-between text-xs font-semibold">
              <span>{{ it.nama }} ×{{ it.qty }}</span>
              <span class="font-mono tabular-nums">{{ formatRp(it.subtotal) }}</span>
            </div>
            <div class="bg-paper px-2.5 py-2 rounded-[4px] font-mono text-[11px] space-y-0.5">
              <div class="text-muted text-[10px] uppercase">Potong Stok (FEFO):</div>
              <div v-for="c in it.komponen" :key="c.productId + (c.expiredDate || '')" class="flex justify-between gap-2">
                <span class="truncate">{{ c.kodeProduk }} {{ c.namaProduk }} <span v-if="c.expiredDate" class="text-muted">(ED {{ c.expiredDate }})</span></span>
                <span class="text-danger font-semibold shrink-0">−{{ c.qty * it.qty }}</span>
              </div>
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
          <button v-if="detailSale.status === 'active' && detailSale.metode === 'hutang' && store.getRemainingDebt(detailSale) > 0" @click="openPayModal(detailSale)" class="btn-primary">Bayar Hutang</button>
          <button v-if="detailSale.status === 'active'" @click="startEditSale(detailSale)" class="btn-ghost">Edit Nota</button>
          <button v-if="detailSale.status === 'active'" @click="openReverse(detailSale)" class="btn-danger-solid">Hapus Nota</button>
          <button @click="detailSale = null" class="btn-ghost">Tutup</button>
        </div>
      </div>
    </div>

    <!-- Pay Debt Modal -->
    <div v-if="payTarget" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="payTarget = null">
      <div class="panel max-w-sm w-full p-4 space-y-3">
        <div>
          <h3 class="text-sm font-bold">Catat Pembayaran Piutang</h3>
          <div class="font-mono text-xs text-muted">{{ payTarget.id }} · {{ payTarget.pelangganNama }}</div>
          <div class="font-mono text-xs text-warn font-semibold mt-0.5">Sisa tagihan: {{ formatRp(store.getRemainingDebt(payTarget)) }}</div>
        </div>
        <div>
          <label class="label">Nominal Bayar (Rp)</label>
          <input v-model.number="payForm.nominal" type="number" min="1" :max="store.getRemainingDebt(payTarget)" step="1000" class="field font-mono" />
        </div>
        <div>
          <label class="label">Metode Terima</label>
          <div class="grid grid-cols-2 border border-line rounded-[4px] overflow-hidden bg-white">
            <button @click="payForm.metode = 'cash'" class="py-1.5 text-xs font-semibold" :class="payForm.metode === 'cash' ? 'bg-apotek text-white' : 'text-muted'">Cash</button>
            <button @click="payForm.metode = 'transfer'" class="py-1.5 text-xs font-semibold border-l border-line" :class="payForm.metode === 'transfer' ? 'bg-transfer text-white' : 'text-muted'">Transfer</button>
          </div>
        </div>
        <div>
          <label class="label">Catatan</label>
          <input v-model="payForm.catatan" class="field text-xs" placeholder="Cicilan / Pelunasan..." />
        </div>
        <div class="flex justify-end gap-2">
          <button @click="payTarget = null" class="btn-ghost">Batal</button>
          <button @click="confirmPayDebt" class="btn-primary">Simpan Bayar</button>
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
