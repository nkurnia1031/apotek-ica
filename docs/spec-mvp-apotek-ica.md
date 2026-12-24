# Spesifikasi MVP Frontend Demo — Aplikasi Apotek Ica

**Versi:** 1.0

**Tanggal:** 24 Desember 2026

**Target Rilis Demo:** Sebelum Januari 2027

**Stack Frontend:** Vue 3 (Composition API, `<script setup>`) + Vite + Pinia + Vue Router + Tailwind CSS

**Penyimpanan Demo (Tanpa Backend):** `localStorage` terstruktur dengan fitur *Reset Demo Data*

## 1. Latar Belakang & Tujuan

Menggantikan alur pencatatan manual Apotek Ica (menulis di buku → menyalin ulang ke Excel harian *Laporan Penjualan*) menjadi satu aplikasi web *mobile-first* yang cepat dipakai di HP maupun laptop.

### Masalah Utama yang Diselesaikan

1. Tidak perlu lagi menyalin transaksi satu per satu dari buku ke spreadsheet.

2. Stok obat langsung berkurang otomatis saat penjualan terjadi—baik **barang satuan** maupun **obat racikan/resep**.

3. Setiap pergerakan stok dan koreksi kesalahan input bisa **dibatalkan (*reverse*)**, namun **jejak log (*audit trail*) tetap tercatat permanen**.

4. Harga jual tetap tersimpan di master barang, bisa diperbarui, dan **riwayat perubahan harga** (kapan, siapa, lama → baru) tercatat.

5. Rekap harian & bulanan langsung menampilkan **Cash**, **Transfer**, **Total Pemasukan**, **Total Pengeluaran**, dan **Pendapatan Bersih (Sisa)** sesuai struktur Excel Apotek Ica.

## 2. Keputusan Produk (Hasil `/grill-with-docs`)

| Area | Keputusan Final | Implikasi Teknis | 
| ----- | ----- | ----- | 
| **Racikan & Stok** | Racikan langsung memotong stok obat penyusunnya, selalu bisa ditelusuri kembali (*traceable*), dan bisa di-*reverse* bila salah input. | Gunakan entri `racikan_template` / daftar `components[]` pada item transaksi. Setiap potong stok menulis `stock_ledger` dengan `saleId` + `saleItemId` + `racikanName`. Reversal menulis entri kompensasi (`tipe: 'reversal'`) tanpa menghapus data lama. | 
| **Immutable Audit Log** | Semua transaksi, stok, reversal, dan perubahan harga tidak pernah di-*hard delete*. | Semua mutasi memakai pola *append-only ledger*. Status transaksi berubah menjadi `'reversed'` (atau `'active'`), disertai referensi `reversedByLogId`, `alasan`, `actor`, dan `timestamp`. | 
| **Harga Jual & Riwayat** | Harga jual bersifat tetap di master barang, bisa diupdate, dan menyimpan riwayat perubahan (*when*, *who*, *old* → *new*). | Tambahkan entitas `price_history`. Karena demo belum punya backend auth, sediakan pemilih **Akun Aktif (Simulasi Login)** sederhana di header/pengaturan (mis. `Ica`, `Admin`) untuk mengisi field `actor` secara realistis. | 
| **Pengeluaran & Modal** | Tetap disatukan dalam **Format Pengeluaran** seperti contoh Excel (`Investor`, `Belanja Uang Icha`, `Sales ...`, `Bensin`, `Makan`, dll.). | Tidak dipisah menjadi modul akuntansi kas/modal kompleks di MVP; cukup gunakan field `kategori` opsional untuk kemudahan filter, sedangkan total tetap mengikuti rumus Excel: `Pendapatan Bersih = Total Pemasukan - Total Pengeluaran`. | 
| **Teknologi** | Vue.js (SPA frontend demo). | Vue 3 + Pinia stores (`useAuthDemoStore`, `useCatalogStore`, `useSalesStore`, `useLedgerStore`, `useExpenseStore`) yang tersinkronisasi otomatis ke `localStorage`. | 

