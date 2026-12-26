# AGENTS.md

Single source of truth for agents working in the `apotek-ica` monorepo. Keep edits tight, deterministic, and anti-slop.

## Repo Map (Context Pointers)
- `apps/web/` — Vue 3 + Vite + Pinia + Vue Router + Tailwind CSS v3 MVP (`KasirView`, `StokView`, `PengeluaranView`, `LaporanView`, `AuditView`, `TutorialView`). Read `docs/spec-mvp-apotek-ica.md` & `docs/tickets-mvp-apotek-ica.md` before changing business logic.
- `apps/api/` — Backend starter (`schema.sql`, `.env.example`). Keep tables 1:1 with `apps/web/src/data/seed.js` and `apps/web/src/stores/apotek.js`.
- `apps/video/` — HyperFrames responsive explainer series v2 (Desktop `1920×1080` 16:9 & Mobile `1080×1920` 9:16, `30fps`, 10 compositions + VO 48kHz mono + CapCut captions). Read `docs/spec-video.md`, `docs/tickets-video.md`, and `apps/video/styles/tokens.css` before editing scenes.
- `references/` — Original WhatsApp export, Excel workbooks, and screenshots (`22 Des 2026`). Never alter raw reference files.

## Domain Invariants (Hard Rules)
- **Append-only ledger**: Product sales deduct stock immediately via `stock_ledger`. Resep / racikan items only store `nama` and `harga` and are decoupled from product inventory. Corrections or edits MUST create compensating reversal entries — never hard-delete sales, expenses, or ledger rows.
- **Soft-delete master data**: Products, resep presets, and actors use `aktif: false` (presented as "Hapus" with "Pulihkan" in UI) instead of hard deletion so historical invoices and audit logs remain intact.
- **Price & discount snapshots**: Editing master `harga_jual` writes to `price_history`. Past `sale_items` keep their original price snapshot; transaction discounts (`diskon_tipe`, `diskon_nilai`, `diskon_nominal`) live on `sales` without mutating master prices.
- **Payment methods**: Sales support `cash` and `transfer` only (no piutang / kasbon or supplier debt tracking).
- **Expense format**: Preserve familiar Excel categories (`Investor`, `Belanja Uang Icha`, `Sales ...`, `Bensin ...`, `Makan ...`).

## Design & Media Rules (`anti-slop`)
- Keep all custom CSS classes (`.field`, `.btn*`, `.panel`, `.th`, `.td`) inside `@layer components` in `apps/web/src/style.css` so Tailwind width utilities never lose specificity.
- Palette: `#F6F4EF` paper, `#D8D3C8` hairline, `#17211C` ink, `#14533C` forest green, `#D9480F` vermilion (video retention cues only). Fonts: `IBM Plex Sans` + `IBM Plex Mono`. Radii: `4px`/`6px`.
- Ban neon gradients, purple glows, glassmorphism, heavy drop shadows, and emoji icons.
- Video contract (`apps/video/`): one finite GSAP timeline (`{ paused: true }`) registered at `window.__timelines["<data-composition-id>"]`; no `repeat: -1`, `Math.random()`, `Date.now()`, or imperative `<audio>.play()`.

## Completion Criteria
- Web edits: `npm run web:build` exits 0 without console errors, zero horizontal overflow at `360px` mobile width.
- Video edits: `npm run video:lint` passes; `data-duration` >= VO WAV duration; captions stay inside TikTok safe zone (`top >= 140px`, `bottom >= 230px`, `side >= 56px`).
- API edits: migrations stay idempotent and preserve append-only ledger invariants.


## v3 Invariants — FEFO Expired Date & Supplier Receiving
- **Single source of truth for batches**: Never introduce a separate mutable batch stock table. Always derive batch stock from `stockLedger` grouped by `(productId, expiredDate)`.
- **Exact-batch reversal**: `reverseSale`, `reverseReceipt`, and `reverseLedgerEntry` must copy `orig.expiredDate` to the compensating ledger row so stock returns to the exact expired batch.
- **No expired sales**: `KasirView` blocks saving if any product cart item selects an `expired` batch (`daysLeft <= 0` relative to `activeDate`).
- **Simple supplier receiving**: Keep `receiveStock` minimal (`tanggal`, `noNota`, `supplier`, `catatan`, `items[{ productId, qty, expiredDate, hargaBeli }]`) — avoid BPOM/SIPNAP/quarantine/debt bloat unless explicitly requested.
