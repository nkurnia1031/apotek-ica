# Spec: Seri Video Explainer Responsif v2 — Aplikasi Apotek (Desktop 16:9 & Mobile 9:16)

> **Status**: `done`  
> **Tracker Lokal**: `.scratch/video-v2-responsive/issues/` (index di `docs/tickets-video.md`)

---

## Problem Statement

Seri video tutorial v1 tidak lagi sesuai dengan kondisi aktual Aplikasi Apotek dan belum cukup jelas sebagai panduan penggunaan nyata bagi kasir maupun owner:

1. **Ketidaksesuaian domain & narasi**: VO dan visual lama masih menyebut nama *"Apotek Ica"*, *"bahan potong stok racikan"*, *"tombol Reverse"*, *"arsip"*, dan *"kasbon / Terhutang / DP"*. Di aplikasi terbaru, brand adalah **Aplikasi Apotek**, **Resep / Racikan** hanya nama & harga dengan pilih **1-klik** (tidak ketik ulang dan tidak memotong stok obat), koreksi menggunakan tombol familiar **Edit / Hapus** (konsep reverse di balik layar), soft delete berlabel **Hapus / Pulihkan**, fitur **Piutang & Hutang Supplier** telah dihapus, dan sudah ada **Export Excel (`.xlsx`)** di Kasir maupun Laporan.
2. **Kurang rinci secara interaksi**: Video lama belum menunjukkan alur penggunaan langkah demi langkah yang realistis (mengetik di kotak cari, membuka dropdown, memilih item, menekan tombol, melihat toast & hasil akhir) dengan bahasa visual explainer khas CapCut/TikTok.
3. **Satu orientasi untuk semua layar**: Semua video hanya tersedia dalam rasio `9:16` (mobile), sehingga pengguna yang membuka halaman Tutorial dari laptop/desktop melihat tampilan sempit dan tidak identik dengan layout desktop 2-kolom + sidebar yang sebenarnya mereka pakai.

---

## Solution

Membangun ulang seri video explainer **5 Episode** menggunakan HyperFrames dengan **2 versi identik untuk setiap episode** — **Desktop (`16:9`, `1920×1080`)** dan **Mobile (`9:16`, `1080×1920`)** — yang menggunakan VO Bahasa Indonesia baru yang 100% sinkron, paket motion explainer CapCut/TikTok (tetap anti-slop), dan tampilan UI serta data awal yang identik 1:1 dengan aplikasi web terbaru.

Di halaman **Tutorial**, pemutar video secara otomatis mendeteksi lebar layar pengguna (`>= 1024px` → Desktop `16:9`, `< 1024px` → Mobile `9:16`) sambil menyediakan tombol switch manual agar pengguna tetap bisa melihat versi lainnya kapan saja.

---

## User Stories

