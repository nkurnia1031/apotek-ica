# Tracer-Bullet Tickets — MVP Frontend Demo Apotek Ica (Vue 3)

Mengikuti alur `ask-matt` → `/to-spec` → `/to-tickets` → `/implement`.

Setiap tiket dirancang *vertical slice* (bisa diverifikasi di browser setelah selesai), lengkap dengan dependensi (`Blocked by` / `Blocks`) agar dapat dikerjakan berurutan atau paralel bila tidak saling memblokir.

## Ringkasan Urutan Dependensi

```
T-01 (Bootstrap Vue 3 + Layout + Actor Switcher)
 ├── T-02 (Seed Data + Pinia Stores + Append-Only Ledger Engine)
 │    ├── T-03 (Stok Barang: Tabel, Restock, Opname, Kartu Stok)
 │    │    └── T-04 (Edit Harga Jual + Price History Audit)
 │    ├── T-05 (Kasir: Penjualan Produk Satuan + Cash/Transfer)
 │    │    └── T-06 (Kasir: Racikan / Resep + Potong Stok Komponen)
 │    │         └── T-07 (Reversal Transaksi & Traceability Racikan)
 │    ├── T-08 (Pengeluaran Harian + Reversal)
 │    └── T-09 (Rekap & Laporan Harian/Bulanan + Export CSV)
 └── T-10 (Halaman Global Audit Log + Reset Demo + Polish Mobile)
      (Blocked by: T-04, T-07, T-08, T-09)

```

## T-01: Bootstrap Proyek Vue 3, Routing & Shell Responsif

* **Blocked by:** —

* **Blocks:** T-02, T-10

* **Ruang Lingkup:**

  * Inisialisasi proyek Vite + Vue 3 (`<script setup>`) + Pinia + Vue Router + Tailwind CSS.

  * Setup 5 route: `/kasir` (default), `/stok`, `/pengeluaran`, `/laporan`, `/audit`.

  * Bangun `AppShell.vue` responsif: Bottom Navigation di mobile (`< 768px`) dan Sidebar di desktop (`>= 768px`).

  * Topbar menampilkan tanggal aktif, badge **Actor Aktif** (dropdown switch simulasi pengguna: `Ica` / `Owner`), dan placeholder tombol *Reset Data Demo*.

* **Acceptance Criteria:**

  * \[ \] Navigasi antar 5 halaman berjalan mulus tanpa reload.

  * \[ \] Layout rapi dan nyaman disentuh di viewport 390×844 (HP) maupun 1280×720 (laptop).

  * \[ \] Mengganti *Actor Aktif* memperbarui state global dan tersimpan di `localStorage`.

## T-02: Domain Stores, Append-Only Ledger Engine & Seed Data Nyata

* **Blocked by:** T-01

* **Blocks:** T-03, T-04, T-05, T-06, T-08, T-09

* **Ruang Lingkup:**

  * Buat Pinia stores: `authDemo`, `catalog`, `ledger`, `sales`, `expenses`.

  * Buat helper deterministik `getProductStock(productId)` yang menghitung stok akhir murni dari penjumlahan `stock_ledger` (bukan field angka statis).

  * Siapkan file `src/data/seed.ts` berisi:

    * 10 SKU dari `KATALOG STOK.xlsx` (`A0001`–`A0010`) + ±10 produk populer dari screenshot `22 Des 2026`.

    * Preset racikan (`R Demam`, `1/2 R Demam`, `R Pegal`, `R AU`, `R. Gatal`, `R. Gigi`, `Salep Racik`) beserta daftar komponen obatnya.

    * Data contoh transaksi & pengeluaran tanggal `2026-12-22`.

  * Persistensi otomatis semua store ke `localStorage` + fungsi `resetDemoData()`.

* **Acceptance Criteria:**

  * \[ \] Saat pertama dibuka (localStorage kosong), seed data langsung termuat otomatis.

  * \[ \] Refresh browser mempertahankan seluruh perubahan data.

  * \[ \] Tombol *Reset Data Demo* mengembalikan kondisi ke seed awal.

## T-03: Halaman Stok Barang (Master, Restock, Opname & Kartu Stok)

* **Blocked by:** T-02

* **Blocks:** T-04, T-07

