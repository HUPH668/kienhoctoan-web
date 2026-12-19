/* Phần dùng chung cho trang học sinh và trang giáo viên */
(() => {
  "use strict";
  const CFG = window.KT_CONFIG || {};
  const CUR = window.CURRICULUM || {};
  const KT = (window.KT = {});

  /* ---------- DOM ---------- */
  // nút .btn đang xử lí: khi hàm bấm nút / gửi form trả về Promise, nút hiện vòng xoay và bị khoá (disabled) ngay,
  // không bấm được nữa (kể cả bằng phím) cho tới khi xong. Xong thì mở lại, trừ khi chính hàm đã tự đặt disabled
  // (ví dụ "✓ Đã báo lỗi" khoá luôn, hoặc tự mở lại khi lỗi): khi đó giữ đúng như hàm để lại.
  const busyWrap = (el, k, fn) => function (e) {
    const b = k === "onsubmit" ? el.querySelector("button[type=submit], button:not([type])") : el;
    if (!b || !b.classList.contains("btn")) return fn.call(this, e);
    if (b.getAttribute("aria-busy") === "true") { if (k === "onsubmit") e.preventDefault(); return; }
    const was = b.disabled;
    b.disabled = true; b.setAttribute("aria-busy", "true"); b.classList.add("is-loading");
    let touched = false;   // hàm tự đổi disabled trong lúc chạy
    const mo = new MutationObserver(() => { touched = true; });
    mo.observe(b, { attributes: true, attributeFilter: ["disabled"] });
    const done = () => {
      touched = touched || mo.takeRecords().length > 0; mo.disconnect();
      b.classList.remove("is-loading"); b.removeAttribute("aria-busy");
      if (!touched) b.disabled = was;
      if (document.activeElement === document.body && document.contains(b) && !b.disabled) try { b.focus({ preventScroll: true }); } catch (x) { }
    };
    let r;
    try { r = fn.call(this, e); } catch (x) { done(); throw x; }
    if (r && typeof r.then === "function") r.then(done, done); else done();
    return r;
  };
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), (k === "onclick" && tag === "button") || k === "onsubmit" ? busyWrap(el, k, v) : v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
    return el;
  };
  KT.h = h;
  KT.esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  KT.pct = (x) => Math.round((x || 0) * 100);
  KT.fmt = (x) => x == null ? "–" : (Math.round(x * 100) / 100).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
  KT.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  KT.store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } },
  };
  // Ô "Ghi nhớ tài khoản trên thiết bị này" (popup đăng nhập + trang giáo viên): mặc định có tick; ai đã bỏ tick
  // lần trước thì lần sau vẫn để trống (máy dùng chung). Chỉ ghi nhớ SBD / email, không bao giờ lưu mã PIN hay mật khẩu.
  KT.rememberBox = () => {
    const cb = h("input", { type: "checkbox", id: "kRemember" });
    cb.checked = KT.store.get("kt_remember", true) !== false;
    return { el: h("label", { class: "remember", for: "kRemember" }, cb, "Ghi nhớ tài khoản trên thiết bị này"), on: () => cb.checked };
  };
  // sau khi đăng nhập thành công: lưu hoặc xoá tài khoản đã ghi nhớ theo ô tick
  KT.applyRemember = (on, key, val) => {
    KT.store.set("kt_remember", on);
    if (on && val) KT.store.set(key, val); else KT.store.del(key);
  };
  KT.dt = (s) => s ? new Date(s).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "–";

  /* ---------- chương trình ---------- */
  KT.CUR = CUR;
  KT.LV = { NB: "Nhận biết", TH: "Thông hiểu", VD: "Vận dụng", VDC: "Vận dụng cao" };
  KT.TYPES = { MC: "Trắc nghiệm nhiều phương án", TF: "Trắc nghiệm đúng sai", SA: "Trả lời ngắn" };
  KT.TYPE_SHORT = { MC: "Nhiều phương án", TF: "Đúng/Sai", SA: "Trả lời ngắn" };
  KT.PART = { MC: "Phần I", TF: "Phần II", SA: "Phần III" };
  KT.W_STD = { MC: 1, TF: 4, SA: 2 };
  KT.romans = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];
  const LESSON = (KT.LESSON = {});
  for (const [g, d] of Object.entries(CUR)) for (const ch of d.chapters) for (const ls of ch.lessons)
    LESSON[g + "-" + ls.no] = { g: +g, l: ls.no, name: ls.name, c: ch.no, cname: ch.name };
  KT.lessonName = (key, withGrade) => { const L = LESSON[key]; if (!L) return /^0-/.test(key) ? "Thi thử ĐGNL" : key; return (withGrade ? "Lớp " + L.g + " · " : "") + "Bài " + L.l + ". " + L.name; };
  KT.lessonsOf = (g) => Object.keys(LESSON).filter((k) => LESSON[k].g === +g);
  KT.lessonsInRange = (g, a, b) => KT.lessonsOf(g).filter((k) => LESSON[k].l >= a && LESSON[k].l <= b);
  KT.chapterLessons = (g, c) => KT.lessonsOf(g).filter((k) => LESSON[k].c === +c);
  KT.GRADES = Object.keys(CUR).map(Number).sort((a, b) => a - b);
  KT.guessGrade = (cls) => { const m = String(cls || "").match(/(?:^|[^0-9])(1[0-2]|[1-9])(?![0-9])/); return m && CUR[+m[1]] ? +m[1] : null; };
  // dồn số câu sang dạng nhiều phương án khi ngân hàng chưa có câu đúng/sai, trả lời ngắn (thường gặp ở lớp 6–9)
  KT.fitCounts = (c, av) => {
    const out = { MC: c.MC || 0, TF: c.TF || 0, SA: c.SA || 0 }; let extra = 0;
    for (const t of ["TF", "SA"]) if (out[t] > (av[t] || 0)) { extra += out[t] - (av[t] || 0); out[t] = av[t] || 0; }
    out.MC = Math.min(av.MC || 0, out.MC + extra);
    return out;
  };
  /* ---------- bảng phụ lớp học: trang bangphu.html chạy trong khung, đồng bộ qua host ---------- */
  KT.boardFrame = (host) => {
    window.__bpHost = host;
    const f = h("iframe", { class: "bd-frame", src: "bangphu.html", title: "Bảng phụ", allow: "fullscreen; clipboard-read; clipboard-write" });
    f.sy = () => { try { return (f.contentWindow && f.contentWindow.__bpSY) || null; } catch (e) { return null; } };
    return f;
  };
  /* ---------- video ôn tập (TikTok / YouTube) ---------- */
  KT.videoSrc = (v) => v.p === "yt" ? "https://www.youtube-nocookie.com/embed/" + v.vid + "?rel=0&playsinline=1"
    : "https://www.tiktok.com/player/v1/" + v.vid + "?music_info=0&description=0&rel=0&controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=1&timestamp=1";
  KT.videoFrame = (v) => h("div", { class: "vframe" + (v.p === "yt" ? " wide" : "") },
    h("iframe", { src: KT.videoSrc(v), title: v.title || "Video ôn tập", loading: "lazy", allow: "autoplay; fullscreen; encrypted-media; picture-in-picture", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" }));
  KT.videosFor = (vids, keys) => { const set = new Set(keys); return (vids || []).filter((v) => set.has(v.g + "-" + v.l)); };
  // cửa sổ xem video: danh sách bên cạnh, bấm để chuyển
  KT.videoModal = (list, heading) => {
    if (!list || !list.length) return;
    let cur = 0, watchT = null;
    const stage = h("div", { class: "vstage" }), cap = h("div", { class: "vcap" }), side = h("div", { class: "vidlist" });
    const draw = () => {
      const v = list[cur]; stage.innerHTML = ""; stage.append(KT.videoFrame(v));
      cap.innerHTML = ""; cap.append(h("b", {}, v.title || "Video ôn tập"), h("span", {}, KT.lessonName(v.g + "-" + v.l, true)),
        h("a", { href: v.url, target: "_blank", rel: "noopener" }, v.p === "yt" ? "Mở trên YouTube ↗" : "Mở trên TikTok ↗"));
      side.querySelectorAll("button").forEach((b, i) => b.classList.toggle("on", i === cur));
      clearTimeout(watchT); const shown = v;
      watchT = setTimeout(() => { if (document.contains(stage) && list[cur] === shown && KT.onVideoWatched) KT.onVideoWatched(shown); }, 20000);
    };
    list.forEach((v, i) => side.append(h("button", { type: "button", onclick: () => { cur = i; draw(); } },
      h("span", { class: "vi" }, v.p === "yt" ? "▶" : "♪"), h("span", {}, h("b", {}, v.title || "Video " + (i + 1)), h("small", {}, KT.lessonName(v.g + "-" + v.l))))));
    const close = KT.modal([h("div", { class: "vhead" }, h("h3", {}, heading || "Video ôn tập"), h("button", { class: "btn ghost sm", onclick: () => close() }, "Đóng")),
      h("div", { class: "vwrap" + (list.length > 1 ? "" : " one") }, h("div", {}, stage, cap), list.length > 1 ? side : null)], { wide: true });
    draw();
  };
  KT.videoBtn = (list, heading, cls) => list && list.length ? h("button", { type: "button", class: cls || "btn ghost sm vbtn", onclick: () => KT.videoModal(list, heading) },
    "▶ Video ôn" + (list.length > 1 ? " (" + list.length + ")" : "")) : null;

  KT.TERM_NAMES = { GK1: "Giữa học kì I", HK1: "Cuối học kì I", GK2: "Giữa học kì II", HK2: "Cuối học kì II" };

  /* các khuôn đề chuẩn */
  KT.STD = { MC: 12, TF: 4, SA: 6 };
  KT.blueprint = {
    lesson: (g, l) => ({ kind: "Theo bài", grade: g, title: "Kiểm tra " + KT.lessonName(g + "-" + l) + " (Toán " + g + ")", lessons: [g + "-" + l], counts: { MC: 10, TF: 2, SA: 2 }, minutes: 20 }),
    chapter: (g, c) => { const ch = CUR[g].chapters.find((x) => x.no === +c); return { kind: "Theo chương", grade: g, title: "Kiểm tra Chương " + KT.romans[c] + ". " + ch.name + " (Toán " + g + ")", lessons: KT.chapterLessons(g, c), counts: { MC: 12, TF: 2, SA: 4 }, minutes: 45 }; },
    term: (g, code) => { const [a, b] = CUR[g].terms[code]; return { kind: code.startsWith("GK") ? "Giữa kì" : "Học kì", grade: g, title: "Kiểm tra " + KT.TERM_NAMES[code] + " · Toán " + g, lessons: KT.lessonsInRange(g, a, b), counts: { ...KT.STD }, minutes: g <= 5 ? 40 : 90 }; },
    grade: (g) => ({ kind: "Theo khối", grade: g, title: "Đề tổng hợp cả năm · Toán " + g, lessons: KT.lessonsOf(g), counts: { ...KT.STD }, minutes: g <= 5 ? 40 : 90 }),
    ts6: () => ({ kind: "Tuyển sinh 6", grade: 5, title: "Đề ôn thi tuyển sinh vào lớp 6 · Toán", lessons: [4, 5].flatMap(KT.lessonsOf), counts: { MC: 12, TF: 2, SA: 6 }, minutes: 60,
      mix: [{ g: 5, share: 0.8 }, { g: 4, share: 0.2 }] }),
    tn: () => ({ kind: "Tốt nghiệp THPT", grade: 12, title: "Đề thi thử tốt nghiệp THPT môn Toán", lessons: [10, 11, 12].flatMap(KT.lessonsOf), counts: { ...KT.STD }, minutes: 90,
      mix: [{ g: 12, share: 0.75 }, { g: 11, share: 0.2 }, { g: 10, share: 0.05 }] }),
    ts10: () => ({ kind: "Tuyển sinh 10", grade: 9, title: "Đề ôn thi vào lớp 10 · Toán", lessons: [8, 9].flatMap(KT.lessonsOf), counts: { ...KT.STD }, minutes: 90,
      mix: [{ g: 9, share: 0.8 }, { g: 8, share: 0.2 }] }),
    dgnl: () => ({ kind: "Đánh giá năng lực", grade: 12, title: "Đề luyện thi Đánh giá năng lực · Toán", lessons: [10, 11, 12].flatMap(KT.lessonsOf), counts: { MC: 24, TF: 0, SA: 6 }, minutes: 60,
      weights: { MC: 1, TF: 4, SA: 1 }, mix: [{ g: 12, share: 0.4 }, { g: 11, share: 0.3 }, { g: 10, share: 0.3 }] }),
  };
  /* thi thử đánh giá năng lực ĐHQG-HCM (cấu trúc 2026: 120 câu, 150 phút) */
  KT.DGNL = { exam: "DGNL_HCM", name: "ĐGNL ĐHQG-HCM", minutes: 150, secs: [
    { k: "TV", part: "Phần 1. Sử dụng ngôn ngữ", name: "Tiếng Việt", n: 30 },
    { k: "TA", part: "Phần 1. Sử dụng ngôn ngữ", name: "Tiếng Anh", n: 30 },
    { k: "TOAN", part: "Phần 2. Toán học", name: "Toán học", n: 30 },
    { k: "LOGIC", part: "Phần 3. Tư duy khoa học", name: "Logic, phân tích số liệu", n: 12 },
    { k: "KH", part: "Phần 3. Tư duy khoa học", name: "Suy luận khoa học", n: 18 }] };
  KT.dgnlSec = (k) => KT.DGNL.secs.find((x) => x.k === k) || { k, part: "", name: k, n: 0 };
  KT.blueprint.dgnlFull = () => ({ exam: KT.DGNL.exam, kind: "Thi thử ĐGNL", grade: 12, title: "Thi thử Đánh giá năng lực ĐHQG-HCM",
    parts: KT.DGNL.secs.map((x) => ({ k: x.k, n: x.n })), counts: { MC: 120, TF: 0, SA: 0 }, minutes: KT.DGNL.minutes });
  KT.blueprint.dgnlPart = (k) => { const x = KT.dgnlSec(k); return { exam: KT.DGNL.exam, kind: "Luyện ĐGNL", grade: 12, title: "Luyện ĐGNL · " + x.name,
    parts: [{ k, n: x.n }], counts: { MC: x.n, TF: 0, SA: 0 }, minutes: Math.max(10, Math.round(x.n * 1.25)) }; };
  /** khối đoạn văn / bảng số liệu dùng chung cho một nhóm câu */
  KT.passageBlock = (html, from, to) => h("div", { class: "passage" },
    h("div", { class: "ps-h" }, from === to ? "Dùng cho câu " + from : "Dùng cho câu " + from + " – " + to), h("div", { class: "ps-b", html: html || "" }));
  /** chèn khối đoạn văn trước câu đầu tiên của mỗi nhóm; items: danh sách câu đang hiện (theo số thứ tự gốc) */
  KT.groupRange = (items) => { const r = {}; items.forEach((it, i) => { if (!it.grp) return; (r[it.grp] = r[it.grp] || [i + 1, i + 1]); r[it.grp][1] = i + 1; }); return r; };
  KT.bpScope = (bp) => {
    if (bp.exam) return (bp.parts || []).map((x) => KT.dgnlSec(x.k).name + " " + x.n + " câu").join(" · ");
    if (bp.paper) return "Đề gốc, giữ nguyên thứ tự câu";
    if (bp.tags && bp.tags.length) return "ID " + bp.tags.slice(0, 6).join(", ") + (bp.tags.length > 6 ? "…" : "");
    const ls = bp.lessons || [];
    if (ls.length === 1) return KT.lessonName(ls[0], true);
    const gs = [...new Set(ls.map((k) => k.split("-")[0]))];
    return gs.map((g) => { const mine = ls.filter((k) => k.startsWith(g + "-")); return "Lớp " + g + ": " + (mine.length === KT.lessonsOf(g).length ? "cả năm" : mine.length > 8 ? "Bài " + mine[0].split("-")[1] + "–" + mine[mine.length - 1].split("-")[1] : mine.map((k) => "B" + k.split("-")[1]).join(", ")); }).join(" · ");
  };

  /* ---------- API Supabase ---------- */
  const base = (CFG.SUPABASE_URL || "").replace(/\/(rest\/v1)?\/?$/, "");
  const KEY = CFG.SUPABASE_KEY || "";
  let teacherSess = KT.store.get("kt_teacher_sess", null);
  async function req(path, body, bearer) {
    const headers = { apikey: KEY, "Content-Type": "application/json" };
    if (bearer) headers.Authorization = "Bearer " + bearer;
    else if (KEY.startsWith("eyJ")) headers.Authorization = "Bearer " + KEY;
    let r;
    try { r = await fetch(base + path, { method: "POST", headers, body: JSON.stringify(body || {}) }); }
    catch (e) { const er = new Error("Không kết nối được máy chủ. Kiểm tra mạng Internet."); er.network = true; throw er; }
    const txt = await r.text();
    let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
    if (!r.ok) {
      const msg = (data && (data.message || data.msg || data.error_description || data.error)) || ("Lỗi " + r.status);
      const er = new Error(msg); er.status = r.status; er.data = data; throw er;
    }
    return data;
  }
  KT.api = {
    async rpc(fn, args, asTeacher) {
      let bearer = null;
      if (asTeacher) {
        if (!teacherSess) throw Object.assign(new Error("Chưa đăng nhập"), { auth: true });
        if (Date.now() > teacherSess.expires_at - 60000) await KT.api.refresh();
        bearer = teacherSess.access_token;
      }
      try {
        let d;
        try { d = await req("/rest/v1/rpc/" + fn, args || {}, bearer); } catch (e) {
          // 57014 = Postgres huỷ câu lệnh vì quá thời gian (CSDL đang bận). Câu lệnh bị huỷ thì giao dịch đã rollback, gọi lại 1 lần là an toàn.
          if (!(e.data && e.data.code === "57014")) throw e;
          await new Promise((r) => setTimeout(r, 800));
          d = await req("/rest/v1/rpc/" + fn, args || {}, bearer);
        }
        if (d && typeof d === "object" && !Array.isArray(d) && d.error) throw Object.assign(new Error(d.error), { soft: true, data: d });
        return d;
      } catch (e) {
        if (asTeacher && (e.status === 401 || /JWT/i.test(e.message))) { KT.api.logout(); e.auth = true; }
        throw e;
      }
    },
    // gọi Edge Function (chạy bằng phiên đăng nhập của giáo viên), ví dụ AI gợi ý điểm tự luận
    async fn(name, body) {
      if (!teacherSess) throw Object.assign(new Error("Chưa đăng nhập"), { auth: true });
      if (Date.now() > teacherSess.expires_at - 60000) await KT.api.refresh();
      return req("/functions/v1/" + name, body || {}, teacherSess.access_token);
    },
    async login(email, password) {
      const d = await req("/auth/v1/token?grant_type=password", { email, password });
      teacherSess = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000, email: d.user && d.user.email };
      KT.store.set("kt_teacher_sess", teacherSess);
      return teacherSess;
    },
    async refresh() {
      try {
        const d = await req("/auth/v1/token?grant_type=refresh_token", { refresh_token: teacherSess.refresh_token });
        teacherSess = { ...teacherSess, access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000 };
        KT.store.set("kt_teacher_sess", teacherSess);
      } catch (e) { KT.api.logout(); throw Object.assign(new Error("Phiên đăng nhập đã hết, vui lòng đăng nhập lại."), { auth: true }); }
    },
    // tạo tài khoản giáo viên mới (chờ quản trị duyệt). Trả về true nếu đăng nhập luôn được, false nếu cần xác nhận email trước.
    async signup(email, password, meta) {
      const d = await req("/auth/v1/signup", { email, password, data: Object.assign({ kh_teacher: true }, meta || {}) });
      if (d && d.access_token) {
        teacherSess = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000, email: (d.user && d.user.email) || email };
        KT.store.set("kt_teacher_sess", teacherSess);
        return true;
      }
      return false;
    },
    async recover(email) {
      const redir = location.origin + "/giaovien.html";
      await req("/auth/v1/recover?redirect_to=" + encodeURIComponent(redir), { email });
      return true;
    },
    async updatePassword(accessToken, password) {
      const r = await fetch(CFG.SUPABASE_URL + "/auth/v1/user", {
        method: "PUT",
        headers: { apikey: CFG.SUPABASE_ANON_KEY, Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const text = await r.text();
      let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) { data = { error: text }; }
      if (!r.ok) throw new Error((data && (data.msg || data.error_description || data.message || data.error)) || ("Lỗi " + r.status));
      return data;
    },
    logout() { teacherSess = null; KT.store.del("kt_teacher_sess"); },
    teacher: () => teacherSess,
  };

  /* ---------- toán & hình ---------- */
  const MACROS = {
    "\\hoac": "\\left[\\begin{aligned}#1\\end{aligned}\\right.", "\\heva": "\\left\\{\\begin{aligned}#1\\end{aligned}\\right.",
    "\\vv": "\\overrightarrow{#1}", "\\vec": "\\overrightarrow{#1}", "\\R": "\\mathbb{R}", "\\heo": "\\left\\{\\begin{array}{l}#1\\end{array}\\right.", "\\True": "", "\\False": "",
    "\\hfill": "", "\\centerdot": "\\cdot", "\\tron": "\\circ", "\\allowdisplaybreaks": "", "\\notag": "", "\\nonumber": "",
  };
  /* Bảng LaTeX còn sót trong HTML câu (\begin{tabular}...) -> <table class="tb"> (giống texTables trong functions/_lib.js) */
  function texTables(s) {
    s = String(s == null ? "" : s);
    // danh sách LaTeX còn sót (\begin{enumEX}[a)]{2} … \item … \end{enumEX}) -> <ol>; \item đã thành <li> ở công cụ đồng bộ
    if (/\\(begin|end)\{(enumEX|listEX|enumerate|itemize)\}/.test(s)) {
      s = s.replace(/\\begin\{(enumEX|listEX|enumerate|itemize)\}\s*(?:\[([^\]]*)\])?\s*(?:\{(\d+)\})?(?:\s*<br\s*\/?>)*/g, (m, env, f, n) => {
        const t = env === "itemize" ? "disc" : !f ? "a" : /A/.test(f) ? "A" : /I/.test(f) ? "I" : /i/.test(f) ? "i" : /\d/.test(f) ? "1" : "a";
        const cols = +n > 1 ? ` style="columns:${+n};column-gap:2.5em"` : "";
        return t === "disc" ? `<ul class="tl"${cols}>` : `<ol class="tl" type="${t}"${cols}>`;
      }).replace(/(?:<br\s*\/?>\s*)*\\end\{(enumEX|listEX|enumerate|itemize)\}/g, (m, env) => (env === "itemize" ? "</ul>" : "</ol>"));
    }
    // minipage/center còn sót -> khối div (minipage hẹp đặt cạnh nhau)
    if (/\\(begin|end)\{(minipage|center|flushleft|flushright)\}/.test(s)) {
      s = s.replace(/\\begin\{minipage\}\s*(?:\[[^\]]*\]\s*)*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}(?:\s*<br\s*\/?>)*/g, (m, w) => {
        const k = /^\s*([\d.]*)\s*\\(?:linewidth|textwidth|columnwidth|hsize)\s*$/.exec(w);
        const p = k ? Math.min(100, Math.round((k[1] === "" ? 1 : parseFloat(k[1]) || 1) * 100)) : 100;
        return `<div class="tmini" style="display:inline-block;vertical-align:top;width:${p >= 95 ? 100 : p}%">`;
      }).replace(/(?:<br\s*\/?>\s*)*\\end\{minipage\}(?:\s*<br\s*\/?>)*/g, "</div>")
        .replace(/\\begin\{(center|flushleft|flushright)\}(?:\s*<br\s*\/?>)*/g, (m, e) => `<div style="text-align:${e === "center" ? "center" : e === "flushleft" ? "left" : "right"}">`)
        .replace(/(?:<br\s*\/?>\s*)*\\end\{(center|flushleft|flushright)\}(?:\s*<br\s*\/?>)*/g, "</div>");
    }
    if (!/\\begin\{(tabular|tabularx|longtable)/.test(s)) return s;
    const grp = (t, i) => { // nhóm {...} cân bằng bắt đầu tại i (bỏ khoảng trắng) -> [nội dung, vị trí sau }]
      while (t[i] === " " || t[i] === "\n") i++;
      if (t[i] !== "{") return null;
      let d = 0;
      for (let j = i; j < t.length; j++) {
        if (t[j] === "\\") { j++; continue; }
        if (t[j] === "{") d++;
        else if (t[j] === "}" && --d === 0) return [t.slice(i + 1, j), j + 1];
      }
      return null;
    };
    const splitTop = (t, sepRe) => { // tách ở cấp ngoài cùng (ngoài $...$ và {...})
      const out = []; let d = 0, m = false, last = 0;
      for (let j = 0; j < t.length; j++) {
        const c = t[j];
        if (c === "\\") { if (!d && !m) { const r = t.slice(j).match(sepRe); if (r && r.index === 0) { out.push(t.slice(last, j)); j += r[0].length - 1; last = j + 1; continue; } } j++; continue; }
        if (c === "$") m = !m;
        else if (c === "{") d++;
        else if (c === "}") d--;
        else if (!d && !m) { const r = t.slice(j).match(sepRe); if (r && r.index === 0) { out.push(t.slice(last, j)); j += r[0].length - 1; last = j + 1; } }
      }
      out.push(t.slice(last));
      return out;
    };
    const cell = (c, al) => {
      c = c.trim();
      let span = 1;
      const mc = c.match(/^\\multicolumn\s*\{\s*(\d+)\s*\}/);
      if (mc) {
        const a = grp(c, mc[0].length), b = a && grp(c, a[1]);
        if (b) { span = +mc[1]; c = b[0].trim(); const x = a[0].match(/[lcr]/); if (x) al = x[0]; }
      }
      const mr = c.match(/^\\multirow\s*\{[^}]*\}\s*\{[^}]*\}/);
      if (mr) { const a = grp(c, mr[0].length); if (a) c = a[0].trim(); }
      c = c.replace(/^\\(centering|raggedright|raggedleft)\b\s*/, "");
      const st = al === "l" ? "left" : al === "r" ? "right" : "center";
      return `<td${span > 1 ? ` colspan="${span}"` : ""} style="text-align:${st}">${c}</td>`;
    };
    const re = /\\begin\{(tabularx|tabular\*?|longtable)\}/g;
    let out = "", pos = 0, m;
    while ((m = re.exec(s))) {
      const env = m[1];
      let i = m.index + m[0].length;
      if (env === "tabularx" || env === "tabular*") { const w = grp(s, i); if (w) i = w[1]; }
      const opt = s.slice(i).match(/^\s*\[[^\]]*\]/);
      if (opt) i += opt[0].length;
      const spec = grp(s, i);
      if (!spec) continue;
      const endTag = "\\end{" + env + "}";
      const e = s.indexOf(endTag, spec[1]);
      if (e < 0) continue;
      const aligns = (spec[0].replace(/[pmb]\s*\{[^}]*\}/g, "l").replace(/[@!>]\s*\{[^}]*\}|<\s*\{[^}]*\}/g, "").replace(/\*\s*\{(\d+)\}\s*\{([^}]*)\}/g, (_, n, x) => x.repeat(+n)).match(/[lcrX]/g) || []).map((x) => (x === "X" ? "l" : x));
      const border = spec[0].includes("|");
      const body = s.slice(spec[1], e)
        .replace(/\\(hline|toprule|midrule|bottomrule)(?![a-zA-Z])/g, "\\\\")
        .replace(/\\(endhead|endfirsthead|endfoot|endlastfoot)(?![a-zA-Z])/g, "")
        .replace(/\\cline\s*\{[^}]*\}/g, "").replace(/\\rowcolor\s*(\[[^\]]*\])?\s*\{[^}]*\}/g, "");
      const rows = splitTop(body, /^(\\\\(\s*\[[^\]]*\])?|<br\s*\/?>)/i)
        .map((r) => r.replace(/^(\s|<br\s*\/?>)+|(\s|<br\s*\/?>)+$/gi, ""))
        .filter((r) => r.replace(/&nbsp;/g, "").trim());
      const trs = rows.map((r) => {
        let cells = splitTop(r, /^&(?!amp;|nbsp;|lt;|gt;|quot;|#)/);
        if (cells.length === 1 && r.includes("&amp;")) cells = r.split(/(?<!\\)&amp;/);
        let k = 0;
        return "<tr>" + cells.map((c) => { const al = aligns[k] || "c"; const h = cell(c, al); const sp = h.match(/colspan="(\d+)"/); k += sp ? +sp[1] : 1; return h; }).join("") + "</tr>";
      });
      out += s.slice(pos, m.index) + `<table class="tb${border ? "" : " nb"}"><tbody>${trs.join("")}</tbody></table>`;
      pos = e + endTag.length;
      re.lastIndex = pos;
    }
    return out + s.slice(pos);
  }
  KT.texTables = texTables;
  KT.typeset = (el, figs) => {
    const TX = "tabular|longtable|enumEX|listEX|enumerate|itemize";
    if (el && new RegExp("\\\\begin\\{(" + TX + ")").test(el.innerHTML)) {
      // chỉ thay khối nhỏ nhất chứa trọn bảng/danh sách để không đụng tới nút/ô chọn đáp án bên cạnh
      const c = [el, ...el.querySelectorAll("*")].filter((n) => new RegExp("\\\\begin\\{(" + TX + ")").test(n.innerHTML) && new RegExp("\\\\end\\{(" + TX + ")").test(n.innerHTML));
      c.filter((n) => !c.some((m) => m !== n && n.contains(m))).forEach((n) => { n.innerHTML = texTables(n.innerHTML); });
    }
    el.querySelectorAll("img[data-fig]").forEach((img) => {
      const svg = figs && figs[img.dataset.fig];
      if (svg && !img.getAttribute("src")) {
        img.addEventListener("load", () => { if (img.naturalWidth) img.style.width = Math.round(img.naturalWidth * 1.3) + "px"; }, { once: true });
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      }
    });
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(el, {
          delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true }, { left: "$", right: "$", display: false }, { left: "\\(", right: "\\)", display: false }],
          macros: Object.assign({}, MACROS), throwOnError: false, strict: "ignore",
        });
      } catch (e) { }
    }
  };
  // công thức dài trên một dòng không ngắt được: khối chữ nào rộng hơn khung thì gắn class "mx" để khối đó cuộn ngang (CSS .mx).
  // ResizeObserver đo mỗi khối khi nó hiện ra hoặc đổi cỡ (đổi cỡ cửa sổ, mở lời giải); tải xong phông KaTeX thì đo lại tất cả.
  if (window.ResizeObserver) {
    const SEL = ".qtext,.opt .v,.tf .v,details.sol > div";
    const seen = new WeakSet();
    const fit = (e) => { if (e.isConnected && e.clientWidth) e.classList.toggle("mx", e.scrollWidth > e.clientWidth + 1); };
    const ro = new ResizeObserver((list) => list.forEach((x) => { if (x.target.isConnected) fit(x.target); else ro.unobserve(x.target); })); // khối đã gỡ khỏi trang thì thôi theo dõi
    let queued = false;
    const scan = () => { queued = false; document.querySelectorAll(SEL).forEach((e) => { if (!seen.has(e)) { seen.add(e); ro.observe(e); } }); };
    const start = () => {
      new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(scan); } }).observe(document.body, { childList: true, subtree: true });
      if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => document.querySelectorAll(SEL).forEach(fit));
      scan();
    };
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  }

  /* ---------- modal & thông báo ---------- */
  KT.modal = (content, opts = {}) => {
    const root = document.getElementById("modalRoot");
    const box = h("div", { class: "modal" + (opts.wide ? " wide" : "") + (opts.cls ? " " + opts.cls : ""), role: "dialog", "aria-modal": "true" }, content);
    const bg = h("div", { class: "modal-bg", onclick: (e) => { if (e.target === bg && !opts.sticky) close(); } }, box);
    const onKey = (e) => { if (e.key === "Escape" && !opts.sticky) close(); };
    const prevFocus = document.activeElement;
    let closed = false;
    const close = () => {
      if (closed) return; closed = true; document.removeEventListener("keydown", onKey);
      bg.classList.add("out"); setTimeout(() => bg.remove(), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 170);
      if (prevFocus && prevFocus.focus && document.contains(prevFocus)) try { prevFocus.focus({ preventScroll: true }); } catch (e) { }
    };
    document.addEventListener("keydown", onKey);
    root.append(bg);
    KT.typeset(bg, opts.figs);
    const f = box.querySelector("input:not([type=hidden]), select, textarea, button.btn:not(.ghost)") ;
    if (f && !opts.noFocus) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) { } }, 30);
    return close;
  };
  // kết quả 1 phiếu tô đã chấm (bài kiểm tra trên giấy): điểm, đúng theo phần, các câu sai
  KT.omrResult = (p, opts = {}) => {
    const c = p.counts || {}, w = p.wrong || [];
    const parts = [["I", "Phần I · Nhiều phương án", +c.mcq || 0], ["II", "Phần II · Đúng/Sai", +c.tf || 0], ["III", "Phần III · Trả lời ngắn", +c.short || 0]].filter((x) => x[2] > 0);
    const why = (x) => x.p === "II" ? "đúng " + x.ok + "/4 ý" : x.a ? (x.p === "I" ? "chọn " : "ghi ") + x.a : "bỏ trống";
    const sc = p.score == null ? null : +p.score, band = sc == null ? "" : sc >= 8 ? "ok" : sc >= 5 ? "warn" : "bad";
    const nWrong = w.length, n = parts.reduce((s, x) => s + x[2], 0);
    const head = h("div", { class: "omr-res-hd" },
      h("div", { class: "omr-res-sc " + band }, h("b", {}, KT.fmt(sc)), h("span", {}, "điểm")),
      h("div", { class: "omr-res-ti" },
        h("h3", {}, (opts.student ? opts.student + " — " : "") + p.title),
        h("p", {}, p.exam_title || ""),
        h("p", { class: "muted" }, "Bài làm trên giấy, chấm bằng phiếu tô · " + KT.dt(p.submitted_at) +
          (p.tl != null ? " · trắc nghiệm " + KT.fmt(p.tn) + ", tự luận " + KT.fmt(p.tl) : ""))));
    const grid = h("div", { class: "omr-res-parts" }, parts.map(([k, name, cnt]) => {
      const ws = w.filter((x) => x.p === k), right = cnt - ws.length;
      return h("div", { class: "omr-res-part" },
        h("div", { class: "omr-res-ph" }, h("span", {}, name), h("b", {}, right + "/" + cnt + (k === "II" ? " câu đúng hết" : " câu đúng"))),
        h("div", { class: "omr-res-bar" }, h("i", { style: "width:" + (cnt ? Math.round(right / cnt * 100) : 0) + "%" })),
        ws.length ? h("div", { class: "or-wrong in" }, ws.map((x) => h("span", { class: "or-chip" + (x.p === "II" && x.ok >= 2 ? " half" : "") }, "Câu " + x.c + " · " + why(x))))
          : h("p", { class: "omr-res-ok" }, "Không sai câu nào"));
    }));
    return h("div", { class: "omr-res" }, head,
      h("p", { class: "omr-res-sum" }, nWrong ? "Cần xem lại " + nWrong + " trên " + n + " câu (số câu theo đề mã " + (p.made || "") + ")." : "Làm đúng tất cả " + n + " câu trắc nghiệm."),
      grid, p.essay && KT.essay ? KT.essay.essayBlock(p.essay) : null);
  };
  // opts.wait: nếu onOk trả về Promise thì giữ hộp thoại, nút xác nhận hiện vòng xoay, khoá nút Huỷ / Esc / bấm nền cho tới khi xong rồi mới đóng
  KT.confirm = (title, html, okLabel, onOk, cancel = "Huỷ", opts = {}) => {
    const mo = {};
    const no = h("button", { class: "btn ghost", onclick: () => close() }, cancel);
    const close = KT.modal([h("h3", {}, title), h("p", { html }), h("div", { class: "acts" }, no,
      h("button", { class: "btn", onclick: () => {
        if (!opts.wait) { close(); onOk(); return; }
        const r = onOk();
        if (!r || typeof r.then !== "function") { close(); return; }
        mo.sticky = true; no.disabled = true;
        return r.finally(close);
      } }, okLabel))], mo);
  };
  KT.toast = (msg, kind = "") => {
    let root = document.getElementById("toastRoot");
    if (!root) { root = h("div", { id: "toastRoot", class: "toasts", "aria-live": "polite" }); document.body.append(root); }
    const t = h("div", { class: "toast " + kind }, msg);
    root.append(t);
    setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 220); }, kind === "bad" ? 6000 : 3000);
  };

  /* ---------- theme ---------- */
  KT.initTheme = (btn) => {
    const apply = (t) => { if (t) document.documentElement.setAttribute("data-theme", t); else document.documentElement.removeAttribute("data-theme"); };
    apply(KT.store.get("kt_theme", null));
    btn && btn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const nx = cur === "dark" ? "light" : "dark"; apply(nx); KT.store.set("kt_theme", nx);
    });
  };

  /* ---------- thống kê & đa giác ---------- */
  const short = (s, n) => (s.length > n ? s.slice(0, n - 1).trim() + "…" : s);
  KT.short = short;
  /** list: [{key:"g-l", m(0..1), w}] -> trục nội dung (theo bài, hoặc gom theo chương nếu > 9 bài) */
  KT.contentAxes = (list) => {
    list = list.filter((x) => LESSON[x.key] && x.w > 0);
    const multiG = new Set(list.map((x) => x.key.split("-")[0])).size > 1;
    if (list.length <= 9) return list.sort((a, b) => a.key.localeCompare(b.key, "en", { numeric: true })).map((x) => {
      const L = LESSON[x.key];
      return { key: x.key, m: x.m, w: x.w, label: (multiG ? L.g + "·" : "") + "B" + L.l + " " + short(L.name, 20), full: KT.lessonName(x.key, multiG) };
    });
    const C = {};
    for (const x of list) { const L = LESSON[x.key]; const ck = L.g + "-C" + L.c; (C[ck] = C[ck] || { m: 0, w: 0, L }); C[ck].m += x.m * x.w; C[ck].w += x.w; }
    return Object.entries(C).sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true })).map(([k, v]) => ({ key: k, m: v.m / v.w, w: v.w,
      label: (multiG ? v.L.g + "·" : "") + "C" + KT.romans[v.L.c] + " " + short(v.L.cname, 18), full: "Lớp " + v.L.g + " · Chương " + KT.romans[v.L.c] + ". " + v.L.cname }));
  };
  KT.skillAxes = (levels, types) => {
    const out = [];
    for (const k of ["NB", "TH", "VD", "VDC"]) { const x = levels[k]; if (x && x.w) out.push({ key: k, m: x.m / x.w, label: KT.LV[k] }); }
    for (const k of ["MC", "TF", "SA"]) { const x = types[k]; if (x && x.w) out.push({ key: k, m: x.m / x.w, label: KT.TYPE_SHORT[k] }); }
    return out;
  };
  /** gom bảng mastery [{g,l,lv,t,m,w}] (m đã nhân trọng số) */
  KT.aggMastery = (rows, gFilter) => {
    const L = {}, Lv = {}, T = {};
    const add = (o, k, m, w) => { (o[k] = o[k] || { m: 0, w: 0 }); o[k].m += +m; o[k].w += +w; };
    for (const r of rows || []) {
      if (!r.g || (gFilter && r.g !== gFilter)) continue;   // bỏ câu ĐGNL (không thuộc bài Toán nào)
      add(L, r.g + "-" + r.l, r.m, r.w); add(Lv, r.lv, r.m, r.w); add(T, r.t, r.m, r.w);
    }
    return { lessons: Object.entries(L).map(([key, v]) => ({ key, m: v.w ? v.m / v.w : 0, w: v.w })), levels: Lv, types: T };
  };
  function wrap(s, n) { const ws = s.split(" "); const out = []; let cur = ""; for (const w of ws) { if ((cur + " " + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim(); } if (cur) out.push(cur); return out.slice(0, 2); }
  KT.radar = (axes, axes2) => {
    const N = axes.length, S = 380, cx = S / 2, cy = S / 2 + 4, R = 118;
    const ns = "http://www.w3.org/2000/svg";
    const el = (t, a, txt) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };
    const svg = el("svg", { viewBox: "-90 0 " + (S + 180) + " " + (S + 8), role: "img", "aria-label": "Biểu đồ đa giác: " + axes.map((a) => a.label + " " + KT.pct(a.v) + "%").join(", ") });
    const ang = (i) => -Math.PI / 2 + (2 * Math.PI * i) / N;
    const pt = (i, r) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
    [0.25, 0.5, 0.75, 1].forEach((f) => svg.append(el("polygon", { points: axes.map((_, i) => pt(i, R * f).join(",")).join(" "), fill: f === 1 ? "var(--surface-2)" : "none", stroke: "var(--line-2)", "stroke-width": f === 1 ? 1.2 : 0.8, "stroke-dasharray": f === 1 ? "" : "3 3" })));
    axes.forEach((_, i) => { const [x, y] = pt(i, R); svg.append(el("line", { x1: cx, y1: cy, x2: x, y2: y, stroke: "var(--line-2)", "stroke-width": 0.8 })); });
    [50, 100].forEach((v) => svg.append(el("text", { x: cx + 4, y: cy - R * v / 100 + 11, class: "radar-val" }, v + "%")));
    const poly = (vals, color, op, dash) => svg.append(el("polygon", { points: vals.map((v, i) => pt(i, R * Math.max(0.02, v || 0)).join(",")).join(" "), fill: color, "fill-opacity": op, stroke: color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-dasharray": dash || "" }));
    if (axes2) poly(axes2.map((a) => a.v ?? 0), "var(--radar-2)", 0.08, "5 4");
    poly(axes.map((a) => a.v), "var(--radar-1)", 0.2);
    axes.forEach((a, i) => {
      const [x, y] = pt(i, R * Math.max(0.02, a.v));
      const c = el("circle", { cx: x, cy: y, r: 4, fill: "var(--radar-1)", stroke: "var(--surface)", "stroke-width": 1.5 });
      c.append(el("title", {}, a.label + ": " + KT.pct(a.v) + "%")); svg.append(c);
      const [lx, ly] = pt(i, R + 18);
      const anchor = Math.abs(lx - cx) < 8 ? "middle" : lx > cx ? "start" : "end";
      const words = wrap(a.label, 20);
      const t = el("text", { x: lx, y: ly - (words.length - 1) * 6.5 + (ly > cy + 10 ? 8 : ly < cy - 10 ? -4 : 3), "text-anchor": anchor, class: "radar-axis" });
      words.forEach((w, j) => t.append(el("tspan", { x: lx, dy: j ? 13 : 0 }, w)));
      t.append(el("tspan", { x: lx, dy: 13, "font-weight": 700, fill: a.v >= 0.8 ? "var(--ok)" : a.v < 0.5 ? "var(--bad)" : "var(--warn)" }, KT.pct(a.v) + "%"));
      svg.append(t);
    });
    return svg;
  };
  KT.radarPanel = (title, sub, axes, axes2, legend2) => {
    const p = h("div", { class: "panel radar-box" }, h("h3", {}, title), sub ? h("p", { class: "sub" }, sub) : null);
    if (axes.length >= 3) {
      p.append(KT.radar(axes.map((a) => ({ label: a.label, v: a.m })), axes2));
      p.append(h("div", { class: "lg" }, h("span", {}, h("i", { style: "background:var(--radar-1)" }), legend2 ? "Bài làm này" : "Tỉ lệ đạt"), axes2 ? h("span", {}, h("i", { style: "background:var(--radar-2)" }), legend2 || "") : null));
    } else if (axes.length) {
      const ul = h("ul", { class: "bars" });
      axes.forEach((a) => ul.append(h("li", {}, h("div", { class: "bl" }, h("span", {}, a.full || a.label), h("b", {}, KT.pct(a.m) + "%")), h("div", { class: "bar" }, h("i", { style: "width:" + KT.pct(a.m) + "%" })))));
      p.append(ul);
    } else p.append(h("div", { class: "empty" }, "Chưa có dữ liệu."));
    return p;
  };

  /* ---------- hiển thị một câu hỏi ---------- */
  /** it: item từ máy chủ; mode: 'exam' | 'review'; onChange() khi trả lời */
  KT.qBlock = (it, num, mode, onChange, opt = {}) => {
    const box = h("article", { class: "q", id: "q" + num });
    const head = h("div", { class: "qh" }, h("span", { class: "qn" }, "Câu " + (num + 1) + "."),
      it.sec ? h("span", { class: "lvl" }, KT.dgnlSec(it.sec).name) : h("span", { class: "lvl", title: "Mức độ" + (it.lg ? " (ước lượng)" : "") }, KT.LV[it.lv] + (it.lg ? "*" : "")),
      it.rv ? h("span", { class: "lvl rvtag", title: "Câu cùng dạng với câu em từng làm sai" }, "Ôn lại") : null);
    if (mode === "exam") {
      const fb = h("button", { class: "flag" + (it.flag ? " on" : ""), type: "button", onclick: () => { it.flag = !it.flag; fb.classList.toggle("on", it.flag); fb.textContent = it.flag ? "★ Đã đánh dấu" : "☆ Đánh dấu"; onChange && onChange(it, true); } }, it.flag ? "★ Đã đánh dấu" : "☆ Đánh dấu");
      head.append(fb);
    } else if (it.status) {
      head.append(h("span", { class: "verdict " + it.status }, { ok: "Đúng", bad: "Sai", part: "Đúng " + Math.round(it.m * 4) + "/4 ý", skip: "Chưa làm" }[it.status]));
      if (it.conf === 1 && (it.status === "bad" || it.status === "part")) head.append(h("span", { class: "conftag cw", title: "Em chọn Chắc chắn nhưng làm sai: cần xem kĩ lời giải" }, "Tưởng đúng mà sai"));
      else if (it.conf === 1) head.append(h("span", { class: "conftag" }, "Chắc chắn"));
      else if (it.conf === 0) head.append(h("span", { class: "conftag" }, it.status === "ok" ? "Đoán đúng" : "Đoán"));
      head.append(h("span", { class: "qsrc" }, KT.lessonName(it.g + "-" + it.l, opt.withGrade) + (opt.pts ? " · " + KT.fmt(opt.pts[0]) + "/" + KT.fmt(opt.pts[1]) + " đ" : "")));
      if (opt.onReport) {
        const rb = h("button", { type: "button", class: "repbtn" + (opt.reported ? " done" : ""), title: "Báo cho thầy nếu đáp án hoặc đề bị sai", disabled: !!opt.reported,
          onclick: () => opt.onReport(it, rb) }, opt.reported ? "✓ Đã báo lỗi" : "⚑ Báo lỗi");
        head.append(rb);
      }
    }
    box.append(head, h("div", { class: "qtext", html: it.q }));
    const hasKey = it.key !== undefined;
    if (it.t === "MC") {
      const long = it.o.some((o) => String(o).replace(/<[^>]+>|\$[^$]*\$/g, "x").length > 40 || /img/.test(o));
      const wrapEl = h("div", { class: "opts" + (long ? " one" : "") });
      it.o.forEach((o, i) => {
        let cls = "opt";
        if (it.ans === i) cls += mode === "exam" ? " sel" : (hasKey ? (i === it.key ? "" : " wrong") : " sel");
        if (mode === "review" && hasKey && i === it.key) cls += " right";
        wrapEl.append(h("button", { class: cls, type: "button", disabled: mode !== "exam", onclick: () => {
          it.ans = it.ans === i ? null : i; wrapEl.querySelectorAll(".opt").forEach((x, j) => x.classList.toggle("sel", it.ans === j)); onChange && onChange(it);
        } }, h("span", { class: "L" }, "ABCD"[i]), h("span", { class: "v", html: o })));
      });
      box.append(wrapEl);
      if (mode === "review") box.append(h("div", { class: "keyline", html: (hasKey ? "Đáp án đúng: <b>" + "ABCD"[it.key] + "</b> · " : "") + (it.ans == null ? "Chưa chọn" : "Đã chọn " + "ABCD"[it.ans]) }));
    } else if (it.t === "TF") {
      if (!Array.isArray(it.ans)) it.ans = [null, null, null, null];
      const wrapEl = h("div", { class: "tf" });
      it.o.forEach((o, i) => {
        const row = h("div", { class: "r" });
        if (mode === "review" && hasKey && it.ans[i] != null) row.classList.add(it.ans[i] === it.key[i] ? "right" : "wrong");
        const bt = h("button", { type: "button", class: "t" + (it.ans[i] === true ? " on" : ""), disabled: mode !== "exam" }, "Đúng");
        const bf = h("button", { type: "button", class: "f" + (it.ans[i] === false ? " on" : ""), disabled: mode !== "exam" }, "Sai");
        const set = (v) => { it.ans[i] = it.ans[i] === v ? null : v; bt.classList.toggle("on", it.ans[i] === true); bf.classList.toggle("on", it.ans[i] === false); onChange && onChange(it); };
        bt.addEventListener("click", () => set(true)); bf.addEventListener("click", () => set(false));
        const sw = h("div", { class: "sw" }, bt, bf);
        if (mode === "review" && hasKey) sw.append(h("span", { class: "key", style: "color:var(--" + (it.key[i] ? "ok" : "bad") + ")" }, "→ " + (it.key[i] ? "Đúng" : "Sai")));
        row.append(h("span", { class: "k" }, "abcd"[i] + ")"), h("div", { class: "v", html: o }), sw);
        wrapEl.append(row);
      });
      box.append(wrapEl);
    } else {
      const inp = h("input", { type: "text", inputmode: "text", value: it.ans ?? "", placeholder: "Nhập đáp số (VD: 1,8204 hoặc 17/19)", disabled: mode !== "exam", "aria-label": "Đáp số câu " + (num + 1),
        oninput: (e) => { it.ans = e.target.value; onChange && onChange(it); } });
      // bàn phím số của điện thoại (nhất là iPhone) không có dấu trừ: nút ± đổi dấu
      const neg = mode === "exam" ? h("button", { type: "button", class: "neg", "aria-label": "Đổi dấu âm/dương câu " + (num + 1),
        onmousedown: (e) => e.preventDefault(),
        onclick: () => {
          const v = inp.value.replace(/^\s+/, "");
          inp.value = /^[-−]/.test(v) ? v.replace(/^[-−]\s*/, "") : "-" + v;
          it.ans = inp.value; onChange && onChange(it);
          if (document.activeElement === inp) { const n = inp.value.length; inp.setSelectionRange(n, n); }
        } }, "±") : null;
      box.append(h("div", { class: "sa" }, h("div", { class: "sa-in" }, neg, inp), mode === "exam" ? h("span", { class: "hint" }, "Số âm: bấm ±. Thập phân dùng dấu phẩy hoặc chấm (1,8204), phân số dùng / (17/19), nhiều giá trị ngăn bởi dấu ;") : null));
      if (mode === "review" && hasKey) {
        const rawKey = String(it.key).replace(/\\[dt]?frac\{([^}]*)\}\{([^}]*)\}/g, "$1/$2").replace(/\$/g, "");
        const alts = rawKey.split("||").map((x) => x.trim()).filter(Boolean);
        const dispKey = alts.length > 1 && alts[0].includes(";") ? alts[0] : alts.slice(0, 2).join(" (hoặc ");
        const dispFinal = alts.length > 1 && !alts[0].includes(";") ? dispKey + ")" : dispKey;
        box.append(h("div", { class: "keyline", html: "Đáp án: <b>" + KT.esc(dispFinal) + "</b>" }));
      }
    }
    if (mode === "exam" && opt.conf !== false) {
      const mk = (v, lab) => h("button", { type: "button", class: "cf" + (it.conf === v ? " on" : ""), "aria-pressed": String(it.conf === v), onclick: (e) => {
        it.conf = it.conf === v ? null : v;
        e.currentTarget.parentNode.querySelectorAll(".cf").forEach((b, j) => { const on = it.conf === (j === 0 ? 1 : 0); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
        onChange && onChange(it, false, true);
      } }, lab);
      box.append(h("div", { class: "confrow" }, h("span", {}, "Em chắc chắn với câu trả lời này?"), mk(1, "Chắc chắn"), mk(0, "Còn đoán")));
    }
    if (mode === "review" && it.s) box.append(h("details", { class: "sol" }, h("summary", {}, "Xem lời giải"), h("div", { html: it.s })));
    return box;
  };
  KT.answered = (it) => {
    if (it.t === "TF") { const a = Array.isArray(it.ans) ? it.ans : []; const n = a.filter((x) => x != null).length; return n === 4 ? 2 : n ? 1 : 0; }
    return it.ans != null && String(it.ans).trim() !== "" ? 2 : 0;
  };

  /** thống kê một bài đã chấm (payload có m,w,status) */
  KT.evalPayload = (p) => {
    const byL = {}, byLv = {}, byT = {}, bySec = {};
    const add = (o, k, m, w, ok) => { (o[k] = o[k] || { m: 0, w: 0, n: 0, ok: 0 }); o[k].m += m * w; o[k].w += w; o[k].n++; if (ok) o[k].ok++; };
    let U = 0, M = 0;
    for (const it of p.items) { U += +it.u || 0; M += +it.w || 0; }
    for (const it of p.items) {
      const w = KT.W_STD[it.t], m = +it.m || 0;
      if (it.g) add(byL, it.g + "-" + it.l, m, w, it.status === "ok");
      if (it.sec) add(bySec, it.sec, m, 1, it.status === "ok");
      if (it.g || !it.sec) { add(byLv, it.lv, m, w); add(byT, it.t, m, w); }
      it.pts = [10 * (+it.u || 0) / (M || 1), 10 * (+it.w || 0) / (M || 1)];
    }
    return { byL, byLv, byT, bySec, U, M };
  };
  /* ---------------- thương hiệu ---------------- */
  KT.BRAND = { name: CFG.SCHOOL || "Kiến Học Toán", teacher: CFG.TEACHER || "", phone: String(CFG.PHONE || "").replace(/\D/g, "") };
  KT.phoneFmt = (p) => String(p || "").replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3");
  KT.MARK_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true" class="kht-logo" style="border-radius:22%;overflow:hidden"><image href="' + location.origin + '/assets/logo-mark.webp" width="100" height="100"/></svg>';
  KT.PHONE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" fill="currentColor"/></svg>';
  // thương hiệu theo trung tâm: KIẾN HỌC TOÁN (id 1) giữ thông tin trong config.js; trung tâm khác dùng tên + SĐT của trung tâm
  const BRAND0 = Object.assign({}, KT.BRAND);
  KT.applyBrand = () => {
    const B = KT.BRAND, other = B.center && B.center.id && B.center.id !== 1;
    const lt = document.querySelector(".logo .t");
    if (lt) { lt.innerHTML = ""; lt.append(h("b", {}, B.name), h("small", {}, other ? "Học cùng Kiến Học Toán" : (B.teacher || ""))); }
    const lg = document.querySelector(".logo"); if (lg) lg.setAttribute("aria-label", B.name + " – về trang chủ");
    const hp = document.getElementById("hPhone");
    if (hp) {
      if (B.phone) { hp.href = "tel:" + B.phone; hp.innerHTML = KT.PHONE_SVG + "<span>" + KT.phoneFmt(B.phone) + "</span>"; hp.title = "Gọi " + (B.teacher || B.name); hp.hidden = false; }
      else hp.hidden = true;
    }
    const ft = document.getElementById("siteFoot");
    if (ft) {
      ft.innerHTML = "";
      ft.append(h("div", { class: "wrap f-grid" },
        h("div", { class: "f-col f-about" },
          h("div", { class: "f-brand" }, h("span", { class: "mark sm", html: KT.MARK_SVG }), h("b", {}, B.name)),
          h("p", {}, "Luyện và kiểm tra Toán từ lớp 1 đến lớp 12 (Tiểu học, THCS, THPT), tuyển sinh lớp 6, lớp 10, thi tốt nghiệp THPT và đánh giá năng lực. Làm xong biết ngay mình vững phần nào, yếu phần nào.")),
        h("nav", { class: "f-col", "aria-label": "Trang" }, h("b", { class: "f-h" }, "Vào học"),
          h("a", { href: "./" }, "Trang học sinh"), h("a", { href: "giaovien.html" }, "Trang giáo viên")),
        h("div", { class: "f-col" }, h("b", { class: "f-h" }, "Liên hệ"),
          B.teacher ? h("span", {}, B.teacher) : other ? h("span", {}, B.name) : null,
          B.center && B.center.address ? h("span", {}, B.center.address) : null,
          B.phone ? h("a", { href: "tel:" + B.phone }, "Gọi " + KT.phoneFmt(B.phone)) : null,
          B.phone ? h("a", { href: "https://zalo.me/" + B.phone, target: "_blank", rel: "noopener" }, "Nhắn Zalo") : null)),
        h("div", { class: "wrap f-bottom" }, h("span", {}, "© " + new Date().getFullYear() + " " + B.name + (other ? " · nền tảng Kiến Học Toán" : "")), h("span", {}, "Kiến tha lâu cũng đầy tổ.")));
    }
  };
  KT.setCenter = (c) => {
    if (!c || !c.id || +c.id === 1) Object.assign(KT.BRAND, BRAND0, { center: c && c.id ? c : null });
    else Object.assign(KT.BRAND, { name: c.name, teacher: "", phone: String(c.phone || "").replace(/\D/g, ""), center: c });
    KT.applyBrand();
  };
  KT.applyBrand();
  /* ---------------- thăng cấp ---------------- */
  KT.TITLES = [[1, "Kiến Tập Sự"], [3, "Kiến Chăm Chỉ"], [5, "Kiến Thợ"], [8, "Kiến Lính"], [11, "Kiến Trinh Sát"],
    [15, "Kiến Đội Trưởng"], [20, "Kiến Tướng"], [25, "Kiến Chúa"], [30, "Huyền Thoại Kiến Học"]];
  KT.lvOf = (xp) => Math.max(1, Math.floor((1 + Math.sqrt(1 + 0.08 * Math.max(0, xp || 0))) / 2));
  KT.lvXp = (L) => 50 * L * (L - 1);
  KT.titleOf = (L) => { let t = KT.TITLES[0][1]; for (const [m, n] of KT.TITLES) if (L >= m) t = n; return t; };
  KT.tierOf = (L) => KT.TITLES.filter(([m]) => L >= m).length - 1;
  KT.levelInfo = (xp) => {
    xp = xp || 0; const L = KT.lvOf(xp), a = KT.lvXp(L), b = KT.lvXp(L + 1);
    const nx = KT.TITLES.find(([m]) => m > L);
    return { L, xp, title: KT.titleOf(L), cur: xp - a, need: b - a, toNext: b - xp, pct: (xp - a) / (b - a), nextTitle: nx ? nx[1] : null, nextTitleAt: nx ? nx[0] : null };
  };
  KT.num = (n) => (n || 0).toLocaleString("vi-VN");
  // 9 bậc danh hiệu: mỗi bậc một màu, một biểu tượng; KN cộng dồn mãi, không bao giờ reset
  KT.TIER_META = [
    { k: "sprout", a: "#a79ff0", b: "#5d54b8", ring: "#d9d3f5" },
    { k: "book", a: "#8a6dff", b: "#4527a0", ring: "#cbbcff" },
    { k: "tool", a: "#22b8d6", b: "#0b5f7a", ring: "#a6ecfa" },
    { k: "shield", a: "#2fbf71", b: "#0f6a3d", ring: "#a7f0c6" },
    { k: "compass", a: "#5b7cff", b: "#1d2c8f", ring: "#b9c6ff" },
    { k: "flag", a: "#ff9a1f", b: "#b84a00", ring: "#ffd59e" },
    { k: "sword", a: "#ff4d4d", b: "#8e0e1e", ring: "#ffc2c2" },
    { k: "crown", a: "#ffd23f", b: "#b37400", ring: "#fff1a8" },
    { k: "star", a: "#9b5cff", b: "#1d1934", ring: "#ffd23f" }];
  const ICONS = {
    sprout: '<path d="M30 46V31"/><path d="M30 33c-1-7-6-10-12-10 0 7 5 11 12 10z"/><path d="M30 31c1-8 7-12 14-11 0 8-6 12-14 11z"/>',
    book: '<path d="M17 22h11a3 3 0 0 1 3 3v19a2 2 0 0 0-2-2H17z"/><path d="M43 22H32a3 3 0 0 0-3 3v19a2 2 0 0 1 2-2h12z"/>',
    tool: '<path d="M38 18a7 7 0 0 0-8 9L18 39l3 3 12-12a7 7 0 0 0 9-8l-4 4-4-1-1-4z"/>',
    shield: '<path d="M30 17l12 4v9c0 8-5 13-12 16-7-3-12-8-12-16v-9z"/><path d="M25 31l4 4 7-8"/>',
    compass: '<circle cx="30" cy="32" r="13"/><path d="M35 26l-3 8-7 3 3-8z"/>',
    flag: '<path d="M21 46V18"/><path d="M21 19h18l-4 6 4 6H21"/>',
    sword: '<path d="M40 18l-14 14M22 36l-3 3 3 3 3-3M24 30l6 6M42 16l-1 5-4 1"/>',
    crown: '<path d="M17 40l-2-17 9 7 6-11 6 11 9-7-2 17z"/><path d="M18 44h24"/>',
    star: '<path d="M30 15l4.5 10 10.5 1-8 7 2.5 10.5L30 38l-9.5 5.5L23 33l-8-7 10.5-1z"/>' };
  KT.tierMeta = (L) => KT.TIER_META[KT.tierOf(L)];
  KT.levelBadge = (L, cls) => {
    const tier = KT.tierOf(L), m = KT.TIER_META[tier], gid = "lg" + Math.random().toString(36).slice(2, 8);
    return h("span", { class: "lvbadge t" + tier + (cls ? " " + cls : ""), title: "Cấp " + L + " · " + KT.titleOf(L), html:
      '<svg viewBox="0 0 60 66" aria-hidden="true"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + m.a + '"/><stop offset="1" stop-color="' + m.b + '"/></linearGradient></defs>'
      + '<path class="hx" d="M30 2 56 17v32L30 64 4 49V17z" fill="url(#' + gid + ')" stroke="' + m.ring + '"/>'
      + '<path class="hx-in" d="M30 8 51 20v26L30 58 9 46V20z"/>'
      + '<g class="ico" transform="translate(19.5 6.5) scale(.35)">' + ICONS[m.k] + '</g></svg><b>' + L + "</b>"
      + (tier >= 7 ? '<i class="lv-crown" aria-hidden="true"></i>' : "") });
  };
  KT.rankList = (rows, key, opt = {}) => {
    if (!rows || !rows.length) return h("div", { class: "empty" }, opt.empty || "Chưa có ai trên bảng. Làm bài để ghi tên mình đầu tiên!");
    return h("ol", { class: "ranks" }, rows.map((r, i) => {
      const L = KT.lvOf(r.xp);
      const n = i + (opt.start || 0);
      return h("li", { class: n < 3 ? "top" + (n + 1) : "" },
        h("span", { class: "rk" }, String(n + 1)),
        KT.levelBadge(L, "sm"),
        h("span", { class: "nm" }, h("b", {}, r.name), h("small", {}, KT.titleOf(L) + (r.class ? ", lớp " + r.class : ""))),
        h("span", { class: "xpv" }, KT.num(r[key]), h("small", {}, " KN")));
    }));
  };

  /* ---------- biểu đồ (SVG/HTML thuần, có chú giải khi rê chuột) ---------- */
  let tipEl = null;
  const tipShow = (e) => {
    const t = e.currentTarget.getAttribute("data-tip"); if (!t) return;
    if (!tipEl) { tipEl = h("div", { class: "ktip", role: "tooltip" }); document.body.append(tipEl); }
    tipEl.innerHTML = t; tipEl.style.display = "block";
    const r = e.currentTarget.getBoundingClientRect(), w = tipEl.offsetWidth, hh = tipEl.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.top - hh - 8;
    x = Math.max(8, Math.min(x, window.innerWidth - w - 8)); if (y < 8) y = r.bottom + 8;
    tipEl.style.left = x + "px"; tipEl.style.top = y + "px";
  };
  const tipHide = () => { if (tipEl) tipEl.style.display = "none"; };
  KT.tipify = (root) => { root.querySelectorAll("[data-tip]").forEach((el) => {
    el.addEventListener("mouseenter", tipShow); el.addEventListener("mouseleave", tipHide);
    el.addEventListener("focus", tipShow); el.addEventListener("blur", tipHide);
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
  }); return root; };
  KT.level3 = (m) => (m >= 0.8 ? "ok" : m >= 0.5 ? "warn" : "bad");
  KT.LEVEL3_LABEL = { ok: "Vững", warn: "Chưa chắc", bad: "Yếu" };
  KT.statusLegend = () => h("div", { class: "chart-legend" },
    ["ok", "warn", "bad"].map((k) => h("span", {}, h("i", { class: "sw " + k }), KT.LEVEL3_LABEL[k] + (k === "ok" ? " (≥ 80%)" : k === "warn" ? " (50–79%)" : " (< 50%)"))));
  // thanh ngang: rows = [{label, m (0..1), sub, tip}]
  KT.hbars = (rows, opt = {}) => {
    const box = h("div", { class: "hbars" });
    rows.forEach((r) => {
      const st = opt.status === false ? "brand" : KT.level3(r.m);
      box.append(h("div", { class: "hb", "data-tip": r.tip || (KT.esc(r.label) + ": <b>" + KT.pct(r.m) + "%</b>" + (r.sub ? "<br>" + KT.esc(r.sub) : "")) },
        h("div", { class: "hb-l" }, h("span", {}, r.label), r.sub ? h("small", {}, r.sub) : null),
        h("div", { class: "hb-t" }, h("i", { class: st, style: "width:" + Math.max(1.5, KT.pct(r.m)) + "%" })),
        h("div", { class: "hb-v" }, KT.pct(r.m) + "%", opt.status === false ? null : h("small", { class: "st " + st }, KT.LEVEL3_LABEL[st]))));
    });
    if (!rows.length) box.append(h("div", { class: "empty" }, opt.empty || "Chưa có dữ liệu."));
    return KT.tipify(box);
  };
  // phân bố điểm 0–10 (10 cột)
  KT.histo = (scores) => {
    const bins = Array(10).fill(0); scores.forEach((s) => { if (s == null) return; bins[Math.min(9, Math.max(0, Math.floor(+s)))]++; });
    const W = 520, H = 220, L = 34, B = 30, T = 14, R = 8, mx = Math.max(1, ...bins), step = Math.max(1, Math.ceil(mx / 4));
    const top = Math.ceil(mx / step) * step, cw = (W - L - R) / 10, bw = Math.max(6, cw - 10);
    const y = (v) => T + (H - T - B) * (1 - v / top);
    let g = "";
    for (let v = 0; v <= top; v += step) g += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + "</text>";
    let bars = "";
    bins.forEach((n, i) => {
      const x = L + i * cw + (cw - bw) / 2, yy = y(n), hh = Math.max(0, y(0) - yy);
      const col = i < 5 ? "bad" : i < 8 ? "warn" : "ok";
      bars += '<g class="hit" data-tip="Điểm ' + i + (i === 9 ? "–10" : " đến dưới " + (i + 1)) + ": <b>" + n + " bài</b>\"><rect class=\"bg\" x=\"" + (L + i * cw) + '" y="' + T + '" width="' + cw + '" height="' + (H - T - B) + '"/>'
        + (n ? '<path class="bar ' + col + '" d="M' + x + "," + (yy + hh) + "V" + (yy + Math.min(4, hh)) + "Q" + x + "," + yy + " " + (x + Math.min(4, bw / 2)) + "," + yy + "H" + (x + bw - Math.min(4, bw / 2)) + "Q" + (x + bw) + "," + yy + " " + (x + bw) + "," + (yy + Math.min(4, hh)) + "V" + (yy + hh) + 'Z"/>' : "")
        + '<text class="ax" x="' + (L + i * cw + cw / 2) + '" y="' + (H - B + 16) + '" text-anchor="middle">' + i + "</text></g>";
    });
    const el = h("div", { class: "chart", html: '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Phân bố điểm">' + g + '<line class="base" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(0) + '" y2="' + y(0) + '"/>' + bars + "</svg>" });
    return KT.tipify(el);
  };
  // đường: pts = [{x: nhãn, y: số, tip}], thang 0..10
  KT.lineChart = (pts, opt = {}) => {
    const W = 520, H = 220, L = 34, B = 30, T = 14, R = 14, lo = opt.min ?? 0, hi = opt.max ?? 10;
    const n = pts.length, xs = (i) => (n <= 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (n - 1)), y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    let g = "";
    for (let v = lo; v <= hi; v += (hi - lo) / 5) g += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v) + "</text>";
    const every = Math.max(1, Math.ceil(n / 6));
    pts.forEach((p, i) => { if (i % every === 0 || i === n - 1) g += '<text class="ax" x="' + xs(i) + '" y="' + (H - B + 16) + '" text-anchor="middle">' + KT.esc(p.x) + "</text>"; });
    const path = pts.map((p, i) => (i ? "L" : "M") + xs(i).toFixed(1) + "," + y(p.y).toFixed(1)).join("");
    let dots = "";
    pts.forEach((p, i) => { dots += '<g class="hit" data-tip="' + KT.esc(p.tip || (p.x + ": " + p.y)).replace(/&lt;(\/?b|br)&gt;/g, "<$1>") + '"><line class="xh" x1="' + xs(i) + '" x2="' + xs(i) + '" y1="' + T + '" y2="' + y(lo) + '"/><circle class="hz" cx="' + xs(i) + '" cy="' + y(p.y) + '" r="14"/><circle class="dot" cx="' + xs(i) + '" cy="' + y(p.y) + '" r="4.5"/></g>'; });
    const el = h("div", { class: "chart", html: '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + KT.esc(opt.label || "Biểu đồ đường") + '">' + g + '<line class="base" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(lo) + '" y2="' + y(lo) + '"/>' + (n > 1 ? '<path class="ln" d="' + path + '"/>' : "") + dots + "</svg>" });
    if (!n) el.innerHTML = '<div class="empty">Chưa có dữ liệu.</div>';
    return KT.tipify(el);
  };
  KT.spark = (vals) => {
    if (!vals || !vals.length) return h("span", { class: "muted" }, "—");
    const W = 90, H = 26, n = vals.length, xs = (i) => (n <= 1 ? W / 2 : 3 + (W - 6) * i / (n - 1)), y = (v) => 3 + (H - 6) * (1 - v / 10);
    const d = vals.map((v, i) => (i ? "L" : "M") + xs(i).toFixed(1) + "," + y(+v).toFixed(1)).join("");
    const last = vals[n - 1];
    return h("span", { class: "spark", "data-tip": "Các bài gần đây: " + vals.map((v) => KT.fmt(v)).join(" → "),
      html: '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '">' + (n > 1 ? '<path d="' + d + '"/>' : "") + '<circle cx="' + xs(n - 1) + '" cy="' + y(+last) + '" r="3"/></svg>' });
  };
})();
