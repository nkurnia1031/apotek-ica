# Tickets: Seri Video Demo HyperFrames Apotek Ica

## VID-01 — Setup Repo, Tokens & `AGENTS.md`
- **Status**: Done
- **Cakupan**: Struktur repo HyperFrames, `styles/tokens.css` (1:1 palette Vue 3 MVP + aksen `#D9480F`), `package.json` scripts, `.gitignore`, `AGENTS.md`.
- **Done criteria**: Semua komposisi mengimpor `styles/tokens.css` dan mematuhi kontrak `AGENTS.md`.

## VID-02 — Produksi Audio VO Bahasa Indonesia (4 WAV)
- **Status**: Done
- **Cakupan**: Generate 4 file WAV (`24 kHz` mono, `id-ID`, suara `Puck`, tempo cepat Gen Z/Alpha): `ep01_kasir_racikan.wav` (`23.37s`), `ep02_reverse_audit.wav` (`21.73s`), `ep03_harga_histori.wav` (`23.50s`), `ep04_keluar_rekap.wav` (`24.60s`).
- **Done criteria**: Semua WAV tersimpan di `assets/vo/` dan terhubung via `<audio>` di masing-masing komposisi.

## VID-03 — Komposisi Ep 01: Kasir & Racikan Auto-Potong Stok
- **Status**: Done
- **File**: `compositions/ep01-kasir-racikan.html` (`24.0s`)
- **Scene Beats**: Hook Excel ribet → Tap `R Demam` (5 bungkus, Rp245.000 Cash) → Panah vermilion ke `Simpan` → Whip-zoom ke panel potongan stok `GRATHEOS (-5)` & `DEXTEEM PLUS (-5)` → CTA Part 2.

## VID-04 — Komposisi Ep 02: Salah Input? Reverse + Log Permanen
- **Status**: Done
- **File**: `compositions/ep02-reverse-audit.html` (`22.5s`)
- **Scene Beats**: Hook panik salah klik → Buka tab `Audit` → Highlight dashed `TRX-20261222-005` → Tap `Reverse` → Stok `GRATHEOS`/`DEXTEEM PLUS` balik + badge `REVERSED` & log append-only terkunci → CTA Part 3.

## VID-05 — Komposisi Ep 03: Ubah Harga Tetap & Histori
- **Status**: Done
- **File**: `compositions/ep03-harga-histori.html` (`24.2s`)
- **Scene Beats**: Hook harga distributor naik → Tab `Stok` pilih `AMLODIPINE 10MG HJ` (`A0002`) → Edit harga Rp8.000 → Rp9.500 → Histori mencatat aktor (`Owner / Abi`), waktu, lama→baru → Highlight nota lama tetap Rp8.000 → CTA Part 4.

## VID-06 — Komposisi Ep 04: Pengeluaran, Investor & Rekap Harian
- **Status**: Done
- **File**: `compositions/ep04-keluar-rekap.html` (`25.3s`)
- **Scene Beats**: Hook jam tutup apotek → Tab `Keluar` (`Investor`, `Belanja Uang Icha`, `Sales Dodo`, `Bensin Belanja`, `Makan Ber2`) → Tap tab `Rekap` → Highlight Pemasukan Cash Rp3.178.000, Total Keluar Rp2.828.500, Bersih Rp349.500.

## VID-07 — Captions SRT, SFX Cues & Hub Preview
- **Status**: Done
- **File**: `assets/captions/ep01..ep04.srt`, `assets/sfx/sfx-cues.json`, `index.html`.
- **Catatan Lanjut Lokal**: Jalankan `npm run preview` dan `npm run render:all` di komputer lokal (render MP4 membutuhkan Chrome headless & CLI HyperFrames).
