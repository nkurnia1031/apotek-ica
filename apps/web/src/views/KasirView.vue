<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, formatDateTime } from '@/utils/format'
import { getFallbackProductSvg, handleProductImgError } from '@/utils/image'
import { getCatalogPageSize, paginateItems } from '@/utils/pagination'
import ReverseModal from '@/components/ReverseModal.vue'
import IconSvg from '@/components/IconSvg.vue'
import CatalogPagination from '@/components/CatalogPagination.vue'

const store = useApotekStore()

const search = ref('')
const filterScope = ref('all') // 'all' | 'resep' | 'obat'
const exportingExcel = ref(false)
const detailSale = ref(null)
const reverseTarget = ref(null)

const searchQuery = computed(() => search.value.trim().toLowerCase())

const filteredResep = computed(() => {
  const q = searchQuery.value
  return q
    ? store.activeRacikanTemplates.filter(t => t.nama.toLowerCase().includes(q))
    : store.activeRacikanTemplates
})

const filteredProducts = computed(() => {
  const q = searchQuery.value
  return q
    ? store.activeProducts.filter(p =>
      p.nama.toLowerCase().includes(q) ||
      p.kode.toLowerCase().includes(q) ||
      (p.sediaan || '').toLowerCase().includes(q)
    )
    : store.activeProducts
})

const showResepSection = computed(() => {
  if (filterScope.value === 'obat') return false
  if (searchQuery.value && !filteredResep.value.length) return false
  return true
})

const showObatSection = computed(() => {
  if (filterScope.value === 'resep') return false
  if (searchQuery.value && !filteredProducts.value.length) return false
  return true
})

const noSearchMatches = computed(() =>
  Boolean(searchQuery.value) && !showResepSection.value && !showObatSection.value
)

const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1280)
const resepPage = ref(1)
const obatPage = ref(1)

const resepPagination = computed(() =>
  paginateItems(filteredResep.value, resepPage.value, getCatalogPageSize(viewportWidth.value, 'resep'))
)

const obatPagination = computed(() =>
  paginateItems(filteredProducts.value, obatPage.value, getCatalogPageSize(viewportWidth.value, 'obat'))
)

watch([searchQuery, filterScope], () => {
  resepPage.value = 1
  obatPage.value = 1
})

watch(() => resepPagination.value.totalPages, (total) => {
  if (resepPage.value > total) resepPage.value = total
})

watch(() => obatPagination.value.totalPages, (total) => {
  if (obatPage.value > total) obatPage.value = total
})

function onResize() {
  viewportWidth.value = window.innerWidth
}

function getResepCartQty(templateId) {
  return store.cart
    .filter(it => it.tipe === 'racikan' && it.racikanTemplateId === templateId)
    .reduce((s, it) => s + (Number(it.qty) || 0), 0)
}

function onImgError(e, p) {
  handleProductImgError(e, p)
}

function onKeydown(e) {
  if (e.key === 'Escape' && detailSale.value) {
    detailSale.value = null
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
})

