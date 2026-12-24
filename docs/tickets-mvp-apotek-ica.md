# Tickets MVP Apotek Ica (v2)

## Completed (v1 Baseline)
- `MVP-01` s/d `MVP-08`: Setup Vue 3 + Vite + Pinia + Tailwind, Kasir dasar, Kartu Stok append-only, Pengeluaran, Rekap & CSV, Audit Log, Tutorial Video Hub (`TutorialView.vue`).

## v2 Sprint — Perbaikan UI, Full CRUD, Diskon, Piutang & Video Sync

### MVP-09 — Fix CSS Cascade & Mobile Layout Ergonomics
- **Masalah**: `.field` unlayered menimpa `w-14` (select bahan racikan gepeng) dan `w-auto` (header mobile meluber ke kanan).
- **Solusi**: Bungkus `.btn*`, `.field`, `.label`, `.panel`, `.th`, `.td` dalam `@layer components`; susun header mobile `AppShell.vue` menjadi 2 baris rapi tanpa overflow horizontal; perbaiki baris bahan racikan (`select flex-1 min-w-0`, `qty w-16 shrink-0`).
- **Done criteria**: Tidak ada horizontal scroll di lebar 360px; dropdown nama obat di bahan racikan terbaca penuh.

### MVP-10 — Full CRUD Master Obat (Edit, Arsip, Pulihkan)
- **Cakupan**: Tambah `updateProduct`, `archiveProduct`, `restoreProduct` di `stores/apotek.js` + modal Edit Obat & toggle *Tampilkan Arsip* di `StokView.vue`.
- **Done criteria**: Obat arsip hilang dari katalog Kasir, tapi nota & kartu stok lama tetap utuh; ubah harga lewat Edit tetap menulis `priceHistory`.

### MVP-11 — Full CRUD Preset Racikan & Komponen
- **Cakupan**: Tambah `addRacikanTemplate`, `updateRacikanTemplate`, `archiveRacikanTemplate`, `restoreRacikanTemplate` di store; tambah sub-tab **Preset Racikan** di `StokView.vue` + shortcut `Kelola Preset` dari `KasirView.vue`.
- **Done criteria**: Kasir/owner bisa menambah, mengedit bahan & qty, mengarsipkan, dan memulihkan preset racikan; langsung muncul di tab Racikan Kasir.

### MVP-12 — Edit Nota Penjualan (Reverse + Entry Baru) & CRUD Aktor
- **Cakupan**: Tombol `Edit` di daftar nota `KasirView.vue` memuat item/diskon/metode ke keranjang dalam mode edit, lalu saat disimpan otomatis mengeksekusi `reverseSale` + `createSale`. Tambah modal **Kelola Pengguna** di `AppShell.vue` (tambah/edit/arsip aktor).
- **Done criteria**: Edit nota menjaga 100% riwayat audit & stok ledger; aktor baru langsung bisa dipilih.

### MVP-13 — Diskon Transaksi (Rp / %)
- **Cakupan**: Kontrol diskon di keranjang `KasirView.vue` (toggle `Rp` / `%`), tampilkan subtotal kotor, potongan diskon, dan total akhir; simpan snapshot diskon di record `sales`, tampilkan di Detail Nota, `LaporanView.vue`, dan CSV.
- **Done criteria**: Diskon persen & rupiah terhitung akurat, tidak melebihi subtotal, dan tidak mengubah harga master obat.

### MVP-14 — Transaksi Terhutang (Piutang / Kasbon) & Pelunasan
- **Cakupan**: Opsi metode `Terhutang` di `KasirView.vue` (nama pelanggan wajib, jatuh tempo, DP opsional), fungsi `payDebt` append-only di store, modal pelunasan/cicilan di `KasirView.vue` & `LaporanView.vue`, KPI Piutang Aktif di Rekap, dan pembaruan `apps/api/schema.sql`.
- **Done criteria**: Penjualan terhutang langsung memotong stok, DP/cicilan masuk ke total Cash/Transfer sesuai metode bayar, sisa tampil di Piutang Aktif, dan log pelunasan muncul di `AuditView.vue`.

### MVP-15 — Sinkronisasi Seri Video HyperFrames (EP 01–05) & Build Check
- **Cakupan**: Generate VO WAV EP 05 (`ep05_crud_diskon_hutang.wav`), buat `compositions/ep05-crud-diskon-hutang.html` + `ep05.srt`, perbarui counter EP 01–04 (`01/05`..`04/05`), tambahkan EP 05 ke `TutorialView.vue`, dan verifikasi `npm run build` di `apps/web/`.
- **Done criteria**: `npm run web:build` exit 0; seluruh 5 komposisi lolos audit kontrak HyperFrames.


## Batch v3 — FEFO Expired Date & Penerimaan Barang (Nota Supplier)

- [x] **T-020 — FEFO Batch Derivation di `stockLedger`**
  - Tambah `expiredDate` pada entri `stockLedger`, helper `getExpiryStatus`, `getProductBatches`, `getDefaultFefoDate`, `getNearestExpiry`, `nearExpiryCount`.
  - Pastikan `reverseSale` & `reverseLedgerEntry` mempertahankan `expiredDate` asal.
- [x] **T-021 — Sinkronisasi Tanggal Expired di `KasirView`**
  - Auto-fill batch FEFO terdekat pada item SKU & bahan Racikan, sediakan dropdown pilih batch ED, blokir batch `EXPIRED`, tampilkan `ED` di Detail Nota.
- [x] **T-022 — Penerimaan Barang Masuk (Nota Supplier) di `StokView`**
  - Sub-tab `Barang Masuk` dengan form nota supplier (Tanggal, No. Nota, Supplier/PBF, Lunas/Tempo, item + Qty + Tgl Expired + Harga Beli) + riwayat nota + `reverseReceipt` + filter `Dekat ED` & ringkasan FEFO di drawer Jejak.
- [x] **T-023 — Sinkronisasi Schema Backend (`apps/api/schema.sql`)**
  - Tambah kolom `expired_date` + index `idx_stock_ledger_fefo` di `stock_ledger`, serta tabel `stock_receipts` dan `stock_receipt_items`.