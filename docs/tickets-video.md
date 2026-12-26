# Tickets: Seri Video Explainer Responsif v2 (Desktop 16:9 & Mobile 9:16)

> **Spec**: [docs/spec-video.md](./spec-video.md)  
> **Local Per-Ticket Tracker**: `.scratch/video-v2-responsive/issues/`  
> **Status Frontier Awal**: Tiket `01` dan `02` siap dikerjakan paralel (`Blocked by: None`).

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
| 01 | Produksi VO Bahasa Indonesia & Word-Level Timings (EP 01–05) | None | `ready-for-agent` | [01-vo-audio-and-word-timings.md](../.scratch/video-v2-responsive/issues/01-vo-audio-and-word-timings.md) |
| 02 | Dual-Viewport Design System & CapCut Motion Kit (Mobile 9:16 + Desktop 16:9) | None | `ready-for-agent` | [02-responsive-design-system-and-motion-kit.md](../.scratch/video-v2-responsive/issues/02-responsive-design-system-and-motion-kit.md) |
| 03 | EP 01 — Kasir Cepat: Barang & Resep 1-Klik (Mobile + Desktop) | 01, 02 | `ready-for-agent` | [03-ep01-kasir-resep-1klik.md](../.scratch/video-v2-responsive/issues/03-ep01-kasir-resep-1klik.md) |
| 04 | EP 02 — Salah Input? Edit & Hapus Aman + Audit Log (Mobile + Desktop) | 01, 02 | `ready-for-agent` | [04-ep02-edit-hapus-audit.md](../.scratch/video-v2-responsive/issues/04-ep02-edit-hapus-audit.md) |
| 05 | EP 03 — Stok, Expired Date (FEFO) & Barang Masuk Supplier (Mobile + Desktop) | 01, 02 | `ready-for-agent` | [05-ep03-stok-fefo-harga.md](../.scratch/video-v2-responsive/issues/05-ep03-stok-fefo-harga.md) |
| 06 | EP 04 — Pengeluaran, Rekap & Export Excel Rapi (Mobile + Desktop) | 01, 02 | `ready-for-agent` | [06-ep04-keluar-rekap-excel.md](../.scratch/video-v2-responsive/issues/06-ep04-keluar-rekap-excel.md) |
| 07 | EP 05 — Kelola Master Data & Hapus Aman Soft Delete (Mobile + Desktop) | 01, 02 | `ready-for-agent` | [07-ep05-master-soft-delete.md](../.scratch/video-v2-responsive/issues/07-ep05-master-soft-delete.md) |
| 08 | Halaman Tutorial Responsif (Auto-Detect Desktop 16:9 & Mobile 9:16) | 03–07 | `ready-for-agent` | [08-tutorial-view-responsive-player.md](../.scratch/video-v2-responsive/issues/08-tutorial-view-responsive-player.md) |
| 09 | Pipeline CI Render 10 MP4, Cleanup Aset Lama & Audit Visual Final | 03–08 | `ready-for-agent` | [09-ci-render-release-and-visual-audit.md](../.scratch/video-v2-responsive/issues/09-ci-render-release-and-visual-audit.md) |

---

### Arsip v1 (Selesai Sebelum Revisi)
Seri v1 (4–5 episode mobile `9:16` awal) sudah terarsip di riwayat git sebelum revisi v2 (Resep 1-klik tanpa bahan, soft-delete `Hapus/Pulihkan`, hapus Piutang/Hutang, Export Excel `.xlsx`, dan dual-viewport Desktop + Mobile).