1. As a kasir opening the Tutorial page on a smartphone, I want the video player to automatically load the Mobile (`9:16`) version showing the mobile bottom bar and single-column layout, so that every tap I watch matches my phone screen.
2. As an owner or kasir opening the Tutorial page on a laptop/desktop, I want the video player to automatically load the Desktop (`16:9`) version showing the left sidebar and 2-column POS/Report layout, so that I see the exact desktop workflow I operate daily.
3. As a user on any device, I want a manual toggle between `Desktop (16:9)` and `Mobile (9:16)` inside the Tutorial player, so that I can preview the other layout whenever I train a colleague using a different device.
4. As a kasir watching EP 01, I want to see step-by-step how to search & click a product (auto-FEFO), click a saved Resep 1-click without retyping, optionally add a new Resep via `+ Resep Lain` with *"Simpan ke daftar resep"*, apply a discount, choose Cash/Transfer, save, and click `Export Excel (.xlsx)`, so that I immediately understand I never have to retype recurring recipes.
5. As a kasir watching EP 02, I want to see how to fix a wrong sale using familiar `Edit` or `Hapus` buttons in Kasir, fill a short cancellation reason, see the old invoice struck through as `BATAL` with stock returned to its exact FEFO batch, and inspect the permanent trail in Audit Log, so that I am confident mistakes are safe and traceable.
6. As a pharmacy staff member watching EP 03, I want to see how to spot low stock and near-expiry warnings in Stok, record incoming supplier goods with `No. Nota`, `Qty`, `Tgl Expired`, and `Harga Beli`, and edit a product's selling price (`AMLODIPINE 10MG HJ`) while viewing Price History and seeing past invoices keep their locked price snapshot.
7. As an owner watching EP 04, I want to see how to record daily expenses with familiar categories (`Investor`, `Belanja Uang Icha`, `Sales`, `Bensin`, `Makan`), switch between Harian and Bulanan in Laporan, verify automatic `Sisa / Bersih`, and click `Export Excel (.xlsx)` to preview the 3-sheet formatted workbook.
8. As an owner watching EP 05, I want to see how to add/edit/soft-delete products, manage Resep presets (name & price only), toggle `Tampilkan terhapus` and click `Pulihkan`, and manage active cashiers via sidebar `Pengguna Aktif → Kelola`, so that master data stays tidy without breaking historical records.
9. As a viewer with Gen Z / TikTok viewing habits, I want crisp CapCut-style active-word captions, step badges (`LANGKAH 1/3`), realistic mouse cursor (Desktop) or finger tap ripples (Mobile), character-by-character typing animations, dashed focus rings, curved arrows appearing exactly on VO cue, soft highlighter sweeps, rubber stamps, and smooth camera zoom/scroll, so that the tutorial is engaging and effortless to follow.
10. As a maintainer, I want all 10 MP4 videos (`5 episodes × 2 formats`) to be linted, visually verified, and automatically rendered & published to GitHub Release `videos-latest`, so that the Git repository stays lightweight while the Tutorial page always streams up-to-date videos.

---

## Implementation Decisions

### 1. Daftar 5 Episode & Cakupan Aktual
Semua episode menggunakan data awal yang identik dengan seed aplikasi (`22 Des 2026`, aktor `Ica (owner)` / `Dina (kasir)`, daftar obat & resep aktual, tanpa piutang/hutang):

| Ep | ID Dasar | Fokus Alur Explainer | Target Durasi |
| --- | --- | --- | --- |
| 01 | `ep01-kasir-resep` | **Kasir Cepat: Barang & Resep 1-Klik** — Cari & klik obat (auto-FEFO), pindah tab Resep → klik 1x langsung masuk keranjang (tidak ketik ulang), buka `+ Resep Lain` + centang simpan ke daftar, Cash/Transfer, `+ Tambah Diskon`, `Simpan Transaksi`, `Export Excel (.xlsx)` harian. | ~32–38s |
| 02 | `ep02-edit-hapus-audit` | **Salah Input? Edit & Hapus Aman** — Tabel Penjualan Kasir → klik `Hapus` / `Edit` → isi alasan batal → nota lama jadi `BATAL` (dicoret, konsep reverse), stok obat balik otomatis ke batch ED semula → buka tab `Audit` lihat jejak permanen lengkap dengan aktor & jam. | ~28–34s |
| 03 | `ep03-stok-fefo-harga` | **Stok, Expired Date (FEFO) & Barang Masuk** — Daftar Stok dengan tanda stok tipis & ED dekat → sub-tab `Barang Masuk` input Nota Supplier (`No. Nota`, `Supplier`, `Qty`, `Tgl Expired`, `Hrg Beli`) → klik `Edit Harga` pada `AMLODIPINE 10MG HJ` → buka drawer `Riwayat Harga` & bukti nota lama tetap mengunci harga lama. | ~30–36s |
| 04 | `ep04-keluar-rekap-excel` | **Pengeluaran, Rekap & Export Excel** — Tab `Pengeluaran` input kategori familiar (`Investor`, `Belanja Uang Icha`, `Sales`, `Bensin`, `Makan`) → pindah tab `Laporan` pilih `Harian / Bulanan` → 5 KPI (`Cash`, `Transfer`, `Diskon`, `Pengeluaran`, `Sisa / Bersih`) → klik `Export Excel (.xlsx)` + preview visual 3 sheet rapi (`Ringkasan & Arus Kas`, `Detail Penjualan`, `Detail Pengeluaran`). | ~30–36s |
| 05 | `ep05-master-soft-delete` | **Kelola Master & Hapus Aman (Soft Delete)** — Tab `Stok` klik `+ Obat` → sub-tab `Resep / Racikan` (nama & harga saja) → klik `Hapus` (soft delete) → centang `Tampilkan terhapus` → klik `Pulihkan` → sidebar `Pengguna Aktif → Kelola` tambah/nonaktifkan kasir. | ~30–36s |

