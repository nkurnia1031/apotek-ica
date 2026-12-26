<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useApotekStore } from '@/stores/apotek'
import { formatRp } from '@/utils/format'
import { getExpiryStatus } from '@/constants/domain'
import { getFallbackProductSvg, handleProductImgError } from '@/utils/image'
import IconSvg from './IconSvg.vue'

const store = useApotekStore()
const router = useRouter()

const showLowStockConfirm = ref(false)
const customResep = ref({ nama: '', hargaSatuan: 35000, qty: 1, simpanPreset: true })

function needsBatchPicker(it) {
  if (it.tipe !== 'produk') return false
  const batches = store.getProductBatches(it.productId)
  if (batches.length > 1) return true
  const ed = it.komponen?.[0]?.expiredDate
  if (!ed) return false
  const st = getExpiryStatus(ed, store.activeDate)
  return st.status === 'expired' || st.status === 'near'
}

function onImgError(e, item) {
  handleProductImgError(e, item)
}

function submitCustomResep() {
  const ok = store.addToCartCustomResep(customResep.value)
  if (!ok) return
  customResep.value = { nama: '', hargaSatuan: 35000, qty: 1, simpanPreset: true }
  store.showCustomResepModal = false
}

function handleSaveSale() {
  if (!store.cart.length) return
  if (store.cartExpiredWarnings.length) {
    return store.notify('Ada obat dengan batch EXPIRED. Pilih batch ED lain dulu.', 'error')
  }
  if (store.cartStockWarnings.length) {
    if (store.blockOnLowStock) {
      return store.notify('Diblokir: stok kurang. Matikan opsi blokir jika ingin lanjut.', 'error')
    }
    showLowStockConfirm.value = true
    return
  }
  store.commitCartSale()
}

function confirmLowStockSale() {
  showLowStockConfirm.value = false
  store.commitCartSale()
}

function goToKasirCatalog() {
  store.closeCartDrawer()
  if (router.currentRoute.value.path !== '/kasir') {
    router.push('/kasir')
  }
}

function onKeyDown(e) {
  if (e.key !== 'Escape') return
  if (showLowStockConfirm.value) {
    showLowStockConfirm.value = false
  } else if (store.showCustomResepModal) {
    store.showCustomResepModal = false
  } else if (store.cartDrawerOpen) {
    store.closeCartDrawer()
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown))
onUnmounted(() => window.removeEventListener('keydown', onKeyDown))
</script>

