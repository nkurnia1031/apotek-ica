# 05: EP 03 — Stok, Expired Date (FEFO) & Barang Masuk Supplier (Mobile + Desktop)

**What to build:** Membuat komposisi video EP 03 dalam dua versi (Mobile `9:16` dan Desktop `16:9`) yang memandu pengelolaan stok modern: membaca daftar Stok dengan indikator stok tipis & tanggal expired terdekat, berpindah ke sub-tab `Barang Masuk` untuk mencatat Nota Supplier (ketik No. Nota, pilih Supplier, isi Qty, Tgl Expired, Harga Beli — tanpa opsi tempo/hutang supplier) sehingga stok bertambah pada batch ED terkait, lalu klik `Edit Harga` pada `AMLODIPINE 10MG HJ`, mengisi harga baru, dan membuka drawer `Riwayat Harga` sambil menegaskan nota lama tetap mengunci harga saat transaksi.

**Blocked by:** 01: Produksi VO Bahasa Indonesia & Word-Level Timings (EP 01–05), 02: Dual-Viewport Design System & CapCut Motion Kit (Mobile 9:16 + Desktop 16:9)

**Status:** ready-for-agent

- [x] Kedua versi menampilkan sub-tab `Daftar Stok` dan `Barang Masuk` yang identik dengan StokView terbaru (tanpa opsi Tempo/Hutang Supplier).
- [x] Simulasi pengisian Nota Supplier (termasuk Tgl Expired) dan Edit Harga `AMLODIPINE 10MG HJ` + drawer `Riwayat Harga` tersinkronisasi tepat dengan cue VO EP 03.
- [x] `npm run video:lint` lulus 0 error untuk kedua komposisi EP 03 dan `data-duration >= audioDuration + 0.5s`.
- [x] Audit visual keyframe lolos tanpa elemen keluar safe zone atau panah dini.