### 2. Produksi VO Bahasa Indonesia & Sinkronisasi Milidetik
- VO baru digenerate secara deterministik menggunakan Neural TTS Bahasa Indonesia (`id-ID-GadisNeural`, tempo responsif) menjadi 5 file `.wav` (`48 kHz` mono PCM).
- Setiap episode menghasilkan 1 file `.srt` dan 1 entri terstruktur di `timings.json` yang menyimpan timestamp awal–akhir per kalimat **dan per kata** (`WordBoundary`).
- Satu track VO `.wav` dipakai bersama oleh versi Mobile dan Desktop untuk episode yang sama agar durasi & narasi identik; `data-duration` komposisi selalu `>= audioDuration + 0.8s`.
- Untuk menjaga ukuran repo Git dan paket distribusi tetap ringan (< 5 MB), sumber audio disimpan sebagai 5 file `.mp3` (`48 kHz` mono `128 kbps`) di `apps/video/assets/vo/` dan didekode otomatis ke `.wav` (`48 kHz` mono PCM) oleh `apps/video/scripts/prepare_vo_wav.py` sebelum audit, lint, dan render.

### 3. Dual-Viewport Architecture (10 Komposisi)
- **Mobile (`9:16`, `1080×1920`, `30fps`)**:
  - Menampilkan frame aplikasi mobile asli: top bar compact (`Aplikasi Apotek · 22 Des 2026`), body 1-kolom yang bisa di-scroll & zoom halus, dan **6-tab bottom bar** identik (`Kasir`, `Stok`, `Keluar`, `Laporan`, `Audit`, `Tutorial`).
  - Mematuhi **TikTok Safe Zone**: konten inti & caption CapCut berada di `top >= 140px`, `bottom >= 230px`, `side >= 56px`.
- **Desktop (`16:9`, `1920×1080`, `30fps`)**:
  - Menampilkan frame aplikasi desktop asli: sidebar kiri (`Aplikasi Apotek`, 6 menu navigasi dengan badge stok tipis, selector `Pengguna Aktif` + tombol `Kelola`), header tanggal, dan layout konten 2-kolom asli (`KasirView` 7/5 split, `StokView`, `LaporanView` side-by-side).
  - Header episode & beat headline kompak di bagian atas; caption CapCut terpasang rapi di bagian bawah tanpa menutupi tombol aksi utama.

### 4. Paket Motion Explainer Viral CapCut/TikTok (Anti-Slop)
Semua animasi berjalan di satu finite GSAP timeline (`{ paused: true }`) yang terdaftar di `window.__timelines["<composition-id>"]`, tanpa `repeat: -1`, `Math.random()`, `Date.now()`, atau `<audio>.play()`:
- **Interaksi Nyata**:
  - *Desktop*: kursor mouse SVG bergerak smooth ke tombol target + ring klik + micro-scale tombol (`0.96 → 1`).
  - *Mobile*: ripple sentuh jari ganda vermilion di koordinat tombol + micro-scale tombol.
  - *Typing*: simulasi ketik karakter demi karakter pada input cari/form + kursor ketik (tanpa infinite CSS blink).
  - *Dropdown / Select*: simulasi klik dropdown, highlight opsi terpilih, dan nilai berubah nyata.
- **Callout Retensi**:
  - Kotak garis putus-putus vermilion (`.dash-ring`) menempel langsung pada elemen target (`position: relative`), bukan overlay SVG stretched.
  - Panah melengkung SVG selalu dimulai dengan `opacity: 0` dan hanya muncul + menggambar (`stroke-dashoffset`) tepat di timestamp VO yang menyebut targetnya (nol panah muncul dini).
  - Highlight stabilo lembut di belakang teks kunci, badge langkah (`LANGKAH 1/3`), stamp hasil (`TERSIMPAN`, `STOK KEMBALI`, `EXCEL SIAP`, `DIPULIHKAN`), dan toast notifikasi aplikasi.
  - Caption CapCut per frasa 3–6 kata dengan pill `#D9480F` + micro-pop pada kata aktif berdasarkan `WordBoundary`.
