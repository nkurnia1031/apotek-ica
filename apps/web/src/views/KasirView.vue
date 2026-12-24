<script setup>
import { ref, computed } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, formatDateTime, uid } from '@/utils/format'
import ReverseModal from '@/components/ReverseModal.vue'

const store = useApotekStore()
const mode = ref('produk')
const search = ref('')
const cart = ref([])
const paymentMethod = ref('cash')

const racikan = ref({ templateId: '', nama: '', hargaSatuan: 35000, qty: 1, komponen: [] })
const detailSale = ref(null)
const reverseTarget = ref(null)
const showLowStockConfirm = ref(false)

const filteredProducts = computed(() => {
  const q = search.value.trim().toLowerCase()
  return q ? store.products.filter(p => p.nama.toLowerCase().includes(q) || p.kode.toLowerCase().includes(q)) : store.products
})

const cartTotal = computed(() => cart.value.reduce((s, it) => s + it.hargaSatuan * it.qty, 0))

const stockWarnings = computed(() => {
  const need = {}
  for (const it of cart.value) {
    for (const c of it.komponen) need[c.productId] = (need[c.productId] || 0) + c.qty * it.qty
  }
  return Object.entries(need)
    .filter(([pid, q]) => q > store.getProductStock(pid))
    .map(([pid, q]) => ({
      nama: store.products.find(x => x.id === pid)?.nama || pid,
      butuh: q,
      sisa: store.getProductStock(pid)
    }))
})

function addProduct(p) {
  const ex = cart.value.find(c => c.tipe === 'produk' && c.productId === p.id)
  if (ex) ex.qty += 1
  else cart.value.push({
    key: uid('C'), tipe: 'produk', productId: p.id, nama: p.nama, qty: 1, hargaSatuan: p.hargaJual,
    komponen: [{ productId: p.id, kodeProduk: p.kode, namaProduk: p.nama, qty: 1 }]
  })
  store.notify(`${p.kode} +1`)
}

function applyTemplate(t) {
  racikan.value = {
    templateId: t.id, nama: t.nama, hargaSatuan: t.hargaDefault, qty: 1,
    komponen: t.komponen.map(k => ({ productId: k.productId, qty: k.qty }))
  }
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
      return { productId: p.id, kodeProduk: p.kode, namaProduk: p.nama, qty: Number(k.qty) }
    })
  })
  store.notify(`Racikan ${r.nama.trim()} ditambah`)
  racikan.value = { templateId: '', nama: '', hargaSatuan: 35000, qty: 1, komponen: [] }
}

function stepQty(idx, delta) {
  cart.value[idx].qty += delta
  if (cart.value[idx].qty <= 0) cart.value.splice(idx, 1)
}

function commitSale() {
  store.createSale(cart.value, paymentMethod.value)
  cart.value = []
  showLowStockConfirm.value = false
}

