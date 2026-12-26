# GLOSSARY.md

Domain vocabulary for **Apotek Ica** (POS, Inventory, and Operational Audit).

## Transaksi & Kasir

- **Shortcut Keranjang Sticky**: Tombol akses cepat keranjang belanja yang selalu menempel di pojok kanan atas header aplikasi di seluruh halaman, menampilkan jumlah item aktif dan total nilai transaksi sementara.
- **Cart Drawer (Keranjang Kasir Global)**: Panel laci geser (slide-over) yang dibuka dari Shortcut Keranjang Sticky di Desktop maupun Mobile untuk melakukan seluruh operasi CRUD keranjang (tambah resep custom, baca ringkasan, ubah kuantitas, ubah batch ED, ubah harga satuan resep, atur diskon dan metode bayar, hapus item, kosongkan keranjang, dan simpan transaksi).
- **Katalog Terpadu**: Tampilan layar kasir yang menampilkan dua bagian terpisah secara bersamaan (Resep / Racikan dan Katalog Obat & Produk) tanpa perlu berpindah tab, dikendalikan oleh satu kolom pencarian terpadu dan filter cepat opsional.
- **Penjualan Obat (SKU)**: Penjualan item obat terdata yang langsung memotong saldo stok berdasarkan batch tanggal kedaluwarsa (FEFO).
- **Resep / Racikan**: Item penjualan racikan atau paket resep yang hanya mencatat nama dan harga satuan tanpa memotong stok obat komponen.
- **Diskon Transaksi**: Potongan harga tingkat transaksi (nominal Rupiah atau persentase) yang tercatat pada transaksi tanpa mengubah harga master produk.

## Persediaan & Katalog

- **Foto Produk**: Gambar kemasan produk yang tampil di Katalog Obat & Produk. Produk bawaan menggunakan URL gambar eksternal agar hemat ruang penyimpanan, sedangkan produk yang ditambah atau diubah pengguna mendukung input URL maupun unggah gambar lokal terkompresi.
- **Batch ED (FEFO)**: Kelompok stok produk berdasarkan tanggal kedaluwarsa (Expired Date) yang diturunkan dari buku besar stok append-only, diprioritaskan keluar dari tanggal terdekat yang belum kedaluwarsa (First Expired, First Out).
- **Buku Besar Stok (Stock Ledger)**: Catatan mutasi stok bersifat append-only; setiap koreksi atau pembatalan wajib membuat entri pembalik (reversal) pada batch tanggal kedaluwarsa yang sama.
- **Nota Supplier (Penerimaan Barang)**: Dokumen pemasukan stok baru dari PBF atau supplier yang mencatat tanggal, nomor nota, nama supplier, daftar obat, kuantitas, tanggal kedaluwarsa, dan harga beli.
