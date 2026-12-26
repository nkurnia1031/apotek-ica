# 03: Unified Kasir Photo Catalog & Stok Product Photo CRUD

**What to build:** Redesign `KasirView` into a single-screen unified catalog (no Barang/Resep tab switching) with one unified search bar, optional quick filter pills (`Semua`, `Obat`, `Resep`), top Resep / Racikan accent section (`+ Resep Lain`), and bottom responsive Product Photo Card Grid with inline cart quantity controls. Add product photo URL input + auto-compressed local file upload to `StokView` product CRUD modal.

**Blocked by:** 01: Global Cart Store & Product Photo Schema, 02: Sticky Top-Right Cart Shortcut & Global Slide-Over Cart Drawer

**Status:** ready-for-agent

- [ ] Kasir displays Resep / Racikan and Katalog Obat & Produk simultaneously without tab switching, clearly separated visually.
- [ ] Unified search filters both Obat (name/SKU) and Resep simultaneously; empty sections auto-hide during search; quick filter pills allow focusing on Semua, Obat, or Resep.
- [ ] Product cards display product photo (`aspect-square` / fixed dimensions + `alt` + graceful offline fallback), name, SKU/sediaan, price, stock + ED status, and inline `-/+` qty counter when already in cart.
- [ ] StokView Tambah/Edit Barang modal supports pasting an image URL, uploading a local image (auto-compressed), previewing thumbnail, and clearing the photo; product list shows small photo thumbnail.
