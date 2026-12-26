# Spec: Kasir Global Cart Drawer, Unified Photo Catalog & Video EP 01 v3

**Status:** ready-for-agent

## Problem Statement

Kasir saat ini harus berpindah tab bolak-balik antara tab Barang dan tab Resep / Racikan saat melayani satu pembeli, kesulitan menemukan keranjang di layar mobile karena keranjang berada di bawah katalog, kehilangan isi keranjang saat pindah ke halaman lain (misalnya mengecek stok), belum bisa mengedit angka kuantitas langsung atau harga satuan resep di keranjang, serta belum melihat foto produk di katalog obat sehingga identifikasi kemasan kurang cepat. Video tutorial EP 01 juga masih memperagakan alur keranjang inline dan tab terpisah yang lama.

## Solution

Menghadirkan pengalaman kasir bergaya e-commerce yang tetap ringkas dan anti-slop:
1. **Shortcut Keranjang Sticky Global** di pojok kanan atas header seluruh halaman dengan badge jumlah item dan total sementara, yang membuka **Cart Drawer** (slide-over konsisten di Desktop dan Mobile) berisi seluruh operasi CRUD keranjang.
2. **Katalog Terpadu Satu Layar** di halaman Kasir: satu kotak pencarian terpadu untuk menyaring Obat dan Resep sekaligus, pill filter cepat opsional (Semua, Obat, Resep), bagian Resep / Racikan di atas (beraksen oranye racikan + tombol `+ Resep Lain`), dan grid kartu Katalog Obat berfoto di bawahnya.
3. **Foto Produk Hemat Ruang**: 19 produk bawaan menggunakan URL foto publik (dengan fallback placeholder aman saat offline), sedangkan CRUD barang di halaman Stok mendukung input URL gambar maupun unggah file gambar lokal yang otomatis dikompresi ringan sebelum disimpan ke penyimpanan lokal.
4. **Revisi Video EP 01 (Desktop 16:9 & Mobile 9:16)**: Memperbarui narasi VO, subtitle, dan adegan HyperFrames agar memperagakan alur Katalog Terpadu berfoto, Shortcut Keranjang Sticky kanan atas, dan Cart Drawer CRUD lengkap.

## User Stories

1. As a kasir, I want a sticky cart shortcut button in the top-right header on every page, so that I always see my active cart item count and total even when checking stock or other pages.
2. As a kasir, I want clicking the top-right cart shortcut to open a slide-over Cart Drawer on both Desktop and Mobile, so that the catalog gets full screen width and cart controls feel consistent across devices.
3. As a kasir, I want my cart state to persist when switching between Kasir, Stok, Keluar, Rekap, and Audit, so that checking inventory mid-checkout never wipes my customer's items.
4. As a kasir, I want full CRUD inside the Cart Drawer (add custom resep, view items/batches/totals, edit quantity directly or via +/-, switch FEFO batch ED, edit custom resep unit price inline, toggle payment method, manage discount, remove single item, clear cart, and save or update a sale), so that every cart adjustment happens in one place.
5. As a kasir, I want to see both Resep / Racikan and Katalog Obat & Produk on the Kasir screen without switching tabs, so that I can ring up mixed medicine and prescription orders in seconds.
6. As a kasir, I want Resep / Racikan and Katalog Obat to look visually distinct (accent prescription cards vs photo product cards) and separated into clear sections, so that I never confuse a prescription with a stock-deducting SKU.
7. As a kasir, I want one unified search bar that filters both medicines (by name or SKU code) and prescriptions simultaneously, hiding empty sections during search, so that finding any item takes minimal typing.
8. As a kasir, I want optional quick filter pills (Semua, Obat, Resep) next to the search bar, so that I can focus on one group when browsing.
9. As a kasir, I want to see product photos on each medicine card in the catalog with graceful fallback if offline, so that I can visually verify product packaging faster.
10. As a kasir, I want to see an inline quantity badge and +/- controls directly on product cards already in my cart, so that I can adjust quantities right from the catalog too.
11. As a staf apotek, I want to add, replace, or remove a product photo via URL or local file upload (auto-compressed) when creating or editing a product in Stok, so that new items show real photos without exceeding localStorage limits.
12. As a new staff member watching EP 01 Tutorial Video, I want the Desktop and Mobile explainer videos to demonstrate the updated unified catalog, product photos, sticky top-right cart shortcut, and slide-over Cart Drawer CRUD flow, so that the tutorial matches the real app.

