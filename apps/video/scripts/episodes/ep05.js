window.initEp05 = function (mode) {
  const isDesktop = mode === "desktop";
  const MK = window.MotionKit;

  const bodyHtml = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
      <div class="seg-tabs">
        <div class="seg-tab active-ink" id="m-tab-obat">Daftar Obat</div>
        <div class="seg-tab" id="m-tab-resep">Resep / Racikan<span class="dash-ring" id="ring-m-resep"></span></div>
      </div>
      <div style="display:flex;align-items:center;gap:10px;">
        <div id="toggle-deleted" style="display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--muted);padding:6px 10px;border:1.5px solid var(--line);border-radius:4px;background:var(--surface);position:relative;">
          <span class="mono" id="chk-del-box" style="width:16px;height:16px;border:1.5px solid var(--line-strong);border-radius:3px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;"></span>
          <span>Tampilkan terhapus</span>
          <span class="dash-ring" id="ring-tampilkan"></span>
        </div>
        <span class="btn btn-primary" id="btn-add-obat" style="padding:7px 14px;">+ Obat<span class="dash-ring" id="ring-add-obat"></span></span>
      </div>
    </div>

    <div id="m-view-obat" class="panel" style="padding:14px;">
      <table class="data-table">
        <thead>
          <tr><th>Kode</th><th>Nama Obat</th><th style="text-align:right;">Harga</th><th>Status</th></tr>
        </thead>
        <tbody>
          <tr id="row-new-obat" style="display:none;background:var(--apotek-soft);" data-show-display="table-row">
            <td class="mono" style="font-weight:700;">A0020</td>
            <td><strong>PARACETAMOL 500MG</strong></td>
            <td class="mono" style="text-align:right;font-weight:700;">Rp6.000</td>
            <td><span class="badge badge-green">AKTIF</span></td>
          </tr>
          <tr>
            <td class="mono">A0002</td>
            <td>AMLODIPINE 10MG HJ</td>
            <td class="mono" style="text-align:right;font-weight:700;">Rp9.500</td>
            <td><span class="badge badge-green">AKTIF</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div id="m-view-resep" style="display:none;" data-show-display="block">
      <div class="chip-grid">
        <div class="panel" style="padding:14px;">
          <div style="display:flex;justify-content:space-between;align-items:start;">
            <div>
              <div style="font-size:16px;font-weight:700;">R Demam</div>
              <div class="mono" style="font-size:14px;color:var(--apotek);font-weight:700;margin-top:2px;">Rp49.000</div>
            </div>
            <span class="badge badge-racik">RESEP</span>
          </div>
          <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:6px;">
            <span class="btn btn-ghost" style="padding:4px 10px;font-size:12px;">Edit</span>
            <span class="btn btn-danger" style="padding:4px 10px;font-size:12px;">Hapus</span>
          </div>
        </div>

        <div class="panel" id="card-salep" style="padding:14px;">
          <div style="display:flex;justify-content:space-between;align-items:start;">
            <div>
              <div style="font-size:16px;font-weight:700;" id="salep-title">Salep Racik</div>
              <div class="mono" style="font-size:14px;color:var(--apotek);font-weight:700;margin-top:2px;">Rp20.000</div>
            </div>
            <span class="badge badge-racik" id="salep-badge">RESEP</span>
          </div>
          <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:6px;">
            <span class="btn btn-danger" id="btn-hapus-salep" style="padding:4px 10px;font-size:12px;">Hapus<span class="dash-ring" id="ring-hapus-salep"></span></span>
            <span class="btn btn-primary" id="btn-pulihkan-salep" style="display:none;padding:4px 12px;font-size:12px;" data-show-display="inline-flex">Pulihkan<span class="dash-ring dash-ring-green" id="ring-pulihkan"></span></span>
          </div>
        </div>
      </div>
    </div>

    ${!isDesktop ? `
      <div class="panel" style="padding:12px;margin-top:14px;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div class="section-label" style="margin:0;">Pengguna Aktif</div>
          <div style="font-size:14px;font-weight:700;">Ica (owner)</div>
        </div>
        <span class="btn btn-ghost" id="btn-kelola-aktor-mob" style="padding:6px 12px;font-size:12px;">Kelola<span class="dash-ring" id="ring-kelola-aktor"></span></span>
      </div>
    ` : ""}
  `;

  const overlayHtml = `
    <div class="frame-modal-backdrop" id="modal-aktor">
      <div class="frame-modal">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <div style="font-size:17px;font-weight:700;">Kelola Pengguna Aktif</div>
          <span class="btn btn-primary" id="btn-tambah-kasir" style="padding:5px 10px;font-size:12px;">+ Tambah Kasir<span class="dash-ring dash-ring-green" id="ring-tambah-kasir"></span></span>
        </div>
        <div class="row-ledger">
          <div><strong>Ica</strong> <span class="badge badge-green" style="margin-left:6px;">OWNER</span></div>
          <span class="badge badge-green">AKTIF</span>
        </div>
        <div class="row-ledger" id="row-aktor-dina" style="display:none;background:var(--apotek-soft);padding:10px;border-radius:4px;" data-show-display="flex">
          <div><strong>Dina</strong> <span class="badge badge-muted" style="margin-left:6px;">KASIR</span></div>
          <span class="badge badge-green">BARU DITAMBAH</span>
        </div>
      </div>
    </div>
    <div class="stamp stamp-green" id="stamp-pulih" style="right:40px;top:36px;">DIPULIHKAN</div>
  `;

  const { tl, S, svg } = MK.createEpisode({
    epId: "ep05-master-soft-delete",
    mode,
    chromeOptions: {
      mode,
      activeNav: "stok",
      epCode: "EP 05 / 05",
      epTag: isDesktop ? "DESKTOP 16:9" : "MOBILE 9:16",
      headlineHtml: 'MASTER DATA &amp; <span class="hl-green">SOFT DELETE</span>',
      subtext: "Tambah obat, resep nama+harga, Hapus/Pulihkan, & kelola kasir.",
      bodyHtml,
      overlayHtml,
    },
  });

  const arrPulih = isDesktop
    ? MK.addCurvedArrow(svg, "arr-pulihkan", 1180, 480, 1280, 460, 1380, 520, "#14533C")
    : MK.addCurvedArrow(svg, "arr-pulihkan", 600, 650, 720, 635, 830, 705, "#14533C");

  // Beat 1: + Obat
  MK.setStep(tl, "LANGKAH 1 / 4", 'TAMBAH <span class="hl-green">OBAT BARU</span>', "Daftar master obat rapi dengan kode otomatis.", S[1].start);
  MK.showDashRing(tl, "#ring-add-obat", S[1].start + 0.4, 1.2);
  MK.clickAt(tl, mode, "#btn-add-obat", S[1].start + 1.0);
  MK.show(tl, "#row-new-obat", S[1].start + 1.2, "table-row");
  MK.showToast(tl, "PARACETAMOL 500MG (A0020) ditambah", S[1].start + 1.25, 2.0);

  // Beat 2: Switch to Resep / Racikan (nama & harga saja)
  MK.setStep(tl, "LANGKAH 2 / 4", 'KELOLA <span class="hl-verm">RESEP / RACIKAN</span>', "Cukup atur nama & harga resep, praktis tanpa bahan.", S[2].start);
  MK.showDashRing(tl, "#ring-m-resep", S[2].start + 0.3, 1.1);
  MK.clickAt(tl, mode, "#m-tab-resep", S[2].start + 0.8);
  MK.hide(tl, "#m-view-obat", S[2].start + 0.95);
  MK.show(tl, "#m-view-resep", S[2].start + 0.95, "block");
  tl.call(() => {
    document.getElementById("m-tab-obat").classList.remove("active-ink");
    document.getElementById("m-tab-resep").classList.add("active-racik");
  }, null, S[2].start + 0.95);

  // Beat 3: Soft Delete (Hapus -> [TERHAPUS])
  MK.setStep(tl, "LANGKAH 3 / 4", 'HAPUS AMAN &amp; <span class="hl-green">PULIHKAN</span>', "Soft delete menjaga riwayat nota lama tetap utuh.", S[3].start);
  MK.showDashRing(tl, "#ring-hapus-salep", S[3].start + 0.5, 1.4);
  MK.clickAt(tl, mode, "#btn-hapus-salep", S[3].start + 1.2);
  MK.hide(tl, "#btn-hapus-salep", S[3].start + 1.35);
  MK.show(tl, "#btn-pulihkan-salep", S[3].start + 1.35, "inline-flex");
  tl.call(() => {
    const card = document.getElementById("card-salep");
    card.style.opacity = "0.55";
    card.style.background = "var(--paper)";
    document.getElementById("salep-title").style.textDecoration = "line-through";
    const b = document.getElementById("salep-badge");
    b.className = "badge badge-red";
    b.textContent = "TERHAPUS";
  }, null, S[3].start + 1.35);
  MK.showToast(tl, "Salep Racik dihapus (soft delete, riwayat aman)", S[3].start + 1.4, 2.2);

  // Beat 4: Toggle Tampilkan terhapus + Pulihkan + curved arrow
  MK.showDashRing(tl, "#ring-tampilkan", S[4].start + 0.3, 1.0);
  MK.clickAt(tl, mode, "#toggle-deleted", S[4].start + 0.8);
  tl.call(() => {
    const chk = document.getElementById("chk-del-box");
    chk.textContent = "✓";
    chk.style.background = "var(--apotek)";
    chk.style.color = "#fff";
  }, null, S[4].start + 0.95);
  MK.showArrow(tl, arrPulih, S[4].start + 1.2, 1.9);
  MK.showDashRing(tl, "#ring-pulihkan", S[4].start + 1.5, 1.1);
  MK.clickAt(tl, mode, "#btn-pulihkan-salep", S[4].start + 2.0);
  MK.hide(tl, "#btn-pulihkan-salep", S[4].start + 2.15);
  MK.show(tl, "#btn-hapus-salep", S[4].start + 2.15, "inline-flex");
  tl.call(() => {
    const card = document.getElementById("card-salep");
    card.style.opacity = "1";
    card.style.background = "var(--surface)";
    document.getElementById("salep-title").style.textDecoration = "none";
    const b = document.getElementById("salep-badge");
    b.className = "badge badge-racik";
    b.textContent = "RESEP";
  }, null, S[4].start + 2.15);
  MK.showStamp(tl, "#stamp-pulih", S[4].start + 2.2, 2.0);

  // Beat 5: Pengguna Aktif -> Kelola -> Animate adding Dina
  MK.setStep(tl, "LANGKAH 4 / 4", 'KELOLA <span class="hl-verm">PENGGUNA AKTIF</span>', "Tambah atau nonaktifkan akun kasir dari sidebar.", S[5].start);
  const kelolaSel = isDesktop ? "#btn-kelola-aktor" : "#btn-kelola-aktor-mob";
  MK.showDashRing(tl, "#ring-kelola-aktor", S[5].start + 0.3, 1.0);
  MK.clickAt(tl, mode, kelolaSel, S[5].start + 0.85);
  tl.to("#modal-aktor", { opacity: 1, duration: 0.25 }, S[5].start + 1.05);
  MK.showDashRing(tl, "#ring-tambah-kasir", S[5].start + 1.55, 0.9);
  MK.clickAt(tl, mode, "#btn-tambah-kasir", S[5].start + 2.0);
  MK.show(tl, "#row-aktor-dina", S[5].start + 2.15, "flex");
  MK.showToast(tl, "Kasir Dina berhasil ditambahkan", S[5].start + 2.2, 2.2);
};
