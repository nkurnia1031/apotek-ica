# 06: Pagination 2 Baris pada Katalog Obat dan Resep

**What to build:** Menambahkan pagination independen pada bagian Resep / Racikan dan bagian Katalog Obat & Produk di layar Kasir sehingga masing-masing bagian selalu menampilkan maksimal 2 baris kartu per halaman (menyesuaikan jumlah kolom pada lebar layar Mobile, Tablet, dan Desktop), sementara sisa item dapat diakses lewat tombol halaman sebelumnya dan berikutnya tanpa perlu menggulir panjang.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Bagian Resep / Racikan dan bagian Katalog Obat & Produk masing-masing hanya menampilkan maksimal 2 baris kartu per halaman sesuai jumlah kolom aktif di viewport (Mobile 2 kolom = 4 item, Tablet 3 kolom = 6 item, Desktop 4 kolom = 8 item, Desktop lebar 5 kolom pada Katalog Obat = 10 item).
- [ ] Kedua bagian memiliki kontrol pagination sendiri (tombol Sebelumnya, indikator halaman aktif / total halaman, dan tombol Berikutnya) yang hanya muncul ketika jumlah item melebihi kapasitas 2 baris.
- [ ] Perubahan kata kunci pencarian terpadu atau perpindahan filter cepat otomatis mereset halaman aktif kembali ke halaman 1 agar hasil pencarian tidak pernah terjebak di halaman kosong.
- [ ] Perubahan ukuran jendela browser atau rotasi perangkat menyesuaikan kapasitas 2 baris secara responsif dan menjaga nomor halaman aktif tetap berada dalam rentang yang valid.
- [ ] Kontrol pagination tetap mematuhi target sentuh minimal 44px pada perangkat Mobile, tidak memicu horizontal overflow di lebar 360px, serta menjaga fungsi tambah ke keranjang dan status kuantitas aktif di seluruh halaman.
- [ ] Build aplikasi web lulus tanpa error dan diuji melalui tes perilaku eksternal untuk skenario perpindahan halaman, batas 2 baris, dan reset saat pencarian berubah.
