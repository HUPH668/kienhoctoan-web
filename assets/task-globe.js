/* Kiến Học Toán — "Quả cầu nhiệm vụ" trên trang chủ học sinh.
   Mỗi việc hôm nay là một nhãn (chỉ có tiêu đề) cắm trên quả địa cầu nghiêng 23,5°. Chạm vào nhãn mới hiện chi tiết.
   Việc xong thì không còn trên cầu; xong hết thì cầu hiện lời chúc và việc của ngày mai.
   Dữ liệu việc do student.js tính (KT.taskGlobe(opts)); file này chỉ vẽ và tương tác. */
(() => {
  "use strict";
  const KT = (window.KT = window.KT || {});
  const TILT = (23.5 * Math.PI) / 180, CT = Math.cos(TILT), STT = Math.sin(TILT);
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

  /* ---- lục địa (đa giác giản lược, [kinh độ, vĩ độ]) -> chấm đất rải đều trên mặt cầu ---- */
  const LAND = [
    [[-166, 65], [-140, 70], [-95, 72], [-75, 62], [-60, 55], [-55, 47], [-70, 42], [-75, 35], [-81, 25], [-90, 20], [-84, 10], [-78, 9], [-88, 15], [-105, 20], [-117, 32], [-125, 48], [-140, 60], [-160, 58]],
    [[-52, 60], [-42, 60], [-20, 70], [-22, 81], [-45, 83], [-62, 77]],
    [[-78, 10], [-62, 10], [-50, 0], [-35, -6], [-38, -16], [-48, -28], [-58, -38], [-65, -42], [-70, -54], [-75, -46], [-72, -18], [-81, -4]],
    [[-9, 37], [0, 38], [12, 44], [26, 41], [38, 46], [52, 55], [58, 68], [28, 71], [12, 66], [5, 58], [-4, 50], [-9, 43]],
    [[-17, 15], [-6, 35], [10, 37], [32, 31], [42, 12], [51, 11], [40, -10], [35, -25], [20, -35], [12, -18], [8, 4], [-8, 5], [-17, 12]],
    [[35, 42], [45, 42], [60, 55], [65, 70], [105, 77], [145, 71], [170, 64], [142, 52], [130, 42], [122, 30], [110, 20], [106, 10], [104, 2], [98, 8], [92, 22], [80, 8], [72, 20], [62, 25], [50, 28], [38, 28], [34, 36]],
    [[95, 6], [105, -6], [118, -8], [126, -2], [120, 6], [116, 4], [106, 2]],
    [[130, 31], [141, 38], [145, 44], [139, 42], [131, 34]],
    [[114, -22], [122, -17], [130, -12], [137, -12], [143, -11], [146, -19], [153, -26], [150, -37], [143, -39], [135, -35], [125, -33], [115, -34]],
    [[44, -25], [50, -15], [49, -12], [43, -17]],
    [[-180, -78], [-60, -72], [0, -70], [80, -68], [180, -78], [180, -90], [-180, -90]],
  ];
  function inPoly(lon, lat, poly) {
    let ins = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi) ins = !ins;
    }
    return ins;
  }
  let DOTS = null;
  function landDots() {
    if (DOTS) return DOTS;
    const out = [], N = 5200, g = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), th = g * i;
      const x = Math.cos(th) * r, z = Math.sin(th) * r;
      const lat = (Math.asin(y) * 180) / Math.PI, lon = (Math.atan2(x, z) * 180) / Math.PI;
      if (LAND.some((p) => inPoly(lon, lat, p))) out.push(x, y, z);
    }
    return (DOTS = new Float32Array(out));
  }

  // véc-tơ đơn vị -> xoay quanh trục Bắc–Nam một góc spin, rồi nghiêng 23,5°
  function rot(x, y, z, spin) {
    const c = Math.cos(spin), s = Math.sin(spin);
    const x1 = x * c + z * s, z1 = -x * s + z * c;
    return [x1 * CT - y * STT, x1 * STT + y * CT, z1];
  }
  const fromLL = (lat, lon) => { const la = (lat * Math.PI) / 180, lo = (lon * Math.PI) / 180; return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]; };

  KT.taskGlobe = (o) => {
    const tasks = (o.items || []).slice(0, 9);
    const n = tasks.length;
    const LATS = [4, 30, -26, 22, -16, 38, -34, 12, -8];
    tasks.forEach((t, i) => { t.lat = LATS[i % LATS.length]; t.lon = (i * 360) / Math.max(n, 1) + (i % 2 ? 14 : 0); t.rank = i; t.v = fromLL(t.lat, t.lon); });

    const root = h("section", { class: "tg", "aria-label": "Nhiệm vụ hôm nay" });
    const total = o.doneToday + n;
    const pct = total ? Math.round((100 * o.doneToday) / total) : 0;
    root.append(h("header", { class: "tg-hd" },
      h("div", { class: "tg-hi" },
        h("h1", {}, o.greet + " ", h("em", {}, o.name)),
        h("p", {}, o.sub || "", total ? h("span", { class: "tg-prog" },
          n ? "Nhiệm vụ hôm nay " : "Đã xong hôm nay ",
          h("b", {}, o.doneToday + "/" + total),
          h("i", { class: "tg-pbar", role: "progressbar", "aria-label": "Nhiệm vụ hôm nay đã xong", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct) }, h("i", { style: "width:" + pct + "%" }))) : null)),
      h("div", { class: "tg-stats" },
        h("span", { class: "tg-st", title: "Chuỗi ngày học liên tiếp" }, "🔥 ", h("b", {}, String(o.streak || 0)), " ngày"),
        o.credits != null ? h("button", { type: "button", class: "tg-st gold", onclick: o.onCredits, title: "Điểm làm bài" }, "⚡ ", h("b", {}, String(o.credits)), " điểm") : null)));

    const stage = h("div", { class: "tg-stage" + (n ? "" : " all-done"), tabindex: "0", "aria-label": "Quả cầu nhiệm vụ. Dùng phím mũi tên trái, phải để xoay." });
    const cv = h("canvas", { class: "tg-cv", "aria-hidden": "true" });
    stage.append(cv);
    const labels = tasks.map((t) => {
      const el = h("button", { type: "button", class: "tg-l" + (t.rank === 0 ? " top" : "") + (t.teacher ? " teacher" : ""), onclick: () => detail(t),
        "aria-label": (t.rank === 0 ? "Ưu tiên số 1: " : "Việc " + (t.rank + 1) + ": ") + t.t + ". Bấm để xem chi tiết" },
        t.rank === 0 ? h("span", { class: "tg-top1" }, "Ưu tiên #1") : null,
        h("span", { class: "tg-ic", "aria-hidden": "true" }, t.icon),
        h("span", { class: "tg-ttl" }, t.short || t.t));
      el.style.setProperty("--pin", t.color);
      stage.append(el);
      return el;
    });
    if (!n) {
      stage.append(h("div", { class: "tg-done" },
        h("div", { class: "tg-done-ic", "aria-hidden": "true" }, o.doneToday ? "🎉" : "🌙"),
        h("h2", {}, o.doneToday ? "Em đã hoàn thành hết nhiệm vụ hôm nay!" : "Hôm nay em không có nhiệm vụ nào"),
        h("p", {}, o.tomorrow && o.tomorrow.length ? "Ngày mai: " + o.tomorrow.join(" · ") + "." : "Ngày mai hệ thống sẽ giao nhiệm vụ mới cho em."),
        o.extra ? h("button", { type: "button", class: "btn ghost sm", onclick: o.extra.go }, o.extra.label) : null));
    }
    const hint = n ? h("p", { class: "tg-hint" }, "Kéo để xoay · chạm vào nhãn để xem việc cần làm") : null;
    if (hint) stage.append(hint);
    root.append(stage);

    function detail(t) {
      if (!KT.modal) return t.go();
      const close = KT.modal([h("div", { class: "tg-md", style: "--pin:" + t.color },
        h("span", { class: "tg-badge" }, (t.rank === 0 ? "Ưu tiên #1" : "Việc #" + (t.rank + 1)) + " · " + t.cat),
        h("h3", {}, t.t),
        t.s ? h("p", {}, t.s) : null,
        t.src ? h("p", { class: "sub" }, t.src) : null,
        t.why ? h("p", { class: "tg-why" }, h("b", {}, "Vì sao: "), t.why) : null,
        h("p", { class: "sub" }, "Làm xong việc này, nhãn sẽ biến khỏi quả cầu.")),
      h("div", { class: "acts" },
        h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Để sau"),
        t.video ? h("button", { type: "button", class: "btn ghost", onclick: () => { close(); t.video(); } }, "▶ " + (t.videoN > 1 ? t.videoN + " video" : "Xem video")) : null,
        h("button", { type: "button", class: "btn acc", onclick: () => { close(); t.go(); } }, t.cta))]);
    }

    let auto = !RM;
    const autoBtn = h("button", { type: "button", class: "tg-dk", "aria-pressed": String(auto), onclick: () => { auto = !auto; autoBtn.setAttribute("aria-pressed", String(auto)); kick(); } }, "⟳ Tự xoay");
    const drawer = h("div", { class: "tg-drawer", hidden: true }, o.roadmap || null);
    const roadBtn = h("button", { type: "button", class: "tg-dk", "aria-expanded": "false", onclick: () => { drawer.hidden = !drawer.hidden; roadBtn.setAttribute("aria-expanded", String(!drawer.hidden)); } }, "📅 Lộ trình tuần");
    root.append(h("div", { class: "tg-dock" },
      n ? h("button", { type: "button", class: "tg-dk go", onclick: () => detail(tasks[0]) }, "Làm việc #1") : null,
      n > 1 ? h("button", { type: "button", class: "tg-dk", onclick: () => focusTask(tasks[0]) }, "🎯 Về #1") : null,
      autoBtn, o.roadmap ? roadBtn : null,
      (o.dock || []).map((d) => h("button", { type: "button", class: "tg-dk", onclick: d.go }, d.label))), drawer);

    let spin = 0, target = null, W = 0, H = 0, cx = 0, cy = 0, R = 0, dpr = 1, raf = 0, last = 0, dragging = false, vel = 0, alive = true, visible = true, tAnim = 0;
    const isDark = () => { const t = document.documentElement.dataset.theme; return t === "dark" || (t !== "light" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches); };
    function size() {
      const r = stage.getBoundingClientRect();
      W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      R = Math.min(W * (W < 640 ? 0.34 : 0.25), H * 0.34);
      cx = W / 2; cy = H * 0.47;
      tasks.forEach((t) => { t._w = 0; });
    }
    const P = (v, k) => ({ x: cx + v[0] * R * (k || 1), y: cy - v[1] * R * (k || 1), z: v[2] });
    function draw() {
      const c = cv.getContext("2d"), D = isDark(), dots = landDots();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      if (D) {   // sao li ti
        c.fillStyle = "#fff";
        for (let i = 0; i < 70; i++) { const sx = (i * 137.5) % W, sy = (i * 89.3 + (i % 7) * 31) % H; c.globalAlpha = 0.15 + 0.45 * Math.abs(Math.sin(tAnim * 0.6 + i)); c.fillRect(sx, sy, 1.2, 1.2); }
        c.globalAlpha = 1;
      }
      c.save(); c.translate(cx, cy + R * 1.2); c.scale(1, 0.16);   // bóng đổ
      const sh = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.9);
      sh.addColorStop(0, D ? "rgba(0,0,0,.6)" : "rgba(40,30,110,.22)"); sh.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = sh; c.beginPath(); c.arc(0, 0, R * 0.9, 0, 7); c.fill(); c.restore();
      const at = c.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.3);   // khí quyển
      at.addColorStop(0, D ? "rgba(96,165,250,.38)" : "rgba(96,140,255,.30)"); at.addColorStop(0.35, D ? "rgba(91,63,208,.14)" : "rgba(120,150,255,.10)"); at.addColorStop(1, "rgba(120,150,255,0)");
      c.fillStyle = at; c.beginPath(); c.arc(cx, cy, R * 1.3, 0, 7); c.fill();
      const oc = c.createRadialGradient(cx - R * 0.38, cy - R * 0.42, R * 0.05, cx, cy, R * 1.02);   // đại dương
      if (D) { oc.addColorStop(0, "#2a4c8f"); oc.addColorStop(0.45, "#152b5e"); oc.addColorStop(0.85, "#0b1636"); oc.addColorStop(1, "#1d3f8f"); }
      else { oc.addColorStop(0, "#f7faff"); oc.addColorStop(0.35, "#dbe7ff"); oc.addColorStop(0.75, "#a9c3fb"); oc.addColorStop(1, "#7fa3f2"); }
      c.fillStyle = oc; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
      c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
      c.lineWidth = 0.8; c.strokeStyle = D ? "rgba(160,190,255,.13)" : "rgba(40,70,170,.10)";   // kinh – vĩ tuyến
      const line = (pts) => { c.beginPath(); let up = false; for (const v of pts) { if (v[2] < 0) { up = false; continue; } const p = P(v); if (up) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); up = true; } c.stroke(); };
      for (let lo = 0; lo < 360; lo += 30) { const a = []; for (let la = -84; la <= 84; la += 4) { const u = fromLL(la, lo); a.push(rot(u[0], u[1], u[2], spin)); } line(a); }
      for (let la = -60; la <= 60; la += 30) { const a = []; for (let lo = 0; lo <= 360; lo += 4) { const u = fromLL(la, lo); a.push(rot(u[0], u[1], u[2], spin)); } line(a); }
      const lc = D ? "120,220,200," : "52,40,150,";   // chấm lục địa
      for (let i = 0; i < dots.length; i += 3) {
        const v = rot(dots[i], dots[i + 1], dots[i + 2], spin);
        if (v[2] <= 0.02) continue;
        const p = P(v), s = 0.9 + 1.25 * v[2];
        c.fillStyle = "rgba(" + lc + (0.25 + 0.7 * v[2]).toFixed(2) + ")";
        c.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      }
      const night = c.createLinearGradient(cx - R * 0.2, cy - R * 0.4, cx + R, cy + R * 0.8);   // phía khuất sáng
      night.addColorStop(0, "rgba(0,0,0,0)"); night.addColorStop(1, D ? "rgba(2,6,23,.55)" : "rgba(30,40,110,.22)");
      c.fillStyle = night; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      const sp = c.createRadialGradient(cx - R * 0.42, cy - R * 0.46, 0, cx - R * 0.42, cy - R * 0.46, R * 0.55);   // vệt sáng
      sp.addColorStop(0, D ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.75)"); sp.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = sp; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      c.restore();
      c.lineWidth = 2; c.strokeStyle = D ? "rgba(125,180,255,.55)" : "rgba(255,255,255,.9)";
      c.beginPath(); c.arc(cx, cy, R - 0.5, Math.PI * 0.95, Math.PI * 1.75); c.stroke();
      c.lineWidth = 1; c.strokeStyle = D ? "rgba(125,180,255,.25)" : "rgba(80,110,220,.25)";
      c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
      const nS = P(rot(0, 1, 0, 0)), nO = P(rot(0, 1, 0, 0), 1.2), sS = P(rot(0, -1, 0, 0)), sO = P(rot(0, -1, 0, 0), 1.2);   // trục
      c.strokeStyle = D ? "rgba(200,210,255,.6)" : "rgba(52,40,150,.5)"; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(nS.x, nS.y); c.lineTo(nO.x, nO.y); c.moveTo(sS.x, sS.y); c.lineTo(sO.x, sO.y); c.stroke();
      c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(nO.x, nO.y, 2.6, 0, 7); c.arc(sO.x, sO.y, 2.6, 0, 7); c.fill();
      c.font = "600 11px Be Vietnam Pro, system-ui, sans-serif"; c.fillText("23,5°", nO.x + 7, nO.y + 4);
      tasks.forEach((t, i) => {   // cọc cắm nhãn
        const v = rot(t.v[0], t.v[1], t.v[2], spin); t._v = v;
        if (v[2] < 0.05) return;
        const s = P(v), e = P(v, 1.16);
        c.globalAlpha = Math.min(1, v[2] * 1.6);
        c.strokeStyle = t.color; c.lineWidth = i === 0 ? 2 : 1.4;
        c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(e.x, e.y); c.stroke();
        c.fillStyle = t.color; c.beginPath(); c.arc(s.x, s.y, i === 0 ? 4.2 : 3, 0, 7); c.fill();
        if (i === 0 && !RM) { c.globalAlpha *= 0.35 + 0.3 * Math.sin(tAnim * 3); c.beginPath(); c.arc(s.x, s.y, 8 + 3 * Math.sin(tAnim * 3), 0, 7); c.fill(); }
        c.globalAlpha = 1;
      });
      place();
    }
    function place() {
      tasks.forEach((t, i) => {
        const el = labels[i], v = t._v; if (!v) return;
        const e = P(v, 1.16), vis = v[2] >= 0.05;
        const sc = 0.8 + 0.2 * Math.max(0, v[2]);
        const left = e.x < cx - R * 0.15, right = e.x > cx + R * 0.15;
        // giữ nhãn nằm trọn trong khung (màn hẹp: nhãn ở mép trái/phải không bị cắt). Bề rộng nhãn đo một lần, đo lại khi đổi cỡ khung
        const lw = t._w || (t._w = el.offsetWidth);
        const x0 = Math.max(8, Math.min(W - lw - 8, e.x - (left ? lw : right ? 0 : lw / 2)));
        el.style.transform = "translate(" + x0.toFixed(1) + "px," + e.y.toFixed(1) + "px) translate(0," + (right || left ? "-50%" : e.y < cy ? "-100%" : "0") + ") scale(" + sc.toFixed(3) + ")";
        el.style.opacity = vis ? String(Math.min(1, 0.25 + v[2] * 1.2)) : "0";
        el.style.zIndex = String(Math.round(v[2] * 100) + (i === 0 ? 60 : 0));
        el.style.pointerEvents = vis ? "auto" : "none";
        el.tabIndex = vis ? 0 : -1;
        el.setAttribute("aria-hidden", vis ? "false" : "true");
      });
    }
    // đưa một việc ra chính diện: điểm có kinh độ lon nhìn thẳng khi spin = -lon
    function focusTask(t) { const want = -(t.lon * Math.PI) / 180 - 0.18; target = spin + norm(want - spin); kick(); }
    const norm = (a) => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    function frame(ts) {
      raf = 0;
      if (!alive) return;
      if (!root.isConnected) { alive = false; window.removeEventListener("resize", onResize); return; }
      const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; tAnim += dt;
      if (target != null) { const d = target - spin; spin += d * Math.min(1, dt * 4.5); if (Math.abs(d) < 0.002) { spin = target; target = null; } }
      else if (!dragging && Math.abs(vel) > 0.0004) { spin += vel; vel *= 0.93; }
      else if (auto && !dragging) spin += dt * 0.1;
      draw();
      const busy = target != null || dragging || Math.abs(vel) > 0.0004 || auto || (!RM && n > 0);
      if (busy && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf && alive) { last = 0; raf = requestAnimationFrame(frame); } };
    let sx = 0, ss = 0;
    stage.addEventListener("pointerdown", (e) => { if (e.target.closest("button,a")) return; dragging = true; sx = e.clientX; ss = spin; vel = 0; target = null; try { stage.setPointerCapture(e.pointerId); } catch { /* không bắt được con trỏ cũng không sao */ } if (hint) hint.classList.add("off"); kick(); });
    stage.addEventListener("pointermove", (e) => { if (!dragging) return; const ns = ss + ((e.clientX - sx) / Math.max(R, 80)) * 1.1; vel = ns - spin; spin = ns; });
    const up = () => { dragging = false; kick(); };
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    stage.addEventListener("keydown", (e) => { if (e.target !== stage) return; if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); target = (target == null ? spin : target) + (e.key === "ArrowLeft" ? -0.6 : 0.6); kick(); } });
    const onResize = () => { size(); draw(); };
    window.addEventListener("resize", onResize);
    if ("IntersectionObserver" in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) kick(); }).observe(stage);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });
    requestAnimationFrame(() => {
      if (!root.isConnected) return;
      size();
      if (n) { spin = -(tasks[0].lon * Math.PI) / 180 + 1.1; focusTask(tasks[0]); } else spin = -0.6;
      draw(); kick();
    });
    return root;
  };
})();
