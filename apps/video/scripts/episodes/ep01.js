window.initEp01 = function (mode) {
  const isDesktop = mode === "desktop";
  const MK = window.MotionKit;

  const pillSvg = (code, color = "#14533C") => `
    <svg width="64" height="52" viewBox="0 0 64 52" fill="none">
      <rect x="6" y="6" width="52" height="40" rx="6" fill="#FFFFFF" stroke="${color}" stroke-width="2"/>
      <circle cx="22" cy="20" r="5" fill="#E3EFE9" stroke="${color}" stroke-width="1.8"/>
      <circle cx="42" cy="20" r="5" fill="#E3EFE9" stroke="${color}" stroke-width="1.8"/>
      <circle cx="22" cy="34" r="5" fill="#E3EFE9" stroke="${color}" stroke-width="1.8"/>
      <circle cx="42" cy="34" r="5" fill="#E3EFE9" stroke="${color}" stroke-width="1.8"/>
    </svg>
  `;

  const bottleSvg = () => `
    <svg width="64" height="52" viewBox="0 0 64 52" fill="none">
      <rect x="25" y="4" width="14" height="7" rx="2" fill="#14533C"/>
      <path d="M22 13h20l3 7v24a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V20l3-7Z" fill="#FFFFFF" stroke="#14533C" stroke-width="2"/>
      <rect x="24" y="25" width="16" height="12" rx="2" fill="#E3EFE9"/>
      <path d="M32 28v6M29 31h6" stroke="#14533C" stroke-width="1.8" stroke-linecap="round"/>
    </svg>
  `;

  const unifiedCatalogHtml = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      <!-- Unified Search + Quick Filter Bar -->
      <div class="panel" style="padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div class="field-box" id="search-box" style="flex:1;min-height:36px;padding:6px 10px;font-size:14px;">
          <span><span id="search-text" class="mono" style="color:var(--ink);"></span><span class="type-caret" id="search-caret"></span></span>
          <span class="mono" style="font-size:11px;color:var(--muted);">CARI OBAT / RESEP</span>
        </div>
        <div class="seg-tabs">
          <div class="seg-tab active-ink">Semua</div>
          <div class="seg-tab">Resep</div>
          <div class="seg-tab">Obat</div>
        </div>
      </div>

      <!-- Section 1: Resep / Racikan (Top, Visually Separate) -->
      <div class="panel" id="section-resep" style="padding:12px;border-color:rgba(217,72,15,0.35);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="badge badge-racik">RESEP / RACIKAN</span>
            <span class="mono" style="font-size:11px;color:var(--muted);">1 klik masuk keranjang · tanpa potong stok</span>
          </div>
          <span class="mono" style="font-size:11px;font-weight:700;color:var(--verm);">+ Resep Custom</span>
        </div>
        <div class="chip-grid" style="grid-template-columns:${isDesktop ? "repeat(4,1fr)" : "repeat(2,1fr)"};gap:8px;">
          <div class="item-btn" id="chip-rdemam" style="padding:10px;border-color:rgba(217,72,15,0.35);background:#FFF8F5;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:15px;font-weight:700;">R Demam</span>
              <span class="badge badge-racik" id="badge-rdemam-qty" style="font-size:11px;">+</span>
            </div>
            <div class="mono" style="font-size:13px;color:var(--apotek);font-weight:700;margin-top:4px;">Rp49.000</div>
            <span class="dash-ring" id="ring-rdemam"></span>
          </div>
          <div class="item-btn" style="padding:10px;">
            <div style="font-size:15px;font-weight:700;">R Pegal</div>
            <div class="mono" style="font-size:13px;color:var(--apotek);font-weight:700;margin-top:4px;">Rp55.000</div>
          </div>
          <div class="item-btn" style="padding:10px;">
            <div style="font-size:15px;font-weight:700;">R. Gatal</div>
            <div class="mono" style="font-size:13px;color:var(--apotek);font-weight:700;margin-top:4px;">Rp50.000</div>
          </div>
          <div class="item-btn" style="padding:10px;">
            <div style="font-size:15px;font-weight:700;">Salep Racik</div>
            <div class="mono" style="font-size:13px;color:var(--apotek);font-weight:700;margin-top:4px;">Rp20.000</div>
          </div>
        </div>
      </div>

      <!-- Section 2: Katalog Obat & Produk (Photo Card Grid) -->
      <div class="panel" id="section-obat" style="padding:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="badge badge-green">KATALOG OBAT &amp; PRODUK</span>
            <span class="mono" style="font-size:11px;color:var(--muted);">Auto-FEFO batch ED terdekat</span>
          </div>
          <span class="mono" style="font-size:11px;color:var(--muted);">19 SKU</span>
        </div>

        <div class="photo-card-grid">
          <div class="photo-card" id="card-amlo">
            <div class="photo-thumb">
              ${pillSvg("A0002")}
              <span class="badge badge-muted" style="position:absolute;top:6px;left:6px;font-size:10px;">A0002</span>
              <span class="badge badge-green" style="position:absolute;top:6px;right:6px;font-size:10px;">Stok 98</span>
            </div>
            <div style="padding:8px 10px;display:flex;flex-direction:column;gap:4px;">
              <div style="font-size:13px;font-weight:700;">AMLODIPINE 10MG HJ</div>
              <div class="mono" id="amlo-ed" style="font-size:11px;color:var(--apotek);font-weight:600;">ED 2027-09-30 (FEFO)</div>
              <div class="mono" style="font-size:14px;font-weight:700;">Rp8.000</div>
              <div class="btn btn-primary" id="btn-add-amlo" style="width:100%;padding:6px;font-size:12px;position:relative;">
                <span id="btn-add-amlo-label">+ Keranjang</span>
                <span class="dash-ring" id="ring-add-amlo"></span>
              </div>
            </div>
          </div>

          <div class="photo-card" id="card-gratheos">
            <div class="photo-thumb">
              ${pillSvg("A0009", "#B45309")}
              <span class="badge badge-muted" style="position:absolute;top:6px;left:6px;font-size:10px;">A0009</span>
              <span class="badge badge-warn" style="position:absolute;top:6px;right:6px;font-size:10px;">Stok 41</span>
            </div>
            <div style="padding:8px 10px;display:flex;flex-direction:column;gap:4px;">
              <div style="font-size:13px;font-weight:700;">GRATHEOS</div>
              <div class="mono" style="font-size:11px;color:var(--amber);font-weight:600;">ED 2027-02-15</div>
              <div class="mono" style="font-size:14px;font-weight:700;">Rp15.000</div>
              <div class="btn btn-primary" style="width:100%;padding:6px;font-size:12px;">+ Keranjang</div>
            </div>
          </div>

          <div class="photo-card" id="card-telon" style="${isDesktop ? "" : "display:none;"}">
            <div class="photo-thumb">
              ${bottleSvg()}
              <span class="badge badge-muted" style="position:absolute;top:6px;left:6px;font-size:10px;">A0014</span>
              <span class="badge badge-green" style="position:absolute;top:6px;right:6px;font-size:10px;">Stok 14</span>
            </div>
            <div style="padding:8px 10px;display:flex;flex-direction:column;gap:4px;">
              <div style="font-size:13px;font-weight:700;">TELON MY BABY</div>
              <div class="mono" style="font-size:11px;color:var(--muted);">ED 2027-11-15</div>
              <div class="mono" style="font-size:14px;font-weight:700;">Rp24.000</div>
              <div class="btn btn-primary" style="width:100%;padding:6px;font-size:12px;">+ Keranjang</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Penjualan Hari Ini -->
      <div class="panel" id="panel-penjualan" style="padding:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span class="section-label" style="margin:0;">Penjualan Hari Ini (22 Des 2026)</span>
          <span class="btn btn-primary" id="btn-export-xlsx" style="padding:6px 12px;font-size:12px;position:relative;">Export Excel (.xlsx)<span class="dash-ring" id="ring-export"></span></span>
        </div>
        <table class="data-table">
          <thead>
            <tr><th>ID Nota</th><th>Item</th><th>Bayar</th><th style="text-align:right;">Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr id="row-new-trx" style="display:none;background:var(--apotek-soft);" data-show-display="table-row">
              <td class="mono" style="font-weight:700;">TRX-20261222-006</td>
              <td>AMLODIPINE 10MG HJ (2), R Demam</td>
              <td><span class="badge badge-green">CASH</span></td>
              <td class="mono" style="text-align:right;font-weight:700;">Rp60.000</td>
              <td><span class="badge badge-green">AKTIF</span></td>
            </tr>
            <tr>
              <td class="mono">TRX-20261222-005</td>
              <td>R Demam (5)</td>
              <td><span class="badge badge-green">CASH</span></td>
              <td class="mono" style="text-align:right;font-weight:700;">Rp245.000</td>
              <td><span class="badge badge-green">AKTIF</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  const overlayHtml = `
    <!-- Slide-Over Cart Drawer (Full CRUD) -->
    <div class="cart-drawer-backdrop" id="cart-drawer-backdrop">
      <div class="cart-drawer-panel" id="cart-drawer-panel">
        <div style="padding:12px 14px;border-bottom:1.5px solid var(--line);background:var(--paper);display:flex;justify-content:space-between;align-items:center;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:15px;font-weight:700;">Keranjang Kasir</span>
            <span class="badge badge-green" id="drawer-count-badge">2 ITEM</span>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <span class="badge badge-racik">+ Resep</span>
            <span class="mono" style="font-size:11px;color:var(--danger);font-weight:700;">Kosongkan</span>
          </div>
        </div>

        <div style="flex:1;padding:12px;display:flex;flex-direction:column;gap:10px;overflow:hidden;">
          <div class="panel" style="padding:10px;background:#FFFFFF;display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-size:13px;font-weight:700;">AMLODIPINE 10MG HJ</div>
                <div class="mono" style="font-size:11px;color:var(--apotek);">Batch FEFO: ED 2027-09-30</div>
              </div>
              <span class="mono" id="drawer-amlo-sub" style="font-size:13px;font-weight:700;">Rp8.000</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div style="display:inline-flex;border:1.5px solid var(--line);border-radius:4px;overflow:hidden;">
                <span class="mono" style="padding:2px 9px;font-weight:700;">-</span>
                <span class="mono" id="drawer-amlo-qty" style="padding:2px 10px;font-weight:700;border-left:1px solid var(--line);border-right:1px solid var(--line);">1</span>
                <span class="mono" id="btn-drawer-plus" style="padding:2px 9px;font-weight:700;background:var(--apotek-soft);color:var(--apotek);position:relative;">+<span class="dash-ring" id="ring-drawer-plus"></span></span>
              </div>
              <span class="mono" style="font-size:11px;color:var(--muted);">Rp8.000 / unit</span>
            </div>
          </div>

          <div class="panel" style="padding:10px;background:#FFFFFF;display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <div style="font-size:13px;font-weight:700;"><span class="badge badge-racik" style="margin-right:6px;">RESEP</span>R Demam</div>
                <div class="mono" style="font-size:11px;color:var(--muted);">Harga satuan bisa diubah langsung</div>
              </div>
              <span class="mono" style="font-size:13px;font-weight:700;">Rp49.000</span>
            </div>
          </div>
        </div>

        <div style="padding:12px 14px;border-top:1.5px solid var(--line);background:var(--paper);display:flex;flex-direction:column;gap:8px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="seg-tabs" style="width:100%;">
              <div class="seg-tab active-apotek" id="pay-cash" style="flex:1;text-align:center;">Cash</div>
              <div class="seg-tab" id="pay-tf" style="flex:1;text-align:center;">Transfer</div>
            </div>
            <span class="btn btn-ghost" id="btn-diskon" style="font-size:12px;position:relative;">+ Tambah Diskon<span class="dash-ring" id="ring-diskon"></span></span>
          </div>
          <div id="diskon-row" style="display:none;justify-content:space-between;font-size:12px;color:var(--danger);" class="mono" data-show-display="flex">
            <span>Diskon Transaksi</span><span>-Rp5.000</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="section-label" style="margin:0;">Total Bayar</span>
            <span class="mono" id="cart-total" style="font-size:20px;font-weight:700;">Rp57.000</span>
          </div>
          <div class="btn btn-primary" id="btn-simpan-trx" style="width:100%;padding:10px;font-size:14px;position:relative;">Simpan Transaksi<span class="dash-ring dash-ring-green" id="ring-simpan"></span></div>
        </div>
      </div>
    </div>
    <div class="stamp stamp-green" id="stamp-saved" style="right:40px;top:36px;">TERSIMPAN</div>
  `;

  const { tl, S, svg, atWord, atWordEnd } = MK.createEpisode({
    epId: "ep01-kasir-resep",
    mode,
    chromeOptions: {
      mode,
      activeNav: "kasir",
      epCode: "EP 01 / 05",
      epTag: isDesktop ? "DESKTOP 16:9" : "MOBILE 9:16",
      showCartShortcut: true,
      headlineHtml: 'KATALOG BERFOTO + <span class="hl-verm">KERANJANG STICKY</span>',
      subtext: "Obat dan Resep satu layar tanpa pindah tab, CRUD lengkap di Cart Drawer.",
      bodyHtml: unifiedCatalogHtml,
      overlayHtml,
    },
  });

  const arrCart = isDesktop
    ? MK.addCurvedArrow(svg, "arr-cart", 1420, 340, 1580, 260, 1740, 240)
    : MK.addCurvedArrow(svg, "arr-cart", 680, 560, 820, 440, 910, 340);

  // Beat 1 (S[1]): Unified search & add AMLODIPINE photo card
  MK.setStep(tl, "LANGKAH 1 / 4", 'KATALOG FOTO + <span class="hl-green">AUTO FEFO</span>', "Cari obat atau resep di satu pencarian, klik tambah.", S[1].start);
  tl.to("#search-caret", { opacity: 1, duration: 0.1 }, atWord(1, "Ketik"));
  MK.typeText(tl, "#search-text", "AMLODIPINE", atWord(1, "Ketik", 0.08), 1.3);
  tl.to("#card-gratheos, #card-telon", { opacity: 0.25, duration: 0.25 }, atWord(1, "pencarian"));
  MK.showDashRing(tl, "#ring-add-amlo", atWord(1, "klik", -0.10), 1.4);
  MK.clickAt(tl, mode, "#btn-add-amlo", atWord(1, "tambah"));
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  tl.call(() => {
    const card = document.getElementById("card-amlo");
    if (card) card.classList.add("in-cart");
    setText("btn-add-amlo-label", "−  1  +");
    setText("sticky-cart-badge", "1");
  }, null, atWord(1, "Amlodipine"));
  MK.showToast(tl, "AMLODIPINE 10MG HJ +1 (ED 2027-09-30)", atWord(1, "Amlodipine", 0.05), 1.8);

  // Beat 2 (S[2]): Highlight FEFO badge on photo card
  tl.to("#amlo-ed", { scale: 1.08, backgroundColor: "#E3EFE9", duration: 0.35, yoyo: true, repeat: 3, ease: "power1.inOut" }, atWord(2, "expired"));
  tl.to("#card-gratheos, #card-telon", { opacity: 1, duration: 0.3 }, atWord(2, "aturan"));
  tl.call(() => {
    document.getElementById("search-text").textContent = "";
  }, null, atWordEnd(2, "FEFO", -0.10));

  // Beat 3 (S[3]): 1-click R Demam on the same screen (no tab switch!)
  MK.setStep(tl, "LANGKAH 2 / 4", '<span class="hl-verm">RESEP 1-KLIK</span> TANPA PINDAH TAB', "Bagian Resep tampil terpisah di atas, tanpa potong stok.", S[3].start);
  MK.showDashRing(tl, "#ring-rdemam", atWord(3, "satu", -0.10), 1.6);
  MK.clickAt(tl, mode, "#chip-rdemam", atWord(3, "R Demam", -0.08));
  tl.call(() => {
    setText("badge-rdemam-qty", "1x");
    setText("sticky-cart-badge", "2");
  }, null, atWord(3, "langsung"));
  MK.showToast(tl, "R Demam +1 masuk keranjang", atWord(3, "masuk"), 1.8);

  // Beat 4 (S[4]): Spotlight sticky top-right Cart Shortcut
  MK.setStep(tl, "LANGKAH 3 / 4", 'SHORTCUT KERANJANG <span class="hl-green">STICKY</span>', "Selalu terlihat di pojok kanan atas di seluruh halaman.", S[4].start);
  MK.showArrow(tl, arrCart, atWord(4, "shortcut"), 3.8);
  MK.showDashRing(tl, "#ring-sticky-cart", atWord(4, "pojok"), 2.6);

  // Beat 5 (S[5]): Click sticky shortcut -> open Slide-Over Cart Drawer + full CRUD (qty +1, diskon -Rp5.000)
  MK.clickAt(tl, mode, "#btn-sticky-cart", atWord(5, "Klik", -0.05));
  tl.to("#cart-drawer-backdrop", { opacity: 1, duration: 0.25 }, atWord(5, "membuka"));
  tl.to("#cart-drawer-panel", { x: 0, duration: 0.35, ease: "power2.out" }, atWord(5, "membuka"));

  MK.showDashRing(tl, "#ring-drawer-plus", atWord(5, "atur", -0.08), 1.0);
  MK.clickAt(tl, mode, "#btn-drawer-plus", atWord(5, "jumlah", -0.08));
  tl.call(() => {
    setText("drawer-amlo-qty", "2");
    setText("drawer-amlo-sub", "Rp16.000");
    setText("drawer-count-badge", "3 ITEM");
    setText("sticky-cart-badge", "3");
    setText("cart-total", "Rp65.000");
  }, null, atWordEnd(5, "jumlah"));

  MK.showDashRing(tl, "#ring-diskon", atWord(5, "atau", -0.08), 1.1);
  MK.clickAt(tl, mode, "#btn-diskon", atWord(5, "diskon", -0.08));
  tl.set("#diskon-row", { display: "flex" }, atWord(5, "langsung"));
  tl.call(() => {
    document.getElementById("cart-total").textContent = "Rp60.000";
  }, null, atWord(5, "langsung"));

  // Beat 6 (S[6]): Save transaction from Cart Drawer
  MK.setStep(tl, "LANGKAH 4 / 4", 'SIMPAN + <span class="hl-green">EXPORT EXCEL</span>', "Nota langsung tercatat dan stok terpotong otomatis.", S[6].start);
  MK.showDashRing(tl, "#ring-simpan", atWord(6, "tekan", -0.10), 1.4);
  MK.clickAt(tl, mode, "#btn-simpan-trx", atWord(6, "Simpan Transaksi", -0.08));
  tl.to("#cart-drawer-panel", { x: "100%", duration: 0.3, ease: "power2.in" }, atWord(6, "mencatat"));
  tl.to("#cart-drawer-backdrop", { opacity: 0, duration: 0.25 }, atWord(6, "mencatat", 0.08));
  tl.call(() => {
    setText("sticky-cart-badge", "0");
    setText("topbar-masuk", "Rp468.000");
  }, null, atWord(6, "nota"));
  tl.set("#row-new-trx", { display: "table-row" }, atWord(6, "nota"));
  MK.showStamp(tl, "#stamp-saved", atWord(6, "otomatis", -0.10), 1.9);

  // Beat 7 (S[7]): Scroll to Penjualan & Export Excel
  MK.scrollInner(tl, isDesktop ? -160 : -240, atWord(7, "Terakhir"), 0.55);
  MK.showDashRing(tl, "#ring-export", atWord(7, "klik", -0.08), 1.6);
  MK.clickAt(tl, mode, "#btn-export-xlsx", atWord(7, "Export Excel", -0.08), isDesktop ? -160 : -240);
  MK.showToast(tl, "Export Excel penjualan 2026-12-22 berhasil.", atWord(7, "mengunduh"), 2.2);
};
