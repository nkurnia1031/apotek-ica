<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { useApotekStore } from '@/stores/apotek'
import { formatRp, formatDateLong } from '@/utils/format'
import IconSvg from './IconSvg.vue'

const route = useRoute()
const store = useApotekStore()
const showResetConfirm = ref(false)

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
</script>

<template>
  <div class="min-h-screen flex flex-col md:flex-row bg-paper text-ink">
    <!-- Desktop Rail -->
    <aside class="hidden md:flex md:w-56 md:flex-col md:fixed md:inset-y-0 bg-surface border-r border-line z-30">
      <div class="h-14 px-4 flex items-center gap-2.5 border-b border-line">
        <span class="w-7 h-7 rounded-[4px] bg-apotek text-white font-mono font-bold text-sm flex items-center justify-center">+</span>
        <div class="leading-tight">
          <div class="font-bold text-sm tracking-tight">Aplikasi Apotek</div>
          <div class="font-mono text-[10px] text-muted uppercase">Kas & Stok</div>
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

      <div class="p-3 border-t border-line space-y-2.5">
        <div>
          <label class="label">Pengguna Aktif</label>
          <select v-model="store.currentActorId" class="field text-xs font-medium py-1.5">
            <option v-for="a in store.actors" :key="a.id" :value="a.id">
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
    <div class="flex-1 md:pl-56 flex flex-col min-h-screen min-w-0">
      <header class="sticky top-0 z-20 bg-surface border-b border-line px-3 md:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="md:hidden w-6 h-6 rounded-[4px] bg-apotek text-white font-mono font-bold text-xs flex items-center justify-center shrink-0">+</span>
          <h1 class="text-sm md:text-base font-bold tracking-tight truncate">{{ route.meta.title }}</h1>
          <span class="hidden sm:inline text-xs text-muted font-mono border-l border-line pl-2.5">
            {{ formatDateLong(store.activeDate) }}
          </span>
        </div>

        <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <input type="date" v-model="store.activeDate" class="field w-auto py-1 px-2 text-[11px] sm:text-xs font-mono" aria-label="Tanggal Aktif" />
          <router-link
            to="/laporan"
            class="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] border border-apotek/30 bg-apotek-soft text-apotek text-[11px] sm:text-xs font-mono font-semibold"
          >
            <span class="hidden sm:inline">MASUK</span>
            <span class="tabular-nums">{{ formatRp(store.dailySummary.totalPemasukan) }}</span>
          </router-link>
          <select v-model="store.currentActorId" class="md:hidden field w-auto py-1 px-1.5 text-[11px] font-medium" aria-label="Pengguna Aktif">
            <option v-for="a in store.actors" :key="a.id" :value="a.id">{{ a.nama }}</option>
          </select>
          <button @click="showResetConfirm = true" class="md:hidden btn-ghost px-2 py-1" title="Reset Demo">
            <IconSvg name="reset" cls="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main class="flex-1 p-3 md:p-5 max-w-[1400px] w-full mx-auto pb-20 md:pb-8">
        <slot />
      </main>
    </div>

    <!-- Mobile Bottom Bar -->
    <nav class="md:hidden fixed bottom-0 inset-x-0 bg-surface border-t border-line grid grid-cols-6 z-30">
      <router-link
        v-for="item in nav"
        :key="item.to"
        :to="item.to"
        class="flex flex-col items-center justify-center py-2 text-[10px] font-semibold border-t-2"
        :class="route.path === item.to ? 'border-apotek text-apotek bg-apotek-soft/40' : 'border-transparent text-muted'"
      >
        <IconSvg :name="item.id" cls="w-4 h-4 mb-0.5" />
        <span>{{ item.short }}</span>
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
  </div>
</template>
