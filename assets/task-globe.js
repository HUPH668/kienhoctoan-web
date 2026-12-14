/* Kiến Học Toán — "Quả cầu nhiệm vụ" trên trang chủ học sinh.
   Mọi việc em cần làm hôm nay gắn lên một quả cầu nghiêng 23,5°: việc ưu tiên nhất nằm phía trước thành thẻ lớn,
   các việc còn lại xếp quanh cầu, kéo ngang để xoay. Dữ liệu việc lấy từ student.js (KT.taskGlobe(opts)).
   Có danh sách "Lộ trình" bằng chữ cho bàn phím / trình đọc màn hình và khi màn hình hẹp. */
(() => {
  "use strict";
  const KT = (window.KT = window.KT || {});
  const TILT = (23.5 * Math.PI) / 180;
  const RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function h(tag, a, ...kids) {
    const e = document.createElement(tag);
    if (a) for (const [k, v] of Object.entries(a)) {
      if (v == null || v === false) continue;
      if (k === "class") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat(9)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  }

  // điểm trên mặt cầu (vĩ độ, kinh độ) sau khi xoay quanh trục nghiêng -> toạ độ màn hình + độ sâu
  function proj(lat, lon, spin, cx, cy, R) {
    const la = (lat * Math.PI) / 180, lo = (lon * Math.PI) / 180 + spin;
    const x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo);
    const xt = x * Math.cos(TILT) - y * Math.sin(TILT), yt = x * Math.sin(TILT) + y * Math.cos(TILT);
    return { x: cx + xt * R, y: cy - yt * R, z };
  }
  // ~900 điểm rải đều kiểu Fibonacci, bỏ bớt cho ra dáng "lục địa" bằng nhiễu đơn giản -> mặt cầu chấm bi
  const DOTS = (() => {
    const out = [], N = 1100, g = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = g * i;
      const lat = (Math.asin(y) * 180) / Math.PI, lon = ((Math.atan2(r * Math.sin(th), r * Math.cos(th)) * 180) / Math.PI);
      const n = Math.sin(lat / 9) * Math.cos(lon / 13) + Math.sin((lon + lat) / 21) * 0.8 + Math.cos(lat / 5 - lon / 30) * 0.35;
      if (n > 0.45) out.push([lat, lon]);
    }
    return out;
  })();

  KT.taskGlobe = (o) => {
    const tasks = (o.items || []).slice(0, 9);
    const n = tasks.length;
    // trải các việc quanh xích đạo, lệch vĩ độ xen kẽ để thẻ ít chồng nhau
    const LATS = [6, 26, -24, 22, -20, 28, -26, 14, -12];
    tasks.forEach((t, i) => { t.lat = LATS[i % LATS.length]; t.lon = (i * 360) / Math.max(n, 1); t.rank = i; });

    const root = h("section", { class: "tg", "aria-label": "Việc cần làm hôm nay" });
    // ---- thanh trên: chào, tiến độ, chuỗi ngày, điểm
    const total = o.doneToday + o.required;
    const pct = total ? Math.round((100 * o.doneToday) / total) : 0;
    root.append(h("header", { class: "tg-top" },
      h("div", { class: "tg-hi" },
        h("h1", {}, o.greet + " ", h("em", {}, o.name)),
        h("p", {}, o.sub || "", h("span", { class: "tg-prog", title: "Việc bắt buộc / thầy giao hôm nay" },
          o.required ? "Hôm nay " : (o.doneToday ? "Xong việc hôm nay " : "Hôm nay chưa có việc bắt buộc"),
          total ? h("b", {}, o.doneToday + "/" + total) : null,
          total ? h("i", { class: "tg-pbar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct) }, h("i", { style: "width:" + pct + "%" })) : null))),
      h("div", { class: "tg-stats" },
        h("span", { class: "tg-chip", title: "Chuỗi ngày học liên tiếp" }, "🔥 ", h("b", {}, String(o.streak || 0)), " ngày"),
        o.credits != null ? h("button", { type: "button", class: "tg-chip gold", onclick: o.onCredits, title: "Điểm làm bài" }, "⚡ ", h("b", {}, String(o.credits)), " điểm") : null,
        o.topAction || null)));

    if (!n) {
      root.append(h("div", { class: "tg-empty" }, h("b", {}, "Hôm nay em đã xong hết việc"), h("p", {}, "Muốn học thêm, em chọn một đề trong khoá học bên dưới.")));
      return root;
    }

    // ---- sân khấu: canvas vẽ cầu + các thẻ việc đặt lên trên
    const stage = h("div", { class: "tg-stage" });
    const cv = h("canvas", { class: "tg-cv", "aria-hidden": "true" });
    const hint = h("p", { class: "tg-hint" }, "Kéo ngang để xoay quả cầu · bấm vào thẻ để xem chi tiết");
    stage.append(cv);
    const labels = tasks.map((t) => {
      const el = t.rank === 0 ? heroCard(t) : chipCard(t);
      el.style.setProperty("--pin", t.color);
      stage.append(el);
      return el;
    });
    stage.append(hint);
    root.append(stage);

    function heroCard(t) {
      return h("article", { class: "tg-l hero" + (t.urgent ? " urgent" : ""), "data-rank": "0" },
        h("span", { class: "tg-badge" }, "Ưu tiên #1 · " + t.cat),
        h("h2", {}, t.t),
        t.s ? h("p", {}, t.s) : null,
        t.src ? h("small", {}, t.src) : null,
        h("div", { class: "tg-acts" },
          h("button", { type: "button", class: "btn acc", onclick: (e) => { e.stopPropagation(); t.go(); } }, t.cta + " →"),
          t.video ? h("button", { type: "button", class: "btn ghost", onclick: (e) => { e.stopPropagation(); t.video(); } }, "▶ " + (t.videoN > 1 ? t.videoN + " video" : "Video")) : null));
    }
    function chipCard(t) {
      return h("button", { type: "button", class: "tg-l chip" + (t.urgent ? " urgent" : ""), "data-rank": String(t.rank), onclick: () => detail(t),
        "aria-label": "#" + (t.rank + 1) + " " + t.t + (t.chip ? " (" + t.chip + ")" : "") },
        h("span", { class: "tg-lh" }, h("span", { class: "tg-ic", "aria-hidden": "true" }, t.icon), h("span", { class: "tg-rk" }, "#" + (t.rank + 1)), t.chip ? h("span", { class: "tg-tag" }, t.chip) : null),
        h("b", {}, t.short || t.t),
        t.s ? h("small", {}, t.s) : null);
    }
    function detail(t) {
      if (!KT.modal) return t.go();
      const close = KT.modal([h("div", { class: "tg-md" },
        h("span", { class: "tg-badge", style: "--pin:" + t.color }, "#" + (t.rank + 1) + " · " + t.cat),
        h("h3", {}, t.t), t.s ? h("p", {}, t.s) : null, t.src ? h("p", { class: "sub" }, t.src) : null,
        t.why ? h("p", { class: "tg-why" }, "Vì sao: " + t.why) : null),
      h("div", { class: "acts" },
        h("button", { type: "button", class: "btn ghost", onclick: () => { close(); focusTask(t); } }, "Đưa lên trước"),
        t.video ? h("button", { type: "button", class: "btn ghost", onclick: () => { close(); t.video(); } }, "▶ Video") : null,
        h("button", { type: "button", class: "btn acc", onclick: () => { close(); t.go(); } }, t.cta))]);
    }

    // ---- thanh công cụ dưới cầu
    let auto = !RM;
    const autoBtn = h("button", { type: "button", class: "tg-dk", "aria-pressed": String(auto), onclick: () => { auto = !auto; autoBtn.setAttribute("aria-pressed", String(auto)); autoBtn.lastChild.textContent = auto ? "Đang tự xoay" : "Tự xoay"; kick(); } }, h("span", { "aria-hidden": "true" }, "⟳ "), auto ? "Đang tự xoay" : "Tự xoay");
    const drawer = h("div", { class: "tg-drawer", hidden: true, role: "region", "aria-label": "Lộ trình ưu tiên" },
      h("div", { class: "tg-dh" }, h("b", {}, "Lộ trình ưu tiên hôm nay"), h("button", { type: "button", class: "btn ghost sm", onclick: () => toggleDrawer(false) }, "Đóng")),
      h("ol", {}, tasks.map((t) => h("li", { class: t.urgent ? "urgent" : "" },
        h("span", { class: "tg-ic", style: "--pin:" + t.color, "aria-hidden": "true" }, t.icon),
        h("div", {}, h("b", {}, t.t), h("small", {}, [t.cat, t.chip !== t.cat ? t.chip : null].filter(Boolean).join(" · ") + (t.s ? " — " + t.s : ""))),
        h("button", { type: "button", class: "btn sm" + (t.rank === 0 ? " acc" : ""), onclick: () => t.go() }, t.cta)))));
    const toggleDrawer = (on) => { drawer.hidden = on == null ? !drawer.hidden : !on; roadBtn.setAttribute("aria-expanded", String(!drawer.hidden)); };
    const roadBtn = h("button", { type: "button", class: "tg-dk", "aria-expanded": "false", onclick: () => toggleDrawer() }, "📋 Lộ trình (" + n + ")");
    root.append(h("div", { class: "tg-dock" },
      h("button", { type: "button", class: "tg-dk go", onclick: () => tasks[0].go() }, tasks[0].cta + ": việc #1"),
      h("button", { type: "button", class: "tg-dk", onclick: () => focusTask(tasks[0]) }, "🎯 Về #1"),
      autoBtn, roadBtn,
      (o.dock || []).map((d) => h("button", { type: "button", class: "tg-dk", onclick: d.go }, d.label))), drawer);

    // ---- vẽ & xoay
    let spin = 0, target = null, W = 0, H = 0, cx = 0, cy = 0, R = 0, dpr = 1, raf = 0, last = 0, dragging = false, vx = 0, alive = true, visible = true;
    const css = getComputedStyle(document.documentElement);
    const dark = () => document.documentElement.dataset.theme === "dark" || (document.documentElement.dataset.theme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    function size() {
      const r = stage.getBoundingClientRect();
      W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      const narrow = W < 640;
      R = Math.min(narrow ? W * 0.36 : W * 0.24, H * 0.36);
      cx = narrow ? W * 0.5 : W * 0.46; cy = narrow ? H * 0.33 : H * 0.47;
    }
    function draw() {
      const c = cv.getContext("2d"), D = dark();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      // quầng sáng + thân cầu
      const halo = c.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.35);
      halo.addColorStop(0, D ? "rgba(120,110,255,.22)" : "rgba(91,63,208,.12)"); halo.addColorStop(1, "rgba(91,63,208,0)");
      c.fillStyle = halo; c.beginPath(); c.arc(cx, cy, R * 1.35, 0, 7); c.fill();
      const body = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      if (D) { body.addColorStop(0, "#3a3480"); body.addColorStop(0.6, "#1f1b4d"); body.addColorStop(1, "#130f30"); }
      else { body.addColorStop(0, "#ffffff"); body.addColorStop(0.45, "#dfe6ff"); body.addColorStop(1, "#9db4f7"); }
      c.fillStyle = body; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
      // kinh tuyến, vĩ tuyến mảnh
      c.lineWidth = 1;
      c.strokeStyle = D ? "rgba(180,170,255,.14)" : "rgba(69,39,160,.10)";
      for (let lon = 0; lon < 180; lon += 30) { c.beginPath(); let first = true; for (let lat = -90; lat <= 90; lat += 6) { const p = proj(lat, lon, spin, cx, cy, R); if (p.z < 0) { first = true; continue; } first ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y); first = false; } c.stroke(); }
      for (let lat = -60; lat <= 60; lat += 30) { c.beginPath(); let first = true; for (let lon = 0; lon <= 360; lon += 6) { const p = proj(lat, lon, spin, cx, cy, R); if (p.z < 0) { first = true; continue; } first ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y); first = false; } c.stroke(); }
      // chấm "lục địa"
      const dot = D ? "176,168,255" : "69,39,160";
      for (const [la, lo] of DOTS) {
        const p = proj(la, lo, spin, cx, cy, R);
        if (p.z < -0.05) continue;
        c.fillStyle = "rgba(" + dot + "," + (0.18 + 0.55 * Math.max(0, p.z)).toFixed(3) + ")";
        c.beginPath(); c.arc(p.x, p.y, 1.1 + 0.9 * Math.max(0, p.z), 0, 7); c.fill();
      }
      // trục nghiêng
      const N = proj(90, 0, 0, cx, cy, R * 1.16), S = proj(-90, 0, 0, cx, cy, R * 1.16);
      c.strokeStyle = D ? "rgba(200,190,255,.5)" : "rgba(69,39,160,.45)"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(S.x, S.y); c.lineTo(N.x, N.y); c.stroke();
      c.fillStyle = c.strokeStyle; c.font = "600 11px " + (css.getPropertyValue("--font") || "sans-serif");
      c.fillText("23,5°", N.x + 8, N.y + 4);
      // đinh ghim nối cầu -> thẻ việc
      tasks.forEach((t, i) => {
        const p = proj(t.lat, t.lon, spin, cx, cy, R);
        t._p = p;
        if (p.z < 0) return;
        c.fillStyle = t.color; c.globalAlpha = 0.35 + 0.65 * p.z;
        c.beginPath(); c.arc(p.x, p.y, i === 0 ? 5 : 3.5, 0, 7); c.fill();
        c.globalAlpha = 1;
      });
      place();
    }
    function place() {
      const narrow = W < 640;
      tasks.forEach((t, i) => {
        const el = labels[i], p = t._p; if (!p) return;
        const depth = (p.z + 1) / 2;                  // 0 sau lưng .. 1 chính diện
        const lift = i === 0 ? 0 : 18;
        let x = p.x + (p.x >= cx ? lift : -lift), y = p.y;
        if (i === 0) { // thẻ ưu tiên: kéo về phía trước-phải cho dễ đọc khi đang ở mặt trước
          const front = Math.max(0, p.z);
          if (narrow) { x = cx + (x - cx) * 0.3; y = y + (R * 0.95) * front; } else x = x + R * 0.55 * front;
        }
        const sc = 0.62 + 0.38 * depth;
        el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(" + (i === 0 ? "-50%" : p.x >= cx ? "0" : "-100%") + ",-50%) scale(" + sc.toFixed(3) + ")";
        el.style.opacity = String(p.z < -0.35 ? 0 : Math.min(1, 0.2 + depth));
        el.style.zIndex = String(Math.round(depth * 100) + (i === 0 ? 50 : 0));
        el.style.filter = p.z < 0.1 ? "blur(" + ((0.1 - p.z) * 2.2).toFixed(2) + "px)" : "none";
        el.style.pointerEvents = p.z < 0 ? "none" : "auto";
        el.tabIndex = p.z < 0 ? -1 : 0;
      });
    }
    function focusTask(t) { target = -((t.lon * Math.PI) / 180); target = spin + norm(target - spin); kick(); }
    const norm = (a) => { a = ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a; };
    function frame(ts) {
      raf = 0;
      if (!alive) return;
      if (!root.isConnected) { alive = false; window.removeEventListener("resize", onResize); return; }
      const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
      let moving = false;
      if (target != null) { const d = target - spin; spin += d * Math.min(1, dt * 5); if (Math.abs(d) < 0.002) { spin = target; target = null; } moving = true; }
      else if (!dragging && Math.abs(vx) > 0.0005) { spin += vx; vx *= 0.92; moving = true; }
      else if (auto && !dragging && visible) { spin += dt * 0.12; moving = true; }
      draw();
      if (moving || dragging) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf && alive) { last = 0; raf = requestAnimationFrame(frame); } };
    // kéo để xoay
    let sx = 0, ss = 0, moved = false;
    stage.addEventListener("pointerdown", (e) => { if (e.target.closest("button,a")) return; dragging = true; moved = false; sx = e.clientX; ss = spin; vx = 0; target = null; stage.setPointerCapture(e.pointerId); hint.classList.add("off"); kick(); });
    stage.addEventListener("pointermove", (e) => { if (!dragging) return; const ns = ss + ((e.clientX - sx) / Math.max(R, 80)) * 1.1; vx = ns - spin; spin = ns; if (Math.abs(e.clientX - sx) > 4) moved = true; });
    const up = () => { dragging = false; kick(); };
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    stage.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { target = (target ?? spin) + (e.key === "ArrowLeft" ? -0.5 : 0.5); kick(); } });
    const onResize = () => { size(); draw(); };
    window.addEventListener("resize", onResize);
    if ("IntersectionObserver" in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) kick(); }).observe(stage);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });
    // khởi động khi đã gắn vào trang: quay việc #1 ra trước
    requestAnimationFrame(() => { if (!root.isConnected) return; size(); spin = -((tasks[0].lon * Math.PI) / 180) + 0.9; focusTask(tasks[0]); });
    return root;
  };
})();
