window.initEp03 = function (mode) {
  const isDesktop = mode === "desktop";
  const MK = window.MotionKit;

  const bodyHtml = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
      <div class="seg-tabs">
        <div class="seg-tab active-ink" id="sub-stok">Daftar Stok</div>
        <div class="seg-tab" id="sub-masuk">Barang Masuk<span class="dash-ring" id="ring-sub-masuk"></span></div>
        <div class="seg-tab">Resep / Racikan</div>
      </div>
      <div class="seg-tabs" id="stok-filters">
        <div class="seg-tab active-ink" id="flt-all">Semua</div>
        <div class="seg-tab" id="flt-ed">Dekat ED (3)<span class="dash-ring" id="ring-flt-ed"></span></div>
      </div>
    </div>

    <div id="view-stok" class="panel" style="padding:14px;">
      <table class="data-table">
        <thead>
          <tr><th>Obat</th><th>ED Terdekat</th><th style="text-align:right;">Harga</th><th style="text-align:right;">Stok</th><th style="text-align:right;">Aksi</th></tr>
        </thead>
        <tbody>
          <tr id="row-amlo-stok">
            <td><strong>AMLODIPINE 10MG HJ</strong><div class="mono" style="font-size:11px;color:var(--muted);">A0002 · STRIP/BOX</div></td>
            <td class="mono">2027-09-30</td>
            <td class="mono" id="amlo-price-cell" style="text-align:right;font-weight:700;">Rp8.000</td>
            <td class="mono" style="text-align:right;font-weight:700;">98</td>
            <td style="text-align:right;">
              <span class="btn btn-ghost" id="btn-edit-harga" style="padding:5px 10px;font-size:12px;">Edit Harga<span class="dash-ring" id="ring-edit-harga"></span></span>
            </td>
          </tr>
          <tr id="row-gratheos-stok" style="background:var(--amber-soft);">
            <td><strong>GRATHEOS</strong><div class="mono" style="font-size:11px;color:var(--muted);">A0009 · STRIP/BOX</div></td>
            <td class="mono" style="color:var(--amber);font-weight:700;">2027-02-15 <span class="badge badge-amber">DEKAT ED</span></td>
            <td class="mono" style="text-align:right;font-weight:700;">Rp15.000</td>
            <td class="mono" id="gratheos-stok-cell" style="text-align:right;font-weight:700;">41</td>
            <td style="text-align:right;"><span class="badge badge-green">AMAN</span></td>
          </tr>
          <tr id="row-erla-stok" style="background:var(--amber-soft);">
            <td><strong>ERLA TM</strong><div class="mono" style="font-size:11px;color:var(--muted);">A0015 · BOTOL</div></td>
            <td class="mono" style="color:var(--amber);font-weight:700;">2027-02-28 <span class="badge badge-amber">TIPIS</span></td>
            <td class="mono" style="text-align:right;font-weight:700;">Rp17.000</td>
            <td class="mono" style="text-align:right;font-weight:700;color:var(--amber);">9</td>
            <td style="text-align:right;"><span class="badge badge-amber">TIPIS</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div id="view-masuk" style="display:none;" data-show-display="${isDesktop ? 'grid' : 'block'}" class="${isDesktop ? 'grid-2eq' : ''}">
      <div class="panel" style="padding:16px;">
        <div class="section-label">Catat Barang Masuk (Nota Supplier)</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
          <div>
            <div class="section-label">No. Nota / Faktur</div>
            <div class="field-box mono"><span id="rcv-nota"></span></div>
          </div>
          <div>
            <div class="section-label">Nama Supplier / PBF</div>
            <div class="field-box"><span id="rcv-sup"></span></div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:2fr 1fr 1.3fr 1.2fr;gap:8px;margin-bottom:12px;">
          <div><div class="section-label">Obat</div><div class="field-box" style="font-size:13px;">GRATHEOS</div></div>
          <div><div class="section-label">Qty</div><div class="field-box mono">+20</div></div>
          <div><div class="section-label">Tgl Expired</div><div class="field-box mono" style="color:var(--apotek);font-weight:700;">2028-09-30</div></div>
          <div><div class="section-label">Hrg Beli</div><div class="field-box mono">Rp10.000</div></div>
        </div>
        <div class="btn btn-primary" id="btn-simpan-masuk" style="width:100%;padding:11px;">Simpan Nota &amp; Tambah Stok<span class="dash-ring dash-ring-green" id="ring-simpan-masuk"></span></div>
      </div>

      <div class="panel" style="padding:16px;${isDesktop ? '' : 'margin-top:12px;'}">
        <div class="section-label">Riwayat Nota Supplier</div>
        <div class="row-ledger" id="rcv-new-row" style="display:none;background:var(--apotek-soft);padding:10px;border-radius:4px;" data-show-display="flex">
          <div>
            <div class="mono" style="font-weight:700;">FAK-KF-1226 · PBF Kimia Farma</div>
            <div class="mono" style="font-size:12px;color:var(--apotek);">GRATHEOS +20 · ED 2028-09-30</div>
          </div>
          <span class="badge badge-green">MASUK</span>
        </div>
        <div class="row-ledger">
          <div>
            <div class="mono" style="font-weight:700;">FAK-KF-1222 · PBF Kimia Farma</div>
            <div class="mono" style="font-size:12px;color:var(--muted);">GRATHEOS +20, DEXTEEM +30</div>
          </div>
          <span class="badge badge-green">MASUK</span>
        </div>
      </div>
    </div>
  `;

  const overlayHtml = `
    <div class="frame-modal-backdrop" id="modal-harga">
      <div class="frame-modal">
        <div style="font-size:17px;font-weight:700;margin-bottom:4px;">Edit Harga Jual</div>
        <div class="mono" style="font-size:13px;color:var(--muted);margin-bottom:12px;">A0002 AMLODIPINE 10MG HJ · Sekarang Rp8.000</div>
        <div class="section-label">Harga Baru (Rp)</div>
        <div class="field-box focused mono" style="margin-bottom:12px;font-weight:700;"><span id="price-new-text"></span></div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:12px;">Dicatat oleh <strong>Ica</strong>. Nota transaksi lama tetap mengunci harga lama.</div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <span class="btn btn-ghost">Batal</span>
          <span class="btn btn-primary" id="btn-save-price">Simpan Harga<span class="dash-ring" id="ring-save-price"></span></span>
        </div>
      </div>
    </div>

    <div class="frame-drawer-backdrop" id="drawer-harga">
      <div class="frame-drawer" id="drawer-harga-panel">
        <div style="border-bottom:1.5px solid var(--line);padding-bottom:10px;">
          <div class="mono" style="font-size:12px;color:var(--muted);">RIWAYAT HARGA · A0002</div>
          <div style="font-size:18px;font-weight:700;">AMLODIPINE 10MG HJ</div>
        </div>
        <div class="panel" style="background:var(--apotek-soft);border-color:var(--apotek);">
          <div class="mono" style="font-size:16px;font-weight:700;">
            <span style="text-decoration:line-through;color:var(--muted);">Rp8.000</span> → <span style="color:var(--apotek);">Rp9.500</span>
          </div>
          <div style="font-size:13px;margin-top:4px;">Penyesuaian harga distributor</div>
          <div class="mono" style="font-size:12px;color:var(--muted);margin-top:4px;">Oleh: Ica · 22 Des 2026</div>
        </div>
        <div class="panel" style="background:var(--paper);">
          <div class="section-label">Bukti Nota Lama Aman</div>
          <div class="mono" style="font-size:13px;">TRX-20261222-002 tetap terkunci di <strong>Rp8.000</strong></div>
        </div>
      </div>
    </div>
    <div class="stamp stamp-green" id="stamp-batch" style="right:40px;top:36px;">BATCH ED MASUK</div>
  `;

  const { tl, S, svg, atWord, atWordEnd } = MK.createEpisode({
    epId: "ep03-stok-fefo-harga",
    mode,
    chromeOptions: {
      mode,
      activeNav: "stok",
      epCode: "EP 03 / 05",
      epTag: isDesktop ? "DESKTOP 16:9" : "MOBILE 9:16",
      headlineHtml: 'STOK, <span class="hl-verm">FEFO ED</span> &amp; HARGA',
      subtext: "Pantau dekat ED, nota supplier, dan riwayat harga.",
      bodyHtml,
      overlayHtml,
    },
  });

  const arrEd = isDesktop
    ? MK.addCurvedArrow(svg, "arr-ed-warn", 620, 380, 740, 360, 860, 445)
    : MK.addCurvedArrow(svg, "arr-ed-warn", 320, 560, 440, 540, 560, 620);

  // Beat 1: Filter Dekat ED + curved arrow
  MK.setStep(tl, "LANGKAH 1 / 3", 'FILTER <span class="hl-verm">DEKAT ED</span>', "Stok tipis & tanggal expired terdekat langsung terlihat.", S[1].start);
  MK.showDashRing(tl, "#ring-flt-ed", atWord(1, "klik", -0.10), 1.8);
  MK.clickAt(tl, mode, "#flt-ed", atWord(1, "filter", -0.05));
  tl.call(() => {
    document.getElementById("flt-all").classList.remove("active-ink");
    document.getElementById("flt-ed").classList.add("active-apotek");
  }, null, atWord(1, "Dekat ED"));
  tl.to("#row-amlo-stok", { opacity: 0.28, duration: 0.2 }, atWord(1, "Dekat ED"));
  MK.showArrow(tl, arrEd, atWord(1, "Dekat ED", 0.12), 2.0);

  // Beat 2: Barang Masuk (Nota Supplier)
  MK.setStep(tl, "LANGKAH 2 / 3", 'NOTA <span class="hl-green">BARANG MASUK</span>', "Input No. Nota, Supplier, Qty, Tgl Expired & Harga Beli.", S[2].start);
  MK.showDashRing(tl, "#ring-sub-masuk", atWord(2, "Pindah", -0.10), 1.2);
  MK.clickAt(tl, mode, "#sub-masuk", atWord(2, "Barang Masuk", -0.08));
  MK.hide(tl, "#view-stok", atWord(2, "Barang Masuk", 0.08));
  MK.show(tl, "#view-masuk", atWord(2, "Barang Masuk", 0.08), isDesktop ? "grid" : "block");
  tl.set("#stok-filters", { opacity: 0 }, atWord(2, "Barang Masuk", 0.08));
  tl.call(() => {
    document.getElementById("sub-stok").classList.remove("active-ink");
    document.getElementById("sub-masuk").classList.add("active-apotek");
  }, null, atWord(2, "Barang Masuk", 0.08));

  MK.typeText(tl, "#rcv-nota", "FAK-KF-1226", atWord(3, "nomor nota"), 1.0);
  MK.typeText(tl, "#rcv-sup", "PBF Kimia Farma", atWord(3, "nama supplier"), 1.2);
  MK.showDashRing(tl, "#ring-simpan-masuk", atWord(3, "lalu", -0.10), 1.2);
  MK.clickAt(tl, mode, "#btn-simpan-masuk", atWord(3, "simpan", -0.08));
  MK.show(tl, "#rcv-new-row", atWordEnd(3, "simpan", -0.05), "flex");
  tl.call(() => {
    document.getElementById("gratheos-stok-cell").textContent = "61";
  }, null, atWordEnd(3, "simpan", -0.05));
  MK.showStamp(tl, "#stamp-batch", atWord(4, "bertambah"), 2.2);
  MK.showToast(tl, "Nota FAK-KF-1226 tersimpan (+20 ED 2028-09-30)", atWord(4, "batch"), 2.6);

  // Beat 3: Edit Harga AMLODIPINE 10MG HJ + Riwayat Harga drawer
  MK.setStep(tl, "LANGKAH 3 / 3", 'EDIT HARGA &amp; <span class="hl-verm">RIWAYAT</span>', "Nota lama tetap mengunci harga saat transaksi.", S[5].start);
  MK.hide(tl, "#view-masuk", atWord(5, "Ada"));
  MK.show(tl, "#view-stok", atWord(5, "Ada"), "block");
  tl.set("#row-amlo-stok", { opacity: 1 }, atWord(5, "Ada"));
  tl.call(() => {
    document.getElementById("sub-masuk").classList.remove("active-apotek");
    document.getElementById("sub-stok").classList.add("active-ink");
  }, null, atWord(5, "Ada"));
  MK.showDashRing(tl, "#ring-edit-harga", atWord(5, "Klik", -0.10), 1.1);
  MK.clickAt(tl, mode, "#btn-edit-harga", atWord(5, "Edit Harga", -0.08));
  tl.to("#modal-harga", { opacity: 1, duration: 0.22 }, atWord(5, "AMLODIPINE"));
  MK.typeText(tl, "#price-new-text", "9500", atWord(5, "masukkan"), 0.7);
  MK.showDashRing(tl, "#ring-save-price", atWord(5, "harga baru", -0.10), 0.9);
  MK.clickAt(tl, mode, "#btn-save-price", atWord(5, "baru", -0.08));
  tl.to("#modal-harga", { opacity: 0, duration: 0.2 }, atWordEnd(5, "baru", -0.05));
  tl.call(() => {
    document.getElementById("amlo-price-cell").textContent = "Rp9.500";
    document.getElementById("amlo-price-cell").style.color = "var(--apotek)";
  }, null, atWordEnd(5, "baru"));

  tl.to("#drawer-harga", { opacity: 1, duration: 0.22 }, atWord(6, "Riwayat Harga"));
  tl.to("#drawer-harga-panel", { x: 0, duration: 0.38, ease: "power3.out" }, atWord(6, "Riwayat Harga", 0.05));
};
