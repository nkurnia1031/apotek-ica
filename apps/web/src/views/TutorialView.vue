<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import IconSvg from '@/components/IconSvg.vue'

const DEFAULT_VIDEO_BASE_URL = 'https://github.com/nkurnia1031/apotek-ica/releases/download/videos-latest'
const VIDEO_BASE_URL = (import.meta.env.VITE_VIDEO_BASE_URL || DEFAULT_VIDEO_BASE_URL).replace(/\/+$/, '')

function videoUrl(fileName) {
  return `${VIDEO_BASE_URL}/${fileName}`
}

const episodes = [
  {
    id: 'ep01',
    baseSlug: 'ep01-kasir-resep',
    code: 'EP 01 / 05',
    durationSec: 47.8,
    duration: '47.8s',
    title: 'Kasir Terpadu: Katalog Foto & Keranjang Sticky',
    subtitle: 'Katalog obat berfoto dan Resep tampil satu layar tanpa pindah tab, plus shortcut keranjang sticky kanan atas dengan CRUD lengkap.',
    targetRoute: '/kasir',
    targetLabel: 'Buka Kasir',
    moduleLabel: 'KasirView',
    highlights: [
      'Cari obat maupun resep sekaligus lewat satu kolom pencarian terpadu tanpa perlu pindah tab.',
      'Pilih obat dari kartu katalog berfoto (auto-FEFO) atau 1-klik kartu Resep / Racikan di bagian atas.',
      'Klik shortcut keranjang sticky di pojok kanan atas untuk CRUD lengkap (qty, harga resep, batch ED, diskon) lalu Simpan & Export Excel.'
    ]
  },
  {
    id: 'ep02',
    baseSlug: 'ep02-edit-hapus-audit',
    code: 'EP 02 / 05',
    durationSec: 33.1,
    duration: '33.1s',
    title: 'Salah Input? Edit & Hapus Aman + Audit Log',
    subtitle: 'Koreksi nota lewat tombol Edit / Hapus familiar: nota lama jadi BATAL, stok balik ke batch ED semula, dan tercatat di Audit Log.',
    targetRoute: '/audit',
    targetLabel: 'Buka Audit Log',
    moduleLabel: 'Kasir + Audit',
    highlights: [
      'Klik tombol Edit atau Hapus di tabel Penjualan Kasir, lalu isi alasan singkat pada kotak konfirmasi.',
      'Di balik layar sistem memakai konsep reverse: nota lama dicoret bertanda BATAL dan tidak hilang.',
      'Stok obat otomatis kembali utuh ke batch tanggal expired semula, dengan jejak aktor & jam permanen di tab Audit.'
    ]
  },
  {
    id: 'ep03',
    baseSlug: 'ep03-stok-fefo-harga',
    code: 'EP 03 / 05',
    durationSec: 38.5,
    duration: '38.5s',
    title: 'Stok, Expired Date (FEFO) & Barang Masuk',
    subtitle: 'Pantau filter Dekat ED, catat Nota Supplier di Barang Masuk, dan perbarui harga jual lengkap dengan Riwayat Harga.',
    targetRoute: '/stok',
    targetLabel: 'Buka Stok Barang',
    moduleLabel: 'StokView',
    highlights: [
      'Gunakan filter Dekat ED untuk langsung melihat obat yang menipis atau mendekati kadaluarsa.',
      'Catat kedatangan barang distributor di sub-tab Barang Masuk (No. Nota, Supplier, Qty, Tgl Expired, Harga Beli).',
      'Edit harga jual AMLODIPINE 10MG HJ sambil menyimpan Riwayat Harga; nota transaksi lama tetap mengunci harga lama.'
    ]
  },
  {
    id: 'ep04',
    baseSlug: 'ep04-keluar-rekap-excel',
    code: 'EP 04 / 05',
    durationSec: 34.7,
    duration: '34.7s',
    title: 'Pengeluaran, Rekap & Export Excel Rapi',
    subtitle: 'Catat pengeluaran kategori familiar, pantau 5 KPI Harian/Bulanan otomatis, dan unduh workbook Excel 3 sheet rapi.',
    targetRoute: '/laporan',
    targetLabel: 'Buka Laporan',
    moduleLabel: 'Keluar + Laporan',
    highlights: [
      'Input pengeluaran harian memakai kategori familiar: Investor, Belanja Uang Icha, Sales, Bensin, dan Makan.',
      'Buka tab Laporan (Harian / Bulanan) untuk melihat 5 KPI otomatis: Cash, Transfer, Diskon, Pengeluaran, dan Sisa Bersih.',
      'Klik Export Excel (.xlsx) untuk mengunduh 3 sheet rapi: Ringkasan & Arus Kas, Detail Penjualan, dan Detail Pengeluaran.'
    ]
  },
  {
    id: 'ep05',
    baseSlug: 'ep05-master-soft-delete',
    code: 'EP 05 / 05',
    durationSec: 31.4,
    duration: '31.4s',
    title: 'Kelola Master Data & Hapus Aman (Soft Delete)',
    subtitle: 'Tambah obat, atur Resep (nama & harga saja), Hapus aman + Pulihkan, dan kelola akun kasir dari Pengguna Aktif.',
    targetRoute: '/stok?tab=racikan',
    targetLabel: 'Kelola Master',
    moduleLabel: 'Stok + Pengguna',
    highlights: [
      'Tambahkan obat baru dari tab Stok (+ Obat) dan kelola daftar Resep / Racikan cukup dengan nama & harga.',
      'Klik Hapus (soft delete) tanpa merusak riwayat nota lama; centang Tampilkan terhapus lalu klik Pulihkan kapan saja.',
      'Buka Pengguna Aktif -> Kelola untuk menambah atau menonaktifkan akun kasir.'
    ]
  }
]

