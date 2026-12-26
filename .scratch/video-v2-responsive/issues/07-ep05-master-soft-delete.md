# 07: EP 05 — Kelola Master Data & Hapus Aman Soft Delete (Mobile + Desktop)

**What to build:** Membuat komposisi video EP 05 dalam dua versi (Mobile `9:16` dan Desktop `16:9`) yang menjelaskan pengelolaan master data tanpa merusak riwayat: di tab `Stok` klik `+ Obat` untuk menambah obat baru, pindah ke sub-tab `Resep / Racikan` untuk menambah resep (hanya nama & harga, tanpa bahan obat), klik `Hapus` (soft delete, bukan "Arsip"), centang `Tampilkan terhapus` lalu klik `Pulihkan` agar data aktif kembali, dan terakhir membuka `Pengguna Aktif → Kelola` untuk menambah atau menonaktifkan kasir.

**Blocked by:** 01: Produksi VO Bahasa Indonesia & Word-Level Timings (EP 01–05), 02: Dual-Viewport Design System & CapCut Motion Kit (Mobile 9:16 + Desktop 16:9)

**Status:** ready-for-agent

- [ ] Kedua versi memakai label `Hapus`, `[TERHAPUS]`, `Tampilkan terhapus`, dan `Pulihkan` (nol kata *Arsip*, nol komponen bahan resep, nol Piutang/Terhutang).
- [ ] Alur `+ Obat`, kelola `Resep / Racikan`, soft delete + `Pulihkan`, dan modal `Kelola Pengguna` tersinkronisasi tepat dengan cue VO EP 05.
- [ ] `npm run video:lint` lulus 0 error untuk kedua komposisi EP 05 dan `data-duration >= audioDuration + 0.5s`.
- [ ] Audit visual keyframe lolos tanpa elemen keluar safe zone atau panah dini.