- **Kamera**: zoom-in dan pan/scroll selalu diterapkan ke kontainer inner scroll di dalam frame (`overflow: hidden`) agar border frame & safe zone tidak pernah terpotong.
- **Anti-Slop**: palet tetap `#F6F4EF`, `#FFFFFF`, `#D8D3C8`, `#17211C`, `#14533C`, `#D9480F`; font `IBM Plex Sans` + `IBM Plex Mono`; radius `4px`/`6px`; nol neon gradient, nol glassmorphism, nol emoji.

### 5. Halaman Tutorial Responsif & CI Render Release
- Halaman Tutorial mendeteksi viewport aktif (`>= 1024px` → `desktop`, `< 1024px` → `mobile`) secara otomatis saat mount dan saat resize (selama user belum memilih manual), dengan kontrol switch `Desktop (16:9)` / `Mobile (9:16)`.
- Rasio pemutar video menyesuaikan otomatis (`16:9` lebar penuh untuk Desktop; `9:16` proporsional di tengah untuk Mobile).
- Workflow GitHub Actions merender ke-10 komposisi (`ep01..05-mobile.mp4` dan `ep01..05-desktop.mp4`) dan mengunggahnya ke GitHub Release `videos-latest`. Komposisi lama yang usang dihapus agar tidak ada aset mati.

---

## Testing Decisions

1. **HyperFrames Contract Lint (Automated Seam)**: `npm run video:lint` (menjalankan `hyperframes lint`) wajib lulus **0 error** untuk seluruh 10 komposisi (memverifikasi finite timeline, font, data attributes, durasi >= audio, dan tidak ada pola terlarang).
2. **Audio & Duration Verification**: Setiap `.wav` diverifikasi via `ffprobe` agar `composition.data-duration >= audioDuration + 0.5s` dan `timings.json` memiliki cue yang monoton serta tidak tumpang tindih.
3. **Visual Keyframe Audit (Render + Frame Inspection)**: Merender komposisi secara lokal via HyperFrames CLI dan mengekstrak keyframe penting (`0.5s`, setiap beat klik/ketik/panah, dan ending) menggunakan `ffmpeg`, lalu memeriksa secara visual bahwa:
   - Nol panah/arrowhead muncul sebelum cue VO-nya.
   - Caption & elemen UI berada di dalam safe zone (Mobile `top >= 140px`, `bottom >= 230px`, `side >= 56px`; Desktop tidak menutupi tombol aksi).
   - Data angka, label tombol, dan layout identik 1:1 dengan web aplikasi.
4. **Web Build & Responsive Check**: `npm run web:build` lulus 0 error, zero console error, dan halaman Tutorial tidak memiliki horizontal overflow pada lebar `360px` (mobile) maupun `1280px+` (desktop).

---

## Out of Scope

- Rekaman layar (screen capture) langsung dari browser asli — seluruh video tetap dirender deterministik via HyperFrames HTML/GSAP agar tajam di 1080p dan mudah dirawat.
- Efek suara (SFX) berlisensi berbayar atau musik latar eksternal (fokus pada VO Bahasa Indonesia yang jernih; SFX sintetis opsional di luar scope wajib).
- Penambahan fitur bisnis baru di aplikasi web di luar sinkronisasi pemutar responsif pada halaman Tutorial.

---

## Further Notes

- Karena 10 komposisi berbagi 1 design system + 1 motion kit + 1 `timings.json`, perubahan gaya atau perbaikan bug kamera cukup dilakukan di modul bersama tanpa duplikasi logika antar episode.
- Pembuatan dan implementasi akan mengikuti urutan tiket lokal (blockers-first) sehingga setelah Tiket 01 & 02 selesai, Tiket 03–07 (EP 01–05) bisa dikerjakan paralel atau bertahap satu per satu.