const totalDurationLabel = `${episodes.reduce((sum, ep) => sum + ep.durationSec, 0).toFixed(1)}s`

const selectedId = ref(episodes[0].id)
const viewFormat = ref(typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'desktop' : 'mobile')
const manualOverride = ref(false)
const videoError = ref(false)
const retryKey = ref(0)

function handleResize() {
  if (manualOverride.value) return
  const next = window.innerWidth >= 1024 ? 'desktop' : 'mobile'
  if (next !== viewFormat.value) {
    viewFormat.value = next
    videoError.value = false
  }
}

onMounted(() => {
  handleResize()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})

const activeEpisode = computed(() => {
  return episodes.find((ep) => ep.id === selectedId.value) || episodes[0]
})

const activeFileName = computed(() => `${activeEpisode.value.baseSlug}-${viewFormat.value}.mp4`)
const activeVideoSrc = computed(() => videoUrl(activeFileName.value))

function selectEpisode(id) {
  selectedId.value = id
  videoError.value = false
}

function setFormat(fmt) {
  manualOverride.value = true
  viewFormat.value = fmt
  videoError.value = false
}

function retryVideo() {
  retryKey.value += 1
  videoError.value = false
}
</script>

<template>
  <div class="space-y-4">
    <!-- Top Info Strip -->
    <div class="panel p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div class="min-w-0">
        <div class="font-mono text-xs font-semibold text-apotek">
          Seri Video Explainer Responsif v2 · Desktop 16:9 &amp; Mobile 9:16
        </div>
        <h2 class="text-base font-bold tracking-tight mt-0.5">
          Panduan Video Operasional Aplikasi Apotek
        </h2>
        <p class="text-xs text-muted mt-0.5">
          Pemutar otomatis menyesuaikan layar Anda (Desktop 16:9 atau Mobile 9:16), dan bisa diganti manual kapan saja.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <span class="font-mono text-xs px-2.5 py-1 rounded-[4px] border border-line bg-paper text-ink font-semibold">
          {{ episodes.length }} Episode · {{ totalDurationLabel }} Total
        </span>
      </div>
    </div>

    <!-- Main Layout: Responsive Player + Playlist -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <!-- Video Stage -->
      <section
        class="panel p-4 flex flex-col items-center"
        :class="viewFormat === 'desktop' ? 'lg:col-span-7' : 'lg:col-span-5'"
      >
        <div class="w-full flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-line">
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs font-bold px-2 py-0.5 rounded-[4px] bg-ink text-white">
              {{ activeEpisode.code }}
            </span>
            <span class="font-mono text-xs text-muted">
              {{ activeEpisode.moduleLabel }} · {{ activeEpisode.duration }}
            </span>
          </div>

          <!-- Manual Desktop / Mobile Switch -->
          <div
            role="group"
            aria-label="Pilih ukuran tampilan video"
            class="inline-flex border border-line rounded-[4px] overflow-hidden bg-white"
          >
            <button
              type="button"
              :aria-pressed="viewFormat === 'desktop'"
              @click="setFormat('desktop')"
              class="min-h-[44px] px-3 py-2 text-xs font-mono font-semibold cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-apotek"
              :class="viewFormat === 'desktop' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'"
            >
              Desktop (16:9)
            </button>
            <button
              type="button"
              :aria-pressed="viewFormat === 'mobile'"
              @click="setFormat('mobile')"
              class="min-h-[44px] px-3 py-2 text-xs font-mono font-semibold border-l border-line cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-apotek"
              :class="viewFormat === 'mobile' ? 'bg-apotek text-white' : 'text-muted hover:text-ink'"
            >
              Mobile (9:16)
            </button>
          </div>
        </div>

        <div
          class="w-full bg-ink rounded-[6px] border border-line-strong overflow-hidden flex items-center justify-center transition-all"
          :class="viewFormat === 'desktop' ? 'aspect-video' : 'max-w-[340px] aspect-[9/16]'"
        >
          <video
            v-if="!videoError"
            :key="`${activeEpisode.id}-${viewFormat}-${retryKey}`"
            :src="activeVideoSrc"
            controls
            playsinline
            preload="metadata"
            class="w-full h-full object-contain bg-ink"
            @error="videoError = true"
          >
            Browser tidak mendukung pemutaran video MP4.
          </video>
          <div v-else class="p-5 text-center space-y-3 text-paper">
            <div class="font-mono text-xs uppercase tracking-wider text-warn-soft">File video belum tersedia</div>
            <p class="text-xs text-paper/80">
              Jalankan workflow GitHub Actions <code class="font-mono bg-white/10 px-1.5 py-0.5 rounded-[4px]">Render HyperFrames Videos</code> untuk merender dan mempublikasikan <code class="font-mono bg-white/10 px-1.5 py-0.5 rounded-[4px]">{{ activeFileName }}</code> ke GitHub Release <code class="font-mono bg-white/10 px-1.5 py-0.5 rounded-[4px]">videos-latest</code>.
            </p>
            <button
              type="button"
              @click="retryVideo"
              class="min-h-[44px] px-4 py-2 rounded-[4px] border border-paper/40 bg-white/10 hover:bg-white/20 text-xs font-mono font-semibold text-paper cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
            >
              Coba Lagi
            </button>
          </div>
        </div>

        <div class="w-full mt-3 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
          <router-link :to="activeEpisode.targetRoute" class="btn-primary min-h-[44px]">
            {{ activeEpisode.targetLabel }}
          </router-link>
          <a
            :href="activeVideoSrc"
            :download="activeFileName"
            target="_blank"
            rel="noopener"
            class="btn-ghost min-h-[44px]"
          >
            <IconSvg name="download" cls="w-3.5 h-3.5" aria-hidden="true" />
            Unduh MP4 ({{ viewFormat === 'desktop' ? '16:9' : '9:16' }})
          </a>
        </div>
      </section>

      <!-- Playlist + Episode Details -->
      <section
        class="space-y-4"
        :class="viewFormat === 'desktop' ? 'lg:col-span-5' : 'lg:col-span-7'"
      >
        <!-- Active Episode Detail -->
        <div class="panel p-4 space-y-3">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="font-mono text-xs text-muted">Sedang Diputar</div>
              <h3 class="text-base font-bold tracking-tight mt-0.5">{{ activeEpisode.title }}</h3>
              <p class="text-xs text-muted mt-1">{{ activeEpisode.subtitle }}</p>
            </div>
            <span class="font-mono text-xs font-semibold px-2 py-1 rounded-[4px] bg-apotek-soft text-apotek border border-apotek/30 shrink-0">
              {{ activeEpisode.duration }}
            </span>
          </div>

          <div class="border-t border-line pt-3">
            <div class="label">Poin Penting di Video</div>
            <ol class="space-y-2 mt-2">
              <li
                v-for="(point, idx) in activeEpisode.highlights"
                :key="idx"
                class="flex items-start gap-2.5 text-xs text-ink"
              >
                <span class="font-mono text-[11px] font-bold w-5 h-5 rounded-[4px] bg-paper border border-line flex items-center justify-center shrink-0 text-apotek">
                  {{ idx + 1 }}
                </span>
                <span class="leading-relaxed pt-0.5">{{ point }}</span>
              </li>
            </ol>
          </div>
        </div>

        <!-- Episode Selector List -->
        <div class="panel overflow-hidden">
          <div class="px-4 py-2.5 border-b border-line bg-paper/70 flex items-center justify-between">
            <span class="font-mono text-xs font-semibold text-muted">
              Daftar Episode Tutorial
            </span>
            <span class="font-mono text-xs text-muted">Klik untuk memutar</span>
          </div>

          <div class="divide-y divide-line">
            <button
              v-for="ep in episodes"
              :key="ep.id"
              type="button"
              :aria-current="ep.id === activeEpisode.id ? 'true' : undefined"
              @click="selectEpisode(ep.id)"
              class="w-full min-h-[44px] text-left px-4 py-3 flex items-start justify-between gap-3 cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-apotek"
              :class="ep.id === activeEpisode.id
                ? 'bg-apotek-soft/70'
                : 'bg-surface hover:bg-paper/70'"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span
                    class="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-[4px] border"
                    :class="ep.id === activeEpisode.id
                      ? 'bg-apotek text-white border-apotek'
                      : 'bg-paper text-ink border-line'"
                  >
                    {{ ep.code }}
                  </span>
                  <span class="font-mono text-[11px] text-muted">{{ ep.moduleLabel }}</span>
                </div>
                <div class="text-sm font-semibold text-ink mt-1 truncate">{{ ep.title }}</div>
                <p class="text-xs text-muted mt-0.5 line-clamp-2">{{ ep.subtitle }}</p>
              </div>
              <div class="shrink-0 flex flex-col items-end gap-1">
                <span class="font-mono text-xs font-semibold tabular-nums text-ink">{{ ep.duration }}</span>
                <span
                  v-if="ep.id === activeEpisode.id"
                  class="font-mono text-[10px] font-semibold uppercase text-apotek"
                >
                  Aktif
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
