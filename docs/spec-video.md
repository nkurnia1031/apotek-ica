# Spec: Seri Video Demo MVP Apotek Ica (HyperFrames 9:16)

## 1. Tujuan & Format
- **Framework**: HeyGen HyperFrames (HTML + CSS + GSAP finite paused timeline → MP4 deterministik).
- **Rasio & Resolusi**: `9:16` (`1080×1920`), `30fps`.
- **Target Audiens**: Gen Z & Gen Alpha (staf kasir muda / owner apotek) — tempo TikTok/Reels/Shorts, hook terbaca di `0.0s`, perubahan visual tiap `2–3s`, nol fade-in lambat.
- **Safe Zone TikTok**: konten utama & caption CapCut wajib berada di `top >= 140px`, `bottom >= 230px`, `side >= 56px`.

## 2. Sistem Visual Anti-Slop (1:1 dengan Vue 3 MVP)
- **Surface & Text**: warm paper `#F6F4EF`, putih `#FFFFFF`, hairline `#D8D3C8`, ink `#17211C`, muted `#5A635D`.
- **Primary Brand**: forest green `#14533C` (soft `#E5F0EB`).
- **Aksen Retensi (Panah, Dashed Box, Tap Ripple, Stamp, Active Word)**: vermilion `#D9480F` (soft `#FFF0E8`).
- **Tipografi**: `IBM Plex Sans` (judul, UI, caption) + `IBM Plex Mono` (SKU, rupiah, tanggal, ID transaksi, log).
- **Larangan**: neon/purple/cyan blob, glassmorphism, drop shadow berat, emoji ikon.

## 3. Daftar Episode & Durasi VO Aktual
| Ep | File Komposisi | Audio VO | Durasi VO | `data-duration` | Fokus MVP |
| --- | --- | --- | --- | --- | --- |
| 01 | `compositions/ep01-kasir-racikan.html` | `assets/vo/ep01_kasir_racikan.wav` | `23.37s` | `24.0s` | `KasirView.vue` — `R Demam (5)` Rp245.000 Cash, auto-potong `GRATHEOS` & `DEXTEEM PLUS` |
| 02 | `compositions/ep02-reverse-audit.html` | `assets/vo/ep02_reverse_audit.wav` | `21.73s` | `22.5s` | `AuditView.vue` — Reverse `TRX-20261222-005`, stok balik + log append-only |
| 03 | `compositions/ep03-harga-histori.html` | `assets/vo/ep03_harga_histori.wav` | `23.50s` | `24.2s` | `StokView.vue` — Edit harga `AMLODIPINE 10MG HJ` (`A0002`), histori & snapshot nota lama |
| 04 | `compositions/ep04-keluar-rekap.html` | `assets/vo/ep04_keluar_rekap.wav` | `24.60s` | `25.3s` | `PengeluaranView.vue` + `LaporanView.vue` — `Investor`, `Belanja Uang Icha`, `Sales`, `Bensin`, `Makan`, rekap `22 Des 2026` |

## 4. Elemen Motion & Caption CapCut
- **Progress Rail**: bar merah `#D9480F` di `top: 0` bergerak `scaleX(0 → 1)` sepanjang durasi video.
- **SVG Panah & Garis Putus-Putus**: `stroke-dasharray` untuk box fokus + `stroke-dashoffset` untuk animasi panah melengkung menuju target UI.
- **Tap Ripple**: lingkaran vermilion di koordinat tombol saat simulasi klik (`R Demam`, `Simpan`, `Reverse`, `Simpan Harga`, `Rekap`).
- **Camera Punch-In**: `scale` & `translate` halus pada `.mvp-frame` mengikuti fokus layar tanpa memotong caption.
- **Caption CapCut Menyatu**: bar gelap kontras `#17211C` di `bottom: 248px`, menampilkan potongan 3–5 kata dengan kata aktif diberi pill `#D9480F` + micro-pop `scale: 1.0 → 1.1 → 1.0`, tersinkronisasi per segmen dengan VO.

## 5. Kontrak HyperFrames
- Root memakai `data-composition-id`, `data-start="0"`, `data-width="1080"`, `data-height="1920"`, `data-duration`.
- Audio `<audio>` memakai `data-start="0"` dan `data-track-index="10"`; dilarang memanggil `.play()`/`.pause()`.
- Satu GSAP timeline `{ paused: true }`, finite, didaftarkan di `window.__timelines["<composition-id>"]`.
