# Apotek Ica — Vue 3 MVP Frontend

Web app kasir, stok racikan, pengeluaran, rekap harian/bulanan, dan audit log immutable untuk **Apotek Ica**.
UI dirancang ulang dengan prinsip **anti-slop** (warm paper `#F6F4EF`, border hairline `#D8D3C8`, tipografi `IBM Plex Sans` + `IBM Plex Mono`, nol shadow/gradien/emoji berlebih, fokus state jelas & tombol taktil) dan microcopy ringkas (**caveman**).

## Jalankan Lokal

```bash
npm install
npm run dev
```

## Build Produksi

```bash
npm run build
npm run preview
```

## Jadikan Repositori Git

```bash
unzip apotek-ica-vue3-repo.zip
cd apotek-ica-vue3
git init
git add .
git commit -m "feat: initial Vue 3 MVP Apotek Ica (anti-slop UI)"
```

## Struktur Proyek

```text
src/
├── main.js
├── style.css
├── App.vue
├── router/index.js          # /kasir, /stok, /pengeluaran, /laporan, /audit
├── data/seed.js             # Seed KATALOG STOK.xlsx + transaksi 22 Des 2026
├── utils/format.js          # Rupiah, tanggal, label enum
├── stores/apotek.js         # Pinia store: append-only ledger + reversal + price history
├── components/
│   ├── AppShell.vue         # Rail desktop + bottom bar mobile + actor switcher
│   ├── IconSvg.vue          # Stroke SVG 1.5px (tanpa emoji)
│   └── ToastBar.vue         # Notifikasi ringkas
└── views/
    ├── KasirView.vue        # T-05, T-06, T-07
    ├── StokView.vue         # T-03, T-04
    ├── PengeluaranView.vue  # T-08
    ├── LaporanView.vue      # T-09 (Export CSV UTF-8 BOM)
    └── AuditView.vue        # T-10
```

## Prinsip Data

- **Stok dihitung deterministik** dari `stockLedger` (append-only). Tidak ada overwrite angka stok statis.
- **Semua koreksi reversible** (penjualan, racikan, restock, opname, pengeluaran). Data lama tidak dihapus; sistem menulis entri kompensasi + alasan + actor.
- **Harga tetap + riwayat** di `priceHistory`. Transaksi lama memakai snapshot harga saat kejadian.
- **Persistensi demo**: `localStorage` (`apotek_ica_vue3_v1`). Tombol **Reset** mengembalikan seed awal.

## Bahan Referensi

Folder `docs/` berisi `spec-mvp-apotek-ica.md` dan `tickets-mvp-apotek-ica.md`.
Folder `references/` berisi `chat.md`, `chat.txt`, 3 file `.xlsx`, dan 5 foto WhatsApp.