## 3. Arsitektur Data (Pinia + `localStorage`)

Semua kunci waktu disimpan dalam format ISO 8601 (`2026-12-22T11:17:00+07:00`). Nominal uang disimpan sebagai integer Rupiah (`number`).

### 3.1 `actors` (Simulasi Pengguna Aktif)

```
interface Actor {
  id: string;
  nama: string; // contoh: "Ica", "Owner / Abi"
  peran: 'kasir' | 'owner';
}

```

### 3.2 `products` (Master Barang)

Diseed dari `KATALOG STOK.xlsx` (10 SKU contoh) dan item populer dari `Data Barang Apotik.xlsx` + transaksi 22 Des 2026 (`Amlodipine 5mg`, `Amlodipine 10mg`, `Allofar 100`, `Allofar 300`, `Bidaktam`, `Cetirizine`, `Dexanta`, `Wiros`, `Gratheos`, `Dexteem Plus`, `Minyak Kapak Besar`, `Telon My Baby`, `Licokalk`, `Ketoconazole`, `Erla TM`, dll.).

```
interface Product {
  id: string;
  kode: string;        // contoh: "A0001"
  nama: string;        // contoh: "AMLODIPINE 5MG"
  sediaan: string;     // STRIP | SIRUP | CREAM | SALEP | PIECES | EKSTRAK
  satuan: string;      // BOX | BOTOL | TUBE | BUNGKUS | STRIP | PIECES
  hargaBeli: number | null;
  hargaJual: number;   // harga tetap saat ini
  stokMin: number;     // default 10 (threshold peringatan stok menipis)
  aktif: boolean;
  updatedAt: string;
  updatedBy: string;   // actor.nama
}

```

> **Catatan Stok:** `stokAkhir` **tidak** disimpan sebagai angka statis yang di-overwrite sembarangan—melainkan **dihitung deterministik (*derived getter*)** dari akumulasi seluruh entri `stock_ledger` produk tersebut:
> `stokAkhir = Σ (masuk + reversal_keluar + opname_plus) - Σ (keluar + reversal_masuk + opname_minus)`.

### 3.3 `price_history` (Immutable)

```
interface PriceHistoryEntry {
  id: string;
  productId: string;
  kodeProduk: string;
  namaProduk: string;
  hargaLama: number;
  hargaBaru: number;
  diubahPada: string;  // ISO timestamp
  diubahOleh: string;  // actor.nama
  catatan?: string;
}

```

### 3.4 `racikan_templates` (Preset Racikan Cepat)

Mempercepat input kasir untuk resep berulang seperti `R AU`, `R Pegal`, `R Demam`, `1/2 R Demam`, `R. Gatal`, `R. Gigi`, `Salep Racik`.

```
interface RacikanTemplate {
  id: string;
  nama: string;        // contoh: "R Demam"
  hargaDefault: number;
  komponen: {
    productId: string;
    qty: number;
  }[];
}

```

### 3.5 `sales` (Transaksi Penjualan — Tidak Pernah Dihapus)

```
type PaymentMethod = 'cash' | 'transfer';
type SaleStatus = 'active' | 'reversed';

interface SaleItemComponent {
  productId: string;
  kodeProduk: string;
  namaProduk: string;
  qty: number;         // qty yang dipotong per item penjualan
}

interface SaleItem {
  id: string;
  tipe: 'produk' | 'racikan';
  nama: string;        // nama barang atau nama racikan (mis. "1/2 R Demam")
  racikanTemplateId?: string;
  qty: number;         // jumlah pembelian (mis. 5 untuk "R. Demam (5)")
  hargaSatuan: number; // snapshot harga saat transaksi
  subtotal: number;
  komponen: SaleItemComponent[]; // untuk 'produk': 1 elemen (dirinya sendiri); untuk 'racikan': N bahan baku
}

interface Sale {
  id: string;          // contoh: "TRX-20261222-001"
  tanggal: string;     // YYYY-MM-DD
  waktu: string;       // HH:mm
  metode: PaymentMethod;
  total: number;
  status: SaleStatus;
  items: SaleItem[];
  dibuatOleh: string;
  dibuatPada: string;
  reversedAt?: string;
  reversedBy?: string;
  reversalReason?: string;
  reversalRefId?: string; // ID entri audit/reversal
}

```

