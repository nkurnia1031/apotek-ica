window.initEp01 = function (mode) {
  const isDesktop = mode === "desktop";
  const MK = window.MotionKit;

  const catalogHtml = `
    <div class="panel" style="padding:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
        <div class="seg-tabs">
          <div class="seg-tab active-ink" id="tab-barang">Barang</div>
          <div class="seg-tab" id="tab-resep">Resep / Racikan<span class="dash-ring" id="ring-tab-resep"></span></div>
        </div>
        <div class="field-box" id="search-box" style="max-width:260px;min-height:36px;padding:6px 10px;font-size:14px;">
          <span><span id="search-text" class="mono" style="color:var(--ink);"></span><span class="type-caret" id="search-caret"></span></span>
          <span class="mono" style="font-size:11px;color:var(--muted);">CARI</span>
        </div>
      </div>

      <div id="view-barang">
        <div class="row-ledger" id="row-amlo">
          <div>
            <div style="font-size:15px;font-weight:700;"><span class="mono" style="color:var(--muted);margin-right:6px;">A0002</span>AMLODIPINE 10MG HJ</div>
            <div class="mono" style="font-size:12px;color:var(--muted);">STRIP/BOX · <span style="color:var(--apotek);font-weight:700;">STOK 98</span> · <span id="amlo-ed" style="color:var(--ink);font-weight:600;">ED 2027-09-30 (FEFO)</span></div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="mono" style="font-size:14px;font-weight:700;">Rp8.000</span>
            <span class="btn btn-primary" id="btn-add-amlo" style="padding:6px 14px;">+<span class="dash-ring" id="ring-add-amlo"></span></span>
          </div>
        </div>
        <div class="row-ledger" id="row-gratheos">
          <div>
            <div style="font-size:15px;font-weight:700;"><span class="mono" style="color:var(--muted);margin-right:6px;">A0009</span>GRATHEOS</div>
            <div class="mono" style="font-size:12px;color:var(--muted);">STRIP/BOX · <span style="color:var(--apotek);font-weight:700;">STOK 41</span> · <span style="color:var(--amber);font-weight:700;">ED 2027-02-15</span></div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="mono" style="font-size:14px;font-weight:700;">Rp15.000</span>
            <span class="btn btn-primary" style="padding:6px 14px;">+</span>
          </div>
        </div>
      </div>

      <div id="view-resep" style="display:none;" data-show-display="block">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span class="section-label" style="margin:0;">Pilih Resep (1 Klik Masuk Keranjang)</span>
          <span class="btn btn-ghost" id="btn-resep-lain" style="padding:5px 10px;font-size:12px;">+ Resep Lain<span class="dash-ring" id="ring-resep-lain"></span></span>
        </div>
        <div class="chip-grid">
          <div class="item-btn" id="chip-rdemam">
            <div style="font-size:16px;font-weight:700;">R Demam</div>
            <div class="mono" style="font-size:13px;color:var(--apotek);font-weight:700;margin-top:2px;">Rp49.000</div>
            <div class="mono" style="font-size:11px;color:var(--muted);margin-top:2px;">1 klik · tanpa potong stok</div>
            <span class="dash-ring" id="ring-rdemam"></span>
          </div>
          <div class="item-btn">
            <div style="font-size:16px;font-weight:700;">R Pegal</div>
            <div class="mono" style="font-size:13px;color:var(--apotek);font-weight:700;margin-top:2px;">Rp55.000</div>
            <div class="mono" style="font-size:11px;color:var(--muted);margin-top:2px;">1 klik · tanpa potong stok</div>
          </div>
          <div class="item-btn">
            <div style="font-size:16px;font-weight:700;">R. Gatal</div>
            <div class="mono" style="font-size:13px;color:var(--apotek);font-weight:700;margin-top:2px;">Rp50.000</div>
            <div class="mono" style="font-size:11px;color:var(--muted);margin-top:2px;">1 klik · tanpa potong stok</div>
          </div>
          <div class="item-btn">
            <div style="font-size:16px;font-weight:700;">Salep Racik</div>
            <div class="mono" style="font-size:13px;color:var(--apotek);font-weight:700;margin-top:2px;">Rp20.000</div>
            <div class="mono" style="font-size:11px;color:var(--muted);margin-top:2px;">1 klik · tanpa potong stok</div>
          </div>
        </div>
      </div>
    </div>
  `;

  const cartHtml = `
    <div class="panel" style="padding:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span class="section-label" style="margin:0;">Keranjang Transaksi</span>
        <span class="badge badge-green" id="cart-count">0 ITEM</span>
      </div>
      <div id="cart-empty" style="padding:16px;text-align:center;color:var(--muted);font-size:13px;border:1px dashed var(--line);border-radius:4px;">Pilih barang atau klik resep...</div>
      <div id="cart-items" style="display:none;" data-show-display="block">
        <div class="row-ledger" id="cart-item-amlo" style="display:none;" data-show-display="flex">
          <div>
            <div style="font-size:14px;font-weight:700;"><span class="badge badge-muted" style="margin-right:6px;">SKU</span>AMLODIPINE 10MG HJ ×1</div>
            <div class="mono" style="font-size:12px;color:var(--apotek);margin-top:2px;">Auto-FEFO: ED 2027-09-30</div>
          </div>
          <span class="mono" style="font-size:14px;font-weight:700;">Rp8.000</span>
        </div>
        <div class="row-ledger" id="cart-item-resep" style="display:none;" data-show-display="flex">
          <div>
            <div style="font-size:14px;font-weight:700;"><span class="badge badge-racik" style="margin-right:6px;">RESEP</span>R Demam ×1</div>
            <div class="mono" style="font-size:12px;color:var(--muted);margin-top:2px;">1-klik · tidak potong stok obat</div>
          </div>
          <span class="mono" style="font-size:14px;font-weight:700;">Rp49.000</span>
        </div>
      </div>

      <div style="margin-top:12px;padding-top:12px;border-top:1.5px solid var(--line);display:flex;flex-direction:column;gap:10px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div class="seg-tabs" style="width:100%;">
            <div class="seg-tab active-apotek" id="pay-cash" style="flex:1;text-align:center;">Cash</div>
            <div class="seg-tab" id="pay-tf" style="flex:1;text-align:center;">Transfer</div>
          </div>
          <span class="btn btn-ghost" id="btn-diskon" style="font-size:13px;">+ Tambah Diskon<span class="dash-ring" id="ring-diskon"></span></span>
        </div>
        <div id="diskon-row" style="display:none;justify-content:space-between;font-size:13px;color:var(--danger);" class="mono" data-show-display="flex">
          <span>Diskon Transaksi</span><span>-Rp5.000</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="section-label" style="margin:0;">Total Bayar</span>
          <span class="mono" id="cart-total" style="font-size:22px;font-weight:700;">Rp0</span>
        </div>
        <div class="btn btn-primary" id="btn-simpan-trx" style="width:100%;padding:12px;font-size:15px;">Simpan Transaksi<span class="dash-ring dash-ring-green" id="ring-simpan"></span></div>
      </div>
    </div>
  `;

  const salesTableHtml = `
    <div class="panel" id="panel-penjualan" style="padding:14px;margin-top:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span class="section-label" style="margin:0;">Penjualan Hari Ini (22 Des 2026)</span>
        <span class="btn btn-primary" id="btn-export-xlsx" style="padding:6px 12px;font-size:12px;">Export Excel (.xlsx)<span class="dash-ring" id="ring-export"></span></span>
      </div>
      <table class="data-table">
        <thead>
          <tr><th>ID Nota</th><th>Item</th><th>Bayar</th><th style="text-align:right;">Total</th><th>Status</th></tr>
        </thead>
        <tbody>
          <tr id="row-new-trx" style="display:none;background:var(--apotek-soft);" data-show-display="table-row">
            <td class="mono" style="font-weight:700;">TRX-20261222-006</td>
            <td>AMLODIPINE 10MG HJ, R Demam</td>
            <td><span class="badge badge-green">CASH</span></td>
            <td class="mono" style="text-align:right;font-weight:700;">Rp52.000</td>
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
  `;

  const bodyHtml = isDesktop
    ? `<div class="grid-2col"><div>${catalogHtml}${salesTableHtml}</div><div>${cartHtml}</div></div>`
    : `<div style="display:flex;flex-direction:column;gap:14px;">${catalogHtml}${cartHtml}${salesTableHtml}</div>`;

  const overlayHtml = `
    <div class="frame-modal-backdrop" id="modal-resep">
      <div class="frame-modal">
        <div style="font-size:17px;font-weight:700;margin-bottom:10px;">+ Resep Lain (Custom)</div>
        <div style="display:grid;grid-template-columns:2fr 1fr;gap:10px;margin-bottom:10px;">
          <div>
            <div class="section-label">Nama Resep</div>
            <div class="field-box"><span id="resep-custom-name">R Batuk Anak</span></div>
          </div>
          <div>
            <div class="section-label">Harga (Rp)</div>
            <div class="field-box mono">40.000</div>
          </div>
        </div>
        <div id="check-save-resep" style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--apotek-soft);border:1.5px solid var(--apotek);border-radius:4px;font-size:14px;font-weight:600;color:var(--apotek);position:relative;">
          <span class="mono" id="check-box-icon" style="width:20px;height:20px;border:2px solid var(--apotek);border-radius:3px;display:inline-flex;align-items:center;justify-content:center;background:var(--apotek);color:#fff;font-size:12px;">✓</span>
          <span>Simpan ke daftar resep (biar besok tinggal 1 klik)</span>
          <span class="dash-ring" id="ring-check-resep"></span>
        </div>
      </div>
    </div>
    <div class="stamp stamp-green" id="stamp-saved" style="right:40px;top:36px;">TERSIMPAN</div>
  `;

  const { tl, S, svg } = MK.createEpisode({
    epId: "ep01-kasir-resep",
    mode,
    chromeOptions: {
      mode,
      activeNav: "kasir",
      epCode: "EP 01 / 05",
      epTag: isDesktop ? "DESKTOP 16:9" : "MOBILE 9:16",
      headlineHtml: 'KASIR CEPAT: <span class="hl-verm">RESEP 1-KLIK</span>',
      subtext: "Auto-FEFO expired date, diskon, dan Export Excel harian.",
      bodyHtml,
      overlayHtml,
    },
  });

  const arrAmlo = isDesktop
    ? MK.addCurvedArrow(svg, "arr-amlo", 620, 210, 730, 190, 860, 278)
    : MK.addCurvedArrow(svg, "arr-amlo", 660, 440, 790, 440, 880, 505);

  // Beat 1: Search & Add AMLODIPINE (Auto-FEFO)
  MK.setStep(tl, "LANGKAH 1 / 4", 'CARI OBAT + <span class="hl-green">AUTO FEFO</span>', "Ketik nama obat, batch ED terdekat terpilih otomatis.", S[1].start);
  tl.to("#search-caret", { opacity: 1, duration: 0.1 }, S[1].start);
  MK.typeText(tl, "#search-text", "AMLODIPINE", S[1].start + 0.15, 1.3);
  tl.to("#row-gratheos", { opacity: 0.25, duration: 0.25 }, S[1].start + 1.1);
  MK.showDashRing(tl, "#ring-add-amlo", S[1].start + 1.6, 1.4);
  MK.clickAt(tl, mode, "#btn-add-amlo", S[1].start + 2.1);
  MK.hide(tl, "#cart-empty", S[1].start + 2.25);
  MK.show(tl, "#cart-items", S[1].start + 2.25, "block");
  MK.show(tl, "#cart-item-amlo", S[1].start + 2.25, "flex");
  tl.call(() => {
    document.getElementById("cart-count").textContent = "1 ITEM";
    document.getElementById("cart-total").textContent = "Rp8.000";
  }, null, S[1].start + 2.25);
  MK.showToast(tl, "A0002 +1 (ED 2027-09-30)", S[1].start + 2.3, 2.2);

  // Beat 2: Highlight FEFO batch with curved arrow & subtle zoom
  MK.showArrow(tl, arrAmlo, S[2].start + 0.2, 2.6);
  MK.zoomInner(tl, 1.03, "50% 25%", S[2].start + 0.2, 0.5);
  MK.zoomInner(tl, 1.0, "50% 25%", S[2].end - 0.5, 0.45);

  // Beat 3: Switch to Resep tab & 1-click R Demam
  MK.setStep(tl, "LANGKAH 2 / 4", 'RESEP <span class="hl-verm">1-KLIK</span> TANPA KETIK', "Klik R Demam langsung masuk keranjang, tanpa potong stok.", S[3].start);
  MK.showDashRing(tl, "#ring-tab-resep", S[3].start + 0.2, 1.0);
  MK.clickAt(tl, mode, "#tab-resep", S[3].start + 0.7);
  MK.hide(tl, "#view-barang", S[3].start + 0.85);
  MK.show(tl, "#view-resep", S[3].start + 0.85, "block");
  tl.call(() => {
    document.getElementById("tab-barang").classList.remove("active-ink");
    document.getElementById("tab-resep").classList.add("active-racik");
  }, null, S[3].start + 0.85);
  MK.showDashRing(tl, "#ring-rdemam", S[3].start + 1.5, 1.5);
  MK.clickAt(tl, mode, "#chip-rdemam", S[3].start + 2.1);
  MK.show(tl, "#cart-item-resep", S[3].start + 2.25, "flex");
  tl.call(() => {
    document.getElementById("chip-rdemam").classList.add("selected");
    document.getElementById("cart-count").textContent = "2 ITEM";
    document.getElementById("cart-total").textContent = "Rp57.000";
  }, null, S[3].start + 2.25);
  MK.showToast(tl, "Resep R Demam +1 masuk keranjang", S[4].start + 0.1, 2.2);

  // Beat 4: + Resep Lain + Simpan ke daftar resep
  MK.setStep(tl, "LANGKAH 3 / 4", 'SIMPAN <span class="hl-green">RESEP BARU</span>', "Centang simpan agar besok tinggal 1 klik.", S[5].start);
  MK.showDashRing(tl, "#ring-resep-lain", S[5].start + 0.1, 0.9);
  MK.clickAt(tl, mode, "#btn-resep-lain", S[5].start + 0.6);
  tl.to("#modal-resep", { opacity: 1, duration: 0.25 }, S[5].start + 0.8);
  MK.showDashRing(tl, "#ring-check-resep", S[5].start + 1.5, 2.2);
  tl.to("#modal-resep", { opacity: 0, duration: 0.22 }, S[5].end - 0.3);

  // Beat 5: Diskon + Simpan Transaksi
  MK.setStep(tl, "LANGKAH 4 / 4", 'DISKON, SIMPAN &amp; <span class="hl-verm">EXCEL</span>', "Cash/Transfer, diskon instan, dan Export Excel (.xlsx).", S[6].start);
  const scrollY1 = isDesktop ? 0 : -240;
  if (!isDesktop) MK.scrollInner(tl, scrollY1, S[6].start, 0.5);
  MK.showDashRing(tl, "#ring-diskon", S[6].start + 0.4, 1.1);
  MK.clickAt(tl, mode, "#btn-diskon", S[6].start + 0.9, scrollY1);
  MK.show(tl, "#diskon-row", S[6].start + 1.05, "flex");
  tl.call(() => {
    document.getElementById("cart-total").textContent = "Rp52.000";
  }, null, S[6].start + 1.05);
  MK.showDashRing(tl, "#ring-simpan", S[6].start + 2.1, 1.2);
  MK.clickAt(tl, mode, "#btn-simpan-trx", S[6].start + 2.6, scrollY1);
  MK.show(tl, "#row-new-trx", S[6].start + 2.75, "table-row");
  tl.call(() => {
    document.getElementById("topbar-masuk").textContent = "Rp460.000";
  }, null, S[6].start + 2.75);
  MK.showStamp(tl, "#stamp-saved", S[6].start + 2.8, 2.0);
  MK.showToast(tl, "Tersimpan TRX-20261222-006", S[6].start + 2.85, 2.2);

  // Beat 6: Export Excel
  const scrollY2 = isDesktop ? 0 : -480;
  if (!isDesktop) MK.scrollInner(tl, scrollY2, S[7].start, 0.55);
  MK.showDashRing(tl, "#ring-export", S[7].start + 0.6, 2.2);
  MK.clickAt(tl, mode, "#btn-export-xlsx", S[7].start + 1.3, scrollY2);
  MK.showToast(tl, "Penjualan_2026-12-22.xlsx diunduh", S[7].start + 1.5, 2.8);
};
