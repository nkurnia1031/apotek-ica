<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, formatDateLong } from '@/utils/format'
import IconSvg from './IconSvg.vue'
import CartDrawer from './CartDrawer.vue'

const route = useRoute()
const store = useApotekStore()
const showResetConfirm = ref(false)
const showActorModal = ref(false)
const actorForm = ref({ id: null, nama: '', peran: 'kasir' })

const nav = [
  { to: '/kasir', id: 'kasir', label: 'Kasir', short: 'Kasir' },
  { to: '/stok', id: 'stok', label: 'Stok', short: 'Stok' },
  { to: '/pengeluaran', id: 'pengeluaran', label: 'Keluar', short: 'Keluar' },
  { to: '/laporan', id: 'laporan', label: 'Rekap', short: 'Rekap' },
  { to: '/audit', id: 'audit', label: 'Audit', short: 'Audit' },
  { to: '/tutorial', id: 'tutorial', label: 'Tutorial', short: 'Video' }
]

function doReset() {
  store.resetDemo()
  showResetConfirm.value = false
}

function openActorModal() {
  actorForm.value = { id: null, nama: '', peran: 'kasir' }
  showActorModal.value = true
}

function editActor(a) {
  actorForm.value = { id: a.id, nama: a.nama, peran: a.peran }
}

function saveActor() {
  if (!actorForm.value.nama.trim()) return store.notify('Nama pengguna wajib', 'error')
  if (actorForm.value.id) {
    store.updateActor(actorForm.value.id, actorForm.value)
  } else {
    store.addActor(actorForm.value)
  }
  actorForm.value = { id: null, nama: '', peran: 'kasir' }
}
</script>

