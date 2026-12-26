# 08: Halaman Tutorial Responsif (Auto-Detect Desktop 16:9 & Mobile 9:16)

**What to build:** Memperbarui halaman Tutorial di aplikasi web agar setiap episode memiliki dua sumber video (`desktop` 16:9 dan `mobile` 9:16), secara otomatis memilih versi yang cocok dengan ukuran layar pengguna (`>= 1024px` → Desktop, `< 1024px` → Mobile) termasuk saat jendela di-resize, menyediakan tombol switch manual `Desktop (16:9)` / `Mobile (9:16)`, menyesuaikan rasio kotak pemutar video secara proporsional, serta menyinkronkan judul, durasi, ringkasan, dan daftar highlight dengan 5 episode v2 terbaru.

**Blocked by:** 03: EP 01 — Kasir Cepat: Barang & Resep 1-Klik (Mobile + Desktop), 04: EP 02 — Salah Input? Edit & Hapus Aman + Audit Log (Mobile + Desktop), 05: EP 03 — Stok, Expired Date (FEFO) & Barang Masuk Supplier (Mobile + Desktop), 06: EP 04 — Pengeluaran, Rekap & Export Excel Rapi (Mobile + Desktop), 07: EP 05 — Kelola Master Data & Hapus Aman Soft Delete (Mobile + Desktop)

**Status:** ready-for-agent

- [ ] Membuka `/tutorial` pada viewport desktop (`>= 1024px`) otomatis memuat video versi `desktop` (`16:9`) dengan kontainer `aspect-video`.
- [ ] Membuka `/tutorial` pada viewport mobile (`< 1024px`) otomatis memuat video versi `mobile` (`9:16`) dengan kontainer `aspect-[9/16]` tanpa horizontal overflow di `360px`.
- [ ] Pengguna dapat mengganti mode `Desktop (16:9)` / `Mobile (9:16)` secara manual dan video langsung berganti mulus.
- [ ] Metadata 5 episode (judul, durasi, highlight, target route) 100% sesuai dengan seri v2 terbaru.
- [ ] `npm run web:build` lulus 0 error tanpa console warning/error.