* **Ruang Lingkup:**

  * Tabel inventori lengkap: Kode, Nama, Sediaan/Satuan, Harga Jual, Stok Awal, Masuk, Keluar, **Stok Akhir**, dan badge status (`Aman`, `Menipis`, `Habis`).

  * Pencarian real-time + filter status (`Semua`, `Menipis`, `Habis`).

  * Modal **+ Barang Baru**, **+ Stok Masuk (Restock)**, dan **Opname / Koreksi** (wajib alasan).

  * Drawer/modal **Kartu Stok** per barang yang menampilkan seluruh baris `stock_ledger` kronologis (sumber transaksi/racikan, qty `+/-`, actor, timestamp).

  * Tombol **Reverse** untuk entri `masuk` atau `opname` yang salah input (wajib isi alasan, menulis `reversal_masuk`/`reversal_keluar`).

* **Acceptance Criteria:**

  * \[ \] Restock/opname langsung memperbarui kolom Stok Akhir secara real-time.

  * \[ \] Reversal restock/opname mengembalikan stok dan tetap menampilkan entri lama + entri reversal di Kartu Stok.

## T-04: Update Harga Jual & Riwayat Perubahan Harga (*Price History*)

* **Blocked by:** T-03

* **Blocks:** T-10

* **Ruang Lingkup:**

  * Modal **Edit Harga** pada setiap produk (input harga baru + catatan opsional).

  * Saat harga berubah, otomatis membuat entri baru di `price_history` berisi `hargaLama`, `hargaBaru`, `diubahPada` (timestamp), `diubahOleh` (`actor.nama`), dan `catatan`.

  * Tab **Riwayat Harga** di dalam drawer Detail Barang menampilkan tabel perubahan dari terbaru ke terlama.

* **Acceptance Criteria:**

  * \[ \] Tidak bisa menyimpan jika harga baru sama dengan harga lama atau negatif.

  * \[ \] Perubahan harga oleh `Ica` lalu oleh `Owner` keduanya tercatat jelas dengan nama actor dan waktu berbeda.

  * \[ \] Transaksi penjualan yang sudah tersimpan sebelumnya **tidak ikut berubah** nominalnya (menggunakan snapshot harga saat transaksi).

## T-05: Halaman Kasir — Penjualan Barang Satuan & Pembayaran Cash/Transfer

* **Blocked by:** T-02

* **Blocks:** T-06, T-07

* **Ruang Lingkup:**

  * Form kasir cepat: kolom cari obat, tombol tambah ke keranjang, ubah qty, tampilkan harga tetap & subtotal.

  * Pilihan metode pembayaran **Cash** atau **Transfer**.

  * Saat **Simpan Transaksi**:

    * Menyimpan dokumen `Sale` baru dengan status `active`.

    * Otomatis menulis entri `keluar_produk` di `stock_ledger` untuk setiap barang yang terjual.

  * Daftar **Transaksi Hari Ini** di halaman Kasir.

* **Acceptance Criteria:**

  * \[ \] Transaksi tersimpan langsung mengurangi Stok Akhir di halaman `/stok`.

  * \[ \] Jika stok kurang dari qty diminta, muncul indikator peringatan jelas (pengguna tetap diberi tahu sebelum menyimpan).

  * \[ \] Kartu stok produk menampilkan nomor transaksi `TRX-...` sebagai sumber pengurangan.

## T-06: Halaman Kasir — Input Racikan / Resep & Pemotongan Stok Komponen

* **Blocked by:** T-05

* **Blocks:** T-07

* **Ruang Lingkup:**

  * Toggle mode di Kasir: **Barang Satuan** | **Racikan / Resep**.

  * Opsi 1: Pilih dari **Preset Racikan** (otomatis mengisi nama, harga default, dan daftar komponen obat + takaran).

  * Opsi 2: **Racikan Custom** (ketik nama resep bebas, harga jual manual, lalu pilih ≥ 1 obat dari katalog + qty yang terpakai).

  * Mendukung pembelian beberapa paket sekaligus (mis. `R. Demam (5)` mengalikan qty komponen dengan 5).

  * Saat simpan transaksi, setiap komponen menulis entri `keluar_racikan` di `stock_ledger` dengan `labelSumber` eksplisit: `"Racikan: <Nama Racikan> (<No. TRX>)"`.

* **Acceptance Criteria:**

  * \[ \] Satu transaksi racikan dengan 3 obat komponen langsung memotong stok ketiga obat tersebut sesuai takaran × qty racikan.

  * \[ \] Saat membuka Kartu Stok salah satu obat komponen, terlihat jelas **racikan mana** dan **transaksi mana** yang memotong stoknya.

## T-07: Reversal Transaksi Penjualan & Penelusuran Balik (*Traceability*)

* **Blocked by:** T-06

* **Blocks:** T-10

