# 04: EP 02 — Salah Input? Edit & Hapus Aman + Audit Log (Mobile + Desktop)

**What to build:** Membuat komposisi video EP 02 dalam dua versi (Mobile `9:16` dan Desktop `16:9`) yang menjelaskan cara koreksi transaksi yang familiar dan aman: di tabel Penjualan Kasir, kasir menekan `Hapus` (atau `Edit`), mengisi alasan batal secara realistis di modal konfirmasi, melihat nota lama berubah menjadi `BATAL` (dicoret, tetap tersimpan dengan konsep reverse) sementara stok obat otomatis kembali ke batch expired semula, lalu membuka tab `Audit Log` untuk memperlihatkan catatan permanen lengkap dengan aktor dan jam.

**Blocked by:** 01: Produksi VO Bahasa Indonesia & Word-Level Timings (EP 01–05), 02: Dual-Viewport Design System & CapCut Motion Kit (Mobile 9:16 + Desktop 16:9)

**Status:** ready-for-agent

- [x] Kedua versi menampilkan tombol familiar `Edit` dan `Hapus` (bukan tombol "Reverse") sambil memperlihatkan konsep reverse di balik layar (nota dicoret `BATAL`, stok balik ke batch ED semula).
- [x] Simulasi ketik alasan batal, klik konfirmasi, stamp `STOK KEMBALI`, dan perpindahan ke tab `Audit` tersinkronisasi dengan cue VO EP 02.
- [x] `npm run video:lint` lulus 0 error untuk kedua komposisi EP 02 dan `data-duration >= audioDuration + 0.5s`.
- [x] Audit visual keyframe lolos tanpa tumpang tindih atau panah muncul dini.
