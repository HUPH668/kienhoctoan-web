/* Trang chủ theo mẫu "màu sinh học 24h": đổi màu theo giờ, menu lớn theo lớp, khối đa diện ở hero,
   sân khấu thẻ 3D tự xoay, dải đề mới tự cuộn. Chỉ chạy khi có .portal.homex (trang chủ khi chưa đăng nhập). */
(function () {
  "use strict";
  const root = document.querySelector(".homex");
  if (!root) return;
  const $ = (s, el) => (el || root).querySelector(s);
  const $$ = (s, el) => Array.from((el || root).querySelectorAll(s));
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- 1. màu theo 5 khung giờ ---------------- */
  const PH = [
    ["dawn", "🌅", "Sương Mai", "Sương Mai Hổ Phách"], ["day", "☀️", "Nắng Trưa", "Nắng Trưa Lam Ngọc"],
    ["sunset", "🌇", "Hoàng Hôn", "Hoàng Hôn Cánh Sen"], ["evening", "🌆", "Chạng Vạng", "Chạng Vạng Chàm Sâu"],
    ["night", "🌙", "Đêm Tinh Tú", "Đêm Tinh Tú Dịu Mắt"],
  ];
  const phaseOf = (m) => { const h = Math.floor(m / 60) % 24; return h >= 5 && h <= 8 ? 0 : h >= 9 && h <= 14 ? 1 : h >= 15 && h <= 17 ? 2 : h >= 18 && h <= 20 ? 3 : 4; };
  const hhmm = (m) => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  let autoChrono = true;
  const C = (k) => $$('[data-c="' + k + '"]');
  function applyChrono(m, auto) {
    autoChrono = auto;
    const i = phaseOf(m), p = PH[i], t = hhmm(m);
    root.setAttribute("data-chrono", p[0]);
    C("icon").forEach((e) => { e.textContent = p[1]; });
    C("time").forEach((e) => { e.textContent = t; });
    C("short").forEach((e) => { e.textContent = "· " + p[2]; });
    C("read").forEach((e) => { e.textContent = t + " · " + p[3]; });
    C("range").forEach((e) => { e.value = String(m); });
    C("mode").forEach((e) => { e.textContent = auto ? "Tự động" : "Xem trước"; e.classList.toggle("man", !auto); });
    const dot = $(".hm-cp .hm-dot"); if (dot) dot.classList.toggle("man", !auto);
    $$(".hm-preset").forEach((b, j) => b.classList.toggle("on", j === i));
    const a = Math.PI * (1 - m / 1439), cx = (140 + 122 * Math.cos(a)).toFixed(1), cy = (58 - 46 * Math.sin(a)).toFixed(1);
    C("orb").concat(C("glow")).forEach((e) => { e.setAttribute("cx", cx); e.setAttribute("cy", cy); });
  }
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  applyChrono(nowMin(), true);
  setInterval(() => { if (autoChrono) applyChrono(nowMin(), true); }, 20000);
  const cBtn = $("#hmChrono"), cPop = $("#hmChronoPop");
  if (cBtn && cPop) {
    const setPop = (on) => { cPop.hidden = !on; cBtn.setAttribute("aria-expanded", String(on)); };
    cBtn.addEventListener("click", (e) => { e.stopPropagation(); setPop(cPop.hidden); });
    cPop.addEventListener("click", (e) => e.stopPropagation());
    document.addEventListener("click", () => setPop(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !cPop.hidden) { setPop(false); cBtn.focus(); } });
    C("range").forEach((r) => r.addEventListener("input", () => applyChrono(Number(r.value), false)));
    $$(".hm-preset").forEach((b) => b.addEventListener("click", () => applyChrono(Number(b.dataset.preset), false)));
    C("reset").forEach((b) => b.addEventListener("click", () => applyChrono(nowMin(), true)));
  }

  /* ---------------- 2. thanh LỚP 1–12 + menu lớn ---------------- */
  const gb = $(".hm-gb");
  if (gb) {
    const tabs = $$("[data-mega]", gb);
    let open = null, timer = 0;
    const hover = window.matchMedia && window.matchMedia("(hover: hover)").matches;
    const show = (key) => {
      clearTimeout(timer);
      open = key;
      $$(".hm-mega", gb).forEach((m) => { m.hidden = m.dataset.panel !== key; });
      tabs.forEach((t) => { const on = t.dataset.mega === key; t.classList.toggle("on", on); t.setAttribute("aria-expanded", String(on)); });
    };
    const hide = () => { open = null; $$(".hm-mega", gb).forEach((m) => { m.hidden = true; }); tabs.forEach((t) => { t.classList.remove("on"); t.setAttribute("aria-expanded", "false"); }); };
    tabs.forEach((t) => {
      if (hover) t.addEventListener("mouseenter", () => show(t.dataset.mega));
      t.addEventListener("click", (e) => { if (open !== t.dataset.mega) { e.preventDefault(); show(t.dataset.mega); } });
    });
    if (hover) {
      gb.addEventListener("mouseleave", () => { clearTimeout(timer); timer = setTimeout(hide, 180); });
      gb.addEventListener("mouseenter", () => clearTimeout(timer));
      $$(".hm-gt:not([data-mega])", gb).forEach((t) => t.addEventListener("mouseenter", hide));
    }
    document.addEventListener("click", (e) => { if (open && !gb.contains(e.target)) hide(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { const t = tabs.find((x) => x.dataset.mega === open); hide(); if (t) t.focus(); } });
  }

  /* ---------------- 3. hero: khối đa diện + kí hiệu toán ---------------- */
  const cv = $("#hmHeroCv");
  if (cv && cv.getContext) {
    const ctx = cv.getContext("2d");
    const phi = (1 + Math.sqrt(5)) / 2;
    const verts = [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]]
      .map(([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; });
    const edges = [];
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (Math.hypot(verts[i][0] - verts[j][0], verts[i][1] - verts[j][1], verts[i][2] - verts[j][2]) < 1.15) edges.push([i, j]);
    const syms = ["∑", "∫", "π", "√", "Δ"];
    const parts = Array.from({ length: 16 }, (_, i) => ({ x: Math.random(), y: Math.random(), vy: -0.00022 - Math.random() * 0.00026, s: syms[i % 5], z: 13 + (i % 4) * 5 }));
    let w = 0, h = 0, mx = 0, my = 0, aY = 0, aX = 0.25, vis = true;
    const resize = () => {
      const r = cv.parentElement.getBoundingClientRect();
      w = Math.max(300, r.width); h = Math.max(260, r.height);
      const d = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", (e) => { mx = (e.clientX / Math.max(1, innerWidth) - 0.5) * 0.85; my = (e.clientY / Math.max(1, innerHeight) - 0.5) * 0.85; }, { passive: true });
    if ("IntersectionObserver" in window) new IntersectionObserver((en) => { vis = en[0].isIntersecting; }).observe(cv);
    const draw = () => {
      if (vis && !document.hidden) {
        ctx.clearRect(0, 0, w, h);
        const st = getComputedStyle(root);
        ctx.fillStyle = st.getPropertyValue("--sym").trim() || "rgba(79,70,229,.2)";
        parts.forEach((p) => {
          if (!reduce) { p.y += p.vy; if (p.y < -0.05) p.y = 1.05; }
          ctx.font = "700 " + p.z + "px ui-monospace, monospace";
          ctx.fillText(p.s, p.x * w, p.y * h);
        });
        if (!reduce) { aY += 0.004 + mx * 0.003; aX += (0.25 + my * 0.4 - aX) * 0.04; }
        const wide = w > 1000;
        const cx = wide ? w * 0.48 : w * 0.72, cy = wide ? h * 0.5 : h * 0.22, rad = Math.min(w, h) * (wide ? 0.3 : 0.2);
        const cY = Math.cos(aY), sY = Math.sin(aY), cX = Math.cos(aX), sX = Math.sin(aX);
        const pr = verts.map(([x, y, z]) => {
          const x1 = x * cY - z * sY, z1 = x * sY + z * cY, y2 = y * cX - z1 * sX, z2 = y * sX + z1 * cX, s = 3.2 / (3.2 - z2 * 0.7);
          return [cx + x1 * rad * s, cy + y2 * rad * s];
        });
        ctx.strokeStyle = st.getPropertyValue("--wire").trim() || "rgba(2,132,199,.22)";
        ctx.lineWidth = 1.2;
        edges.forEach(([i, j]) => { ctx.beginPath(); ctx.moveTo(pr[i][0], pr[i][1]); ctx.lineTo(pr[j][0], pr[j][1]); ctx.stroke(); });
      }
      if (!reduce) requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
    if (reduce) setInterval(draw, 30000);
  }

  /* thẻ "Khai giảng": nghiêng theo chuột */
  const spot = $("#hmSpot");
  if (spot && !reduce) {
    spot.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = spot.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      spot.style.setProperty("--sx", (px * 100).toFixed(1) + "%"); spot.style.setProperty("--sy", (py * 100).toFixed(1) + "%");
      spot.style.transform = "rotateX(" + ((0.5 - py) * 9).toFixed(2) + "deg) rotateY(" + ((px - 0.5) * 11).toFixed(2) + "deg)";
    });
    spot.addEventListener("pointerleave", () => { spot.style.transform = ""; });
  }

  /* dải ảnh trung tâm / sách (ảnh thầy tải lên ở mục Ảnh trang chủ): tự trượt 4 giây/ảnh */
  const gal = $("#hmGal");
  if (gal) {
    const tr = $('[data-g="track"]', gal);
    let gh = false;
    const step = () => { const f = $(".hm-gf", tr); return f ? f.getBoundingClientRect().width + 16 : 300; };
    const move = (d) => {
      const max = tr.scrollWidth - tr.clientWidth - 4;
      if (d > 0 && tr.scrollLeft >= max) tr.scrollTo({ left: 0 });
      else if (d < 0 && tr.scrollLeft <= 4) tr.scrollTo({ left: max });
      else tr.scrollBy({ left: d * step() });
    };
    $$("[data-g=prev],[data-g=next]", gal).forEach((b) => b.addEventListener("click", () => move(b.dataset.g === "next" ? 1 : -1)));
    gal.addEventListener("mouseenter", () => { gh = true; });
    gal.addEventListener("mouseleave", () => { gh = false; });
    tr.addEventListener("touchstart", () => { gh = true; }, { passive: true });
    tr.addEventListener("touchend", () => { setTimeout(() => { gh = false; }, 4000); });
    if (!reduce) setInterval(() => { if (!gh && !document.hidden && tr.scrollWidth > tr.clientWidth + 8) move(1); }, 4000);
  }

  /* ---------------- 4. sân khấu thẻ 3D tự xoay ---------------- */
  const feat = $("#hmFeat");
  const O = { idx: 0, filt: "all", auto: !reduce, hov: false, drag: false, shuf: false, el: 0, last: performance.now(), flash: false };
  const INTERVAL = 3800;
  let oRender = () => {};
  if (feat) {
    const vp = $('[data-o="vp"]', feat), dots = $('[data-o="dots"]', feat);
    const all = $$(".hm-oc", vp);
    vp.classList.add("js");
    const items = () => all.filter((c) => O.filt === "all" || c.dataset.cat === O.filt);
    const status = () => {
      const paused = !O.auto || O.hov || O.drag || O.shuf;
      $('[data-o="status"]', feat).classList.toggle("paused", paused);
      $('[data-o="stext"]', feat).textContent = !O.auto ? "Đã tắt tự xoay" : O.shuf ? "Đang xáo…" : paused ? "Tạm dừng" : "Đang tự xoay";
      $('[data-o="toggle"]', feat).textContent = O.auto ? "⏸ Tạm dừng" : "▶ Tự xoay";
    };
    oRender = () => {
      const list = items(), n = list.length;
      if (O.idx >= n) O.idx = 0;
      const narrow = vp.clientWidth < 640;
      all.forEach((c) => { if (!list.includes(c)) { c.style.opacity = "0"; c.style.pointerEvents = "none"; c.style.transform = "translate(-50%,-50%) scale(.6)"; c.classList.remove("ctr"); c.setAttribute("aria-hidden", "true"); } });
      list.forEach((c, i) => {
        let d = i - O.idx;
        if (d > n / 2) d -= n;
        if (d < -n / 2) d += n;
        const a = Math.abs(d);
        const tx = d * (narrow ? 150 : 238), tz = -a * 145, ry = d * -24, sc = a === 0 ? 1 : Math.max(0.7, 1 - a * 0.13);
        const op = a > 2 ? 0 : a === 0 ? 1 : a === 1 ? (narrow ? 0.55 : 0.8) : (narrow ? 0 : 0.44);
        c.style.transform = "translate(-50%,-50%) translate3d(" + tx + "px,0," + tz + "px) rotateY(" + ry + "deg) scale(" + sc + ")";
        c.style.opacity = String(op);
        c.style.zIndex = String(24 - a * 4);
        c.style.pointerEvents = op > 0 ? "auto" : "none";
        c.classList.toggle("ctr", a === 0);
        c.classList.toggle("flash", a === 0 && O.flash);
        if (a === 0) c.removeAttribute("aria-hidden"); else c.setAttribute("aria-hidden", "true");
        $$("a", c).forEach((x) => { if (a === 0) x.removeAttribute("tabindex"); else x.setAttribute("tabindex", "-1"); });
      });
      dots.innerHTML = "";
      list.forEach((c, i) => {
        const b = document.createElement("button");
        b.type = "button"; if (i === O.idx) b.className = "on";
        b.setAttribute("aria-label", ($("h3", c) || c).textContent.trim());
        b.addEventListener("click", () => sel(i));
        dots.appendChild(b);
      });
      status();
    };
    const sel = (i) => { const n = items().length; O.idx = (i + n) % n; O.el = 0; O.last = performance.now(); oRender(); };
    all.forEach((c) => c.addEventListener("click", () => { if (!c.classList.contains("ctr") && !O.moved) { const i = items().indexOf(c); if (i >= 0) sel(i); } }));
    $('[data-o="prev"]', feat).addEventListener("click", () => sel(O.idx - 1));
    $('[data-o="next"]', feat).addEventListener("click", () => sel(O.idx + 1));
    $('[data-o="toggle"]', feat).addEventListener("click", () => { O.auto = !O.auto; O.last = performance.now(); status(); });
    $$(".hm-pills button", feat).forEach((b) => b.addEventListener("click", () => {
      O.filt = b.dataset.of; O.idx = 0; O.el = 0;
      $$(".hm-pills button", feat).forEach((x) => x.classList.toggle("on", x === b));
      oRender();
    }));
    const stage = $(".hm-stage", feat);
    stage.addEventListener("mouseenter", () => { O.hov = true; status(); });
    stage.addEventListener("mouseleave", () => { O.hov = false; status(); });
    stage.addEventListener("focusin", () => { O.hov = true; status(); });
    stage.addEventListener("focusout", () => { O.hov = false; status(); });
    let dx0 = null;
    vp.addEventListener("pointerdown", (e) => { if (e.target.closest("a,button")) return; dx0 = e.clientX; O.drag = true; O.moved = false; status(); });
    window.addEventListener("pointerup", (e) => {
      if (dx0 === null) return;
      const dx = e.clientX - dx0; dx0 = null; O.drag = false;
      if (Math.abs(dx) > 40) { O.moved = true; sel(O.idx + (dx < 0 ? 1 : -1)); setTimeout(() => { O.moved = false; }, 50); }
      status();
    });
    const burst = () => {
      const cvB = $(".hm-burst", feat); if (!cvB || !cvB.getContext || reduce) return;
      const r = stage.getBoundingClientRect(); cvB.width = r.width; cvB.height = r.height;
      const x0 = r.width / 2, y0 = r.height / 2 - 16, col = ["#FDE047", "#38BDF8", "#A78BFA", "#34D399", "#FB7185"];
      let ps = Array.from({ length: 34 }, (_, i) => { const a = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.2, v = 2.4 + Math.random() * 4.4; return { x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.4, r: 2.5 + Math.random() * 2.5, c: col[i % 5], a: 1 }; });
      const c2 = cvB.getContext("2d");
      const f = () => {
        c2.clearRect(0, 0, cvB.width, cvB.height);
        ps = ps.filter((p) => p.a > 0.02);
        ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.1; p.a -= 0.022; c2.globalAlpha = p.a; c2.fillStyle = p.c; c2.beginPath(); c2.arc(p.x, p.y, p.r, 0, Math.PI * 2); c2.fill(); });
        c2.globalAlpha = 1;
        if (ps.length) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    };
    $('[data-o="shuffle"]', feat).addEventListener("click", () => {
      const n = items().length; if (O.shuf || n < 2) return;
      O.shuf = true; O.el = 0; status();
      const steps = 6 + Math.floor(Math.random() * 4);
      let k = 0;
      const next = () => {
        O.idx = (O.idx + 1) % n; oRender(); k++;
        if (k < steps) setTimeout(next, 65 + k * 34);
        else { O.shuf = false; O.flash = true; oRender(); burst(); setTimeout(() => { O.flash = false; oRender(); }, 700); }
      };
      next();
    });
    window.addEventListener("resize", () => oRender());
    oRender();
  }

  /* ---------------- 5. dải đề mới tự cuộn ---------------- */
  const nw = $("#hmNew");
  const M = { auto: !reduce, hov: false, drag: false, off: 0, half: 0 };
  let track = null;
  if (nw) {
    const vpM = $('[data-m="vp"]', nw);
    track = $('[data-m="track"]', nw);
    vpM.classList.add("js");
    const orig = $$(".hm-ec", track);
    const KEY = "kt_saved_papers";
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(KEY) || "[]"); if (!Array.isArray(saved)) saved = []; } catch (e) { saved = []; }
    const paint = () => {
      $$(".hm-bm", track).forEach((b) => { const on = saved.includes(b.dataset.save); b.classList.toggle("on", on); b.textContent = on ? "★" : "☆"; b.setAttribute("aria-pressed", String(on)); });
      const s = $('[data-m="saved"]', nw); if (s) s.textContent = String(saved.length);
    };
    let filt = "all";
    const build = () => {
      $$(".hm-ec.clone", track).forEach((c) => c.remove());
      orig.forEach((c) => c.classList.toggle("off", filt !== "all" && c.dataset.g !== filt));
      const shown = orig.filter((c) => !c.classList.contains("off"));
      const reps = shown.length <= 3 ? 3 : 1;
      for (let r = 0; r < reps; r++) shown.forEach((c) => {
        const k = c.cloneNode(true); k.classList.add("clone"); k.setAttribute("aria-hidden", "true");
        $$("a,button", k).forEach((x) => x.setAttribute("tabindex", "-1"));
        track.appendChild(k);
      });
      requestAnimationFrame(() => { M.half = track.scrollWidth / (reps + 1); M.off = 0; });
      paint();
    };
    track.addEventListener("click", (e) => {
      const b = e.target.closest(".hm-bm");
      if (b) {
        e.preventDefault(); e.stopPropagation();
        const id = b.dataset.save, i = saved.indexOf(id);
        if (i >= 0) saved.splice(i, 1); else saved.push(id);
        try { localStorage.setItem(KEY, JSON.stringify(saved.slice(-200))); } catch (er) { /* trình duyệt chặn lưu: vẫn đổi trên màn hình */ }
        paint();
        return;
      }
      if (M.moved) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    $$('[data-m="filters"] .hm-chip', nw).forEach((b) => b.addEventListener("click", () => {
      filt = b.dataset.wg;
      $$('[data-m="filters"] .hm-chip', nw).forEach((x) => x.classList.toggle("on", x === b));
      build();
    }));
    $('[data-m="toggle"]', nw).addEventListener("click", (e) => { M.auto = !M.auto; e.currentTarget.textContent = M.auto ? "⏸ Tạm dừng" : "▶ Tự cuộn"; });
    $('[data-m="left"]', nw).addEventListener("click", () => { M.off -= 322; });
    $('[data-m="right"]', nw).addEventListener("click", () => { M.off += 322; });
    vpM.addEventListener("mouseenter", () => { M.hov = true; });
    vpM.addEventListener("mouseleave", () => { M.hov = false; });
    vpM.addEventListener("focusin", () => { M.hov = true; });
    vpM.addEventListener("focusout", () => { M.hov = false; });
    let x0 = null, o0 = 0;
    vpM.addEventListener("pointerdown", (e) => { if (e.target.closest(".hm-bm")) return; x0 = e.clientX; o0 = M.off; M.drag = true; M.moved = false; });
    window.addEventListener("pointermove", (e) => { if (x0 === null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 5) M.moved = true; M.off = o0 - dx; });
    window.addEventListener("pointerup", () => { if (x0 === null) return; x0 = null; M.drag = false; setTimeout(() => { M.moved = false; }, 30); });
    build();
    if (!M.auto) $('[data-m="toggle"]', nw).textContent = "▶ Tự cuộn";
  }

  /* ---------------- vòng lặp chung ---------------- */
  const bar = () => (feat ? $(".hm-oc.ctr .hm-ocp i", feat) : null);
  const loop = (now) => {
    const dt = Math.min(100, now - O.last); O.last = now;
    if (feat && O.auto && !O.hov && !O.drag && !O.shuf && !document.hidden) {
      O.el += dt;
      if (O.el >= INTERVAL) { O.el = 0; const n = $$(".hm-oc", feat).filter((c) => O.filt === "all" || c.dataset.cat === O.filt).length; if (n) { O.idx = (O.idx + 1) % n; oRender(); } }
    }
    const b = bar(); if (b) b.style.width = Math.min(100, (O.el / INTERVAL) * 100).toFixed(1) + "%";
    if (track && M.half > 0) {
      if (M.auto && !M.hov && !M.drag && !document.hidden) M.off += 0.55;
      while (M.off >= M.half) M.off -= M.half;
      while (M.off < 0) M.off += M.half;
      track.style.transform = "translate3d(" + (-M.off).toFixed(1) + "px,0,0)";
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
