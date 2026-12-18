/* Trang giáo viên */
(() => {
  "use strict";
  const { h, esc, fmt, pct, store, api, LV, TYPES, TYPE_SHORT, CUR, LESSON, romans } = KT;
  const app = document.getElementById("app");
  const who = document.getElementById("who");
  KT.initTheme(document.getElementById("themeBtn"));
  const T = (fn, args) => api.rpc(fn, args || {}, true);
  const figCache = {};
  let ov = null, tab = store.get("kt_t_tab_v2", null), dashDays = 14, poll = null, curAsg = null, curClass = store.get("kt_t_class", null);

  function fail(e) {
    if (e.auth) { renderLogin(e.message); return; }
    KT.toast(e.message || String(e), "bad");
  }
  function stopPoll() { clearInterval(poll); poll = null; }
  function setWho() {
    who.innerHTML = "";
    const s = api.teacher(); if (!s) return;
    const me = ov && ov.me;
    who.append(h("span", { class: "who-n" }, h("b", {}, me && me.name ? me.name : "Giáo viên"), h("small", {}, me && me.role === "admin" ? "Quản trị" : s.email || "")),
      h("button", { class: "btn ghost sm", onclick: () => { api.logout(); stopPoll(); KT.setCenter(null); renderLogin(); } }, "Đăng xuất"));
  }

  /* ---------------- đăng nhập ---------------- */
  function renderLogin(msg) {
    stopPoll(); setWho(); app.innerHTML = ""; document.body.classList.remove("bd-teach", "adm-mode", "adm-nav-open");
    const em = h("input", { id: "em", type: "email", autocomplete: "username", placeholder: "VD: giaovien@truong.edu.vn", required: true, value: KT.store.get("kt_t_email", "") || "" });
    const pw = h("input", { id: "pw", type: "password", autocomplete: "current-password", placeholder: "Nhập mật khẩu", required: true });
    const rem = KT.rememberBox();
    const err = h("div", { class: "note bad" + (msg ? "" : " hidden") }, msg || "");
    const btn = h("button", { class: "btn", type: "submit" }, "Đăng nhập");
    app.append(h("section", { class: "wrap center" }, h("div", { class: "auth" }, h("form", { class: "login panel", onsubmit: async (e) => {
      e.preventDefault(); btn.disabled = true; err.classList.add("hidden");
      try { await api.login(em.value.trim(), pw.value); KT.applyRemember(rem.on(), "kt_t_email", em.value.trim()); await load(); }
      catch (ex) { err.textContent = /invalid/i.test(ex.message) ? "Sai email hoặc mật khẩu." : ex.message; err.classList.remove("hidden"); }
      btn.disabled = false;
    } }, h("h1", {}, "Đăng nhập"),
      h("div", { class: "roles", role: "tablist", "aria-label": "Chọn vai trò" },
        h("a", { href: "/?dn=1", role: "tab", "aria-selected": "false" }, "Học sinh"),
        h("button", { type: "button", class: "on", role: "tab", "aria-selected": "true" }, "Giáo viên")),
      h("p", { class: "sub" }, "Đăng nhập bằng email và mật khẩu tài khoản giáo viên."),
      h("label", { for: "em" }, "Email"), em, h("label", { for: "pw" }, "Mật khẩu"), pw, rem.el, err, btn,
      h("p", { class: "reg-link" }, h("button", { type: "button", class: "linkbtn", onclick: () => renderForgotPassword(em.value.trim()) }, "Quên mật khẩu?")),
      h("p", { class: "reg-link reg-link2" }, "Giáo viên mới? ", h("button", { type: "button", class: "linkbtn", onclick: () => renderSignup() }, "Tạo tài khoản giáo viên"))))));
    (em.value ? pw : em).focus();
  }

  /* ---------------- quên mật khẩu giáo viên ---------------- */
  function renderForgotPassword(prefill) {
    stopPoll(); setWho(); app.innerHTML = ""; document.body.classList.remove("bd-teach", "adm-mode", "adm-nav-open");
    const em = h("input", { id: "fp_em", type: "email", autocomplete: "username", value: prefill || "", placeholder: "VD: giaovien@truong.edu.vn", required: true });
    const err = h("div", { class: "note bad hidden" });
    const ok = h("div", { class: "note ok hidden" });
    const btn = h("button", { class: "btn", type: "submit" }, "Gửi liên kết đặt lại mật khẩu");
    app.append(h("section", { class: "wrap center" }, h("div", { class: "auth" }, h("form", { class: "login panel", onsubmit: async (e) => {
      e.preventDefault(); err.classList.add("hidden"); ok.classList.add("hidden");
      const v = em.value.trim();
      if (!v) return;
      btn.disabled = true;
      try {
        await api.recover(v);
        ok.textContent = "Đã gửi liên kết đặt lại mật khẩu tới " + v + ". Thầy/cô mở hộp thư (kể cả mục Thư rác/Spam) và bấm vào liên kết để đặt mật khẩu mới.";
        ok.classList.remove("hidden");
      } catch (ex) {
        err.textContent = ex.message || "Không gửi được email đặt lại mật khẩu. Thử lại sau ít phút.";
        err.classList.remove("hidden");
      }
      btn.disabled = false;
    } },
      h("h1", {}, "Lấy lại mật khẩu giáo viên"),
      h("p", { class: "sub" }, "Nhập email tài khoản giáo viên. Hệ thống sẽ gửi đường dẫn đặt lại mật khẩu mới về hộp thư của thầy/cô."),
      h("label", { for: "fp_em" }, "Email đã đăng ký"), em, err, ok, btn,
      h("p", { class: "reg-link" }, h("button", { type: "button", class: "linkbtn", onclick: () => renderLogin() }, "← Quay lại Đăng nhập"))))));
    em.focus();
  }

  function renderResetPassword(accessToken) {
    stopPoll(); setWho(); app.innerHTML = ""; document.body.classList.remove("bd-teach", "adm-mode", "adm-nav-open");
    const pw = h("input", { id: "rp_pw", type: "password", autocomplete: "new-password", placeholder: "Ít nhất 8 kí tự", required: true });
    const pw2 = h("input", { id: "rp_pw2", type: "password", autocomplete: "new-password", placeholder: "Nhập lại mật khẩu mới", required: true });
    const err = h("div", { class: "note bad hidden" });
    const btn = h("button", { class: "btn", type: "submit" }, "Lưu mật khẩu mới");
    app.append(h("section", { class: "wrap center" }, h("div", { class: "auth" }, h("form", { class: "login panel", onsubmit: async (e) => {
      e.preventDefault(); err.classList.add("hidden");
      if (pw.value.length < 8) { err.textContent = "Mật khẩu mới cần ít nhất 8 kí tự."; err.classList.remove("hidden"); return; }
      if (pw.value !== pw2.value) { err.textContent = "Hai lần nhập mật khẩu chưa giống nhau."; err.classList.remove("hidden"); return; }
      btn.disabled = true;
      try {
        await api.updatePassword(accessToken, pw.value);
        try { history.replaceState(null, "", location.pathname); } catch (_) { }
        KT.toast("Đã đổi mật khẩu mới thành công!", "ok");
        renderLogin();
      } catch (ex) {
        err.textContent = ex.message || "Liên kết đặt lại mật khẩu đã hết hạn. Vui lòng gửi yêu cầu mới.";
        err.classList.remove("hidden");
      }
      btn.disabled = false;
    } },
      h("h1", {}, "Đặt mật khẩu mới"),
      h("p", { class: "sub" }, "Nhập mật khẩu mới cho tài khoản giáo viên của thầy/cô."),
      h("label", { for: "rp_pw" }, "Mật khẩu mới"), pw,
      h("label", { for: "rp_pw2" }, "Nhập lại mật khẩu mới"), pw2,
      err, btn,
      h("p", { class: "reg-link" }, h("button", { type: "button", class: "linkbtn", onclick: () => renderLogin() }, "← Quay lại Đăng nhập"))))));
    pw.focus();
  }

  /* ---------------- tạo tài khoản giáo viên mới ---------------- */
  function renderSignup() {
    stopPoll(); ov = null; setWho(); app.innerHTML = "";
    const f = (id, type, ac, ph) => h("input", { id, type, autocomplete: ac, placeholder: ph || "", required: true });
    const nm = f("su_nm", "text", "name", "Ví dụ: Nguyễn Thị Lan"), tt = f("su_tt", "text", "off", "Ví dụ: Cô Lan");
    const ph = h("input", { id: "su_ph", type: "tel", autocomplete: "tel", placeholder: "Để thầy Hùng liên hệ khi duyệt" });
    const em = f("su_em", "email", "username", "VD: giaovien@truong.edu.vn"), pw = f("su_pw", "password", "new-password", "Ít nhất 8 kí tự"), pw2 = f("su_pw2", "password", "new-password", "Nhập lại mật khẩu");
    const cen = h("select", { id: "su_cen" }, h("option", { value: "1" }, "KIẾN HỌC TOÁN"));
    const cenRow = h("div", { class: "hidden" }, h("label", { for: "su_cen" }, "Trung tâm thầy cô dạy"), cen);
    api.rpc("centers_list", {}).then((l) => { if (Array.isArray(l) && l.length > 1) { cen.innerHTML = ""; l.forEach((c) => cen.append(h("option", { value: c.id }, c.name))); cenRow.classList.remove("hidden"); } }).catch(() => { });
    const err = h("div", { class: "note bad hidden" }), btn = h("button", { class: "btn", type: "submit" }, "Gửi đăng kí");
    const form = h("form", { class: "login panel", onsubmit: async (e) => {
      e.preventDefault(); err.classList.add("hidden");
      const bad = (m) => { err.textContent = m; err.classList.remove("hidden"); };
      if (nm.value.trim().split(/\s+/).length < 2) return bad("Nhập đầy đủ họ và tên.");
      if (pw.value.length < 8) return bad("Mật khẩu cần ít nhất 8 kí tự.");
      if (pw.value !== pw2.value) return bad("Hai lần nhập mật khẩu chưa giống nhau.");
      btn.disabled = true;
      try {
        const ok = await api.signup(em.value.trim(), pw.value, { full_name: nm.value.trim(), title: tt.value.trim(), phone: ph.value.trim(), center: cen.value });
        if (ok) return load();
        app.innerHTML = "";
        app.append(h("section", { class: "wrap center" }, h("div", { class: "auth auth-wide" }, h("div", { class: "login panel" }, h("h1", {}, "Kiểm tra hộp thư"),
          h("p", {}, "Hệ thống vừa gửi thư xác nhận tới ", h("b", {}, em.value.trim()), ". Mở thư và bấm vào đường link xác nhận, sau đó quay lại đây đăng nhập."),
          h("p", { class: "sub" }, "Sau khi đăng nhập, tài khoản cần " + (cen.value === "1" ? "thầy Hùng" : "chủ trung tâm") + " duyệt thì mới dùng được."),
          h("button", { class: "btn", onclick: () => renderLogin() }, "Về trang đăng nhập")))));
      } catch (ex) {
        bad(/already|registered|exists/i.test(ex.message) ? "Email này đã có tài khoản. Hãy đăng nhập." : /signup.*disabled|not allowed/i.test(ex.message) ? "Hệ thống chưa mở tạo tài khoản. Liên hệ thầy Hùng để được cấp tài khoản." : ex.message);
      }
      btn.disabled = false;
    } }, h("h1", {}, "Tạo tài khoản giáo viên"),
      h("p", { class: "sub" }, "Tài khoản mới cần chủ trung tâm duyệt. Sau khi được duyệt, thầy cô quản lí lớp và học sinh của trung tâm mình."),
      cenRow, h("label", { for: "su_nm" }, "Họ và tên"), nm, h("label", { for: "su_tt" }, "Học sinh gọi thầy cô là"), tt,
      h("label", { for: "su_ph" }, "Số điện thoại"), ph, h("label", { for: "su_em" }, "Email"), em,
      h("div", { class: "two" }, h("div", {}, h("label", { for: "su_pw" }, "Mật khẩu"), pw), h("div", {}, h("label", { for: "su_pw2" }, "Nhập lại mật khẩu"), pw2)), err, btn,
      h("p", { class: "reg-link" }, "Đã có tài khoản? ", h("button", { type: "button", class: "linkbtn", onclick: () => renderLogin() }, "Đăng nhập")));
    app.append(h("section", { class: "wrap center" }, h("div", { class: "auth auth-wide" }, form)));
    nm.focus();
  }
  // tài khoản chưa được duyệt / bị khoá
  function renderWait(me) {
    stopPoll(); app.innerHTML = ""; setWho();
    const cn = me.center && me.center.id !== 1 ? me.center.name : null;
    const T0 = { pending: ["Tài khoản đang chờ duyệt", (cn ? "Chủ trung tâm " + cn : "Thầy Hùng") + " sẽ xem và duyệt tài khoản của thầy cô. Sau khi được duyệt, đăng nhập lại là dùng được."],
      rejected: ["Tài khoản chưa được chấp nhận", "Thầy cô liên hệ thầy Hùng (0938 829 686) nếu cần thêm thông tin."],
      locked: ["Tài khoản đang tạm khoá", "Thầy cô liên hệ thầy Hùng (0938 829 686) để mở lại."] }[me.status] || ["Chưa đăng nhập", ""];
    app.append(h("section", { class: "wrap center" }, h("div", { class: "auth auth-wide" }, h("div", { class: "login panel" }, h("h1", {}, T0[0]), h("p", { class: "sub" }, T0[1]),
      h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin-top:8px" }, h("button", { class: "btn", onclick: () => load() }, "Kiểm tra lại"),
        h("button", { class: "btn ghost", onclick: () => { api.logout(); renderLogin(); } }, "Đăng xuất"))))));
  }

  async function load() {
    let me;
    try { me = await T("t_me"); } catch (e) { me = null; }
    if (me && me.status && me.status !== "teacher") return renderWait(me);
    try { ov = await T("t_overview"); } catch (e) { api.logout(); renderLogin(e.message); return; }
    KT.setCenter(ov.me && ov.me.center);
    try { ov.n_reports = await T("t_reports_count"); } catch (e) { ov.n_reports = 0; }
    render();
  }
  function render() {
    stopPoll(); setWho(); app.innerHTML = ""; document.body.classList.remove("bd-teach", "adm-nav-open");
    const admin = !!(ov.me && ov.me.role === "admin"), owner = admin || !!(ov.me && ov.me.center_role === "owner");
    document.body.classList.toggle("adm-mode", admin);
    const badge = (t, n) => (n ? h("span", { class: "adm-lab" }, h("span", {}, t), h("span", { class: "tabbadge" }, String(n))) : t);
    const HANDLERS = {
      dashboard: tabDashboard, monitor: tabMonitor, stats: tabStats, assign: tabAssign, omr: tabOmr,
      classes: tabClasses, credits: tabCredits, reports: tabReports, live: tabLive, board: tabBoard,
      gate: tabGate, fees: tabFees, videos: tabVideos, courses: tabCourses, papers: tabPapers, collections: tabCollections, bank: tabBank, banners: tabBanners,
      teachers: tabTeachers, centers: tabCenters,
    };
    const goTab = (k) => {
      tab = k; store.set("kt_t_tab_v2", k);
      curAsg = null; liveCur = null; bdCur = null; tvOn = false; stStu = null;
      if (k === "classes") { clsStu = null; clsView = null; store.set("kt_t_clsview", null); }
      document.body.classList.remove("adm-nav-open");
      render();
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    if (admin) {
      const groups = [
        ["Tổng quan", [
          ["dashboard", "Tổng quan & Thống kê"],
        ]],
        ["Dạy học & Kiểm tra", [
          ["monitor", "Theo dõi & báo cáo"],
          ["stats", "Hồ sơ lớp"],
          ["assign", "Giao đề"],
          ["omr", "Chấm phiếu"],
          ["live", h("span", { class: "adm-lab" }, h("span", {}, h("i", { class: "lv-dot" }), "Lớp học live"))],
          ["board", "Bảng phụ"],
        ]],
        ["Học liệu & Web", [
          ["courses", "Khoá học online"],
          ["papers", "Quản lí đề thi"],
          ["collections", "Bộ đề & Chủ đề hot"],
          ["bank", "Ngân hàng câu hỏi"],
          ["reports", badge("Câu bị báo lỗi", ov.n_reports)],
          ["videos", "Video ôn tập"],
          ["gate", "Video đầu giờ"],
          ["banners", "Ảnh trang chủ"],
        ]],
        ["Quản lí hệ thống", [
          ["classes", badge("Lớp & học sinh", ov.n_pending)],
          ["teachers", badge("Giáo viên", ov.n_tpending)],
          ["credits", badge("Điểm làm bài & nạp", ov.n_topups || 0)],
          ["fees", "Học phí"],
          ["centers", "Trung tâm"],
        ]],
      ];
      const flat = groups.flatMap(([, items]) => items);
      if (!flat.some(([k]) => k === tab)) tab = "dashboard";
      const curItem = flat.find(([k]) => k === tab);
      const curName = typeof curItem[1] === "string" ? curItem[1] : (curItem[1].textContent || "Quản trị");
      const totalAlerts = (+ov.n_pending || 0) + (+ov.n_tpending || 0) + (+ov.n_reports || 0) + (+ov.n_topups || 0);
      const me = ov.me || {}, cen = me.center || {};
      const cenBox = me.centers && me.centers.length > 1
        ? h("div", { class: "adm-cen" }, h("label", { for: "admCenSel" }, "Trung tâm đang quản lí"),
            h("select", { id: "admCenSel", onchange: async (e) => {
              try { const r = await T("t_center_switch", { p_center: +e.target.value }); if (r.error) return KT.toast(r.error, "bad"); curClass = null; store.del("kt_t_class"); await load(); } catch (ex) { fail(ex); }
            } }, me.centers.map((c) => h("option", { value: c.id, selected: c.id === cen.id }, c.name + (c.active ? "" : " (tạm dừng)")))))
        : cen.name ? h("div", { class: "adm-cen" }, h("small", {}, "Trung tâm"), h("b", {}, cen.name)) : null;

      const nav = h("aside", { class: "adm-nav", "aria-label": "Danh mục quản trị" },
        h("div", { class: "adm-nav-h" }, h("b", {}, "Quản trị hệ thống"),
          h("button", { type: "button", class: "adm-nav-x", "aria-label": "Đóng menu", onclick: () => document.body.classList.remove("adm-nav-open") }, "×")),
        cenBox,
        groups.map(([gName, items]) => h("div", { class: "adm-grp" },
          h("div", { class: "adm-gt" }, gName),
          items.map(([k, lab]) => h("button", {
            type: "button", class: "adm-it" + (tab === k ? " on" : ""),
            "aria-current": tab === k ? "page" : "false",
            onclick: () => goTab(k),
          }, lab)))));
      const scrim = h("div", { class: "adm-scrim", onclick: () => document.body.classList.remove("adm-nav-open") });
      const mBtn = h("button", { type: "button", class: "adm-mbtn", onclick: () => document.body.classList.toggle("adm-nav-open") },
        h("span", { class: "adm-mbtn-l" }, "☰ Menu quản trị · ", h("b", {}, curName)),
        totalAlerts ? h("span", { class: "tabbadge" }, String(totalAlerts)) : null);
      const body = h("div", { class: "adm-body" });
      const mainCol = h("div", { class: "adm-main" }, mBtn, tab !== "dashboard" ? dashHead(goTab) : null, body);
      const w = h("section", { class: "wrap adm-wrap" }, h("div", { class: "adm-shell" }, nav, mainCol), scrim);
      app.append(w);
      HANDLERS[tab](body, goTab);
      return;
    }
    const w = h("section", { class: "wrap" });
    const tabs = [["monitor", "Theo dõi & báo cáo"], ["stats", "Hồ sơ lớp"], ["assign", "Giao đề"], ["courses", "Khoá học online"], ["omr", "Chấm phiếu"], ["classes", badge("Lớp & học sinh", ov.n_pending)], ["credits", "Điểm làm bài & nạp"],
      ["live", h("span", {}, h("i", { class: "lv-dot" }), "Lớp học live")], ["board", "Bảng phụ"], ["fees", "Học phí"], ["gate", "Video đầu giờ"],
      owner && ["teachers", badge("Giáo viên", ov.n_tpending)]].filter(Boolean);
    if (!tabs.some(([k]) => k === tab)) tab = "monitor";
    w.append(dashHead(goTab));
    w.append(h("div", { class: "tabs", role: "tablist" }, tabs.map(([k, lab]) => h("button", { class: tab === k ? "on" : "", role: "tab", "aria-selected": String(tab === k),
      onclick: () => goTab(k) }, lab))));
    const body = h("div", {}); w.append(body); app.append(w);
    HANDLERS[tab](body, goTab);
  }

  // chấm phiếu trắc nghiệm giấy (assets/omr.js + omr-ui.js)
  function tabOmr(el) {
    if (!KT.omrTab || !window.OMR) { el.append(h("div", { class: "note bad" }, "Chưa tải được bộ đọc phiếu. Tải lại trang.")); return; }
    KT.omrTab(el, { T, ov, curClass, fail, download, setClass: (c) => { curClass = c; store.set("kt_t_class", c); } });
  }

  // cách gọi giáo viên trong lời chào: "Thầy" + tên (Lê Văn Hùng → Thầy Hùng); danh xưng đã đủ 2 chữ thì giữ nguyên
  function callName(me) {
    const t = (me.title || "").trim(), last = String(me.name || "").trim().split(/\s+/).pop();
    return !t ? (me.name || "Thầy/cô") : t.split(/\s+/).length > 1 ? t : t + " " + last;
  }
  // dải tổng quan đầu trang: lời chào + 4 con số chính của các lớp mình phụ trách
  function dashHead(navTo) {
    const me = ov.me || {}, hr = new Date().getHours();
    const part = hr < 11 ? "buổi sáng" : hr < 14 ? "buổi trưa" : hr < 18 ? "buổi chiều" : "buổi tối";
    const call = callName(me);
    const now = new Date(ov.server_now || Date.now()).getTime();
    const open = ov.assignments.filter((a) => new Date(a.opens_at).getTime() <= now && new Date(a.closes_at).getTime() > now);
    const nSt = ov.classes.reduce((s, c) => s + (+c.n || 0), 0), nDoing = ov.assignments.reduce((s, a) => s + (+a.n_doing || 0), 0);
    const tile = (n, l, go) => h(go ? "button" : "div", Object.assign({ class: "dh-k" }, go ? { type: "button", onclick: go } : {}), h("b", { "data-count": n }, KT.num(n)), h("span", {}, l));
    const goTab = (k) => () => { if (navTo) return navTo(k); tab = k; store.set("kt_t_tab_v2", k); render(); };
    const cen = me.center || {};
    const cenLine = me.role === "admin" && me.centers && me.centers.length > 1
      ? h("label", { class: "dh-cen" }, "Trung tâm đang làm việc ", h("select", { "aria-label": "Chọn trung tâm", onchange: async (e) => {
          try { const r = await T("t_center_switch", { p_center: +e.target.value }); if (r.error) return KT.toast(r.error, "bad"); curClass = null; store.del("kt_t_class"); await load(); } catch (ex) { fail(ex); } } },
          me.centers.map((c) => h("option", { value: c.id, selected: c.id === cen.id }, c.name + (c.active ? "" : " (tạm dừng)")))))
      : cen.name ? h("p", { class: "dh-cen" }, cen.name + (me.center_role === "owner" ? " · chủ trung tâm" : "")) : null;
    return h("section", { class: "dash-head" },
      h("div", { class: "dh-tx" }, cenLine, h("h1", {}, "Chào " + part + ", " + call), h("p", {}, open.length ? "Đang có " + open.length + " bài mở cho học sinh làm." : "Hiện chưa có bài nào đang mở. Giao đề mới ở tab Giao đề.")),
      h("div", { class: "dh-ks" }, tile(ov.classes.length, "lớp đang dạy", goTab("classes")), tile(nSt, "học sinh", goTab("classes")),
        tile(open.length, "bài đang mở", goTab("monitor")), tile(nDoing, "em đang làm bài", goTab("monitor"))));
  }

  /* ================================================================ TỔNG QUAN & THỐNG KÊ (chỉ quản trị) */
  function svgChartDual(rows, opts) {
    const W = 680, H = 220, PL = 42, PR = 16, PT = 18, PB = 30;
    const cw = W - PL - PR, ch = H - PT - PB;
    const maxV = Math.max(4, ...rows.map((r) => Math.max(+r[opts.barKey] || 0, +r[opts.lineKey] || 0)));
    const nice = (v) => { const p = Math.pow(10, Math.floor(Math.log10(v || 1))); for (const m of [1, 2, 5, 10]) if (m * p >= v) return m * p; return v; };
    const stepV = nice(maxV / 4), topV = Math.ceil(maxV / stepV) * stepV;   // vạch trục là bội số tròn (0, 20, 40, 60), không chia 4 phần lẻ
    const n = rows.length || 1, step = cw / n, bw = Math.max(6, Math.min(28, step * 0.56));
    const yOf = (v) => PT + ch - (v / topV) * ch;
    const xOf = (i) => PL + i * step + step / 2;
    const grid = Array.from({ length: Math.round(topV / stepV) + 1 }, (_, k) => k * stepV / topV).map((f) => {
      const y = PT + ch * (1 - f), val = Math.round(topV * f);
      return `<line x1="${PL}" y1="${y.toFixed(1)}" x2="${W - PR}" y2="${y.toFixed(1)}" class="adm-gline"/><text x="${PL - 6}" y="${(y + 4).toFixed(1)}" class="adm-axis" text-anchor="end">${val}</text>`;
    }).join("");
    const every = n > 20 ? 4 : n > 12 ? 2 : 1;
    const bars = rows.map((r, i) => {
      const v = +r[opts.barKey] || 0, x = xOf(i) - bw / 2, y = yOf(v), bh = Math.max(0, PT + ch - y);
      const lbl = (i % every === 0 || i === n - 1) ? `<text x="${xOf(i).toFixed(1)}" y="${H - 8}" class="adm-axis" text-anchor="middle">${esc(r.label)}</text>` : "";
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" class="${opts.barCls}" data-idx="${i}"/>${lbl}`;
    }).join("");
    const pts = rows.map((r, i) => `${xOf(i).toFixed(1)},${yOf(+r[opts.lineKey] || 0).toFixed(1)}`).join(" ");
    const dots = rows.map((r, i) => `<circle cx="${xOf(i).toFixed(1)}" cy="${yOf(+r[opts.lineKey] || 0).toFixed(1)}" r="3.6" class="${opts.dotCls}" data-idx="${i}"/>`).join("");
    const hits = rows.map((r, i) => `<rect x="${(PL + i * step).toFixed(1)}" y="${PT}" width="${step.toFixed(1)}" height="${ch}" fill="transparent" class="adm-hit" data-idx="${i}"/>`).join("");
    const wrap = h("div", { class: "adm-svg-wrap" });
    const tip = h("div", { class: "adm-tip", hidden: true });
    wrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="adm-svg" role="img" aria-label="${esc(opts.title)}">${grid}${bars}<polyline fill="none" points="${pts}" class="${opts.lineCls}"/>${dots}${hits}</svg>`;
    wrap.append(tip);
    wrap.addEventListener("mousemove", (e) => {
      const el2 = e.target.closest && e.target.closest("[data-idx]");
      if (!el2) { tip.hidden = true; return; }
      const r = rows[+el2.dataset.idx]; if (!r) return;
      tip.innerHTML = `<b>Ngày ${esc(r.label)}</b><span>${esc(opts.barLabel)}: <b>${KT.num(+r[opts.barKey] || 0)}</b></span><span>${esc(opts.lineLabel)}: <b>${KT.num(+r[opts.lineKey] || 0)}</b></span>`;
      tip.hidden = false;
      const br = wrap.getBoundingClientRect();
      const px = Math.min(br.width - 170, Math.max(8, e.clientX - br.left + 12));
      const py = Math.max(4, e.clientY - br.top - 58);
      tip.style.left = px + "px"; tip.style.top = py + "px";
    });
    wrap.addEventListener("mouseleave", () => { tip.hidden = true; });
    return wrap;
  }

  async function tabDashboard(el, goTab) {
    el.append(h("div", { class: "loading", style: "padding:48px 0" }, "Đang tải thống kê tổng quan…"));
    let d;
    try { d = await T("t_admin_dashboard", { p_days: dashDays }); }
    catch (e) { el.innerHTML = ""; return fail(e); }
    el.innerHTML = "";
    await pinResetPanel(el, true);
    const s = d.summary || {};
    ov.n_topups = +s.pending_topups || 0;
    const me = ov.me || {}, hr = new Date().getHours();
    const part = hr < 11 ? "buổi sáng" : hr < 14 ? "buổi trưa" : hr < 18 ? "buổi chiều" : "buổi tối";
    const call = callName(me);
    const fmtAt = (iso) => {
      if (!iso) return "";
      const x = new Date(iso); if (isNaN(x)) return "";
      const diffM = Math.round((Date.now() - x.getTime()) / 60000);
      if (diffM < 1) return "Vừa xong";
      if (diffM < 60) return diffM + " phút trước";
      if (diffM < 1440) return Math.floor(diffM / 60) + " giờ trước";
      return x.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) + " " + x.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    };

    // thanh tiêu đề + chọn khoảng thời gian
    const head = h("div", { class: "adm-dh" },
      h("div", {},
        h("h1", {}, "Chào " + part + ", " + call),
        h("p", { class: "sub" }, "Bảng điều khiển tổng quan hệ thống Kiến Học Toán · dữ liệu thật cập nhật trực tiếp.")),
      h("div", { class: "adm-dctrl" },
        h("div", { class: "adm-seg", role: "group", "aria-label": "Khoảng thời gian" }, [7, 14, 30].map((n) =>
          h("button", { type: "button", class: dashDays === n ? "on" : "", onclick: () => { dashDays = n; el.innerHTML = ""; tabDashboard(el, goTab); } }, n + " ngày"))),
        h("button", { type: "button", class: "btn ghost sm", onclick: () => { el.innerHTML = ""; tabDashboard(el, goTab); } }, "↻ Làm mới")));
    el.append(head);

    // thanh việc cần duyệt / xử lí ngay
    const alerts = [
      s.pending_students > 0 && [s.pending_students + " học sinh chờ duyệt", "classes"],
      s.pending_teachers > 0 && [s.pending_teachers + " giáo viên chờ duyệt", "teachers"],
      s.open_reports > 0 && [s.open_reports + " câu hỏi bị báo lỗi", "reports"],
      s.pending_topups > 0 && [s.pending_topups + " yêu cầu nạp điểm chờ duyệt", "credits"],
    ].filter(Boolean);
    if (alerts.length) {
      el.append(h("div", { class: "adm-alerts" },
        h("span", { class: "adm-al-t" }, "Cần xử lí:"),
        alerts.map(([txt, to]) => h("button", { type: "button", class: "adm-al", onclick: () => goTab(to) }, txt + " →"))));
    }

    // 6 thẻ KPI chính
    const kpi = (label, val, sub, cls, to) => h(to ? "button" : "div",
      Object.assign({ class: "adm-kpi" + (cls ? " " + cls : "") }, to ? { type: "button", onclick: () => goTab(to) } : {}),
      h("span", { class: "adm-kl" }, label),
      h("b", { class: "adm-kv" }, val),
      h("small", { class: "adm-ks" }, sub));
    el.append(h("div", { class: "adm-kpis" },
      kpi("Đang làm bài lúc này", KT.num(s.doing_now || 0), "Hôm nay: " + KT.num(s.attempts_today || 0) + " lượt · " + KT.num(s.active_students_today || 0) + " học sinh", s.doing_now > 0 ? "live" : "", "monitor"),
      kpi("Lượt làm bài (" + dashDays + " ngày)", KT.num(s.attempts_range || 0), KT.num(s.active_students_range || 0) + " học sinh làm bài · Tổng " + KT.num(s.attempts_total || 0), "pri", "monitor"),
      kpi("Lượt xem web (" + dashDays + " ngày)", KT.num(s.views_range || 0), "Hôm nay: " + KT.num(s.views_today || 0) + " lượt · " + KT.num(s.visitors_range || 0) + " khách", "teal", null),
      kpi("Tổng số học sinh", KT.num(s.students_total || 0), "+" + KT.num(s.students_new_range || 0) + " mới (" + dashDays + " ngày) · " + KT.num(s.students_online || 0) + " online", "", "classes"),
      kpi("Điểm trung bình (" + dashDays + " ngày)", s.avg_score_range != null ? fmt(s.avg_score_range) : "—", s.good_rate_range != null ? "Tỉ lệ đạt ≥ 8 điểm: " + fmt(s.good_rate_range) + "%" : "Chưa có bài chấm trong kỳ", "gold", "stats"),
      kpi("Kho đề & học liệu", KT.num(s.papers_total || 0) + " đề", KT.num(s.questions_total || 0) + " câu hỏi · " + KT.num(s.banners_active || 0) + " banner đang bật", "", "bank")));

    // biểu đồ 1 + 2: Hoạt động làm bài theo ngày & Lượt xem web theo ngày
    const daily = Array.isArray(d.daily) ? d.daily : [];
    const chAtt = h("div", { class: "panel adm-ch adm-ch-wide" },
      h("div", { class: "adm-ch-h" },
        h("div", {}, h("h3", {}, "Học sinh làm bài theo ngày"), h("p", { class: "sub" }, "Số lượt làm bài và số học sinh tham gia mỗi ngày trong " + dashDays + " ngày gần đây.")),
        h("div", { class: "adm-leg" }, h("span", {}, h("i", { class: "lg-bar" }), "Lượt làm bài"), h("span", {}, h("i", { class: "lg-dot" }), "Số học sinh"))),
      svgChartDual(daily, { title: "Biểu đồ học sinh làm bài theo ngày", barKey: "attempts", lineKey: "students", barLabel: "Lượt làm bài", lineLabel: "Học sinh làm bài", barCls: "adm-bar", lineCls: "adm-line", dotCls: "adm-dot" }));

    const chViews = h("div", { class: "panel adm-ch" },
      h("div", { class: "adm-ch-h" },
        h("div", {}, h("h3", {}, "Lượt xem web theo ngày"), h("p", { class: "sub" }, "Lượt truy cập thật trên kienhoctoan.vn (tự bỏ qua bot & localhost).")),
        h("div", { class: "adm-leg" }, h("span", {}, h("i", { class: "lg-bar2" }), "Lượt xem"), h("span", {}, h("i", { class: "lg-dot" }), "Khách duy nhất"))),
      svgChartDual(daily, { title: "Biểu đồ lượt xem web theo ngày", barKey: "views", lineKey: "visitors", barLabel: "Lượt xem", lineLabel: "Khách truy cập", barCls: "adm-bar2", lineCls: "adm-line", dotCls: "adm-dot" }),
      !(s.views_total > 0) ? h("p", { class: "sub adm-note" }, "Hệ thống vừa bật ghi nhận lượt xem thật. Số liệu sẽ tự động tăng khi học sinh và thầy cô truy cập kienhoctoan.vn.") : null);

    // biểu đồ 3: Phân bố theo khối lớp 6-12
    const grades = Array.isArray(d.by_grade) ? d.by_grade : [];
    const maxG = Math.max(1, ...grades.map((x) => +x.attempts || 0));
    const chGrade = h("div", { class: "panel adm-ch" },
      h("div", { class: "adm-ch-h" }, h("div", {}, h("h3", {}, "Lượt làm bài theo khối lớp"), h("p", { class: "sub" }, "Số lượt nộp, số học sinh và điểm TB trong " + dashDays + " ngày."))),
      h("div", { class: "adm-hbars" }, grades.map((g) => {
        const w = Math.round(((+g.attempts || 0) / maxG) * 100);
        return h("div", { class: "adm-hb" },
          h("span", { class: "adm-hbl" }, "Toán " + g.g),
          h("div", { class: "adm-hbt" }, h("i", { style: "width:" + w + "%" })),
          h("span", { class: "adm-hbv" }, h("b", {}, KT.num(g.attempts || 0)), " lượt" + (g.avg_score != null ? " · TB " + fmt(g.avg_score) : "")));
      })));

    // biểu đồ 4: Phổ điểm bài làm
    const bins = Array.isArray(d.score_bins) ? d.score_bins : [];
    const totalBins = bins.reduce((a, b) => a + (+b.n || 0), 0);
    const maxB = Math.max(1, ...bins.map((b) => +b.n || 0));
    const binCols = ["bad", "warn", "blue", "teal", "ok"];
    const chScore = h("div", { class: "panel adm-ch" },
      h("div", { class: "adm-ch-h" }, h("div", {}, h("h3", {}, "Phổ điểm bài làm"), h("p", { class: "sub" }, totalBins ? "Thống kê từ " + KT.num(totalBins) + " bài đã chấm trong " + dashDays + " ngày." : "Chưa có bài đã chấm trong " + dashDays + " ngày."))),
      h("div", { class: "adm-bins" }, bins.map((b, i) => {
        const n = +b.n || 0, hh = totalBins ? Math.max(n ? 8 : 0, Math.round((n / maxB) * 100)) : 0;
        const p = totalBins ? Math.round((n * 100) / totalBins) : 0;
        return h("div", { class: "adm-bin" },
          h("span", { class: "adm-bin-n" }, n ? KT.num(n) + " (" + p + "%)" : "0"),
          h("div", { class: "adm-bin-t" }, h("i", { class: "c-" + binCols[i], style: "height:" + hh + "%" })),
          h("b", {}, b.label));
      })));

    el.append(h("div", { class: "adm-charts" }, chAtt, chViews, chGrade, chScore));

    // bảng chi tiết 2 cột: top đề + top trang | hoạt động gần đây + lối tắt
    const topTitles = Array.isArray(d.top_titles) ? d.top_titles : [];
    const topPages = Array.isArray(d.top_pages) ? d.top_pages : [];
    const recent = Array.isArray(d.recent) ? d.recent : [];

    const leftCol = h("div", { class: "adm-stack" },
      h("div", { class: "panel" },
        h("h3", { style: "margin:0 0 12px" }, "Bài / đề được làm nhiều nhất (" + dashDays + " ngày)"),
        topTitles.length
          ? h("div", { class: "adm-list" }, topTitles.map((x) => h("div", { class: "adm-row" },
              h("div", { class: "adm-row-m" }, h("b", {}, x.title), x.grade ? h("small", {}, "Toán " + x.grade + (x.avg_score != null ? " · TB " + fmt(x.avg_score) + " đ" : "")) : null),
              h("span", { class: "pill" }, KT.num(x.n) + " lượt"))))
          : h("p", { class: "sub", style: "margin:0" }, "Chưa có lượt làm bài trong " + dashDays + " ngày qua.")),
      h("div", { class: "panel" },
        h("h3", { style: "margin:0 0 12px" }, "Trang được xem nhiều nhất (" + dashDays + " ngày)"),
        topPages.length
          ? h("div", { class: "adm-list" }, topPages.map((p) => h("div", { class: "adm-row" },
              h("div", { class: "adm-row-m" }, h("b", {}, p.label || p.path), h("small", { class: "mono" }, p.path)),
              h("span", { class: "pill" }, KT.num(p.views) + " lượt"))))
          : h("p", { class: "sub", style: "margin:0" }, "Chưa có dữ liệu lượt xem trong khoảng thời gian này.")));

    const rightCol = h("div", { class: "adm-stack" },
      h("div", { class: "panel" },
        h("div", { class: "adm-ch-h", style: "margin-bottom:8px" },
          h("h3", { style: "margin:0" }, "Hoạt động làm bài gần đây"),
          h("button", { type: "button", class: "linkbtn", onclick: () => goTab("monitor") }, "Xem chi tiết →")),
        recent.length
          ? h("div", { class: "adm-list" }, recent.map((r) => h("div", { class: "adm-row" },
              h("div", { class: "adm-row-m" },
                h("b", {}, r.student + (r.grade ? " · Lớp " + r.grade : "")),
                h("small", {}, r.title + " · " + fmtAt(r.at))),
              r.status === "doing"
                ? h("span", { class: "pill ok" }, "Đang làm")
                : h("span", { class: "pill" + (r.score >= 8 ? " ok" : r.score != null && r.score < 5 ? " bad" : "") }, r.score != null ? fmt(r.score) + " đ" : "Đã nộp"))))
          : h("p", { class: "sub", style: "margin:0" }, "Chưa có hoạt động làm bài nào.")),
      h("div", { class: "panel" },
        h("h3", { style: "margin:0 0 12px" }, "Thao tác nhanh"),
        h("div", { class: "adm-quick" },
          h("button", { type: "button", class: "btn sm", onclick: () => goTab("assign") }, "+ Giao đề mới"),
          h("button", { type: "button", class: "btn ghost sm", onclick: () => goTab("banners") }, "Quản lí quảng cáo"),
          h("button", { type: "button", class: "btn ghost sm", onclick: () => goTab("classes") }, "Lớp & học sinh"),
          h("button", { type: "button", class: "btn sm", onclick: () => goTab("papers") }, "Quản lí & đăng đề thi"),
          h("button", { type: "button", class: "btn ghost sm", onclick: () => goTab("collections") }, "Bộ đề & Chủ đề hot"),
          h("button", { type: "button", class: "btn ghost sm", onclick: () => goTab("bank") }, "Ngân hàng câu hỏi"))));

    el.append(h("div", { class: "adm-cols" }, leftCol, rightCol));
  }

  /* ================================================================ GIÁO VIÊN (quản trị + chủ trung tâm) */
  async function tabTeachers(el) {
    let d;
    try { d = await T("t_admin_teachers"); } catch (e) { return fail(e); }
    const adm = !!d.admin, cens = d.centers || [];
    const act = async (id, action, msg, extra) => {
      try { const r = await T("t_admin_teacher_set", Object.assign({ p_user: id, p_action: action }, extra || {})); if (r && r.error) return KT.toast(r.error, "bad");
        KT.toast(msg, "ok"); ov = await T("t_overview"); ov.n_reports = await T("t_reports_count").catch(() => 0); render(); } catch (e) { fail(e); }
    };
    el.append(h("p", { class: "sub", style: "margin:0 0 16px" }, adm
      ? "Quản trị thấy giáo viên của mọi trung tâm. Thầy cô trong cùng trung tâm cùng quản lí mọi lớp, học sinh của trung tâm; chủ trung tâm duyệt giáo viên xin vào trung tâm mình. Ngân hàng câu hỏi, đề, sổ tay, video dùng chung."
      : "Thầy cô trong trung tâm " + ((d.center && d.center.name) || "") + " cùng quản lí mọi lớp và học sinh của trung tâm. Trung tâm khác không xem được dữ liệu của trung tâm mình. Giáo viên mới tự tạo tài khoản ở trang đăng nhập, chọn trung tâm này rồi chờ duyệt ở đây."));
    const cenSel = (val, id) => h("select", { class: "mini", id }, cens.map((c) => h("option", { value: c.id, selected: +c.id === +val }, c.name)));
    const pend = h("div", { class: "panel pending" }, h("h3", { style: "margin:0 0 8px" }, d.pending.length ? "Chờ duyệt (" + d.pending.length + ")" : "Chờ duyệt"));
    if (!d.pending.length) pend.append(h("p", { class: "sub", style: "margin:0" }, "Chưa có tài khoản nào chờ duyệt."));
    else {
      const tb = h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Họ tên", "Học sinh gọi là", "Email", "Điện thoại"].concat(adm ? ["Trung tâm"] : [], ["Đăng kí lúc", ""]).map((x) => h("th", {}, x)))));
      const body = h("tbody");
      d.pending.forEach((p) => {
        const nm = h("input", { class: "mini", value: p.name || "", placeholder: "Họ tên", style: "min-width:150px" });
        const tt = h("input", { class: "mini", value: p.title || "", placeholder: "Ví dụ: Cô Lan", style: "min-width:110px" });
        const cs = adm ? cenSel(p.center_id) : null;
        body.append(h("tr", {}, h("td", {}, nm), h("td", {}, tt), h("td", {}, p.email), h("td", {}, p.phone ? h("a", { href: "tel:" + p.phone }, p.phone) : "–"), adm ? h("td", {}, cs) : null, h("td", {}, KT.dt(p.at)),
          h("td", {}, h("div", { style: "display:flex;gap:8px" },
            h("button", { class: "btn sm", onclick: () => act(p.id, "approve", "Đã duyệt " + (nm.value || p.email), { p_name: nm.value, p_title: tt.value, p_center: cs ? +cs.value : null }) }, "Duyệt"),
            h("button", { class: "btn ghost sm", onclick: () => KT.confirm("Từ chối tài khoản?", "Tài khoản <b>" + esc(p.email) + "</b> sẽ không dùng được trang giáo viên.", "Từ chối", () => act(p.id, "reject", "Đã từ chối")) }, "Từ chối")))));
      });
      tb.append(body); pend.append(h("div", { class: "tbl-wrap" }, tb));
    }
    el.append(pend);

    // 4 KPI tóm tắt nhanh toàn đội ngũ giáo viên
    const totalActive = d.teachers.filter((t) => t.active).length;
    const totalLocked = d.teachers.length - totalActive;
    const totalClasses = d.teachers.reduce((s, t) => s + (t.classes ? t.classes.length : 0), 0);
    const totalStu = d.teachers.reduce((s, t) => s + (t.classes ? t.classes.reduce((a, c) => a + (+c.n || 0), 0) : 0), 0);
    const totalAssign = d.teachers.reduce((s, t) => s + (+t.n_assign || 0), 0);

    el.append(h("div", { class: "tg-kpis" },
      h("div", { class: "tg-kpi" }, h("b", {}, String(d.teachers.length)), h("span", {}, "Giáo viên (" + totalActive + " hoạt động" + (totalLocked ? ", " + totalLocked + " khoá" : "") + ")")),
      h("div", { class: "tg-kpi" + (d.pending.length ? " warn" : "") }, h("b", {}, String(d.pending.length)), h("span", {}, "Tài khoản chờ duyệt")),
      h("div", { class: "tg-kpi" }, h("b", {}, String(totalClasses)), h("span", {}, "Lớp đã tạo · " + KT.num(totalStu) + " học sinh")),
      h("div", { class: "tg-kpi" }, h("b", {}, String(totalAssign)), h("span", {}, "Tổng bài đã giao"))));

    // Danh sách Giáo viên đang dùng dạng thẻ ngang gọn gàng + tìm kiếm & lọc nhanh
    const list = h("div", { class: "panel", style: "margin-top:16px" });
    const qIn = h("input", { type: "search", placeholder: "Tìm tên, email hoặc tên lớp…", style: "flex:1 1 220px;min-width:180px" });
    const stSel = h("select", { style: "max-width:180px" },
      h("option", { value: "all" }, "Mọi trạng thái"),
      h("option", { value: "active" }, "Đang hoạt động"),
      h("option", { value: "has_cls" }, "Đã tạo lớp"),
      h("option", { value: "no_cls" }, "Chưa có lớp"),
      h("option", { value: "locked" }, "Đang khoá"));
    const cenFilt = adm && cens.length > 1
      ? h("select", { style: "max-width:200px" }, h("option", { value: "" }, "Mọi trung tâm"), cens.map((c) => h("option", { value: String(c.id) }, c.name)))
      : null;
    const headCount = h("h3", { style: "margin:0" }, "Giáo viên đang dùng (" + d.teachers.length + ")");
    list.append(
      h("div", { class: "tg-bar" }, headCount, h("div", { class: "tg-filt" }, qIn, stSel, cenFilt)),
    );
    const cardsBox = h("div", { class: "tg-list" });
    list.append(cardsBox);

    const drawTeachers = () => {
      cardsBox.innerHTML = "";
      const q = String(qIn.value || "").trim().toLowerCase();
      const st = stSel.value;
      const cf = cenFilt ? cenFilt.value : "";
      const rows = d.teachers.filter((t) => {
        if (st === "active" && !t.active) return false;
        if (st === "locked" && t.active) return false;
        if (st === "has_cls" && !(t.classes && t.classes.length)) return false;
        if (st === "no_cls" && t.classes && t.classes.length) return false;
        if (cf && String(t.center_id || "") !== cf) return false;
        if (q) {
          const hay = [t.name, t.title, t.email, t.center, ...(t.classes || []).map((c) => c.name)].filter(Boolean).join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      headCount.textContent = "Giáo viên đang dùng (" + rows.length + (rows.length !== d.teachers.length ? "/" + d.teachers.length : "") + ")";
      if (!rows.length) {
        cardsBox.append(h("div", { class: "empty" }, "Không tìm thấy giáo viên nào khớp bộ lọc."));
        return;
      }
      rows.forEach((t) => {
        const isOwner = t.center_role === "owner" && t.role !== "admin";
        const clsArr = t.classes || [];
        const stuSum = clsArr.reduce((a, c) => a + (+c.n || 0), 0);
        const ini = (String(t.name || t.email || "?").trim().split(/\s+/).pop() || "?").charAt(0).toUpperCase();
        const roleBadge = t.role === "admin"
          ? h("span", { class: "pill ok" }, "Quản trị")
          : isOwner ? h("span", { class: "pill warn" }, "Chủ trung tâm") : null;
        const lockBadge = !t.active ? h("span", { class: "pill" }, "Đang khoá") : null;

        const clsChips = clsArr.length
          ? h("div", { class: "tg-chips" }, clsArr.map((c) => h("span", { class: "tg-chip" }, c.name, h("em", {}, c.n + " HS"))))
          : h("div", { class: "sub", style: "font-size:12.5px;margin-top:8px" }, "Chưa tạo lớp nào");

        const actions = t.me || t.role === "admin" ? null : h("div", { class: "tg-acts" },
          h("button", { type: "button", class: "btn ghost sm", onclick: () => {
            const nm = h("input", { value: t.name || "" }), tt = h("input", { value: t.title || "" });
            const close = KT.modal([h("h3", {}, "Sửa thông tin giáo viên"), h("label", {}, "Họ tên"), nm, h("label", {}, "Học sinh gọi là"), tt,
              h("div", { style: "display:flex;gap:8px;margin-top:16px" }, h("button", { class: "btn", onclick: () => { close(); act(t.id, "edit", "Đã lưu", { p_name: nm.value, p_title: tt.value }); } }, "Lưu"),
                h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"))]);
          } }, "Sửa"),
          adm ? h("button", { type: "button", class: "btn ghost sm", onclick: () => act(t.id, "owner", isOwner ? "Đã bỏ quyền chủ trung tâm" : "Đã đặt làm chủ trung tâm", { p_owner: !isOwner }) }, isOwner ? "Bỏ chủ TT" : "Đặt chủ TT") : null,
          adm && cens.length > 1 ? h("button", { type: "button", class: "btn ghost sm", onclick: () => {
            const cs = cenSel(t.center_id, "mvCen");
            const close = KT.modal([h("h3", {}, "Chuyển " + (t.name || t.email) + " sang trung tâm khác"),
              h("p", { class: "sub" }, "Giáo viên sẽ làm việc với lớp, học sinh của trung tâm mới. Lớp thầy cô đã tạo vẫn ở trung tâm cũ."),
              h("label", { for: "mvCen" }, "Trung tâm"), cs,
              h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"), h("button", { class: "btn", onclick: () => { close(); act(t.id, "move", "Đã chuyển trung tâm", { p_center: +cs.value }); } }, "Chuyển"))]);
          } }, "Chuyển TT") : null,
          t.active ? h("button", { type: "button", class: "btn ghost sm", onclick: () => KT.confirm("Khoá tài khoản?", "<b>" + esc(t.name || t.email) + "</b> sẽ không vào được trang giáo viên. Lớp và học sinh vẫn giữ nguyên, học sinh vẫn học bình thường.", "Khoá", () => act(t.id, "lock", "Đã khoá")) }, "Khoá")
            : h("button", { type: "button", class: "btn sm", onclick: () => act(t.id, "unlock", "Đã mở khoá") }, "Mở khoá"));

        cardsBox.append(h("article", { class: "tg-card" + (t.active ? "" : " off") },
          h("div", { class: "tg-top" },
            h("div", { class: "tg-who" },
              h("span", { class: "tg-av" }, ini),
              h("div", { class: "tg-id" },
                h("div", { class: "tg-name" }, h("b", {}, t.name || t.email), t.title ? h("span", { class: "tg-tt" }, "(" + t.title + ")") : null, roleBadge, lockBadge),
                h("div", { class: "tg-meta" },
                  h("span", {}, t.email || "–"),
                  adm && t.center ? h("span", {}, "· " + t.center) : null,
                  h("span", {}, "· Giao gần nhất: " + (t.last ? KT.dt(t.last) : "chưa giao"))))),
            h("div", { class: "tg-right" },
              h("div", { class: "tg-nums" },
                h("span", {}, h("b", {}, String(clsArr.length)), " lớp"),
                h("span", {}, h("b", {}, String(stuSum)), " HS"),
                h("span", {}, h("b", {}, String(t.n_assign || 0)), " bài giao")),
              actions)),
          clsChips));
      });
    };
    qIn.addEventListener("input", drawTeachers);
    stSel.addEventListener("change", drawTeachers);
    if (cenFilt) cenFilt.addEventListener("change", drawTeachers);
    drawTeachers();
    el.append(list);
  }

  /* ================================================================ QUẢN LÍ ĐỀ THI & ĐĂNG FILE .TEX (chỉ quản trị) */
  const PAPER_KINDS = {
    GHK1: "Giữa kì 1", CHK1: "Cuối kì 1", GHK2: "Giữa kì 2", CHK2: "Cuối kì 2",
    TS6: "Tuyển sinh lớp 6", TS10: "Tuyển sinh lớp 10", TNTHPT: "Thi thử TN THPT",
    DGNL: "Đánh giá năng lực", HSG: "Học sinh giỏi", CASIO: "Giải toán Casio (MTCT)", BAI: "Theo bài", KHAC: "Đề khác",
  };
  const PAPER_ORDER = ["CHK1", "GHK1", "CHK2", "GHK2", "TS6", "TS10", "TNTHPT", "DGNL", "HSG", "CASIO", "BAI", "KHAC"];
  const SCOPE_MAP = { "": "Đề thường / cấp trường", PROVINCE: "Đề chung Sở GD&ĐT", STRUCT: "Cấu trúc / Tham khảo Sở GD" };
  let pmMode = "list"; const pmState = { g: "", kind: "", status: "all", q: "", tag: "", province: "", offset: 0 };

  async function tabPapers(el) {
    const presets = (window.KHTexImport && window.KHTexImport.HOT_PRESETS) || [
      "Cấu trúc TP.HCM", "Cấu trúc Hà Nội", "Đề Sở GD", "ĐGNL ĐHQG TP.HCM",
      "ĐGNL ĐHQG Hà Nội", "ĐGTD Bách Khoa", "Tuyển sinh lớp 10", "Tuyển sinh lớp 6", "Chuyên Toán",
    ];
    const provincesList = (window.KHTexImport && window.KHTexImport.PROVINCES) || [
      "TP. Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "Hải Phòng", "Cần Thơ", "Huế",
      "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Đắk Lắk", "Điện Biên",
      "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Tĩnh", "Hưng Yên", "Khánh Hoà",
      "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình",
      "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh",
      "Thái Nguyên", "Thanh Hoá", "Tuyên Quang", "Vĩnh Long",
    ];
    const modeBar = h("div", { class: "pm-tabs" },
      h("button", { type: "button", class: "pm-tab" + (pmMode === "list" ? " on" : ""), onclick: () => { pmMode = "list"; el.innerHTML = ""; tabPapers(el); } }, "Kho đề trên web"),
      h("button", { type: "button", class: "pm-tab" + (pmMode === "upload" ? " on" : ""), onclick: () => { pmMode = "upload"; el.innerHTML = ""; tabPapers(el); } }, "+ Đăng đề mới (.tex)"));
    el.append(modeBar);

    const bodyHost = h("div", {});
    el.append(bodyHost);

    /* ---------- CHẾ ĐỘ 1: QUẢN LÍ DANH SÁCH ĐỀ ---------- */
    if (pmMode === "list") {
      const sumHost = h("div", { class: "pm-stats" });
      const filterHost = h("div", { class: "pm-filters panel" });
      const bulkHost = h("div", { class: "pm-bulk hidden" });
      const tblHost = h("div", {});
      bodyHost.append(sumHost, filterHost, bulkHost, tblHost);

      const qIn = h("input", { type: "search", placeholder: "Tìm tên đề, trường, chủ đề hot, file .tex…", value: pmState.q, style: "min-width:220px;flex:1" });
      const gSel = h("select", { "aria-label": "Khối lớp" },
        h("option", { value: "" }, "Mọi khối (1–12)"),
        ...KT.GRADES.map((g) => h("option", { value: String(g), selected: String(pmState.g) === String(g) }, "Toán " + g)));
      const kSel = h("select", { "aria-label": "Loại đề" },
        h("option", { value: "" }, "Mọi loại đề"),
        ...PAPER_ORDER.map((k) => h("option", { value: k, selected: pmState.kind === k }, PAPER_KINDS[k])));
      const tSel = h("select", { "aria-label": "Chủ đề hot" }, h("option", { value: "" }, "Mọi chủ đề hot"));
      const pSel = h("select", { "aria-label": "Tỉnh / Thành phố" }, h("option", { value: "" }, "Mọi Tỉnh / TP"));
      filterHost.append(h("div", { class: "pm-frow" }, qIn, gSel, kSel, pSel, tSel));

      let selected = new Set();
      let curItems = [];
      let allKnownTags = [...presets];
      let searchTm = 0;

      const openEditModal = (p) => {
        const titleIn = h("input", { type: "text", value: p.title || "", maxlength: 200 });
        const egSel = h("select", {}, ...KT.GRADES.map((g) => h("option", { value: String(g), selected: +p.g === g }, "Toán " + g)));
        const ekSel = h("select", {}, ...PAPER_ORDER.map((k) => h("option", { value: k, selected: p.kind === k }, PAPER_KINDS[k])));
        const minIn = h("input", { type: "number", min: 5, max: 240, value: String(p.minutes || 90) });
        const prIn = h("input", { type: "number", min: 2, max: 500, placeholder: "Bỏ trống = miễn phí", value: p.price ? String(p.price) : "" });
        const provDl = h("datalist", { id: "pmEditProvList" }, ...provincesList.map((pv) => h("option", { value: pv })));
        const provIn = h("input", { type: "text", list: "pmEditProvList", placeholder: "VD: TP. Hồ Chí Minh, Hà Nội…", value: p.province || "", maxlength: 60 });
        const scSel = h("select", {},
          ...Object.entries(SCOPE_MAP).map(([k, lbl]) => h("option", { value: k, selected: (p.scope || "") === k }, lbl)));
        const actIn = h("input", { type: "checkbox", checked: !!p.active });
        let curTags = Array.isArray(p.tags) ? [...p.tags] : [];
        const tagBox = h("div", { class: "pm-tagpick" });
        const customIn = h("input", { type: "text", placeholder: "Nhập chủ đề mới (VD: Cấu trúc Đà Nẵng) rồi bấm Thêm", maxlength: 60 });

        const drawTags = () => {
          tagBox.innerHTML = "";
          const pool = [...new Set([...allKnownTags, ...curTags])];
          pool.forEach((tg) => {
            const on = curTags.includes(tg);
            tagBox.append(h("button", {
              type: "button", class: "pm-tchip" + (on ? " on" : ""),
              onclick: () => { curTags = on ? curTags.filter((x) => x !== tg) : [...curTags, tg]; drawTags(); },
            }, (on ? "✓ " : "+ ") + tg));
          });
        };
        drawTags();

        const addCustom = () => {
          const v = customIn.value.trim().slice(0, 60);
          if (!v) return;
          if (!curTags.includes(v)) curTags.push(v);
          if (!allKnownTags.includes(v)) allKnownTags.push(v);
          customIn.value = "";
          drawTags();
        };
        customIn.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } });

        const saveBtn = h("button", {
          type: "button", class: "btn",
          onclick: async () => {
            saveBtn.disabled = true;
            try {
              const prVal = prIn.value.trim() ? parseInt(prIn.value, 10) : null;
              const r = await T("t_paper_update", {
                p_id: p.id, p_title: titleIn.value, p_g: +egSel.value, p_kind: ekSel.value,
                p_minutes: parseInt(minIn.value, 10) || 90, p_price: prVal, p_active: actIn.checked, p_tags: curTags,
                p_province: provIn.value.trim(), p_scope: scSel.value,
              });
              if (r && r.error) { KT.toast(r.error, "bad"); saveBtn.disabled = false; return; }
              KT.toast("Đã lưu thông tin đề thi", "ok");
              close(); loadList();
            } catch (ex) { fail(ex); saveBtn.disabled = false; }
          },
        }, "Lưu thay đổi");

        const close = KT.modal([
          h("h3", {}, "Chỉnh sửa đề thi"),
          h("div", { class: "sub", style: "margin-bottom:12px" }, "Mã đề: " + p.id + (p.src ? " · Nguồn: " + p.src : "")),
          h("div", { class: "form" },
            h("div", { class: "full" }, h("label", {}, "Tiêu đề đề thi"), titleIn),
            h("div", {}, h("label", {}, "Khối lớp"), egSel),
            h("div", {}, h("label", {}, "Loại đề"), ekSel),
            h("div", {}, h("label", {}, "Thời gian (phút)"), minIn),
            h("div", {}, h("label", {}, "Điểm đặc biệt (bỏ trống = miễn phí)"), prIn),
            h("div", {}, h("label", {}, "Tỉnh / Thành phố"), provDl, provIn),
            h("div", {}, h("label", {}, "Phạm vi ra đề"), scSel),
            h("label", { class: "chk full" }, actIn, "Hiển thị công khai trên trang web"),
            h("div", { class: "full" },
              h("label", {}, "Chủ đề hot / Nhãn tỉnh thành"),
              tagBox,
              h("div", { style: "display:flex;gap:8px;margin-top:8px" },
                customIn,
                h("button", { type: "button", class: "btn ghost sm", onclick: addCustom }, "Thêm chủ đề")))),
          h("div", { class: "acts" }, saveBtn, h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Huỷ")),
        ], { wide: true });
      };

      const drawBulk = () => {
        const n = selected.size;
        bulkHost.classList.toggle("hidden", !n);
        if (!n) return;
        const bkKind = h("select", { style: "max-width:170px" },
          h("option", { value: "" }, "Đổi loại đề…"),
          ...PAPER_ORDER.map((k) => h("option", { value: k }, PAPER_KINDS[k])));
        const bkTag = h("input", { type: "text", list: "pmHotList", placeholder: "Gắn chủ đề hot…", style: "max-width:170px" });
        const dl = h("datalist", { id: "pmHotList" }, ...[...new Set(allKnownTags)].map((t) => h("option", { value: t })));
        const bkProv = h("input", { type: "text", list: "pmBulkProvList", placeholder: "Gắn Tỉnh / TP…", style: "max-width:165px" });
        const dlProv = h("datalist", { id: "pmBulkProvList" }, ...provincesList.map((pv) => h("option", { value: pv })));
        const bkScope = h("select", { style: "max-width:175px" },
          h("option", { value: "__none__" }, "Phạm vi đề…"),
          ...Object.entries(SCOPE_MAP).map(([k, lbl]) => h("option", { value: k }, lbl)));

        const runBulk = async (action, val, label) => {
          try {
            const r = await T("t_papers_bulk", { p_ids: [...selected], p_action: action, p_val: val });
            if (r && r.error) return KT.toast(r.error, "bad");
            KT.toast(label + " (" + (r.n || selected.size) + " đề)", "ok");
            selected.clear(); loadList();
          } catch (ex) { fail(ex); }
        };

        bulkHost.innerHTML = "";
        bulkHost.append(
          h("b", {}, "Đã chọn " + n + " đề:"),
          h("button", { type: "button", class: "btn sm", onclick: () => runBulk("activate", null, "Đã bật hiển thị") }, "Bật hiển thị"),
          h("button", { type: "button", class: "btn ghost sm", onclick: () => runBulk("deactivate", null, "Đã ẩn") }, "Ẩn đề"),
          bkKind,
          h("button", { type: "button", class: "btn ghost sm", onclick: () => { if (!bkKind.value) return KT.toast("Chọn loại đề trước.", "bad"); runBulk("set_kind", bkKind.value, "Đã đổi loại đề"); } }, "Đổi loại"),
          dlProv, bkProv,
          h("button", { type: "button", class: "btn ghost sm", onclick: () => { if (!bkProv.value.trim()) return KT.toast("Chọn hoặc nhập Tỉnh/TP cần gắn.", "bad"); runBulk("set_province", bkProv.value.trim(), "Đã gắn Tỉnh/TP"); } }, "Gắn Tỉnh/TP"),
          bkScope,
          h("button", { type: "button", class: "btn ghost sm", onclick: () => { if (bkScope.value === "__none__") return KT.toast("Chọn phạm vi ra đề trước.", "bad"); runBulk("set_scope", bkScope.value, "Đã đặt phạm vi"); } }, "Đặt phạm vi"),
          dl, bkTag,
          h("button", { type: "button", class: "btn ghost sm", onclick: () => { if (!bkTag.value.trim()) return KT.toast("Nhập chủ đề hot cần gắn.", "bad"); runBulk("add_tag", bkTag.value.trim(), "Đã gắn chủ đề"); } }, "Gắn chủ đề"),
          h("button", { type: "button", class: "btn ghost sm", style: "color:var(--bad)", onclick: () => KT.confirm("Xoá " + n + " đề đã chọn?", "Các đề này sẽ bị xoá vĩnh viễn khỏi danh sách đề thi (câu hỏi trong ngân hàng vẫn giữ nguyên).", () => runBulk("delete", null, "Đã xoá")) }, "Xoá"));
      };

      const loadList = async () => {
        tblHost.innerHTML = "";
        tblHost.append(h("div", { class: "loading" }, "Đang tải danh sách đề thi…"));
        let d;
        try {
          d = await T("t_admin_papers", {
            p_grade: pmState.g ? +pmState.g : null,
            p_kind: pmState.kind || null,
            p_status: pmState.status || "all",
            p_q: pmState.q || null,
            p_tag: pmState.tag || null,
            p_province: pmState.province || null,
            p_limit: 50,
            p_offset: pmState.offset || 0,
          });
        } catch (ex) { fail(ex); tblHost.innerHTML = ""; return; }

        const s = d.summary || {};
        allKnownTags = [...new Set([...presets, ...(d.tags || [])])];
        const prevTag = pmState.tag;
        tSel.innerHTML = "";
        tSel.append(h("option", { value: "" }, "Mọi chủ đề hot (" + (d.tags || []).length + ")"),
          ...(d.tags || []).map((tg) => h("option", { value: tg, selected: tg === prevTag }, tg)));
        const prevProv = pmState.province;
        pSel.innerHTML = "";
        pSel.append(h("option", { value: "" }, "Mọi Tỉnh / TP (" + (d.provinces || []).length + ")"),
          ...(d.provinces || []).map((pv) => h("option", { value: pv, selected: pv === prevProv }, pv)));

        const stCards = [
          ["all", "Tất cả đề", s.total || 0, ""],
          ["live", "Đang hiện trên web", s.live || 0, "ok"],
          ["hidden", "Đang ẩn (active=false)", s.hidden || 0, "warn"],
          ["incomplete", "Đề thiếu câu", s.incomplete || 0, "bad"],
          ["junk", "File LocCauHoiID", s.junk || 0, ""],
        ];
        sumHost.innerHTML = "";
        stCards.forEach(([k, label, num, tone]) => {
          sumHost.append(h("button", {
            type: "button",
            class: "pm-stat" + (pmState.status === k ? " on" : "") + (tone ? " " + tone : ""),
            onclick: () => { pmState.status = k; pmState.offset = 0; selected.clear(); loadList(); },
          }, h("b", {}, KT.num(num)), h("span", {}, label)));
        });

        curItems = d.items || [];
        selected = new Set([...selected].filter((id) => curItems.some((x) => x.id === id)));
        drawBulk();
        tblHost.innerHTML = "";

        if (!curItems.length) {
          tblHost.append(h("div", { class: "panel empty" }, "Không tìm thấy đề nào khớp với bộ lọc hiện tại."));
          return;
        }

        const allChk = h("input", {
          type: "checkbox",
          checked: curItems.length > 0 && curItems.every((x) => selected.has(x.id)),
          onchange: () => {
            if (allChk.checked) curItems.forEach((x) => selected.add(x.id));
            else curItems.forEach((x) => selected.delete(x.id));
            drawBulk();
            tblHost.querySelectorAll("input[data-pid]").forEach((cb) => (cb.checked = allChk.checked));
          },
        });

        const tb = h("table", { class: "tbl" }, h("thead", {}, h("tr", {},
          h("th", { style: "width:34px" }, allChk),
          h("th", {}, "Tên đề & Chủ đề hot"),
          h("th", {}, "Khối / Loại"),
          h("th", { class: "num" }, "Số câu"),
          h("th", { class: "num" }, "Lượt thi"),
          h("th", {}, "Trạng thái"),
          h("th", {}, "Thao tác"))));
        const tbody = h("tbody");

        curItems.forEach((p) => {
          const cb = h("input", {
            type: "checkbox", "data-pid": p.id, checked: selected.has(p.id),
            onchange: () => { if (cb.checked) selected.add(p.id); else selected.delete(p.id); drawBulk(); },
          });
          const c = p.counts || {};
          const parts = [c.MC ? c.MC + " MC" : "", c.TF ? c.TF + " ĐS" : "", c.SA ? c.SA + " TLN" : "", c.TL ? c.TL + " TL" : ""].filter(Boolean).join(" · ");
          const missing = p.n_src > 0 && p.n < p.n_src;
          const isLive = p.active && !/^LocCauHoiID/i.test(p.title || "");
          const badges = [];
          if (p.province) badges.push(h("span", { class: "pill", style: "background:color-mix(in srgb,var(--chart-blue) 14%,var(--surface));color:color-mix(in srgb,var(--chart-blue) var(--ac-text-mix),var(--ink));font-size:11.5px" }, p.province));
          if (p.scope === "PROVINCE") badges.push(h("span", { class: "pill warn", style: "font-size:11.5px" }, "Đề chung Sở GD"));
          else if (p.scope === "STRUCT") badges.push(h("span", { class: "pill", style: "background:var(--warn-soft);color:var(--warn);font-size:11.5px" }, "Cấu trúc Sở GD"));
          (p.tags || []).forEach((tg) => badges.push(h("span", { class: "pm-tag" }, tg)));
          const tagsEl = badges.length ? h("div", { class: "pm-tags" }, ...badges) : null;

          tbody.append(h("tr", { class: p.active ? "" : "muted" },
            h("td", {}, cb),
            h("td", { class: "pm-ttl" },
              h("b", {}, p.title),
              p.price > 1 ? h("span", { class: "pill warn", style: "margin-left:8px;font-size:11px" }, p.price + "đ") : null,
              tagsEl,
              h("div", { class: "sub", style: "font-size:12px" },
                p.minutes + " phút" + (p.src ? " · " + p.src : ""),
                isLive ? " · " : null,
                isLive ? h("a", { href: "/de/" + p.id, target: "_blank", rel: "noopener" }, "Xem trên web ↗") : null)),
            h("td", {},
              h("span", { class: "pill" }, "Toán " + p.g),
              h("div", { class: "sub", style: "font-size:12px;margin-top:4px" }, PAPER_KINDS[p.kind] || p.kind)),
            h("td", { class: "num" },
              h("b", {}, String(p.n || 0)),
              missing ? h("div", { style: "color:var(--bad);font-size:11.5px;font-weight:700" }, "Thiếu " + (p.n_src - p.n)) : null,
              parts ? h("div", { class: "sub", style: "font-size:11.5px" }, parts) : null),
            h("td", { class: "num" }, String(p.tries || 0)),
            h("td", {}, p.active ? h("span", { class: "pill ok" }, "Đang hiện") : h("span", { class: "pill" }, "Đang ẩn")),
            h("td", { style: "white-space:nowrap" },
              h("button", { type: "button", class: "btn ghost sm", onclick: () => openEditModal(p) }, "Sửa"),
              " ",
              h("button", {
                type: "button", class: "btn ghost sm",
                onclick: async () => {
                  try {
                    const r = await T("t_papers_bulk", { p_ids: [p.id], p_action: p.active ? "deactivate" : "activate" });
                    if (r && r.error) return KT.toast(r.error, "bad");
                    KT.toast(p.active ? "Đã ẩn đề" : "Đã bật hiển thị đề", "ok");
                    loadList();
                  } catch (ex) { fail(ex); }
                },
              }, p.active ? "Ẩn" : "Bật"))));
        });
        tb.append(tbody);

        const total = d.total || 0;
        const pageNo = Math.floor((pmState.offset || 0) / 50) + 1;
        const totalPages = Math.max(1, Math.ceil(total / 50));
        const pager = h("div", { class: "pm-pager" },
          h("span", { class: "sub" }, "Hiển thị " + ((pmState.offset || 0) + 1) + "–" + Math.min((pmState.offset || 0) + curItems.length, total) + " / " + KT.num(total) + " đề"),
          h("div", { style: "display:flex;gap:8px;align-items:center" },
            h("button", { type: "button", class: "btn ghost sm", disabled: pageNo <= 1, onclick: () => { pmState.offset = Math.max(0, (pmState.offset || 0) - 50); loadList(); } }, "‹ Trước"),
            h("span", { style: "font-weight:700;font-size:13.5px" }, "Trang " + pageNo + " / " + totalPages),
            h("button", { type: "button", class: "btn ghost sm", disabled: pageNo >= totalPages, onclick: () => { pmState.offset = (pmState.offset || 0) + 50; loadList(); } }, "Sau ›")));

        tblHost.append(h("div", { class: "tbl-wrap" }, tb), pager);
      };

      qIn.addEventListener("input", () => {
        clearTimeout(searchTm);
        searchTm = setTimeout(() => { pmState.q = qIn.value.trim(); pmState.offset = 0; loadList(); }, 320);
      });
      gSel.onchange = () => { pmState.g = gSel.value; pmState.offset = 0; loadList(); };
      kSel.onchange = () => { pmState.kind = kSel.value; pmState.offset = 0; loadList(); };
      pSel.onchange = () => { pmState.province = pSel.value; pmState.offset = 0; loadList(); };
      tSel.onchange = () => { pmState.tag = tSel.value; pmState.offset = 0; loadList(); };
      loadList();
      return;
    }

    /* ---------- CHẾ ĐỘ 2: KÉO THẢ FILE .TEX ĐĂNG ĐỀ TRỰC TIẾP ---------- */
    if (!window.KHTexImport) {
      bodyHost.append(h("div", { class: "panel note bad" }, "Chưa tải được bộ đọc file .tex (tex-import.js). Thầy tải lại trang (Ctrl+F5) nhé."));
      return;
    }
    let queue = [];
    const fileIn = h("input", { type: "file", accept: ".tex", multiple: true, style: "display:none" });
    const dropZone = h("div", { class: "pm-drop", role: "button", tabindex: 0 },
      h("b", {}, "Kéo thả 1 hoặc nhiều file đề .tex vào đây (hoặc bấm để chọn file)"),
      h("span", {}, "Hỗ trợ đầy đủ cả trắc nghiệm (\\begin{ex}: \\choice, \\choiceTF, \\shortans) và tự luận (\\begin{bt}...\\end{bt}, \\loigiai). Tự nhận diện tiêu đề, Khối, Loại đề & Chủ đề hot!"),
      fileIn);
    const listHost = h("div", { class: "pm-queue" });
    const actBar = h("div", { class: "pm-upbar hidden" });
    const prog = h("div", { class: "progress hidden" }, h("i", {}));
    const msg = h("p", { class: "sub" });

    bodyHost.append(h("div", { class: "panel" },
      h("h3", {}, "Đăng đề thi mới trực tiếp từ file LaTeX (.tex)"),
      dropZone, actBar, prog, msg, listHost));

    const previewParsed = (item) => {
      const box = h("div", {},
        h("h3", {}, item.title),
        h("p", { class: "sub" }, "Toán " + item.g + " · " + (PAPER_KINDS[item.kind] || item.kind) + " · " + item.items.length + " câu"));
      const wrap = h("div", {});
      item.items.slice(0, 60).forEach((q, idx) => {
        const keyTxt = q.t === "MC" ? "Đáp án: " + ["A", "B", "C", "D"][q.k]
          : (q.t === "TF" ? "Đáp án: " + q.k.map((b, i) => "abcd"[i] + ":" + (b ? "Đ" : "S")).join(" ")
          : (q.t === "SA" ? "Đáp số: " + q.k : "Tự luận"));
        wrap.append(h("div", { class: "prev-q" },
          h("div", { class: "bk-meta" }, h("b", {}, "Câu " + (idx + 1)), h("span", { class: "lvl" }, q.t), h("span", { style: "color:var(--ok);font-weight:700" }, keyTxt), q.hasFig ? h("span", { class: "pill warn" }, "Có TikZ/ảnh") : null),
          h("div", { class: "qmini", html: q.q }),
          q.o && q.o.length ? h("ol", { class: "prev-o", type: q.t === "MC" ? "A" : "a" }, q.o.map((o) => h("li", { html: o }))) : null,
          q.s ? h("div", { class: "sub", style: "margin-top:8px;border-top:1px dashed var(--line);padding-top:8px", html: "<b>Lời giải:</b> " + q.s }) : null));
      });
      box.append(wrap);
      const close = KT.modal([box, h("div", { class: "acts" }, h("button", { type: "button", class: "btn", onclick: () => close() }, "Đóng"))], { wide: true });
      KT.typeset(wrap, {});
    };

    const drawQueue = () => {
      listHost.innerHTML = "";
      actBar.classList.toggle("hidden", !queue.length);
      if (!queue.length) return;

      const totalQ = queue.reduce((s, x) => s + x.items.length, 0);
      actBar.innerHTML = "";
      const pubBtn = h("button", {
        type: "button", class: "btn",
        onclick: async () => {
          const valid = queue.filter((x) => x.items.length > 0);
          if (!valid.length) return KT.toast("Không có đề nào có câu hỏi hợp lệ.", "bad");
          pubBtn.disabled = true;
          prog.classList.remove("hidden");
          try {
            const allQ = [];
            valid.forEach((p) => {
              p.items.forEach((q) => allQ.push({
                id: q.id, g: +p.g, l: q.l || 1, lv: q.lv || "TH", lg: !!q.s,
                t: q.t, q: q.q, o: q.o, s: q.s || "", src: p.src, tag: q.tag || null, tags: q.tags || [],
                exam: p.id, sec: null, grp: null, ord: q.ord, k: q.k,
              }));
            });
            const batches = [];
            for (let i = 0; i < allQ.length; i += 150) batches.push(allQ.slice(i, i + 150));
            let step = 0; const steps = batches.length + 1;
            for (const b of batches) {
              await T("t_import_questions", { p_rows: b });
              step++;
              prog.firstChild.style.width = pct(step / steps) + "%";
              msg.textContent = "Đang đẩy câu hỏi: " + step + "/" + batches.length + " gói…";
            }
            const paperRows = valid.map((p) => ({
              id: p.id, title: p.title, g: +p.g, kind: p.kind, src: p.src,
              n_src: p.n_src, minutes: parseInt(p.minutes, 10) || 90,
              price: p.price ? parseInt(p.price, 10) : null,
              tags: p.tags || [],
              province: (p.province || "").trim(),
              scope: p.scope || "",
              items: p.items.map((q) => q.id),
            }));
            await T("t_import_papers", { p_rows: paperRows });
            prog.firstChild.style.width = "100%";
            msg.textContent = "Hoàn tất: đã đăng " + valid.length + " đề (" + allQ.length + " câu hỏi) lên web!";
            KT.toast("Đã đăng " + valid.length + " đề mới lên web!", "ok");
            queue = [];
            drawQueue();
            ov = await T("t_overview");
          } catch (ex) {
            fail(ex);
            msg.textContent = "Lỗi khi đăng đề: " + ex.message;
          }
          pubBtn.disabled = false;
        },
      }, "Đăng " + queue.length + " đề (" + totalQ + " câu) lên web");

      actBar.append(
        h("b", {}, "Sẵn sàng đăng " + queue.length + " file (" + totalQ + " câu hỏi)"),
        h("div", { style: "display:flex;gap:8px;flex-wrap:wrap" },
          pubBtn,
          h("button", { type: "button", class: "btn ghost sm", onclick: () => { queue = []; drawQueue(); msg.textContent = ""; } }, "Xoá danh sách")));

      listHost.append(h("datalist", { id: "pmUpProvList" }, ...provincesList.map((pv) => h("option", { value: pv }))));
      queue.forEach((item, idx) => {
        const ti = h("input", { type: "text", value: item.title, maxlength: 200, oninput: () => (item.title = ti.value) });
        const gs = h("select", { onchange: () => (item.g = +gs.value) }, ...KT.GRADES.map((g) => h("option", { value: String(g), selected: +item.g === g }, "Toán " + g)));
        const ks = h("select", { onchange: () => (item.kind = ks.value) }, ...PAPER_ORDER.map((k) => h("option", { value: k, selected: item.kind === k }, PAPER_KINDS[k])));
        const pvi = h("input", { type: "text", list: "pmUpProvList", placeholder: "VD: TP. Hồ Chí Minh, Hà Nội…", value: item.province || "", maxlength: 60, oninput: () => (item.province = pvi.value.trim()) });
        const scs = h("select", { onchange: () => (item.scope = scs.value) }, ...Object.entries(SCOPE_MAP).map(([k, lbl]) => h("option", { value: k, selected: (item.scope || "") === k }, lbl)));
        const mi = h("input", { type: "number", min: 5, max: 240, value: String(item.minutes || 90), oninput: () => (item.minutes = +mi.value || 90) });
        const pi = h("input", { type: "number", min: 2, max: 500, placeholder: "Miễn phí", value: item.price ? String(item.price) : "", oninput: () => (item.price = pi.value.trim() ? +pi.value : null) });

        const tagWrap = h("div", { class: "pm-tagpick" });
        const customT = h("input", { type: "text", placeholder: "Thêm chủ đề hot riêng…", maxlength: 60, style: "max-width:220px" });
        const drawItemTags = () => {
          tagWrap.innerHTML = "";
          const pool = [...new Set([...presets, ...item.tags])];
          pool.forEach((tg) => {
            const on = item.tags.includes(tg);
            tagWrap.append(h("button", {
              type: "button", class: "pm-tchip" + (on ? " on" : ""),
              onclick: () => { item.tags = on ? item.tags.filter((x) => x !== tg) : [...item.tags, tg]; drawItemTags(); },
            }, (on ? "✓ " : "+ ") + tg));
          });
        };
        drawItemTags();
        const addItemTag = () => {
          const v = customT.value.trim().slice(0, 60);
          if (!v) return;
          if (!item.tags.includes(v)) item.tags.push(v);
          customT.value = "";
          drawItemTags();
        };
        customT.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addItemTag(); } });

        const warns = [];
        if (!item.items.length) warns.push("Không tìm thấy khối \\begin{ex}...\\end{ex} hay \\begin{bt}...\\end{bt} hợp lệ.");
        if (item.figCount) warns.push(item.figCount + " câu có hình TikZ/ảnh (muốn dựng hình SVG tự động hãy chạy bộ tool máy).");
        if (item.noKeyCount) warns.push(item.noKeyCount + " câu chưa gắn \\True hoặc đáp số.");
        if (item.skipped) warns.push(item.skipped + " khối ex không thuộc dạng MC/ĐS/TLN đã bỏ qua.");

        listHost.append(h("div", { class: "pm-qcard" },
          h("div", { class: "pm-qhead" },
            h("div", {},
              h("b", {}, (idx + 1) + ". " + item.filename),
              h("span", { class: "pill ok", style: "margin-left:8px" }, item.items.length + " câu (" + [item.counts.MC ? item.counts.MC + " MC" : "", item.counts.TF ? item.counts.TF + " ĐS" : "", item.counts.SA ? item.counts.SA + " TLN" : "", item.counts.TL ? item.counts.TL + " TL" : ""].filter(Boolean).join(" · ") + ")")),
            h("div", { style: "display:flex;gap:8px" },
              h("button", { type: "button", class: "btn ghost sm", disabled: !item.items.length, onclick: () => previewParsed(item) }, "Xem trước"),
              h("button", { type: "button", class: "btn ghost sm", onclick: () => { queue.splice(idx, 1); drawQueue(); } }, "Bỏ"))),
          warns.length ? h("div", { class: "note warn", style: "margin:8px 0;padding:8px 12px;font-size:13px" }, warns.join(" • ")) : null,
          h("div", { class: "form", style: "margin-top:8px" },
            h("div", { class: "full" }, h("label", {}, "Tiêu đề đề thi"), ti),
            h("div", {}, h("label", {}, "Khối lớp"), gs),
            h("div", {}, h("label", {}, "Loại đề"), ks),
            h("div", {}, h("label", {}, "Tỉnh / Thành phố"), pvi),
            h("div", {}, h("label", {}, "Phạm vi ra đề"), scs),
            h("div", {}, h("label", {}, "Thời gian (phút)"), mi),
            h("div", {}, h("label", {}, "Điểm đặc biệt"), pi),
            h("div", { class: "full" },
              h("label", {}, "Chủ đề hot (tự nhận diện + bấm chọn thêm)"),
              tagWrap,
              h("div", { style: "display:flex;gap:8px;margin-top:8px" },
                customT,
                h("button", { type: "button", class: "btn ghost sm", onclick: addItemTag }, "Thêm"))))));
      });
    };

    const handleFiles = async (fileList) => {
      const arr = Array.from(fileList || []).filter((f) => /\.tex$/i.test(f.name));
      if (!arr.length) return KT.toast("Vui lòng chọn file .tex.", "bad");
      for (const f of arr) {
        const text = await f.text();
        const parsed = window.KHTexImport.parseTexFile(f.name, text);
        const dup = queue.findIndex((x) => x.filename === f.name);
        if (dup >= 0) queue[dup] = parsed; else queue.push(parsed);
      }
      drawQueue();
    };

    dropZone.addEventListener("click", () => fileIn.click());
    dropZone.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileIn.click(); } });
    dropZone.addEventListener("dragover", (e) => { e.preventDefault(); dropZone.classList.add("over"); });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("over"));
    dropZone.addEventListener("drop", (e) => { e.preventDefault(); dropZone.classList.remove("over"); handleFiles(e.dataTransfer.files); });
    fileIn.addEventListener("change", () => { handleFiles(fileIn.files); fileIn.value = ""; });
  }

  /* ================================================================ BỘ ĐỀ & CHỦ ĐỀ HOT HIỂN THỊ TRÊN WEB (chỉ quản trị) */
  async function tabCollections(el) {
    let list = [];
    try { list = await T("t_collections"); } catch (e) {
      el.append(h("div", { class: "panel note bad" }, "Không tải được danh sách Bộ đề & Chủ đề hot: " + e.message));
      return;
    }
    list = Array.isArray(list) ? list : [];

    const COLORS = [
      ["purple", "Tím chàm", "#5b3fd0"],
      ["gold", "Vàng nổi bật", "#a16207"],
      ["rose", "Hồng ruby", "#be185d"],
      ["teal", "Xanh ngọc", "#0f766e"],
      ["indigo", "Xanh chàm", "#1d4ed8"],
      ["emerald", "Xanh lá", "#047857"],
    ];
    const QUICK_TEMPLATES = [
      { label: "+ Mẫu Tuyển sinh lớp 6", title: "Bộ đề Tuyển sinh vào lớp 6", subtitle: "Tổng hợp đề khảo sát, đánh giá năng lực vào lớp 6 (Trần Đại Nghĩa, Hà Nội – Amsterdam, các trường CLC), có đáp án & tải PDF.", badge: "Tuyển sinh 6", color: "emerald", tag_match: "", filter_province: "", filter_grade: "", filter_kind: "TS6" },
      { label: "+ Mẫu Đề Toán Tiểu học (Lớp 5)", title: "Đề kiểm tra Toán lớp 5 (Tiểu học)", subtitle: "Tuyển tập đề giữa kì, cuối kì và ôn luyện Toán 5 theo chương trình GDPT 2018, có lời giải & tải PDF miễn phí.", badge: "Tiểu học", color: "teal", tag_match: "", filter_province: "", filter_grade: "5", filter_kind: "" },
      { label: "+ Mẫu Đề Sở GD TP.HCM", title: "Đề chung Sở GD&ĐT TP. Hồ Chí Minh", subtitle: "Tuyển tập đề kiểm tra học kì, đề tham khảo theo cấu trúc chung Sở GD&ĐT TP. Hồ Chí Minh, có tải PDF & lời giải.", badge: "Sở GD TP.HCM", color: "purple", tag_match: "", filter_province: "TP. Hồ Chí Minh", filter_grade: "", filter_kind: "" },
      { label: "+ Mẫu Đề Sở GD Hà Nội", title: "Đề chung Sở GD&ĐT Hà Nội", subtitle: "Tổng hợp đề thi học kì và khảo sát chất lượng môn Toán của Sở GD&ĐT Hà Nội, có đáp án & tải PDF miễn phí.", badge: "Sở GD Hà Nội", color: "teal", tag_match: "", filter_province: "Hà Nội", filter_grade: "", filter_kind: "" },
      { label: "+ Mẫu Tuyển sinh lớp 10", title: "Bộ đề Tuyển sinh vào lớp 10", subtitle: "Tổng hợp đề thi chính thức và đề thi thử vào lớp 10 môn Toán các tỉnh thành, có đáp án chi tiết.", badge: "Tuyển sinh 10", color: "gold", tag_match: "", filter_province: "", filter_grade: "9", filter_kind: "TS10" },
      { label: "+ Mẫu Đánh giá năng lực", title: "Thi thử Đánh giá năng lực (ĐGNL)", subtitle: "Bộ đề luyện tư duy Toán học theo cấu trúc ĐHQG TP.HCM, ĐHQG Hà Nội và ĐGTD Bách Khoa.", badge: "ĐGNL 2026", color: "rose", tag_match: "", filter_province: "", filter_grade: "12", filter_kind: "DGNL" },
      { label: "+ Mẫu Đề thi Casio (MTCT)", title: "Bộ đề Giải toán trên máy tính cầm tay (Casio)", subtitle: "Tuyển tập đề thi HSG Giải toán Casio (MTCT) và 8 chuyên đề luyện tập trả lời ngắn có chấm điểm tự động & máy tính fx-580.", badge: "Casio MTCT", color: "teal", tag_match: "", filter_province: "", filter_grade: "", filter_kind: "CASIO" },
      { label: "+ Mẫu Thi thử TN THPT", title: "Bộ đề Thi thử Tốt nghiệp THPT", subtitle: "Tuyển tập đề thi thử tốt nghiệp THPT Toán 12 theo cấu trúc mới (Trắc nghiệm, Đúng/Sai, Trả lời ngắn).", badge: "TN THPT 2026", color: "indigo", tag_match: "", filter_province: "", filter_grade: "12", filter_kind: "TNTHPT" },
    ];
    const slugVi = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);

    const presets = (window.KHTexImport && window.KHTexImport.HOT_PRESETS) || [
      "Cấu trúc TP.HCM", "Cấu trúc Hà Nội", "Đề Sở GD", "ĐGNL ĐHQG TP.HCM",
      "ĐGNL ĐHQG Hà Nội", "ĐGTD Bách Khoa", "Tuyển sinh lớp 10", "Tuyển sinh lớp 6", "Chuyên Toán",
    ];
    const provincesList = (window.KHTexImport && window.KHTexImport.PROVINCES) || [
      "TP. Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "Hải Phòng", "Cần Thơ", "Huế",
      "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Đắk Lắk", "Điện Biên",
      "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Tĩnh", "Hưng Yên", "Khánh Hoà",
      "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình",
      "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh",
      "Thái Nguyên", "Thanh Hoá", "Tuyên Quang", "Vĩnh Long",
    ];

    let editId = null, slugManual = false, curColor = "purple", pinnedIds = []; const pinnedMeta = {};

    const formTitle = h("h3", {}, "Tạo bộ đề / chủ đề hot mới");
    const titleIn = h("input", { type: "text", maxlength: 120, placeholder: "VD: Đề cuối kì 1 Toán 9 cấu trúc TP.HCM" });
    const slugIn = h("input", { type: "text", maxlength: 90, placeholder: "tu-dong-tao-tu-ten-bo-de" });
    const subIn = h("input", { type: "text", maxlength: 260, placeholder: "Mô tả ngắn hấp dẫn hiển thị dưới tên bộ đề trên trang chủ…" });
    const badgeIn = h("input", { type: "text", maxlength: 40, value: "Chủ đề hot", placeholder: "VD: Chủ đề hot, Tuyển sinh 10, ĐGNL…" });
    const tagIn = h("input", { type: "text", list: "hcTagPresets", maxlength: 60, placeholder: "VD: Cấu trúc TP.HCM (tự gom đề có gắn nhãn này)" });
    const tagDatalist = h("datalist", { id: "hcTagPresets" }, ...presets.map((t) => h("option", { value: t })));
    const provIn = h("input", { type: "text", list: "hcProvPresets", maxlength: 60, placeholder: "VD: TP. Hồ Chí Minh, Hà Nội… (tự gom đề theo tỉnh)" });
    const provDatalist = h("datalist", { id: "hcProvPresets" }, ...provincesList.map((pv) => h("option", { value: pv })));
    const gradeSel = h("select", {},
      h("option", { value: "" }, "Mọi khối lớp"),
      ...KT.GRADES.map((g) => h("option", { value: String(g) }, "Toán " + g)));
    const kindSel = h("select", {},
      h("option", { value: "" }, "Mọi loại đề"),
      ...PAPER_ORDER.map((k) => h("option", { value: k }, PAPER_KINDS[k])));
    const sortIn = h("input", { type: "number", value: "0", min: -99, max: 999 });
    const homeChk = h("input", { type: "checkbox", checked: true });
    const actChk = h("input", { type: "checkbox", checked: true });

    titleIn.addEventListener("input", () => { if (!slugManual) slugIn.value = slugVi(titleIn.value); });
    slugIn.addEventListener("input", () => { slugManual = !!slugIn.value.trim(); });

    const colorWrap = h("div", { class: "hc-colors" });
    const drawColors = () => {
      colorWrap.innerHTML = "";
      COLORS.forEach(([k, lbl, hex]) => {
        colorWrap.append(h("button", {
          type: "button", class: "hc-cbtn" + (curColor === k ? " on" : ""), title: lbl,
          onclick: () => { curColor = k; drawColors(); },
        }, h("i", { style: "background:" + hex }), h("span", {}, lbl)));
      });
    };
    drawColors();

    // Chọn & ghim từng đề thủ công
    const pSearch = h("input", { type: "search", placeholder: "Tìm đề trong kho để ghim vào bộ đề (gõ tên trường, mã đề…)" });
    const pRes = h("div", { class: "hc-pres" });
    const pPinned = h("div", { class: "hc-pinned" });

    const drawPinned = () => {
      pPinned.innerHTML = "";
      if (!pinnedIds.length) {
        pPinned.append(h("div", { class: "sub", style: "font-size:13px" }, "Chưa ghim đề thủ công nào (bộ đề vẫn tự động gom theo Nhãn / Khối / Loại ở trên)."));
        return;
      }
      pinnedIds.forEach((pid, idx) => {
        const info = pinnedMeta[pid];
        const txt = info ? (info.title + " (Toán " + info.g + " · " + (info.n || 0) + " câu)") : ("Mã đề: " + pid);
        pPinned.append(h("div", { class: "hc-pitem" },
          h("span", {}, h("b", {}, (idx + 1) + ". "), txt),
          h("div", { style: "display:flex;gap:4px;flex:none" },
            h("button", { type: "button", class: "btn ghost sm", disabled: idx === 0, onclick: () => { [pinnedIds[idx - 1], pinnedIds[idx]] = [pinnedIds[idx], pinnedIds[idx - 1]]; drawPinned(); } }, "↑"),
            h("button", { type: "button", class: "btn ghost sm", disabled: idx === pinnedIds.length - 1, onclick: () => { [pinnedIds[idx + 1], pinnedIds[idx]] = [pinnedIds[idx], pinnedIds[idx + 1]]; drawPinned(); } }, "↓"),
            h("button", { type: "button", class: "btn ghost sm", onclick: () => { pinnedIds = pinnedIds.filter((x) => x !== pid); drawPinned(); } }, "✕"))));
      });
    };
    drawPinned();

    let pTm = 0;
    const searchPapers = () => {
      clearTimeout(pTm);
      pTm = setTimeout(async () => {
        const q = pSearch.value.trim();
        if (q.length < 2) { pRes.innerHTML = ""; return; }
        pRes.innerHTML = '<div class="sub" style="padding:8px">Đang tìm đề…</div>';
        try {
          const d = await T("t_admin_papers", { p_q: q, p_status: "live", p_limit: 12, p_offset: 0 });
          const items = d.items || [];
          pRes.innerHTML = "";
          if (!items.length) { pRes.append(h("div", { class: "sub", style: "padding:8px" }, "Không thấy đề nào khớp.")); return; }
          items.forEach((it) => {
            pinnedMeta[it.id] = it;
            const added = pinnedIds.includes(it.id);
            pRes.append(h("div", { class: "hc-prow" },
              h("span", {}, h("b", {}, it.title), h("small", { class: "sub", style: "display:block" }, "Toán " + it.g + " · " + (PAPER_KINDS[it.kind] || it.kind) + " · " + (it.n || 0) + " câu")),
              h("button", {
                type: "button", class: added ? "btn ghost sm" : "btn sm", disabled: added,
                onclick: () => { if (!pinnedIds.includes(it.id)) { pinnedIds.push(it.id); drawPinned(); searchPapers(); } },
              }, added ? "Đã ghim" : "+ Ghim")));
          });
        } catch (ex) { pRes.innerHTML = ""; }
      }, 280);
    };
    pSearch.addEventListener("input", searchPapers);

    const resetForm = () => {
      editId = null; slugManual = false; curColor = "purple"; pinnedIds = [];
      formTitle.textContent = "Tạo bộ đề / chủ đề hot mới";
      titleIn.value = ""; slugIn.value = ""; subIn.value = ""; badgeIn.value = "Chủ đề hot";
      tagIn.value = ""; provIn.value = ""; gradeSel.value = ""; kindSel.value = ""; sortIn.value = "0";
      homeChk.checked = true; actChk.checked = true; pSearch.value = ""; pRes.innerHTML = "";
      saveBtn.textContent = "Tạo bộ đề & hiển thị lên web"; cancelBtn.classList.add("hidden");
      drawColors(); drawPinned();
    };

    const saveBtn = h("button", {
      type: "button", class: "btn",
      onclick: async () => {
        const title = titleIn.value.trim();
        const slug = slugIn.value.trim() || slugVi(title);
        if (!title) return KT.toast("Nhập tên bộ đề / chủ đề hot.", "bad");
        if (!slug) return KT.toast("Đường dẫn (slug) không hợp lệ.", "bad");
        if (!tagIn.value.trim() && !provIn.value.trim() && !gradeSel.value && !kindSel.value && !pinnedIds.length) {
          return KT.toast("Hãy chọn ít nhất 1 tiêu chí gom tự động (Tỉnh/TP, Nhãn, Khối, Loại) hoặc ghim ít nhất 1 đề.", "bad");
        }
        saveBtn.disabled = true;
        try {
          const r = await T("t_collection_save", {
            p_id: editId,
            p_slug: slug,
            p_title: title,
            p_subtitle: subIn.value.trim(),
            p_badge: badgeIn.value.trim() || "Chủ đề hot",
            p_color: curColor,
            p_tag_match: tagIn.value.trim(),
            p_filter_grade: gradeSel.value ? +gradeSel.value : null,
            p_filter_kind: kindSel.value || "",
            p_filter_province: provIn.value.trim(),
            p_paper_ids: pinnedIds,
            p_show_home: homeChk.checked,
            p_active: actChk.checked,
            p_sort_order: parseInt(sortIn.value, 10) || 0,
          });
          if (r && r.error) { KT.toast(r.error, "bad"); saveBtn.disabled = false; return; }
          KT.toast(editId ? "Đã cập nhật bộ đề / chủ đề hot!" : "Đã tạo bộ đề mới lên web!", "ok");
          el.innerHTML = ""; tabCollections(el);
        } catch (ex) { fail(ex); saveBtn.disabled = false; }
      },
    }, "Tạo bộ đề & hiển thị lên web");
    const cancelBtn = h("button", { type: "button", class: "btn ghost hidden", onclick: resetForm }, "Huỷ sửa");

    const tplRow = h("div", { class: "pm-tagpick", style: "margin-bottom:12px" },
      ...QUICK_TEMPLATES.map((tpl) => h("button", {
        type: "button", class: "pm-tchip",
        onclick: () => {
          editId = null; slugManual = false;
          titleIn.value = tpl.title; slugIn.value = slugVi(tpl.title); subIn.value = tpl.subtitle;
          badgeIn.value = tpl.badge; curColor = tpl.color; tagIn.value = tpl.tag_match || "";
          provIn.value = tpl.filter_province || "";
          gradeSel.value = tpl.filter_grade; kindSel.value = tpl.filter_kind;
          homeChk.checked = true; actChk.checked = true;
          drawColors();
          KT.toast("Đã điền sẵn mẫu — thầy có thể chỉnh sửa rồi bấm Tạo!", "ok");
        },
      }, tpl.label)));

    el.append(h("div", { class: "panel" },
      formTitle,
      h("p", { class: "sub", style: "margin-bottom:12px" }, "Tạo các chuyên mục / bộ đề nổi bật (VD: Cấu trúc TP.HCM, Đánh giá năng lực, Tuyển sinh lớp 6/10…) hiển thị ngay trên Trang chủ và có đường dẫn SEO riêng dạng /bo-de/…"),
      tplRow,
      h("div", { class: "form" },
        h("div", { class: "full" }, h("label", {}, "Tên bộ đề / chủ đề hot"), titleIn),
        h("div", {}, h("label", {}, "Đường dẫn SEO (/bo-de/…)"), slugIn),
        h("div", {}, h("label", {}, "Nhãn nổi bật trên thẻ"), badgeIn),
        h("div", { class: "full" }, h("label", {}, "Mô tả ngắn"), subIn),
        h("div", { class: "full" }, h("label", {}, "Màu nhận diện thẻ"), colorWrap),
        h("div", {}, h("label", {}, "Gom tự động theo Tỉnh / Thành phố"), provDatalist, provIn),
        h("div", {}, h("label", {}, "Gom tự động theo Chủ đề hot (tag)"), tagDatalist, tagIn),
        h("div", {}, h("label", {}, "Gom tự động theo Khối lớp"), gradeSel),
        h("div", {}, h("label", {}, "Gom tự động theo Loại đề"), kindSel),
        h("div", {}, h("label", {}, "Thứ tự ưu tiên (số nhỏ lên trước)"), sortIn),
        h("div", { class: "full" },
          h("label", {}, "Ghim thêm đề thủ công (đứng đầu bộ đề)"),
          pSearch, pRes, pPinned),
        h("label", { class: "chk" }, homeChk, "Hiển thị nổi bật ngay trên Trang chủ"),
        h("label", { class: "chk" }, actChk, "Đang bật (công khai trên web)"),
        h("div", { class: "full", style: "display:flex;gap:12px;flex-wrap:wrap;margin-top:4px" }, saveBtn, cancelBtn))));

    // Danh sách các bộ đề đã tạo
    const listWrap = h("div", { class: "panel", style: "margin-top:16px" },
      h("h3", {}, "Các bộ đề & chủ đề hot đã tạo (" + list.length + ")"));
    if (!list.length) {
      listWrap.append(h("div", { class: "empty" }, "Chưa có bộ đề / chủ đề hot nào. Thầy bấm chọn 1 mẫu gợi ý ở trên hoặc tự tạo mới để hiển thị ngay trên Trang chủ nhé!"));
    } else {
      const grid = h("div", { class: "hc-adm-grid" });
      list.forEach((c) => {
        const rules = [];
        if (c.filter_province) rules.push("Tỉnh/TP: " + c.filter_province);
        if (c.tag_match) rules.push("Nhãn: #" + c.tag_match);
        if (c.filter_grade) rules.push("Toán " + c.filter_grade);
        if (c.filter_kind) rules.push(PAPER_KINDS[c.filter_kind] || c.filter_kind);
        if (c.paper_ids && c.paper_ids.length) rules.push("Ghim " + c.paper_ids.length + " đề");
        grid.append(h("div", { class: "hc-adm-card hc-c-" + (c.color || "purple") + (c.active ? "" : " off") },
          h("div", { class: "hc-adm-top" },
            h("span", { class: "hc-adm-bd" }, c.badge || "Chủ đề hot"),
            h("div", { style: "display:flex;gap:4px;flex-wrap:wrap" },
              c.show_home ? h("span", { class: "pill ok" }, "Trang chủ") : null,
              c.active ? h("span", { class: "pill ok" }, "Đang bật") : h("span", { class: "pill" }, "Đang ẩn"))),
          h("b", { class: "hc-adm-t" }, c.title),
          c.subtitle ? h("p", { class: "hc-adm-s" }, c.subtitle) : null,
          h("div", { class: "hc-adm-meta" },
            h("span", {}, rules.join(" · ") || "Chưa có điều kiện lọc"),
            h("a", { href: "/bo-de/" + c.slug, target: "_blank", rel: "noopener" }, "/bo-de/" + c.slug + " ↗")),
          h("div", { class: "hc-adm-acts" },
            h("button", {
              type: "button", class: "btn ghost sm",
              onclick: () => {
                editId = c.id; slugManual = true;
                formTitle.textContent = "Chỉnh sửa bộ đề: " + c.title;
                titleIn.value = c.title || ""; slugIn.value = c.slug || ""; subIn.value = c.subtitle || "";
                badgeIn.value = c.badge || "Chủ đề hot"; curColor = c.color || "purple";
                tagIn.value = c.tag_match || ""; provIn.value = c.filter_province || "";
                gradeSel.value = c.filter_grade ? String(c.filter_grade) : "";
                kindSel.value = c.filter_kind || ""; sortIn.value = String(c.sort_order || 0);
                homeChk.checked = !!c.show_home; actChk.checked = !!c.active;
                pinnedIds = Array.isArray(c.paper_ids) ? [...c.paper_ids] : [];
                saveBtn.textContent = "Lưu thay đổi"; cancelBtn.classList.remove("hidden");
                drawColors(); drawPinned();
                window.scrollTo({ top: 0, behavior: "smooth" });
              },
            }, "Sửa"),
            h("button", {
              type: "button", class: "btn ghost sm",
              onclick: async () => {
                try {
                  const r = await T("t_collection_save", {
                    p_id: c.id, p_slug: c.slug, p_title: c.title, p_subtitle: c.subtitle || "",
                    p_badge: c.badge || "Chủ đề hot", p_color: c.color || "purple",
                    p_tag_match: c.tag_match || "", p_filter_grade: c.filter_grade || null,
                    p_filter_kind: c.filter_kind || "", p_filter_province: c.filter_province || "",
                    p_paper_ids: c.paper_ids || [],
                    p_show_home: !!c.show_home, p_active: !c.active, p_sort_order: c.sort_order || 0,
                  });
                  if (r && r.error) return KT.toast(r.error, "bad");
                  KT.toast(c.active ? "Đã ẩn bộ đề" : "Đã bật hiển thị bộ đề", "ok");
                  el.innerHTML = ""; tabCollections(el);
                } catch (ex) { fail(ex); }
              },
            }, c.active ? "Ẩn" : "Bật"),
            h("button", {
              type: "button", class: "btn ghost sm", style: "color:var(--bad)",
              onclick: () => KT.confirm("Xoá bộ đề \"" + c.title + "\"?", "Bộ đề sẽ bị xoá khỏi trang chủ và đường dẫn /bo-de/" + c.slug + " (các đề thi bên trong không bị xoá).", async () => {
                try { await T("t_collection_delete", { p_id: c.id }); KT.toast("Đã xoá bộ đề", "ok"); el.innerHTML = ""; tabCollections(el); }
                catch (ex) { fail(ex); }
              }),
            }, "Xoá"))));
      });
      listWrap.append(grid);
    }
    el.append(listWrap);
  }

  /* ================================================================ QUẢNG CÁO BANNER (chỉ quản trị) */
  async function tabBanners(el) {
    let list = [];
    try { list = await T("t_banners"); } catch (e) {
      el.append(h("div", { class: "panel" }, h("h3", {}, "Banner quảng cáo trang chủ"),
        h("div", { class: "note bad" }, "Chưa khởi tạo bảng và hàm quảng cáo trên Supabase (t_banners). Thầy chạy đoạn SQL tạo bảng quảng cáo trong Supabase SQL Editor rồi tải lại trang nhé.")));
      return;
    }
    list = Array.isArray(list) ? list : [];
    let editId = null, imgData = "";
    const fileIn = h("input", { id: "bnFile", type: "file", accept: "image/*" });
    const urlIn = h("input", { id: "bnUrl", type: "url", placeholder: "Hoặc dán link ảnh https://… (không bắt buộc nếu đã chọn file)" });
    const titleIn = h("input", { id: "bnTitle", maxlength: 120, placeholder: "VD: Sách \"Bứt phá Toán 9 vào 10\" của thầy Hùng" });
    const linkIn = h("input", { id: "bnLink", maxlength: 300, placeholder: "VD: https://… hoặc /tien-ich hoặc tel:0938829686 (không bắt buộc)" });
    const sortIn = h("input", { id: "bnSort", type: "number", value: "0", min: "-99", max: "999" });
    const actIn = h("input", { id: "bnAct", type: "checkbox", checked: true });
    const metaEl = h("div", { class: "sub", style: "margin:8px 0 0;font-size:13px" });
    const prevEl = h("div", { class: "bn-adm-prev hidden" });
    const cancelBtn = h("button", { type: "button", class: "btn ghost hidden", onclick: () => resetForm() }, "Huỷ sửa");
    const saveBtn = h("button", { type: "button", class: "btn" }, "Thêm banner");
    const formTitle = h("h3", {}, "Thêm ảnh trang chủ (trung tâm, sách, lớp học…)");

    function showPrev(src, info) {
      prevEl.innerHTML = "";
      if (!src) { prevEl.classList.add("hidden"); metaEl.textContent = ""; return; }
      prevEl.classList.remove("hidden");
      prevEl.append(h("img", { src, alt: titleIn.value || "Xem trước banner" }));
      if (info) metaEl.textContent = info;
    }
    function resetForm() {
      editId = null; imgData = ""; fileIn.value = ""; urlIn.value = ""; titleIn.value = ""; linkIn.value = ""; sortIn.value = "0"; actIn.checked = true;
      formTitle.textContent = "Thêm ảnh trang chủ (trung tâm, sách, lớp học…)";
      saveBtn.textContent = "Thêm banner"; cancelBtn.classList.add("hidden"); showPrev("", "");
    }
    async function compressBanner(file) {
      const im = await new Promise((res, rej) => {
        const u = URL.createObjectURL(file), el2 = new Image();
        el2.onload = () => { res(el2); setTimeout(() => URL.revokeObjectURL(u), 1000); };
        el2.onerror = () => rej(new Error("Không đọc được tệp ảnh."));
        el2.src = u;
      });
      const maxW = 1400, maxH = 1050;
      const k = Math.min(1, maxW / im.width, maxH / im.height);
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.width * k));
      c.height = Math.max(1, Math.round(im.height * k));
      const g = c.getContext("2d");
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      let out = c.toDataURL("image/webp", 0.85);
      if (!out.startsWith("data:image/webp")) out = c.toDataURL("image/jpeg", 0.85);
      if (out.length > 420000) out = c.toDataURL("image/jpeg", 0.72);
      return { url: out, w: c.width, h: c.height, kb: Math.round((out.length * 3) / 4 / 1024) };
    }
    fileIn.onchange = async () => {
      const f = fileIn.files && fileIn.files[0]; if (!f) return;
      if (!/^image\//.test(f.type)) { KT.toast("Hãy chọn tệp hình ảnh (JPG, PNG, WebP…).", "bad"); fileIn.value = ""; return; }
      try {
        const r = await compressBanner(f);
        imgData = r.url; urlIn.value = "";
        showPrev(imgData, `Ảnh đã tối ưu: ${r.w} × ${r.h} px (~${r.kb} KB)`);
      } catch (ex) { KT.toast(ex.message || String(ex), "bad"); }
    };
    urlIn.oninput = () => {
      const u = urlIn.value.trim();
      if (u) { imgData = u; fileIn.value = ""; showPrev(u, "Dùng đường dẫn ảnh ngoài"); }
      else if (!fileIn.files || !fileIn.files.length) { imgData = ""; showPrev("", ""); }
    };
    saveBtn.onclick = async () => {
      const img = (imgData || urlIn.value.trim()).trim();
      if (!img) return KT.toast("Thầy chọn hình ảnh từ máy hoặc dán link ảnh trước khi lưu nhé.", "bad");
      const lnk = linkIn.value.trim();
      if (lnk && !/^(?:https?:\/\/|\/|tel:)/i.test(lnk)) return KT.toast("Link cần bắt đầu bằng https://, http://, / hoặc tel:", "bad");
      saveBtn.disabled = true;
      try {
        const r = await T("t_banner_save", {
          p_id: editId, p_title: titleIn.value.trim(), p_img: img,
          p_link: lnk, p_sort: parseInt(sortIn.value, 10) || 0, p_active: actIn.checked,
        });
        if (r && r.error) { KT.toast(r.error, "bad"); saveBtn.disabled = false; return; }
        KT.toast(editId ? "Đã cập nhật banner" : "Đã thêm banner quảng cáo", "ok");
        el.innerHTML = ""; tabBanners(el);
      } catch (ex) { saveBtn.disabled = false; fail(ex); }
    };

    el.append(h("div", { class: "panel" }, formTitle,
      h("p", { class: "sub" }, "Ảnh hiển thị ở dải ảnh ngay dưới phần tìm kiếm của trang chủ kienhoctoan.vn (3 ảnh mỗi hàng trên máy tính, tự trượt). Nên dùng ảnh thật: trung tâm, lớp học, sách thầy đã viết, giấy khen học sinh… Ảnh ngang tỉ lệ 4:3 đẹp nhất; ảnh dọc (bìa sách) vẫn hiện trọn, phần thừa là nền mờ cùng màu. Dòng \"Mô tả\" sẽ hiện thành chú thích dưới ảnh."),
      h("div", { class: "form" },
        h("div", {}, h("label", { for: "bnFile" }, "Chọn ảnh từ máy"), fileIn),
        h("div", {}, h("label", { for: "bnSort" }, "Thứ tự (nhỏ hiện trước)"), sortIn),
        h("div", { class: "full" }, h("label", { for: "bnUrl" }, "Hoặc dán link ảnh"), urlIn),
        h("div", {}, h("label", { for: "bnTitle" }, "Chú thích dưới ảnh (không bắt buộc)"), titleIn),
        h("div", {}, h("label", { for: "bnLink" }, "Link khi bấm vào ảnh (không bắt buộc)"), linkIn),
        h("div", { class: "full" }, h("label", { class: "chk" }, actIn, "Hiển thị ngay trên trang chủ")),
        h("div", { class: "full", style: "display:flex;gap:8px;flex-wrap:wrap" }, saveBtn, cancelBtn)),
      metaEl, prevEl));

    const listPanel = h("div", { class: "panel", style: "margin-top:16px" }, h("h3", {}, `Danh sách banner (${list.length})`));
    if (!list.length) {
      listPanel.append(h("p", { class: "sub", style: "margin:0" }, "Chưa có banner nào. Khi chưa có banner đang bật, trang chủ sẽ không hiện khung trống."));
    } else {
      const cards = h("div", { class: "bn-adm-list" });
      list.forEach((b) => {
        cards.append(h("div", { class: "bn-adm-item" + (b.active ? "" : " off") },
          h("div", { class: "bn-adm-th" }, h("img", { src: b.img, alt: b.title || "Banner" })),
          h("div", { class: "bn-adm-inf" },
            h("div", { class: "bn-adm-top" }, h("b", {}, b.title || "(Không đặt tên)"),
              b.active ? h("span", { class: "pill ok" }, "Đang hiện") : h("span", { class: "pill" }, "Đang ẩn"),
              h("span", { class: "sub", style: "font-size:12.5px" }, "Thứ tự: " + (b.sort_order ?? 0))),
            b.link ? h("div", { class: "sub", style: "font-size:13px;word-break:break-all" }, "Link: " + b.link) : null,
            h("div", { class: "bn-adm-act" },
              h("button", { class: "btn ghost sm", onclick: async (e) => {
                e.target.disabled = true;
                try { const r = await T("t_banner_save", { p_id: b.id, p_title: b.title || "", p_img: b.img, p_link: b.link || "", p_sort: b.sort_order || 0, p_active: !b.active });
                  if (r && r.error) { KT.toast(r.error, "bad"); e.target.disabled = false; return; }
                  KT.toast(b.active ? "Đã ẩn banner" : "Đã bật hiển thị banner", "ok"); el.innerHTML = ""; tabBanners(el); }
                catch (ex) { e.target.disabled = false; fail(ex); }
              } }, b.active ? "Ẩn" : "Hiện"),
              h("button", { class: "btn ghost sm", onclick: () => {
                editId = b.id; imgData = b.img; fileIn.value = "";
                urlIn.value = /^https?:\/\//i.test(b.img) ? b.img : "";
                titleIn.value = b.title || ""; linkIn.value = b.link || "";
                sortIn.value = String(b.sort_order || 0); actIn.checked = !!b.active;
                formTitle.textContent = "Chỉnh sửa banner #" + b.id;
                saveBtn.textContent = "Lưu thay đổi"; cancelBtn.classList.remove("hidden");
                showPrev(b.img, "Đang sửa banner #" + b.id + " (chọn ảnh mới nếu muốn thay)");
                window.scrollTo({ top: 0, behavior: "smooth" });
              } }, "Sửa"),
              h("button", { class: "btn ghost sm danger", onclick: () => KT.confirm("Xoá banner này?", "Ảnh quảng cáo này sẽ bị gỡ khỏi trang chủ.", "Xoá", async () => {
                try { const r = await T("t_banner_delete", { p_id: b.id });
                  if (r && r.error) return KT.toast(r.error, "bad");
                  KT.toast("Đã xoá banner", "ok"); el.innerHTML = ""; tabBanners(el); }
                catch (ex) { fail(ex); }
              }) }, "Xoá")))));
      });
      listPanel.append(cards);
    }
    el.append(listPanel);
  }

  /* ================================================================ TRUNG TÂM (chỉ quản trị) */
  async function tabCenters(el) {
    let list;
    try { list = await T("t_centers"); } catch (e) { return fail(e); }
    const form = (c) => {
      const nm = h("input", { id: "cnName", value: c ? c.name : "", placeholder: "Ví dụ: TRUNG TÂM ÁNH DƯƠNG", maxlength: 80 });
      const ph = h("input", { id: "cnPhone", type: "tel", value: c && c.phone ? c.phone : "", placeholder: "Số gọi / Zalo của trung tâm" });
      const ad = h("input", { id: "cnAddr", value: c && c.address ? c.address : "", placeholder: "Không bắt buộc" });
      const ac = h("input", { type: "checkbox", id: "cnAct", checked: !c || c.active });
      const close = KT.modal([h("h3", {}, c ? "Sửa trung tâm" : "Mở trung tâm mới"),
        h("label", { for: "cnName" }, "Tên trung tâm"), nm, h("label", { for: "cnPhone" }, "Số điện thoại"), ph, h("label", { for: "cnAddr" }, "Địa chỉ"), ad,
        c && c.id !== 1 ? h("label", { class: "chk" }, ac, "Đang hoạt động (bỏ chọn để tạm dừng: không ai đăng kí mới vào trung tâm này)") : null,
        h("p", { class: "sub" }, "Tên và số điện thoại hiện ở đầu trang, phiếu đăng nhập và phần liên hệ cho học sinh, giáo viên của trung tâm."),
        h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"), h("button", { class: "btn", onclick: async (e) => {
          e.target.disabled = true;
          try { const r = await T("t_center_save", { p_id: c ? c.id : null, p_name: nm.value, p_phone: ph.value, p_address: ad.value, p_active: ac.checked });
            if (r.error) { e.target.disabled = false; return KT.toast(r.error, "bad"); }
            close(); KT.toast(c ? "Đã lưu" : "Đã mở trung tâm mới", "ok"); ov = await T("t_overview"); render(); }
          catch (ex) { e.target.disabled = false; fail(ex); }
        } }, c ? "Lưu" : "Mở trung tâm"))]);
      nm.focus();
    };
    el.append(h("div", { class: "review-t" }, h("h2", { style: "margin:0" }, "Trung tâm"), h("span", { class: "sp" }), h("button", { class: "btn sm", onclick: () => form(null) }, "+ Mở trung tâm mới")),
      h("p", { class: "sub" }, "Mỗi trung tâm có giáo viên, lớp, học sinh, học phí riêng; trung tâm này không xem được dữ liệu trung tâm khác, chỉ quản trị xem được tất cả. Nội dung học (ngân hàng câu hỏi, đề, sổ tay, video) dùng chung. Sau khi mở trung tâm, giáo viên của trung tâm tự tạo tài khoản và chọn trung tâm; quản trị duyệt người đầu tiên rồi bấm Đặt chủ TT ở tab Giáo viên để người đó tự duyệt các thầy cô còn lại."));
    const tb = h("tbody");
    list.forEach((c) => tb.append(h("tr", { class: c.active ? "" : "muted" },
      h("td", {}, h("b", {}, c.name), h("div", { class: "sub", style: "font-size:13px" }, [c.phone ? KT.phoneFmt(c.phone) : null, c.address].filter(Boolean).join(" · ") || "–")),
      h("td", {}, c.owners.length ? c.owners.map((o) => o.name || o.email).join(", ") : c.id === 1 ? "Quản trị" : h("span", { class: "sub" }, "Chưa có")),
      h("td", { class: "mono" }, String(c.n_teachers)), h("td", { class: "mono" }, String(c.n_classes)), h("td", { class: "mono" }, String(c.n_students)),
      h("td", {}, c.active ? h("span", { class: "pill ok" }, "Hoạt động") : h("span", { class: "pill" }, "Tạm dừng")),
      h("td", {}, h("div", { style: "display:flex;gap:8px" },
        h("button", { class: "btn ghost sm", onclick: () => form(c) }, "Sửa"),
        ov.me.center && ov.me.center.id === c.id ? h("span", { class: "pill" }, "Đang làm việc") : h("button", { class: "btn ghost sm", onclick: async () => {
          try { const r = await T("t_center_switch", { p_center: c.id }); if (r.error) return KT.toast(r.error, "bad"); curClass = null; store.del("kt_t_class"); await load(); KT.toast("Đang làm việc ở " + c.name, "ok"); } catch (e) { fail(e); } } }, "Vào làm việc"))))));
    el.append(h("div", { class: "panel", style: "margin-top:16px;overflow:auto" }, h("table", { class: "tbl" },
      h("thead", {}, h("tr", {}, ["Trung tâm", "Chủ trung tâm", "Giáo viên", "Lớp", "Học sinh", "Trạng thái", ""].map((x) => h("th", {}, x)))), tb)));
  }

  /* ================================================================ LỚP HỌC LIVE */
  let liveCur = null;
  const LWD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const lwhen = (s) => { const d = new Date(s); return LWD[d.getDay()] + " " + d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) + " · " + d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }); };
  const lstatus = (s) => s === "live" ? h("span", { class: "lv-badge" }, h("i", {}), "Đang live") : s === "ended" ? h("span", { class: "lv-badge off" }, "Đã kết thúc") : h("span", { class: "lv-badge soon" }, "Sắp diễn ra");
  const mmss = (sec) => { sec = +sec || 0; const m = Math.floor(sec / 60); return m >= 60 ? Math.floor(m / 60) + " giờ " + (m % 60) + "′" : m + "′" + String(sec % 60).padStart(2, "0"); };

  async function tabLive(el) {
    if (liveCur) return liveConsole(el, liveCur);
    el.append(h("div", { class: "review-t" }, h("h2", { style: "margin:0" }, "Lớp học live"), h("span", { class: "sp" }),
      h("button", { class: "btn sm", onclick: () => liveForm(null, () => { el.innerHTML = ""; tabLive(el); }) }, "+ Tạo buổi học")));
    el.append(h("details", { class: "panel lv-guide", style: "margin-top:16px" }, h("summary", {}, "Cách phát live trên YouTube để chỉ học sinh của thầy xem được"),
      h("ol", {},
        h("li", {}, "YouTube Studio → ", h("b", {}, "Tạo → Phát trực tiếp"), ". Lần đầu bật tính năng phát trực tiếp phải chờ khoảng 24 giờ."),
        h("li", {}, "Chế độ hiển thị chọn ", h("b", {}, "Không công khai"), " — không hiện trên kênh, không tìm thấy trên YouTube."),
        h("li", {}, "Trong phần cài đặt buổi live, bật ", h("b", {}, "Cho phép nhúng"), "."),
        h("li", {}, "Chép link buổi live (dạng youtube.com/live/… ) dán vào ô “Link YouTube” của buổi học ở đây."),
        h("li", {}, "Đến giờ: bật phát trên YouTube (OBS hoặc điện thoại) rồi bấm ", h("b", {}, "Bắt đầu live"), " trong phòng điều khiển — học sinh lúc đó mới thấy video."),
        h("li", {}, "Học xong: bấm ", h("b", {}, "Kết thúc"), ", rồi trên YouTube chuyển video sang ", h("b", {}, "Riêng tư"), "."))));
    const box = h("div", { class: "lv-tlist" }, h("div", { class: "loading" }, "Đang tải…"));
    el.append(box);
    let list; try { list = await T("t_live_list"); } catch (e) { box.innerHTML = ""; fail(e); return; }
    box.innerHTML = "";
    if (!list.length) { box.append(h("div", { class: "panel empty" }, "Chưa có buổi học nào. Bấm “+ Tạo buổi học” để lên lịch.")); return; }
    list.forEach((s) => box.append(h("div", { class: "lv-tcard " + s.status },
      h("div", { class: "lv-date" }, h("b", {}, new Date(s.starts_at).getDate()), h("span", {}, "Th" + (new Date(s.starts_at).getMonth() + 1))),
      h("div", { class: "lv-tcard-tx" }, h("div", {}, lstatus(s.status)), h("b", {}, s.title),
        h("span", {}, lwhen(s.starts_at) + " · " + s.minutes + " phút · Lớp " + s.classes.join(", ")),
        h("span", { class: "sub" }, s.status === "scheduled" ? (s.yt_url ? "Đã có link YouTube" : "⚠ Chưa có link YouTube") : s.n_joined + "/" + s.n_students + " học sinh tham gia · " + s.n_polls + " câu hỏi nhanh")),
      h("div", { class: "lv-tcard-act" },
        h("button", { class: "btn sm" + (s.status === "live" ? " acc" : ""), onclick: () => { liveCur = s.id; render(); } }, s.status === "ended" ? "Xem lại" : "Phòng điều khiển"),
        s.status !== "ended" ? h("button", { class: "btn ghost sm", onclick: () => liveForm(s, () => { el.innerHTML = ""; tabLive(el); }) }, "Sửa") : null,
        h("button", { class: "btn ghost sm", onclick: () => KT.confirm("Xoá buổi học?", "Xoá “" + KT.esc(s.title) + "” cùng điểm danh, tin nhắn và câu hỏi nhanh của buổi này.", "Xoá",
          async () => { await T("t_live_status", { p_id: s.id, p_status: "delete" }).catch(fail); el.innerHTML = ""; tabLive(el); }) }, "Xoá")))));
  }

  /* ---------------- Bảng phụ lớp học ---------------- */
  let bdCur = null;
  async function tabBoard(el) {
    if (bdCur) return boardRoom(el, bdCur);
    if (tvOn) return tvRoom(el);
    el.append(h("div", { class: "review-t" }, h("h2", { style: "margin:0" }, "Bảng phụ lớp học")));
    const picked = new Set((store.get("kt_bd_cls", []) || []).map(String).filter((k) => ov.classes.some((c) => String(c.id) === k)));
    const title = h("input", { id: "bdT", maxlength: 120, placeholder: "VD: Chữa bài tập Định lí Pythagore" });
    const chips = h("div", { class: "bd-cls", role: "group", "aria-label": "Lớp" }, ov.classes.map((c) => {
      const k = String(c.id);
      const b = h("button", { type: "button", class: "bd-chip" + (picked.has(k) ? " on" : ""), "aria-pressed": String(picked.has(k)),
        onclick: () => { picked.has(k) ? picked.delete(k) : picked.add(k); b.classList.toggle("on", picked.has(k)); b.setAttribute("aria-pressed", String(picked.has(k))); } },
        h("span", { class: "bd-chk", "aria-hidden": "true" }), c.name, h("small", {}, c.n + " HS"));
      return b;
    }));
    const open = h("button", { class: "btn", onclick: async () => {
      if (!picked.size) return KT.toast("Chọn ít nhất một lớp.", "bad");
      store.set("kt_bd_cls", [...picked]);
      try { const r = await T("t_board_open", { p_title: title.value, p_classes: [...picked].map(Number) }); bdCur = r.id; render(); } catch (e) { fail(e); }
    } }, "Mở bảng cho lớp");
    el.append(h("div", { class: "panel bd-tvp" }, h("div", {}, h("b", {}, "📺 Màn hình tivi, máy chiếu"),
      h("p", {}, "Tivi không kết nối được với máy tính bảng? Mở trang giáo viên trên tivi, đăng nhập cùng tài khoản, vào Bảng phụ rồi bấm nút bên cạnh. Tivi tự hiện bảng đang mở và chạy theo mọi nét thầy cô viết, vẽ trên máy tính bảng.")),
      h("button", { class: "btn", onclick: () => { tvOn = true; render(); } }, "📺 Chiếu lên tivi")));
    el.append(h("div", { class: "panel bd-new" },
      h("div", { class: "bd-new-tx" }, h("h3", {}, "Mở bảng mới"),
        h("p", {}, "Học sinh lớp được chọn thấy bảng của thầy cô ngay trên máy mình và kéo thử được các hình động. Thầy cô cho cả lớp hoặc từng em viết, vẽ lên bảng chung, rồi khoá lại lúc nào cũng được.")),
      h("label", { for: "bdT" }, "Tên bảng"), title, h("label", {}, "Mở cho lớp"), chips, h("div", { class: "bd-new-act" }, open)));
    const box = h("div", { class: "bd-list" }, h("div", { class: "loading" }, "Đang tải…"));
    el.append(h("h3", { class: "bd-h3" }, "Bảng gần đây"), box);
    let list; try { list = await T("t_board_list"); } catch (e) { box.innerHTML = ""; fail(e); return; }
    box.innerHTML = "";
    if (!list.length) { box.append(h("div", { class: "panel empty" }, "Chưa có bảng nào.")); return; }
    list.forEach((b) => box.append(h("div", { class: "bd-item" + (b.status === "open" ? " open" : "") },
      h("div", { class: "bd-item-t" }, h("b", {}, b.title), h("span", {}, "Lớp " + b.classes.join(", ") + " · " + b.n + " đối tượng · " + KT.dt(b.updated_at))),
      b.status === "open" ? h("span", { class: "bd-live" }, "Đang mở") : null,
      h("button", { class: "btn sm" + (b.status === "open" ? "" : " ghost"), onclick: async () => {
        if (b.status !== "open") { try { await T("t_board_set", { p_id: b.id, p_status: "open" }); } catch (e) { return fail(e); } }
        bdCur = b.id; render();
      } }, b.status === "open" ? "Vào bảng" : "Mở lại"))));
  }

  let tvOn = false;
  async function tvRoom(el) {
    document.body.classList.add("bd-teach");
    const st = h("span", { class: "bd-tv-st" }, "Đang tìm bảng đang mở…");
    const wait = h("div", { class: "bd-tv-wait" }, h("div", { class: "bd-tv-ic", "aria-hidden": "true" }, "📺"), h("b", {}, "Chưa có bảng phụ nào đang mở"), h("span", {}, "Thầy cô mở bảng trên máy tính bảng, tivi sẽ tự hiện bảng."));
    const fsBtn = h("button", { class: "btn ghost sm", title: "Toàn màn hình", onclick: () => { const fe = document.fullscreenElement || document.webkitFullscreenElement; if (fe) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const rq = room.requestFullscreen || room.webkitRequestFullscreen; rq && rq.call(room); } } }, "⛶ Toàn màn hình");
    const bar = h("div", { class: "bd-tvbar" }, h("button", { class: "btn ghost sm", onclick: () => { tvOn = false; render(); } }, "← Thoát"), st, fsBtn);
    const room = h("div", { class: "bd-room bd-tv" }, wait, bar);
    el.append(room);
    let cur = null, frame = null, since = 0, busy = false, tick = 0;
    const show = (v) => { wait.style.display = v ? "" : "none"; };
    async function load(id) {
      const d = await T("t_board_pull", { p_id: id, p_since: 0 });
      if (frame) frame.remove();
      frame = KT.boardFrame({ role: "v", init: d, push: () => ({}) });
      room.prepend(frame); cur = id; since = d.rev; show(false);
      st.textContent = "Đang chiếu: " + d.title;
    }
    async function pick() {
      const list = await T("t_board_list"); const b = list.find((x) => x.status === "open");
      if (!b) { if (frame) { frame.remove(); frame = null; } cur = null; show(true); st.textContent = "Chờ thầy cô mở bảng…"; return; }
      if (b.id !== cur) await load(b.id);
    }
    async function step() {
      if (busy || document.visibilityState !== "visible") return; busy = true;
      try {
        if (!cur || tick % 8 === 0) await pick();
        const sy = frame && frame.sy();
        if (cur && sy) { const r = await T("t_board_pull", { p_id: cur, p_since: since }); sy.apply(r, false); since = Math.max(since, r.rev); if (r.status !== "open") await pick(); }
      } catch (e) { st.textContent = "Mất kết nối, đang thử lại…"; }
      tick++; busy = false;
    }
    step(); poll = setInterval(step, 1000);
  }

  async function boardRoom(el, id) {
    let d; try { d = await T("t_board_pull", { p_id: id, p_since: 0 }); } catch (e) { bdCur = null; fail(e); return; }
    let since = d.rev, perm = d.perm, allow = new Set(d.allow || []), studs = d.students || [], pinBar = store.get("kt_bd_pinbar", false) === true, pinSide = store.get("kt_bd_pinside", false) === true, pulling = false;
    const PERM = [["view", "🔒", "Chỉ xem, tương tác hình", "Học sinh xem bảng và kéo thử hình trên máy mình, không viết lên bảng chung"], ["all", "✏️", "Cả lớp được viết", "Mọi học sinh trong lớp viết, vẽ được lên bảng chung"], ["pick", "👤", "Chọn em được viết", "Chỉ các em được bấm ✏️ trong danh sách mới viết được"]];
    const permBtns = {};
    const permBox = h("div", { class: "bd-perm", role: "radiogroup", "aria-label": "Quyền của học sinh" }, PERM.map(([k, ic, t, tip]) =>
      (permBtns[k] = h("button", { type: "button", role: "radio", title: tip, onclick: () => setPerm(k) }, h("span", { "aria-hidden": "true" }, ic), h("span", {}, t)))));
    const stat = h("span", { class: "bd-st" });
    const side = h("aside", { class: "bd-side", "aria-label": "Học sinh" });
    const frame = KT.boardFrame({ role: "t", init: d, push: (x) => T("t_board_push", { p_id: id, p_meta: x.meta, p_set: x.set, p_del: x.del, p_imgs: x.imgs }) });
    const pinBtn = (on, tip, fn) => h("button", { type: "button", class: "bd-pin" + (on ? " on" : ""), title: tip, "aria-label": tip, "aria-pressed": String(on), onclick: fn }, "📌");
    const barPin = pinBtn(pinBar, "Ghim thanh điều khiển", () => setPin("bar", !pinBar));
    const hTop = h("button", { type: "button", class: "bd-hd bd-hd-top", title: "Thanh điều khiển bảng phụ" }, h("span", { "aria-hidden": "true" }, "☰"), h("b", {}, d.title), h("span", { class: "bd-hd-perm" }));
    const hSide = h("button", { type: "button", class: "bd-hd bd-hd-side", title: "Danh sách học sinh" }, h("span", { "aria-hidden": "true" }, "👥"), h("b", { class: "bd-hd-n" }, ""));
    const bar = h("div", { class: "bd-bar" },
        h("button", { class: "btn ghost sm bd-back", title: "Về danh sách bảng (bảng vẫn mở cho học sinh)", "aria-label": "Về danh sách bảng", onclick: () => { bdCur = null; render(); } }, "←"),
        h("div", { class: "bd-ttl" }, h("b", {}, d.title), stat), permBox, h("span", { class: "sp" }),
        h("button", { class: "btn ghost sm", onclick: () => openP("side", true) }, "Học sinh"),
        h("button", { class: "btn ghost sm", onclick: () => { const fe = document.fullscreenElement || document.webkitFullscreenElement; if (fe) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const rq = room.requestFullscreen || room.webkitRequestFullscreen; rq && rq.call(room); } } }, "⛶ Trình chiếu"),
        h("button", { class: "btn ghost sm", onclick: () => KT.confirm("Đóng bảng phụ?", "Học sinh sẽ không xem bảng này nữa. Nội dung vẫn được lưu, thầy cô mở lại lúc nào cũng được.", "Đóng bảng",
          async () => { await T("t_board_set", { p_id: id, p_status: "closed" }).catch(fail); bdCur = null; render(); }) }, "Đóng bảng"), barPin);
    const room = h("div", { class: "bd-room" + (pinBar ? " pin-bar" : "") + (pinSide ? " pin-side" : "") }, bar, h("div", { class: "bd-main" }, frame, side), hTop, hSide);
    el.append(room); document.body.classList.add("bd-teach");
    // thanh điều khiển và danh sách học sinh tự ẩn: rê chuột / chạm vào nút nhỏ ở mép để hiện, ghim 📌 để giữ
    const tmr = {};
    function openP(w, v) { clearTimeout(tmr[w]); room.classList.toggle("open-" + w, !!v); }
    function laterClose(w) { clearTimeout(tmr[w]); tmr[w] = setTimeout(() => room.classList.remove("open-" + w), 700); }
    function setPin(w, v) {
      if (w === "bar") { pinBar = v; store.set("kt_bd_pinbar", v); barPin.classList.toggle("on", v); barPin.setAttribute("aria-pressed", String(v)); }
      else { pinSide = v; store.set("kt_bd_pinside", v); drawSide(); }
      room.classList.toggle("pin-" + w, v); if (!v) room.classList.remove("open-" + w);
    }
    [["bar", hTop, bar], ["side", hSide, side]].forEach(([w, hd, pn]) => {
      hd.addEventListener("mouseenter", () => openP(w, true));
      hd.addEventListener("click", () => openP(w, !room.classList.contains("open-" + w)));
      pn.addEventListener("mouseenter", () => clearTimeout(tmr[w]));
      pn.addEventListener("mouseleave", () => laterClose(w));
      hd.addEventListener("mouseleave", () => laterClose(w));
    });
    const onBlur = () => setTimeout(() => { if (document.activeElement === frame) { room.classList.remove("open-bar", "open-side"); } }, 0);
    window.addEventListener("blur", onBlur);
    const unhook = setInterval(() => { if (!room.isConnected) { window.removeEventListener("blur", onBlur); clearInterval(unhook); } }, 2000);
    const canOf = (s) => perm === "all" || (perm === "pick" && allow.has(s.id));
    function drawPerm() { Object.entries(permBtns).forEach(([k, b]) => { b.classList.toggle("on", k === perm); b.setAttribute("aria-checked", String(k === perm)); }); }
    function drawSide() {
      const on = studs.filter((s) => s.on).length, nw = studs.filter(canOf).length;
      stat.textContent = on + "/" + studs.length + " em đang xem" + (perm === "view" ? "" : " · " + nw + " em được viết");
      side.innerHTML = "";
      hSide.querySelector(".bd-hd-n").textContent = on + "/" + studs.length; hTop.querySelector(".bd-hd-perm").textContent = perm === "view" ? "🔒" : perm === "all" ? "✏️ cả lớp" : "👤 " + nw + " em";
      side.append(h("div", { class: "bd-side-h" }, h("b", {}, "Học sinh"), h("span", {}, on + " đang xem"), pinBtn(pinSide, "Ghim danh sách học sinh", () => setPin("side", !pinSide)),
        studs.some((s) => s.n) ? h("button", { class: "btn ghost sm", onclick: () => KT.confirm("Xoá nét của học sinh?", "Xoá mọi nét học sinh đã viết, vẽ trên bảng này. Nét của thầy cô giữ nguyên.", "Xoá nét",
          async () => { await T("t_board_clear", { p_id: id }).catch(fail); pull(); }) }, "Xoá nét HS") : null));
      side.append(h("p", { class: "bd-side-tip" }, perm === "view" ? "Bấm ✏️ cạnh tên để gọi em đó lên bảng." : perm === "all" ? "Bấm ✏️ để khoá riêng một em." : "Chỉ các em có ✏️ sáng được viết."));
      side.append(h("ul", {}, studs.map((s) => h("li", { class: (s.on ? "on" : "") + (canOf(s) ? " can" : "") },
        h("i", { class: "bd-dot", title: s.on ? "Đang xem bảng" : "Chưa vào bảng" }),
        h("span", { class: "bd-nm" }, h("b", {}, s.name), h("small", {}, s.code + (s.n ? " · " + s.n + " nét" : ""))),
        s.n ? h("button", { class: "bd-ib", title: "Xoá nét của " + s.name, "aria-label": "Xoá nét của " + s.name, onclick: async () => { await T("t_board_clear", { p_id: id, p_student: s.id }).catch(fail); pull(); } }, "🧽") : null,
        h("button", { class: "bd-ib bd-pen" + (canOf(s) ? " on" : ""), title: canOf(s) ? "Đang được viết, bấm để khoá" : "Cho em này viết lên bảng", "aria-pressed": String(canOf(s)), "aria-label": "Cho " + s.name + " viết lên bảng", onclick: () => togglePen(s) }, "✏️")))));
    }
    async function save(np, na) {
      const p0 = perm, a0 = allow; perm = np; allow = na; drawPerm(); drawSide();
      try { await T("t_board_set", { p_id: id, p_perm: np, p_allow: [...na] }); }
      catch (e) { perm = p0; allow = a0; drawPerm(); drawSide(); fail(e); }
    }
    function setPerm(k) {
      if (k === perm) return;
      if (k === "pick" && !allow.size) { KT.toast("Bấm ✏️ cạnh tên học sinh để chọn em được viết.", "ok"); openP("side", true); }
      save(k, allow);
    }
    function togglePen(s) {
      let np = perm, na = new Set(allow);
      if (perm === "all") { np = "pick"; na = new Set(studs.map((x) => x.id)); na.delete(s.id); }
      else if (canOf(s)) na.delete(s.id);
      else { np = "pick"; na.add(s.id); }
      if (np === "pick" && !na.size) np = "view";
      save(np, na);
    }
    async function pull() {
      const sy = frame.sy(); if (pulling || !sy) return; pulling = true;
      try { const r = await T("t_board_pull", { p_id: id, p_since: since }); sy.apply(r, false); since = Math.max(since, r.rev); studs = r.students || studs; drawSide(); } catch (e) { }
      pulling = false;
    }
    drawPerm(); drawSide();
    poll = setInterval(() => { if (document.visibilityState === "visible") pull(); }, 1200);
  }

  function liveForm(s, after) {
    const pad = (n) => String(n).padStart(2, "0");
    const local = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
    const t0 = s ? new Date(s.starts_at) : (() => { const d = new Date(Date.now() + 864e5); d.setHours(19, 30, 0, 0); return d; })();
    const f = {
      title: h("input", { id: "lvT", maxlength: 150, value: s ? s.title : "", placeholder: "VD: Chữa đề thi thử tốt nghiệp số 3" }),
      start: h("input", { id: "lvS", type: "datetime-local", value: local(t0) }),
      min: h("input", { id: "lvM", type: "number", min: 10, max: 300, value: s ? s.minutes : 90 }),
      url: h("input", { id: "lvU", type: "url", value: s ? s.yt_url || "" : "", placeholder: "https://www.youtube.com/live/…  (có thể dán sau)" }),
      note: h("textarea", { id: "lvN", rows: 2, maxlength: 500, placeholder: "Dặn học sinh chuẩn bị gì (không bắt buộc)" }, s ? s.note : ""),
      g: h("select", { id: "lvG" }, [h("option", { value: "" }, "— Không gắn bài —")].concat(KT.GRADES.map((g) => h("option", { value: g, selected: s && s.g === g }, "Toán " + g)))),
      l: h("select", { id: "lvL" }),
    };
    const fillL = () => { f.l.innerHTML = ""; const g = +f.g.value; f.l.disabled = !g; if (!g) return;
      CUR[g].chapters.forEach((ch) => { const og = h("optgroup", { label: "Chương " + romans[ch.no] }); ch.lessons.forEach((L) => og.append(h("option", { value: L.no, selected: s && s.l === L.no }, "Bài " + L.no + ". " + L.name))); f.l.append(og); }); };
    f.g.onchange = fillL; fillL();
    const chosen = new Set(s ? s.class_ids : []);
    const cls = h("div", { class: "lv-cls" }, (ov.classes || []).map((c) => h("label", { class: "chk" }, h("input", { type: "checkbox", value: c.id, checked: chosen.has(c.id) }), c.name + " (" + c.n + ")")));
    const L = (id, t) => h("label", { for: id }, t);
    const close = KT.modal([h("h3", {}, s ? "Sửa buổi học" : "Tạo buổi học live"),
      h("div", { class: "form" },
        h("div", { class: "full" }, L("lvT", "Tên buổi học"), f.title),
        h("div", { class: "full" }, h("label", {}, "Lớp được vào học"), cls),
        h("div", {}, L("lvS", "Bắt đầu lúc"), f.start), h("div", {}, L("lvM", "Thời lượng (phút)"), f.min),
        h("div", {}, L("lvG", "Gắn với bài học"), f.g), h("div", {}, L("lvL", "Bài"), f.l),
        h("div", { class: "full" }, L("lvU", "Link YouTube của buổi live (chế độ Không công khai)"), f.url),
        h("div", { class: "full" }, L("lvN", "Ghi chú cho học sinh"), f.note)),
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"),
        h("button", { class: "btn", onclick: async (e) => {
          const ids = [...cls.querySelectorAll("input:checked")].map((x) => +x.value);
          const d = new Date(f.start.value);
          e.target.disabled = true;
          try {
            const r = await T("t_live_save", { p_id: s ? s.id : null, p_title: f.title.value, p_classes: ids, p_starts: isNaN(d) ? null : d.toISOString(), p_minutes: +f.min.value,
              p_url: f.url.value, p_g: +f.g.value || null, p_l: +f.g.value ? +f.l.value : null, p_note: f.note.value });
            if (r.error) { e.target.disabled = false; return KT.toast(r.error, "bad"); }
            close(); KT.toast(s ? "Đã lưu buổi học" : "Đã tạo buổi học. Học sinh các lớp đã chọn sẽ thấy lịch trên trang chủ.", "ok"); after();
          } catch (ex) { e.target.disabled = false; fail(ex); }
        } }, s ? "Lưu" : "Tạo buổi học"))], { wide: true });
  }

  // phòng điều khiển của giáo viên
  async function liveConsole(el, id) {
    let st = null, lastChat = 0, bankG = null, bankL = null, secs = 30, pollSig = null, ringT = null;
    const figs = {};
    const head = h("div", {}), ctrl = h("div", { class: "lv-ctrl" });
    const preview = h("div", { class: "lv-tprev" });
    const pollNow = h("div", { class: "lv-tpoll" });
    const launcher = h("div", { class: "panel lv-launch" });
    const history = h("div", { class: "lv-hist" });
    const people = h("div", { class: "panel lv-people" });
    const chatList = h("div", { class: "lv-chat t" });
    const chatIn = h("input", { type: "text", maxlength: 500, placeholder: "Nhắn cho cả lớp (hiện nổi bật)…" });
    const sendT = async () => { const m = chatIn.value.trim(); if (!m) return; chatIn.value = ""; await T("t_live_chat", { p_id: id, p_msg: m }).catch(fail); refresh(); };
    chatIn.addEventListener("keydown", (e) => { if (e.key === "Enter") sendT(); });
    el.append(h("div", { class: "lv-console" }, head,
      h("div", { class: "lv-cgrid" },
        h("div", {}, h("div", { class: "lv-row2" }, preview, ctrl), pollNow, launcher, history),
        h("div", {}, people, h("div", { class: "panel lv-tchat" }, h("h3", {}, "Trò chuyện"), chatList, h("div", { class: "lv-send" }, chatIn, h("button", { class: "btn sm", onclick: sendT }, "Gửi")))))));

    // bảng mở câu hỏi nhanh
    const secRow = h("div", { class: "lv-secs" }, h("span", { class: "sub" }, "Thời gian:"), [20, 30, 45, 60, 90, 120].map((x) =>
      h("button", { type: "button", class: "chipbtn" + (x === secs ? " on" : ""), onclick: (e) => { secs = x; secRow.querySelectorAll(".chipbtn").forEach((b) => b.classList.remove("on")); e.target.classList.add("on"); } }, x + " giây")));
    let lTab = "board";
    const lBody = h("div", {});
    const lTabs = h("div", { class: "lv-ltabs" }, [["board", "Câu trên bảng (A–D)"], ["bank", "Từ ngân hàng câu hỏi"], ["type", "Tự gõ câu hỏi"]].map(([k, t]) =>
      h("button", { type: "button", class: k === lTab ? "on" : "", onclick: (e) => { lTab = k; lTabs.querySelectorAll("button").forEach((b) => b.classList.remove("on")); e.target.classList.add("on"); drawLaunch(); } }, t)));
    launcher.append(h("h3", {}, "⚡ Đưa câu hỏi nhanh lên màn hình học sinh"), lTabs, secRow, lBody);
    const openPoll = async (args) => {
      if (!st || st.session.status !== "live") return KT.toast("Bấm “Bắt đầu live” trước khi đưa câu hỏi.", "bad");
      try { const r = await T("t_live_poll", Object.assign({ p_id: id, p_seconds: secs }, args)); if (r.error) return KT.toast(r.error, "bad"); KT.toast("Đã đưa câu hỏi lên · " + secs + " giây", "ok"); refresh(); }
      catch (e) { fail(e); }
    };
    function drawLaunch() {
      lBody.innerHTML = "";
      if (lTab === "board") {
        let key = null;
        const keys = h("div", { class: "lv-keys" }, ["A", "B", "C", "D"].map((x, i) => h("button", { type: "button", class: "lv-key", onclick: (e) => { key = key === i ? null : i; keys.querySelectorAll(".lv-key").forEach((b, j) => b.classList.toggle("on", j === key)); } }, x)));
        lBody.append(h("p", { class: "sub" }, "Thầy viết câu hỏi trên bảng / màn hình live, học sinh chỉ chọn A, B, C hoặc D. Bấm vào đáp án đúng (nếu muốn chấm) rồi đưa lên."),
          keys, h("button", { class: "btn acc", onclick: () => openPoll({ p_q: "", p_o: ["A", "B", "C", "D"], p_key: key }) }, "Đưa lên ngay"));
      } else if (lTab === "type") {
        const q = h("textarea", { rows: 2, placeholder: "Nội dung câu hỏi (gõ công thức trong dấu $…$, ví dụ $x^2-1=0$)" });
        let key = 0;
        const os = [0, 1, 2, 3].map((i) => h("input", { type: "text", placeholder: "Phương án " + "ABCD"[i] }));
        const rows = h("div", { class: "lv-typeo" }, os.map((o, i) => h("label", { class: "lv-typerow" }, h("input", { type: "radio", name: "lvk", checked: i === 0, onchange: () => (key = i) }), h("b", {}, "ABCD"[i]), o)));
        lBody.append(q, h("p", { class: "sub" }, "Chọn nút tròn ở phương án đúng:"), rows,
          h("button", { class: "btn acc", onclick: () => { const o = os.map((x) => x.value.trim()).filter(Boolean); if (o.length < 2) return KT.toast("Nhập ít nhất 2 phương án.", "bad");
            openPoll({ p_q: KT.esc(q.value.trim()), p_o: os.map((x) => KT.esc(x.value.trim())).filter(Boolean), p_key: key < o.length ? key : null }); } }, "Đưa lên ngay"));
      } else {
        const gS = h("select", {}, KT.GRADES.map((g) => h("option", { value: g, selected: g === (bankG || st.session.g || (ov.classes[0] && ov.classes[0].grade)) }, "Toán " + g)));
        const lS = h("select", {});
        const list = h("div", { class: "lv-bank" });
        const fillL = () => { lS.innerHTML = ""; CUR[+gS.value].chapters.forEach((ch) => { const og = h("optgroup", { label: "Chương " + romans[ch.no] }); ch.lessons.forEach((L) => og.append(h("option", { value: L.no, selected: +gS.value === (bankG || st.session.g) && L.no === (bankL || st.session.l) }, "Bài " + L.no + ". " + L.name))); lS.append(og); }); };
        const load = async () => {
          bankG = +gS.value; bankL = +lS.value; list.innerHTML = ""; list.append(h("div", { class: "loading" }, "Đang tải…"));
          let qs; try { qs = await T("t_live_bank", { p_g: bankG, p_l: bankL }); } catch (e) { return fail(e); }
          list.innerHTML = "";
          if (!qs.length) { list.append(h("div", { class: "empty" }, "Bài này chưa có câu trắc nghiệm nhiều phương án.")); return; }
          qs.forEach((x) => list.append(h("div", { class: "lv-bq" },
            h("div", { class: "lv-bq-m" }, h("span", { class: "lvl" }, KT.LV[x.lv] || x.lv), h("span", { class: "mono sub" }, x.tag || ""),
              h("button", { class: "btn sm acc", onclick: () => openPoll({ p_qid: x.id }) }, "Đưa lên")),
            h("div", { class: "qmini", html: x.q }),
            h("ol", { class: "prev-o", type: "A" }, x.o.map((o, i) => h("li", { class: i === x.key ? "ok" : "", html: o }))))));
          const need = [...new Set(qs.flatMap((x) => [...((x.q || "") + JSON.stringify(x.o)).matchAll(/data-fig=\\?"([0-9a-f]+)/g)].map((m) => m[1])))].filter((k) => !figs[k]);
          if (need.length) { try { Object.assign(figs, await api.rpc("get_figs", { p_ids: need.slice(0, 200) })); } catch (e) { } }
          KT.typeset(list, figs);
        };
        gS.onchange = () => { fillL(); load(); }; lS.onchange = load; fillL();
        lBody.append(h("div", { class: "lv-bsel" }, gS, lS), list); load();
      }
    }

    function drawHead() {
      const s = st.session;
      head.innerHTML = "";
      head.append(h("div", { class: "review-t" },
        h("button", { class: "btn ghost sm", onclick: () => { liveCur = null; stopPoll(); render(); } }, "← Danh sách"),
        h("div", {}, h("h2", { style: "margin:0;font-size:20px" }, s.title), h("div", { class: "sub" }, lwhen(s.starts_at) + " · " + s.minutes + " phút · Lớp " + s.classes.join(", "))),
        h("span", { class: "sp" }), lstatus(s.status)));
      ctrl.innerHTML = "";
      const on = st.people.filter((p) => p.online).length, joined = st.people.filter((p) => p.joined).length;
      ctrl.append(h("div", { class: "lv-kpis" },
        h("div", {}, h("b", {}, String(on)), h("span", {}, "Đang xem")),
        h("div", {}, h("b", {}, joined + "/" + st.people.length), h("span", {}, "Đã vào lớp")),
        h("div", {}, h("b", {}, String(st.polls.length)), h("span", {}, "Câu hỏi nhanh"))));
      if (s.status === "scheduled") ctrl.append(h("button", { class: "btn lv-go", onclick: async () => { const r = await T("t_live_status", { p_id: id, p_status: "live" }).catch(fail); if (r && r.error) return KT.toast(r.error, "bad"); KT.toast("Đã mở lớp — học sinh thấy video ngay bây giờ", "ok"); refresh(); } }, "● Bắt đầu live"));
      else if (s.status === "live") ctrl.append(h("button", { class: "btn lv-stop", onclick: () => KT.confirm("Kết thúc buổi học?", "Học sinh sẽ không xem video trên web được nữa. Nhớ chuyển video trên YouTube sang <b>Riêng tư</b>.", "Kết thúc", async () => { await T("t_live_status", { p_id: id, p_status: "ended" }).catch(fail); refresh(); }) }, "■ Kết thúc buổi học"));
      else ctrl.append(h("button", { class: "btn ghost", onclick: async () => { await T("t_live_status", { p_id: id, p_status: "live" }).catch(fail); refresh(); } }, "Mở lại lớp"));
      ctrl.append(h("button", { class: "btn ghost sm", onclick: () => exportLive() }, "Xuất điểm danh (Excel)"));
      preview.innerHTML = "";
      if (s.yt_vid) preview.append(h("div", { class: "lv-video sm" }, h("iframe", { src: "https://www.youtube-nocookie.com/embed/" + s.yt_vid + "?autoplay=1&mute=1&rel=0&modestbranding=1", title: "Xem trước", allow: "autoplay; encrypted-media", allowfullscreen: "" })));
      else preview.append(h("div", { class: "lv-video sm empty" }, h("div", {}, "Chưa có link YouTube", h("br"), h("button", { class: "btn sm", onclick: () => liveForm(Object.assign({}, s, { class_ids: s.class_ids }), refresh) }, "Thêm link"))));
    }
    function drawPollNow() {
      const p = st.polls[0];
      const active = p && (p.status === "open" || (Date.now() - new Date(p.opened_at).getTime() < 600e3));
      const sig = active ? JSON.stringify([p.id, p.status, p.n, p.counts, p.fastest]) : "none";
      if (sig === pollSig) return; pollSig = sig;
      pollNow.innerHTML = ""; clearInterval(ringT);
      if (!active) { pollNow.className = "lv-tpoll hidden"; return; }
      pollNow.className = "lv-tpoll panel " + p.status;
      const on = Math.max(st.people.filter((x) => x.online).length, p.n);
      const timer = h("b", { class: "lv-tleft" });
      if (p.status === "open") { const end = Date.now() + p.left_ms; const stp = () => { const l = Math.max(0, end - Date.now()); timer.textContent = Math.ceil(l / 1000) + " giây"; if (!l) { clearInterval(ringT); refresh(); } }; stp(); ringT = setInterval(stp, 250); }
      else timer.textContent = p.status === "revealed" ? "Đã công bố" : "Hết giờ";
      const letters = p.o.every((x, i) => String(x).trim() === "ABCDEFGH"[i]);
      pollNow.append(h("div", { class: "lv-tpoll-h" }, h("span", {}, "⚡ Câu hỏi đang chạy"), timer, h("span", { class: "sp" }),
        h("span", { class: "lv-ans" }, h("b", {}, p.n + "/" + on), " đã trả lời")));
      if (p.q && !letters) pollNow.append(h("div", { class: "qmini", html: p.q }));
      const mx = Math.max(1, ...p.counts);
      pollNow.append(h("div", { class: "lv-tbars" }, p.o.map((o, i) => h("div", { class: "lv-tbar" + (p.key === i ? " ok" : "") },
        h("span", { class: "L" }, "ABCDEFGH"[i]), letters ? h("span", {}) : h("span", { class: "lv-tbar-o", html: o }),
        h("span", { class: "lv-tbar-b" }, h("i", { style: "width:" + (100 * p.counts[i] / mx) + "%" })), h("b", {}, String(p.counts[i]))))));
      const acts = h("div", { class: "lv-tpoll-a" });
      if (p.status === "open") acts.append(h("button", { class: "btn ghost sm", onclick: () => T("t_live_poll_set", { p_poll: p.id, p_action: "add30" }).then(refresh).catch(fail) }, "+30 giây"),
        h("button", { class: "btn ghost sm", onclick: () => T("t_live_poll_set", { p_poll: p.id, p_action: "close" }).then(refresh).catch(fail) }, "Dừng nhận"));
      if (p.status !== "revealed") acts.append(h("button", { class: "btn acc sm", onclick: () => T("t_live_poll_set", { p_poll: p.id, p_action: "reveal" }).then(refresh).catch(fail) }, p.key != null ? "Công bố đáp án" : "Công bố kết quả"));
      else if (p.key != null) acts.append(h("span", { class: "lv-tok" }, "✓ " + p.n_ok + "/" + p.n + " bạn đúng (" + (p.n ? Math.round(100 * p.n_ok / p.n) : 0) + "%)" + (p.fastest.length ? " · Nhanh nhất: " + p.fastest.join(", ") : "")));
      pollNow.append(acts);
      KT.typeset(pollNow, figs);
    }
    function drawHistory() {
      history.innerHTML = "";
      const done = st.polls.filter((p) => p.key != null && p.status !== "open");
      if (!done.length) return;
      history.append(h("div", { class: "section-t" }, "Các câu hỏi nhanh trong buổi"));
      done.forEach((p, i) => history.append(h("div", { class: "lv-hrow" }, h("b", {}, "Câu " + (done.length - i)),
        h("span", { class: "lv-hq", html: p.q ? p.q.replace(/<[^>]+>/g, " ").slice(0, 90) : "Câu trên bảng · đáp án " + "ABCD"[p.key] }),
        h("span", { class: "pill " + (p.n && p.n_ok / p.n >= 0.7 ? "ok" : p.n && p.n_ok / p.n >= 0.4 ? "warn" : "bad") }, p.n_ok + "/" + p.n + " đúng"))));
    }
    function drawPeople() {
      people.innerHTML = "";
      const on = st.people.filter((p) => p.online).length;
      people.append(h("h3", {}, "Điểm danh ", h("span", { class: "sub" }, on + " đang xem · " + st.people.filter((p) => p.joined).length + "/" + st.people.length + " đã vào")));
      const ul = h("div", { class: "lv-plist" });
      st.people.forEach((p) => ul.append(h("div", { class: "lv-p" + (p.online ? " on" : p.joined ? " left" : " no") },
        h("i", { class: "dot", title: p.online ? "Đang xem" : p.joined ? "Đã rời lớp" : "Chưa vào" }),
        h("div", { class: "lv-p-n" }, h("b", {}, p.name), h("span", {}, p.code + (st.session.classes.length > 1 ? " · " + p.class : ""))),
        p.dup ? h("span", { class: "flag hi", title: "Tài khoản này mở lớp học ở hai nơi cùng lúc " + p.dup + " lần — có thể đã đưa tài khoản cho người khác" }, "⚠ 2 nơi") : null,
        h("span", { class: "lv-p-s" }, p.joined ? mmss(p.seconds) : "–"),
        h("span", { class: "lv-p-s" }, p.answered ? p.correct + "/" + p.answered : ""))));
      people.append(ul);
    }
    function addChat(list) {
      (list || []).forEach((c) => {
        const old = chatList.querySelector('[data-id="' + c.id + '"]');
        const node = h("div", { class: "lv-msg" + (c.t ? " t" : "") + (c.hidden ? " hid" : ""), "data-id": c.id },
          h("div", { class: "lv-msg-h" }, c.t ? h("span", { class: "lv-tbadge" }, "Thầy") : h("b", {}, c.name), h("time", {}, new Date(c.at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })),
            c.t ? null : h("button", { class: "lv-hide", title: c.hidden ? "Hiện lại" : "Ẩn tin nhắn này với học sinh", onclick: () => T("t_live_chat", { p_id: id, p_hide: c.id }).then(() => { lastChat = Math.min(lastChat, c.id - 1); refresh(); }).catch(fail) }, c.hidden ? "Hiện" : "Ẩn")),
          h("div", { class: "lv-msg-b" }, c.msg));
        if (old) old.replaceWith(node); else { chatList.append(node); }
        lastChat = Math.max(lastChat, c.id);
      });
      if (list && list.length) chatList.scrollTop = chatList.scrollHeight;
    }
    function exportLive() {
      const rows = [["Mã HS", "Họ tên", "Lớp", "Tham gia", "Thời gian xem (phút)", "Câu đã trả lời", "Câu đúng", "Mở 2 nơi"]].concat(st.people.map((p) =>
        [p.code, p.name, p.class, p.joined ? "Có" : "Không", p.joined ? Math.round(p.seconds / 60) : "", p.answered, p.correct, p.dup || ""]));
      download("DiemDanh_" + st.session.title.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40) + ".csv", rows);
    }
    let firstDraw = true;
    async function refresh() {
      try {
        const r = await T("t_live_state", { p_id: id, p_after: lastChat });
        if (r.error) { KT.toast(r.error, "bad"); liveCur = null; stopPoll(); render(); return; }
        const changedStatus = !st || st.session.status !== r.session.status || st.session.yt_vid !== r.session.yt_vid;
        st = r;
        if (changedStatus || firstDraw) drawHead(); else {
          const on = st.people.filter((p) => p.online).length, joined = st.people.filter((p) => p.joined).length;
          const k = ctrl.querySelectorAll(".lv-kpis b"); if (k.length) { k[0].textContent = on; k[1].textContent = joined + "/" + st.people.length; k[2].textContent = st.polls.length; }
        }
        if (firstDraw) drawLaunch();
        firstDraw = false;
        drawPollNow(); drawHistory(); drawPeople(); addChat(r.chat);
      } catch (e) { fail(e); stopPoll(); }
    }
    await refresh();
    stopPoll();
    poll = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 3000);
  }

  /* ---------------- VIDEO ÔN TẬP ---------------- */
  let vidGrade = null;
  // ===== học phí hàng tháng =====
  const FEE_ST = { paid: "Đã đóng", partial: "Đóng thiếu", late: "Quá hạn", unpaid: "Chưa đóng", free: "Miễn", nofee: "Chưa đặt mức" };
  const vnd = (n) => KT.num(n || 0) + " đ";
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const mFirst = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const mName = (m) => { const d = new Date(m + "T00:00:00"); return "Tháng " + (d.getMonth() + 1) + "/" + d.getFullYear(); };
  const dShort = (s) => { const d = new Date(s + "T00:00:00"); return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear(); };
  const ADJ = { pct: "Giảm theo %", amt: "Giảm số tiền", fixed: "Mức riêng", free: "Miễn học phí" };
  const adjText = (a) => !a ? "" : a.kind === "pct" ? "Giảm " + a.value + "%" : a.kind === "amt" ? "Giảm " + vnd(a.value) : a.kind === "fixed" ? "Mức riêng " + vnd(a.value) : "Miễn học phí";
  const moneyInput = (id, v) => {
    const i = h("input", { id, type: "text", inputmode: "numeric", value: v ? KT.num(v) : "", placeholder: "0", autocomplete: "off" });
    i.addEventListener("input", () => { const n = +i.value.replace(/\D/g, ""); i.value = n ? KT.num(n) : ""; });
    i.num = () => +String(i.value).replace(/\D/g, "") || 0;
    return i;
  };
  let feeMonth = mFirst(new Date()), feeClass = "", feeFilter = "all", feeQ = "";
  /* ---------------- ĐIỂM LÀM BÀI: mỗi bài tự luyện / đề có sẵn của học sinh dùng 1 điểm ---------------- */
  let crClass = "", crQ = "";
  async function tabCredits(el) {
    el.innerHTML = "";
    if (ov.me && ov.me.role === "admin" && KT.shop) el.append(KT.shop.teacher({ T, fail }));
    let rows;
    try { rows = await T("t_credits", { p_class: crClass ? +crClass : null }); } catch (e) { fail(e); return; }
    const picked = new Set();
    el.append(h("div", { class: "note" }, "Mỗi lần học sinh bắt đầu một bài tự luyện (mục Học tập) hoặc một đề có sẵn sẽ bị trừ 1 điểm; làm tiếp bài đang dở không bị trừ. "
      + "Bài thầy cô giao, Ôn câu sai, Nhiệm vụ hôm nay và Bài bổ sung không dùng điểm. Hết điểm thì em không mở được bài tự luyện mới."));
    const sel = h("select", { "aria-label": "Lọc theo lớp", onchange: (e) => { crClass = e.target.value; tabCredits(el); } }, h("option", { value: "" }, "Tất cả lớp"),
      ov.classes.map((c) => h("option", { value: String(c.id), selected: String(c.id) === crClass }, c.name + " (" + c.n + " HS)")));
    const q = h("input", { type: "search", placeholder: "Tìm tên hoặc mã học sinh", value: crQ, "aria-label": "Tìm học sinh" });
    const amt = h("input", { type: "number", value: 10, min: -1000, max: 1000, "aria-label": "Số điểm cấp", style: "width:90px" });
    const pickInfo = h("span", { class: "sub" });
    const giveSel = h("button", { class: "btn sm", disabled: true, onclick: () => give([...picked], +amt.value, "Cấp cho " + picked.size + " em") }, "Cấp cho các em đã chọn");
    const giveAll = h("button", { class: "btn ghost sm", onclick: () => { const ids = shown().map((r) => r.id); if (!ids.length) return;
      KT.confirm("Cấp điểm cho " + ids.length + " em?", "Mỗi em " + (+amt.value > 0 ? "được cộng " : "bị trừ ") + "<b>" + Math.abs(+amt.value) + " điểm</b>.", "Cấp điểm", () => give(ids, +amt.value, "")); } }, "Cấp cho cả danh sách");
    const tot = rows.reduce((a, r) => a + r.credits, 0), out = rows.filter((r) => r.credits <= 0).length, used = rows.reduce((a, r) => a + r.used, 0);
    const kpi = (n, l, cls) => h("div", { class: "kpi " + (cls || "") }, h("div", { class: "n" }, n), h("div", { class: "l" }, l));
    el.append(h("div", { class: "kpis" }, kpi(rows.length, "Học sinh"), kpi(KT.num(tot), "Tổng điểm còn lại"), kpi(KT.num(used), "Điểm đã dùng"), kpi(out, "Em đã hết điểm", out ? "warn" : "")));
    el.append(h("div", { class: "fee-filter cr-tools" }, sel, q, h("span", { class: "cr-amt" }, h("label", {}, "Số điểm"), amt), giveSel, giveAll, pickInfo));
    const tbody = h("tbody");
    const all = h("input", { type: "checkbox", "aria-label": "Chọn tất cả", onchange: (e) => { shown().forEach((r) => (e.target.checked ? picked.add(r.id) : picked.delete(r.id))); draw(); } });
    el.append(h("div", { class: "tbl-wrap" }, h("table", { class: "tbl cr-tbl" }, h("thead", {}, h("tr", {}, h("th", {}, all), h("th", {}, "Học sinh"), h("th", {}, "Lớp"),
      h("th", { class: "r" }, "Còn lại"), h("th", { class: "r" }, "Đã dùng"), h("th", {}, "Dùng gần nhất"), h("th", {}, ""))), tbody)));
    const fold = (x) => String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
    const shown = () => { const k = fold(crQ); return rows.filter((r) => !k || fold(r.name).includes(k) || r.code.toLowerCase().includes(k)); };
    q.addEventListener("input", () => { crQ = q.value; draw(); });
    async function give(ids, d, note) {
      if (!ids.length) return KT.toast("Chưa chọn học sinh nào.", "bad");
      if (!d || Math.abs(d) > 1000) return KT.toast("Nhập số điểm khác 0 (có thể âm để bớt).", "bad");
      try { const r = await T("t_credit_give", { p_ids: ids, p_delta: Math.round(d), p_note: note || "" }); KT.toast((d > 0 ? "Đã cấp " : "Đã bớt ") + Math.abs(d) + " điểm cho " + r.n + " em", "ok"); tabCredits(el); }
      catch (e) { fail(e); }
    }
    function customModal(r) {
      const n = h("input", { type: "number", id: "crN", value: 10, min: -1000, max: 1000 }), note = h("input", { id: "crNote", placeholder: "VD: Thưởng tuần học tốt" });
      const close = KT.modal([h("h3", {}, "Điểm làm bài · " + r.name), h("p", { class: "sub" }, "Em đang còn " + r.credits + " điểm. Nhập số âm để bớt điểm."),
        h("div", { class: "form" }, h("div", {}, h("label", { for: "crN" }, "Số điểm cộng thêm"), n), h("div", {}, h("label", { for: "crNote" }, "Ghi chú (không bắt buộc)"), note)),
        h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"), h("button", { class: "btn", onclick: () => { close(); give([r.id], +n.value, note.value.trim()); } }, "Lưu"))]);
    }
    async function histModal(r) {
      let log; try { log = await T("t_credit_log", { p_student: r.id }); } catch (e) { return fail(e); }
      KT.modal(h("div", { class: "cr-hist" }, h("h3", {}, r.name + " · còn " + r.credits + " điểm"),
        log.length ? h("ul", { class: "cr-list" }, log.map((l) => h("li", {}, h("span", { class: "cr-d " + (l.d > 0 ? "up" : "dn") }, (l.d > 0 ? "+" : "") + l.d),
          h("div", {}, h("b", {}, l.reason || (l.d > 0 ? "Cấp thêm" : "Bài tự luyện")), h("small", {}, KT.dt(l.at) + (l.by ? ", " + l.by : "") + ", còn " + l.bal + " điểm")))))
          : h("p", { class: "sub" }, "Chưa có thay đổi nào.")), { wide: false });
    }
    function draw() {
      tbody.innerHTML = "";
      const list = shown();
      list.forEach((r) => {
        const cb = h("input", { type: "checkbox", checked: picked.has(r.id), "aria-label": "Chọn " + r.name, onchange: (e) => { e.target.checked ? picked.add(r.id) : picked.delete(r.id); upd(); } });
        tbody.append(h("tr", { class: r.credits <= 0 ? "cr-out" : "" }, h("td", {}, cb), h("td", {}, h("b", {}, r.name), h("div", { class: "sub mono" }, r.code)), h("td", {}, r.class || ""),
          h("td", { class: "r" }, h("span", { class: "cr-left" + (r.credits <= 0 ? " out" : r.credits <= 2 ? " low" : "") }, String(r.credits))),
          h("td", { class: "r" }, String(r.used)), h("td", {}, r.last ? KT.dt(r.last) : h("span", { class: "sub" }, "Chưa dùng")),
          h("td", { class: "cr-act" }, h("button", { class: "btn ghost sm", onclick: () => give([r.id], 5, "") }, "+5"), h("button", { class: "btn ghost sm", onclick: () => give([r.id], 10, "") }, "+10"),
            h("button", { class: "btn ghost sm", onclick: () => customModal(r) }, "Khác…"), h("button", { class: "linkbtn", onclick: () => histModal(r) }, "Lịch sử"))));
      });
      if (!list.length) tbody.append(h("tr", {}, h("td", { colspan: 7, class: "empty" }, rows.length ? "Không có học sinh nào khớp." : "Lớp chưa có học sinh.")));
      all.checked = list.length > 0 && list.every((r) => picked.has(r.id));
      upd();
    }
    function upd() { giveSel.disabled = !picked.size; pickInfo.textContent = picked.size ? "Đã chọn " + picked.size + " em" : ""; }
    draw();
  }

  async function tabFees(el) {
    el.innerHTML = "";
    let d, classes;
    try { [d, classes] = await Promise.all([T("t_fee_month", { p_month: ymd(feeMonth) }), T("t_fee_classes")]); } catch (e) { fail(e); return; }
    const rows = d.rows || [];
    const noFee = classes.filter((c) => c.n && !c.amount);
    const nav = h("div", { class: "fee-nav" },
      h("button", { class: "btn ghost sm", "aria-label": "Tháng trước", onclick: () => { feeMonth = new Date(feeMonth.getFullYear(), feeMonth.getMonth() - 1, 1); tabFees(el); } }, "‹"),
      h("b", { class: "fee-m" }, mName(ymd(feeMonth))),
      h("button", { class: "btn ghost sm", "aria-label": "Tháng sau", onclick: () => { feeMonth = new Date(feeMonth.getFullYear(), feeMonth.getMonth() + 1, 1); tabFees(el); } }, "›"),
      ymd(feeMonth) !== ymd(mFirst(new Date())) ? h("button", { class: "btn ghost sm", onclick: () => { feeMonth = mFirst(new Date()); tabFees(el); } }, "Tháng này") : null,
      h("span", { class: "fee-sp" }),
      h("button", { class: "btn ghost sm", onclick: () => feeClassModal(classes, () => tabFees(el)) }, "Cài học phí các lớp"),
      h("button", { class: "btn ghost sm", onclick: () => feeExcel(rows) }, "Xuất Excel"));
    el.append(nav);
    if (noFee.length) el.append(h("div", { class: "note" }, "Lớp chưa đặt mức học phí: " + noFee.map((c) => c.name).join(", ") + ". ",
      h("button", { class: "linkbtn", onclick: () => feeClassModal(classes, () => tabFees(el)) }, "Đặt mức ngay")));
    // số liệu tháng
    const inCls = rows.filter((r) => !feeClass || String(r.class_id) === feeClass);
    const bill = inCls.filter((r) => r.status !== "nofee");
    const exp = bill.reduce((a, r) => a + r.amount, 0), got = bill.reduce((a, r) => a + Math.min(r.paid, r.amount || r.paid), 0);
    const paidN = bill.filter((r) => r.status === "paid" || r.status === "free").length, lateN = bill.filter((r) => r.status === "late").length;
    const kpi = (n, l, cls) => h("div", { class: "kpi " + (cls || "") }, h("div", { class: "n" }, n), h("div", { class: "l" }, l));
    el.append(h("div", { class: "kpis fee-kpis" }, kpi(vnd(exp), "Phải thu"), kpi(vnd(got), "Đã thu", "ok"), kpi(vnd(Math.max(0, exp - got)), "Còn phải thu", exp - got > 0 ? "warn" : ""),
      kpi(paidN + "/" + bill.length, "Em đã đóng đủ" + (lateN ? ", " + lateN + " em quá hạn" : ""))));
    // bộ lọc
    const sel = h("select", { "aria-label": "Lọc theo lớp", onchange: (e) => { feeClass = e.target.value; tabFees(el); } }, h("option", { value: "" }, "Tất cả lớp"),
      classes.map((c) => h("option", { value: String(c.id), selected: String(c.id) === feeClass }, c.name)));
    const q = h("input", { type: "search", placeholder: "Tìm tên hoặc mã học sinh", value: feeQ, "aria-label": "Tìm học sinh" });
    const chips = h("div", { class: "chips" }, [["all", "Tất cả"], ["owe", "Chưa đóng đủ"], ["late", "Quá hạn"], ["paid", "Đã đóng"]].map(([k, l]) =>
      h("button", { class: "chip" + (feeFilter === k ? " on" : ""), onclick: () => { feeFilter = k; draw(); chips.querySelectorAll(".chip").forEach((b, i) => b.classList.toggle("on", ["all", "owe", "late", "paid"][i] === k)); } }, l)));
    el.append(h("div", { class: "fee-filter" }, sel, q, chips));
    const tbody = h("tbody");
    const table = h("div", { class: "tbl-wrap" }, h("table", { class: "tbl fee-tbl" }, h("thead", {}, h("tr", {}, h("th", {}, "Học sinh"), h("th", {}, "Lớp"), h("th", { class: "r" }, "Học phí"), h("th", { class: "r" }, "Đã đóng"), h("th", {}, "Trạng thái"), h("th", {}, ""))), tbody));
    el.append(table);
    q.addEventListener("input", () => { feeQ = q.value; draw(); });
    function draw() {
      tbody.innerHTML = "";
      const fold = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase(); const k = fold(feeQ);
      const list = inCls.filter((r) => (feeFilter === "all" || (feeFilter === "owe" && ["unpaid", "late", "partial"].includes(r.status)) || (feeFilter === "late" && r.status === "late") || (feeFilter === "paid" && ["paid", "free"].includes(r.status)))
        && (!k || (fold(r.name).includes(k) || r.code.toLowerCase().includes(k))));
      if (!list.length) { tbody.append(h("tr", {}, h("td", { colspan: 6, class: "empty" }, rows.length ? "Không có học sinh nào khớp bộ lọc." : "Chưa có học sinh nào trong các lớp của thầy."))); return; }
      list.forEach((r) => {
        const left = Math.max(0, r.amount - r.paid);
        tbody.append(h("tr", { class: "fs-row fs-" + r.status },
          h("td", {}, h("b", {}, r.name), h("small", { class: "sub" }, " " + r.code), r.adj ? h("div", { class: "fee-adj" }, adjText(r.adj)) : null),
          h("td", {}, r.class || "–"),
          h("td", { class: "r" }, r.status === "nofee" ? "–" : vnd(r.amount), r.manual ? h("small", { class: "sub", title: "Thầy đã sửa tay" }, " ✎") : null),
          h("td", { class: "r" }, r.paid ? vnd(r.paid) : "–", r.last ? h("div", { class: "sub" }, dShort(r.last)) : null),
          h("td", {}, h("span", { class: "fee-badge fs-" + r.status }, FEE_ST[r.status]), left && r.status !== "nofee" ? h("div", { class: "sub" }, "Còn " + vnd(left)) : null),
          h("td", { class: "fee-act" },
            left > 0 && r.status !== "nofee" ? h("button", { class: "btn sm", onclick: () => feePayModal(r, () => tabFees(el)) }, "Thu tiền") : null,
            h("button", { class: "btn ghost sm", onclick: () => feeRowModal(r, () => tabFees(el)) }, r.pays.length ? "Chi tiết" : "Sửa"))));
      });
    }
    draw();
    el.append(await feeReport());
  }
  function feeClassModal(classes, done) {
    const rowsEl = classes.map((c) => {
      const a = moneyInput("fa" + c.id, c.amount), dd = h("input", { type: "number", min: 1, max: 28, value: c.due_day, "aria-label": "Hạn đóng lớp " + c.name });
      return { c, a, dd, el: h("tr", {}, h("td", {}, h("b", {}, c.name), h("small", { class: "sub" }, " " + c.n + " em")), h("td", {}, a), h("td", {}, dd)) };
    });
    const close = KT.modal(h("div", {}, h("h3", {}, "Học phí các lớp"),
      h("p", { class: "sub" }, "Mức học phí mỗi tháng của từng lớp. Em nào được giảm hay miễn thì thầy chỉnh riêng ở nút Sửa của em đó. Đổi mức thì các phiếu tháng này chưa thu đồng nào sẽ tự tính lại."),
      h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, h("th", {}, "Lớp"), h("th", {}, "Học phí/tháng (đ)"), h("th", {}, "Hạn đóng (ngày)"))), h("tbody", {}, rowsEl.map((x) => x.el)))),
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"),
        h("button", { class: "btn", onclick: async () => {
          try {
            for (const x of rowsEl) if (x.a.num() !== x.c.amount || +x.dd.value !== x.c.due_day) await T("t_fee_class_set", { p_class: x.c.id, p_amount: x.a.num(), p_due: +x.dd.value || 10 });
            close(); KT.toast("Đã lưu học phí các lớp", "ok"); done();
          } catch (e) { fail(e); }
        } }, "Lưu"))), { wide: true });
  }
  function feePayModal(r, done) {
    const left = Math.max(0, r.amount - r.paid);
    const amt = moneyInput("fpA", left), on = h("input", { id: "fpD", type: "date", value: ymd(new Date()) });
    const met = h("select", { id: "fpM" }, h("option", { value: "cash" }, "Tiền mặt"), h("option", { value: "bank" }, "Chuyển khoản"));
    const note = h("input", { id: "fpN", maxlength: 200, placeholder: "Không bắt buộc" });
    const close = KT.modal(h("div", {}, h("h3", {}, "Thu học phí: " + r.name),
      h("p", { class: "sub" }, mName(String(d0(r))) + ". Học phí " + vnd(r.amount) + (r.paid ? ", đã đóng " + vnd(r.paid) : "") + ", còn " + vnd(left) + "."),
      h("div", { class: "form" },
        h("div", {}, h("label", { for: "fpA" }, "Số tiền nhận (đ)"), amt), h("div", {}, h("label", { for: "fpD" }, "Ngày nhận"), on),
        h("div", {}, h("label", { for: "fpM" }, "Hình thức"), met), h("div", {}, h("label", { for: "fpN" }, "Ghi chú"), note)),
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"),
        h("button", { class: "btn", onclick: async () => {
          if (amt.num() <= 0) { KT.toast("Nhập số tiền nhận", "bad"); return; }
          try { const rc = await T("t_fee_pay", { p_bill: r.bill, p_amount: amt.num(), p_on: on.value || null, p_method: met.value, p_note: note.value.trim() }); close(); done(); receiptModal(rc); }
          catch (e) { fail(e); }
        } }, "Ghi nhận và lập biên nhận"))));
  }
  const d0 = (r) => ymd(feeMonth);
  function feeRowModal(r, done) {
    const amt = moneyInput("fbA", r.amount), note = h("input", { id: "fbN", maxlength: 200, value: r.note || "", placeholder: "Không bắt buộc" });
    const kind = h("select", { id: "fjK" }, h("option", { value: "none" }, "Không giảm"), Object.keys(ADJ).map((k) => h("option", { value: k, selected: r.adj && r.adj.kind === k }, ADJ[k])));
    const val = h("input", { id: "fjV", type: "text", inputmode: "numeric", value: r.adj && r.adj.kind !== "free" ? KT.num(r.adj.value) : "", placeholder: "VD: 20 (%) hoặc 100.000 (đ)" });
    const jn = h("input", { id: "fjN", maxlength: 200, value: (r.adj && r.adj.note) || "", placeholder: "VD: anh chị em cùng học" });
    const pays = r.pays || [];
    const close = KT.modal(h("div", { class: "fee-row" }, h("h3", {}, r.name + " (" + r.code + ")"), h("p", { class: "sub" }, (r.class ? "Lớp " + r.class + ". " : "") + mName(ymd(feeMonth)) + ": " + FEE_ST[r.status] + "."),
      pays.length ? h("div", {}, h("h4", {}, "Các lần đã đóng"), h("ul", { class: "fee-pays" }, pays.map((p) => h("li", {},
        h("span", {}, dShort(p.on) + ": " + vnd(p.amount) + (p.method === "bank" ? " (chuyển khoản)" : " (tiền mặt)") + (p.note ? ", " + p.note : "")),
        h("span", {}, h("button", { class: "btn ghost sm", onclick: async () => { try { receiptModal(await T("t_fee_receipt", { p_payment: p.id })); } catch (e) { fail(e); } } }, "Biên nhận"),
          h("button", { class: "btn ghost sm danger", onclick: () => KT.confirm("Huỷ khoản thu này?", "Khoản " + vnd(p.amount) + " ngày " + dShort(p.on) + " sẽ bị xoá, biên nhận " + p.no + " không còn giá trị.", "Huỷ khoản thu", async () => { try { await T("t_fee_pay_undo", { p_payment: p.id }); close(); done(); KT.toast("Đã huỷ khoản thu", "ok"); } catch (e) { fail(e); } }) }, "Huỷ")))))) : null,
      h("h4", {}, "Học phí tháng này"),
      h("div", { class: "form" }, h("div", {}, h("label", { for: "fbA" }, "Số tiền (đ)"), amt), h("div", {}, h("label", { for: "fbN" }, "Ghi chú"), note),
        h("div", { class: "full" }, h("button", { class: "btn ghost sm", onclick: async () => { try { await T("t_fee_bill_set", { p_bill: r.bill, p_amount: amt.num(), p_note: note.value.trim() }); close(); done(); KT.toast("Đã sửa học phí tháng này", "ok"); } catch (e) { fail(e); } } }, "Lưu số tiền tháng này"),
          r.manual ? h("button", { class: "btn ghost sm", style: "margin-left:8px", onclick: async () => { try { await T("t_fee_bill_set", { p_bill: r.bill, p_amount: 0, p_note: note.value.trim(), p_auto: true }); close(); done(); } catch (e) { fail(e); } } }, "Tính lại theo mức lớp") : null)),
      h("h4", {}, "Giảm hoặc miễn học phí (áp dụng mọi tháng)"),
      h("div", { class: "form" }, h("div", {}, h("label", { for: "fjK" }, "Kiểu"), kind), h("div", {}, h("label", { for: "fjV" }, "Mức giảm"), val), h("div", { class: "full" }, h("label", { for: "fjN" }, "Lí do"), jn),
        h("div", { class: "full" }, h("button", { class: "btn sm", onclick: async () => {
          try { await T("t_fee_adjust_set", { p_student: r.sid, p_kind: kind.value, p_value: +String(val.value).replace(/\D/g, "") || 0, p_note: jn.value.trim() }); close(); done(); KT.toast("Đã lưu mức giảm. Các tháng chưa thu sẽ tính theo mức mới.", "ok"); }
          catch (e) { fail(e); }
        } }, "Lưu mức giảm")))), { wide: true });
  }
  function receiptModal(rc) {
    const body = () => '<div class="rc"><div class="rc-h"><b>KIẾN HỌC TOÁN</b><span>Thầy Lê Văn Hùng · 0938 829 686</span></div>'
      + '<h2>BIÊN NHẬN HỌC PHÍ</h2><p class="rc-no">Số: ' + esc(rc.no) + '</p><table>'
      + '<tr><td>Học sinh</td><td><b>' + esc(rc.name) + '</b> (' + esc(rc.code) + ')</td></tr>'
      + (rc.class ? '<tr><td>Lớp</td><td>' + esc(rc.class) + '</td></tr>' : '')
      + '<tr><td>Học phí</td><td>' + mName(rc.month) + ': ' + vnd(rc.bill_amount) + '</td></tr>'
      + '<tr><td>Số tiền nhận</td><td><b>' + vnd(rc.amount) + '</b></td></tr>'
      + '<tr><td>Hình thức</td><td>' + (rc.method === 'bank' ? 'Chuyển khoản' : 'Tiền mặt') + '</td></tr>'
      + '<tr><td>Ngày nhận</td><td>' + dShort(rc.on) + '</td></tr>'
      + '<tr><td>Tình trạng</td><td>' + (rc.paid_total >= rc.bill_amount ? 'Đã đóng đủ học phí ' + mName(rc.month).toLowerCase() : 'Còn thiếu ' + vnd(rc.bill_amount - rc.paid_total)) + '</td></tr>'
      + (rc.note ? '<tr><td>Ghi chú</td><td>' + esc(rc.note) + '</td></tr>' : '')
      + '</table><div class="rc-sign"><span>Người nộp</span><span>Người nhận<br><br><br><b>' + esc(rc.teacher || '') + '</b></span></div></div>';
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const print = () => {
      const f = h("iframe", { style: "position:fixed;right:0;bottom:0;width:0;height:0;border:0", "aria-hidden": "true" });
      document.body.append(f);
      const doc = f.contentDocument;
      doc.open(); doc.write('<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Biên nhận ' + esc(rc.no) + '</title><style>' + RC_CSS + '@page{size:A5;margin:12mm}body{margin:0}</style></head><body>' + body() + '</body></html>'); doc.close();
      setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 1500); }, 250);
    };
    const close = KT.modal(h("div", {}, h("div", { class: "rc-wrap", html: '<style>' + RC_CSS + '</style>' + body() }),
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Đóng"), h("button", { class: "btn", onclick: print }, "In biên nhận"))), { wide: true });
  }
  const RC_CSS = '.rc{font-family:"Be Vietnam Pro",Arial,sans-serif;color:#1d1934;background:#fff;max-width:520px;margin:0 auto;padding:22px 24px;border:1.5px solid #1d1934;border-radius:6px}'
    + '.rc-h{display:flex;justify-content:space-between;gap:10px;font-size:12px;border-bottom:1px solid #ccc;padding-bottom:8px}.rc h2{text-align:center;margin:16px 0 2px;font-size:20px;letter-spacing:.04em}'
    + '.rc-no{text-align:center;margin:0 0 12px;font-size:12px;color:#555}.rc table{width:100%;border-collapse:collapse;font-size:14px}.rc td{padding:6px 4px;border-bottom:1px dotted #bbb;vertical-align:top}'
    + '.rc td:first-child{width:36%;color:#555}.rc-sign{display:flex;justify-content:space-around;text-align:center;margin-top:18px;font-size:13px;min-height:80px}';
  async function feeReport() {
    const to = mFirst(new Date()), from = new Date(to.getFullYear(), to.getMonth() - 5, 1);
    let rep = [];
    try { rep = await T("t_fee_report", { p_from: ymd(from), p_to: ymd(to) }); } catch (e) { return h("div"); }
    const by = {};
    rep.forEach((r) => { const m = by[r.month] || (by[r.month] = { month: r.month, exp: 0, got: 0, n: 0, paid: 0, cls: [] }); m.exp += +r.expected; m.got += Math.min(+r.collected, +r.expected || +r.collected); m.n += r.n; m.paid += r.paid_n; m.cls.push(r); });
    const ms = Object.values(by).sort((a, b) => (a.month < b.month ? 1 : -1));
    const box = h("div", { class: "panel fee-rep" }, h("div", { class: "fee-rep-h" }, h("h3", {}, "Báo cáo thu 6 tháng gần đây"), ms.length ? h("button", { class: "btn ghost sm", onclick: () => feeExcel(null, ms) }, "Xuất báo cáo Excel") : null));
    if (!ms.length) { box.append(h("p", { class: "sub" }, "Chưa có dữ liệu. Báo cáo sẽ có sau khi thầy đặt học phí và ghi nhận các khoản thu.")); return box; }
    const max = Math.max(...ms.map((m) => m.exp), 1);
    box.append(h("div", { class: "fee-bars", role: "img", "aria-label": "Đã thu so với phải thu theo tháng" }, ms.slice().reverse().map((m) =>
      h("div", { class: "fee-bar" }, h("div", { class: "fb-col", title: mName(m.month) + ": thu " + vnd(m.got) + " / " + vnd(m.exp) },
        h("i", { class: "fb-exp", style: "height:" + Math.round(m.exp / max * 100) + "%" }), h("i", { class: "fb-got", style: "height:" + Math.round(m.got / max * 100) + "%" })),
        h("small", {}, mName(m.month).replace("Tháng ", "T"))))),
      h("div", { class: "fee-legend" }, h("span", { class: "lg-got" }, "Đã thu"), h("span", { class: "lg-exp" }, "Phải thu")));
    box.append(h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, h("th", {}, "Tháng"), h("th", { class: "r" }, "Phải thu"), h("th", { class: "r" }, "Đã thu"), h("th", { class: "r" }, "Còn nợ"), h("th", { class: "r" }, "Đã đóng đủ"))),
      h("tbody", {}, ms.map((m) => [h("tr", { class: "fee-mrow" }, h("td", {}, h("b", {}, mName(m.month))), h("td", { class: "r" }, vnd(m.exp)), h("td", { class: "r" }, vnd(m.got)), h("td", { class: "r" }, vnd(Math.max(0, m.exp - m.got))), h("td", { class: "r" }, m.paid + "/" + m.n)),
        m.cls.map((c) => h("tr", { class: "fee-crow" }, h("td", {}, "Lớp " + (c.class || "?")), h("td", { class: "r" }, vnd(c.expected)), h("td", { class: "r" }, vnd(Math.min(+c.collected, +c.expected || +c.collected))), h("td", { class: "r" }, vnd(Math.max(0, c.expected - c.collected))), h("td", { class: "r" }, c.paid_n + "/" + c.n)))]).flat(2)))));
    return box;
  }
  // xuất Excel: tải thư viện SheetJS khi cần
  let xlsxP = null;
  const loadXlsx = () => xlsxP || (xlsxP = new Promise((ok, bad) => { if (window.XLSX) return ok(window.XLSX); const s = document.createElement("script"); s.src = "/assets/vendor/xlsx.full.min.js"; /* SheetJS 0.18.5 chép nguyên từ cdnjs (SRI khớp): CSP không cần host ngoài */ s.onload = () => ok(window.XLSX); s.onerror = () => { xlsxP = null; bad(new Error("Không tải được thư viện Excel")); }; document.head.append(s); }));
  async function feeExcel(rows, months) {
    let X; try { X = await loadXlsx(); } catch (e) { KT.toast("Không tải được công cụ xuất Excel, thầy kiểm tra mạng rồi thử lại.", "bad"); return; }
    const wb = X.utils.book_new();
    const tag = mName(ymd(feeMonth)).replace("Tháng ", "T").replace("/", "-");
    if (rows) {
      const data = rows.map((r) => ({ "Mã HS": r.code, "Họ tên": r.name, "Lớp": r.class || "", "Học phí": r.amount, "Đã đóng": r.paid, "Còn thiếu": Math.max(0, r.amount - r.paid), "Trạng thái": FEE_ST[r.status], "Ngày đóng gần nhất": r.last ? dShort(r.last) : "", "Giảm/miễn": adjText(r.adj), "SĐT": r.phone || "", "Ghi chú": r.note || "" }));
      const ws = X.utils.json_to_sheet(data); ws["!cols"] = [10, 24, 8, 12, 12, 12, 12, 14, 18, 14, 24].map((w) => ({ wch: w }));
      X.utils.book_append_sheet(wb, ws, tag);
      const pays = []; rows.forEach((r) => (r.pays || []).forEach((p) => pays.push({ "Số biên nhận": p.no, "Ngày": dShort(p.on), "Mã HS": r.code, "Họ tên": r.name, "Lớp": r.class || "", "Số tiền": p.amount, "Hình thức": p.method === "bank" ? "Chuyển khoản" : "Tiền mặt", "Ghi chú": p.note || "" })));
      if (pays.length) { const w2 = X.utils.json_to_sheet(pays); w2["!cols"] = [16, 12, 10, 24, 8, 12, 14, 24].map((w) => ({ wch: w })); X.utils.book_append_sheet(wb, w2, "Các khoản thu"); }
      X.writeFile(wb, "HocPhi_" + tag + ".xlsx");
    } else {
      const data = []; months.forEach((m) => { data.push({ "Tháng": mName(m.month), "Lớp": "Tất cả", "Phải thu": m.exp, "Đã thu": m.got, "Còn nợ": Math.max(0, m.exp - m.got), "Số em": m.n, "Đã đóng đủ": m.paid });
        m.cls.forEach((c) => data.push({ "Tháng": mName(m.month), "Lớp": c.class || "", "Phải thu": +c.expected, "Đã thu": Math.min(+c.collected, +c.expected || +c.collected), "Còn nợ": Math.max(0, c.expected - c.collected), "Số em": c.n, "Đã đóng đủ": c.paid_n })); });
      const ws = X.utils.json_to_sheet(data); ws["!cols"] = [14, 10, 14, 14, 14, 8, 10].map((w) => ({ wch: w }));
      X.utils.book_append_sheet(wb, ws, "Báo cáo"); X.writeFile(wb, "BaoCaoHocPhi.xlsx");
    }
  }
  // video bắt buộc: học sinh lớp mình phải xem xong mới vào được trang
  async function tabGate(el) {
    let d;
    try { d = await T("t_gate_get"); } catch (e) { fail(e); return; }
    const v = d.video || {};
    const url = h("input", { id: "gU", type: "url", value: v.url || "", placeholder: "https://www.youtube.com/watch?v=… hoặc link TikTok đầy đủ" });
    const title = h("input", { id: "gT", maxlength: 150, value: v.title || "", placeholder: "VD: Lời nhắn của thầy trước kì thi" });
    const mm = h("input", { id: "gM", type: "number", min: 0, max: 60, value: Math.floor((v.secs || 60) / 60) });
    const ss = h("input", { id: "gS", type: "number", min: 0, max: 59, value: (v.secs || 60) % 60 });
    const mode = h("select", { id: "gMo" }, h("option", { value: "once", selected: v.mode !== "login" }, "Xem một lần (cho tới khi thầy đổi video)"),
      h("option", { value: "login", selected: v.mode === "login" }, "Xem lại mỗi lần đăng nhập"));
    const on = h("input", { type: "checkbox", id: "gOn", checked: d.video ? v.active : true });
    const prev = h("div", { class: "vprev" });
    const parse = (u) => { let m = String(u).match(/tiktok\.com\/(?:@[^/?#]+\/video|embed(?:\/v2)?|player\/v1|v)\/(\d{8,25})/); if (m) return { p: "tt", vid: m[1] };
      m = String(u).match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/); return m ? { p: "yt", vid: m[1] } : null; };
    const drawPrev = () => { prev.innerHTML = ""; const u = url.value.trim(); if (!u) return; const x = parse(u);
      if (!x) { prev.append(h("div", { class: "note bad" }, "Chưa đọc được link. Dán link đầy đủ của video YouTube hoặc TikTok.")); return; }
      prev.append(h("p", { class: "sub" }, "Xem trước:"), KT.videoFrame(x)); };
    url.addEventListener("change", drawPrev); url.addEventListener("paste", () => setTimeout(drawPrev, 50));
    const save = async (reset) => {
      if (!parse(url.value.trim())) { drawPrev(); return; }
      const secs = Math.max(5, (+mm.value || 0) * 60 + (+ss.value || 0));
      try {
        const x = await T("t_gate_set", { p_url: url.value.trim(), p_title: title.value.trim(), p_secs: secs, p_mode: mode.value, p_active: on.checked, p_reset: !!reset });
        if (x.error) { KT.toast(x.error, "bad"); return; }
        KT.toast(reset ? "Đã yêu cầu tất cả học sinh xem lại" : on.checked ? "Đã lưu. Học sinh lớp thầy sẽ phải xem video khi đăng nhập." : "Đã lưu và tắt video bắt buộc", "ok");
        el.innerHTML = ""; tabGate(el);
      } catch (e) { fail(e); }
    };
    el.append(h("div", { class: "panel" }, h("h3", {}, "Video bắt buộc khi học sinh đăng nhập"),
      h("p", { class: "sub" }, "Học sinh các lớp của thầy phải bấm mở video và xem đủ thời gian tối thiểu thì mới dùng được trang web. Thời gian do máy chủ tính, học sinh không bỏ qua được."),
      h("div", { class: "form" },
        h("div", { class: "full" }, h("label", { for: "gU" }, "Link video"), url),
        h("div", { class: "full" }, h("label", { for: "gT" }, "Tiêu đề (học sinh sẽ thấy)"), title),
        h("div", {}, h("label", { for: "gM" }, "Xem tối thiểu (phút)"), mm), h("div", {}, h("label", { for: "gS" }, "và (giây)"), ss),
        h("div", { class: "full" }, h("label", { for: "gMo" }, "Khi nào phải xem"), mode),
        h("div", { class: "full" }, h("label", { class: "chk" }, on, " Bật video bắt buộc")),
        h("div", { class: "full" }, h("button", { class: "btn", onclick: () => save(false) }, "Lưu"),
          d.video ? h("button", { class: "btn ghost", style: "margin-left:8px", onclick: () => KT.confirm("Yêu cầu xem lại?", "Mọi học sinh lớp thầy, kể cả em đã xem, sẽ phải xem lại video này ở lần vào web tiếp theo.", "Yêu cầu xem lại", () => save(true)) }, "Bắt tất cả xem lại") : null)),
      prev));
    drawPrev();
    if (d.video) {
      const pend = d.pending || [];
      el.append(h("div", { class: "panel" }, h("h3", {}, "Tình hình xem video"),
        h("p", { class: "sub" }, (v.active ? "Đang bật. " : "Đang tắt. ") + "Đã xem: " + (d.done || 0) + "/" + (d.total || 0) + " học sinh" + (v.mode === "login" ? " (trong 24 giờ qua)." : ".")),
        pend.length ? h("details", {}, h("summary", {}, "Chưa xem (" + pend.length + " em)"),
          h("ul", { class: "gate-list" }, pend.slice(0, 300).map((p) => h("li", {}, p.name + " (" + p.code + (p.class ? ", lớp " + p.class : "") + ")")))) : h("p", { class: "sub" }, "Tất cả học sinh đã xem.")));
    }
  }
  async function tabVideos(el) {
    const c0 = (ov.classes || [])[0];
    if (vidGrade == null) vidGrade = c0 && CUR[c0.grade] ? c0.grade : (CUR[10] ? 10 : KT.GRADES[0]);
    const gSel = h("select", { id: "vG" }, KT.GRADES.map((g) => h("option", { value: g, selected: g === vidGrade }, "Toán " + g)));
    const lSel = h("select", { id: "vL" });
    const fillL = () => { lSel.innerHTML = ""; CUR[+gSel.value].chapters.forEach((ch) => { const og = h("optgroup", { label: "Chương " + romans[ch.no] + ". " + ch.name });
      ch.lessons.forEach((L) => og.append(h("option", { value: L.no }, "Bài " + L.no + ". " + L.name))); lSel.append(og); }); };
    fillL();
    const url = h("input", { id: "vU", type: "url", placeholder: "https://www.tiktok.com/@kenh/video/7688190213834788117" });
    const title = h("input", { id: "vT", maxlength: 150, placeholder: "VD: Mệnh đề – lý thuyết trong 1 phút" });
    const prev = h("div", { class: "vprev" });
    let editId = null;
    const parse = (u) => { let m = String(u).match(/tiktok\.com\/(?:@[^/?#]+\/video|embed(?:\/v2)?|player\/v1|v)\/(\d{8,25})/); if (m) return { p: "tt", vid: m[1] };
      m = String(u).match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/); return m ? { p: "yt", vid: m[1] } : null; };
    const drawPrev = () => { prev.innerHTML = ""; const u = url.value.trim(); if (!u) return; const v = parse(u);
      if (!v) { prev.append(h("div", { class: "note bad" }, /vt\.tiktok|vm\.tiktok/.test(u) ? "Đây là link rút gọn. Thầy mở link này trên trình duyệt máy tính rồi chép lại link đầy đủ (có dạng …tiktok.com/@kenh/video/số)." : "Chưa đọc được link. Dán link đầy đủ của video TikTok hoặc YouTube.")); return; }
      prev.append(h("p", { class: "sub" }, "Xem trước:"), KT.videoFrame(Object.assign(v, { title: title.value }))); };
    url.addEventListener("change", drawPrev); url.addEventListener("paste", () => setTimeout(drawPrev, 50));
    const saveBtn = h("button", { class: "btn", onclick: async (e) => {
      if (!parse(url.value.trim())) return drawPrev();
      e.target.disabled = true;
      try { const x = await T("t_video_save", { p_g: +gSel.value, p_l: +lSel.value, p_url: url.value.trim(), p_title: title.value.trim(), p_id: editId });
        if (x.error) { KT.toast(x.error, "bad"); e.target.disabled = false; return; }
        KT.toast(editId ? "Đã sửa video" : "Đã thêm video", "ok"); vidGrade = +gSel.value; el.innerHTML = ""; tabVideos(el); }
      catch (ex) { e.target.disabled = false; fail(ex); }
    } }, "Lưu video");
    gSel.onchange = () => { fillL(); vidGrade = +gSel.value; drawList(); };
    el.append(h("div", { class: "panel" }, h("h3", {}, "Thêm video ôn tập"),
      h("p", { class: "sub" }, "Dán link video TikTok (hoặc YouTube) và chọn bài học. Video hiện cho học sinh ở thẻ “Theo bài”, trong bài bổ sung, ở phần phân tích kết quả (bài em còn yếu) và trong thư viện “Video ôn tập”. Video TikTok cần để Công khai và cho phép nhúng."),
      h("div", { class: "form" }, h("div", {}, h("label", { for: "vG" }, "Khối"), gSel), h("div", {}, h("label", { for: "vL" }, "Bài học"), lSel),
        h("div", { class: "full" }, h("label", { for: "vU" }, "Link video"), url), h("div", { class: "full" }, h("label", { for: "vT" }, "Tên video (học sinh sẽ thấy)"), title),
        h("div", { class: "full" }, saveBtn)), prev));
    const listBox = h("div", {}); el.append(listBox);
    let all = [];
    try { all = await api.rpc("videos_list", {}); } catch (e) { fail(e); }
    function drawList() {
      listBox.innerHTML = "";
      const g = +gSel.value, mine = all.filter((v) => v.g === g), byL = {};
      mine.forEach((v) => (byL[v.l] = byL[v.l] || []).push(v));
      const lessons = CUR[g].chapters.flatMap((ch) => ch.lessons), has = lessons.filter((L) => byL[L.no]).length;
      listBox.append(h("div", { class: "section-t" }, "Mục lục sổ tay video · Toán " + g + " — " + has + "/" + lessons.length + " bài đã có video"),
        h("p", { class: "sub", style: "margin:-4px 0 12px" }, "Dán link TikTok vào ô của bài rồi bấm Gắn. Học sinh xem ở Sổ tay → Video Toán " + g + ", ở thẻ bài học và thư viện video ôn tập."));
      const quick = (L) => {
        const inp = h("input", { type: "url", class: "vt-in", placeholder: "Dán link TikTok của bài " + L.no + "…", "aria-label": "Link video bài " + L.no });
        const btn = h("button", { class: "btn sm", onclick: async () => {
          const u = inp.value.trim(); if (!u) { inp.focus(); return; }
          if (!parse(u)) { KT.toast(/vt\.tiktok|vm\.tiktok/.test(u) ? "Đây là link rút gọn. Mở link trên trình duyệt máy tính rồi chép lại link đầy đủ (…tiktok.com/@kenh/video/số)." : "Chưa đọc được link. Dán link đầy đủ của video TikTok hoặc YouTube.", "bad"); return; }
          btn.disabled = true;
          try { const x = await T("t_video_save", { p_g: g, p_l: L.no, p_url: u, p_title: L.name, p_id: null });
            if (x.error) { KT.toast(x.error, "bad"); btn.disabled = false; return; }
            KT.toast("Đã gắn video cho Bài " + L.no, "ok"); all = await api.rpc("videos_list", {}); drawList();
            const r = document.getElementById("vt-" + g + "-" + L.no); if (r) r.scrollIntoView({ block: "center" }); }
          catch (ex) { btn.disabled = false; fail(ex); } } }, "Gắn");
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") btn.click(); });
        return h("div", { class: "vt-add" }, inp, btn);
      };
      CUR[g].chapters.forEach((ch) => {
        const tb = h("table", { class: "tbl vt-tbl" }, h("thead", {}, h("tr", {}, h("th", { colspan: 2 }, "Chương " + romans[ch.no] + ". " + ch.name))));
        const body = h("tbody");
        ch.lessons.forEach((L) => {
          const vs = byL[L.no] || [];
          body.append(h("tr", { id: "vt-" + g + "-" + L.no, class: vs.length ? "has" : "" },
            h("td", { class: "vt-l" }, h("span", { class: "vt-no" }, String(L.no)), h("span", {}, L.name), h("small", {}, vs.length ? "✓ " + vs.length + " video" : "Chưa có video")),
            h("td", {}, vs.map((v) => h("div", { class: "vt-v" }, h("span", { class: "vt-vt" }, (v.p === "yt" ? "▶ YouTube · " : "▶ TikTok · ") + (v.title || "(chưa đặt tên)")),
              h("button", { class: "btn ghost sm", onclick: () => KT.videoModal([v], v.title || "Video") }, "Xem"),
              h("button", { class: "btn ghost sm", onclick: () => { editId = v.id; gSel.value = v.g; fillL(); lSel.value = v.l; url.value = v.url; title.value = v.title; drawPrev(); saveBtn.textContent = "Lưu thay đổi"; window.scrollTo({ top: 0, behavior: "smooth" }); } }, "Sửa"),
              h("button", { class: "btn ghost sm danger", onclick: () => KT.confirm("Xoá video này?", "Học sinh sẽ không thấy video này nữa (video trên TikTok không bị ảnh hưởng).", "Xoá", async () => {
                try { await T("t_video_delete", { p_id: v.id }); all = all.filter((x) => x.id !== v.id); drawList(); KT.toast("Đã xoá", "ok"); } catch (e) { fail(e); } }) }, "Xoá"))), quick(L))));
        });
        tb.append(body); listBox.append(h("div", { class: "tbl-wrap vt-wrap" }, tb));
      });
    }
    drawList();
  }

  /* ---------------- CÂU BỊ BÁO LỖI ---------------- */
  let repStatus = "open";
  const REP_KIND = { key: "Đáp án sai", question: "Đề sai / thiếu dữ kiện", other: "Lỗi khác" };
  const keyText = (t, k) => k == null ? "–" : t === "MC" ? "ABCDEF"[+k] : t === "TF" ? (Array.isArray(k) ? k.map((x, i) => "abcd"[i] + ")" + (x === true ? "Đ" : x === false ? "S" : "?")).join(" ") : "–") : String(k).replace(/\$/g, "");
  async function tabReports(el) {
    const selS = h("select", { id: "rpS", "aria-label": "Trạng thái", onchange: () => { repStatus = selS.value; el.innerHTML = ""; tabReports(el); } },
      [["open", "Đang chờ kiểm tra"], ["fixed", "Đã sửa đáp án"], ["deleted", "Đã huỷ câu"], ["dismissed", "Đã bỏ qua (đáp án đúng)"]].map(([v, l]) => h("option", { value: v, selected: v === repStatus }, l)));
    el.append(h("div", { class: "filters-row" }, h("div", {}, h("label", { for: "rpS" }, "Trạng thái"), selS)),
      h("p", { class: "sub", style: "margin:8px 0 16px" }, "Học sinh bấm “Báo lỗi” ở phần xem lại bài. Sửa đáp án thì mọi bài đã làm có câu này được chấm lại ngay; huỷ câu thì câu bị ẩn khỏi ngân hàng và bài đã làm được tính đúng câu đó. Sửa trên web được giữ nguyên khi công cụ đồng bộ đọc lại file .tex — thầy nhớ sửa cả trong file."));
    const box = h("div", { class: "loading" }, "Đang tải…"); el.append(box);
    let rows;
    try { rows = await T("t_reports", { p_status: repStatus }); } catch (e) { box.remove(); return fail(e); }
    box.classList.remove("loading"); box.textContent = "";
    if (!rows.length) { box.append(h("div", { class: "panel empty" }, repStatus === "open" ? "Không có câu nào đang chờ kiểm tra." : "Chưa có câu nào.")); return; }
    const figs = {}; rows.forEach((r) => Object.assign(figs, r.figs || {}));
    rows.forEach((r) => box.append(repCard(r, repStatus === "open", () => { el.innerHTML = ""; refreshCount().then(() => tabReports(el)); })));
    KT.typeset(box, figs);
  }
  async function refreshCount() {
    try { ov.n_reports = await T("t_reports_count"); } catch (e) { }
    const b = document.querySelector('.tabs button.on'); if (b) { b.innerHTML = ""; b.append(ov.n_reports ? h("span", {}, "Câu bị báo lỗi ", h("span", { class: "tabbadge" }, String(ov.n_reports))) : "Câu bị báo lỗi"); }
  }
  function repCard(r, open, done) {
    const st = r.stats || {}, n = +st.n || 0, pc = (x) => (n ? Math.round(100 * x / n) : 0);
    const card = h("article", { class: "panel repcard" });
    card.append(h("div", { class: "rc-head" },
      h("span", { class: "pill bad" }, r.n + " HS báo"),
      h("b", {}, KT.lessonName(r.g + "-" + r.l, true)),
      h("span", { class: "lvl" }, KT.LV[r.lv] || r.lv), h("span", {}, TYPE_SHORT[r.t]),
      r.tag ? h("span", { class: "mono" }, r.tag) : null,
      h("span", { class: "rc-src", title: "File nguồn" }, r.src || ""),
      !r.active ? h("span", { class: "pill" }, "Đã huỷ") : null, r.key_manual ? h("span", { class: "pill ok" }, "Đáp án đã sửa trên web") : null));
    card.append(h("div", { class: "qtext", html: r.q }));
    // phương án + tỉ lệ học sinh chọn
    if (r.t === "MC") {
      const mc = st.mc || {};
      const ol = h("div", { class: "rc-opts" });
      (r.o || []).forEach((o, i) => ol.append(h("div", { class: "rc-opt" + (+r.key === i ? " key" : "") },
        h("span", { class: "L" }, "ABCDEF"[i]), h("div", { class: "v", html: o }),
        h("span", { class: "rc-bar", title: (mc[i] || 0) + " lượt chọn" }, h("i", { style: "width:" + pc(mc[i] || 0) + "%" }), h("em", {}, pc(mc[i] || 0) + "%")))));
      card.append(ol);
    } else if (r.t === "TF") {
      const tf = st.tf || [];
      const ol = h("div", { class: "rc-opts" });
      (r.o || []).forEach((o, i) => { const s = tf[i] || { t: 0, f: 0 }, tot = (+s.t + +s.f) || 0;
        ol.append(h("div", { class: "rc-opt" }, h("span", { class: "L" }, "abcd"[i] + ")"), h("div", { class: "v", html: o }),
          h("span", { class: "rc-tf" }, "Đáp án: ", h("b", { style: "color:var(--" + (Array.isArray(r.key) && r.key[i] ? "ok" : "bad") + ")" }, Array.isArray(r.key) ? (r.key[i] ? "Đúng" : "Sai") : "?"),
            tot ? " · HS chọn Đúng " + Math.round(100 * s.t / tot) + "%" : ""))); });
      card.append(ol);
    } else {
      card.append(h("div", { class: "rc-sa" }, "Đáp án hiện tại: ", h("b", {}, keyText("SA", r.key)),
        (st.sa || []).length ? h("span", {}, " · Học sinh hay trả lời: " + st.sa.map((x) => x.v + " (" + x.c + ")").join(", ")) : null));
    }
    card.append(h("div", { class: "rc-meta" }, n ? n + " lượt làm câu này · " + pc(+st.ok || 0) + "% làm đúng theo đáp án hiện tại" : "Chưa có lượt làm nào"));
    if (r.s) card.append(h("details", { class: "sol" }, h("summary", {}, "Xem lời giải trong file"), h("div", { html: r.s })));
    // ý kiến học sinh
    const ul = h("ul", { class: "rc-reps" });
    (r.reports || []).forEach((x) => ul.append(h("li", {},
      h("b", {}, x.name), h("span", { class: "sub" }, " · " + (x.class || "") + " · " + KT.dt(x.at)), " — ", h("span", { class: "pill" }, REP_KIND[x.kind] || x.kind),
      x.suggest != null ? h("span", {}, " Đề xuất: ", h("b", {}, keyText(r.t, x.suggest))) : null,
      x.ans != null ? h("span", { class: "sub" }, " (em đã chọn " + keyText(r.t, x.ans) + ")") : null,
      x.note ? h("div", { class: "rc-note" }, "“" + x.note + "”") : null)));
    card.append(ul);
    if (!open) return card;
    // sửa đáp án
    const sugs = (r.reports || []).filter((x) => x.suggest != null).map((x) => JSON.stringify(x.suggest));
    const top = sugs.length ? JSON.parse(Object.entries(sugs.reduce((a, s) => ((a[s] = (a[s] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1])[0][0]) : null;
    let nk = top != null ? top : r.key;
    const ed = h("div", { class: "rc-edit" });
    const drawEd = () => {
      ed.innerHTML = "";
      if (r.t === "MC") (r.o || []).forEach((o, i) => ed.append(h("button", { type: "button", class: "kbtn" + (+nk === i ? " on" : ""), onclick: () => { nk = i; drawEd(); } }, "ABCDEF"[i])));
      else if (r.t === "TF") { if (!Array.isArray(nk)) nk = [null, null, null, null]; nk = nk.slice();
        (r.o || []).forEach((o, i) => ed.append(h("span", { class: "kgrp" }, "abcd"[i] + ")",
          h("button", { type: "button", class: "kbtn" + (nk[i] === true ? " on" : ""), onclick: () => { nk[i] = true; drawEd(); } }, "Đ"),
          h("button", { type: "button", class: "kbtn" + (nk[i] === false ? " on" : ""), onclick: () => { nk[i] = false; drawEd(); } }, "S")))); }
      else ed.append(h("input", { type: "text", value: nk == null ? "" : String(nk), style: "max-width:220px", "aria-label": "Đáp số đúng", oninput: (e) => (nk = e.target.value) }));
    };
    drawEd();
    const act = async (btn, fn, args, msg) => {
      btn.disabled = true;
      try { const x = await T(fn, args); if (x && x.error) { btn.disabled = false; return KT.toast(x.error, "bad"); }
        KT.toast(msg + (x && x.regraded ? " · đã chấm lại " + x.regraded + " bài" : "") + (x && x.rewarded ? " · cộng KN cho " + x.rewarded + " em" : ""), "ok"); done(); }
      catch (e) { btn.disabled = false; fail(e); }
    };
    const bFix = h("button", { class: "btn", onclick: (e) => {
      let k = nk;
      if (r.t === "MC") { if (k == null || isNaN(+k)) return KT.toast("Chọn đáp án đúng.", "bad"); k = +k; }
      else if (r.t === "TF") { if (!Array.isArray(k) || k.some((x) => x == null)) return KT.toast("Chọn Đ/S cho cả 4 ý.", "bad"); }
      else { k = String(k ?? "").trim(); if (!k) return KT.toast("Nhập đáp số.", "bad"); }
      if (JSON.stringify(k) === JSON.stringify(r.key)) return KT.toast("Đáp án chưa thay đổi. Nếu đáp án cũ đúng, bấm “Đáp án đúng, bỏ qua”.", "bad");
      act(e.target, "t_question_fix", { p_qid: r.qid, p_key: k }, "Đã sửa đáp án");
    } }, "Lưu đáp án mới & chấm lại");
    const bHide = h("button", { class: "btn ghost danger", onclick: (e) => KT.confirm("Huỷ câu này?", "Câu bị ẩn khỏi ngân hàng (không còn xuất hiện trong đề mới). Các bài đã làm có câu này sẽ được <b>tính đúng câu này cho mọi học sinh</b>.", "Huỷ câu", () => act(e.target, "t_question_hide", { p_qid: r.qid }, "Đã huỷ câu")) }, "Huỷ câu (sai đề)");
    const bOk = h("button", { class: "btn ghost", onclick: (e) => act(e.target, "t_report_dismiss", { p_qid: r.qid }, "Đã giữ nguyên đáp án") }, "Đáp án đúng, bỏ qua");
    card.append(h("div", { class: "rc-actions" }, h("div", {}, h("label", {}, "Đáp án đúng"), ed), h("div", { class: "rc-btns" }, bFix, bOk, bHide)));
    return card;
  }

  /* ---------------- THỐNG KÊ ---------------- */
  let stDays = store.get("kt_t_days", 120), stAsg = null, stSort = "avg", bankGrade = null;
  // mở hồ sơ một học sinh (từ bảng lớp, hồ sơ lớp)
  let stStu = null;
  function openStudent(id) {
    if (tab === "classes") { clsStu = id; render(); window.scrollTo(0, 0); return; }
    stStu = id; tab = "stats"; store.set("kt_t_tab", "stats"); render(); window.scrollTo(0, 0);
  }

  async function studentProfile(el, id, backTo) {
    const back = h("button", { class: "btn ghost sm", onclick: () => { if (backTo) backTo.go(); else { stStu = null; render(); } } }, backTo ? "‹ " + backTo.label : "‹ Về hồ sơ lớp");
    el.append(h("div", { style: "margin:4px 0 12px" }, back));
    const box = h("div", {}, h("div", { class: "loading" }, "Đang tải hồ sơ…")); el.append(box);
    let d;
    try { d = await T("t_student_profile", { p_student: id, p_days: stDays < 365 ? 365 : stDays }); } catch (e) { box.innerHTML = ""; fail(e); return; }
    box.innerHTML = "";
    if (d.error) { box.append(h("div", { class: "note bad" }, d.error)); return; }
    const s = d.student, lv = KT.lvOf(s.xp || 0), rk = s.rank || {};
    if (s.class_id && !backTo) back.textContent = "‹ Lớp " + (s.class || "");
    const ini = String(s.name || "?").trim().split(/\s+/).pop().charAt(0).toUpperCase();
    box.append(h("section", { class: "panel sp-head" },
      h("div", { class: "sp-av", "aria-hidden": "true" }, ini),
      h("div", { class: "sp-id" }, h("h2", {}, s.name),
        h("div", { class: "sp-meta" }, h("span", {}, "SBD ", h("b", { class: "mono" }, s.sbd || s.code)), s.class ? h("span", {}, "Lớp " + s.class) : null, h("span", {}, isAdm() ? "PIN " : null, isAdm() ? h("span", { class: "mono" }, pinCell(s)) : null,
            h("button", { class: "linkbtn", style: isAdm() ? "margin-left:8px" : "", onclick: () => resetPin(s, () => render()) }, "Đổi PIN")),
          s.phone ? h("a", { href: "tel:" + s.phone }, s.phone) : null, s.old_code ? h("span", { class: "sub" }, "mã cũ " + s.old_code) : null),
        h("div", { class: "sp-meta" }, h("span", { class: "lvcell" }, KT.levelBadge(lv, "xs"), KT.titleOf(lv) + " · " + KT.num(s.xp || 0) + " KN"),
          rk.all_rank ? h("span", {}, "Hạng " + rk.all_rank + " trung tâm") : null, s.streak ? h("span", {}, s.streak + " ngày học liên tiếp") : null,
          h("span", { class: "sub" }, s.last_seen ? "Hoạt động lần cuối " + KT.dt(s.last_seen) : "Chưa làm bài nào"))),
      s.note ? h("p", { class: "sub sp-note" }, "Ghi chú: " + s.note) : null));
    const tile = (n, l, cls, tip) => h("div", { class: "kpi" + (cls ? " " + cls : ""), title: tip || "" }, h("div", { class: "n" }, n), h("div", { class: "l" }, l));
    const cf = d.confidence || {};
    box.append(h("div", { class: "kpis st-kpis" }, tile(String(d.n_core), "Bài kiểm tra đã nộp"), tile(d.avg == null ? "—" : fmt(d.avg), "Điểm trung bình"),
      tile(d.best == null ? "—" : fmt(d.best), "Điểm cao nhất"), tile(String(d.remedials.pending) + " / " + d.remedials.done, "Bài bổ sung: chờ / xong", d.remedials.pending ? "warn" : ""),
      tile(String(cf.sure_wrong || 0), "Câu “chắc chắn” mà sai", cf.sure_wrong >= 5 ? "warn" : "", "Em chọn Chắc chắn nhưng làm sai — dấu hiệu hiểu sai kiến thức")));
    const core = (d.scores || []).filter((x) => !/Bài bổ sung|Ôn câu sai|Nhiệm vụ hôm nay/.test(x.kind)).slice().reverse();
    if (!d.n_attempts) { box.append(h("div", { class: "panel empty", style: "margin-top:16px" }, "Em này chưa nộp bài nào trong năm qua.")); }
    else {
      const pts = core.map((x) => { const dt = new Date(x.at); return { x: dt.getDate() + "/" + (dt.getMonth() + 1), y: +x.score, tip: x.title + "<br>" + KT.dt(x.at) + ": <b>" + fmt(x.score) + " điểm</b>" }; });
      // lịch hoạt động 12 tuần
      const act = {}; (d.activity || []).forEach((a) => (act[a.d] = a.n));
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const start = new Date(today); start.setDate(start.getDate() - 83 - ((start.getDay() + 6) % 7));
      const cells = [];
      for (let dt = new Date(start); dt <= today; dt.setDate(dt.getDate() + 1)) {
        const k = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0"), n = act[k] || 0;
        cells.push(h("i", { class: "hm" + (n >= 3 ? " l3" : n === 2 ? " l2" : n === 1 ? " l1" : ""), "data-tip": dt.toLocaleDateString("vi-VN") + ": " + (n ? n + " bài" : "không làm bài") }));
      }
      const nDays = Object.keys(act).length;
      box.append(h("div", { class: "st-grid" },
        h("div", { class: "panel" }, h("h3", {}, "Điểm từng bài theo thời gian"), h("p", { class: "muted" }, core.length + " bài kiểm tra (không tính bài bổ sung, ôn câu sai, nhiệm vụ)."), KT.lineChart(pts, { label: "Điểm từng bài" })),
        h("div", { class: "panel" }, h("h3", {}, "Chuyên cần 12 tuần"), h("p", { class: "muted" }, nDays + " ngày có làm bài. Mỗi ô là một ngày, đậm hơn là làm nhiều bài hơn."),
          h("div", { class: "hm-grid" }, cells), h("div", { class: "hm-lg" }, "Ít ", h("i", { class: "hm" }), h("i", { class: "hm l1" }), h("i", { class: "hm l2" }), h("i", { class: "hm l3" }), " Nhiều"))));
      const agg = KT.aggMastery(d.mastery || []);
      box.append(h("div", { class: "radars", style: "margin-top:16px" }, KT.radarPanel("Đa giác theo nội dung", "Tỉ lệ đạt theo bài/chương", KT.contentAxes(agg.lessons)),
        KT.radarPanel("Theo mức độ & dạng câu", "", KT.skillAxes(agg.levels, agg.types))));
      const ls = agg.lessons.filter((x) => KT.lessonName && x.w > 0).sort((a, b) => a.m - b.m);
      if (ls.length) box.append(h("div", { class: "panel wide-bars", style: "margin-top:16px" }, h("h3", {}, "Mức nắm vững theo bài học"), h("p", { class: "muted" }, "Bài yếu nhất ở trên."),
        KT.hbars(ls.map((x) => ({ label: KT.lessonName(x.key, true), m: x.m, sub: Math.round(x.w) + " câu" }))), KT.statusLegend()));
      const tb = h("tbody");
      (d.scores || []).slice(0, 60).forEach((x) => tb.append(h("tr", { class: "click", onclick: () => viewAttempt(x.id, null, x.kind) },
        h("td", {}, KT.dt(x.at)), h("td", {}, h("b", {}, x.title), h("div", { class: "sub", style: "font-size:12px" }, x.assigned ? "Bài giao" : x.kind === "Phiếu tô" ? "Bài trên giấy" : x.kind)),
        h("td", { class: "num" }, String(x.n)), h("td", { class: "num" }, h("span", { class: "sc-pill " + (x.score >= 8 ? "ok" : x.score >= 5 ? "warn" : "bad") }, fmt(x.score))),
        h("td", {}, x.leaves || x.copy ? h("span", { class: "sub" }, [x.leaves ? "rời trang " + x.leaves : "", x.copy ? "sao chép " + x.copy : ""].filter(Boolean).join(" · ")) : h("span", { class: "muted" }, "–")))));
      box.append(h("div", { class: "panel", style: "margin-top:16px" }, h("h3", {}, "Lịch sử bài làm"), h("p", { class: "muted" }, "Bấm một dòng để xem bài làm chi tiết."),
        h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Nộp lúc", "Bài", "Số câu", "Điểm", "Lưu ý"].map((x) => h("th", {}, x)))), tb))));
    }
    KT.tipify(box);
  }

  async function tabStats(el) {
    if (stStu) return studentProfile(el, stStu);
    const classes = ov.classes || [];
    if (!classes.length) { el.append(h("div", { class: "panel empty" }, "Chưa có lớp nào. Vào mục “Lớp & học sinh” để tạo lớp.")); return; }
    if (!curClass || !classes.some((c) => c.id === curClass)) curClass = classes[0].id;
    const selC = h("select", { id: "stC", onchange: () => { curClass = +selC.value; store.set("kt_t_class", curClass); stAsg = null; render(); } },
      classes.map((c) => h("option", { value: c.id, selected: c.id === curClass }, c.name + " (" + c.n + " HS)")));
    const selD = h("select", { id: "stD", onchange: () => { stDays = +selD.value; store.set("kt_t_days", stDays); render(); } },
      [[30, "30 ngày qua"], [90, "3 tháng qua"], [120, "4 tháng qua"], [365, "1 năm qua"], [3650, "Toàn bộ"]].map(([v, l]) => h("option", { value: v, selected: v === stDays }, l)));
    const asgs = (ov.assignments || []).filter((a) => a.class_id === curClass);
    const selA = h("select", { id: "stA", onchange: () => { stAsg = selA.value ? +selA.value : null; render(); } },
      h("option", { value: "" }, "Tất cả bài (giao + tự luyện)"), asgs.map((a) => h("option", { value: a.id, selected: a.id === stAsg }, a.title)));
    el.append(h("div", { class: "filters-row" },
      h("div", {}, h("label", { for: "stC" }, "Lớp"), selC), h("div", {}, h("label", { for: "stD" }, "Thời gian"), selD),
      h("div", { class: "grow" }, h("label", { for: "stA" }, "Bài kiểm tra"), selA)));
    const cl = classes.find((c) => c.id === curClass) || {};
    el.append(h("section", { class: "panel cp-head" }, h("div", {}, h("h2", {}, cl.name || ""),
        h("div", { class: "sp-meta" }, h("span", {}, "Khối " + (cl.grade || "?")), h("span", {}, (cl.n || 0) + " học sinh"), cl.teacher ? h("span", {}, "Lớp do " + cl.teacher + (cl.mine ? " (thầy cô)" : "") + " tạo") : null)),
      h("div", { class: "cp-acts" }, h("button", { class: "btn ghost sm", onclick: () => { tab = "classes"; store.set("kt_t_tab", tab); render(); } }, "Quản lí học sinh"),
        h("button", { class: "btn ghost sm", onclick: () => { tab = "assign"; store.set("kt_t_tab", tab); render(); } }, "Giao đề cho lớp"))));
    return classStatsBody(el);
  }
  // thống kê một lớp (dùng ở "Hồ sơ lớp" và trang riêng của lớp trong "Lớp & học sinh")
  async function classStatsBody(el) {
    const box = h("div", {}, h("div", { class: "loading" }, "Đang tải thống kê…")); el.append(box);
    let d;
    try { d = await T("t_class_stats", { p_class: curClass, p_days: stDays, p_assignment: stAsg }); } catch (e) { box.innerHTML = ""; fail(e); return; }
    box.innerHTML = "";
    const tile = (n, l, cls) => h("div", { class: "kpi" + (cls ? " " + cls : "") }, h("div", { class: "n" }, n), h("div", { class: "l" }, l));
    const rm = d.remedial || {};
    box.append(h("div", { class: "kpis st-kpis" }, tile(String(d.n_students), "Học sinh"), tile(String(d.n_attempts), "Bài kiểm tra đã nộp"),
      tile(d.avg == null ? "—" : fmt(d.avg), "Điểm trung bình"), tile(rm.pending + " / " + rm.done, "Bài bổ sung: chờ / đã xong", rm.pending ? "warn" : "")));
    if (!d.n_attempts) {
      box.append(h("div", { class: "panel empty", style: "margin-top:16px" }, "Lớp chưa có bài kiểm tra nào trong khoảng thời gian này."));
      const sl = h("tbody");
      (d.students || []).forEach((r) => sl.append(h("tr", { class: "click", onclick: () => openStudent(r.id) }, h("td", { class: "mono" }, r.code), h("td", {}, h("b", {}, r.name)))));
      if ((d.students || []).length) box.append(h("div", { class: "panel", style: "margin-top:16px" }, h("h3", {}, "Học sinh của lớp"), h("p", { class: "muted" }, "Bấm tên để mở hồ sơ."),
        h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["SBD", "Học sinh"].map((x) => h("th", {}, x)))), sl))));
      return;
    }
    const wk = (d.weekly || []).map((x) => { const dt = new Date(x.w); return { x: dt.getDate() + "/" + (dt.getMonth() + 1), y: +x.avg, tip: "Tuần từ " + dt.getDate() + "/" + (dt.getMonth() + 1) + ": <b>" + fmt(x.avg) + " điểm</b> (" + x.n + " bài)" }; });
    box.append(h("div", { class: "st-grid" },
      h("div", { class: "panel" }, h("h3", {}, "Phân bố điểm"), h("p", { class: "muted" }, "Số bài theo từng mức điểm."), KT.histo(d.scores || [])),
      h("div", { class: "panel" }, h("h3", {}, "Điểm trung bình theo tuần"), h("p", { class: "muted" }, "Xu hướng của cả lớp."), KT.lineChart(wk, { label: "Điểm trung bình theo tuần" }))));
    const lessons = (d.lessons || []).filter((x) => !/^0-/.test(x.key)).sort((a, b) => a.m - b.m);
    const mlv = { NB: "Nhận biết", TH: "Thông hiểu", VD: "Vận dụng", VDC: "Vận dụng cao" };
    const lvRows = ["NB", "TH", "VD", "VDC"].map((k) => (d.levels || []).find((x) => x.lv === k)).filter(Boolean).map((x) => ({ label: mlv[x.lv], m: +x.m, sub: x.n + " lượt câu" }));
    const tRows = ["MC", "TF", "SA"].map((k) => (d.types || []).find((x) => x.t === k)).filter(Boolean).map((x) => ({ label: TYPES[x.t], m: +x.m, sub: x.n + " lượt câu" }));
    box.append(h("div", { class: "panel wide-bars", style: "margin-top:16px" }, h("h3", {}, "Mức nắm vững theo bài học"), h("p", { class: "muted" }, "Bài yếu nhất ở trên. “HS yếu” = số học sinh đạt dưới 50% ở bài đó."),
        KT.hbars(lessons.map((x) => ({ label: KT.lessonName(x.key, true), m: +x.m, sub: x.n + " lượt câu · " + x.ns + " HS" + (x.weak ? " · " + x.weak + " HS yếu" : "") }))), KT.statusLegend()));
    box.append(h("div", { class: "st-grid" },
      h("div", { class: "panel" }, h("h3", {}, "Theo mức độ"), KT.hbars(lvRows)),
      h("div", { class: "panel" }, h("h3", {}, "Theo dạng câu"), KT.hbars(tRows))));
    // bảng học sinh
    const rows = (d.students || []).slice();
    const sorters = { avg: (a, b) => (a.avg ?? 99) - (b.avg ?? 99), name: (a, b) => a.name.localeCompare(b.name, "vi"), rem: (a, b) => b.rem_pending - a.rem_pending || (a.avg ?? 99) - (b.avg ?? 99), n: (a, b) => a.n - b.n };
    rows.sort(sorters[stSort]);
    const selS = h("select", { id: "stS", onchange: () => { stSort = selS.value; render(); } },
      [["avg", "Điểm thấp trước"], ["rem", "Còn bài bổ sung trước"], ["n", "Làm ít bài trước"], ["name", "Theo tên"]].map(([v, l]) => h("option", { value: v, selected: v === stSort }, l)));
    const tb = h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["SBD", "Học sinh", "Số bài", "Điểm TB", "Xu hướng", "Bài đang yếu", "Bài bổ sung"].map((x) => h("th", {}, x)))));
    const tbody = h("tbody");
    rows.forEach((r) => tbody.append(h("tr", { class: "click", title: "Mở hồ sơ " + r.name, onclick: () => openStudent(r.id) },
      h("td", { class: "mono" }, r.code), h("td", {}, h("b", {}, r.name)), h("td", { class: "num" }, String(r.n)),
      h("td", { class: "num" }, r.avg == null ? "—" : h("span", { class: "sc-pill " + (r.avg >= 8 ? "ok" : r.avg >= 5 ? "warn" : "bad") }, fmt(r.avg))),
      h("td", {}, KT.spark(r.trend || [])),
      h("td", { class: "weakcell" }, (r.weak || []).filter((x) => !/^0-/.test(x.key)).length ? (r.weak || []).filter((x) => !/^0-/.test(x.key)).map((x) => h("span", { class: "wk", title: KT.lessonName(x.key, true) }, "B" + x.key.split("-")[1] + " · " + pct(x.m) + "%")) : h("span", { class: "muted" }, r.n ? "Không có" : "—")),
      h("td", {}, r.rem_pending ? h("span", { class: "pill warn" }, "Chờ " + r.rem_pending) : null, r.rem_done ? h("span", { class: "pill ok" }, "Xong " + r.rem_done) : null, !r.rem_pending && !r.rem_done ? h("span", { class: "muted" }, "—") : null))));
    tb.append(tbody);
    box.append(h("div", { class: "panel", style: "margin-top:16px" }, h("div", { class: "review-t", style: "margin:0 0 12px" }, h("h3", { style: "margin:0" }, "Từng học sinh"), h("span", { class: "sub", style: "margin-left:8px" }, "Bấm một dòng để mở hồ sơ"), h("span", { class: "sp" }),
      h("label", { for: "stS", style: "margin:0 8px 0 0" }, "Sắp xếp"), selS), h("div", { class: "tbl-wrap" }, tb)));
    KT.tipify(box);
  }

  /* ---------------- THEO DÕI ---------------- */
  /* ---------------- cờ bài đáng ngờ ---------------- */
  const FLAG_SHORT = { leave: "Rời trang", copy: "Sao chép", fast: "Quá nhanh", jump: "Điểm vọt", hard: "Vận dụng bất thường" };
  function flagChips(r) {
    const fl = r.flags || [];
    const out = fl.map((f) => h("span", { class: "flag" + (f.lv >= 2 ? " hi" : ""), title: f.t },
      f.k === "leave" ? "Rời trang " + r.leaves : f.k === "copy" ? "Sao chép " + (r.copy_n || "") : FLAG_SHORT[f.k] || f.k));
    if (!fl.some((f) => f.k === "leave") && r.leaves) out.push(h("span", { class: "muted", style: "font-size:12px", title: "Chưa tới mức cảnh báo (từ 3 lần hoặc 1 phút)" }, "rời " + r.leaves));
    return out.length ? h("div", { class: "flagchips" }, out) : h("span", { class: "muted" }, "–");
  }
  function flagBox(fl) {
    if (!fl || !fl.length) return null;
    return h("div", { class: "flagbox" }, h("b", {}, "Dấu hiệu cần kiểm tra lại"), h("ul", {}, fl.map((f) => h("li", {}, f.t))),
      h("div", { class: "sub", style: "margin-top:8px" }, "Đây chỉ là dấu hiệu, không phải kết luận. Thầy nên hỏi lại em vài câu trong bài để xác nhận."));
  }
  async function flaggedPanel(el) {
    const box = h("div", { class: "panel", style: "margin-top:16px" }, h("h3", {}, "Bài đáng ngờ 14 ngày qua"), h("div", { class: "loading" }, "Đang tải…"));
    el.append(box);
    let rows;
    try { rows = await T("t_flagged", { p_days: 14 }); } catch (e) { box.lastChild.remove(); box.append(h("div", { class: "empty" }, "Chưa tải được.")); return; }
    box.lastChild.remove();
    if (!rows.length) { box.append(h("div", { class: "empty" }, "Không có bài nào có dấu hiệu bất thường.")); return; }
    box.append(h("p", { class: "sub", style: "margin:0 0 12px" }, "Gồm cả bài giao và bài các em tự luyện. Bấm vào một dòng để xem bài làm."));
    const tb = h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Học sinh", "Lớp", "Bài", "Điểm", "Nộp lúc", "Dấu hiệu"].map((x) => h("th", {}, x)))));
    const tbody = h("tbody");
    rows.slice(0, 60).forEach((r) => tbody.append(h("tr", { class: "click", onclick: () => viewAttempt(r.attempt, r) },
      h("td", {}, h("b", {}, r.name), h("div", { class: "mono", style: "font-size:12px;color:var(--ink-3)" }, r.code)), h("td", {}, r.class || "–"),
      h("td", {}, r.title, h("div", { style: "font-size:12px;color:var(--ink-3)" }, r.assigned ? "Bài giao" : "Tự luyện · " + r.kind)),
      h("td", { class: "num" }, h("b", {}, fmt(r.score))), h("td", {}, KT.dt(r.submitted_at)), h("td", {}, flagChips(r)))));
    tb.append(tbody);
    box.append(h("div", { class: "tbl-wrap" }, tb));
  }
  function tabMonitor(el) {
    if (curAsg) return monitorView(el, curAsg);
    if (ov.n_pending) el.append(h("div", { class: "bknote", style: "margin-bottom:16px" }, h("span", {}, "Có " + ov.n_pending + " học sinh tự đăng ký đang chờ thầy duyệt."),
      h("button", { class: "btn sm", onclick: () => { tab = "classes"; store.set("kt_t_tab", tab); render(); } }, "Xem và duyệt")));
    const list = ov.assignments || [];
    el.append(h("div", { class: "review-t" }, h("h2", { style: "margin:0" }, "Bài đã giao"), h("span", { class: "sp" }),
      h("button", { class: "btn ghost sm", onclick: load }, "Làm mới"), h("button", { class: "btn sm", onclick: () => { tab = "assign"; render(); } }, "+ Giao đề mới")));
    if (!list.length) { el.append(h("div", { class: "panel empty", style: "margin-top:16px" }, "Chưa giao bài nào. Vào mục “Giao đề” để bắt đầu.")); flaggedPanel(el); return; }
    const now = new Date(ov.server_now).getTime();
    const tb = h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Bài", "Lớp", "Thời gian", "Trạng thái", "Đã nộp", "Đang làm", "Điểm TB"].map((x) => h("th", {}, x)))));
    const tbody = h("tbody");
    list.forEach((a) => {
      const op = new Date(a.opens_at).getTime(), cl = new Date(a.closes_at).getTime();
      const st = now < op ? h("span", { class: "pill" }, "Chưa mở") : now > cl ? h("span", { class: "pill" }, "Đã đóng") : h("span", { class: "pill ok" }, "Đang mở");
      tbody.append(h("tr", { class: "click", onclick: () => { curAsg = a.id; render(); } },
        h("td", {}, h("b", {}, a.title), h("div", { style: "font-size:12.5px;color:var(--ink-3)" }, a.kind + " · " + a.minutes + " phút")),
        h("td", {}, a.class), h("td", {}, KT.dt(a.opens_at) + " → " + KT.dt(a.closes_at)), h("td", {}, st),
        h("td", { class: "num" }, a.n_done + "/" + a.n_students), h("td", { class: "num" }, String(a.n_doing)), h("td", { class: "num" }, fmt(a.avg))));
    });
    tb.append(tbody);
    el.append(h("div", { class: "tbl-wrap", style: "margin-top:16px" }, tb));
    flaggedPanel(el);
  }

  // gia hạn cả bài: giờ đóng mới, số lần làm, cho em đang làm dở đủ thời gian
  function extendDlg(a, now, after) {
    const pad = (n) => String(n).padStart(2, "0");
    const local = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
    const base = Math.max(new Date(a.closes_at).getTime(), now);
    const inp = h("input", { type: "datetime-local", id: "exT", style: "max-width:260px", value: local(new Date(base + 30 * 60000)) });
    const quick = [["+10 phút", 10], ["+30 phút", 30], ["+1 giờ", 60], ["+1 ngày", 1440], ["+3 ngày", 4320], ["+1 tuần", 10080]].map(([l, m]) =>
      h("button", { type: "button", class: "btn ghost sm", onclick: () => (inp.value = local(new Date(base + m * 60000))) }, l));
    const max = h("input", { type: "number", id: "exM", min: 1, max: 50, value: a.max_attempts || 1, style: "max-width:120px" });
    const doing = h("input", { type: "checkbox", id: "exD", checked: true });
    const close = KT.modal([h("h3", {}, "Gia hạn bài kiểm tra"),
      h("p", {}, h("b", {}, a.title), h("br"), "Hiện đóng lúc ", h("b", {}, KT.dt(a.closes_at)), new Date(a.closes_at).getTime() <= now ? " (đã đóng — gia hạn sẽ mở lại bài)" : ""),
      h("label", { for: "exT" }, "Đóng bài lúc"), inp, h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 12px" }, quick),
      h("label", { for: "exM" }, "Số lần mỗi em được làm"), max,
      h("p", { class: "sub", style: "margin:4px 0 12px" }, "Tăng số lần nếu muốn các em đã nộp (hoặc bị thu bài khi hết giờ) được làm lại."),
      h("label", { class: "chk" }, doing, "Các em đang làm dở được làm đủ " + (a.blueprint && a.blueprint.minutes || "") + " phút (nếu trước đó bị cắt vì sắp đóng bài)"),
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"),
        h("button", { class: "btn", onclick: async (e) => {
          const t = new Date(inp.value);
          if (isNaN(t)) return KT.toast("Chọn giờ đóng bài.", "bad");
          e.target.disabled = true;
          try { const r = await T("t_assignment_extend", { p_id: a.id, p_closes: t.toISOString(), p_max: +max.value || null, p_extend_doing: doing.checked });
            if (r.error) { e.target.disabled = false; return KT.toast(r.error, "bad"); }
            close(); KT.toast("Đã gia hạn đến " + KT.dt(r.closes_at) + (r.doing ? " · " + r.doing + " em đang làm được cập nhật giờ" : ""), "ok"); after(true); }
          catch (ex) { e.target.disabled = false; fail(ex); }
        } }, "Gia hạn"))]);
  }
  // cộng giờ cho một em đang làm
  function addTime(r, after) {
    const mins = h("input", { type: "number", id: "atM", min: 1, max: 240, value: 10, style: "max-width:120px" });
    const close = KT.modal([h("h3", {}, "Cộng giờ cho " + r.name),
      h("p", {}, "Em đang làm, hết giờ lúc ", h("b", {}, KT.dt(r.ends_at)), ". Đồng hồ trên máy em sẽ tự cập nhật trong vòng 1 phút."),
      h("label", { for: "atM" }, "Cộng thêm (phút)"), mins,
      h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin:8px 0" }, [5, 10, 15, 30].map((m) => h("button", { type: "button", class: "btn ghost sm", onclick: () => (mins.value = m) }, "+" + m + " phút"))),
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"),
        h("button", { class: "btn", onclick: async (e) => {
          e.target.disabled = true;
          try { const x = await T("t_attempt_extend", { p_attempt: r.attempt, p_minutes: +mins.value });
            if (x.error) { e.target.disabled = false; return KT.toast(x.error, "bad"); }
            close(); KT.toast("Đã cộng " + mins.value + " phút · hết giờ lúc " + KT.dt(x.ends_at), "ok"); after(); }
          catch (ex) { e.target.disabled = false; fail(ex); }
        } }, "Cộng giờ"))]);
  }
  async function monitorView(el, id) {
    el.append(h("div", { class: "loading" }, "Đang tải…"));
    let m, rep;
    let lastDone = -1;
    const refresh = async (withReport) => {
      try {
        m = await T("t_monitor", { p_assignment: id });
        const nd = m.rows.filter((r) => r.status === "done").length;
        if (withReport || !rep || nd !== lastDone) { rep = await T("t_report", { p_assignment: id }); lastDone = nd; }
        draw();
      } catch (e) { fail(e); stopPoll(); }
    };
    let repTick = 0;
    const draw = () => {
      el.innerHTML = "";
      const a = m.assignment, rows = m.rows;
      const now = new Date(m.server_now).getTime(), cl = new Date(a.closes_at).getTime(), open = now >= new Date(a.opens_at).getTime() && now < cl;
      el.append(h("div", { class: "review-t" },
        h("button", { class: "btn ghost sm", onclick: () => { curAsg = null; load(); } }, "← Danh sách"),
        h("h2", { style: "margin:0;font-size:20px" }, a.title), h("span", { class: "sp" }),
        h("span", { class: "pill " + (open ? "ok" : "") }, open ? "Đang mở · đóng lúc " + KT.dt(a.closes_at) : now < cl ? "Mở lúc " + KT.dt(a.opens_at) : "Đã đóng")));
      el.append(h("p", { class: "sub", style: "margin:8px 0 12px" }, "Lớp " + a.class + " · " + a.kind + " · " + (a.blueprint.minutes) + " phút · " + KT.bpScope(a.blueprint) + " · tự cập nhật mỗi 5 giây"));
      el.append(h("div", { class: "row noprint", style: "display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px" },
        open ? h("button", { class: "btn acc sm", onclick: () => KT.confirm("Đóng bài và thu bài?", "Các em đang làm sẽ được nộp ngay với những câu đã trả lời.", "Thu bài", async () => { await T("t_assignment_update", { p_id: id, p_closes: new Date().toISOString() }).catch(fail); refresh(true); }) }, "Thu bài ngay") : null,
        h("button", { class: "btn " + (open ? "ghost" : "") + " sm", onclick: () => extendDlg(a, now, refresh) }, open ? "Gia hạn…" : "Gia hạn / mở lại bài"),
        h("button", { class: "btn ghost sm", onclick: async () => { await T("t_assignment_update", { p_id: id, p_show: !a.show_answers }).catch(fail); refresh(); } }, a.show_answers ? "Ẩn đáp án với HS" : "Cho HS xem đáp án"),
        h("button", { class: "btn ghost sm", onclick: () => exportScores(a, rows) }, "Xuất bảng điểm (Excel)"),
        h("button", { class: "btn ghost sm", onclick: () => KT.confirm("Xoá bài này?", "Xoá bài giao và <b>toàn bộ bài làm</b> của học sinh. Không thể hoàn tác.", "Xoá", async () => { await T("t_assignment_update", { p_id: id, p_delete: true }).catch(fail); curAsg = null; load(); }) }, "Xoá")));
      const evalRow = (r) => {
        const atts = Array.isArray(r.attempts) ? r.attempts : [];
        const att1 = atts[0] || null;
        const att2 = atts[1] || null;
        const doneAtts = atts.filter((x) => x.status === "done" && x.score != null);
        const bestScore = doneAtts.length ? Math.max(...doneAtts.map((x) => +x.score)) : (r.status === "done" && r.score != null ? +r.score : null);
        const rems = Array.isArray(r.remedials) ? r.remedials : [];
        const remDone = rems.filter((x) => x.status === "done");
        const remPending = rems.length - remDone.length;
        const passedScore = bestScore != null && bestScore >= 8;
        const completed = passedScore && remPending === 0;
        let reason = "";
        if (!completed) {
          if (bestScore == null) reason = r.status === "doing" ? "Đang làm bài" : "Chưa nộp bài";
          else if (!passedScore && remPending > 0) reason = "Điểm < 8 · còn " + remPending + " bài bổ sung";
          else if (!passedScore) reason = "Điểm < 8";
          else if (remPending > 0) reason = "Còn " + remPending + " bài bổ sung";
        }
        return { atts, att1, att2, bestScore, rems, remDone, remPending, completed, reason };
      };
      const evMap = new Map(rows.map((r) => [r.student_id || r.code, evalRow(r)]));
      const done = rows.filter((r) => r.status === "done"), doing = rows.filter((r) => r.status === "doing"), none = rows.filter((r) => !r.status);
      const compCnt = rows.filter((r) => evMap.get(r.student_id || r.code).completed).length;
      const incompCnt = rows.length - compCnt;
      const sc = done.map((r) => +r.score);
      const kp = h("div", { class: "kpis" });
      const k = (n, l, cls) => h("div", { class: "kpi" + (cls ? " " + cls : "") }, h("div", { class: "n" }, n), h("div", { class: "l" }, l));
      kp.append(
        k(done.length + "/" + rows.length, "Đã nộp"),
        k(compCnt + "/" + rows.length, "Hoàn thành (≥8 & bổ sung)"),
        k(String(incompCnt), "Chưa hoàn thành"),
        k(String(doing.length), "Đang làm"),
        k(String(none.length), "Chưa vào"),
        k(sc.length ? fmt(sc.reduce((x, y) => x + y, 0) / sc.length) : "–", "Điểm trung bình"),
        k(String(rows.filter((r) => (r.flags || []).length).length), "Dấu hiệu bất thường"),
        k(sc.length ? fmt(Math.max(...sc)) + " / " + fmt(Math.min(...sc)) : "–", "Cao nhất / thấp nhất")
      );
      el.append(kp);

      // Bộ lọc nhanh tình hình hoàn thành
      if (typeof window._ktMonFilt !== "string") window._ktMonFilt = "all";
      const filtTabs = [
        ["all", "Tất cả (" + rows.length + ")"],
        ["done_ok", "✓ Hoàn thành (" + compCnt + ")"],
        ["not_ok", "Chưa hoàn thành (" + incompCnt + ")"],
        ["none", "Chưa vào (" + none.length + ")"],
      ];
      const filtBar = h("div", { class: "chips", style: "margin:8px 0 12px" });
      const tblWrap = h("div", { class: "tbl-wrap" });

      const scoreCell = (att, row) => {
        if (!att) return "–";
        if (att.status === "doing") return h("span", { class: "pill warn" }, "Đang làm");
        if (att.score == null) return "–";
        const ok8 = +att.score >= 8;
        return h("button", {
          type: "button",
          class: "pill " + (ok8 ? "ok" : "bad"),
          style: "cursor:pointer;border:0;font:inherit;font-weight:700",
          title: "Bấm để xem chi tiết bài làm này",
          onclick: (e) => { e.stopPropagation(); viewAttempt(att.id, row); },
        }, fmt(att.score));
      };

      const remCell = (ev, row) => {
        if (!ev.rems.length) return h("span", { class: "sub" }, "Không có");
        const wrap = h("div", { style: "display:flex;gap:4px;flex-wrap:wrap;align-items:center" });
        ev.rems.forEach((rm, idx) => {
          if (rm.status === "done") {
            const label = (ev.rems.length > 1 ? "B" + (idx + 1) + ": " : "") + (rm.score != null ? fmt(rm.score) : "Xong");
            wrap.append(rm.attempt_id
              ? h("button", { type: "button", class: "pill ok", style: "cursor:pointer;border:0;font:inherit;font-weight:700", title: "Xem bài bổ sung", onclick: (e) => { e.stopPropagation(); viewAttempt(rm.attempt_id, row); } }, label)
              : h("span", { class: "pill ok" }, label));
          } else {
            wrap.append(h("span", { class: "pill warn" }, (ev.rems.length > 1 ? "B" + (idx + 1) + ": " : "") + "Chưa làm"));
          }
        });
        return wrap;
      };

      const drawMonTable = () => {
        filtBar.innerHTML = "";
        filtTabs.forEach(([fk, fl]) => {
          filtBar.append(h("button", {
            type: "button",
            class: window._ktMonFilt === fk ? "on" : "",
            onclick: () => { window._ktMonFilt = fk; drawMonTable(); },
          }, fl));
        });
        const shown = rows.filter((r) => {
          const ev = evMap.get(r.student_id || r.code);
          if (window._ktMonFilt === "done_ok") return ev.completed;
          if (window._ktMonFilt === "not_ok") return !ev.completed;
          if (window._ktMonFilt === "none") return !r.status;
          return true;
        });
        const tb = h("table", { class: "tbl" }, h("thead", {}, h("tr", {},
          ["Mã", "Họ tên", "Trạng thái", "Điểm lần 1", "Điểm lần 2", "Điểm bài bổ sung", "Đánh giá hoàn thành", "Cảnh báo", "Nộp lúc", ""].map((x) => h("th", {}, x)))));
        const tbody = h("tbody");
        if (!shown.length) {
          tbody.append(h("tr", {}, h("td", { colspan: 10, class: "sub", style: "text-align:center;padding:16px" }, "Không có học sinh nào trong mục lọc này.")));
        }
        shown.forEach((r) => {
          const ev = evMap.get(r.student_id || r.code);
          let st;
          if (!r.status) st = h("span", { class: "pill" }, "Chưa vào");
          else if (r.status === "doing") { const left = Math.max(0, Math.round((new Date(r.ends_at) - now) / 60000)); const idle = (now - new Date(r.last_seen)) / 1000 > 120; st = h("span", { class: "pill warn" }, "Đang làm · còn " + left + "′" + (idle ? " · không hoạt động" : "")); }
          else st = h("span", { class: "pill ok" }, "Đã nộp" + (ev.atts.length > 2 ? " (" + ev.atts.length + " lần)" : ""));

          const evalBadge = ev.completed
            ? h("span", { class: "pill ok", style: "font-weight:700" }, "✓ Hoàn thành")
            : h("div", {},
                h("span", { class: "pill bad", style: "font-weight:700" }, "Chưa hoàn thành"),
                ev.reason ? h("div", { class: "sub", style: "font-size:11.5px;margin-top:2px" }, ev.reason) : null);

          tbody.append(h("tr", { class: (r.attempt ? "click" : "") + ((r.flags || []).length ? " sus" : ""), onclick: () => r.attempt && viewAttempt(r.attempt, r) },
            h("td", { class: "mono" }, r.code),
            h("td", {}, r.name),
            h("td", {}, st),
            h("td", { class: "num" }, scoreCell(ev.att1, r)),
            h("td", { class: "num" }, scoreCell(ev.att2, r)),
            h("td", {}, remCell(ev, r)),
            h("td", {}, evalBadge),
            h("td", {}, r.attempt ? flagChips(r) : "–"),
            h("td", {}, r.submitted_at ? KT.dt(r.submitted_at) : "–"),
            h("td", { style: "white-space:nowrap" }, r.status === "doing" ? h("button", { class: "btn ghost sm", title: "Cộng thêm thời gian cho riêng em này", onclick: (e) => { e.stopPropagation(); addTime(r, refresh); } }, "+ Cộng giờ") : null,
              r.attempt ? h("span", { style: "color:var(--brand);font-size:13px;margin-left:8px" }, "Xem bài →") : "")));
        });
        tb.append(tbody);
        tblWrap.innerHTML = "";
        tblWrap.append(tb);
      };
      drawMonTable();
      el.append(h("div", { class: "section-t" }, "Tình hình từng học sinh"), filtBar, tblWrap);
      // báo cáo lớp
      el.append(h("div", { class: "section-t" }, "Báo cáo cả lớp (" + done.length + " bài đã nộp)"));
      if (!done.length) { el.append(h("div", { class: "panel empty" }, "Báo cáo hiện khi có học sinh nộp bài.")); return; }
      const bins = Array(10).fill(0); sc.forEach((s) => bins[Math.min(9, Math.floor(s))]++);
      const mx = Math.max(...bins, 1);
      const hist = h("div", { class: "panel" }, h("h3", {}, "Phổ điểm"), h("div", { class: "hist-bars" }, bins.map((b) => h("div", { style: "height:" + (100 * b / mx) + "%" }, h("span", {}, b ? String(b) : "")))),
        h("div", { class: "hist-x" }, bins.map((_, i) => h("span", {}, i + "–" + (i + 1)))));
      const agg = KT.aggMastery(rep.mastery);
      el.append(h("div", { class: "radars" }, KT.radarPanel("Đa giác cả lớp theo nội dung", "Tỉ lệ đạt trung bình theo bài/chương", KT.contentAxes(agg.lessons)),
        KT.radarPanel("Theo mức độ & dạng câu", "", KT.skillAxes(agg.levels, agg.types))));
      el.append(h("div", { style: "height:16px" }), hist);
      // câu hỏi khó
      const qs = rep.questions.filter((q) => q.n >= 1).slice(0, 15);
      const qt = h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Câu hỏi", "Bài", "Mức", "Dạng", "Số HS", "Tỉ lệ đạt", "Tưởng đúng mà sai"].map((x) => h("th", {}, x)))));
      const qb = h("tbody");
      qs.forEach((q) => qb.append(h("tr", {}, h("td", {}, h("div", { class: "qmini", html: q.q })), h("td", {}, "L" + q.g + "·B" + q.l), h("td", {}, q.lv), h("td", {}, TYPE_SHORT[q.t]),
        h("td", { class: "num" }, String(q.n)), h("td", { class: "num" }, h("b", { style: "color:var(--" + (q.m < 0.35 ? "bad" : q.m < 0.6 ? "warn" : "ok") + ")" }, pct(q.m) + "%")),
        h("td", { class: "num", title: "Số em chọn Chắc chắn nhưng làm sai câu này" }, q.cw ? h("b", { style: "color:var(--pen)" }, String(q.cw)) : "–"))));
      qt.append(qb);
      const need = [...new Set(qs.flatMap((q) => [...(q.q || "").matchAll(/data-fig="([0-9a-f]+)"/g)].map((m) => m[1])))].filter((x) => !figCache[x]);
      if (need.length) api.rpc("get_figs", { p_ids: need }).then((f) => { Object.assign(figCache, f); KT.typeset(qt, figCache); }).catch(() => { });
      el.append(h("div", { class: "section-t" }, "Các câu lớp làm kém nhất"), h("div", { class: "tbl-wrap" }, qt));
      KT.typeset(el, figCache);
    };
    await refresh(true);
    stopPoll();
    poll = setInterval(() => { if (document.visibilityState === "visible") { repTick++; refresh(repTick % 3 === 0); } }, 5000);
  }
  async function viewAttempt(id, row, kind) {
    try {
      if (kind === "Phiếu tô") {
        const p = await T("t_omr_attempt", { p_attempt: id });
        if (p.error) throw new Error(p.error);
        const close = KT.modal([KT.omrResult(p, { student: p.student }), h("div", { class: "acts" }, h("button", { class: "btn", onclick: () => close() }, "Đóng"))], { wide: true });
        return;
      }
      const p = await T("t_attempt", { p_attempt: id });
      const ev = p.status === "done" ? KT.evalPayload(p) : null;
      const box = h("div", {});
      box.append(h("h3", {}, p.student + " — " + p.title), h("p", {}, p.status === "done" ? "Điểm: " + fmt(p.score) + " · nộp lúc " + KT.dt(p.submitted_at) : "Đang làm · đã lưu các câu trả lời đến thời điểm hiện tại"));
      if (row) { const fb = flagBox(row.flags); if (fb) box.append(fb); }
      if (ev) box.append(h("div", { class: "radars" }, KT.radarPanel("Theo nội dung", "", KT.contentAxes(Object.entries(ev.byL).map(([k, v]) => ({ key: k, m: v.m / v.w, w: v.w })))),
        KT.radarPanel("Theo mức độ & dạng câu", "", KT.skillAxes(ev.byLv, ev.byT))));
      p.items.forEach((it, i) => box.append(KT.qBlock(it, i, "review", null, { pts: it.pts, withGrade: true })));
      const close = KT.modal([box, h("div", { class: "acts" }, h("button", { class: "btn", onclick: () => close() }, "Đóng"))], { wide: true, figs: p.figs });
    } catch (e) { fail(e); }
  }
  function exportScores(a, rows) {
    const fmtCsv = (v) => (v != null && v !== "" ? String(v).replace(".", ",") : "");
    const data = [["Mã HS", "Họ tên", "Trạng thái", "Điểm lần 1", "Điểm lần 2", "Điểm cao nhất", "Điểm bài bổ sung", "Bài bổ sung", "Đánh giá hoàn thành", "Bắt đầu", "Nộp lúc"]].concat(rows.map((r) => {
      const atts = Array.isArray(r.attempts) ? r.attempts : [];
      const s1 = atts[0] && atts[0].status === "done" ? atts[0].score : null;
      const s2 = atts[1] && atts[1].status === "done" ? atts[1].score : null;
      const doneAtts = atts.filter((x) => x.status === "done" && x.score != null);
      const best = doneAtts.length ? Math.max(...doneAtts.map((x) => +x.score)) : (r.status === "done" ? r.score : null);
      const rems = Array.isArray(r.remedials) ? r.remedials : [];
      const remDone = rems.filter((x) => x.status === "done");
      const remPending = rems.length - remDone.length;
      const remScoreStr = rems.length ? rems.map((x) => x.status === "done" ? (x.score != null ? fmtCsv(x.score) : "Xong") : "Chưa làm").join(" | ") : "Không có";
      const remStStr = rems.length ? (remDone.length + "/" + rems.length + " bài") : "Không có";
      const ok = best != null && +best >= 8 && remPending === 0;
      return [
        r.code, r.name,
        r.status === "done" ? "Đã nộp" : r.status === "doing" ? "Đang làm" : "Chưa làm",
        fmtCsv(s1), fmtCsv(s2), fmtCsv(best),
        remScoreStr, remStStr,
        ok ? "Hoàn thành" : "Chưa hoàn thành",
        r.started_at ? KT.dt(r.started_at) : "",
        r.submitted_at ? KT.dt(r.submitted_at) : "",
      ];
    }));
    download("Diem_" + a.class + "_" + a.title.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40) + ".csv", data);
  }
  function download(name, rows) {
    const csv = "\ufeff" + rows.map((r) => r.map((x) => '"' + String(x ?? "").replace(/"/g, '""') + '"').join(";")).join("\r\n");
    const a = h("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), download: name });
    document.body.append(a); a.click(); a.remove();
  }

  /* ---------------- GIAO ĐỀ ---------------- */
  function bankCounts(lessons) {
    const set = new Set(lessons), c = { MC: 0, TF: 0, SA: 0 };
    for (const s of ov.bank || []) if (set.has(s.g + "-" + s.l)) c[s.t] += s.n;
    return c;
  }
  function tabAssign(el) {
    if (!ov.classes.length) { el.append(h("div", { class: "panel empty" }, "Cần tạo lớp và nhập học sinh trước (mục “Lớp & học sinh”).")); return; }
    const f = {};
    const pad = (n) => String(n).padStart(2, "0");
    const local = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
    f.cls = h("select", { id: "fCls" }, ov.classes.map((c) => h("option", { value: c.id }, c.name + " (" + c.n + " HS)")));
    f.grade = h("select", { id: "fGrade" }, KT.GRADES.map((g) => h("option", { value: g }, "Toán " + g)));
    const c0 = ov.classes[0]; if (c0.grade && CUR[c0.grade]) f.grade.value = c0.grade;
    f.kind = h("select", { id: "fKind" }, [["lesson", "Theo bài"], ["chapter", "Theo chương"], ["GK1", "Giữa học kì I"], ["HK1", "Cuối học kì I"], ["GK2", "Giữa học kì II"], ["HK2", "Cuối học kì II"],
      ["grade", "Theo khối (cả năm)"], ["paper", "Theo đề có sẵn"], ["ts6", "Ôn thi vào lớp 6"], ["ts10", "Ôn thi vào lớp 10"], ["tn", "Thi thử tốt nghiệp THPT"], ["dgnl_full", "Thi thử ĐGNL ĐHQG-HCM (đủ 120 câu)"], ["dgnl_part", "Luyện ĐGNL theo phần thi"], ["custom", "Tự chọn nhiều bài"], ["tags", "Chọn theo ID câu hỏi"]].map(([v, l]) => h("option", { value: v }, l)));
    f.sub = h("select", { id: "fSub" });
    const subWrap = h("div", { class: "full" }, h("label", { for: "fSub" }, "Bài / chương"), f.sub);
    const pick = h("div", { class: "lesson-pick full hidden" });
    // --- chọn theo ID câu hỏi
    const parseTags = (txt) => [...new Set(String(txt || "").split(/[\s,;]+/).map((x) => x.replace(/[\[\]]/g, "").trim().toUpperCase()).filter(Boolean))];
    f.tags = h("textarea", { id: "fTags", rows: 2, placeholder: "VD: 05B59-VD, TS6-CD02, 06B09-TH, 10B02-NB, TS10-HH02", style: "min-height:64px" });
    const tagSearch = h("input", { type: "search", placeholder: "Lọc danh sách ID…", "aria-label": "Lọc danh sách ID", style: "max-width:260px" });
    const tagList = h("div", { class: "tag-list" });
    const tagInfo = h("div", { class: "tag-info" });
    const tagGroups = {}; let tagMatch = null, tagTimer = null, tagSeq = 0;
    const tagWrap = h("div", { class: "full tagbox hidden" },
      L0("fTags", "ID câu hỏi cần kiểm tra"), f.tags,
      h("p", { class: "sub", style: "margin:4px 0 12px" }, "Nhập một hoặc nhiều ID, cách nhau bằng dấu phẩy. Nhập phần đầu là lấy cả nhóm: “2D1” = mọi câu có ID bắt đầu bằng 2D1. Dấu * thay cho đoạn bất kỳ: “2D1*-2”. Hoặc tích chọn trong danh sách bên dưới."),
      h("div", { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:8px" }, tagSearch,
        h("button", { type: "button", class: "btn ghost sm", onclick: () => previewTags() }, "Xem trước câu hỏi")),
      tagList, tagInfo);
    function L0(id, t) { return h("label", { for: id }, t); }
    // --- chọn đề có sẵn (đồng bộ từ thư mục DETHI_TEX)
    const PK = { TNTHPT: "Thi thử TN THPT", DGNL: "Đánh giá năng lực", TS10: "Tuyển sinh lớp 10", TS6: "Tuyển sinh lớp 6", HSG: "Học sinh giỏi", GHK1: "Giữa kì I", CHK1: "Cuối kì I", GHK2: "Giữa kì II", CHK2: "Cuối kì II", BAI: "Theo bài", KHAC: "Đề khác" };
    const PORD = ["TNTHPT", "DGNL", "TS10", "TS6", "HSG", "GHK1", "CHK1", "GHK2", "CHK2", "BAI", "KHAC"];
    const foldVi = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
    const papers = {}; let paperSel = null;
    const paperSearch = h("input", { type: "search", placeholder: "Tìm theo tên trường, sở, bài…", "aria-label": "Tìm đề", style: "max-width:320px" });
    const paperKind = h("select", { "aria-label": "Loại đề", style: "max-width:200px" });
    const paperList = h("div", { class: "paper-list", role: "radiogroup", "aria-label": "Chọn đề" });
    const paperWrap = h("div", { class: "full paperbox hidden" }, h("label", {}, "Chọn đề"),
      h("div", { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:8px" }, paperKind, paperSearch), paperList);
    const pctx = (p) => [p.counts.MC ? p.counts.MC + " NPA" : "", p.counts.TF ? p.counts.TF + " Đ/S" : "", p.counts.SA ? p.counts.SA + " TLN" : ""].filter(Boolean).join(" · ");
    const drawPapers = () => {
      const g = +f.grade.value, all = papers[g] || [], qy = foldVi(paperSearch.value.trim()), kd = paperKind.value;
      paperList.innerHTML = "";
      if (!all.length) { paperList.append(h("div", { class: "empty", style: "padding:12px" }, "Chưa có đề Toán " + g + ". Đặt file .tex của đề vào thư mục D:\\TOÁN\\DETHI_TEX\\" + g + "\\… để công cụ đồng bộ tự đưa lên.")); return; }
      const rows = all.filter((p) => (!kd || p.kind === kd) && (!qy || foldVi(p.title + " " + p.src).includes(qy)));
      if (!rows.length) { paperList.append(h("div", { class: "empty", style: "padding:12px" }, "Không có đề nào khớp.")); return; }
      rows.slice(0, 200).forEach((p) => {
        const rb = h("input", { type: "radio", name: "paperPick", value: p.id, checked: paperSel === p.id, onchange: () => { paperSel = p.id; update(true); } });
        paperList.append(h("label", { class: "chk paper-row" + (paperSel === p.id ? " on" : "") }, rb,
          h("span", {}, h("b", {}, p.title), h("small", {}, (PK[p.kind] || "Đề") + " · " + p.n + " câu (" + pctx(p) + ") · " + p.minutes + " phút" + (p.n_src > p.n ? " · thiếu " + (p.n_src - p.n) + " câu chưa dựng được hình" : "")))));
      });
      if (rows.length > 200) paperList.append(h("div", { class: "sub" }, "… còn " + (rows.length - 200) + " đề, gõ để lọc."));
    };
    const loadPapers = async () => {
      const g = +f.grade.value;
      if (!papers[g]) { paperList.innerHTML = ""; paperList.append(h("div", { class: "loading", style: "padding:16px" }, "Đang tải danh sách đề…")); try { papers[g] = await T("t_papers", { p_grade: g }); } catch (e) { fail(e); papers[g] = []; } }
      const ks = PORD.filter((k) => papers[g].some((p) => p.kind === k));
      paperKind.innerHTML = ""; paperKind.append(h("option", { value: "" }, "Mọi loại đề (" + papers[g].length + ")"), ...ks.map((k) => h("option", { value: k }, PK[k] + " (" + papers[g].filter((p) => p.kind === k).length + ")")));
      if (!papers[g].some((p) => p.id === paperSel)) paperSel = null;
      drawPapers(); update(true);
    };
    paperSearch.addEventListener("input", drawPapers); paperKind.addEventListener("change", drawPapers);
    const drawTagList = () => {
      const g = +f.grade.value, rows = tagGroups[g] || [], cur = new Set(parseTags(f.tags.value)), qy = tagSearch.value.trim().toUpperCase();
      tagList.innerHTML = "";
      const shown = rows.filter((r) => !qy || r.tag.includes(qy));
      if (!rows.length) { tagList.append(h("div", { class: "empty", style: "padding:12px" }, "Khối này chưa có câu nào gắn ID trong file .tex.")); return; }
      shown.slice(0, 400).forEach((r) => {
        const cb = h("input", { type: "checkbox", checked: cur.has(r.tag), onchange: () => {
          const now = parseTags(f.tags.value).filter((x) => x !== r.tag);
          if (cb.checked) now.push(r.tag);
          f.tags.value = now.join(", "); onTags();
        } });
        const parts = [["MC", "NPA"], ["TF", "Đ/S"], ["SA", "TLN"]].filter(([t]) => r[t]).map(([t, l]) => l + " " + r[t]).join(" · ");
        tagList.append(h("label", { class: "chk tag-row" }, cb, h("b", { class: "mono" }, r.tag), h("small", {}, r.n + " câu (" + parts + ") · Bài " + r.l.join(", "))));
      });
      if (shown.length > 400) tagList.append(h("div", { class: "sub" }, "… còn " + (shown.length - 400) + " nhóm, gõ để lọc."));
    };
    const loadTagGroups = async () => {
      const g = +f.grade.value;
      if (!tagGroups[g]) { tagList.innerHTML = ""; tagList.append(h("div", { class: "loading", style: "padding:16px" }, "Đang tải danh sách ID…")); try { tagGroups[g] = await T("t_tag_groups", { p_g: g }); } catch (e) { fail(e); tagGroups[g] = []; } }
      drawTagList();
    };
    const levelsSel = () => { const l = Object.entries(f.levels).filter(([, x]) => x.checked).map(([k]) => k); return l.length === 4 ? null : l; };
    const onTags = () => {
      clearTimeout(tagTimer);
      tagTimer = setTimeout(async () => {
        const tags = parseTags(f.tags.value), my = ++tagSeq;
        if (!tags.length) { tagMatch = null; update(false); drawTagList(); return; }
        try { const m = await T("t_tag_match", { p_tags: tags, p_levels: levelsSel() }); if (my === tagSeq) { tagMatch = m; update(false); drawTagList(); } } catch (e) { fail(e); }
      }, 350);
    };
    f.tags.addEventListener("input", onTags);
    tagSearch.addEventListener("input", drawTagList);
    async function previewTags() {
      const tags = parseTags(f.tags.value);
      if (!tags.length) return KT.toast("Nhập hoặc chọn ít nhất một ID.", "bad");
      let m; try { m = await T("t_tag_match", { p_tags: tags, p_levels: levelsSel(), p_preview: 60 }); } catch (e) { return fail(e); }
      const box = h("div", {}, h("h3", {}, "Các câu khớp với ID đã chọn"), h("p", {}, (m.counts.MC + m.counts.TF + m.counts.SA) + " câu" + (m.preview.length < m.counts.MC + m.counts.TF + m.counts.SA ? " · hiện " + m.preview.length + " câu đầu" : "")));
      const list = h("div", {});
      m.preview.forEach((q, i) => list.append(h("div", { class: "prev-q" }, h("div", { class: "bk-meta" }, h("b", { class: "mono" }, q.tag), h("span", { class: "lvl" }, KT.LV[q.lv] || q.lv), h("span", {}, TYPE_SHORT[q.t]), h("span", {}, KT.lessonName(q.g + "-" + q.l, true))),
        h("div", { class: "qmini", html: q.q }),
        q.t !== "SA" && q.o && q.o.length ? h("ol", { class: "prev-o", type: q.t === "MC" ? "A" : "a" }, q.o.map((o) => h("li", { html: o }))) : null)));
      box.append(list);
      const close = KT.modal([box, h("div", { class: "acts" }, h("button", { class: "btn", onclick: () => close() }, "Đóng"))], { wide: true });
      const need = [...new Set(m.preview.flatMap((q) => [...((q.q || "") + JSON.stringify(q.o || "")).matchAll(/data-fig=\\?"([0-9a-f]+)/g)].map((x) => x[1])))];
      let figs = {}; if (need.length) { try { figs = await api.rpc("get_figs", { p_ids: need }); } catch (e) { } }
      KT.typeset(list, figs);
    }
    f.title = h("input", { id: "fTitle" });
    f.mc = h("input", { type: "number", min: 0, max: 60, id: "fMC" }); f.tf = h("input", { type: "number", min: 0, max: 30, id: "fTF" }); f.sa = h("input", { type: "number", min: 0, max: 30, id: "fSA" });
    f.min = h("input", { type: "number", min: 5, max: 240, id: "fMin" });
    const now = new Date();
    f.open = h("input", { type: "datetime-local", id: "fOpen", value: local(now) });
    f.close = h("input", { type: "datetime-local", id: "fClose" });
    f.max = h("input", { type: "number", min: 1, max: 20, value: 1, id: "fMax" });
    f.show = h("input", { type: "checkbox", id: "fShow", checked: true });
    f.levels = {}; ["NB", "TH", "VD", "VDC"].forEach((k) => (f.levels[k] = h("input", { type: "checkbox", checked: true, id: "lv" + k })));
    const avail = h("div", { class: "avail full" });
    const lvRow = h("div", {}, h("label", {}, "Mức độ được bốc"), h("div", { style: "display:flex;gap:12px;flex-wrap:wrap" }, ["NB", "TH", "VD", "VDC"].map((k) => h("label", { class: "chk" }, f.levels[k], k))));
    let bp = null, dst = null;
    const fillSub = () => {
      const g = +f.grade.value;
      // loại đề chỉ dành cho một số khối
      const only = { tn: g >= 10, dgnl_full: g >= 10, dgnl_part: g >= 10, ts10: g === 9, ts6: g === 5 };
      [...f.kind.options].forEach((o) => { if (o.value in only) { o.disabled = !only[o.value]; o.hidden = !only[o.value]; } });
      if (f.kind.selectedOptions[0] && f.kind.selectedOptions[0].disabled) f.kind.value = "lesson";
      const k = f.kind.value;
      f.sub.innerHTML = ""; subWrap.classList.toggle("hidden", !(k === "lesson" || k === "chapter" || k === "dgnl_part"));
      subWrap.querySelector("label").textContent = k === "dgnl_part" ? "Phần thi" : "Bài / chương";
      const isEx = k.startsWith("dgnl_"); [f.mc, f.tf, f.sa].forEach((x) => (x.disabled = isEx));
      if (isEx && !dst) { T("dgnl_stats").then((d) => { dst = d || {}; fillSub(); }).catch(() => (dst = {})); }
      if (k === "dgnl_part") KT.DGNL.secs.forEach((S) => f.sub.append(h("option", { value: S.k }, S.name + " (" + (dst && dst[S.k] ? dst[S.k].n : 0) + " câu)")));
      pick.classList.toggle("hidden", k !== "custom");
      tagWrap.classList.toggle("hidden", k !== "tags");
      paperWrap.classList.toggle("hidden", k !== "paper");
      [f.mc, f.tf, f.sa].forEach((x) => (x.disabled = isEx || k === "paper"));
      lvRow.classList.toggle("hidden", k === "paper" || isEx);
      if (k === "paper") { loadPapers(); return; }
      if (k === "tags") { loadTagGroups(); onTags(); }
      if (k === "lesson") CUR[g].chapters.forEach((ch) => { const og = h("optgroup", { label: "Chương " + romans[ch.no] }); ch.lessons.forEach((L) => { const c = bankCounts([g + "-" + L.no]); og.append(h("option", { value: L.no }, "Bài " + L.no + ". " + L.name + " (" + (c.MC + c.TF + c.SA) + " câu)")); }); f.sub.append(og); });
      if (k === "chapter") CUR[g].chapters.forEach((ch) => { const c = bankCounts(KT.chapterLessons(g, ch.no)); f.sub.append(h("option", { value: ch.no }, "Chương " + romans[ch.no] + ". " + ch.name + " (" + (c.MC + c.TF + c.SA) + ")")); });
      if (k === "custom") { pick.innerHTML = ""; KT.lessonsOf(g).forEach((key) => { const c = bankCounts([key]); pick.append(h("label", { class: "chk" }, h("input", { type: "checkbox", value: key, onchange: () => update(false) }), KT.lessonName(key) + " (" + (c.MC + c.TF + c.SA) + ")")); }); }
      update(true);
    };
    const update = (resetCounts) => {
      const g = +f.grade.value, k = f.kind.value, B = KT.blueprint;
      if (k === "lesson") bp = B.lesson(g, +f.sub.value || 1);
      else if (k === "chapter") bp = B.chapter(g, +f.sub.value || 1);
      else if (["GK1", "HK1", "GK2", "HK2"].includes(k)) bp = B.term(g, k);
      else if (k === "grade") bp = B.grade(g);
      else if (k === "tn") bp = B.tn();
      else if (k === "ts6") bp = B.ts6();
      else if (k === "ts10") bp = B.ts10();
      else if (k === "dgnl_full") bp = B.dgnlFull();
      else if (k === "dgnl_part") bp = B.dgnlPart(f.sub.value || "TV");
      else if (k === "paper") { const p = (papers[g] || []).find((x) => x.id === paperSel);
        bp = p ? { kind: "Theo đề", grade: g, title: p.title, paper: p.id, counts: Object.assign({ MC: 0, TF: 0, SA: 0 }, p.counts), minutes: p.minutes } : { kind: "Theo đề", grade: g, title: "", paper: null, counts: { MC: 0, TF: 0, SA: 0 }, minutes: 90 }; }
      else if (k === "tags") { const tg = parseTags(f.tags.value); bp = { kind: "Theo ID", grade: g, title: "Kiểm tra theo ID " + (tg.length ? tg.slice(0, 4).join(", ") + (tg.length > 4 ? "…" : "") : "") , lessons: tagMatch ? tagMatch.lessons : [], tags: tg, counts: { MC: 10, TF: 2, SA: 2 }, minutes: 30 }; }
      else { const ls = [...pick.querySelectorAll("input:checked")].map((x) => x.value); bp = { kind: "Tự chọn", grade: g, title: "Kiểm tra " + (ls.length ? ls.map((x) => "B" + x.split("-")[1]).join(", ") : "") + " · Toán " + g, lessons: ls, counts: { MC: 12, TF: 4, SA: 6 }, minutes: 45 }; }
      if (k === "tags" && !resetCounts && f.title.dataset.auto !== "0") f.title.value = bp.title;
      if (resetCounts) { const fc = k === "tags" ? bp.counts : KT.fitCounts(bp.counts, bankCounts(bp.lessons)); if (k !== "tags" && !(fc.MC + fc.TF + fc.SA)) Object.assign(fc, bp.counts);
        f.title.dataset.auto = "1"; f.title.value = bp.title; f.mc.value = fc.MC; f.tf.value = fc.TF; f.sa.value = fc.SA; f.min.value = bp.minutes; setClose(); }
      avail.innerHTML = "";
      if (k === "paper") {
        if (resetCounts) [...paperList.querySelectorAll(".paper-row")].forEach((r) => r.classList.toggle("on", r.querySelector("input").checked));
        if (!bp.paper) { avail.append("Chọn một đề trong danh sách ở trên."); return; }
        avail.append(h("span", { style: "color:var(--ok)" }, "Cả lớp làm cùng một đề: đủ " + (bp.counts.MC + bp.counts.TF + bp.counts.SA) + " câu, giữ nguyên thứ tự câu và phương án như đề gốc."));
        return;
      }
      if (bp.exam) {
        if (resetCounts) { f.mc.value = bp.counts.MC; f.tf.value = 0; f.sa.value = 0; }
        if (!dst) { avail.append("Đang đếm số câu ĐGNL trong ngân hàng…"); return; }
        const parts = bp.parts.map((x) => { const S = KT.dgnlSec(x.k), have = dst[x.k] ? dst[x.k].n : 0; return { S, need: x.n, have }; });
        avail.append("Ngân hàng ĐGNL: " + parts.map((x) => x.S.name + " " + x.have + "/" + x.need).join(" · ") + ". ");
        const lack = parts.filter((x) => x.have < x.need);
        if (lack.length) avail.append(h("b", { style: "color:var(--bad)" }, "Thiếu câu ở: " + lack.map((x) => x.S.name).join(", ") + " — đề sẽ ít câu hơn. Soạn thêm file .tex có thẻ [DGNL-…] trong thư mục TOÁN."));
        else avail.append(h("span", { style: "color:var(--ok)" }, "Mỗi học sinh nhận một đề riêng, đoạn văn đi kèm đủ các câu của nó."));
        return;
      }
      if (k === "tags") {
        if (!bp.tags.length) { avail.append("Nhập hoặc tích chọn ID câu hỏi ở trên."); return; }
        if (!tagMatch) { avail.append("Đang đếm số câu khớp…"); return; }
        const tc = tagMatch.counts;
        avail.append("Khớp " + (tc.MC + tc.TF + tc.SA) + " câu: " + tc.MC + " nhiều phương án · " + tc.TF + " đúng/sai · " + tc.SA + " trả lời ngắn" + (tagMatch.lessons.length ? " (" + KT.bpScope({ lessons: tagMatch.lessons }) + "). " : ". "));
        const lk = [["MC", f.mc], ["TF", f.tf], ["SA", f.sa]].filter(([t, inp]) => +inp.value > tc[t]);
        if (lk.length) avail.append(h("b", { style: "color:var(--bad)" }, "Không đủ câu: " + lk.map(([t]) => TYPE_SHORT[t]).join(", ") + " — đề sẽ ít câu hơn."));
        else avail.append(h("span", { style: "color:var(--ok)" }, "Mỗi em bốc ngẫu nhiên đúng số câu đã nhập từ các câu khớp. Muốn cả lớp làm đủ mọi câu thì nhập số câu bằng số câu khớp."));
        return;
      }
      const c = bankCounts(bp.lessons);
      avail.append("Ngân hàng hiện có cho phạm vi này: " + c.MC + " câu nhiều phương án · " + c.TF + " đúng/sai · " + c.SA + " trả lời ngắn. ");
      const lack = [["MC", f.mc], ["TF", f.tf], ["SA", f.sa]].filter(([t, inp]) => +inp.value > c[t]);
      if (lack.length) avail.append(h("b", { style: "color:var(--bad)" }, "Không đủ câu: " + lack.map(([t]) => TYPE_SHORT[t]).join(", ") + " — đề sẽ ít câu hơn."));
      else avail.append(h("span", { style: "color:var(--ok)" }, "Đủ câu để mỗi học sinh nhận một đề ngẫu nhiên."));
    };
    const setClose = () => { const o = new Date(f.open.value); f.close.value = local(new Date(o.getTime() + ((+f.min.value || 45) + 10) * 60000)); };
    f.grade.onchange = fillSub; f.kind.onchange = fillSub; f.sub.onchange = () => update(true);
    f.title.addEventListener("input", () => (f.title.dataset.auto = "0"));
    Object.values(f.levels).forEach((x) => x.addEventListener("change", () => { if (f.kind.value === "tags") onTags(); }));
    [f.mc, f.tf, f.sa].forEach((x) => (x.oninput = () => update(false)));
    f.min.oninput = setClose; f.open.onchange = setClose;
    f.cls.onchange = () => { const c = ov.classes.find((x) => x.id === +f.cls.value); if (c && c.grade && CUR[c.grade]) { f.grade.value = c.grade; fillSub(); } };
    const L = (id, t) => h("label", { for: id }, t);
    const form = h("div", { class: "form ga-form" },
      h("div", { class: "ga-cls" }, L("fCls", "Lớp"), f.cls), h("div", {}, L("fGrade", "Khối kiến thức"), f.grade), h("div", {}, L("fKind", "Loại đề"), f.kind), subWrap, pick, tagWrap, paperWrap,
      h("div", { class: "full" }, L("fTitle", "Tên bài kiểm tra"), f.title),
      h("div", {}, L("fMC", "Số câu nhiều phương án"), f.mc), h("div", {}, L("fTF", "Số câu đúng/sai"), f.tf), h("div", {}, L("fSA", "Số câu trả lời ngắn"), f.sa), h("div", {}, L("fMin", "Thời gian làm (phút)"), f.min),
      avail,
      h("div", {}, L("fOpen", "Mở lúc"), f.open), h("div", {}, L("fClose", "Đóng lúc (hết giờ thì tự thu bài)"), f.close), h("div", {}, L("fMax", "Số lần được làm"), f.max),
      lvRow,
      h("label", { class: "chk full" }, f.show, "Cho học sinh xem đáp án và lời giải sau khi nộp"),
      h("div", { class: "full" }, h("button", { class: "btn", onclick: submitAssign }, "Giao đề")));
    async function submitAssign(e) {
      if (f.kind.value === "tags") { if (!bp.tags.length) return KT.toast("Chưa nhập ID câu hỏi nào.", "bad"); if (tagMatch && !(tagMatch.counts.MC + tagMatch.counts.TF + tagMatch.counts.SA)) return KT.toast("Không có câu nào khớp với ID đã nhập.", "bad"); }
      else if (f.kind.value === "paper") { if (!bp.paper) return KT.toast("Chưa chọn đề nào.", "bad"); }
      else if (!bp.exam && !bp.lessons.length) return KT.toast("Chưa chọn bài nào.", "bad");
      const levels = Object.entries(f.levels).filter(([, x]) => x.checked).map(([k]) => k);
      const b2 = Object.assign({}, bp, { title: f.title.value.trim() || bp.title, counts: { MC: +f.mc.value || 0, TF: +f.tf.value || 0, SA: +f.sa.value || 0 }, minutes: +f.min.value || bp.minutes,
        levels: levels.length === 4 ? null : levels });
      if (bp.exam) { b2.counts = { MC: bp.parts.reduce((a, x) => a + x.n, 0), TF: 0, SA: 0 }; delete b2.levels; }
      if (bp.paper) { b2.counts = bp.counts; delete b2.levels; }
      if (!b2.counts.MC && !b2.counts.TF && !b2.counts.SA) return KT.toast("Đề chưa có câu nào.", "bad");
      e.target.disabled = true;
      try {
        const r = await T("t_assign", { p_class: +f.cls.value, p_title: b2.title, p_kind: b2.kind, p_grade: b2.grade, p_blueprint: b2,
          p_opens: new Date(f.open.value).toISOString(), p_closes: new Date(f.close.value).toISOString(), p_max: +f.max.value || 1, p_show: f.show.checked });
        KT.toast("Đã giao đề cho lớp", "ok");
        ov = await T("t_overview"); tab = "monitor"; store.set("kt_t_tab", tab); curAsg = r.id; render();
      } catch (ex) { fail(ex); e.target.disabled = false; }
    }
    el.append(h("div", { class: "panel" }, h("h3", {}, "Giao đề kiểm tra"), h("p", { class: "sub" }, "Mỗi học sinh nhận một đề bốc ngẫu nhiên riêng theo cấu trúc này, cùng số câu từng phần, rải đều các bài và mức độ; thứ tự phương án được xáo. Riêng loại “Theo đề có sẵn”: cả lớp làm chung một đề thật, giữ nguyên như đề gốc."), form));
    fillSub();
  }

  /* ---------------- LỚP & HỌC SINH ---------------- */
  async function pendingPanel(el) {
    let d;
    try { d = await T("t_pending"); } catch (e) { fail(e); return; }
    const box = h("div", { class: "panel pending" });
    const sw = h("input", { type: "checkbox", id: "regOpen", checked: d.open, onchange: async () => {
      try { await T("t_register_open", { p_open: sw.checked }); KT.toast(sw.checked ? "Đã mở cho học sinh tự đăng ký" : "Đã tạm đóng đăng ký", "ok"); } catch (e) { fail(e); sw.checked = !sw.checked; }
    } });
    box.append(h("div", { class: "review-t" }, h("h3", { style: "margin:0" }, "Học sinh tự đăng ký" + (d.items.length ? " – chờ duyệt (" + d.items.length + ")" : "")), h("span", { class: "sp" }),
      d.admin ? h("label", { class: "chk" }, sw, "Cho phép học sinh tự đăng ký trên trang đăng nhập") : null));
    if (!d.items.length) { box.append(h("p", { class: "sub", style: "margin:8px 0 0" }, d.open ? "Chưa có đăng ký mới. Học sinh bấm “Đăng ký” ở trang đăng nhập, tài khoản chỉ dùng được sau khi được duyệt ở đây." : "Đăng ký đang tạm đóng.")); el.append(box); return; }
    const act = async (ids, ok, cls) => {
      try { const r = await T("t_approve", { p_ids: ids, p_approve: ok, p_class: cls || null }); KT.toast((ok ? "Đã duyệt " : "Đã từ chối ") + r.n + " học sinh", "ok"); ov = await T("t_overview"); render(); } catch (e) { fail(e); }
    };
    const sels = {};
    const tb = h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Mã", "Họ tên", "Xếp vào lớp", "Điện thoại", "Lời nhắn", "Đăng ký lúc", ""].map((x) => h("th", {}, x)))));
    const tbody = h("tbody");
    d.items.forEach((x) => {
      const cur0 = ov.classes.find((c) => c.name === x.class);
      const sel = sels[x.id] = h("select", { class: "mini" }, h("option", { value: "" }, "— chọn lớp —"), ov.classes.map((c) => h("option", { value: c.id, selected: cur0 && c.id === cur0.id }, c.name)));
      tbody.append(h("tr", {}, h("td", { class: "mono" }, x.code), h("td", {}, h("b", {}, x.name)), h("td", {}, sel),
        h("td", {}, x.phone ? h("a", { href: "tel:" + x.phone }, x.phone) : "–"), h("td", { style: "white-space:normal;max-width:240px" }, x.note || "–"), h("td", {}, KT.dt(x.at)),
        h("td", {}, h("div", { style: "display:flex;gap:8px" },
          h("button", { class: "btn sm", onclick: () => { if (!sel.value) return KT.toast("Chọn lớp cho em này trước khi duyệt.", "bad"); act([x.id], true, +sel.value); } }, "Duyệt"),
          h("button", { class: "btn ghost sm", onclick: () => KT.confirm("Từ chối đăng ký?", "Xoá đăng ký của <b>" + esc(x.name) + "</b>. Em có thể đăng ký lại sau.", "Từ chối", () => act([x.id], false)) }, "Từ chối")))));
    });
    tb.append(tbody);
    box.append(h("div", { class: "tbl-wrap", style: "margin-top:12px" }, tb));
    box.append(h("div", { style: "margin-top:12px;display:flex;gap:8px;flex-wrap:wrap" }, h("button", { class: "btn sm", onclick: async () => {
      const groups = {};
      d.items.forEach((x) => { const v = sels[x.id].value; if (v) (groups[v] = groups[v] || []).push(x.id); });
      if (!Object.keys(groups).length) return KT.toast("Chưa em nào được chọn lớp.", "bad");
      for (const [c, ids] of Object.entries(groups)) await T("t_approve", { p_ids: ids, p_approve: true, p_class: +c }).catch(fail);
      KT.toast("Đã duyệt các em đã chọn lớp", "ok"); ov = await T("t_overview"); render();
    } }, "Duyệt tất cả (đã chọn lớp)")));
    el.append(box);
  }
  /* ---------------- yêu cầu đặt lại PIN & gộp tài khoản trùng ---------------- */
  async function pinResetPanel(el, compact) {
    let reqs = [];
    try { reqs = (await T("t_pin_requests")) || []; } catch (_) { return; }
    if (!reqs.length && compact) return;
    if (!reqs.length) {
      el.append(h("div", { class: "panel", style: "margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap" },
        h("div", {}, h("b", {}, "Quản lí tài khoản & Chống tạo trùng"), h("div", { class: "sub", style: "margin-top:2px" }, "Không có yêu cầu đặt lại mã PIN nào đang chờ.")),
        h("button", { type: "button", class: "btn ghost sm", onclick: () => openDuplicatesModal() }, "Tìm & Gộp tài khoản trùng")));
      return;
    }
    const box = h("div", { class: "panel", style: "margin-bottom:16px;border:1.5px solid color-mix(in srgb,var(--bad) 45%,var(--line));background:linear-gradient(135deg,var(--bad-soft),var(--surface))" });
    box.append(h("div", { class: "review-t", style: "margin-bottom:12px" },
      h("h3", { style: "margin:0;color:var(--bad)" }, "🔔 Yêu cầu đặt lại mã PIN (" + reqs.length + ")"),
      h("span", { class: "sp" }),
      h("button", { type: "button", class: "btn ghost sm", onclick: () => openDuplicatesModal() }, "Tìm & Gộp tài khoản trùng")));
    const list = h("div", { style: "display:flex;flex-direction:column;gap:8px" });
    reqs.forEach((r) => {
      const pinIn = h("input", { type: "text", inputmode: "numeric", maxlength: 6, class: "mini", placeholder: "PIN 6 số (trống = tự sinh)", style: "width:200px;font-size:13px" });
      const row = h("div", { style: "display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px;border-radius:var(--r-md);background:var(--surface);border:1px solid var(--line)" },
        h("div", { style: "min-width:200px;flex:1" },
          h("div", {}, h("b", {}, r.name), " · SBD ", h("code", { class: "mono", style: "font-weight:800;color:var(--brand)" }, r.code),
            r.class_name ? " · " + r.class_name : (r.grade ? " · Khối " + r.grade : "")),
          h("div", { class: "sub", style: "font-size:12.5px;margin-top:2px" },
            (r.phone ? "SĐT: " + r.phone + " · " : "") + (r.note ? "Ghi chú: " + r.note + " · " : "") + (r.created_at ? "Gửi lúc " + new Date(r.created_at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : ""))),
        h("div", { style: "display:flex;align-items:center;gap:8px;flex-wrap:wrap" },
          pinIn,
          h("button", { type: "button", class: "btn sm", onclick: async () => {
            const p = pinIn.value.trim();
            if (p && !/^[0-9]{6}$/.test(p)) return KT.toast("Mã PIN phải gồm đúng 6 chữ số (hoặc để trống để tự sinh).", "bad");
            try {
              const res = await T("t_pin_request_resolve", { p_req_id: r.id, p_new_pin: p || null, p_dismiss: false });
              if (res && res.error) return KT.toast(res.error, "bad");
              const msgTxt = "Kiến Học Toán gửi em " + res.name + ":\n- Số báo danh: " + res.code + (res.phone ? " (hoặc SĐT " + res.phone + ")" : "") + "\n- Mã PIN mới: " + res.pin + "\n- Đăng nhập ngay: https://kienhoctoan.vn/?dn=1&sbd=" + res.code;
              const zalo = res.phone ? ("https://zalo.me/" + String(res.phone).replace(/[^0-9]/g, "")) : "";
              const cl = KT.modal([
                h("h3", {}, "Đã đặt lại mã PIN cho " + res.name),
                h("p", {}, "Số báo danh: ", h("b", { class: "mono" }, res.code), " · Mã PIN mới:"),
                h("p", { class: "mono", style: "font-size:32px;font-weight:900;letter-spacing:.14em;text-align:center;color:var(--brand);margin:8px 0" }, res.pin),
                h("pre", { style: "white-space:pre-wrap;padding:12px;border-radius:10px;background:var(--surface-2);border:1px solid var(--line);font-size:13px" }, msgTxt),
                h("div", { class: "acts" },
                  h("button", { type: "button", class: "btn acc", onclick: () => { navigator.clipboard.writeText(msgTxt).then(() => KT.toast("Đã sao chép tin nhắn!", "ok")).catch(() => {}); } }, "Sao chép tin nhắn"),
                  zalo ? h("a", { class: "btn ghost", href: zalo, target: "_blank", rel: "noopener" }, "Mở Zalo HS") : null,
                  h("button", { type: "button", class: "btn ghost", onclick: () => { cl(); render(); } }, "Đóng")),
              ]);
            } catch (ex) { fail(ex); }
          } }, "Đặt lại PIN"),
          h("button", { type: "button", class: "btn ghost sm", onclick: async () => {
            try { await T("t_pin_request_resolve", { p_req_id: r.id, p_dismiss: true }); KT.toast("Đã bỏ qua yêu cầu", "ok"); render(); } catch (ex) { fail(ex); }
          } }, "Bỏ qua")));
      list.append(row);
    });
    box.append(list);
    el.append(box);
  }

  async function openDuplicatesModal() {
    const body = h("div", {}, h("div", { class: "loading" }, "Đang quét các tài khoản trùng SĐT / trùng họ tên…"));
    const cl = KT.modal([
      h("h3", {}, "Tìm & Gộp tài khoản học sinh trùng"),
      h("p", { class: "sub" }, "Chọn 1 tài khoản chính để giữ lại rồi bấm Gộp. Toàn bộ lịch sử bài làm, điểm thi, XP, khoá học và SBD cũ sẽ được chuyển gọn sang tài khoản chính."),
      body,
      h("div", { class: "acts" }, h("button", { type: "button", class: "btn ghost", onclick: () => cl() }, "Đóng")),
    ], { wide: true });

    const load = async () => {
      body.innerHTML = "";
      body.append(h("div", { class: "loading" }, "Đang quét…"));
      let groups = [];
      try { groups = (await T("t_student_duplicates")) || []; } catch (ex) { body.innerHTML = ""; body.append(h("div", { class: "note bad" }, ex.message || String(ex))); return; }
      body.innerHTML = "";
      if (!groups.length) {
        body.append(h("div", { class: "empty" }, "Tuyệt vời! Không phát hiện tài khoản học sinh nào bị trùng SĐT hoặc trùng họ tên."));
        return;
      }
      groups.forEach((g) => {
        const items = g.items || [];
        if (items.length < 2) return;
        let keepId = items[0].id;
        const card = h("div", { style: "padding:12px 16px;border-radius:12px;border:1px solid var(--line);background:var(--surface-2);margin-bottom:12px" });
        const rowsBox = h("div", { style: "display:flex;flex-direction:column;gap:8px;margin-top:8px" });
        const drawRows = () => {
          rowsBox.innerHTML = "";
          items.forEach((s) => {
            const isKeep = s.id === keepId;
            rowsBox.append(h("div", { style: "display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 12px;border-radius:9px;background:var(--surface);border:1.5px solid " + (isKeep ? "var(--brand)" : "var(--line)") },
              h("label", { style: "display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;min-width:220px;margin:0" },
                h("input", { type: "radio", name: "keep_" + g.key, checked: isKeep, onchange: () => { keepId = s.id; drawRows(); } }),
                h("div", {},
                  h("div", {}, h("b", {}, s.name), " · SBD ", h("code", { class: "mono" }, s.code), isKeep ? h("span", { class: "pill ok", style: "margin-left:8px" }, "Tài khoản chính") : null),
                  h("div", { class: "sub", style: "font-size:12px" }, (s.phone ? "SĐT " + s.phone + " · " : "") + (s.class_name || (s.grade ? "Khối " + s.grade : "Chưa xếp lớp")) + " · " + (s.attempts || 0) + " bài làm · " + (s.xp || 0) + " KN · " + (s.credits || 0) + " điểm"))),
              !isKeep ? h("button", { type: "button", class: "btn sm", onclick: () => {
                const kp = items.find((x) => x.id === keepId);
                KT.confirm("Gộp tài khoản?", "Chuyển toàn bộ bài làm, khoá học, XP và điểm từ <b>" + KT.esc(s.name) + " (SBD " + KT.esc(s.code) + ")</b> sang tài khoản chính <b>" + KT.esc(kp.name) + " (SBD " + KT.esc(kp.code) + ")</b> rồi xoá nick thừa?", "Gộp ngay", async () => {
                  try {
                    const r = await T("t_student_merge", { p_keep_id: keepId, p_drop_id: s.id });
                    if (r && r.error) return KT.toast(r.error, "bad");
                    KT.toast("Đã gộp SBD " + r.drop_code + " vào SBD " + r.keep_code + " (" + (r.merged_attempts || 0) + " bài làm)!", "ok");
                    ov = await T("t_overview");
                    load();
                  } catch (ex) { fail(ex); }
                });
              } }, "Gộp vào tài khoản chính") : null));
          });
        };
        drawRows();
        card.append(h("div", { style: "font-weight:800;font-size:13.5px;color:var(--brand)" }, g.reason + " (" + items.length + " tài khoản)"), rowsBox);
        body.append(card);
      });
    };
    load();
  }

  /* ---------------- LỚP & HỌC SINH: thẻ lớp -> trang lớp -> hồ sơ học sinh ---------------- */
  let clsView = store.get("kt_t_clsview", null), clsSub = "stats", clsStu = null, clsAll = null, clsCourses = null;
  const setCls = (v) => { clsView = v; clsStu = null; store.set("kt_t_clsview", v); render(); window.scrollTo(0, 0); };
  const GRADE_HUE = (g) => ["#7c3aed", "#db2777", "#ea580c", "#ca8a04", "#16a34a", "#0d9488", "#0891b2", "#2563eb", "#4f46e5", "#7c3aed", "#9333ea", "#c026d3"][(+g || 1) - 1] || "#4f46e5";
  async function loadAllStudents(force) {
    if (!clsAll || force) clsAll = (await T("t_course_students", { p_course_id: null })) || [];
    return clsAll;
  }
  async function loadCourses() {
    if (!clsCourses) clsCourses = crsListCache || (await T("t_courses_list")) || [];
    return clsCourses;
  }
  async function tabClasses(el) {
    if (clsStu) {
      const backTo = clsView ? { label: clsView.t === "class" ? "Lớp " + ((ov.classes.find((c) => c.id === clsView.id) || {}).name || "") : "Khoá " + (clsView.name || ""), go: () => { clsStu = null; render(); } }
        : { label: "Tất cả lớp", go: () => { clsStu = null; render(); } };
      return studentProfile(el, clsStu, backTo);
    }
    if (clsView && clsView.t === "class" && ov.classes.some((c) => c.id === clsView.id)) return classPage(el, clsView.id);
    if (clsView && clsView.t === "course") return coursePage(el, clsView);
    return classesHome(el);
  }

  function newClassDlg() {
    const me0 = ov.me || {}, tt0 = String(me0.title || "Thầy").trim(), last0 = String(me0.name || "").trim().split(/\s+/).pop() || "";
    const callUp = (tt0.split(/\s+/).length > 1 ? tt0 : (tt0 + " " + last0).trim()).toLocaleUpperCase("vi");
    const sugg = (g) => callUp + " TOÁN " + g;
    const gr = h("select", { id: "cGr" }, KT.GRADES.map((g) => h("option", { value: g, selected: g === 6 }, "Khối " + g + (g <= 5 ? " (Tiểu học)" : ""))));
    const name = h("input", { id: "cName", value: sugg(6), oninput: () => { name.dataset.own = "1"; } });
    gr.onchange = () => { if (!name.dataset.own || !name.value.trim()) { name.value = sugg(gr.value); delete name.dataset.own; } };
    const close = KT.modal([h("h3", {}, "Tạo lớp mới"),
      h("label", { for: "cName" }, "Tên lớp"), name, h("label", { for: "cGr", style: "margin-top:8px" }, "Khối"), gr,
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"),
        h("button", { class: "btn", onclick: async () => {
          if (!name.value.trim()) return;
          try { const r = await T("t_class_save", { p_name: name.value, p_grade: +gr.value }); close(); curClass = r.id; store.set("kt_t_class", r.id); ov = await T("t_overview"); setCls({ t: "class", id: r.id }); clsSub = "manage"; render(); }
          catch (e) { fail(e); }
        } }, "Tạo lớp"))]);
  }

  async function classesHome(el) {
    await pinResetPanel(el, true);
    await pendingPanel(el);
    const classes = ov.classes || [];
    const nSt = classes.reduce((a, c) => a + (+c.n || 0), 0);
    const q = h("input", { type: "search", placeholder: "Tìm học sinh theo tên hoặc SBD (mọi lớp, mọi khoá)…", "aria-label": "Tìm học sinh" });
    const found = h("div", { class: "cls-found" });
    el.append(h("section", { class: "panel cls-head" },
      h("div", {}, h("h2", {}, "Lớp & học sinh"), h("p", { class: "sub" }, classes.length + " lớp ở trung tâm · " + nSt + " học sinh. Bấm vào một lớp để xem thống kê và danh sách; bấm tên học sinh để xem hồ sơ.")),
      h("div", { class: "cls-tools" }, q, h("button", { class: "btn ghost", onclick: () => openDuplicatesModal() }, "Quét tài khoản trùng"), h("button", { class: "btn", onclick: newClassDlg }, "+ Tạo lớp mới"))), found);
    let tm;
    q.oninput = () => { clearTimeout(tm); tm = setTimeout(async () => {
      const kw = q.value.trim().toLowerCase(); found.innerHTML = "";
      if (kw.length < 2) return;
      let rows; try { rows = await loadAllStudents(); } catch (e) { fail(e); return; }
      const hit = rows.filter((s) => (s.name || "").toLowerCase().includes(kw) || String(s.code || "").toLowerCase().includes(kw)).slice(0, 30);
      found.append(h("div", { class: "panel" }, h("h3", { style: "margin:0 0 8px" }, hit.length ? "Kết quả tìm (" + hit.length + ")" : "Không thấy học sinh nào"),
        h("div", { class: "cls-hits" }, hit.map((s) => h("button", { type: "button", class: "cls-hit", onclick: () => { clsView = null; clsStu = s.id; render(); } },
          h("b", {}, s.name), h("span", { class: "mono" }, s.code), h("small", {}, s.class_name || (s.online ? "Tự học online · Khối " + (s.grade || "?") : "Khối " + (s.grade || "?"))))))));
    }, 200); };

    // thẻ lớp ở trung tâm
    el.append(h("h3", { class: "cls-sec" }, "Lớp ở trung tâm"));
    const grid = h("div", { class: "cls-grid" });
    el.append(grid);
    if (!classes.length) grid.append(h("div", { class: "panel empty" }, "Chưa có lớp nào. Bấm “+ Tạo lớp mới” để bắt đầu."));
    const fills = [];
    classes.slice().sort((a, b) => (a.grade || 0) - (b.grade || 0) || a.name.localeCompare(b.name, "vi")).forEach((c) => {
      const stats = h("div", { class: "cls-stats" }, h("span", { class: "sub" }, "Đang tải số liệu…"));
      grid.append(h("button", { type: "button", class: "cls-card", style: "--hue:" + GRADE_HUE(c.grade), onclick: () => { curClass = c.id; store.set("kt_t_class", c.id); clsSub = "stats"; setCls({ t: "class", id: c.id }); } },
        h("span", { class: "cls-g", "aria-hidden": "true" }, h("small", {}, "Khối"), String(c.grade || "?")),
        h("span", { class: "cls-body" }, h("b", {}, c.name), h("small", {}, (c.n || 0) + " học sinh" + (c.teacher ? " · " + c.teacher : "")), stats)));
      fills.push(async () => {
        try {
          const d = await T("t_class_stats", { p_class: c.id, p_days: 30, p_assignment: null });
          const rm = d.remedial || {};
          stats.innerHTML = "";
          stats.append(h("span", {}, h("em", {}, d.avg == null ? "—" : fmt(d.avg)), "điểm TB 30 ngày"), h("span", {}, h("em", {}, String(d.n_attempts || 0)), "bài đã nộp"),
            h("span", { class: rm.pending ? "warn" : "" }, h("em", {}, String(rm.pending || 0)), "bài bổ sung chờ"));
        } catch { stats.innerHTML = ""; stats.append(h("span", { class: "sub" }, "Chưa có số liệu")); }
      });
    });
    (async () => { for (let i = 0; i < fills.length; i += 4) await Promise.all(fills.slice(i, i + 4).map((f) => f())); })();

    // học sinh tự do (đăng ký online, không thuộc lớp nào): nhóm theo khoá học
    el.append(h("h3", { class: "cls-sec" }, "Học sinh tự do (đăng ký online) theo khoá học"));
    const cg = h("div", { class: "cls-grid" }, h("div", { class: "panel empty" }, "Đang tải…"));
    el.append(cg);
    try {
      const [rows, courses] = await Promise.all([loadAllStudents(true), loadCourses()]);
      const free = rows.filter((s) => s.online && !s.class_name);
      cg.innerHTML = "";
      if (!free.length) { cg.append(h("div", { class: "panel empty" }, "Chưa có học sinh tự đăng ký online.")); return; }
      const byC = {};
      free.forEach((s) => { const cs = (s.courses || []).length ? s.courses : ["_none"]; cs.forEach((cid) => (byC[cid] = byC[cid] || []).push(s)); });
      const cmap = Object.fromEntries(courses.map((c) => [c.id, c]));
      Object.entries(byC).sort((a, b) => (a[0] === "_none") - (b[0] === "_none") || b[1].length - a[1].length).forEach(([cid, list]) => {
        const c = cmap[cid] || {}, nm = cid === "_none" ? "Chưa chọn khoá học" : (c.title || cid);
        const g = c.grade || (cid.match(/(\d+)$/) || [])[1];
        const recent = list.filter((s) => s.last_seen && Date.now() - new Date(s.last_seen).getTime() < 7 * 864e5).length;
        cg.append(h("button", { type: "button", class: "cls-card course", style: "--hue:" + (cid === "_none" ? "#94a3b8" : GRADE_HUE(g)), onclick: () => setCls({ t: "course", id: cid, name: nm }) },
          h("span", { class: "cls-g", "aria-hidden": "true" }, KT.courses && c.id ? KT.courses.iconOf(c) : "?"),
          h("span", { class: "cls-body" }, h("b", {}, nm), h("small", {}, "Học sinh tự do đăng ký khoá này"),
            h("span", { class: "cls-stats" }, h("span", {}, h("em", {}, String(list.length)), "học sinh"), list.some((x) => x.last_seen) ? s7(recent) : h("span", {}, h("em", {}, String(new Set(list.map((x) => x.grade)).size)), "khối lớp")))));
      });
    } catch (e) { cg.innerHTML = ""; cg.append(h("div", { class: "panel empty" }, "Chưa tải được danh sách học sinh online.")); }
  }
  const s7 = (n) => n == null ? null : h("span", {}, h("em", {}, String(n)), "vào học 7 ngày qua");

  async function classPage(el, id) {
    curClass = id; store.set("kt_t_class", id);
    const c = ov.classes.find((x) => x.id === id) || {};
    el.append(h("div", { style: "margin:4px 0 12px" }, h("button", { class: "btn ghost sm", onclick: () => setCls(null) }, "‹ Tất cả lớp")));
    el.append(h("section", { class: "panel cp-head cls-phead", style: "--hue:" + GRADE_HUE(c.grade) },
      h("div", {}, h("h2", {}, c.name || ""), h("div", { class: "sp-meta" }, h("span", {}, "Khối " + (c.grade || "?")), h("span", {}, (c.n || 0) + " học sinh"), c.teacher ? h("span", {}, "Lớp do " + c.teacher + (c.mine ? " (thầy cô)" : "") + " tạo") : null)),
      h("div", { class: "cp-acts" },
        h("button", { class: "btn ghost sm", onclick: () => { tab = "assign"; store.set("kt_t_tab", tab); render(); } }, "Giao đề cho lớp"),
        h("button", { class: "btn ghost sm", onclick: () => KT.confirm("Xoá lớp?", "Xoá lớp, toàn bộ học sinh, bài giao và bài làm của lớp này.", "Xoá lớp", async () => { await T("t_class_delete", { p_id: id }).catch(fail); ov = await T("t_overview"); setCls(null); }) }, "Xoá lớp"))));
    el.append(h("div", { class: "chips", role: "tablist", style: "margin:0 0 12px" },
      h("button", { type: "button", role: "tab", "aria-selected": String(clsSub === "stats"), class: clsSub === "stats" ? "on" : "", onclick: () => { clsSub = "stats"; render(); } }, "Thống kê & học sinh"),
      h("button", { type: "button", role: "tab", "aria-selected": String(clsSub === "manage"), class: clsSub === "manage" ? "on" : "", onclick: () => { clsSub = "manage"; render(); } }, "Quản lí danh sách (thêm, PIN, chuyển lớp)")));
    if (clsSub === "manage") { const box = h("div", { class: "panel" }); el.append(box); return classManage(box); }
    const selD = h("select", { id: "clD", onchange: () => { stDays = +selD.value; store.set("kt_t_days", stDays); render(); } },
      [[30, "30 ngày qua"], [90, "3 tháng qua"], [120, "4 tháng qua"], [365, "1 năm qua"], [3650, "Toàn bộ"]].map(([v, l]) => h("option", { value: v, selected: v === stDays }, l)));
    const asgs = (ov.assignments || []).filter((a) => a.class_id === id);
    if (stAsg && !asgs.some((a) => a.id === stAsg)) stAsg = null;
    const selA = h("select", { id: "clA", onchange: () => { stAsg = selA.value ? +selA.value : null; render(); } },
      h("option", { value: "" }, "Tất cả bài (giao + tự luyện)"), asgs.map((a) => h("option", { value: a.id, selected: a.id === stAsg }, a.title)));
    el.append(h("div", { class: "filters-row" }, h("div", {}, h("label", { for: "clD" }, "Thời gian"), selD), h("div", { class: "grow" }, h("label", { for: "clA" }, "Bài kiểm tra"), selA)));
    return classStatsBody(el);
  }

  async function coursePage(el, v) {
    el.append(h("div", { style: "margin:4px 0 12px" }, h("button", { class: "btn ghost sm", onclick: () => setCls(null) }, "‹ Tất cả lớp")));
    const box = h("div", {}, h("div", { class: "loading" }, "Đang tải…")); el.append(box);
    let rows, courses;
    try { [rows, courses] = await Promise.all([loadAllStudents(), loadCourses()]); } catch (e) { box.innerHTML = ""; fail(e); return; }
    box.innerHTML = "";
    const c = courses.find((x) => x.id === v.id) || {};
    const list = rows.filter((s) => s.online && !s.class_name && (v.id === "_none" ? !(s.courses || []).length : (s.courses || []).includes(v.id)));
    const cmap = Object.fromEntries(courses.map((x) => [x.id, x]));
    const seen = (s) => s.last_seen ? new Date(s.last_seen).getTime() : 0;
    const active7 = list.filter((s) => Date.now() - seen(s) < 7 * 864e5).length;
    box.append(h("section", { class: "panel cp-head cls-phead", style: "--hue:" + GRADE_HUE(c.grade) },
      h("div", {}, h("h2", {}, v.id === "_none" ? "Học sinh tự do chưa chọn khoá" : (c.title || v.name)),
        h("div", { class: "sp-meta" }, h("span", {}, "Học sinh tự đăng ký online"), h("span", {}, list.length + " học sinh"), c.grade ? h("span", {}, "Khối " + c.grade) : null))));
    const hasSeen = list.some((s) => s.last_seen);
    const byG = {}; list.forEach((s) => { byG[s.grade || "?"] = (byG[s.grade || "?"] || 0) + 1; });
    box.append(h("div", { class: "kpis st-kpis" },
      h("div", { class: "kpi" }, h("div", { class: "n" }, String(list.length)), h("div", { class: "l" }, "Học sinh")),
      hasSeen ? h("div", { class: "kpi" }, h("div", { class: "n" }, String(active7)), h("div", { class: "l" }, "Vào học 7 ngày qua")) : null,
      hasSeen ? h("div", { class: "kpi" + (list.length - active7 ? " warn" : "") }, h("div", { class: "n" }, String(list.length - active7)), h("div", { class: "l" }, "Chưa vào 7 ngày")) : null,
      h("div", { class: "kpi" }, h("div", { class: "n", style: "font-size:18px" }, Object.entries(byG).sort().map(([g, n]) => "K" + g + ": " + n).join(" · ") || "—"), h("div", { class: "l" }, "Theo khối"))));
    const q = h("input", { type: "search", placeholder: "Tìm tên, SBD, số điện thoại…", "aria-label": "Tìm trong danh sách" });
    const sortSel = h("select", {}, (hasSeen ? [["seen", "Vào học gần đây trước"], ["old", "Lâu chưa vào trước"], ["name", "Theo tên"]] : [["name", "Theo tên"], ["grade", "Theo khối"]]).map(([a, b]) => h("option", { value: a }, b)));
    const wrap = h("div", { class: "tbl-wrap" });
    box.append(h("div", { class: "panel", style: "margin-top:16px" }, h("div", { class: "review-t", style: "margin:0 0 12px" }, h("h3", { style: "margin:0" }, "Danh sách học sinh"),
      h("span", { class: "sub", style: "margin-left:8px" }, "Bấm một dòng để mở hồ sơ học tập")), h("div", { class: "cls-list-tools" }, q, sortSel), wrap));
    const draw = () => {
      const kw = q.value.trim().toLowerCase();
      const shown = list.filter((s) => !kw || [s.name, s.code, s.phone].join(" ").toLowerCase().includes(kw));
      shown.sort(sortSel.value === "grade" ? (a, b) => (a.grade || 0) - (b.grade || 0) || a.name.localeCompare(b.name, "vi") : sortSel.value === "name" ? (a, b) => a.name.localeCompare(b.name, "vi") : sortSel.value === "old" ? (a, b) => seen(a) - seen(b) : (a, b) => seen(b) - seen(a));
      wrap.innerHTML = "";
      if (!shown.length) { wrap.append(h("div", { class: "empty" }, "Không có học sinh nào khớp.")); return; }
      wrap.append(h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["SBD", "Họ tên", "Khối", "Khoá đang theo", hasSeen ? "Lần cuối vào học" : null, ""].filter((x) => x !== null).map((x) => h("th", {}, x)))),
        h("tbody", {}, shown.map((s) => h("tr", { class: "click", onclick: (e) => { if (e.target.closest("button")) return; clsStu = s.id; render(); window.scrollTo(0, 0); } },
          h("td", { class: "mono" }, s.code), h("td", {}, h("b", {}, s.name), s.phone ? h("div", { class: "sub", style: "font-size:12px" }, s.phone) : null),
          h("td", { class: "num" }, String(s.grade || "?")),
          h("td", {}, h("div", { style: "display:flex;gap:4px;flex-wrap:wrap" }, (s.courses || []).length ? s.courses.map((cid) => h("span", { class: "pill" }, (cmap[cid] && cmap[cid].short_title) || cid)) : h("span", { class: "sub" }, "Chưa chọn"))),
          hasSeen ? h("td", {}, s.last_seen ? KT.dt(s.last_seen) : h("span", { class: "muted" }, "chưa vào")) : null,
          h("td", {}, h("button", { type: "button", class: "btn ghost sm", onclick: () => editStudentCourses(s, async () => { await loadAllStudents(true); render(); }) }, "Sửa khoá")))))));
    };
    q.oninput = draw; sortSel.onchange = draw; draw();
  }

  // quản lí học sinh một lớp: thêm, in phiếu, xuất Excel, đổi PIN, chuyển lớp, xoá… (trang riêng của lớp)
  async function classManage(box) {
    let sts = [];
    try { sts = await T("t_students", { p_class: curClass }); } catch (e) { fail(e); return; }
    const cname = (ov.classes.find((c) => c.id === curClass) || {}).name || "";
    const ta = h("textarea", { id: "names", placeholder: "Dán danh sách họ tên từ Excel, mỗi dòng một học sinh" });
    box.append(h("div", { class: "form", style: "margin-top:12px" }, h("div", { class: "full" }, h("label", { for: "names" }, "Thêm học sinh"), ta),
      h("div", {}, h("button", { class: "btn", onclick: async () => {
        const names = ta.value.split(/\r?\n/).map((x) => x.split("\t").filter((y) => y.trim() && !/^\d+$/.test(y.trim()))[0] || "").map((x) => x.trim()).filter(Boolean);
        if (!names.length) return;
        try {
          const r = await T("t_students_add", { p_class: curClass, p_names: names });
          KT.toast("Đã thêm " + names.length + " học sinh", "ok"); ov = await T("t_overview"); render();
          if (r && Array.isArray(r.created) && r.created.length) pinOnce(r.created, "Đã thêm " + r.created.length + " học sinh vào lớp " + cname, cname);
        } catch (e) { fail(e); }
      } }, "Thêm vào lớp"))));
    if (!sts.length) { box.append(h("div", { class: "empty" }, "Lớp chưa có học sinh.")); return; }
    box.append(h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 12px" },
      h("button", { class: "btn sm", onclick: () => printCards(cname, isAdm() ? sts : sts.map((s) => Object.assign({}, s, { pin: null }))) }, "In phiếu đăng nhập"),
      h("button", { class: "btn ghost sm", onclick: () => download("DanhSach_" + cname + ".csv", isAdm()
        ? [["Số báo danh (đăng nhập)", "Họ tên", "PIN"]].concat(sts.map((s) => ["'" + s.code, s.name, "'" + (s.pin || "")]))
        : [["Số báo danh (đăng nhập)", "Họ tên"]].concat(sts.map((s) => ["'" + s.code, s.name]))) }, "Xuất danh sách (Excel)"),
      isAdm() ? null : h("span", { class: "sub", style: "align-self:center" }, "PIN chỉ hiện một lần khi thêm học sinh hoặc khi bấm “Đổi PIN”.")));
    // chuyển lớp (một em hoặc nhiều em đã tích chọn)
    const picked = new Set();
    const others = ov.classes.filter((c) => c.id !== curClass);
    const moveDlg = (list) => {
      if (!others.length) return KT.toast("Chưa có lớp khác. Tạo lớp mới ở trên trước.", "bad");
      const to = h("select", { id: "mvTo", style: "width:100%;margin-bottom:8px" }, others.map((c) => h("option", { value: c.id }, c.name + " (khối " + (c.grade || "?") + ", " + c.n + " HS)")));
      const close = KT.modal([h("h3", {}, list.length === 1 ? "Chuyển lớp cho " + list[0].name : "Chuyển " + list.length + " học sinh sang lớp khác"),
        h("p", {}, "Từ lớp ", h("b", {}, cname), ". Số báo danh, PIN, bài đã làm và điểm kinh nghiệm được giữ nguyên; em sẽ thấy các bài giao của lớp mới."),
        list.length > 1 ? h("p", { class: "sub" }, list.map((x) => x.name).join(", ")) : null,
        h("label", { for: "mvTo" }, "Chuyển sang lớp"), to,
        h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"),
          h("button", { class: "btn", onclick: async (e) => {
            e.target.disabled = true;
            try { const r = await T("t_student_move", { p_ids: list.map((x) => x.id), p_class: +to.value });
              if (r.error) { e.target.disabled = false; return KT.toast(r.error, "bad"); }
              close(); KT.toast("Đã chuyển " + r.n + " học sinh sang lớp " + to.selectedOptions[0].text.split(" (")[0], "ok"); ov = await T("t_overview"); render(); }
            catch (ex) { e.target.disabled = false; fail(ex); }
          } }, "Chuyển lớp"))]);
    };
    const bulkBtn = h("button", { class: "btn sm", disabled: true, onclick: () => moveDlg(sts.filter((x) => picked.has(x.id))) }, "Chuyển lớp các em đã chọn");
    const syncBulk = () => { bulkBtn.disabled = !picked.size; bulkBtn.textContent = picked.size ? "Chuyển lớp " + picked.size + " em đã chọn" : "Chuyển lớp các em đã chọn"; };
    const allCb = h("input", { type: "checkbox", "aria-label": "Chọn tất cả", onchange: () => { tbody.querySelectorAll("input.pick").forEach((cb) => { cb.checked = allCb.checked; cb.dispatchEvent(new Event("change")); }); } });
    box.lastChild.append(bulkBtn);
    const tb = h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, h("th", {}, allCb), ["SBD (đăng nhập)", "Họ tên", "Cấp"].concat(isAdm() ? ["PIN"] : [], ["Trạng thái", ""]).map((x) => h("th", {}, x)))));
    const tbody = h("tbody");
    const act = async (s, args, msg) => { try { await T("t_student_update", Object.assign({ p_id: s.id }, args)); if (msg) KT.toast(msg, "ok"); render(); } catch (e) { fail(e); } };
    sts.forEach((s) => tbody.append(h("tr", {}, h("td", {}, h("input", { type: "checkbox", class: "pick", "aria-label": "Chọn " + s.name, onchange: (e) => { (e.target.checked ? picked.add(s.id) : picked.delete(s.id)); syncBulk(); }, "data-id": s.id })),
      h("td", { class: "mono", title: s.old_code ? "Mã cũ: " + s.old_code : "" }, s.code), h("td", {}, h("button", { class: "linkbtn", onclick: () => openStudent(s.id) }, s.name)),
      h("td", {}, h("span", { class: "lvcell" }, KT.levelBadge(KT.lvOf(s.xp), "xs"), KT.titleOf(KT.lvOf(s.xp)) + " · " + KT.num(s.xp) + " KN", s.hide_rank ? h("span", { class: "pill", title: "Không hiện trên bảng vinh danh" }, "Ẩn") : null)),
      isAdm() ? h("td", { class: "mono" }, pinCell(s)) : null,
      h("td", {}, (s.locked != null ? s.locked : s.failed >= 10) ? h("span", { class: "pill bad", title: "Nhập sai PIN nhiều lần, đang tạm khoá" }, "Bị khoá") : !s.active ? h("span", { class: "pill" }, "Ngừng") : h("span", { class: "pill ok" }, "Hoạt động")),
      h("td", {}, h("div", { style: "display:flex;gap:8px;flex-wrap:wrap" },
        h("button", { class: "btn ghost sm", onclick: () => editStudentCourses(s, () => render()) }, "Khoá học" + (Array.isArray(s.courses) && s.courses.length ? " (" + s.courses.length + ")" : "")),
        (s.locked != null ? s.locked : s.failed >= 10) ? h("button", { class: "btn ghost sm", onclick: () => act(s, { p_unlock: true }, "Đã mở khoá") }, "Mở khoá") : null,
        h("button", { class: "btn ghost sm", onclick: () => resetPin(Object.assign({ class: cname }, s), () => render()) }, "Đổi PIN"),
        h("button", { class: "btn ghost sm", title: "Hiện/ẩn tên em này trên bảng vinh danh", onclick: () => act(s, { p_hide_rank: !s.hide_rank }, s.hide_rank ? "Đã hiện lại trên bảng vinh danh" : "Đã ẩn khỏi bảng vinh danh") }, s.hide_rank ? "Hiện vinh danh" : "Ẩn vinh danh"),
        h("button", { class: "btn ghost sm", onclick: () => { const n = prompt("Sửa họ tên", s.name); if (n) act(s, { p_name: n }); } }, "Sửa tên"),
        h("button", { class: "btn ghost sm", onclick: () => moveDlg([s]) }, "Chuyển lớp"),
        h("button", { class: "btn ghost sm", onclick: () => KT.confirm("Xoá học sinh?", "Xoá <b>" + esc(s.name) + "</b> và các bài làm của em này.", "Xoá", () => act(s, { p_delete: true })) }, "Xoá"))))));
    tb.append(tbody);
    box.append(h("div", { class: "tbl-wrap" }, tb));
  }
  // PIN: chỉ quản trị xem lại được; giáo viên khác chỉ thấy PIN một lần (khi thêm học sinh / đổi PIN)
  const isAdm = () => !!(ov && ov.me && ov.me.role === "admin");
  function pinOnce(list, title, cname) {
    const rows = list.map((x) => h("tr", {}, h("td", { class: "mono" }, x.code), h("td", {}, x.name), h("td", { class: "mono", style: "font-size:18px;font-weight:700;letter-spacing:.08em" }, x.pin)));
    const text = list.map((x) => x.name + " – SBD " + x.code + " – PIN " + x.pin).join("\n");
    const close = KT.modal([h("h3", {}, title),
      h("div", { class: "note bad" }, isAdm() ? "Thầy ghi lại hoặc in phiếu cho học sinh. Tài khoản quản trị xem lại được PIN bằng nút con mắt." : "PIN chỉ hiện MỘT lần. Thầy cô ghi lại, in phiếu hoặc tải danh sách ngay; đóng hộp này là không xem lại được."),
      h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["SBD (đăng nhập)", "Họ tên", "PIN"].map((x) => h("th", {}, x)))), h("tbody", {}, rows))),
      h("div", { class: "acts" },
        h("button", { class: "btn ghost", onclick: () => { navigator.clipboard.writeText(text).then(() => KT.toast("Đã sao chép", "ok"), () => KT.toast("Không sao chép được, thầy cô ghi tay nhé.", "bad")); } }, "Sao chép"),
        h("button", { class: "btn ghost", onclick: () => printCards(cname || "", list) }, "In phiếu"),
        h("button", { class: "btn ghost", onclick: () => download("PIN_" + (cname || "hoc-sinh") + ".csv", [["Số báo danh (đăng nhập)", "Họ tên", "PIN"]].concat(list.map((x) => ["'" + x.code, x.name, "'" + x.pin]))) }, "Tải danh sách (Excel)"),
        h("button", { class: "btn", onclick: () => close() }, "Đã ghi lại, đóng"))], { sticky: !isAdm() });
  }
  function resetPin(s, done) {
    KT.confirm("Đổi PIN?", "Đổi PIN của <b>" + esc(s.name) + "</b> (SBD " + esc(s.code) + ")? Em sẽ bị đăng xuất và phải đăng nhập lại bằng PIN mới.", "Đổi PIN", async () => {
      try {
        const r = await T("t_student_update", { p_id: s.id, p_reset_pin: true });
        if (done) done();
        if (r && r.pin) pinOnce([{ code: s.code, name: s.name, pin: r.pin }], "PIN mới của " + s.name, s.class || "");
        else KT.toast("Đã đổi PIN", "ok");
      } catch (e) { fail(e); }
    });
  }
  // ô PIN: "••••••"; quản trị có nút con mắt để hiện/ẩn PIN ngay tại chỗ (lấy từ máy chủ lần đầu bấm)
  const EYE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.1 6.1A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.9-1.3M9.9 9.9a3 3 0 0 0 4.2 4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function pinCell(s) {
    const txt = h("span", {}, "••••••");
    if (!isAdm()) return txt;
    let pin = null, shown = false;
    const btn = h("button", { class: "linkbtn", type: "button", style: "margin-left:8px;vertical-align:middle", title: "Hiện PIN", "aria-label": "Hiện PIN của " + s.name, html: EYE });
    btn.onclick = async () => {
      if (!shown && pin == null) {
        try {
          const r = await T("t_student_pin", { p_id: s.id });
          if (!r || r.error) return KT.toast((r && r.error) || "Không xem được PIN.", "bad");
          pin = r.pin;
        } catch (e) { return fail(e); }
      }
      shown = !shown;
      txt.textContent = shown ? pin : "••••••";
      btn.innerHTML = shown ? EYE_OFF : EYE;
      btn.title = shown ? "Ẩn PIN" : "Hiện PIN"; btn.setAttribute("aria-label", (shown ? "Ẩn PIN của " : "Hiện PIN của ") + s.name);
    };
    return h("span", { style: "white-space:nowrap" }, txt, btn);
  }
  function printCards(cname, sts) {
    const url = location.href.replace(/giaovien\.html.*$/, "");
    const wnd = window.open("", "_blank");
    if (!wnd) return KT.toast("Trình duyệt chặn cửa sổ in. Cho phép pop-up rồi thử lại.", "bad");
    wnd.document.write('<!doctype html><meta charset="utf-8"><title>Phiếu đăng nhập ' + esc(cname) + '</title><style>body{font-family:Segoe UI,Arial,sans-serif;margin:16px;color:#000}h2{margin:0 0 10px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.c{border:1px dashed #888;border-radius:8px;padding:10px;font-size:13px;break-inside:avoid}.c b{font-size:15px}.k{font-family:Consolas,monospace;font-size:16px}</style>' +
      "<h2>" + esc(KT.BRAND.name) + " – Phiếu đăng nhập lớp " + esc(cname) + "</h2><p style=\"margin:-4px 0 12px\">" + esc(KT.BRAND.teacher) + (KT.BRAND.phone ? " – ĐT " + esc(KT.phoneFmt(KT.BRAND.phone)) : "") + "</p><div class=g>" + sts.map((s) => '<div class=c><b>' + esc(s.name) + '</b><br>Trang web: ' + esc(url) + '<br>Số báo danh (đăng nhập): <span class=k>' + esc(s.code) + '</span><br>PIN: ' + (s.pin ? '<span class=k>' + esc(s.pin) + '</span>' : '<i>thầy cô gửi riêng</i>') + "</div>").join("") + "</div>");
    wnd.document.close();
    // in từ trang giáo viên: cửa sổ trống mang theo CSP của trang mẹ nên không chạy được script viết thẳng trong trang
    setTimeout(() => { try { wnd.focus(); wnd.print(); } catch { /* người dùng đã đóng cửa sổ */ } }, 300);
  }

  /* ================================================================ KHOÁ HỌC ONLINE (20 khoá) */
  let crsSub = "manage", crsSelId = store.get("kt_t_course", "LT_TS10"), crsListCache = null, crsAllPapers = null;

  async function loadAllPubPapers() {
    if (crsAllPapers) return crsAllPapers;
    try { crsAllPapers = (await api.rpc("pub_papers", {})) || []; } catch (e) { crsAllPapers = []; }
    return crsAllPapers;
  }

  async function editStudentCourses(stu, onDone) {
    if (!KT.courses) return;
    const cat = crsListCache || await KT.courses.loadCatalog();
    const pk = KT.courses.picker({ catalog: cat, selected: Array.isArray(stu.courses) ? stu.courses : [] });
    const close = KT.modal([
      h("h3", {}, "Khoá học của " + stu.name + " (" + stu.code + ")"),
      h("p", { class: "sub" }, "Chọn các khoá học em này được theo học trên giao diện Học sinh."),
      pk.el,
      h("div", { class: "acts" },
        h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Huỷ"),
        h("button", { type: "button", class: "btn", onclick: async () => {
          try {
            const r = await T("t_student_set_courses", { p_student_id: stu.id, p_courses: pk.getSelected() });
            if (r && r.error) return KT.toast(r.error, "bad");
            close();
            KT.toast("Đã lưu khoá học cho " + stu.name, "ok");
            if (onDone) onDone(r.courses || pk.getSelected());
          } catch (e) { fail(e); }
        } }, "Lưu thay đổi")),
    ], { wide: true });
  }

  async function openPaperPicker(initialIds, singleMode, onPick) {
    const all = await loadAllPubPapers();
    const sel = new Set(Array.isArray(initialIds) ? initialIds.filter(Boolean) : (initialIds ? [initialIds] : []));
    const q = h("input", { type: "search", placeholder: "Tìm đề theo tên trường, lớp, kì thi…", style: "flex:1" });
    const gSel = h("select", { style: "width:130px" }, h("option", { value: "" }, "Mọi lớp"), KT.GRADES.map((g) => h("option", { value: g }, "Toán " + g)));
    const list = h("div", { class: "tc-pp-list" });
    const fold = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
    const draw = () => {
      list.innerHTML = "";
      const kw = fold(q.value.trim()), gr = gSel.value ? +gSel.value : 0;
      const rows = all.filter((p) => (!gr || p.g === gr) && (!kw || fold(p.title + " " + (p.province || "") + " " + p.id).includes(kw))).slice(0, 60);
      if (!rows.length) { list.append(h("p", { class: "sub", style: "padding:12px" }, "Không tìm thấy đề phù hợp.")); return; }
      rows.forEach((p) => {
        const on = sel.has(p.id);
        list.append(h("button", {
          type: "button",
          class: "tc-pp-item" + (on ? " on" : ""),
          onclick: () => {
            if (singleMode) { sel.clear(); sel.add(p.id); close(); onPick([p.id]); return; }
            if (sel.has(p.id)) sel.delete(p.id); else sel.add(p.id);
            draw();
          },
        }, h("span", { class: "tc-pp-ck" }, on ? "✓" : ""), h("div", {}, h("b", {}, p.title), h("small", {}, "Toán " + p.g + " · " + p.kind + (p.province ? " · " + p.province : "") + " · Mã: " + p.id))));
      });
    };
    q.oninput = draw; gSel.onchange = draw;
    const close = KT.modal([
      h("h3", {}, singleMode ? "Chọn 1 đề thi đính kèm" : "Gắn đề thi từ kho đề vào khoá học"),
      h("div", { style: "display:flex;gap:8px;margin-bottom:12px" }, q, gSel),
      list,
      h("div", { class: "acts" },
        h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Đóng"),
        singleMode ? null : h("button", { type: "button", class: "btn", onclick: () => { close(); onPick([...sel]); } }, "Áp dụng (" + sel.size + " đề)")),
    ], { wide: true });
    draw();
    q.focus();
  }

  async function tabCourses(el) {
    el.innerHTML = "";
    el.append(h("p", { class: "sub" }, "Đang tải danh sách khoá học online…"));
    let list = [];
    try { list = await T("t_courses_list"); crsListCache = list; } catch (e) { el.innerHTML = ""; fail(e); return; }
    el.innerHTML = "";

    const totalEnr = list.reduce((s, c) => s + (+c.enrolled_count || 0), 0);
    const totalMods = list.reduce((s, c) => s + ((c.modules || []).length), 0);
    const subTabs = h("div", { class: "chips", role: "tablist", style: "margin-bottom:16px" },
      h("button", { type: "button", class: crsSub === "manage" ? "on" : "", onclick: () => { crsSub = "manage"; tabCourses(el); } }, "Quản lí 20 khoá & bài giảng"),
      h("button", { type: "button", class: crsSub === "students" ? "on" : "", onclick: () => { crsSub = "students"; tabCourses(el); } }, "Học sinh theo khoá"));

    el.append(
      h("div", { class: "panel", style: "margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap" },
        h("div", {}, h("h2", { style: "margin:0" }, "Quản lí Khoá học Online"),
          h("p", { class: "sub", style: "margin:4px 0 0" }, list.length + " khoá học · " + totalEnr + " lượt học sinh đăng ký · " + totalMods + " bài giảng chuyên đề.")),
        subTabs)
    );

    if (crsSub === "students") {
      const fSel = h("select", { style: "min-width:220px" },
        h("option", { value: "" }, "Tất cả học sinh"),
        list.map((c) => h("option", { value: c.id }, c.title + " (" + c.enrolled_count + " HS)")));
      const q = h("input", { type: "search", placeholder: "Tìm tên hoặc SBD học sinh…", style: "flex:1;min-width:200px" });
      const box = h("div", { class: "panel" },
        h("div", { style: "display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px" }, fSel, q),
        h("div", { class: "tc-st-wrap" }, h("p", { class: "sub" }, "Đang tải danh sách học sinh…")));
      el.append(box);
      const wrap = box.querySelector(".tc-st-wrap");
      const byId = Object.fromEntries(list.map((c) => [c.id, c]));
      let rows = [];
      const drawSt = () => {
        wrap.innerHTML = "";
        const kw = q.value.trim().toLowerCase();
        const shown = rows.filter((s) => !kw || (s.name || "").toLowerCase().includes(kw) || (s.code || "").toLowerCase().includes(kw));
        if (!shown.length) { wrap.append(h("div", { class: "empty" }, "Chưa có học sinh nào khớp.")); return; }
        const tb = h("table", { class: "tbl" },
          h("thead", {}, h("tr", {}, ["SBD", "Họ tên", "Lớp / Hình thức", "Khoá học đang theo", ""].map((x) => h("th", {}, x)))),
          h("tbody", {}, shown.map((s) => h("tr", {},
            h("td", { class: "mono" }, s.code),
            h("td", {}, h("b", {}, s.name), s.phone ? h("div", { class: "sub", style: "font-size:12px" }, s.phone) : null),
            h("td", {}, s.class_name ? s.class_name : (s.online ? h("span", { class: "pill info" }, "Tự học online · Khối " + (s.grade || "?")) : "Khối " + (s.grade || "?"))),
            h("td", {}, h("div", { style: "display:flex;gap:4px;flex-wrap:wrap" },
              (s.courses || []).length
                ? s.courses.map((cid) => h("span", { class: "pill" }, (byId[cid] && byId[cid].short_title) || cid))
                : h("span", { class: "sub" }, "Chưa chọn"))),
            h("td", {}, h("button", { type: "button", class: "btn ghost sm", onclick: () => editStudentCourses(s, () => loadSt()) }, "Sửa khoá"))))));
        wrap.append(h("div", { class: "tbl-wrap" }, tb));
      };
      const loadSt = async () => {
        try { rows = (await T("t_course_students", { p_course_id: fSel.value || null })) || []; drawSt(); }
        catch (e) { wrap.innerHTML = ""; fail(e); }
      };
      fSel.onchange = loadSt; q.oninput = drawSt;
      loadSt();
      return;
    }

    if (!list.some((c) => c.id === crsSelId) && list[0]) crsSelId = list[0].id;
    const curC = list.find((c) => c.id === crsSelId) || list[0];

    const mkListGrp = (title, items) => h("div", { class: "tc-grp" },
      h("div", { class: "tc-grph" }, title),
      items.map((c) => h("button", {
        type: "button",
        class: "tc-item" + (c.id === curC.id ? " on" : "") + (c.active ? "" : " off"),
        onclick: () => { crsSelId = c.id; store.set("kt_t_course", c.id); tabCourses(el); },
      },
        h("span", { class: "tc-ic" }, KT.courses ? KT.courses.iconOf(c) : "•"),
        h("span", { class: "tc-itx" }, h("b", {}, c.title), h("small", {}, c.enrolled_count + " HS · " + c.matched_papers + " đề · " + (c.modules || []).length + " bài")),
        !c.active ? h("span", { class: "pill" }, "Ẩn") : null)));

    const sidebar = h("aside", { class: "panel tc-side" },
      mkListGrp("Luyện thi chuyên sâu (" + list.filter((c) => c.category === "exam").length + ")", list.filter((c) => c.category === "exam")),
      mkListGrp("Toán phổ thông 1–12 (" + list.filter((c) => c.category === "grade").length + ")", list.filter((c) => c.category === "grade")));

    // Form chỉnh sửa khoá đang chọn
    const fTitle = h("input", { value: curC.title || "" });
    const fBadge = h("input", { value: curC.badge || "" });
    const fDesc = h("textarea", { rows: 2 }, curC.description || "");
    const fKws = h("input", { value: (curC.tag_keywords || []).join(", "), placeholder: "VD: casio, mtct, máy tính cầm tay" });
    const fPids = h("input", { value: (curC.paper_ids || []).join(", "), placeholder: "Mã đề cách nhau dấu phẩy, hoặc bấm nút Chọn từ kho đề" });
    const fAct = h("input", { type: "checkbox", checked: !!curC.active });

    const editMod = (m) => {
      const isNew = !m;
      const mTitle = h("input", { value: (m && m.title) || "", placeholder: "VD: Chuyên đề 1 – Hệ thức Viète nâng cao" });
      const mSum = h("textarea", { rows: 2, placeholder: "Mô tả ngắn nội dung bài giảng..." }, (m && m.summary) || "");
      const mVid = h("input", { value: (m && m.video_url) || "", placeholder: "https://youtube.com/watch?v=... hoặc TikTok" });
      const mDoc = h("input", { value: (m && m.doc_url) || "", placeholder: "Link file PDF / Google Drive (không bắt buộc)" });
      const mPid = h("input", { value: (m && m.paper_id) || "", placeholder: "Mã đề 12 ký tự (không bắt buộc)" });
      const mKeys = h("input", { value: ((m && m.lesson_keys) || []).join(", "), placeholder: "VD: 9-1, 9-2 (để học sinh luyện bài tập kèm)" });
      const mOrd = h("input", { type: "number", value: (m && m.sort_order != null) ? m.sort_order : ((curC.modules || []).length + 1) });
      const close = KT.modal([
        h("h3", {}, isNew ? "Thêm bài giảng · " + curC.title : "Sửa bài giảng"),
        h("label", {}, "Tiêu đề bài giảng / chuyên đề"), mTitle,
        h("label", {}, "Tóm tắt nội dung"), mSum,
        h("label", {}, "Link Video bài giảng (YouTube / TikTok)"), mVid,
        h("label", {}, "Link tài liệu PDF / bài tập"), mDoc,
        h("div", { class: "two" },
          h("div", {}, h("label", {}, "Đề thi kèm theo"),
            h("div", { style: "display:flex;gap:8px" }, mPid,
              h("button", { type: "button", class: "btn ghost sm", onclick: () => openPaperPicker(mPid.value.trim(), true, (ids) => { mPid.value = ids[0] || ""; }) }, "Chọn đề"))),
          h("div", {}, h("label", {}, "Thứ tự hiển thị"), mOrd)),
        h("label", {}, "Bài học luyện tập kèm (VD: 9-1, 9-2)"), mKeys,
        h("div", { class: "acts" },
          h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Huỷ"),
          h("button", { type: "button", class: "btn", onclick: async () => {
            if (!mTitle.value.trim()) return KT.toast("Nhập tiêu đề bài giảng.", "bad");
            const keys = mKeys.value.split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
            try {
              const r = await T("t_course_module_save", {
                p_id: isNew ? null : m.id, p_course_id: curC.id, p_title: mTitle.value.trim(),
                p_summary: mSum.value.trim(), p_video_url: mVid.value.trim(), p_doc_url: mDoc.value.trim(),
                p_paper_id: mPid.value.trim(), p_lesson_keys: keys, p_sort_order: +mOrd.value || 0, p_active: true,
              });
              if (r && r.error) return KT.toast(r.error, "bad");
              close(); KT.toast(isNew ? "Đã thêm bài giảng!" : "Đã lưu bài giảng!", "ok"); tabCourses(el);
            } catch (e) { fail(e); }
          } }, isNew ? "Thêm bài giảng" : "Lưu bài giảng")),
      ], { wide: true });
      mTitle.focus();
    };

    const mods = curC.modules || [];
    const main = h("div", { class: "tc-main" },
      h("div", { class: "panel" },
        h("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px" },
          h("div", {}, h("h3", { style: "margin:0" }, curC.title),
            h("p", { class: "sub", style: "margin:2px 0 0" }, "Mã khoá: " + curC.id + " · Đang có " + curC.enrolled_count + " học sinh đăng ký · Khớp tự động " + curC.matched_papers + " đề thi")),
          h("label", { style: "display:inline-flex;align-items:center;gap:8px;margin:0;font-weight:700" }, fAct, "Hiển thị khoá")),
        h("div", { class: "two" },
          h("div", {}, h("label", {}, "Tên khoá học"), fTitle),
          h("div", {}, h("label", {}, "Nhãn hiển thị"), fBadge)),
        h("label", {}, "Mô tả khoá học"), fDesc,
        h("label", {}, "Từ khoá tự động gom đề (cách nhau dấu phẩy)"), fKws,
        h("label", {}, "Đề thi gắn trực tiếp vào khoá (" + (curC.paper_ids || []).length + " đề)"),
        h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;align-items:center" },
          fPids,
          h("button", { type: "button", class: "btn ghost sm", onclick: () => openPaperPicker(fPids.value.split(/[,;\s]+/).filter(Boolean), false, (ids) => { fPids.value = ids.join(", "); }) }, "🔍 Chọn từ kho đề")),
        h("div", { style: "margin-top:12px" },
          h("button", { type: "button", class: "btn", onclick: async () => {
            const pids = fPids.value.split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
            const kws = fKws.value.split(/[,;]+/).map((x) => x.trim()).filter(Boolean);
            try {
              const r = await T("t_course_save", {
                p_id: curC.id, p_title: fTitle.value.trim(), p_description: fDesc.value.trim(),
                p_badge: fBadge.value.trim(), p_paper_ids: pids, p_tag_keywords: kws, p_active: fAct.checked,
              });
              if (r && r.error) return KT.toast(r.error, "bad");
              KT.toast("Đã lưu cấu hình khoá " + curC.title, "ok"); tabCourses(el);
            } catch (e) { fail(e); }
          } }, "Lưu cấu hình khoá"))),

      h("div", { class: "panel", style: "margin-top:16px" },
        h("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px" },
          h("div", {}, h("h3", { style: "margin:0" }, "Bài giảng & Chuyên đề (" + mods.length + ")"),
            h("p", { class: "sub", style: "margin:2px 0 0" }, "Học sinh đăng ký khoá " + curC.title + " sẽ thấy ngay danh sách bài giảng này ở đầu trang.")),
          h("button", { type: "button", class: "btn acc sm", onclick: () => editMod(null) }, "+ Thêm bài giảng")),
        mods.length
          ? h("div", { class: "tc-mods" }, mods.map((m, i) => h("div", { class: "tc-mod" },
              h("span", { class: "tc-mno" }, String(i + 1).padStart(2, "0")),
              h("div", { class: "tc-mb" },
                h("b", {}, m.title),
                m.summary ? h("p", {}, m.summary) : null,
                h("div", { class: "tc-mtags" },
                  m.video_url ? h("span", { class: "pill ok" }, "▶ Có video") : null,
                  m.doc_url ? h("span", { class: "pill info" }, "📄 Tài liệu") : null,
                  m.paper_id ? h("span", { class: "pill" }, "Đề: " + m.paper_id) : null,
                  (m.lesson_keys || []).length ? h("span", { class: "pill" }, "Bài: " + m.lesson_keys.join(", ")) : null)),
              h("div", { style: "display:flex;gap:8px;flex:none" },
                h("button", { type: "button", class: "btn ghost sm", onclick: () => editMod(m) }, "Sửa"),
                h("button", { type: "button", class: "btn ghost sm", onclick: () => KT.confirm("Xoá bài giảng?", "Xoá bài giảng <b>" + esc(m.title) + "</b> khỏi khoá học?", "Xoá", async () => {
                  try { await T("t_course_module_del", { p_id: m.id }); KT.toast("Đã xoá bài giảng", "ok"); tabCourses(el); } catch (e) { fail(e); }
                }) }, "Xoá")))))
          : h("div", { class: "empty" }, "Chưa có bài giảng riêng. Bấm “+ Thêm bài giảng” để gắn video, tài liệu hoặc chuyên đề cho khoá này.")));

    el.append(h("div", { class: "tc-grid" }, sidebar, main));
  }

  /* ---------------- NGÂN HÀNG ---------------- */
  let essBank = null;        // số câu tự luận theo bài (chỉ thống kê, không vào đề trắc nghiệm)
  function tabBank(el) {
    if (essBank === null) {
      essBank = [];
      T("t_bank_essay_stats").then((r) => { essBank = r || []; if (el.isConnected && essBank.length) { el.innerHTML = ""; tabBank(el); } }).catch(() => {});
    }
    const bank = (ov.bank || []).concat(essBank.map((e) => ({ g: e.g, l: e.l, t: "TL", n: e.n })));
    const tot = { MC: 0, TF: 0, SA: 0, TL: 0 }; bank.forEach((b) => (tot[b.t] += b.n));
    const TNAME = Object.assign({}, TYPE_SHORT, { TL: "Tự luận" });
    el.append(h("div", { class: "kpis" }, ["MC", "TF", "SA", "TL"].map((t) => h("div", { class: "kpi" }, h("div", { class: "n" }, String(tot[t])), h("div", { class: "l" }, TNAME[t]))),
      h("div", { class: "kpi" }, h("div", { class: "n" }, String(ov.n_figs)), h("div", { class: "l" }, "Hình vẽ"))));
    // tải lên
    const fb = h("input", { type: "file", id: "fBank", accept: ".js,.json" }), ff = h("input", { type: "file", id: "fFigs", accept: ".js,.json" });
    const deact = h("input", { type: "checkbox", id: "fDeact" });
    const prog = h("div", { class: "progress hidden" }, h("i", {})), msg = h("p", { class: "sub" });
    el.append(h("div", { class: "panel", style: "margin-top:16px" }, h("h3", {}, "Tải ngân hàng câu hỏi lên"),
      h("p", { class: "sub" }, "Chạy tools\\CAP_NHAT_DU_LIEU.bat trên máy để tạo data\\bank.js và data\\figs.js từ các file LaTeX, rồi chọn hai file đó ở đây. Câu đã có (cùng ID) sẽ được cập nhật, câu mới được thêm."),
      h("div", { class: "form", style: "align-items:end;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))" }, h("div", {}, h("label", { for: "fBank" }, "File bank.js"), fb), h("div", {}, h("label", { for: "fFigs" }, "File figs.js (hình vẽ)"), ff),
        h("label", { class: "chk full" }, deact, "Ẩn các câu đang có trên máy chủ nhưng không còn trong file bank.js (chỉ chọn khi file chứa đủ tất cả các khối)"),
        h("div", {}, h("button", { class: "btn", onclick: async (e) => {
          if (!fb.files[0] && !ff.files[0]) return KT.toast("Chọn ít nhất một file.", "bad");
          e.target.disabled = true; prog.classList.remove("hidden");
          try { await upload(fb.files[0], ff.files[0], deact.checked, (x, s) => { prog.firstChild.style.width = pct(x) + "%"; msg.textContent = s; }); KT.toast("Đã tải lên xong", "ok"); ov = await T("t_overview"); render(); }
          catch (ex) { fail(ex); msg.textContent = "Lỗi: " + ex.message; }
          e.target.disabled = false;
        } }, "Tải lên"))), prog, msg));
    // thống kê
    const tbl = h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Bài", "Nhiều PA", "Đúng/Sai", "Trả lời ngắn", "Tự luận", "Tổng"].map((x) => h("th", {}, x)))));
    const tbody = h("tbody");
    const withQ = new Set(bank.map((b) => +b.g));
    const bgSel = h("select", { id: "bkG", "aria-label": "Khối", style: "max-width:200px" },
      h("option", { value: "" }, "Tất cả các khối"), KT.GRADES.map((g) => h("option", { value: g, selected: g === bankGrade }, "Toán " + g + (withQ.has(g) ? "" : " (chưa có câu)"))));
    bgSel.onchange = () => { bankGrade = bgSel.value ? +bgSel.value : null; el.innerHTML = ""; tabBank(el); };
    for (const g of KT.GRADES.filter((x) => bankGrade ? x === bankGrade : withQ.has(x))) {
      tbody.append(h("tr", {}, h("td", { colspan: 6, style: "background:var(--surface-2);font-weight:750" }, "Toán " + g)));
      KT.lessonsOf(g).forEach((key) => {
        const c = { MC: 0, TF: 0, SA: 0, TL: 0 }; bank.forEach((b) => { if (b.g + "-" + b.l === key) c[b.t] += b.n; });
        const n = c.MC + c.TF + c.SA;     // màu theo số câu trắc nghiệm (dùng để tạo đề)
        tbody.append(h("tr", {}, h("td", {}, KT.lessonName(key)), h("td", { class: "num" }, String(c.MC)), h("td", { class: "num" }, String(c.TF)), h("td", { class: "num" }, String(c.SA)),
          h("td", { class: "num" }, String(c.TL)),
          h("td", { class: "num" }, h("b", { style: "color:var(--" + (n >= 150 ? "ok" : n >= 30 ? "warn" : "bad") + ")", title: n + " câu trắc nghiệm + " + c.TL + " câu tự luận" }, String(n + c.TL)))));
      });
    }
    tbl.append(tbody);
    el.append(h("div", { class: "section-t", style: "flex-wrap:wrap" }, h("span", { style: "flex:1;min-width:0" }, "Số câu theo bài (mục tiêu ~200 câu/bài)"), bgSel), h("div", { class: "tbl-wrap" }, tbl));
  }
  const readJsVar = (text, name) => {
    const i = text.indexOf("window." + name + "=");
    if (i < 0) return null;
    let s = text.slice(i + name.length + 8);
    const nl = s.indexOf(";\n"); if (nl >= 0) s = s.slice(0, nl); else s = s.replace(/;\s*$/, "");
    return JSON.parse(s);
  };
  const dek = (k) => { const bin = atob(k); const b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[bin.length - 1 - i] = bin.charCodeAt(i); return JSON.parse(new TextDecoder().decode(b)); };
  async function upload(fBank, fFigs, deact, onp) {
    let steps = 0, done = 0;
    let rows = [], figs = [];
    if (fBank) { const B = readJsVar(await fBank.text(), "BANK"); if (!B) throw new Error("File bank.js không đúng định dạng"); rows = B.map((q) => ({ id: q.id, g: q.g, l: q.l, lv: q.lv, lg: !!q.lg, t: q.t, q: q.q, o: q.o, s: q.s, src: q.src, tag: q.tag, k: dek(q.k) })); }
    if (fFigs) { const F = readJsVar(await fFigs.text(), "FIGS"); if (!F) throw new Error("File figs.js không đúng định dạng"); figs = Object.entries(F).map(([id, svg]) => ({ id, svg })); }
    const qb = [], fbt = [];
    for (let i = 0; i < rows.length; i += 250) qb.push(rows.slice(i, i + 250));
    let cur = []; let size = 0;
    for (const f of figs) { cur.push(f); size += f.svg.length; if (size > 600000) { fbt.push(cur); cur = []; size = 0; } }
    if (cur.length) fbt.push(cur);
    steps = qb.length + fbt.length + (deact && rows.length ? 1 : 0);
    for (const b of fbt) { await T("t_import_figs", { p_rows: b }); onp(++done / steps, "Hình vẽ: " + done + "/" + fbt.length + " gói"); }
    let nq = 0;
    for (const b of qb) { await T("t_import_questions", { p_rows: b }); nq += b.length; onp(++done / steps, "Câu hỏi: " + nq + "/" + rows.length); }
    if (deact && rows.length) { const r = await T("t_deactivate_except", { p_ids: rows.map((x) => x.id) }); onp(1, "Đã ẩn " + r.n + " câu không còn trong file."); }
    onp(1, "Hoàn tất: " + rows.length + " câu hỏi, " + figs.length + " hình.");
  }

  /* ---------------- khởi động ---------------- */
  const hashP = new URLSearchParams(String(location.hash || "").replace(/^#/, ""));
  if (hashP.get("type") === "recovery" && hashP.get("access_token")) {
    renderResetPassword(hashP.get("access_token"));
  } else if (api.teacher()) {
    load();
  } else {
    renderLogin();
  }
})();
