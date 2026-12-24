<script setup>
import { ref, computed } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, formatDateTime, ledgerLabel } from '@/utils/format'

const store = useApotekStore()
const search = ref('')
const filter = ref('all')

const moveModal = ref(null)
const priceModal = ref(null)
const newProdModal = ref(null)
const drawerProd = ref(null)
const drawerTab = ref('ledger')
const revLedgerEntry = ref(null)
const revReason = ref('')

const filteredRows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return store.stockRows.filter(r => {
    const mq = !q || r.product.nama.toLowerCase().includes(q) || r.product.kode.toLowerCase().includes(q)
    const mf = filter.value === 'all' ||
      (filter.value === 'low' && r.stokAkhir > 0 && r.stokAkhir <= r.product.stokMin) ||
      (filter.value === 'empty' && r.stokAkhir <= 0)
    return mq && mf
  })
})

function openMove(product, kind) {
  moveModal.value = { product, kind, direction: 'plus', qty: 10, catatan: '' }
}
function saveMove() {
  const m = moveModal.value
  if (!m.qty || m.qty < 1) return store.notify('Qty min 1', 'error')
  if (m.kind === 'opname' && !m.catatan.trim()) return store.notify('Alasan opname wajib', 'error')
  store.addStockMove(m.product.id, m.kind, Number(m.qty), m.direction, m.catatan.trim())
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
  newProdModal.value = { kode: `A${String(store.products.length + 1).padStart(4, '0')}`, nama: '', sediaan: 'STRIP', satuan: 'BOX', hargaJual: 10000, stokAwal: 20 }
}
function saveNewProd() {
  if (!newProdModal.value.nama.trim()) return store.notify('Nama barang wajib', 'error')
  store.addProduct(newProdModal.value)
  newProdModal.value = null
}