### 3.6 `stock_ledger` (Append-Only / Immutable)

Sumber kebenaran tunggal untuk stok dan *traceability* racikan maupun koreksi.

```
type StockMovementType =
  | 'stok_awal'
  | 'masuk'
  | 'keluar_produk'
  | 'keluar_racikan'
  | 'opname_plus'
  | 'opname_minus'
  | 'reversal_masuk'
  | 'reversal_keluar';

interface StockLedgerEntry {
  id: string;
  productId: string;
  kodeProduk: string;
  namaProduk: string;
  tipe: StockMovementType;
  qtyDelta: number;     // positif menambah stok, negatif mengurangi stok
  referensiTipe: 'init' | 'sale' | 'restock' | 'opname' | 'reversal';
  referensiId: string;  // mis. TRX-20261222-001
  labelSumber: string;  // mis. "Racikan: 1/2 R Demam (TRX-20261222-004)"
  catatan?: string;
  dibuatOleh: string;
  dibuatPada: string;
  reversesEntryId?: string; // jika ini entri pembatalan atas entry sebelumnya
}

```

### 3.7 `expenses` (Pengeluaran — Reversible, Append-Only Status)

```
interface Expense {
  id: string;           // contoh: "EXP-20261222-001"
  tanggal: string;      // YYYY-MM-DD
  keterangan: string;   // sesuai Excel: "Sales Madu Enak", "Bensin Belanja", "Investor", dll.
  nominal: number;
  kategori: 'belanja_sales' | 'operasional' | 'makan' | 'modal_investor' | 'lainnya';
  status: 'active' | 'reversed';
  dibuatOleh: string;
  dibuatPada: string;
  reversedAt?: string;
  reversedBy?: string;
  reversalReason?: string;
}

```

## 4. Peta Halaman & Alur Pengguna (Vue Router)

Layout responsif: **Bottom Navigation Bar** di layar HP (`< 768px`) dan **Left Sidebar** di layar laptop/desktop (`>= 768px`). Di bagian atas (Topbar) selalu tampil: **Tanggal Aktif**, **Pengguna Aktif** (dropdown switch `Ica` / `Owner` untuk audit trail demo), dan indikator **Total Pemasukan Hari Ini**.

1. **`/kasir` — Kasir & Transaksi Harian (Default Route)**

   * Pencarian cepat produk (nama/kode) + tab **Racikan / Resep** (bisa pilih preset racikan atau buat racikan custom dengan memilih obat penyusun & takarannya).

   * Validasi & peringatan jelas jika stok obat komponen tidak mencukupi (tetap bisa disimpan dengan konfirmasi atau diblokir sesuai toggle pengaturan demo, default: *warning + izinkan minus tercatat* agar pelayanan kasir tidak macet saat stok opname belum sinkron).

   * Pilihan pembayaran **Cash / Transfer**.

   * Panel **Riwayat Transaksi Hari Ini** di bawah/samping dengan badge status `Aktif` / `Dibatalkan (Reversed)`, tombol **Detail Jejak Stok**, dan tombol **Batalkan / Reverse** (wajib isi alasan).

