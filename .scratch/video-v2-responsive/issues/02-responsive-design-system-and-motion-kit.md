# 02: Dual-Viewport Design System & CapCut Motion Kit (Mobile 9:16 + Desktop 16:9)

**What to build:** Membangun sistem gaya dan modul animasi GSAP bersama yang mendukung dua resolusi sekaligus — Mobile `9:16` (`1080×1920`, bottom bar 6 tab, safe zone TikTok) dan Desktop `16:9` (`1920×1080`, sidebar kiri + layout 2 kolom) — lengkap dengan komponen motion explainer viral CapCut/TikTok (kursor mouse desktop, tap ripple jari mobile, simulasi ketik karakter demi karakter, dropdown select, kotak garis putus-putus `.dash-ring` menempel pada elemen, panah melengkung muncul tepat di cue, stabilo highlight, badge langkah, rubber stamp, toast notifikasi, dan caption CapCut pop per kata aktif) tanpa melanggar aturan anti-slop maupun kontrak HyperFrames.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Layout Mobile (`1080×1920`) identik 1:1 dengan tampilan mobile web (top bar + 6-tab bottom bar) dan menjaga TikTok safe zone (`top >= 140px`, `bottom >= 230px`, `side >= 56px`).
- [ ] Layout Desktop (`1920×1080`) identik 1:1 dengan tampilan desktop web (sidebar kiri 6 menu + Pengguna Aktif + area utama 2 kolom) dengan caption CapCut yang tidak menutupi tombol aksi.
- [ ] Paket motion kit GSAP bersifat finite (`{ paused: true }`), nol `repeat: -1`, nol `Math.random()`, nol `Date.now()`, dan nol panah SVG yang muncul sebelum cue VO-nya.
- [ ] Zoom/pan kamera diterapkan pada kontainer scroll bagian dalam sehingga frame luar dan safe zone tidak pernah terpotong.
- [ ] Palet, tipografi (`IBM Plex Sans` + `IBM Plex Mono`), dan radius mematuhi aturan anti-slop (nol neon gradient, glassmorphism, atau emoji).