function confirmLedgerReverse() {
  if (!revReason.value.trim()) return store.notify('Isi alasan reverse', 'error')
  store.reverseLedgerEntry(revLedgerEntry.value.id, revReason.value.trim())
  revLedgerEntry.value = null
  revReason.value = ''
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <input v-model="search" placeholder="Cari kode / nama..." class="field sm:w-56 py-1.5 text-xs" />
        <div class="inline-flex border border-line rounded-[4px] overflow-hidden bg-white">
          <button v-for="f in [{id:'all',l:'Semua'},{id:'low',l:'Menipis'},{id:'empty',l:'Habis'}]" :key="f.id" @click="filter = f.id" class="px-2.5 py-1 text-xs font-semibold border-r last:border-r-0 border-line" :class="filter === f.id ? 'bg-ink text-paper' : 'text-muted'">{{ f.l }}</button>
        </div>
      </div>
      <button @click="openNewProd" class="btn-primary py-1.5">+ Barang Baru</button>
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
              <th class="th text-right">Awal</th>
              <th class="th text-right">Masuk</th>
              <th class="th text-right">Keluar</th>
              <th class="th text-right">Akhir</th>
              <th class="th">Status</th>
              <th class="th text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in filteredRows" :key="r.product.id" class="hover:bg-paper/40">
              <td class="td font-mono text-xs text-muted">{{ r.product.kode }}</td>
              <td class="td text-sm font-medium">{{ r.product.nama }}</td>
              <td class="td font-mono text-[11px] text-muted">{{ r.product.sediaan }}/{{ r.product.satuan }}</td>
              <td class="td text-right font-mono text-xs tabular-nums">{{ formatRp(r.product.hargaJual) }}</td>
              <td class="td text-right font-mono text-xs tabular-nums text-muted">{{ r.stokAwal }}</td>
              <td class="td text-right font-mono text-xs tabular-nums text-apotek">+{{ r.masuk }}</td>
              <td class="td text-right font-mono text-xs tabular-nums text-danger">−{{ r.keluar }}</td>
              <td class="td text-right font-mono text-xs font-bold tabular-nums" :class="r.stokAkhir <= 0 ? 'text-danger' : r.stokAkhir <= r.product.stokMin ? 'text-warn' : ''">{{ r.stokAkhir }}</td>
              <td class="td font-mono text-[10px] font-semibold uppercase">
                <span v-if="r.stokAkhir <= 0" class="text-danger">HABIS</span>
                <span v-else-if="r.stokAkhir <= r.product.stokMin" class="text-warn">TIPIS</span>
                <span v-else class="text-apotek">AMAN</span>
              </td>
              <td class="td text-right whitespace-nowrap space-x-1">
                <button @click="openMove(r.product, 'masuk')" class="btn-ghost py-0.5 px-2 text-[11px]">+ Stok</button>
                <button @click="openMove(r.product, 'opname')" class="btn-ghost py-0.5 px-2 text-[11px]">Opname</button>
                <button @click="openPrice(r.product)" class="btn-ghost py-0.5 px-2 text-[11px]">Harga</button>
                <button @click="drawerProd = r.product; drawerTab = 'ledger'" class="btn-primary py-0.5 px-2 text-[11px]">Jejak</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Stock Move Modal -->
    <div v-if="moveModal" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="moveModal = null">
      <div class="panel max-w-sm w-full p-4 space-y-3">
        <div>
          <h3 class="text-sm font-bold">{{ moveModal.kind === 'masuk' ? 'Restock Masuk' : 'Koreksi Opname' }}</h3>
          <div class="font-mono text-xs text-muted">{{ moveModal.product.kode }} {{ moveModal.product.nama }}</div>
        </div>
        <div v-if="moveModal.kind === 'opname'" class="grid grid-cols-2 border border-line rounded-[4px] overflow-hidden">
          <button @click="moveModal.direction = 'plus'" class="py-1.5 text-xs font-semibold" :class="moveModal.direction === 'plus' ? 'bg-apotek text-white' : 'bg-white text-muted'">Tambah (+)</button>
          <button @click="moveModal.direction = 'minus'" class="py-1.5 text-xs font-semibold border-l border-line" :class="moveModal.direction === 'minus' ? 'bg-danger text-white' : 'bg-white text-muted'">Kurang (−)</button>
        </div>
        <div><label class="label">Qty</label><input v-model.number="moveModal.qty" type="number" min="1" class="field font-mono" /></div>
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

    <!-- New Product Modal -->
    <div v-if="newProdModal" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="newProdModal = null">
      <div class="panel max-w-sm w-full p-4 space-y-2.5">
        <h3 class="text-sm font-bold">Barang Baru</h3>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="label">Kode</label><input v-model="newProdModal.kode" class="field font-mono text-xs" /></div>
          <div><label class="label">Stok Awal</label><input v-model.number="newProdModal.stokAwal" type="number" min="0" class="field font-mono text-xs" /></div>
        </div>
        <div><label class="label">Nama</label><input v-model="newProdModal.nama" class="field text-xs" /></div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="label">Sediaan</label><select v-model="newProdModal.sediaan" class="field text-xs"><option>STRIP</option><option>SIRUP</option><option>CREAM</option><option>SALEP</option><option>PIECES</option><option>BOTOL</option></select></div>
          <div><label class="label">Satuan</label><select v-model="newProdModal.satuan" class="field text-xs"><option>BOX</option><option>BOTOL</option><option>TUBE</option><option>BUNGKUS</option><option>STRIP</option><option>PIECES</option></select></div>
        </div>
        <div><label class="label">Harga Jual (Rp)</label><input v-model.number="newProdModal.hargaJual" type="number" min="0" step="500" class="field font-mono text-xs" /></div>
        <div class="flex justify-end gap-2 pt-1">
          <button @click="newProdModal = null" class="btn-ghost">Batal</button>
          <button @click="saveNewProd" class="btn-primary">Simpan</button>
        </div>
      </div>
    </div>

    <!-- Product Ledger & Price Drawer -->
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
          <button @click="drawerTab = 'ledger'" class="py-2 text-xs font-semibold border-b-2" :class="drawerTab === 'ledger' ? 'border-apotek text-apotek' : 'border-transparent text-muted'">Kartu Stok ({{ store.getProductLedger(drawerProd.id).length }})</button>
          <button @click="drawerTab = 'price'" class="py-2 text-xs font-semibold border-b-2" :class="drawerTab === 'price' ? 'border-apotek text-apotek' : 'border-transparent text-muted'">Riwayat Harga ({{ store.getProductPriceHistory(drawerProd.id).length }})</button>
        </div>
        <div class="flex-1 overflow-y-auto p-3 space-y-2">
          <template v-if="drawerTab === 'ledger'">
            <div v-for="e in store.getProductLedger(drawerProd.id)" :key="e.id" class="border border-line rounded-[4px] p-2.5 flex justify-between gap-3" :class="store.isEntryReversed(e.id) ? 'bg-paper opacity-70' : ''">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-semibold uppercase">
                  <span :class="e.qtyDelta >= 0 ? 'text-apotek' : 'text-danger'">{{ ledgerLabel(e.tipe) }}</span>
                  <span v-if="store.isEntryReversed(e.id)" class="text-muted">[REVERSED]</span>
                </div>
                <div class="text-xs font-medium mt-0.5">{{ e.labelSumber }}</div>
                <div v-if="e.catatan" class="text-[11px] text-muted">{{ e.catatan }}</div>
                <div class="font-mono text-[10px] text-muted mt-0.5">{{ formatDateTime(e.dibuatPada) }} · {{ e.dibuatOleh }}</div>
              </div>
              <div class="text-right shrink-0">
                <div class="font-mono text-sm font-bold tabular-nums" :class="e.qtyDelta >= 0 ? 'text-apotek' : 'text-danger'">{{ e.qtyDelta >= 0 ? '+' : '' }}{{ e.qtyDelta }}</div>
                <button v-if="['masuk','opname_plus','opname_minus'].includes(e.tipe) && !store.isEntryReversed(e.id)" @click="revLedgerEntry = e" class="text-[10px] font-semibold text-danger hover:underline">Reverse</button>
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
              <div class="font-mono text-[10px] text-muted">{{ ph.diubahOleh }} · {{ formatDateTime(ph.diubahPada) }}</div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Reverse Ledger Entry Modal -->
    <div v-if="revLedgerEntry" class="fixed inset-0 z-[60] bg-ink/40 flex items-center justify-center p-4" @click.self="revLedgerEntry = null">
      <div class="panel max-w-sm w-full p-4 space-y-3">
        <h3 class="text-sm font-bold">Reverse mutasi {{ revLedgerEntry.qtyDelta >= 0 ? '+' : '' }}{{ revLedgerEntry.qtyDelta }}</h3>
        <div><label class="label">Alasan (Wajib)</label><textarea v-model="revReason" rows="2" class="field text-xs"></textarea></div>
        <div class="flex justify-end gap-2">
          <button @click="revLedgerEntry = null" class="btn-ghost">Batal</button>
          <button @click="confirmLedgerReverse" class="btn-danger-solid">Konfirmasi</button>
        </div>
      </div>
    </div>
  </div>
</template>
