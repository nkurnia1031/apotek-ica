# 06: EP 04 — Pengeluaran, Rekap & Export Excel Rapi (Mobile + Desktop)

**What to build:** Membuat komposisi video EP 04 dalam dua versi (Mobile `9:16` dan Desktop `16:9`) yang memandu tutup kas harian/bulanan: membuka tab `Pengeluaran` untuk memilih kategori familiar (`Investor`, `Belanja Uang Icha`, `Sales`, `Bensin`, `Makan`), mengetik keterangan dan nominal lalu simpan, berpindah ke tab `Laporan` (toggle `Harian` / `Bulanan`), menyorot 5 KPI otomatis (`Total Cash`, `Total Transfer`, `Diskon`, `Pengeluaran`, `Sisa / Bersih` — tanpa Piutang/Hutang), lalu menekan `Export Excel (.xlsx)` lengkap dengan preview kartu 3 sheet terformat rapi (`Ringkasan & Arus Kas`, `Detail Penjualan`, `Detail Pengeluaran`).

**Blocked by:** 01: Produksi VO Bahasa Indonesia & Word-Level Timings (EP 01–05), 02: Dual-Viewport Design System & CapCut Motion Kit (Mobile 9:16 + Desktop 16:9)

**Status:** ready-for-agent

- [x] Kedua versi menampilkan 5 KPI Laporan terbaru (tanpa Piutang/Hutang Supplier) dan daftar Pengeluaran dengan kategori familiar Excel.
- [x] Simulasi pilih kategori, ketik nominal, pindah ke Laporan, dan klik `Export Excel (.xlsx)` + preview 3 sheet rapi tersinkronisasi tepat dengan cue VO EP 04.
- [x] `npm run video:lint` lulus 0 error untuk kedua komposisi EP 04 dan `data-duration >= audioDuration + 0.5s`.
- [x] Audit visual keyframe lolos tanpa tumpang tindih atau panah muncul dini.