<template>
  <!-- Slide-Over Global Cart Drawer -->
  <div
    v-if="store.cartDrawerOpen"
    class="fixed inset-0 z-50 bg-ink/40 flex justify-end"
    role="dialog"
    aria-modal="true"
    aria-label="Keranjang Transaksi"
    @click.self="store.closeCartDrawer()"
  >
    <div class="bg-surface border-l border-line w-full max-w-md h-full flex flex-col">
      <!-- Drawer Header -->
      <div class="px-4 py-3 border-b border-line bg-paper/70 flex items-center justify-between gap-2 shrink-0">
        <div class="flex items-center gap-2 min-w-0">
          <IconSvg name="cart" cls="w-4 h-4 text-apotek shrink-0" />
          <h2 class="text-sm font-bold tracking-tight truncate">Keranjang Kasir</h2>
          <span class="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-[4px] bg-apotek-soft text-apotek border border-apotek/25 tabular-nums">
            {{ store.cartCount }} item
          </span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            @click="store.showCustomResepModal = true"
            class="btn-ghost px-2 py-1 text-[11px] text-racik border-racik/30 hover:bg-racik-soft"
            title="Tambah Resep Custom"
          >+ Resep</button>
          <button
            v-if="store.cart.length"
            type="button"
            @click="store.resetCart()"
            class="btn-danger px-2 py-1 text-[11px]"
          >{{ store.editSaleId ? 'Batal Edit' : 'Kosongkan' }}</button>
          <button
            type="button"
            @click="store.closeCartDrawer()"
            class="btn-ghost min-h-[44px] min-w-[44px] px-2 text-base leading-none"
            aria-label="Tutup keranjang"
          >×</button>
        </div>
      </div>

      <!-- Edit Sale Mode Banner -->
      <div v-if="store.editSaleId" class="px-4 py-2 bg-warn-soft border-b border-warn/30 text-xs text-warn flex items-center justify-between gap-2 shrink-0">
        <span><strong>Mode Edit {{ store.editSaleId }}</strong>: nota lama otomatis di-reverse saat simpan.</span>
      </div>

      <!-- Cart Items Body -->
      <div class="flex-1 overflow-y-auto p-3 space-y-2.5">
        <div v-if="!store.cart.length" class="py-10 px-4 text-center border border-dashed border-line rounded-[6px] bg-paper/40 space-y-3">
          <div class="w-10 h-10 mx-auto rounded-[6px] bg-paper border border-line flex items-center justify-center text-muted">
            <IconSvg name="cart" cls="w-5 h-5" />
          </div>
          <div class="space-y-1">
            <p class="text-sm font-semibold text-ink">Keranjang masih kosong</p>
            <p class="text-xs text-muted">Pilih obat dari katalog atau tambahkan resep langsung dari sini.</p>
          </div>
          <div class="flex items-center justify-center gap-2">
            <button type="button" @click="goToKasirCatalog" class="btn-primary py-2">Pilih di Katalog</button>
            <button type="button" @click="store.showCustomResepModal = true" class="btn-ghost py-2">+ Resep Lain</button>
          </div>
        </div>

        <div
          v-for="(it, idx) in store.cart"
          :key="it.key"
          class="border border-line rounded-[6px] bg-white p-2.5 space-y-2"
        >
          <div class="flex items-start gap-2.5">
            <!-- Thumbnail or Resep Badge -->
            <img
              v-if="it.tipe === 'produk'"
              :src="it.foto || getFallbackProductSvg(it.sediaan, it.kode)"
              :alt="it.nama"
              width="44"
              height="44"
              class="w-11 h-11 rounded-[4px] object-cover border border-line bg-paper shrink-0"
              @error="onImgError($event, it)"
            />
            <div
              v-else
              class="w-11 h-11 rounded-[4px] bg-racik-soft border border-racik/30 text-racik flex flex-col items-center justify-center shrink-0"
            >
              <IconSvg name="resep" cls="w-4 h-4" />
              <span class="font-mono text-[8px] font-bold uppercase mt-0.5">RESEP</span>
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-bold text-ink leading-snug break-words">{{ it.nama }}</div>
                  <div class="font-mono text-[11px] text-muted tabular-nums">
                    <span v-if="it.tipe === 'produk'">{{ formatRp(it.hargaSatuan) }} / unit</span>
                    <span v-else class="text-racik">Resep tanpa potong stok</span>
                  </div>
                </div>
                <button
                  type="button"
                  @click="store.removeCartItem(idx)"
                  class="text-muted hover:text-danger min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] inline-flex items-center justify-center rounded-[4px] shrink-0"
                  :aria-label="`Hapus ${it.nama}`"
                  title="Hapus item"
                >
                  <IconSvg name="trash" cls="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <!-- Inline Price Edit for Resep -->
          <div v-if="it.tipe === 'racikan'" class="flex items-center justify-between gap-2 bg-paper/60 border border-line/70 rounded-[4px] px-2 py-1.5">
            <label :for="`price-${it.key}`" class="font-mono text-[10px] font-semibold uppercase text-muted">Harga Satuan (Rp)</label>
            <input
              :id="`price-${it.key}`"
              type="number"
              min="0"
              step="500"
              :value="it.hargaSatuan"
              @input="store.setCartItemPrice(idx, $event.target.value)"
              class="field w-28 py-0.5 px-2 text-right font-mono text-xs tabular-nums"
            />
          </div>

          <!-- FEFO Batch ED Picker / Info for Produk -->
          <div v-if="it.tipe === 'produk'" class="flex items-center justify-between gap-2 bg-paper/60 border border-line/70 rounded-[4px] px-2 py-1">
            <label :for="`batch-${it.key}`" class="font-mono text-[10px] font-semibold uppercase text-muted">Batch ED</label>
            <select
              v-if="needsBatchPicker(it)"
              :id="`batch-${it.key}`"
              :value="it.komponen[0]?.expiredDate || ''"
              @change="store.setCartItemBatch(idx, $event.target.value)"
              class="field w-auto max-w-[210px] py-0.5 px-1.5 font-mono text-[11px]"
            >
              <option v-for="b in store.getProductBatches(it.productId)" :key="b.expiredDate || 'none'" :value="b.expiredDate">
                {{ b.expiredDate || 'Tanpa ED' }} (sisa {{ b.qty }}){{ b.status === 'expired' ? ' [EXP]' : b.status === 'near' ? ` [${b.daysLeft}h]` : '' }}
              </option>
            </select>
            <span v-else class="font-mono text-[11px] text-apotek font-semibold">
              {{ it.komponen[0]?.expiredDate ? `FEFO ${it.komponen[0].expiredDate}` : 'Tanpa ED' }}
            </span>
          </div>

          <!-- Qty Stepper + Direct Input + Line Subtotal -->
          <div class="flex items-center justify-between gap-2 pt-0.5">
            <div class="inline-flex items-center border border-line rounded-[4px] overflow-hidden bg-white">
              <button
                type="button"
                @click="store.stepCartQty(idx, -1)"
                class="w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center text-sm font-bold text-ink hover:bg-paper"
                :aria-label="`Kurangi qty ${it.nama}`"
              >−</button>
              <input
                type="number"
                min="1"
                :value="it.qty"
                @change="store.setCartQty(idx, $event.target.value)"
                class="w-12 h-11 sm:h-9 text-center font-mono text-xs font-bold border-x border-line bg-white focus:outline-none tabular-nums"
                :aria-label="`Qty ${it.nama}`"
              />
              <button
                type="button"
                @click="store.stepCartQty(idx, 1)"
                class="w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center text-sm font-bold text-ink hover:bg-paper"
                :aria-label="`Tambah qty ${it.nama}`"
              >+</button>
            </div>
            <div class="font-mono text-sm font-bold text-ink tabular-nums">
              {{ formatRp(it.hargaSatuan * it.qty) }}
            </div>
          </div>
        </div>

        <!-- Warnings -->
        <div v-if="store.cartExpiredWarnings.length" class="p-2.5 rounded-[4px] bg-danger-soft border border-danger/40 text-xs text-danger space-y-0.5">
          <div class="font-bold">Diblokir: batch EXPIRED terpilih</div>
          <div>{{ store.cartExpiredWarnings.join(', ') }}. Pilih batch ED lain dulu.</div>
        </div>

        <div v-if="store.cartStockWarnings.length" class="p-2.5 rounded-[4px] bg-warn-soft border border-warn/40 text-xs text-warn space-y-0.5">
          <div class="font-bold">Peringatan stok kurang:</div>
          <div v-for="w in store.cartStockWarnings" :key="w.nama" class="font-mono text-[11px]">
            {{ w.nama }}: butuh {{ w.butuh }}, sisa {{ w.sisa }}
          </div>
        </div>
      </div>

      <!-- Checkout Footer -->
      <div class="p-3.5 border-t border-line bg-paper/70 space-y-2.5 shrink-0">
        <!-- Payment Method & Diskon Toggle -->
        <div class="grid grid-cols-2 gap-2">
          <div class="inline-flex border border-line rounded-[4px] overflow-hidden bg-white">
            <button
              type="button"
              @click="store.paymentMethod = 'cash'"
              class="flex-1 py-1.5 text-xs font-semibold"
              :class="store.paymentMethod === 'cash' ? 'bg-apotek text-white' : 'text-muted hover:text-ink'"
            >Cash</button>
            <button
              type="button"
              @click="store.paymentMethod = 'transfer'"
              class="flex-1 py-1.5 text-xs font-semibold border-l border-line"
              :class="store.paymentMethod === 'transfer' ? 'bg-transfer text-white' : 'text-muted hover:text-ink'"
            >Transfer</button>
          </div>
          <button
            type="button"
            @click="store.showDiskon ? store.clearCartDiskon() : (store.showDiskon = true)"
            class="btn-ghost py-1.5 text-xs"
          >{{ store.showDiskon ? 'Hapus Diskon' : '+ Tambah Diskon' }}</button>
        </div>

        <!-- Diskon Input Row -->
        <div v-if="store.showDiskon" class="flex items-center gap-1.5 bg-white border border-line rounded-[4px] p-1.5">
          <div class="inline-flex border border-line rounded-[4px] overflow-hidden shrink-0">
            <button
              type="button"
              @click="store.diskonTipe = 'rp'"
              class="px-2 py-1 text-[11px] font-mono font-bold"
              :class="store.diskonTipe === 'rp' ? 'bg-ink text-paper' : 'bg-white text-muted'"
            >Rp</button>
            <button
              type="button"
              @click="store.diskonTipe = 'pct'"
              class="px-2 py-1 text-[11px] font-mono font-bold border-l border-line"
              :class="store.diskonTipe === 'pct' ? 'bg-ink text-paper' : 'bg-white text-muted'"
            >%</button>
          </div>
          <input
            v-model.number="store.diskonNilai"
            type="number"
            min="0"
            :max="store.diskonTipe === 'pct' ? 100 : undefined"
            class="field py-1 text-xs font-mono tabular-nums"
            :placeholder="store.diskonTipe === 'pct' ? 'Diskon %' : 'Nominal diskon (Rp)'"
            aria-label="Nilai Diskon"
          />
        </div>

        <!-- Totals -->
        <div class="space-y-1 text-xs">
          <div v-if="store.cartDiskonNominal > 0" class="flex justify-between text-muted font-mono tabular-nums">
            <span>Subtotal</span>
            <span>{{ formatRp(store.cartSubtotal) }}</span>
          </div>
          <div v-if="store.cartDiskonNominal > 0" class="flex justify-between text-danger font-mono tabular-nums">
            <span>Diskon {{ store.diskonTipe === 'pct' ? `(${store.diskonNilai}%)` : '' }}</span>
            <span>-{{ formatRp(store.cartDiskonNominal) }}</span>
          </div>
          <div class="flex items-baseline justify-between pt-0.5">
            <span class="font-mono text-[11px] font-semibold uppercase text-muted">Total Bayar</span>
            <span class="font-mono text-xl font-bold text-ink tabular-nums">{{ formatRp(store.cartTotal) }}</span>
          </div>
        </div>

        <label class="flex items-center gap-2 text-[11px] text-muted cursor-pointer">
          <input v-model="store.blockOnLowStock" type="checkbox" />
          <span>Blokir simpan jika stok obat kurang</span>
        </label>

        <button
          type="button"
          @click="handleSaveSale"
          :disabled="!store.cart.length || store.cartExpiredWarnings.length > 0"
          class="btn-primary w-full py-2.5 text-sm font-bold"
        >
          {{ store.editSaleId ? 'Simpan Perubahan Nota' : 'Simpan Transaksi' }}
        </button>
      </div>
    </div>
  </div>

  <!-- Custom Resep Modal (accessible from Kasir catalog OR inside CartDrawer) -->
  <div
    v-if="store.showCustomResepModal"
    class="fixed inset-0 z-[60] bg-ink/40 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-label="Tambah Resep Lain"
    @click.self="store.showCustomResepModal = false"
  >
    <div class="panel max-w-md w-full p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-bold">+ Resep / Racikan Custom</h3>
        <button type="button" @click="store.showCustomResepModal = false" class="btn-ghost px-2 py-0.5" aria-label="Tutup modal resep">×</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div class="sm:col-span-2">
          <label for="custom-resep-nama" class="label">Nama Resep</label>
          <input id="custom-resep-nama" v-model="customResep.nama" class="field text-xs" placeholder="mis. R Batuk Anak" />
        </div>
        <div>
          <label for="custom-resep-qty" class="label">Qty</label>
          <input id="custom-resep-qty" v-model.number="customResep.qty" type="number" min="1" class="field font-mono text-xs" />
        </div>
      </div>
      <div>
        <label for="custom-resep-harga" class="label">Harga Satuan (Rp)</label>
        <input id="custom-resep-harga" v-model.number="customResep.hargaSatuan" type="number" min="500" step="500" class="field font-mono text-xs" />
      </div>
      <label class="flex items-center gap-2 text-xs text-apotek font-medium cursor-pointer bg-apotek-soft/70 border border-apotek/25 rounded-[4px] p-2">
        <input v-model="customResep.simpanPreset" type="checkbox" />
        <span>Simpan ke daftar resep (agar besok tinggal 1 klik)</span>
      </label>
      <div class="flex justify-end gap-2 pt-1">
        <button type="button" @click="store.showCustomResepModal = false" class="btn-ghost">Batal</button>
        <button type="button" @click="submitCustomResep" class="btn-primary">Masukkan Keranjang</button>
      </div>
    </div>
  </div>

  <!-- Low Stock Confirm Modal -->
  <div
    v-if="showLowStockConfirm"
    class="fixed inset-0 z-[60] bg-ink/40 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-label="Konfirmasi Stok Kurang"
    @click.self="showLowStockConfirm = false"
  >
    <div class="panel max-w-sm w-full p-4 space-y-3">
      <h3 class="text-sm font-bold text-warn">Stok tidak cukup, tetap simpan?</h3>
      <div class="space-y-1 text-xs font-mono bg-warn-soft/60 border border-warn/30 rounded-[4px] p-2">
        <div v-for="w in store.cartStockWarnings" :key="w.nama">
          {{ w.nama }}: butuh {{ w.butuh }}, sisa {{ w.sisa }}
        </div>
      </div>
      <p class="text-xs text-muted">Stok akan tercatat minus di kartu stok dan bisa dikoreksi saat nota supplier masuk.</p>
      <div class="flex justify-end gap-2">
        <button type="button" @click="showLowStockConfirm = false" class="btn-ghost">Batal</button>
        <button type="button" @click="confirmLowStockSale" class="btn-primary">Tetap Simpan</button>
      </div>
    </div>
  </div>
</template>
