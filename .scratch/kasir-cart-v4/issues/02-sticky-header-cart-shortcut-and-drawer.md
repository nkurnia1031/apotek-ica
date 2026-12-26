# 02: Sticky Top-Right Cart Shortcut & Global Slide-Over Cart Drawer

**What to build:** Add an e-commerce style sticky cart shortcut button to the top-right header in the app shell (visible on every page on both Desktop and Mobile) showing live item count badge and formatted total, which toggles a global slide-over `CartDrawer` containing all cart CRUD operations.

**Blocked by:** 01: Global Cart Store & Product Photo Schema

**Status:** ready-for-agent

- [ ] Sticky header top-right displays Cart Shortcut button with cart SVG icon, live item count badge, and compact total (`min-h-[44px]` tap target, keyboard focusable).
- [ ] Clicking Cart Shortcut opens slide-over `CartDrawer` on both Desktop and Mobile; backdrop click, close button, and `Escape` key close it.
- [ ] CartDrawer supports full CRUD: quick `+ Resep Lain` modal trigger, item list with batch ED picker, `-/+` stepper AND direct numeric qty input, inline unit-price input for resep items, single-item delete, clear cart, Cash/Transfer toggle, Rp/% discount editor, edit-sale banner, and `Simpan Transaksi` with low-stock confirm & expired-batch block.
- [ ] Zero em dashes (`—`), zero horizontal overflow at 360px, WCAG AA contrast, and native accessible button/label semantics.
