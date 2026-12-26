# 01: Global Cart Store & Product Photo Schema

**What to build:** Lift Kasir cart state and full CRUD operations into the central Pinia store so cart contents persist across routes, add the optional `foto` field to product records with lightweight external URLs for seed products and an offline fallback helper, and add a client-side image compression utility (<40 KB) for user-uploaded product photos.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Cart state (`cart`, `cartDrawerOpen`, `paymentMethod`, `diskonTipe`, `diskonNilai`, `showDiskon`, `editSaleId`) lives in `useApotekStore` and persists across page navigation.
- [ ] Store exposes full cart CRUD actions: add product (auto-FEFO), add resep preset, add custom resep, step/set exact qty, switch batch ED, edit resep unit price inline, remove item, clear cart, load existing sale for edit, and commit sale with expired-batch guard.
- [ ] All 19 seed products include verified external `foto` URLs with zero local image bloat, and `normalizeState` / `addProduct` / `updateProduct` preserve `foto`.
- [ ] Image compression helper converts local file uploads to compressed JPEG/WebP data URLs (<40 KB) safely for `localStorage`.
