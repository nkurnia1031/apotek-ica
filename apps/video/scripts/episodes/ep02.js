window.initEp02 = function (mode) {
  const isDesktop = mode === "desktop";
  const MK = window.MotionKit;

  const kasirTableHtml = `
    <div id="scene-kasir">
      <div class="kpi-strip" style="grid-template-columns:repeat(3,1fr);">
        <div class="kpi-cell"><div class="kpi-label">Masuk Hari Ini</div><div class="kpi-val" id="kpi-masuk">Rp408.000</div></div>
        <div class="kpi-cell"><div class="kpi-label">Stok AMLODIPINE 10MG</div><div class="kpi-val" id="kpi-stok" style="color:var(--apotek);">98 (ED 2027-09-30)</div></div>
        <div class="kpi-cell"><div class="kpi-label">Nota Aktif</div><div class="kpi-val" id="kpi-nota">5</div></div>
      </div>

      <div class="panel" style="padding:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span class="section-label" style="margin:0;">Tabel Penjualan · 22 Des 2026</span>
          <span class="mono" style="font-size:12px;color:var(--muted);">Tombol Edit / Hapus familiar</span>
        </div>
        <table class="data-table">
          <thead>
            <tr><th>ID Nota</th><th>Item</th><th>Total</th><th>Status</th><th style="text-align:right;">Aksi</th></tr>
          </thead>
          <tbody>
            <tr id="target-sale-row">
              <td class="mono" style="font-weight:700;">TRX-20261222-002</td>
              <td id="target-sale-name">AMLODIPINE 10MG HJ ×1 <span class="mono" style="font-size:11px;color:var(--muted);">(ED 2027-09-30)</span></td>
              <td class="mono" id="target-sale-total" style="font-weight:700;">Rp8.000</td>
              <td><span class="badge badge-green" id="target-sale-badge">AKTIF</span></td>
              <td style="text-align:right;white-space:nowrap;">
                <span class="btn btn-ghost" id="btn-edit-nota" style="padding:5px 10px;font-size:12px;margin-right:4px;">Edit<span class="dash-ring" id="ring-edit"></span></span>
                <span class="btn btn-danger" id="btn-hapus-nota" style="padding:5px 10px;font-size:12px;">Hapus<span class="dash-ring" id="ring-hapus"></span></span>
              </td>
            </tr>
            <tr>
              <td class="mono">TRX-20261222-005</td>
              <td>R Demam ×5</td>
              <td class="mono" style="font-weight:700;">Rp245.000</td>
              <td><span class="badge badge-green">AKTIF</span></td>
              <td style="text-align:right;"><span class="btn btn-ghost" style="padding:5px 10px;font-size:12px;">Edit</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div id="scene-audit" style="display:none;" data-show-display="block">
      <div class="panel" style="padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span class="section-label" style="margin:0;">Audit Log Permanen (Append-Only)</span>
          <span class="badge badge-green">TIDAK BISA DIHAPUS</span>
        </div>
        <div class="row-ledger" id="audit-row-rev" style="background:var(--danger-soft);padding:12px;border-radius:4px;border:1.5px solid rgba(180,35,24,0.3);margin-bottom:10px;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="badge badge-red">BATAL NOTA</span>
              <span style="font-size:15px;font-weight:700;">Batal TRX-20261222-002</span>
            </div>
            <div class="mono" style="font-size:13px;color:var(--danger);margin-top:4px;">Alasan: Salah input jumlah obat</div>
            <div class="mono" style="font-size:12px;color:var(--muted);margin-top:2px;">Kasir: Ica · 22 Des 2026, 09:14 WIB</div>
          </div>
          <span class="badge badge-green">+1 ED 2027-09-30</span>
          <span class="dash-ring" id="ring-audit-row"></span>
        </div>
        <div class="row-ledger" style="padding:10px;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="badge badge-green">KOREKSI STOK</span>
              <span style="font-size:14px;font-weight:600;">AMLODIPINE 10MG HJ (+1)</span>
            </div>
            <div class="mono" style="font-size:12px;color:var(--muted);margin-top:2px;">Kembali ke batch ED 2027-09-30 · Ica · 09:14</div>
          </div>
          <span class="mono" style="font-weight:700;color:var(--apotek);">+1</span>
        </div>
      </div>
    </div>
  `;

  const overlayHtml = `
    <div class="frame-modal-backdrop" id="modal-hapus">
      <div class="frame-modal">
        <div style="font-size:17px;font-weight:700;color:var(--danger);margin-bottom:6px;">Hapus Nota TRX-20261222-002?</div>
        <p style="font-size:13px;color:var(--muted);margin-bottom:12px;">Konsep reverse: log lama tetap tersimpan, stok kembali otomatis ke batch expired semula atas nama <strong>Ica</strong>.</p>
        <div class="section-label">Alasan Pembatalan (Wajib)</div>
        <div class="field-box focused" style="margin-bottom:14px;">
          <span><span id="reason-text"></span><span class="type-caret" id="reason-caret"></span></span>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <span class="btn btn-ghost">Batal</span>
          <span class="btn btn-danger-solid" id="btn-confirm-hapus">Simpan Pembatalan<span class="dash-ring" id="ring-confirm"></span></span>
        </div>
      </div>
    </div>
    <div class="stamp stamp-green" id="stamp-stok-balik" style="right:40px;top:36px;">STOK KEMBALI</div>
  `;

  const { tl, S, svg, atWord, atWordEnd } = MK.createEpisode({
    epId: "ep02-edit-hapus-audit",
    mode,
    chromeOptions: {
      mode,
      activeNav: "kasir",
      epCode: "EP 02 / 05",
      epTag: isDesktop ? "DESKTOP 16:9" : "MOBILE 9:16",
      headlineHtml: 'SALAH INPUT? <span class="hl-verm">HAPUS AMAN</span>',
      subtext: "Konsep reverse di balik layar: stok balik & audit permanen.",
      bodyHtml: kasirTableHtml,
      overlayHtml,
    },
  });

  const arrStok = isDesktop
    ? MK.addCurvedArrow(svg, "arr-stok-balik", 760, 210, 860, 175, 975, 260, "#14533C")
    : MK.addCurvedArrow(svg, "arr-stok-balik", 310, 410, 420, 385, 535, 455, "#14533C");

  // Beat 1: Highlight Edit + Click Hapus on TRX-20261222-002
  MK.setStep(tl, "LANGKAH 1 / 3", 'KLIK <span class="hl-verm">EDIT / HAPUS</span>', "Tombol familiar, tanpa istilah teknis yang membingungkan.", S[1].start);
  MK.showDashRing(tl, "#ring-edit", atWord(1, "Edit", -0.08), 0.7);
  MK.showDashRing(tl, "#ring-hapus", atWord(1, "Hapus", -0.08), 1.6);
  MK.clickAt(tl, mode, "#btn-hapus-nota", atWord(1, "Hapus", 0.05));
  tl.to("#modal-hapus", { opacity: 1, duration: 0.25 }, atWord(1, "familiar"));

  // Beat 2: Type cancellation reason & confirm
  MK.setStep(tl, "LANGKAH 2 / 3", 'ISI ALASAN &amp; <span class="hl-green">SIMPAN</span>', "Alasan singkat dicatat atas nama kasir yang bertugas.", S[2].start);
  tl.to("#reason-caret", { opacity: 1, duration: 0.1 }, atWord(2, "Ketik"));
  MK.typeText(tl, "#reason-text", "Salah input jumlah obat", atWord(2, "Ketik", 0.08), 1.5);
  MK.showDashRing(tl, "#ring-confirm", atWord(2, "tekan", -0.10), 1.1);
  MK.clickAt(tl, mode, "#btn-confirm-hapus", atWord(2, "simpan", -0.08));
  tl.to("#modal-hapus", { opacity: 0, duration: 0.22 }, atWordEnd(2, "simpan"));

  // Beat 3: Struck-through BATAL + Stock returns to exact batch ED + curved arrow
  tl.call(() => {
    document.getElementById("target-sale-row").style.background = "var(--danger-soft)";
    document.getElementById("target-sale-name").style.textDecoration = "line-through";
    document.getElementById("target-sale-total").style.textDecoration = "line-through";
    const b = document.getElementById("target-sale-badge");
    b.className = "badge badge-red";
    b.textContent = "BATAL";
    document.getElementById("kpi-masuk").textContent = "Rp400.000";
    document.getElementById("kpi-stok").textContent = "99 (ED 2027-09-30)";
    document.getElementById("kpi-nota").textContent = "4";
    document.getElementById("topbar-masuk").textContent = "Rp400.000";
  }, null, atWord(3, "BATAL", -0.10));
  MK.showToast(tl, "TRX-20261222-002 dibatalkan. Stok kembali.", atWord(3, "BATAL"), 2.8);
  MK.showArrow(tl, arrStok, atWord(4, "kembali"), 2.5);
  MK.showStamp(tl, "#stamp-stok-balik", atWord(4, "utuh"), 2.6);

  // Beat 4: Switch to Audit Log tab
  MK.setStep(tl, "LANGKAH 3 / 3", 'CEK <span class="hl-green">AUDIT LOG</span>', "Semua aksi, aktor, jam, dan alasan tercatat permanen.", S[5].start);
  MK.clickAt(tl, mode, "#nav-audit", atWord(5, "buka", -0.08));
  MK.switchNav(tl, "audit", "Audit Log", atWord(5, "Audit"));
  MK.hide(tl, "#scene-kasir", atWord(5, "Audit"));
  MK.show(tl, "#scene-audit", atWord(5, "Audit"), "block");
  MK.showDashRing(tl, "#ring-audit-row", atWord(5, "melihat"), 4.2);
};