2. **`/stok` — Inventori & Jejak Stok**

   * Tabel master barang: Kode, Nama, Sediaan/Satuan, Harga Jual, Stok Awal, Masuk, Keluar, **Stok Akhir**, Status (`Aman` / `Menipis` / `Habis`).

   * Filter cepat: *Semua*, *Stok Menipis*, *Kosong*, plus kotak pencarian.

   * Aksi per barang:

     * **+ Stok Masuk** (restock barang datang).

     * **Opname / Koreksi** (tambah/kurang manual dengan alasan wajib).

     * **Edit Harga** (simpan harga baru + catat ke `price_history`).

     * **Riwayat & Audit** (drawer/modal berisi 2 tab: *Kartu Stok / Ledger* yang menampilkan racikan/transaksi mana yang memotong stok + tombol reverse untuk entri restock/opname, dan *Riwayat Perubahan Harga*).

3. **`/pengeluaran` — Pengeluaran Harian**

   * Form input cepat meniru kolom kanan Excel (`Keterangan`, `Nominal`, `Kategori` opsional, `Tanggal`).

   * Daftar pengeluaran harian dengan tombol **Batalkan / Reverse** (wajib isi alasan; baris tetap tampil dicoret/muted dengan label `Dibatalkan` dan tidak dihitung ke total).

4. **`/laporan` — Rekap & Export**

   * Filter: **Harian** (date picker, default `2026-12-22` atau hari ini) dan **Bulanan** (pilih bulan).

   * 5 Kartu KPI meniru format Excel: **Total Cash**, **Total Transfer**, **Total Pemasukan**, **Total Pengeluaran**, **Pendapatan Bersih (Sisa)**.

   * Tabel ringkas Pemasukan (aktif saja; opsi toggle *Tampilkan transaksi dibatalkan*) & Pengeluaran berdampingan.

   * Tombol **Export CSV** (format siap dibuka di Excel, 1 file Pemasukan + Pengeluaran harian sesuai template Ica).

5. **`/audit` — Log Aktivitas Sistem (Global Audit Trail)**

   * Timeline terpadu semua kejadian penting: transaksi baru, pemotongan stok dari racikan, reversal transaksi/pengeluaran/stok, dan perubahan harga—lengkap dengan filter tipe, pencarian, tanggal, siapa (`actor`), dan tautan cepat ke item terkait.

## 5. Seed Data Demo (Realistis dari Folder `apotek-ica`)

Agar demo langsung terasa nyata saat dibuka Ica:

* **Master Produk**: 10 SKU dari `KATALOG STOK.xlsx` (`A0001`–`A0010`) ditambah ±10 item dari screenshot 22 Des 2026 (`Amlodipine 10mg HJ`, `Minyak Kapak Besar`, `Telon My Baby`, `Ketoconazole`, `Licokalk`, `Erla TM`, `Cotton Bud`, `Tissu`, `Pixy Cream`, `Repass`) lengkap dengan stok awal dan harga jual simulasi.

* **Preset Racikan**: `R Demam`, `1/2 R Demam`, `R Pegal`, `1/2 R Pegal`, `R AU`, `R. Gatal`, `R. Gigi`, `Salep Racik` (masing-masing memetakan komponen obat nyata).

* **Transaksi & Pengeluaran Contoh (`22 Des 2026`)**: Diambil langsung dari screenshot Excel *Laporan Penjualan Bulan Desember.xlsx* (mis. `R AU` Rp55.000 Transfer, `Amlo 10 HJ` Rp8.000 Transfer, `Minyak Kapak Besar` Rp45.000 Transfer, `Makan Ber2` Rp40.000, `Investor` Rp500.000, `Sales Madu Enak` Rp237.000, `Bensin Belanja` Rp30.000, `Belanja Uang Icha` Rp400.000).

## 6. Di Luar Cakupan MVP Frontend Demo

* Autentikasi password / JWT & backend API / database cloud (Supabase/Firebase).

* Import langsung file binary `.xlsb` dan 1.549 baris sekaligus secara server-side (di demo cukup subset + form tambah barang baru).

* Scan barcode & cetak struk printer thermal.

* Multi-cabang apotek.