## Implementation Decisions

- **Global Cart State in Pinia Store**: Lift cart items, payment method, discount type/value, low-stock guard, edit-sale mode, and drawer open/close state into the central Pinia store so cart state survives route changes and is accessible from both the global header shortcut and the Cart Drawer.
- **Full Cart CRUD Operations**: Support inline numeric quantity input alongside `-/+` buttons, inline unit-price editing for resep items, FEFO batch ED selection for multi-batch SKUs, quick `+ Resep Lain` modal trigger directly from the Cart Drawer, single-item removal, clear-cart action, payment method switch (Cash/Transfer), transaction discount (Rp/%), and sale commit/edit reversal.
- **Sticky Header Cart Shortcut & Slide-Over Drawer**: Place the cart shortcut button on the far right of the sticky top header across Desktop and Mobile with `min-h-[44px]` touch target, item count badge, and formatted total. Render the slide-over Cart Drawer at the app shell level with backdrop click and `Escape` key dismissal.
- **Unified Kasir Catalog Layout**: Replace the segmented Barang/Resep tabs with a single unified search bar + optional quick filter pills (`Semua`, `Obat`, `Resep`), rendering the Resep / Racikan compact card grid on top (accent color + `+ Resep Lain`) and the responsive Photo Product Card Grid below (2 columns on Mobile, 3-4 columns on Desktop).
- **Product Photo Storage Strategy**: Add optional `foto` field to product records. Seed products use lightweight external image URLs (Wikimedia Commons `Special:FilePath`) with an automatic clean SVG fallback placeholder on load error. User-uploaded local files in the Stok product form are resized and compressed via HTML5 Canvas (`<= 320px`, JPEG/WebP) to stay well under 40 KB in `localStorage`.
- **Anti-Slop Design Compliance**: Preserve `#F6F4EF` paper, `#D8D3C8` hairline, `#17211C` ink, `#14533C` forest green, `#D9480F` vermilion/racikan accents, `IBM Plex Sans` + `IBM Plex Mono`, 4px/6px radii, 44px mobile tap targets, zero em dashes, zero neon/glass/emoji.
- **EP 01 Video Update**: Regenerate EP 01 voice-over (48kHz mono MP3 + WAV decode), update SRT captions and `timings.json`, and update EP 01 Desktop (`1920x1080`) & Mobile (`1080x1920`) compositions to showcase the unified photo catalog, top-right sticky cart shortcut badge increment, and slide-over Cart Drawer CRUD + save flow.

## Testing Decisions

- **Web Build & Static Verification**: Run production Vite build (`npm run web:build`) with zero errors, verify zero em dashes (`—`) in UI copy, verify keyboard accessibility (`Escape` closes drawer, native `<button>`/`<label>` semantics, `alt` on all product images with `width`/`height` or `aspect-ratio`).
- **Functional Seam Verification**: Verify store-level cart CRUD (add SKU with auto-FEFO, add resep, edit qty/price, switch batch, apply Rp/% discount, commit sale & edit-sale reversal, clear cart) and photo URL/fallback handling.
- **Video Verification**: Run `prepare_vo_wav.py`, `audit_video_v2.py`, and `hyperframes lint --include-unmounted` with 0 errors across all 10 compositions, plus render EP 01 verification MP4 locally to confirm visual layout and audio track.

## Out of Scope

- Backend REST API / cloud image bucket upload (current MVP remains offline-first `localStorage`).
- Adding photos to Resep / Racikan presets (intentionally kept distinct with accent cards).
- Modifying EP 02 through EP 05 video compositions (only EP 01 covers the Kasir & Cart flow).
