# Spec MVP Aplikasi Apotek Ica (v2 — Full CRUD, Diskon, Piutang & Mobile Ergonomics)

## 1. Ringkasan & Hasil Riset UX POS Apotek
- **Konteks Pengguna**: Kasir apotek (Ica) & Owner (Abi) yang beroperasi cepat di HP maupun laptop; sebelumnya mencatat racikan, stok, dan pengeluaran secara manual di buku + Excel.
- **Prinsip UX POS Apotek (Anti-Slop)**:
  - **Thumb-friendly mobile ergonomics**: Header mobile 2 baris rapi tanpa overflow horizontal di layar 360px, bottom nav tetap 6 tab (`Kasir`, `Stok`, `Keluar`, `Rekap`, `Audit`, `Video`), target tap minimum `36–40px`.
  - **Zero-cascade bug**: Seluruh komponen utility-custom (`.field`, `.btn*`, `.panel`, `.th`, `.td`) dibungkus `@layer components` agar utility Tailwind (`w-14`, `w-auto`, `flex-1`) tidak pernah tertimpa.
  - **Palette konsisten**: Warm paper `#F6F4EF`, hairline `#D8D3C8`, ink `#17211C`, forest green `#14533C`, font `IBM Plex Sans` + `IBM Plex Mono` (`tabular-nums`), radius `4px`/`6px`, nol emoji/glass/neon.

## 2. Invarian Domain (Append-Only & Reversibility)
1. **Racikan Auto-Potong Stok & Reversible**: Setiap penjualan obat/racikan langsung menulis entri negatif di `stockLedger`. Pembatalan/edit nota wajib menulis entri kompensasi (`reversal_*`) — tidak pernah hard-delete.
2. **Soft-Delete / Arsip Master Data**: Obat (`products`), Preset Racikan (`racikanTemplates`), dan Aktor (`actors`) yang dihapus menggunakan status `aktif: false` (arsip). Hilang dari daftar aktif kasir, tetapi nota lama & audit log tetap utuh dan bisa di-restore.
3. **Harga Tetap + Histori + Snapshot**: Perubahan `hargaJual` obat selalu mencatat `priceHistory` (siapa, kapan, harga lama → baru). Nota lama tetap mengunci `hargaSatuan` saat transaksi dibuat.
4. **Edit Aman (Reverse + Entry Baru)**: Edit nota penjualan maupun pengeluaran otomatis menandai record lama `reversed` (beserta alasan) dan membuat record baru sehingga jejak audit 100% terjaga.

## 3. Fitur Baru v2
### 3.1 Full CRUD Management
- **Master Obat (`StokView` → Sub-tab *Daftar Obat*)**: Tambah, Edit (kode, nama, sediaan, satuan, stok minimal, harga jual), +Stok/Opname, Ubah Harga, Jejak Kartu Stok, Arsipkan/Pulihkan.
- **Preset Racikan & Komponen (`StokView` → Sub-tab *Preset Racikan* + shortcut dari `KasirView`)**: Tambah preset baru, Edit nama/harga default/daftar bahan & qty, Arsipkan/Pulihkan.
- **Pengeluaran (`PengeluaranView`)**: Tambah, Edit (reverse + entry baru), Hapus (reverse), filter tanggal & kategori (`Investor`, `Belanja Uang Icha`, `Sales`, `Bensin`, `Makan`).
- **Transaksi Penjualan (`KasirView`)**: Tambah, Edit (reverse + nota baru), Hapus (reverse), Detail potong stok.
- **Aktor / Pengguna (`AppShell` modal Kelola Pengguna)**: Tambah, Edit, Arsipkan/Pulihkan kasir/owner.

### 3.2 Diskon Transaksi
- Input diskon di keranjang `KasirView`: pilihan mode **Nominal (`Rp`)** atau **Persen (`%`)**.
- Menyimpan `subtotalKotor`, `diskonTipe`, `diskonNilai`, `diskonNominal`, dan `total = max(0, subtotalKotor - diskonNominal)`.
- Tidak mengubah harga master produk. Tercatat di detail nota, rekap, dan ekspor CSV.

### 3.3 Transaksi Terhutang (Piutang / Kasbon)
- Metode bayar di `KasirView`: `Cash` | `Transfer` | `Terhutang`.
- Saat `Terhutang` dipilih: wajib isi **Nama Pelanggan**, opsional **Jatuh Tempo** dan **DP / Bayar Awal** (Cash/Transfer).
- Pelunasan/cicilan via tombol **Bayar** di daftar nota `KasirView` atau panel **Piutang Aktif** di `LaporanView`:
  - Menambah entri ke `sale.payments` (append-only: tanggal, nominal, metode, aktor, catatan).
  - Memperbarui `terbayar` & `statusBayar` (`belum_lunas` → `cicil` → `lunas`).
  - Nominal pelunasan langsung terhitung masuk ke **Total Cash / Transfer** pada periode pelunasan, sementara sisa belum terbayar tampil di KPI **Piutang Aktif**.


## Update v3 — Stok per Tanggal Expired (FEFO) & Penerimaan Barang (Nota Supplier)

### 1. Stok per Tanggal Expired (FEFO — Simpel, Tanpa Overkill)
- **Sumber Kebenaran Tunggal**: Tidak ada tabel batch terpisah yang rawan tidak sinkron. Saldo per tanggal expired diturunkan langsung dari `stockLedger` dikelompokkan berdasarkan `(productId, expiredDate)`.
- **Status ED Otomatis**:
  - `EXPIRED` (merah): `daysLeft <= 0` dari tanggal aktif → diblokir saat penjualan di Kasir.
  - `DEKAT ED` (amber): `0 < daysLeft <= 90` → muncul filter **Dekat ED** di `StokView`.
  - `OK`: `daysLeft > 90`.
- **Sinkronisasi Penjualan di Kasir**:
  - Baik penjualan **Barang (SKU)** maupun komponen **Racikan** otomatis memilih batch FEFO terdekat yang belum expired (`getDefaultFefoDate`), namun kasir tetap bisa memilih batch ED lain dalam 1 klik.
  - Saat nota dibatalkan (**Reverse**), stok otomatis kembali ke **tanggal expired yang persis sama** dengan saat keluar.

### 2. Penerimaan Barang Masuk (Nota Supplier)
- Sub-tab **Barang Masuk** di `StokView`:
  - Field inti saja: `Tanggal Belanja/Terima`, `No. Nota/Faktur Supplier`, `Nama Supplier/PBF`, `Status Bayar Supplier` (`Lunas`/`Tempo`), `Catatan`, dan daftar item (`Obat`, `Qty`, `Tgl Expired`, `Harga Beli` opsional).
  - Menyimpan nota supplier langsung membuat entri `masuk` append-only di `stockLedger` beserta `expiredDate`, serta memperbarui `hargaBeli` produk jika diisi.
  - Mendukung **Hapus (Reverse)** dengan alasan wajib: nota ditandai `reversed` dan entri balik negatif memotong batch ED terkait.