window.initEp04 = function (mode) {
  const isDesktop = mode === "desktop";
  const MK = window.MotionKit;

  const bodyHtml = `
    <div id="scene-keluar" class="${isDesktop ? 'grid-2eq' : ''}">
      <div class="panel" style="padding:16px;">
        <div class="section-label">Catat Pengeluaran Harian</div>
        <div class="section-label" style="margin-top:8px;">Kategori Familiar</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
          <span class="badge badge-muted">Investor</span>
          <span class="badge badge-muted">Belanja Uang Icha</span>
          <span class="badge badge-muted" id="cat-sales" style="position:relative;">Sales<span class="dash-ring" id="ring-cat-sales"></span></span>
          <span class="badge badge-muted">Bensin</span>
          <span class="badge badge-muted">Makan</span>
        </div>
        <div style="display:grid;grid-template-columns:2fr 1fr;gap:10px;margin-bottom:12px;">
          <div>
            <div class="section-label">Keterangan</div>
            <div class="field-box"><span id="exp-ket"></span></div>
          </div>
          <div>
            <div class="section-label">Nominal (Rp)</div>
            <div class="field-box mono"><span id="exp-nom"></span></div>
          </div>
        </div>
        <div class="btn btn-primary" id="btn-simpan-exp" style="width:100%;padding:11px;">Simpan Pengeluaran<span class="dash-ring dash-ring-green" id="ring-simpan-exp"></span></div>
      </div>

      <div class="panel" style="padding:16px;${isDesktop ? '' : 'margin-top:12px;'}">
        <div class="section-label">Daftar Pengeluaran · 22 Des 2026</div>
        <div class="row-ledger" id="exp-new-row" style="display:none;background:var(--apotek-soft);padding:10px;border-radius:4px;" data-show-display="flex">
          <div><strong>Sales Madu Enak</strong><div class="mono" style="font-size:11px;color:var(--muted);">Sales · Ica</div></div>
          <span class="mono" style="font-weight:700;color:var(--danger);">-Rp237.000</span>
        </div>
        <div class="row-ledger">
          <div><strong>Makan Ber2 @20.000</strong><div class="mono" style="font-size:11px;color:var(--muted);">Makan · Ica</div></div>
          <span class="mono" style="font-weight:700;color:var(--danger);">-Rp40.000</span>
        </div>
        <div class="row-ledger">
          <div><strong>Bensin Belanja</strong><div class="mono" style="font-size:11px;color:var(--muted);">Bensin · Ica</div></div>
          <span class="mono" style="font-weight:700;color:var(--danger);">-Rp30.000</span>
        </div>
      </div>
    </div>

    <div id="scene-laporan" style="display:none;" data-show-display="block">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div class="seg-tabs">
          <div class="seg-tab active-ink" id="lap-harian">Harian</div>
          <div class="seg-tab" id="lap-bulanan">Bulanan<span class="dash-ring" id="ring-bulanan"></span></div>
        </div>
        <span class="btn btn-primary" id="btn-lap-excel" style="padding:8px 16px;">Export Excel (.xlsx)<span class="dash-ring" id="ring-lap-excel"></span></span>
      </div>

      <div class="kpi-strip" id="kpi-laporan" style="grid-template-columns:${isDesktop ? 'repeat(5,1fr)' : 'repeat(2,1fr)'};position:relative;">
        <div class="kpi-cell"><div class="kpi-label">Total Cash</div><div class="kpi-val" style="color:var(--apotek);">Rp300.000</div></div>
        <div class="kpi-cell"><div class="kpi-label">Total Transfer</div><div class="kpi-val" style="color:var(--transfer);">Rp108.000</div></div>
        <div class="kpi-cell"><div class="kpi-label">Total Diskon</div><div class="kpi-val" style="color:var(--muted);">Rp5.000</div></div>
        <div class="kpi-cell"><div class="kpi-label">Pengeluaran</div><div class="kpi-val" style="color:var(--danger);">Rp307.000</div></div>
        <div class="kpi-cell" style="background:var(--apotek-soft);"><div class="kpi-label" style="color:var(--apotek);">Sisa / Bersih</div><div class="kpi-val" style="color:var(--apotek);">Rp101.000</div></div>
        <span class="dash-ring dash-ring-green" id="ring-kpi-lap"></span>
      </div>

      <div id="excel-preview" class="panel-strong" style="opacity:0;transform:translateY(14px);background:var(--surface);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <div>
            <div class="mono" style="font-size:12px;color:var(--apotek);font-weight:700;">LAPORAN_APOTEK_2026-12-22.XLSX</div>
            <div style="font-size:16px;font-weight:700;">3 Sheet Terformat Rapi &amp; Siap Kirim</div>
          </div>
          <span class="badge badge-green">3 SHEETS</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          <div class="panel" style="background:var(--apotek-soft);border-color:var(--apotek);padding:12px;">
            <div class="mono" style="font-size:11px;font-weight:700;color:var(--apotek);">SHEET 1</div>
            <div style="font-size:14px;font-weight:700;margin-top:4px;">Ringkasan &amp; Arus Kas</div>
          </div>
          <div class="panel" style="background:var(--paper);padding:12px;">
            <div class="mono" style="font-size:11px;font-weight:700;color:var(--ink);">SHEET 2</div>
            <div style="font-size:14px;font-weight:700;margin-top:4px;">Detail Penjualan</div>
          </div>
          <div class="panel" style="background:var(--paper);padding:12px;">
            <div class="mono" style="font-size:11px;font-weight:700;color:var(--ink);">SHEET 3</div>
            <div style="font-size:14px;font-weight:700;margin-top:4px;">Detail Pengeluaran</div>
          </div>
        </div>
      </div>
    </div>
  `;

  const overlayHtml = `<div class="stamp stamp-green" id="stamp-excel" style="right:40px;top:36px;">EXCEL SIAP</div>`;

  const { tl, S, svg } = MK.createEpisode({
    epId: "ep04-keluar-rekap-excel",
    mode,
    chromeOptions: {
      mode,
      activeNav: "pengeluaran",
      epCode: "EP 04 / 05",
      epTag: isDesktop ? "DESKTOP 16:9" : "MOBILE 9:16",
      headlineHtml: 'TUTUP KAS &amp; <span class="hl-green">EXPORT EXCEL</span>',
      subtext: "Pengeluaran familiar, 5 KPI otomatis, dan 3 sheet rapi.",
      bodyHtml,
      overlayHtml,
    },
  });

  const arrExcel = isDesktop
    ? MK.addCurvedArrow(svg, "arr-excel-btn", 1360, 210, 1490, 195, 1610, 275, "#14533C")
    : MK.addCurvedArrow(svg, "arr-excel-btn", 540, 390, 680, 385, 815, 455, "#14533C");

  // Beat 1: Select familiar category & type expense
  MK.setStep(tl, "LANGKAH 1 / 3", 'INPUT <span class="hl-verm">PENGELUARAN</span>', "Kategori familiar: Investor, Sales, Bensin, Makan.", S[1].start);
  MK.showDashRing(tl, "#ring-cat-sales", S[1].start + 1.5, 1.5);
  MK.clickAt(tl, mode, "#cat-sales", S[1].start + 2.2);
  tl.call(() => {
    document.getElementById("cat-sales").className = "badge badge-green";
  }, null, S[1].start + 2.35);

  MK.typeText(tl, "#exp-ket", "Sales Madu Enak", S[2].start + 0.15, 1.2);
  MK.typeText(tl, "#exp-nom", "237000", S[2].start + 1.4, 0.8);
  MK.showDashRing(tl, "#ring-simpan-exp", S[2].start + 2.2, 0.9);
  MK.clickAt(tl, mode, "#btn-simpan-exp", S[2].start + 2.6);
  MK.show(tl, "#exp-new-row", S[2].start + 2.75, "flex");
  MK.showToast(tl, "Pengeluaran Sales Madu Enak tercatat", S[2].start + 2.8, 2.0);

  // Beat 2: Switch to Laporan & 5 KPI strip
  MK.setStep(tl, "LANGKAH 2 / 3", 'REKAP <span class="hl-green">5 KPI OTOMATIS</span>', "Pilih Harian atau Bulanan, Sisa Bersih langsung jadi.", S[3].start);
  MK.clickAt(tl, mode, "#nav-laporan", S[3].start + 0.3);
  MK.switchNav(tl, "laporan", "Laporan & Rekap", S[3].start + 0.45);
  MK.hide(tl, "#scene-keluar", S[3].start + 0.5);
  MK.show(tl, "#scene-laporan", S[3].start + 0.5, "block");
  MK.showDashRing(tl, "#ring-bulanan", S[3].start + 1.4, 1.3);
  MK.showDashRing(tl, "#ring-kpi-lap", S[4].start + 0.3, 3.6);

  // Beat 3: Export Excel + curved arrow + 3 Sheet Preview
  MK.setStep(tl, "LANGKAH 3 / 3", 'EXPORT <span class="hl-verm">3 SHEET EXCEL</span>', "Ringkasan Arus Kas, Detail Penjualan, Detail Pengeluaran.", S[5].start);
  MK.showArrow(tl, arrExcel, S[5].start + 0.15, 2.2);
  MK.showDashRing(tl, "#ring-lap-excel", S[5].start + 0.3, 1.3);
  MK.clickAt(tl, mode, "#btn-lap-excel", S[5].start + 0.9);
  tl.to("#excel-preview", { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, S[5].start + 1.1);
  MK.showStamp(tl, "#stamp-excel", S[5].start + 1.3, 3.4);
  MK.showToast(tl, "Laporan_Apotek_2026-12-22.xlsx siap!", S[6].start + 0.2, 2.6);
};