function saveSale() {
  if (!cart.value.length) return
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
</script>

<template>
  <div class="space-y-4">
    <!-- Mobile date -->
    <div class="sm:hidden panel px-3 py-2 flex items-center justify-between">
      <span class="label mb-0">Tanggal</span>
      <input v-model="store.activeDate" type="date" class="field w-auto py-1 text-xs font-mono" />
    </div>

    <!-- Flat Hairline Ledger Strip -->
    <div class="panel grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-line overflow-hidden">
      <div class="p-3">
        <div class="label">Masuk Hari Ini</div>
        <div class="font-mono font-semibold text-base tabular-nums">{{ formatRp(store.dailySummary.totalPemasukan) }}</div>
      </div>
      <div class="p-3">
        <div class="label">Cash</div>
        <div class="font-mono font-semibold text-base tabular-nums text-apotek">{{ formatRp(store.dailySummary.totalCash) }}</div>
      </div>
      <div class="p-3">
        <div class="label">Transfer</div>
        <div class="font-mono font-semibold text-base tabular-nums text-transfer">{{ formatRp(store.dailySummary.totalTransfer) }}</div>
      </div>
      <div class="p-3">
        <div class="label">Nota Aktif</div>
        <div class="font-mono font-semibold text-base tabular-nums">{{ store.dailySummary.activeSalesCount }}</div>
      </div>
    </div>

    <!-- Main POS Split -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <!-- Left: Catalog / Racikan -->
      <div class="lg:col-span-7 panel overflow-hidden">
        <div class="px-3 py-2.5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-paper/50">
          <div class="inline-flex border border-line rounded-[4px] overflow-hidden bg-white">
            <button @click="mode = 'produk'" class="px-3 py-1 text-xs font-semibold" :class="mode === 'produk' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'">Barang</button>
            <button @click="mode = 'racikan'" class="px-3 py-1 text-xs font-semibold border-l border-line" :class="mode === 'racikan' ? 'bg-racik text-white' : 'text-muted hover:text-ink'">Racikan</button>
          </div>
          <input v-if="mode === 'produk'" v-model="search" type="text" placeholder="Cari obat / kode..." class="field sm:w-56 py-1 text-xs" />
        </div>

        <div v-if="mode === 'produk'" class="max-h-[410px] overflow-y-auto divide-y divide-line/60">
          <div v-if="!filteredProducts.length" class="py-8 text-center text-xs text-muted">Tidak ketemu.</div>
          <div v-for="p in filteredProducts" :key="p.id" class="flex items-center justify-between gap-2 px-3 py-2 hover:bg-paper/60">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-mono text-[11px] text-muted">{{ p.kode }}</span>
                <span class="text-sm font-medium truncate">{{ p.nama }}</span>
              </div>
              <div class="text-[11px] text-muted font-mono">
                {{ p.sediaan }}/{{ p.satuan }} ·
                <span :class="store.getProductStock(p.id) <= 0 ? 'text-danger font-semibold' : store.getProductStock(p.id) <= p.stokMin ? 'text-warn font-semibold' : 'text-apotek'">
                  STOK {{ store.getProductStock(p.id) }}
                </span>
              </div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="font-mono text-xs font-semibold tabular-nums">{{ formatRp(p.hargaJual) }}</span>
              <button @click="addProduct(p)" class="btn-primary py-1 px-2.5">+</button>
            </div>
          </div>
        </div>

        <!-- Racikan Form -->
        <div v-else class="p-3 space-y-3">
          <div>
            <div class="label">Preset</div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              <button
                v-for="t in store.racikanTemplates"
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

          <div class="border border-line rounded-[4px] bg-paper/60 p-2.5 space-y-2">
            <div class="flex items-center justify-between">
              <span class="label mb-0">Bahan Potong Stok</span>
              <button @click="racikan.komponen.push({ productId: '', qty: 1 })" class="text-xs font-semibold text-apotek hover:underline">+ Bahan</button>
            </div>
            <div v-if="!racikan.komponen.length" class="text-xs text-muted">Pilih preset atau tambah bahan.</div>
            <div v-for="(c, i) in racikan.komponen" :key="i" class="flex items-center gap-1.5">
              <select v-model="c.productId" class="field text-xs py-1 flex-1 min-w-0">
                <option value="" disabled>Pilih obat...</option>
                <option v-for="p in store.products" :key="p.id" :value="p.id">{{ p.nama }} ({{ store.getProductStock(p.id) }})</option>
              </select>
              <input v-model.number="c.qty" type="number" min="1" class="field w-14 text-xs text-center font-mono py-1" />
              <button @click="racikan.komponen.splice(i, 1)" class="btn-ghost px-2 py-1 text-xs">×</button>
            </div>
          </div>

          <button @click="addRacikan" class="btn-primary w-full py-2">Tambah Racikan ke Keranjang</button>
        </div>
      </div>

      <!-- Right: Cart -->
      <div class="lg:col-span-5 panel overflow-hidden lg:sticky lg:top-[4.5rem]">
        <div class="px-3 py-2.5 border-b border-line flex items-center justify-between bg-paper/50">
          <h2 class="text-xs font-bold uppercase tracking-wider">Keranjang</h2>
          <button v-if="cart.length" @click="cart = []" class="text-[11px] font-semibold text-danger hover:underline">Kosongkan</button>
        </div>

        <div v-if="!cart.length" class="p-6 text-center text-xs text-muted">Kosong. Pilih barang atau racikan.</div>
        <div v-else class="divide-y divide-line/60 max-h-[280px] overflow-y-auto px-3">
          <div v-for="(it, idx) in cart" :key="it.key" class="py-2.5 space-y-1">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="font-mono text-[10px] font-semibold px-1 py-0.5 rounded-[4px]" :class="it.tipe === 'racikan' ? 'bg-racik-soft text-racik' : 'bg-paper text-muted'">{{ it.tipe === 'racikan' ? 'RCK' : 'SKU' }}</span>
                  <span class="text-xs font-semibold truncate">{{ it.nama }}</span>
                </div>
                <div class="font-mono text-[11px] text-muted tabular-nums">{{ formatRp(it.hargaSatuan) }} × {{ it.qty }}</div>
              </div>
              <div class="text-right shrink-0">
                <div class="font-mono text-xs font-bold tabular-nums">{{ formatRp(it.hargaSatuan * it.qty) }}</div>
                <button @click="cart.splice(idx, 1)" class="text-[10px] text-danger hover:underline">Hapus</button>
              </div>
            </div>
            <div v-if="it.tipe === 'racikan'" class="pl-2 border-l-2 border-racik/40 text-[10px] font-mono text-muted">
              <div v-for="c in it.komponen" :key="c.productId">−{{ c.qty * it.qty }} {{ c.namaProduk }}</div>
            </div>
            <div class="flex items-center gap-1.5">
              <button @click="stepQty(idx, -1)" class="btn-ghost px-2 py-0.5 font-mono">−</button>
              <span class="font-mono text-xs font-semibold w-5 text-center">{{ it.qty }}</span>
              <button @click="stepQty(idx, 1)" class="btn-ghost px-2 py-0.5 font-mono">+</button>
            </div>
          </div>
        </div>

        <div v-if="stockWarnings.length" class="mx-3 mt-2 p-2 rounded-[4px] bg-warn-soft border border-warn/30 text-[11px] text-warn font-mono">
          <div class="font-semibold">Stok kurang:</div>
          <div v-for="w in stockWarnings" :key="w.nama">• {{ w.nama }} ({{ w.butuh }}/{{ w.sisa }})</div>
        </div>

        <div class="p-3 border-t border-line bg-paper/50 space-y-2.5 mt-2">
          <div class="grid grid-cols-2 border border-line rounded-[4px] overflow-hidden bg-white">
            <button @click="paymentMethod = 'cash'" class="py-1.5 text-xs font-semibold" :class="paymentMethod === 'cash' ? 'bg-apotek text-white' : 'text-muted'">Cash</button>
            <button @click="paymentMethod = 'transfer'" class="py-1.5 text-xs font-semibold border-l border-line" :class="paymentMethod === 'transfer' ? 'bg-transfer text-white' : 'text-muted'">Transfer</button>
          </div>
          <label class="inline-flex items-center gap-1.5 text-[11px] text-muted cursor-pointer">
            <input v-model="store.blockOnLowStock" type="checkbox" /> Blokir simpan jika stok kurang
          </label>
          <div class="flex items-center justify-between">
            <span class="label mb-0">Total</span>
            <span class="font-mono text-lg font-bold tabular-nums">{{ formatRp(cartTotal) }}</span>
          </div>
          <button @click="saveSale" :disabled="!cart.length" class="btn-primary w-full py-2.5 text-xs">Simpan & Potong Stok</button>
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
              <th class="th">Item / Racikan</th>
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
              <td class="td font-mono text-xs">{{ s.id }}</td>
              <td class="td font-mono text-xs">{{ s.waktu }}</td>
              <td class="td text-xs">
                <span v-for="(it, i) in s.items" :key="it.id" :class="s.status === 'reversed' ? 'line-through' : ''">
                  {{ it.nama }}<span v-if="it.qty > 1"> ({{ it.qty }})</span><span v-if="i < s.items.length - 1">, </span>
                </span>
              </td>
              <td class="td">
                <span class="font-mono text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[4px] border" :class="s.metode === 'cash' ? 'bg-apotek-soft text-apotek border-apotek/25' : 'bg-transfer-soft text-transfer border-transfer/25'">{{ s.metode }}</span>
              </td>
              <td class="td text-right font-mono text-xs font-semibold tabular-nums" :class="s.status === 'reversed' ? 'line-through' : ''">{{ formatRp(s.total) }}</td>
              <td class="td font-mono text-[10px] font-semibold uppercase">
                <span v-if="s.status === 'active'" class="text-apotek">AKTIF</span>
                <span v-else class="text-danger">BATAL</span>
              </td>
              <td class="td text-right whitespace-nowrap space-x-1">
                <button @click="detailSale = s" class="btn-ghost py-0.5 px-2 text-[11px]">Detail</button>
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
            <div class="bg-paper px-2.5 py-2 rounded-[4px] font-mono text-[11px] space-y-0.5">
              <div class="text-muted text-[10px] uppercase">Potong Stok:</div>
              <div v-for="c in it.komponen" :key="c.productId" class="flex justify-between">
                <span>{{ c.kodeProduk }} {{ c.namaProduk }}</span>
                <span class="text-danger font-semibold">−{{ c.qty * it.qty }}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="px-4 py-2.5 border-t border-line bg-paper/50 flex justify-end gap-2">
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
      :description="`Konsep reverse: log lama tetap tersimpan, stok kembali otomatis atas nama ${store.currentActor.nama}.`"
      placeholder="Salah input / batal beli..."
      @close="reverseTarget = null"
      @confirm="confirmReverse"
    />
  </div>
</template>
