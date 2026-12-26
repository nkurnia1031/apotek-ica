/**
 * Aplikasi Apotek: Shared Finite GSAP CapCut Motion Kit (Mobile 9:16 & Desktop 16:9)
 * HyperFrames compliant:
 *   - Single finite gsap.timeline({ paused: true })
 *   - Deterministic hidden-element coordinate measurement (seek-safe)
 *   - Dynamic SVG path length for curved arrows (opacity: 0 until VO cue)
 *   - Camera zoom/pan applied strictly to .mvp-scroll inside .mvp-body
 */
(function () {
  const NAV_ITEMS = [
    { id: "kasir", label: "Kasir" },
    { id: "stok", label: "Stok", badge: "3" },
    { id: "pengeluaran", label: "Keluar" },
    { id: "laporan", label: "Laporan" },
    { id: "audit", label: "Audit" },
    { id: "tutorial", label: "Tutorial" },
  ];

  /**
   * Deterministically measures an element's center relative to #root,
   * even if the element or an ancestor is currently display: none at t=0.
   * Applies optional scrollOffsetY for targets clicked after scrollInner().
   */
  function getElCenter(targetEl, rootEl, scrollOffsetY = 0) {
    if (!targetEl || !rootEl) return { x: 400, y: 400 };
    const hiddenAncestors = [];
    let cur = targetEl;
    while (cur && cur !== rootEl && cur.nodeType === 1) {
      if (window.getComputedStyle(cur).display === "none") {
        hiddenAncestors.push({ el: cur, prev: cur.style.display });
        cur.style.display = cur.dataset.showDisplay || "block";
      }
      cur = cur.parentElement;
    }

    const r = targetEl.getBoundingClientRect();
    const b = rootEl.getBoundingClientRect();

    for (let i = hiddenAncestors.length - 1; i >= 0; i--) {
      hiddenAncestors[i].el.style.display = hiddenAncestors[i].prev;
    }

    return {
      x: Math.round(r.left - b.left + r.width / 2),
      y: Math.round(r.top - b.top + r.height / 2 + scrollOffsetY),
    };
  }

  function buildChromeHTML({ mode, activeNav, epCode, epTag, headlineHtml, subtext, actorName = "Ica (owner)", masukText = "Rp408.000", showCartShortcut = false, bodyHtml, overlayHtml = "" }) {
    const isDesktop = mode === "desktop";
    const cartBtnDesk = showCartShortcut
      ? `<span class="mvp-cart-btn" id="btn-sticky-cart"><span>Keranjang</span><span class="mvp-cart-badge" id="sticky-cart-badge">0</span><span class="dash-ring" id="ring-sticky-cart"></span></span>`
      : "";
    const cartBtnMob = showCartShortcut
      ? `<span class="mvp-cart-btn" id="btn-sticky-cart" style="padding:5px 9px;font-size:12px;"><span>Keranjang</span><span class="mvp-cart-badge" id="sticky-cart-badge">0</span><span class="dash-ring" id="ring-sticky-cart"></span></span>`
      : "";
    const navItemsHtml = NAV_ITEMS.map((n) => {
      const active = n.id === activeNav ? " active" : "";
      const badge = n.badge ? `<span class="sidebar-badge">${n.badge}</span>` : "";
      if (isDesktop) {
        return `<div class="sidebar-item${active}" id="nav-${n.id}"><span>${n.label}</span>${badge}</div>`;
      }
      return `<div class="mvp-navitem${active}" id="nav-${n.id}"><span>${n.label}</span></div>`;
    }).join("");

    const frameInner = isDesktop
      ? `
        <aside class="desktop-sidebar">
          <div class="sidebar-brand">
            <div class="mvp-plus">+</div>
            <div>
              <div class="mvp-brand-title">Aplikasi Apotek</div>
              <div class="mvp-brand-sub">OPERASIONAL HARIAN</div>
            </div>
          </div>
          <nav class="sidebar-nav">${navItemsHtml}</nav>
          <div class="sidebar-actor-box" id="sidebar-actor-box">
            <div class="sidebar-actor-head">
              <span class="section-label" style="margin:0;">Pengguna Aktif</span>
              <span class="btn btn-ghost" id="btn-kelola-aktor" style="padding:3px 9px;font-size:12px;">Kelola<span class="dash-ring" id="ring-kelola-aktor"></span></span>
            </div>
            <div class="sidebar-actor-select">
              <span id="active-actor-label">${actorName}</span>
              <span class="mono" style="font-size:12px;color:var(--muted);">v</span>
            </div>
          </div>
        </aside>
        <div class="desktop-main">
          <header class="mvp-topbar">
            <div>
              <div class="mvp-brand-title" id="topbar-page-title">${NAV_ITEMS.find((x) => x.id === activeNav)?.label || "Kasir"}</div>
              <div class="mvp-brand-sub">22 DESEMBER 2026 · DATA AKTUAL</div>
            </div>
            <div class="mvp-topbar-right">
              <span class="mvp-pill-date">2026-12-22</span>
              <span class="mvp-pill-masuk" id="topbar-masuk">${masukText}</span>
              ${cartBtnDesk}
            </div>
          </header>
          <div class="mvp-body">
            <div class="mvp-scroll" id="mvp-scroll">${bodyHtml}</div>
            ${overlayHtml}
            <div class="app-toast" id="app-toast">Tersimpan</div>
          </div>
        </div>
      `
      : `
        <header class="mvp-topbar">
          <div class="mvp-brand">
            <div class="mvp-plus">+</div>
            <div>
              <div class="mvp-brand-title">Aplikasi Apotek</div>
              <div class="mvp-brand-sub">22 Des 2026 · ${actorName}</div>
            </div>
          </div>
          <div class="mvp-topbar-right">
            <span class="mvp-pill-masuk" id="topbar-masuk">${masukText}</span>
            ${cartBtnMob}
          </div>
        </header>
        <div class="mvp-body">
          <div class="mvp-scroll" id="mvp-scroll">${bodyHtml}</div>
          ${overlayHtml}
          <div class="app-toast" id="app-toast">Tersimpan</div>
        </div>
        <nav class="mvp-bottomnav">${navItemsHtml}</nav>
      `;

    const pointerHtml = isDesktop
      ? `
        <svg class="mouse-cursor" id="mouse-cursor" viewBox="0 0 32 32" fill="none">
          <path d="M5 3L25 14L15 17L11 27L5 3Z" fill="#17211C" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>
        </svg>
        <div class="cursor-ring" id="cursor-ring"></div>
      `
      : `
        <div class="tap-ripple" id="tap-ripple"></div>
        <div class="tap-ripple-outer" id="tap-ripple-outer"></div>
      `;

    return `
      <div class="progress-rail"><div class="progress-fill" id="prog-fill"></div></div>
      <div class="ep-header">
        <div class="ep-header-left">
          <div class="ep-pill"><span class="ep-dot"></span><span>${epCode}</span></div>
          <div class="step-badge" id="step-badge">LANGKAH 1</div>
        </div>
        <div class="ep-tag">${epTag}</div>
      </div>
      <div class="beat-banner" id="beat-banner">
        <h1 class="beat-headline" id="beat-headline">${headlineHtml}</h1>
        <p class="beat-sub" id="beat-sub">${subtext}</p>
      </div>
      <div class="mvp-frame" id="mvp-frame">${frameInner}</div>
      <svg class="annot-layer" id="annot-layer" viewBox="0 0 ${isDesktop ? 1920 : 1080} ${isDesktop ? 1080 : 1920}"></svg>
      ${pointerHtml}
      <div class="capcut-zone"><div class="capcut-box" id="capcut-box"></div></div>
      <div class="ep-footer">
        <span>APLIKASI APOTEK · VUE 3</span>
        <span>${epCode}</span>
      </div>
    `;
  }

  function normalizeCueToken(tok) {
    return String(tok || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  }

  function createCueResolver(epId, timing) {
    window.__cueManifest = window.__cueManifest || {};
    const manifest = [];
    window.__cueManifest[epId] = manifest;

    function resolve(segIdx, keyword, offsetSec, useEnd) {
      const segs = (timing && timing.segments) || [];
      const seg = segs[segIdx];
      if (!seg) {
        throw new Error(`[MotionKit] Invalid segment index ${segIdx} for ${epId}`);
      }
      const segWords = ((timing && timing.words) || []).filter(
        (w) => w.start >= seg.start - 0.02 && w.end <= seg.end + 0.02
      );
      const targetToks = String(keyword || "")
        .split(/\s+/)
        .map(normalizeCueToken)
        .filter(Boolean);
      const normWords = segWords.map((w) => normalizeCueToken(w.text));
      let baseTime = null;
      for (let i = 0; i <= normWords.length - targetToks.length; i++) {
        let ok = true;
        for (let j = 0; j < targetToks.length; j++) {
          if (normWords[i + j] !== targetToks[j] && !normWords[i + j].startsWith(targetToks[j])) {
            ok = false;
            break;
          }
        }
        if (ok) {
          baseTime = useEnd ? segWords[i + targetToks.length - 1].end : segWords[i].start;
          break;
        }
      }
      if (baseTime === null) {
        throw new Error(`[MotionKit] Keyword "${keyword}" not found in ${epId} segment ${segIdx}`);
      }
      const off = Number(offsetSec || 0);
      const maxT = Number(timing.audioDuration || timing.compositionDuration || 60);
      const rawTime = Number((baseTime + off).toFixed(3));
      const outOfRange = rawTime < 0 || rawTime > maxT;
      const resolved = Math.max(0, Math.min(maxT, rawTime));
      manifest.push({
        epId,
        segIdx,
        keyword,
        offsetSec: off,
        useEnd: Boolean(useEnd),
        rawTime,
        time: resolved,
        outOfRange,
        segStart: seg.start,
        segEnd: seg.end,
      });
      return resolved;
    }

    return {
      atWord: (segIdx, keyword, offsetSec = 0) => resolve(segIdx, keyword, offsetSec, false),
      atWordEnd: (segIdx, keyword, offsetSec = 0) => resolve(segIdx, keyword, offsetSec, true),
      manifest,
    };
  }

  function createEpisode({ epId, mode, chromeOptions }) {
    const compId = `${epId}-${mode}`;
    const root = document.getElementById("root");
    const timing = window.__VIDEO_TIMINGS__[epId];
    root.innerHTML = buildChromeHTML(chromeOptions);
    const tl = gsap.timeline({ paused: true });
    const dur = timing.compositionDuration;
    tl.to("#prog-fill", { scaleX: 1, duration: dur, ease: "none" }, 0);
    mountCapCutCaptions(tl, epId, document.getElementById("capcut-box"));
    window.__timelines = window.__timelines || {};
    window.__timelines[compId] = tl;
    const cueResolver = createCueResolver(epId, timing);
    return {
      compId,
      tl,
      timing,
      S: timing.segments,
      svg: document.getElementById("annot-layer"),
      atWord: cueResolver.atWord,
      atWordEnd: cueResolver.atWordEnd,
      cueManifest: cueResolver.manifest,
    };
  }

  function mountCapCutCaptions(tl, epId, boxEl) {
    const data = window.__VIDEO_TIMINGS__ && window.__VIDEO_TIMINGS__[epId];
    if (!data || !boxEl) return { duration: 30, segments: [] };
    const phrases = data.phrases || [];
    phrases.forEach((ph) => {
      tl.call(
        () => {
          boxEl.innerHTML = ph.words
            .map((w, i) => `<span class="cap-word" data-wi="${i}">${w.text}</span>`)
            .join("");
        },
        null,
        ph.start
      );
      ph.words.forEach((w, i) => {
        tl.call(
          () => {
            const spans = boxEl.querySelectorAll(".cap-word");
            spans.forEach((sp, idx) => {
              sp.classList.toggle("is-active", idx === i);
              sp.style.transform = idx === i ? "scale(1.06)" : "scale(1)";
            });
          },
          null,
          w.start
        );
      });
    });
    return {
      duration: data.compositionDuration,
      audioDuration: data.audioDuration,
      segments: data.segments,
    };
  }

  function typeText(tl, elSel, text, startTime, duration) {
    const el = document.querySelector(elSel);
    if (!el) return;
    const obj = { n: 0 };
    tl.to(
      obj,
      {
        n: text.length,
        duration: Math.max(0.25, duration),
        ease: "none",
        onUpdate: () => {
          el.textContent = text.slice(0, Math.round(obj.n));
        },
      },
      startTime
    );
  }

  function clickAt(tl, mode, targetSel, time, scrollOffsetY = 0) {
    const root = document.getElementById("root");
    const target = document.querySelector(targetSel);
    if (!target || !root) return;
    const pos = getElCenter(target, root, scrollOffsetY);
    if (mode === "desktop") {
      const cur = "#mouse-cursor";
      const ring = "#cursor-ring";
      tl.to(cur, { opacity: 1, x: pos.x, y: pos.y, duration: 0.42, ease: "power2.out" }, Math.max(0, time - 0.42));
      tl.set(ring, { left: pos.x, top: pos.y, scale: 0.2, opacity: 0.95 }, time);
      tl.to(ring, { scale: 1.5, opacity: 0, duration: 0.4, ease: "power2.out" }, time);
    } else {
      const r1 = "#tap-ripple";
      const r2 = "#tap-ripple-outer";
      tl.set(r1, { left: pos.x, top: pos.y, scale: 0.25, opacity: 0.95 }, time);
      tl.to(r1, { scale: 1.25, opacity: 0, duration: 0.42, ease: "power2.out" }, time);
      tl.set(r2, { left: pos.x, top: pos.y, scale: 0.3, opacity: 0.85 }, time + 0.05);
      tl.to(r2, { scale: 1.45, opacity: 0, duration: 0.48, ease: "power2.out" }, time + 0.05);
    }
    tl.to(target, { scale: 0.95, duration: 0.09, ease: "power2.in" }, time);
    tl.to(target, { scale: 1, duration: 0.16, ease: "back.out(2)" }, time + 0.09);
  }

  function show(tl, sel, time, display = "block") {
    tl.set(sel, { display }, time);
  }

  function hide(tl, sel, time) {
    tl.set(sel, { display: "none" }, time);
  }

  function showDashRing(tl, ringSel, startTime, holdDur) {
    tl.to(ringSel, { opacity: 1, duration: 0.18, ease: "power2.out" }, startTime);
    tl.to(ringSel, { opacity: 0, duration: 0.22, ease: "power2.in" }, startTime + holdDur);
  }

  function addCurvedArrow(svgEl, id, x1, y1, cx, cy, x2, y2, color = "#D9480F") {
    const ns = "http://www.w3.org/2000/svg";
    const g = document.createElementNS(ns, "g");
    g.setAttribute("id", id);
    g.setAttribute("class", "annot-arrow");
    g.style.opacity = "0";

    const path = document.createElementNS(ns, "path");
    path.setAttribute("id", `${id}-path`);
    path.setAttribute("d", `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", color);
    path.setAttribute("stroke-width", "6");
    path.setAttribute("stroke-linecap", "round");

    const ang = Math.atan2(y2 - cy, x2 - cx);
    const headLen = 18;
    const ax1 = x2 - headLen * Math.cos(ang - 0.5);
    const ay1 = y2 - headLen * Math.sin(ang - 0.5);
    const ax2 = x2 - headLen * Math.cos(ang + 0.5);
    const ay2 = y2 - headLen * Math.sin(ang + 0.5);

    const head = document.createElementNS(ns, "path");
    head.setAttribute("id", `${id}-head`);
    head.setAttribute("d", `M ${ax1.toFixed(1)} ${ay1.toFixed(1)} L ${x2} ${y2} L ${ax2.toFixed(1)} ${ay2.toFixed(1)}`);
    head.setAttribute("fill", "none");
    head.setAttribute("stroke", color);
    head.setAttribute("stroke-width", "6");
    head.setAttribute("stroke-linecap", "round");
    head.setAttribute("stroke-linejoin", "round");
    head.style.opacity = "0";

    g.appendChild(path);
    g.appendChild(head);
    svgEl.appendChild(g);

    const totalLen = Math.ceil(typeof path.getTotalLength === "function" ? path.getTotalLength() : 420);
    path.setAttribute("stroke-dasharray", String(totalLen));
    path.setAttribute("stroke-dashoffset", String(totalLen));

    return { g: `#${id}`, path: `#${id}-path`, head: `#${id}-head`, length: totalLen };
  }

  function showArrow(tl, arrowObj, startTime, holdDur) {
    tl.to(arrowObj.g, { opacity: 1, duration: 0.08 }, startTime);
    tl.to(arrowObj.path, { strokeDashoffset: 0, duration: 0.42, ease: "power2.out" }, startTime);
    tl.to(arrowObj.head, { opacity: 1, duration: 0.12 }, startTime + 0.34);
    tl.to(arrowObj.g, { opacity: 0, duration: 0.25 }, startTime + holdDur);
  }

  function showStamp(tl, stampSel, startTime, holdDur = 2.4) {
    tl.fromTo(
      stampSel,
      { scale: 1.55, opacity: 0, rotation: -8 },
      { scale: 1, opacity: 1, rotation: -4, duration: 0.28, ease: "back.out(2)" },
      startTime
    );
    if (holdDur > 0) {
      tl.to(stampSel, { opacity: 0, duration: 0.25 }, startTime + holdDur);
    }
  }

  function showToast(tl, message, startTime, holdDur = 2.6) {
    const el = document.getElementById("app-toast");
    if (!el) return;
    tl.call(() => { el.textContent = message; }, null, startTime);
    tl.to(el, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" }, startTime);
    tl.to(el, { opacity: 0, y: 12, duration: 0.22, ease: "power2.in" }, startTime + holdDur);
  }

  function setStep(tl, label, headlineHtml, subtext, startTime) {
    tl.call(
      () => {
        const b = document.getElementById("step-badge");
        const h = document.getElementById("beat-headline");
        const s = document.getElementById("beat-sub");
        if (b && label) b.textContent = label;
        if (h && headlineHtml) h.innerHTML = headlineHtml;
        if (s && subtext !== undefined) s.textContent = subtext;
      },
      null,
      startTime
    );
    tl.fromTo("#step-badge", { scale: 0.88 }, { scale: 1, duration: 0.22, ease: "back.out(2)" }, startTime);
  }

  function scrollInner(tl, yPx, startTime, dur = 0.65) {
    tl.to("#mvp-scroll", { y: yPx, duration: dur, ease: "power2.inOut" }, startTime);
  }

  function zoomInner(tl, scale, origin, startTime, dur = 0.55) {
    tl.to("#mvp-scroll", { scale, transformOrigin: origin, duration: dur, ease: "power2.inOut" }, startTime);
  }

  function switchNav(tl, navId, titleText, startTime) {
    tl.call(
      () => {
        document.querySelectorAll(".sidebar-item, .mvp-navitem").forEach((el) => {
          el.classList.toggle("active", el.id === `nav-${navId}`);
        });
        const t = document.getElementById("topbar-page-title");
        if (t && titleText) t.textContent = titleText;
      },
      null,
      startTime
    );
  }

  window.MotionKit = {
    buildChromeHTML,
    createEpisode,
    createCueResolver,
    mountCapCutCaptions,
    typeText,
    clickAt,
    show,
    hide,
    showDashRing,
    addCurvedArrow,
    showArrow,
    showStamp,
    showToast,
    setStep,
    scrollInner,
    zoomInner,
    switchNav,
    getElCenter,
  };
})();
