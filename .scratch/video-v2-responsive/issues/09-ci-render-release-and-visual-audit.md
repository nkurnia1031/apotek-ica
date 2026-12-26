# 09: Pipeline CI Render 10 MP4, Cleanup Aset Lama & Audit Visual Final

**What to build:** Memperbarui skrip render lokal dan workflow GitHub Actions agar merender seluruh 10 komposisi v2 (`5 episode × 2 format: mobile & desktop`) dan mempublikasikannya ke GitHub Release `videos-latest`, menghapus komposisi/VO lama yang sudah tidak dipakai agar lint bersih, serta menjalankan audit visual keyframe dan verifikasi end-to-end sebelum rilis.

**Blocked by:** 03: EP 01 — Kasir Cepat: Barang & Resep 1-Klik (Mobile + Desktop), 04: EP 02 — Salah Input? Edit & Hapus Aman + Audit Log (Mobile + Desktop), 05: EP 03 — Stok, Expired Date (FEFO) & Barang Masuk Supplier (Mobile + Desktop), 06: EP 04 — Pengeluaran, Rekap & Export Excel Rapi (Mobile + Desktop), 07: EP 05 — Kelola Master Data & Hapus Aman Soft Delete (Mobile + Desktop), 08: Halaman Tutorial Responsif (Auto-Detect Desktop 16:9 & Mobile 9:16)

**Status:** ready-for-agent

- [x] Seluruh komposisi dan VO v1 yang sudah usang dibersihkan sehingga tidak ada aset yatim.
- [x] `npm run video:lint` lulus 0 error untuk seluruh 10 komposisi v2.
- [x] Skrip `package.json` video dan `.github/workflows/render-videos.yml` mendukung render 10 MP4 (`ep01..05` × `mobile`/`desktop`, plus input filter per episode & format) dan upload ke GitHub Release `videos-latest`.
- [x] Minimal 1 episode penuh (Desktop & Mobile) dirender lokal dan diperiksa keyframe-nya untuk memastikan kualitas visual 100% identik & bersih.
- [x] `npm run web:build` dan `graphify update .` lulus bersih.
