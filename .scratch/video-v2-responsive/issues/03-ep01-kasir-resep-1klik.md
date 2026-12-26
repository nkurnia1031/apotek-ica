# 03: EP 01 — Kasir Cepat: Barang & Resep 1-Klik (Mobile + Desktop)

**What to build:** Membuat komposisi video EP 01 dalam dua versi (Mobile `9:16` dan Desktop `16:9`) yang memperagakan alur Kasir terbaru secara rinci dan realistis: mengetik pencarian obat di tab Barang lalu klik `+` (stok otomatis FEFO), pindah ke tab Resep / Racikan lalu 1-klik `R Demam` langsung masuk keranjang (menegaskan tidak perlu ketik ulang), membuka `+ Resep Lain` dengan centang *"Simpan ke daftar resep"*, memilih Cash/Transfer, membuka `+ Tambah Diskon`, menekan `Simpan Transaksi`, lalu menekan `Export Excel (.xlsx)` di tabel Penjualan harian.

**Blocked by:** 01: Produksi VO Bahasa Indonesia & Word-Level Timings (EP 01–05), 02: Dual-Viewport Design System & CapCut Motion Kit (Mobile 9:16 + Desktop 16:9)

**Status:** ready-for-agent

- [x] Kedua versi (`mobile` 9:16 dan `desktop` 16:9) memakai data seed aktual, label tombol identik dengan Kasir terbaru, dan nol elemen Piutang/Terhutang maupun bahan potong stok resep.
- [x] Interaksi ketik di kotak cari, tap/klik obat & resep 1-klik, centang simpan resep, diskon, simpan transaksi, dan export Excel tersinkronisasi tepat dengan cue VO EP 01.
- [x] `npm run video:lint` lulus 0 error untuk kedua komposisi EP 01 dan `data-duration >= audioDuration + 0.5s`.
- [x] Audit visual keyframe mengonfirmasi nol panah muncul dini, nol teks terpotong, dan safe zone aman.
