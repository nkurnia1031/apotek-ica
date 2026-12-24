<script setup>
import { ref, computed } from 'vue'
import IconSvg from '@/components/IconSvg.vue'

const DEFAULT_VIDEO_BASE_URL = 'https://github.com/nkurnia1031/apotek-ica/releases/download/videos-latest'
const VIDEO_BASE_URL = (import.meta.env.VITE_VIDEO_BASE_URL || DEFAULT_VIDEO_BASE_URL).replace(/\/+$/, '')

function videoUrl(fileName) {
  return `${VIDEO_BASE_URL}/${fileName}`
}

const episodes = [
  {
    id: 'ep01',
    code: 'EP 01 / 05',
    durationSec: 24.0,
    duration: '24.0s',
    title: 'Kasir & Racikan Auto-Potong Stok',
    subtitle: 'Input R Demam (5) Rp245.000 Cash dan potong komponen GRATHEOS & DEXTEEM PLUS otomatis.',
    videoSrc: videoUrl('ep01-kasir-racikan.mp4'),
    fileName: 'ep01-kasir-racikan.mp4',
    targetRoute: '/kasir',
    targetLabel: 'Buka Kasir',
    moduleLabel: 'KasirView',
    highlights: [
      'Pilih mode Racikan Cepat lalu klik template R Demam.',
      'Simpan transaksi Cash dalam hitungan detik tanpa hitung manual.',
      'Stok komponen GRATHEOS (-5) dan DEXTEEM PLUS (-5) langsung terpotong di stock ledger.'
    ]
  },
  {
    id: 'ep02',
    code: 'EP 02 / 05',
    durationSec: 22.5,
    duration: '22.5s',
    title: 'Salah Input? Hapus / Edit (Konsep Reverse)',
    subtitle: 'Hapus nota TRX-20261222-005 secara aman — sistem otomatis membuat log reverse tanpa hard-delete.',
    videoSrc: videoUrl('ep02-reverse-audit.mp4'),
    fileName: 'ep02-reverse-audit.mp4',
    targetRoute: '/audit',
    targetLabel: 'Buka Audit Log',
    moduleLabel: 'AuditView',
    highlights: [
      'Klik tombol Hapus pada nota/mutasi yang keliru (atau Edit pada pengeluaran).',
      'Di balik layar sistem menjalankan konsep reverse append-only: data lama tidak hilang.',
      'Stok GRATHEOS dan DEXTEEM PLUS kembali utuh sementara jejak audit tetap permanen.'
    ]
  },
  {
    id: 'ep03',
    code: 'EP 03 / 05',
    durationSec: 24.2,
    duration: '24.2s',
    title: 'Ubah Harga Tetap & Histori Snapshot',
    subtitle: 'Perbarui harga AMLODIPINE 10MG HJ dari Rp8.000 ke Rp9.500 tanpa merusak nota lama.',
    videoSrc: videoUrl('ep03-harga-histori.mp4'),
    fileName: 'ep03-harga-histori.mp4',
    targetRoute: '/stok',
    targetLabel: 'Buka Stok Barang',
    moduleLabel: 'StokView',
    highlights: [
      'Edit harga jual produk di tab Stok Barang dengan pencatatan aktor dan waktu.',
      'Sistem menyimpan riwayat perubahan harga (siapa, kapan, harga lama -> baru).',
      'Transaksi sebelumnya tetap terkunci pada snapshot harga lama (Rp8.000).'
    ]
  },
  {
    id: 'ep04',
    code: 'EP 04 / 05',
    durationSec: 25.3,
    duration: '25.3s',
    title: 'Pengeluaran & Tutup Kas Harian',
    subtitle: 'Catat pos familiar (Investor, Belanja Uang Icha, Sales, Bensin, Makan) hingga rekap kas.',
    videoSrc: videoUrl('ep04-keluar-rekap.mp4'),
    fileName: 'ep04-keluar-rekap.mp4',
    targetRoute: '/laporan',
    targetLabel: 'Buka Rekap Kas',
    moduleLabel: 'Pengeluaran + Laporan',
    highlights: [
      'Input pengeluaran harian memakai kategori Excel yang sudah familiar bagi tim apotek.',
      'Pantau pemasukan, total pengeluaran, dan kas bersih harian secara langsung.',
      'Siap dipakai untuk tutup kas akhir shift dan ekspor laporan.'
    ]
  },
  {
    id: 'ep05',
    code: 'EP 05 / 05',
    durationSec: 30.8,
    duration: '30.8s',
    title: 'CRUD Obat, Preset Racikan, Diskon & Piutang',
    subtitle: 'Kelola obat & preset racikan (edit/arsip), kasih diskon Rp/%, dan catat transaksi terhutang + pelunasan.',
    videoSrc: videoUrl('ep05-crud-diskon-hutang.mp4'),
    fileName: 'ep05-crud-diskon-hutang.mp4',
    targetRoute: '/stok?tab=racikan',
    targetLabel: 'Kelola Preset',
    moduleLabel: 'StokView & KasirView',
    highlights: [
      'Buka Stok → Preset Racikan untuk tambah/edit/arsip racikan beserta bahan potong stoknya.',
      'Di Kasir, aktifkan Diskon (Rp / %) atau pilih metode Terhutang lengkap dengan nama pelanggan.',
      'Catat cicilan atau pelunasan piutang — kas masuk otomatis bertambah dan tercatat di Audit Log.'
    ]
  }
]

