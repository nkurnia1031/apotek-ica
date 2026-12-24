# Apotek Ica — HyperFrames Video Demo Series (9:16)

4 video demo vertikal (`1080×1920`, `30fps`) gaya TikTok/Reels/Shorts dengan desain **Anti-Slop** 1:1 mengikuti MVP Vue 3 Apotek Ica (`#F6F4EF` / `#17211C` / `#14533C` + aksen `#D9480F`), dilengkapi VO bahasa Indonesia (`.wav`), caption ala CapCut yang menyatu di video, panah SVG, garis putus-putus, tap ripple, dan stamp badges.

## Episode
1. `compositions/ep01-kasir-racikan.html` — Kasir & Racikan Auto-Potong Stok (`24.0s`)
2. `compositions/ep02-reverse-audit.html` — Salah Input? Reverse + Jejak Log (`22.5s`)
3. `compositions/ep03-harga-histori.html` — Ubah Harga Tetap & Histori (`24.2s`)
4. `compositions/ep04-keluar-rekap.html` — Pengeluaran, Investor & Tutup Kas (`25.3s`)

## Cara Preview & Render MP4 Lokal
Pastikan Node.js 20+ dan Chrome/Chromium sudah terpasang:

```bash
npm run lint
npm run preview
```

Render satu episode ke MP4:

```bash
npm run render:ep01
```

Render semua episode (Ep 1–4):

```bash
npm run render:all
```

Output MP4 masuk ke folder `renders/`.

## Inisialisasi Git Repo
```bash
git init
git add .
git commit -m "init: hyperframes 9:16 demo series apotek ica"
```

## Dokumen
- `AGENTS.md` — aturan kerja untuk agent (ditulis dengan prinsip `writing-for-agents`).
- `docs/spec-video.md` — spec visual, safe zone, durasi VO, dan kontrak HyperFrames.
- `docs/tickets-video.md` — breakdown tiket `VID-01` s/d `VID-07`.
- `assets/vo/*.wav` — voiceover asli bahasa Indonesia (`24 kHz` mono).
- `assets/captions/*.srt` — subtitle timestamp per episode.
- `assets/sfx/sfx-cues.json` — cue SFX opsional (`whoosh`, `pop`, `click`, `stamp`) bila ingin mixing Foley tambahan.