<template>
  <div class="min-h-screen flex flex-col md:flex-row bg-paper text-ink overflow-x-hidden">
    <!-- Desktop Rail -->
    <aside class="hidden md:flex md:w-56 md:flex-col md:fixed md:inset-y-0 bg-surface border-r border-line z-30">
      <div class="h-14 px-4 flex items-center gap-2.5 border-b border-line">
        <span class="w-7 h-7 rounded-[4px] bg-apotek text-white font-mono font-bold text-sm flex items-center justify-center">+</span>
        <div class="leading-tight">
          <div class="font-bold text-sm tracking-tight">Aplikasi Apotek</div>
          <div class="font-mono text-[10px] text-muted uppercase">Kas &amp; Stok</div>
        </div>
      </div>

      <nav class="flex-1 py-2">
        <router-link
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex items-center justify-between px-4 py-2.5 text-sm font-medium border-l-2 transition-colors"
          :class="route.path === item.to
            ? 'border-apotek bg-apotek-soft text-apotek font-semibold'
            : 'border-transparent text-muted hover:text-ink hover:bg-paper/80'"
        >
          <span class="flex items-center gap-2.5">
            <IconSvg :name="item.id" />
            <span>{{ item.label }}</span>
          </span>
          <span
            v-if="item.id === 'stok' && store.lowStockCount > 0"
            class="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-warn-soft text-warn border border-warn/30"
          >{{ store.lowStockCount }}</span>
        </router-link>
      </nav>

      <div class="p-3 border-t border-line space-y-2">
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="label mb-0">Pengguna Aktif</label>
            <button @click="openActorModal" class="text-[10px] font-semibold text-apotek hover:underline">Kelola</button>
          </div>
          <select v-model="store.currentActorId" class="field text-xs font-medium py-1.5">
            <option v-for="a in store.activeActors" :key="a.id" :value="a.id">
              {{ a.nama }} ({{ a.peran }})
            </option>
          </select>
        </div>
        <button @click="showResetConfirm = true" class="btn-ghost w-full text-[11px]">
          <IconSvg name="reset" cls="w-3.5 h-3.5" />
          Reset Demo
        </button>
      </div>
    </aside>

    <!-- Main Area -->
    <div class="flex-1 md:pl-56 flex flex-col min-h-screen min-w-0 w-full">
      <!-- Responsive Header (2 compact rows on mobile, 1 row on md+) -->
      <header class="sticky top-0 z-20 bg-surface border-b border-line px-3 md:px-6 py-2 space-y-2 md:space-y-0 md:flex md:items-center md:justify-between md:gap-3">
        <!-- Row 1: Title + Quick Masuk Badge + Reset (mobile) -->
        <div class="flex items-center justify-between gap-2 min-w-0">
          <div class="flex items-center gap-2 min-w-0">
            <span class="md:hidden w-6 h-6 rounded-[4px] bg-apotek text-white font-mono font-bold text-xs flex items-center justify-center shrink-0">+</span>
            <h1 class="text-sm md:text-base font-bold tracking-tight truncate">{{ route.meta.title }}</h1>
            <span class="hidden lg:inline text-xs text-muted font-mono border-l border-line pl-2.5 whitespace-nowrap">
              {{ formatDateLong(store.activeDate) }}
            </span>
          </div>

          <div class="flex items-center gap-1.5 md:hidden shrink-0">
            <router-link
              to="/laporan"
              class="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] border border-apotek/30 bg-apotek-soft text-apotek text-[11px] font-mono font-semibold whitespace-nowrap"
            >
              <span class="tabular-nums">{{ formatRp(store.dailySummary.totalPemasukan) }}</span>
            </router-link>
            <button @click="openActorModal" class="btn-ghost px-2 min-h-[44px] text-[11px]" title="Kelola Pengguna">Staf</button>
            <button @click="showResetConfirm = true" class="btn-ghost px-2.5 min-h-[44px] min-w-[44px]" title="Reset Demo" aria-label="Reset Demo">
              <IconSvg name="reset" cls="w-4 h-4" />
            </button>
            <button
              type="button"
              @click="store.toggleCartDrawer()"
              class="relative inline-flex items-center gap-1.5 px-2.5 min-h-[44px] rounded-[4px] border text-xs font-semibold transition-colors whitespace-nowrap"
              :class="store.cartCount > 0 ? 'bg-apotek text-white border-apotek hover:bg-apotek-hover' : 'bg-white text-ink border-line hover:border-ink'"
              aria-label="Buka Keranjang Kasir"
            >
              <IconSvg name="cart" cls="w-4 h-4 shrink-0" />
              <span
                class="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-[4px] tabular-nums leading-none"
                :class="store.cartCount > 0 ? 'bg-[#B83B0B] text-white' : 'bg-paper text-muted'"
              >{{ store.cartCount }}</span>
              <span v-if="store.cartTotal > 0" class="font-mono text-[10px] font-bold tabular-nums border-l border-white/25 pl-1.5">
                {{ formatRp(store.cartTotal) }}
              </span>
            </button>
          </div>
        </div>

        <!-- Row 2 on mobile (inline right on md+): Date + Actor + Desktop Masuk -->
        <div class="grid grid-cols-2 gap-1.5 md:flex md:items-center md:gap-2 md:shrink-0">
          <input
            type="date"
            v-model="store.activeDate"
            class="field w-full md:w-auto py-1 px-2 text-xs font-mono min-w-0"
            aria-label="Tanggal Aktif"
          />
          <select
            v-model="store.currentActorId"
            class="md:hidden field w-full py-1 px-2 text-xs font-medium min-w-0"
            aria-label="Pengguna Aktif"
          >
            <option v-for="a in store.activeActors" :key="a.id" :value="a.id">{{ a.nama }}</option>
          </select>
          <router-link
            to="/laporan"
            class="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] border border-apotek/30 bg-apotek-soft text-apotek text-xs font-mono font-semibold whitespace-nowrap"
          >
            <span>MASUK</span>
            <span class="tabular-nums">{{ formatRp(store.dailySummary.totalPemasukan) }}</span>
          </router-link>
          <button
            type="button"
            @click="store.toggleCartDrawer()"
            class="hidden md:inline-flex items-center gap-2 px-3 min-h-[44px] rounded-[4px] border text-xs font-semibold whitespace-nowrap transition-colors"
            :class="store.cartCount > 0 ? 'bg-apotek text-white border-apotek hover:bg-apotek-hover' : 'bg-white text-ink border-line hover:border-ink'"
            aria-label="Buka Keranjang Kasir"
          >
            <IconSvg name="cart" cls="w-4 h-4 shrink-0" />
            <span>Keranjang</span>
            <span
              class="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-[4px] tabular-nums leading-none"
              :class="store.cartCount > 0 ? 'bg-[#B83B0B] text-white' : 'bg-paper text-muted'"
            >{{ store.cartCount }}</span>
            <span v-if="store.cartTotal > 0" class="font-mono text-[11px] font-bold tabular-nums border-l border-white/25 pl-2">
              {{ formatRp(store.cartTotal) }}
            </span>
          </button>
        </div>
      </header>

      <main class="flex-1 p-3 md:p-5 max-w-[1400px] w-full mx-auto pb-24 md:pb-8 min-w-0">
        <slot />
      </main>
    </div>

    <!-- Mobile Bottom Bar -->
    <nav class="md:hidden fixed bottom-0 inset-x-0 bg-surface border-t border-line grid grid-cols-6 z-30">
      <router-link
        v-for="item in nav"
        :key="item.to"
        :to="item.to"
        class="flex flex-col items-center justify-center py-2 text-[10px] font-semibold border-t-2 min-w-0"
        :class="route.path === item.to ? 'border-apotek text-apotek bg-apotek-soft/40' : 'border-transparent text-muted'"
      >
        <IconSvg :name="item.id" cls="w-4 h-4 mb-0.5" />
        <span class="truncate">{{ item.short }}</span>
      </router-link>
    </nav>

    <!-- Reset Modal -->
    <div v-if="showResetConfirm" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="showResetConfirm = false">
      <div class="panel max-w-sm w-full p-4 space-y-3">
        <h3 class="text-sm font-bold">Reset data demo?</h3>
        <p class="text-xs text-muted">Semua input baru kembali ke seed 22 Des 2026.</p>
        <div class="flex justify-end gap-2">
          <button @click="showResetConfirm = false" class="btn-ghost">Batal</button>
          <button @click="doReset" class="btn-danger-solid">Reset</button>
        </div>
      </div>
    </div>

    <!-- Kelola Pengguna (Actor CRUD) Modal -->
    <div v-if="showActorModal" class="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" @click.self="showActorModal = false">
      <div class="panel max-w-md w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div class="px-4 py-3 border-b border-line flex items-center justify-between bg-paper/50">
          <h3 class="text-sm font-bold">Kelola Pengguna / Kasir</h3>
          <button @click="showActorModal = false" class="btn-ghost px-2 py-0.5">×</button>
        </div>
        <div class="p-4 space-y-3 overflow-y-auto">
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
            <div class="sm:col-span-6">
              <label class="label">{{ actorForm.id ? 'Edit Nama' : 'Nama Baru' }}</label>
              <input v-model="actorForm.nama" class="field text-xs" placeholder="mis. Sinta" />
            </div>
            <div class="sm:col-span-3">
              <label class="label">Peran</label>
              <select v-model="actorForm.peran" class="field text-xs">
                <option value="kasir">Kasir</option>
                <option value="owner">Owner</option>
              </select>
            </div>
            <div class="sm:col-span-3 flex gap-1">
              <button @click="saveActor" class="btn-primary flex-1 py-1.5">{{ actorForm.id ? 'Update' : 'Tambah' }}</button>
            </div>
          </div>

          <div class="divide-y divide-line border border-line rounded-[4px]">
            <div v-for="a in store.actors" :key="a.id" class="px-3 py-2 flex items-center justify-between gap-2" :class="a.aktif === false ? 'bg-paper/80 opacity-60' : ''">
              <div class="min-w-0">
                <div class="text-xs font-semibold truncate" :class="a.aktif === false ? 'line-through' : ''">{{ a.nama }}</div>
                <div class="font-mono text-[10px] text-muted uppercase">{{ a.peran }} · {{ a.aktif === false ? 'TERHAPUS' : 'AKTIF' }}</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button v-if="a.aktif !== false" @click="editActor(a)" class="btn-ghost py-0.5 px-2 text-[11px]">Edit</button>
                <button v-if="a.aktif !== false" @click="store.archiveActor(a.id)" class="btn-danger py-0.5 px-2 text-[11px]">Hapus</button>
                <button v-else @click="store.restoreActor(a.id)" class="btn-primary py-0.5 px-2 text-[11px]">Pulihkan</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <CartDrawer />
  </div>
</template>
