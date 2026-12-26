# Tickets: Seri Video Explainer Responsif v2 (Desktop 16:9 & Mobile 9:16)

> **Spec**: [docs/spec-video.md](./spec-video.md)  
> **Local Per-Ticket Tracker**: `.scratch/video-v2-responsive/issues/`  
> **Status**: Semua tiket `01`–`09` selesai (`done`). Audit kontrak (`audit_video_v2.py`) dan `vite build` lulus; render MP4 HyperFrames berjalan di Node 22 via `.github/workflows/render-videos.yml`.

## Dependency Graph

```text
[01 VO & Word Timings] ──┐
                         ├──▶ [03 EP 01] ──┐
                         ├──▶ [04 EP 02] ──┤
[02 Design & Motion Kit] ┼──▶ [05 EP 03] ──┼──▶ [08 TutorialView Responsif] ──┐
                         ├──▶ [06 EP 04] ──┤                                   ├──▶ [09 CI Render & Audit Final]
                         └──▶ [07 EP 05] ──┴───────────────────────────────────┘
```

## Daftar Tiket

| # | Tiket | Blocked By | Status | File Lokal |
| --- | --- | --- | --- | --- |
| 01 | Produksi VO Bahasa Indonesia & Word-Level Timings (EP 01–05) | None | `done` | [01-vo-audio-and-word-timings.md](../.scratch/video-v2-responsive/issues/01-vo-audio-and-word-timings.md) |
| 02 | Dual-Viewport Design System & CapCut Motion Kit (Mobile 9:16 + Desktop 16:9) | None | `done` | [02-responsive-design-system-and-motion-kit.md](../.scratch/video-v2-responsive/issues/02-responsive-design-system-and-motion-kit.md) |
| 03 | EP 01 — Kasir Cepat: Barang & Resep 1-Klik (Mobile + Desktop) | 01, 02 | `done` | [03-ep01-kasir-resep-1klik.md](../.scratch/video-v2-responsive/issues/03-ep01-kasir-resep-1klik.md) |
| 04 | EP 02 — Salah Input? Edit & Hapus Aman + Audit Log (Mobile + Desktop) | 01, 02 | `done` | [04-ep02-edit-hapus-audit.md](../.scratch/video-v2-responsive/issues/04-ep02-edit-hapus-audit.md) |
| 05 | EP 03 — Stok, Expired Date (FEFO) & Barang Masuk Supplier (Mobile + Desktop) | 01, 02 | `done` | [05-ep03-stok-fefo-harga.md](../.scratch/video-v2-responsive/issues/05-ep03-stok-fefo-harga.md) |
| 06 | EP 04 — Pengeluaran, Rekap & Export Excel Rapi (Mobile + Desktop) | 01, 02 | `done` | [06-ep04-keluar-rekap-excel.md](../.scratch/video-v2-responsive/issues/06-ep04-keluar-rekap-excel.md) |
| 07 | EP 05 — Kelola Master Data & Hapus Aman Soft Delete (Mobile + Desktop) | 01, 02 | `done` | [07-ep05-master-soft-delete.md](../.scratch/video-v2-responsive/issues/07-ep05-master-soft-delete.md) |
| 08 | Halaman Tutorial Responsif (Auto-Detect Desktop 16:9 & Mobile 9:16) | 03–07 | `done` | [08-tutorial-view-responsive-player.md](../.scratch/video-v2-responsive/issues/08-tutorial-view-responsive-player.md) |
| 09 | Pipeline CI Render 10 MP4, Cleanup Aset Lama & Audit Visual Final | 03–08 | `done` | [09-ci-render-release-and-visual-audit.md](../.scratch/video-v2-responsive/issues/09-ci-render-release-and-visual-audit.md) |

---

### Arsip v1 (Selesai Sebelum Revisi)
Seri v1 (4–5 episode mobile `9:16` awal) sudah terarsip di riwayat git sebelum revisi v2 (Resep 1-klik tanpa bahan, soft-delete `Hapus/Pulihkan`, hapus Piutang/Hutang, Export Excel `.xlsx`, dan dual-viewport Desktop + Mobile).