function startEditFromTable(sale) {
  detailSale.value = null
  store.startEditSale(sale)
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
    <!-- Unified Search & Scope Filter Bar (No Tab Switching) -->
    <div class="panel p-3 space-y-2.5">
      <div class="flex flex-col sm:flex-row sm:items-center gap-2">
        <div class="relative flex-1 min-w-0">
          <IconSvg name="search" cls="w-4 h-4 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="search"
            type="search"
            placeholder="Cari obat, kode SKU, atau nama resep..."
            aria-label="Cari obat atau resep"
            class="field pl-8 pr-8 py-2 text-sm"
          />
          <button
            v-if="search"
            type="button"
            @click="search = ''"
            class="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink px-1.5 py-0.5 text-sm font-bold"
            aria-label="Hapus pencarian"
          >×</button>
        </div>

        <div class="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
          <div class="inline-flex border border-line rounded-[4px] overflow-hidden bg-white" role="group" aria-label="Filter tampilan katalog">
            <button
              type="button"
              @click="filterScope = 'all'"
              class="px-2.5 py-1.5 text-xs font-semibold"
              :class="filterScope === 'all' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'"
            >Semua</button>
            <button
              type="button"
              @click="filterScope = 'resep'"
              class="px-2.5 py-1.5 text-xs font-semibold border-l border-line"
              :class="filterScope === 'resep' ? 'bg-racik text-white' : 'text-muted hover:text-ink'"
            >Resep ({{ filteredResep.length }})</button>
            <button
              type="button"
              @click="filterScope = 'obat'"
              class="px-2.5 py-1.5 text-xs font-semibold border-l border-line"
              :class="filterScope === 'obat' ? 'bg-apotek text-white' : 'text-muted hover:text-ink'"
            >Obat ({{ filteredProducts.length }})</button>
          </div>

          <button
            type="button"
            @click="store.showCustomResepModal = true"
            class="btn-ghost py-1.5 text-racik border-racik/35 hover:bg-racik-soft whitespace-nowrap"
          >+ Resep Lain</button>
        </div>
      </div>
    </div>

    <!-- Unified Empty Search State -->
    <div v-if="noSearchMatches" class="panel p-8 text-center space-y-3">
      <p class="text-sm font-semibold text-ink">Tidak ditemukan obat atau resep untuk "{{ search }}"</p>
      <p class="text-xs text-muted">Coba kata kunci lain atau tambahkan sebagai resep custom.</p>
      <div class="flex items-center justify-center gap-2">
        <button type="button" @click="search = ''; filterScope = 'all'" class="btn-ghost">Reset Pencarian</button>
        <button type="button" @click="store.showCustomResepModal = true" class="btn-primary">+ Resep Lain</button>
      </div>
    </div>

    <!-- SECTION 1: RESEP / RACIKAN (Visually Separate, Always Visible on Same Screen) -->
    <section v-if="showResepSection" class="panel overflow-hidden border-racik/30" aria-labelledby="heading-resep">
      <div class="px-3.5 py-2.5 bg-racik-soft/60 border-b border-racik/20 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-6 h-6 rounded-[4px] bg-racik text-white flex items-center justify-center shrink-0">
            <IconSvg name="resep" cls="w-3.5 h-3.5" />
          </span>
          <div class="min-w-0">
            <h2 id="heading-resep" class="text-xs sm:text-sm font-bold text-ink leading-tight">Resep / Racikan</h2>
            <p class="text-[11px] text-muted leading-tight">1 klik masuk keranjang, tanpa potong stok obat</p>
          </div>
        </div>
        <button
          type="button"
          @click="store.showCustomResepModal = true"
          class="text-xs font-semibold text-racik hover:underline"
        >+ Resep Custom</button>
      </div>

      <div class="p-3">
        <div v-if="!filteredResep.length" class="py-4 text-center text-xs text-muted">
          Belum ada preset resep aktif. Klik "+ Resep Custom" untuk menambah.
        </div>
        <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          <button
            v-for="t in resepPagination.items"
            :key="t.id"
            type="button"
            @click="store.addToCartRacikanPreset(t)"
            class="group relative text-left p-2.5 rounded-[4px] border bg-white hover:border-racik hover:bg-racik-soft/30 transition-colors flex flex-col justify-between gap-1.5 min-h-[72px]"
            :class="getResepCartQty(t.id) > 0 ? 'border-racik bg-racik-soft/25' : 'border-line'"
          >
            <div class="flex items-start justify-between gap-1.5">
              <span class="text-xs sm:text-sm font-bold text-ink leading-snug">{{ t.nama }}</span>
              <span
                v-if="getResepCartQty(t.id) > 0"
                class="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[4px] bg-racik text-white tabular-nums shrink-0"
              >{{ getResepCartQty(t.id) }}x</span>
              <span
                v-else
                class="font-mono text-xs font-bold text-racik px-1.5 py-0.5 rounded-[4px] bg-racik-soft shrink-0 group-hover:bg-racik group-hover:text-white transition-colors"
              >+</span>
            </div>
            <div class="font-mono text-xs font-bold text-apotek tabular-nums">{{ formatRp(t.hargaDefault) }}</div>
          </button>
        </div>

        <CatalogPagination
          :pagination="resepPagination"
          item-label="resep"
          aria-label="Pagination Resep / Racikan"
          variant="racik"
          @update:page="resepPage = $event"
        />
      </div>
    </section>

    <!-- SECTION 2: KATALOG OBAT & PRODUK (E-Commerce Photo Card Grid) -->
    <section v-if="showObatSection" class="panel overflow-hidden" aria-labelledby="heading-obat">
      <div class="px-3.5 py-2.5 bg-paper/70 border-b border-line flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-6 h-6 rounded-[4px] bg-apotek text-white flex items-center justify-center shrink-0">
            <IconSvg name="stok" cls="w-3.5 h-3.5" />
          </span>
          <div class="min-w-0">
            <h2 id="heading-obat" class="text-xs sm:text-sm font-bold text-ink leading-tight">
              Katalog Obat &amp; Produk
              <span class="font-mono text-[11px] font-normal text-muted ml-1">({{ filteredProducts.length }})</span>
            </h2>
            <p class="text-[11px] text-muted leading-tight">Auto-FEFO otomatis pilih batch expired terdekat</p>
          </div>
        </div>
        <button
          v-if="store.cartCount > 0"
          type="button"
          @click="store.openCartDrawer()"
          class="btn-primary py-1 px-2.5 text-xs"
        >
          <IconSvg name="cart" cls="w-3.5 h-3.5" />
          <span>Buka Keranjang ({{ store.cartCount }})</span>
        </button>
      </div>

      <div class="p-3">
        <div v-if="!filteredProducts.length" class="py-6 text-center text-xs text-muted">
          Tidak ada obat yang cocok.
        </div>

        <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3">
          <article
            v-for="p in obatPagination.items"
            :key="p.id"
            class="border rounded-[6px] bg-white overflow-hidden flex flex-col justify-between transition-colors"
            :class="store.getProductCartQty(p.id) > 0 ? 'border-apotek ring-1 ring-apotek/20' : 'border-line hover:border-line-strong'"
          >
            <!-- Product Photo -->
            <div class="relative aspect-square w-full bg-paper border-b border-line overflow-hidden">
              <img
                :src="p.foto || getFallbackProductSvg(p.sediaan, p.kode)"
                :alt="p.nama"
                width="240"
                height="240"
                loading="lazy"
                class="w-full h-full object-cover"
                @error="onImgError($event, p)"
              />
              <span class="absolute top-1.5 left-1.5 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[4px] bg-ink/85 text-paper">
                {{ p.kode }}
              </span>
              <span
                class="absolute top-1.5 right-1.5 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[4px] border tabular-nums"
                :class="store.getProductStock(p.id) <= 0
                  ? 'bg-danger text-white border-danger'
                  : store.getProductStock(p.id) <= p.stokMin
                    ? 'bg-warn text-white border-warn'
                    : 'bg-surface/95 text-apotek border-apotek/30'"
              >Stok {{ store.getProductStock(p.id) }}</span>
            </div>

            <!-- Card Details -->
            <div class="p-2.5 flex-1 flex flex-col justify-between gap-2">
              <div class="space-y-1">
                <h3 class="text-xs sm:text-[13px] font-bold text-ink leading-snug line-clamp-2">{{ p.nama }}</h3>
                <div class="flex flex-wrap items-center gap-1 font-mono text-[10px] text-muted">
                  <span>{{ p.sediaan }}/{{ p.satuan }}</span>
                  <template v-if="store.getNearestExpiry(p.id)">
                    <span>·</span>
                    <span
                      :class="store.getNearestExpiry(p.id).status === 'expired'
                        ? 'text-danger font-bold'
                        : store.getNearestExpiry(p.id).status === 'near'
                          ? 'text-warn font-semibold'
                          : 'text-muted'"
                    >ED {{ store.getNearestExpiry(p.id).expiredDate }}</span>
                  </template>
                </div>
              </div>

              <div class="space-y-2 pt-1">
                <div class="font-mono text-sm font-bold text-ink tabular-nums">{{ formatRp(p.hargaJual) }}</div>

                <!-- Add Button or Inline Qty Stepper -->
                <div v-if="store.getProductCartQty(p.id) > 0" class="grid grid-cols-3 border border-apotek rounded-[4px] overflow-hidden bg-apotek-soft/40">
                  <button
                    type="button"
                    @click="store.decrementCartProduct(p.id)"
                    class="min-h-[44px] sm:min-h-[36px] text-sm font-bold text-apotek hover:bg-apotek hover:text-white transition-colors"
                    :aria-label="`Kurangi ${p.nama}`"
                  >−</button>
                  <button
                    type="button"
                    @click="store.openCartDrawer()"
                    class="min-h-[44px] sm:min-h-[36px] text-center font-mono text-xs font-bold text-apotek border-x border-apotek/30 tabular-nums hover:bg-apotek-soft"
                    :aria-label="`Lihat ${p.nama} di keranjang`"
                    title="Buka keranjang"
                  >{{ store.getProductCartQty(p.id) }}</button>
                  <button
                    type="button"
                    @click="store.addToCartProduct(p)"
                    class="min-h-[44px] sm:min-h-[36px] text-sm font-bold text-apotek hover:bg-apotek hover:text-white transition-colors"
                    :aria-label="`Tambah ${p.nama}`"
                  >+</button>
                </div>

                <button
                  v-else
                  type="button"
                  @click="store.addToCartProduct(p)"
                  class="btn-primary w-full min-h-[44px] sm:min-h-[36px] text-xs"
                >+ Keranjang</button>
              </div>
            </div>
          </article>
        </div>

        <CatalogPagination
          :pagination="obatPagination"
          item-label="obat"
          aria-label="Pagination Katalog Obat & Produk"
          variant="apotek"
          @update:page="obatPage = $event"
        />
      </div>
    </section>

    <!-- Penjualan Hari Ini -->
    <section class="panel overflow-hidden" aria-labelledby="heading-penjualan">
      <div class="px-3.5 py-2.5 border-b border-line bg-paper/60 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="heading-penjualan" class="text-xs sm:text-sm font-bold">Penjualan Tanggal {{ store.activeDate }}</h2>
          <p class="font-mono text-[11px] text-muted tabular-nums">
            {{ store.dailySummary.activeSalesCount }} nota aktif · Cash {{ formatRp(store.dailySummary.totalCash) }} · Transfer {{ formatRp(store.dailySummary.totalTransfer) }}
          </p>
        </div>
        <button
          type="button"
          @click="handleExportSalesExcel"
          :disabled="exportingExcel"
          class="btn-primary py-1.5 text-xs"
        >
          <IconSvg name="download" cls="w-3.5 h-3.5" />
          <span>{{ exportingExcel ? 'Menyiapkan...' : 'Export Excel (.xlsx)' }}</span>
        </button>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr>
              <th class="th">ID Nota</th>
              <th class="th">Waktu</th>
              <th class="th">Item</th>
              <th class="th">Bayar</th>
              <th class="th text-right">Total</th>
              <th class="th">Status</th>
              <th class="th text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!store.dailySales.length">
              <td colspan="7" class="td text-center text-xs text-muted py-6">Belum ada transaksi pada tanggal ini.</td>
            </tr>
            <tr
              v-for="s in store.dailySales"
              :key="s.id"
              :class="s.status === 'reversed' ? 'bg-paper/80 opacity-65' : 'hover:bg-paper/40'"
            >
              <td class="td font-mono text-xs font-semibold whitespace-nowrap">{{ s.id }}</td>
              <td class="td font-mono text-xs text-muted whitespace-nowrap">{{ s.waktu }}</td>
              <td class="td text-xs max-w-[260px] truncate">
                {{ s.items.map(i => `${i.nama} (${i.qty})`).join(', ') }}
              </td>
              <td class="td whitespace-nowrap">
                <span
                  class="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-[4px]"
                  :class="s.metode === 'transfer' ? 'bg-transfer-soft text-transfer' : 'bg-apotek-soft text-apotek'"
                >{{ s.metode }}</span>
              </td>
              <td class="td text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                {{ formatRp(s.total) }}
                <span v-if="s.diskonNominal > 0" class="block text-[10px] text-danger font-normal">Disc -{{ formatRp(s.diskonNominal) }}</span>
              </td>
              <td class="td whitespace-nowrap">
                <span
                  class="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-[4px]"
                  :class="s.status === 'reversed' ? 'bg-danger-soft text-danger' : 'bg-apotek-soft text-apotek'"
                >{{ s.status === 'reversed' ? 'BATAL' : 'LUNAS' }}</span>
              </td>
              <td class="td text-right whitespace-nowrap space-x-1">
                <button type="button" @click="detailSale = s" class="btn-ghost min-h-[44px] sm:min-h-[32px] px-2.5 text-[11px]">Detail</button>
                <button v-if="s.status === 'active'" type="button" @click="startEditFromTable(s)" class="btn-ghost min-h-[44px] sm:min-h-[32px] px-2.5 text-[11px]">Edit</button>
                <button v-if="s.status === 'active'" type="button" @click="openReverse(s)" class="btn-danger min-h-[44px] sm:min-h-[32px] px-2.5 text-[11px]">Hapus</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Detail Nota Modal -->
    <div v-if="detailSale" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" @click.self="detailSale = null">
      <div class="panel max-w-md w-full p-4 space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="font-mono text-xs font-bold text-apotek">{{ detailSale.id }}</div>
            <div class="text-xs text-muted">{{ formatDateTime(detailSale.dibuatPada) }} · {{ store.getActorName(detailSale.dibuatOleh) }}</div>
          </div>
          <button type="button" @click="detailSale = null" class="btn-ghost px-2 py-0.5" aria-label="Tutup detail nota">×</button>
        </div>

        <div v-if="detailSale.status === 'reversed'" class="p-2 rounded-[4px] bg-danger-soft border border-danger/30 text-xs text-danger">
          <strong>Dibatalkan (Reverse)</strong> oleh {{ store.getActorName(detailSale.reversedBy) }}. Alasan: {{ detailSale.reversalReason }}
        </div>

        <div class="divide-y divide-line border border-line rounded-[4px]">
          <div v-for="it in detailSale.items" :key="it.id" class="px-3 py-2 flex items-center justify-between gap-2 text-xs">
            <div class="min-w-0">
              <div class="font-semibold">{{ it.nama }} ×{{ it.qty }}</div>
              <div class="font-mono text-[10px] text-muted">
                <span v-if="it.tipe === 'racikan'">Resep / Racikan</span>
                <span v-else>{{ formatRp(it.hargaSatuan) }}/unit{{ it.komponen?.[0]?.expiredDate ? ` · ED ${it.komponen[0].expiredDate}` : '' }}</span>
              </div>
            </div>
            <div class="font-mono font-bold tabular-nums shrink-0">{{ formatRp(it.subtotal) }}</div>
          </div>
        </div>

        <div class="space-y-1 text-xs font-mono border-t border-line pt-2 tabular-nums">
          <div v-if="detailSale.diskonNominal > 0" class="flex justify-between text-muted">
            <span>Subtotal</span><span>{{ formatRp(detailSale.subtotalKotor) }}</span>
          </div>
          <div v-if="detailSale.diskonNominal > 0" class="flex justify-between text-danger">
            <span>Diskon</span><span>-{{ formatRp(detailSale.diskonNominal) }}</span>
          </div>
          <div class="flex justify-between font-bold text-sm">
            <span>Total ({{ detailSale.metode.toUpperCase() }})</span><span>{{ formatRp(detailSale.total) }}</span>
          </div>
        </div>

        <div v-if="detailSale.status === 'active'" class="flex justify-end gap-2 pt-1">
          <button type="button" @click="openReverse(detailSale)" class="btn-danger">Hapus Nota</button>
          <button type="button" @click="startEditFromTable(detailSale)" class="btn-primary">Edit Nota</button>
        </div>
      </div>
    </div>

    <ReverseModal
      :open="Boolean(reverseTarget)"
      :title="reverseTarget ? `Batalkan Nota ${reverseTarget.id}?` : ''"
      description="Konsep reverse: nota lama tetap tercatat sebagai batal, dan stok obat dikembalikan ke batch expired semula."
      placeholder="Salah input / pembeli batal..."
      @close="reverseTarget = null"
      @confirm="confirmReverse"
    />
  </div>
</template>