const totalDurationLabel = `${episodes.reduce((sum, ep) => sum + ep.durationSec, 0).toFixed(1)}s`

const selectedId = ref(episodes[0].id)
const videoError = ref(false)

const activeEpisode = computed(() => {
  return episodes.find((ep) => ep.id === selectedId.value) || episodes[0]
})

function selectEpisode(id) {
  selectedId.value = id
  videoError.value = false
}
</script>

<template>
  <div class="space-y-4">
    <!-- Top Info Strip -->
    <div class="panel p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <div class="font-mono text-[11px] font-semibold uppercase tracking-wider text-apotek">
          Seri Demo HyperFrames · 9:16 (1080x1920 · 30fps)
        </div>
        <h2 class="text-base font-bold tracking-tight mt-0.5">
          Panduan Video Operasional Aplikasi Apotek
        </h2>
        <p class="text-xs text-muted mt-0.5">
          {{ episodes.length }} video singkat untuk onboarding kasir dan owner — mencakup kasir racikan, reverse audit, riwayat harga, tutup kas, serta CRUD preset, diskon &amp; piutang.
        </p>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <span class="font-mono text-xs px-2.5 py-1 rounded-[4px] border border-line bg-paper text-ink font-semibold">
          {{ episodes.length }} Episode · {{ totalDurationLabel }} Total
        </span>
      </div>
    </div>

    <!-- Main Layout: Player + Playlist -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <!-- Video Stage -->
      <section class="lg:col-span-5 panel p-4 flex flex-col items-center">
        <div class="w-full flex items-center justify-between gap-2 pb-3 mb-3 border-b border-line">
          <span class="font-mono text-xs font-bold px-2 py-0.5 rounded-[4px] bg-ink text-white">
            {{ activeEpisode.code }}
          </span>
          <span class="font-mono text-xs text-muted">
            {{ activeEpisode.moduleLabel }} · {{ activeEpisode.duration }}
          </span>
        </div>

        <div class="w-full max-w-[340px] bg-ink rounded-[6px] border border-line-strong overflow-hidden aspect-[9/16] flex items-center justify-center">
          <video
            v-if="!videoError"
            :key="activeEpisode.id"
            :src="activeEpisode.videoSrc"
            controls
            playsinline
            preload="metadata"
            class="w-full h-full object-contain bg-ink"
            @error="videoError = true"
          >
            Browser tidak mendukung pemutaran video MP4.
          </video>
          <div v-else class="p-5 text-center space-y-2 text-paper">
            <div class="font-mono text-xs uppercase tracking-wider text-warn-soft">File video belum tersedia</div>
            <p class="text-xs text-paper/80">
              Jalankan workflow GitHub Actions <code class="font-mono bg-white/10 px-1.5 py-0.5 rounded-[4px]">Render HyperFrames Videos</code> untuk merender dan mempublikasikan MP4 ke GitHub Release <code class="font-mono bg-white/10 px-1.5 py-0.5 rounded-[4px]">videos-latest</code>.
            </p>
          </div>
        </div>

        <div class="w-full mt-3 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
          <router-link :to="activeEpisode.targetRoute" class="btn-primary">
            {{ activeEpisode.targetLabel }}
          </router-link>
          <a
            :href="activeEpisode.videoSrc"
            :download="activeEpisode.fileName"
            target="_blank"
            rel="noopener"
            class="btn-ghost"
          >
            <IconSvg name="download" cls="w-3.5 h-3.5" />
            Unduh MP4
          </a>
        </div>
      </section>

      <!-- Playlist + Episode Details -->
      <section class="lg:col-span-7 space-y-4">
        <!-- Active Episode Detail -->
        <div class="panel p-4 space-y-3">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="font-mono text-[11px] uppercase tracking-wider text-muted">Sedang Diputar</div>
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
            <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
              Daftar Episode Tutorial
            </span>
            <span class="font-mono text-[11px] text-muted">Klik untuk memutar</span>
          </div>

          <div class="divide-y divide-line">
            <button
              v-for="ep in episodes"
              :key="ep.id"
              type="button"
              @click="selectEpisode(ep.id)"
              class="w-full text-left px-4 py-3 flex items-start justify-between gap-3 transition-colors"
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