* **Ruang Lingkup:**

  * Modal **Detail Transaksi** menampilkan daftar item, khusus untuk item racikan dapat di-expand untuk melihat rincian obat komponen & jumlah stok yang dipotong.

  * Tombol **Batalkan / Reverse Transaksi** pada transaksi berstatus `active` (wajib mengisi `alasan`).

  * Saat di-*reverse*:

    * Status `Sale` berubah menjadi `reversed`, tercatat `reversedAt`, `reversedBy`, dan `reversalReason`.

    * Untuk **setiap** entri `stock_ledger` (`keluar_produk` maupun `keluar_racikan`) milik transaksi tersebut, otomatis ditambahkan entri kompensasi `reversal_masuk` yang merujuk `reversesEntryId`.

  * Transaksi yang sudah `reversed` tidak bisa di-*reverse* dua kali dan tetap terlihat di daftar dengan badge merah `Dibatalkan`.

* **Acceptance Criteria:**

  * \[ \] Setelah racikan di-*reverse*, stok semua obat penyusun kembali persis ke angka sebelum transaksi.

  * \[ \] Log pemotongan awal **tidak hilang** di Kartu Stok; muncul baris baru `reversal_masuk` tepat di atas/kronologisnya dengan alasan & nama actor.

  * \[ \] Angka Total Cash / Total Transfer di rekap otomatis mengecualikan transaksi yang di-*reverse*.

## T-08: Halaman Pengeluaran Harian & Reversal

* **Blocked by:** T-02

* **Blocks:** T-09, T-10

* **Ruang Lingkup:**

  * Form input cepat meniru Excel (`Tanggal`, `Keterangan`, `Nominal`, `Kategori`: *Belanja / Sales*, *Operasional / Bensin*, *Makan*, *Investor / Modal*, *Lainnya*).

  * Daftar pengeluaran harian dengan filter tanggal & kategori.

  * Tombol **Batalkan / Reverse** (wajib alasan) — status berubah `reversed`, baris tetap tercatat namun tidak dihitung ke total pengeluaran.

* **Acceptance Criteria:**

  * \[ \] Menambah pengeluaran (`Investor`, `Sales Madu Enak`, `Bensin`, dll.) langsung memperbarui Total Pengeluaran & Pendapatan Bersih.

  * \[ \] Reversal pengeluaran langsung mengoreksi total dan mempertahankan jejak alasan & actor.

## T-09: Halaman Rekap & Laporan (Harian / Bulanan) + Export CSV

* **Blocked by:** T-02, T-08

* **Blocks:** T-10

* **Ruang Lingkup:**

  * Switch periode: **Harian** (date picker) dan **Bulanan** (month picker).

  * 5 Kartu KPI meniru Excel: **Total Cash**, **Total Transfer**, **Total Pemasukan**, **Total Pengeluaran**, **Pendapatan Bersih (Sisa)**.

  * Tabel ringkasan berdampingan: *Pemasukan Penjualan* (kiri) dan *Pengeluaran* (kanan), lengkap dengan toggle *Tampilkan entri dibatalkan*.

  * Tombol **Export CSV** (format UTF-8 BOM agar rapi saat dibuka langsung di Microsoft Excel).

* **Acceptance Criteria:**

  * \[ \] Angka pada tanggal `2026-12-22` konsisten dengan seed transaksi & pengeluaran aktif hari itu.

  * \[ \] File CSV hasil export berhasil diunduh dan berisi kolom sesuai template Excel Ica plus kolom status (`active`/`reversed`).

## T-10: Halaman Global Audit Log & Polish Akhir Demo

* **Blocked by:** T-04, T-07, T-08, T-09

* **Blocks:** —

* **Ruang Lingkup:**

  * Halaman `/audit` menampilkan timeline kronologis terpadu dari:

    * Transaksi & Reversal Penjualan

    * Pergerakan Stok (masuk, keluar produk, keluar racikan, opname, reversal)

    * Pengeluaran & Reversal Pengeluaran

    * Perubahan Harga Jual (`price_history`)

  * Filter berdasarkan jenis log, actor (`Ica` / `Owner`), rentang tanggal, dan kotak pencarian bebas.

  * Final check UI mobile (`390×844`), empty states, format mata uang `Rp`, dan konfirmasi *Reset Demo Data*.

* **Acceptance Criteria:**

  * \[ \] Setiap aksi koreksi/reversal/perubahan harga bisa langsung dilacak dari halaman `/audit`.

  * \[ \] Tidak ada error console saat seluruh skenario end-to-end demo dijalankan.