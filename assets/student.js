/* Trang học sinh */
(() => {
  "use strict";
  const { h, esc, fmt, pct, store, api, LV, TYPES, TYPE_SHORT, PART, CUR, LESSON, romans } = KT;
  const app = document.getElementById("app");
  const who = document.getElementById("who");
  KT.initTheme(document.getElementById("themeBtn"));

  let sess = store.get("kt_stu", null);       // {token,name,code,class,center}
  if (sess && sess.center) KT.setCenter(sess.center);
  let vids = null;
  const loadVids = () => vids ? Promise.resolve(vids) : api.rpc("videos_list", {}).then((v) => (vids = v || [])).catch(() => (vids = []));
  // chỗ đặt nút video (điền sau khi tải danh sách video)
  const vSlot = (keys, heading, cls) => { const s = h("span", { class: "vslot" }); loadVids().then((v) => { const b = KT.videoBtn(KT.videosFor(v, keys), heading, cls); if (b) s.append(b); }); return s; };
  let dstats = null;
  // khai báo sớm vì các hàm phía trên chỗ dùng (học phí, điểm làm bài, sổ tay) đã gán/đọc chúng
  let fees = [];
  let credit = null;
  let nbList = []; const nbTick = [];
  let home = null, stats = null, lboard = null, fameTab = "all", grade = store.get("kt_grade", null);
  let curCourse = store.get("kt_course", null);
  const coursePaperCache = {};
  let cur = null;                              // bài đang làm (payload)
  let timerId = null, saveTimer = null, clockSkew = 0, dirty = new Set(), saving = false;
  let lastCtx = null;                          // ngữ cảnh để "làm đề khác cùng loại"

  const rpc = (fn, args) => api.rpc(fn, Object.assign({ p_token: sess && sess.token }, args || {}));
  function fail(e) {
    if (/SESSION_EXPIRED/.test(e.message)) { logout(true); return; }
    KT.toast(e.message || String(e), "bad");
  }
  function logout(expired) {
    if (sess) api.rpc("student_logout", { p_token: sess.token }).catch(() => { });
    // phiên hết hạn: báo bằng toast, đóng popup video bắt buộc (nếu đang mở) rồi về màn hình đăng nhập (không kèm dòng lỗi)
    if (expired) KT.toast("Phiên đăng nhập đã hết, em đăng nhập lại nhé.", "bad");
    if (gateClose) gateClose();
    sess = null; gateOk = false; store.del("kt_stu"); KT.setCenter(null); stopTimers(); if (window.KHCalc) window.KHCalc.close(); if (expired) renderLogin(); else showPortal();
  }
  let beatId = null, examEnd = 0;
  let mustTimer = null;
  function stopTimers() { clearInterval(mustTimer); mustTimer = null; stopLive(); clearInterval(timerId); timerId = null; clearTimeout(saveTimer); clearInterval(beatId); beatId = null; guardOff(); }

  /* ---------------- chống gian lận: ghi lại việc rời trang, chặn sao chép đề ---------------- */
  let guardOff = () => { };
  function startGuard(guardEl) {
    guardOff();
    const aid = cur.id, key = "kt_focus_" + aid;
    const st = Object.assign({ l: 0, a: 0, c: 0 }, store.get(key, {}) || {});
    let leftAt = null, sendT = null, lastToast = 0;
    const save = () => store.set(key, st);
    const send = (now) => {
      clearTimeout(sendT);
      const go = () => rpc("report_focus", { p_attempt: aid, p_leaves: st.l, p_away_s: Math.round(st.a), p_copy: st.c }).catch(() => { });
      if (now) go(); else sendT = setTimeout(go, 400);
    };
    const show = () => {
      guardEl.textContent = st.l ? "Đã rời trang " + st.l + " lần" : "Hệ thống ghi lại việc rời trang";
      guardEl.className = "guard" + (st.l ? " on" : "");
    };
    const inField = (e) => e.target && e.target.closest && e.target.closest("input, textarea");
    const away = () => { if (leftAt == null) leftAt = Date.now(); };
    const back = () => {
      if (leftAt == null) return;
      const d = (Date.now() - leftAt) / 1000; leftAt = null;
      if (d < 2) return;                     // chớp màn hình, bấm nhầm: bỏ qua
      st.l++; st.a += d; save(); show(); send();
      KT.toast("Em vừa rời khỏi trang làm bài (lần " + st.l + "). Thầy sẽ thấy số lần này.", "bad");
    };
    const onVis = () => { if (document.visibilityState === "hidden") away(); else if (document.hasFocus()) back(); };
    const onBlur = () => away();
    const onFocus = () => { if (document.visibilityState === "visible") back(); };
    const tryCopy = (e) => {
      if (inField(e)) return;
      e.preventDefault();
      st.c++; save(); send();
      if (Date.now() - lastToast > 3000) { lastToast = Date.now(); KT.toast("Không được sao chép đề trong lúc làm bài.", "bad"); }
    };
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || inField(e)) return;
      const k = (e.key || "").toLowerCase();
      if (k === "c" || k === "x") tryCopy(e);
      else if (["a", "p", "s", "u"].includes(k)) e.preventDefault();
    };
    const noDrag = (e) => { if (!inField(e)) e.preventDefault(); };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur); window.addEventListener("focus", onFocus);
    document.addEventListener("copy", tryCopy); document.addEventListener("cut", tryCopy);
    document.addEventListener("contextmenu", tryCopy); document.addEventListener("keydown", onKey);
    document.addEventListener("dragstart", noDrag);
    document.body.classList.add("nocopy");
    show();
    if (st.l || st.c) send(true);
    guardOff = () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur); window.removeEventListener("focus", onFocus);
      document.removeEventListener("copy", tryCopy); document.removeEventListener("cut", tryCopy);
      document.removeEventListener("contextmenu", tryCopy); document.removeEventListener("keydown", onKey);
      document.removeEventListener("dragstart", noDrag);
      document.body.classList.remove("nocopy");
      if (sendT) { clearTimeout(sendT); send(true); }
      guardOff = () => { };
    };
  }
  const takeEnd = (r) => { if (r && r.ends_at && cur) { cur.ends_at = r.ends_at; examEnd = new Date(r.ends_at).getTime(); } };
  // hỏi máy chủ giờ hết hạn (thầy có thể vừa cộng giờ / gia hạn)
  async function beat() { if (!cur || cur.status !== "doing") return null; try { const r = await rpc("save_answers", { p_attempt: cur.id, p_answers: [] }); takeEnd(r); return r; } catch (e) { return null; } }
  function setWho() {
    who.innerHTML = "";
    document.querySelector(".top").classList.toggle("has-umenu", !!sess);
    if (!sess) return;
    const realExam = cur && cur.status === "doing", inExam = realExam || locked();
    const I = home ? KT.levelInfo(home.xp) : null;
    const name = (home && home.student.name) || sess.name, cls = (home && home.student.class) || sess.class;
    const ini = String(name || "?").trim().split(/\s+/).slice(-1)[0].charAt(0).toUpperCase();
    // ô thả xuống dùng chung: mở/đóng bằng chuột, bàn phím, bấm ra ngoài hoặc Esc
    const dd = (btn, panel) => {
      const wrap = h("div", { class: "ddw" }, btn, panel);
      const set = (o) => { wrap.classList.toggle("open", o); btn.setAttribute("aria-expanded", String(o)); if (o) { const f = panel.querySelector("button, a"); if (f) setTimeout(() => f.focus({ preventScroll: true }), 30); } };
      btn.addEventListener("click", (e) => { e.stopPropagation(); const o = !wrap.classList.contains("open"); document.querySelectorAll(".ddw.open").forEach((x) => x !== wrap && x.classList.remove("open")); set(o); });
      panel.addEventListener("click", (e) => { if (e.target.closest("button, a")) set(false); });
      document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) set(false); });
      wrap.addEventListener("keydown", (e) => { if (e.key === "Escape") { set(false); btn.focus(); } });
      return wrap;
    };
    if (home && !inExam) {
      const items = todoItems();
      const bell = h("button", { type: "button", class: "iconbtn bellbtn", "aria-label": "Việc cần làm" + (items.length ? ", " + items.length + " việc" : ""), "aria-expanded": "false", "aria-haspopup": "true" },
        svg("bell"), items.length ? h("i", { class: "bdg" }, String(items.length)) : null);
      const pn = h("div", { class: "dd dd-bell", role: "menu" }, h("div", { class: "dd-h" }, items.length ? "Em có " + items.length + " việc cần làm" : "Không có việc nào cần làm"),
        items.length ? items.slice(0, 6).map((it) => h("button", { type: "button", class: "dd-i", role: "menuitem", onclick: () => leave(it.go) },
          h("span", { class: "dd-ic m-" + it.k, "aria-hidden": "true" }, MIC[it.k] || "•"), h("span", { class: "dd-t" }, h("b", {}, it.t), h("small", {}, it.st + ". " + it.s))))
          : h("p", { class: "dd-empty" }, "Hôm nay em đã xong hết việc."),
        h("button", { type: "button", class: "dd-more", onclick: () => go("home") }, "Xem trang chủ"));
      who.append(dd(bell, pn));
    }
    if (window.KHCalc) who.append(window.KHCalc.button());
    const av = h("button", { type: "button", class: "avbtn", "aria-label": "Tài khoản của " + name, "aria-expanded": "false", "aria-haspopup": "true" },
      h("span", { class: "av pt" + (I ? KT.tierOf(I.L) : 0) }, ini), h("span", { class: "av-n" }, h("b", {}, name), h("small", {}, I ? "Cấp " + I.L + ", " + I.title : cls ? "Lớp " + cls : sess.code)), svg("chev", "chev"));
    const out = () => { if (realExam) KT.confirm("Đăng xuất?", "Bài đang làm đã được lưu trên máy chủ, đăng nhập lại để làm tiếp.", "Đăng xuất", () => logout()); else logout(); };
    const mi = (ic, t, fn) => h("button", { type: "button", class: "dd-i", role: "menuitem", onclick: fn }, svg(ic), h("span", { class: "dd-t" }, h("b", {}, t)));
    const um = h("div", { class: "dd dd-user", role: "menu" },
      h("div", { class: "dd-prof" }, h("span", { class: "av lg pt" + (I ? KT.tierOf(I.L) : 0) }, ini), h("div", {}, h("b", {}, name), h("small", {}, (cls ? "Lớp " + cls + ", mã " : "Mã ") + sess.code), I ? h("small", {}, "Cấp " + I.L + ", " + I.title + ", " + KT.num(I.xp) + " KN") : null)),
      inExam ? null : [
        mi("learn", "Khoá học của em (" + myCourseIds().length + ")", coursePickerModal),
        mi("book", "Sổ tay kiến thức", () => go("notes")),
        mi("achieve", "Thành tích & Huy hiệu", () => go("achieve")),
        KT.game ? mi("game", "Hành trình Linh thú", () => go("game")) : null,
      ],
      window.KHCalc ? mi("calc", "Máy tính cầm tay", () => window.KHCalc.open()) : null,
      inExam || !credit ? null : mi("tests", "Điểm làm bài: còn " + credit.credits, creditModal),
      inExam ? null : mi("tests", "Thẻ SBD & QR đăng nhập", () => showLoginCardModal(sess)),
      inExam ? null : mi("tests", "Học phí" + (feeOwed().length ? " (" + feeOwed().length + " tháng chưa xong)" : ""), feeModal),
      mi("moon", "Đổi giao diện sáng/tối", () => document.getElementById("themeBtn").click()),
      h("div", { class: "dd-sep" }), mi("out", "Đăng xuất", out));
    who.append(dd(av, um));
  }
  document.getElementById("goHome").addEventListener("click", (ev) => { ev.preventDefault(); if (cur && cur.status === "doing") { KT.confirm("Rời bài đang làm?", "Bài làm được lưu trên máy chủ, em có thể quay lại làm tiếp (đồng hồ vẫn chạy).", "Về trang chủ", () => { flush(); renderHome(); }); } else if (sess) renderHome(); });

  /* ---------------- trang chủ công khai + thi thử đề từ trang công khai ---------------- */
  function landing(on) {
    document.body.classList.toggle("in", !on); document.documentElement.classList.remove("pre-in");
    if (!on) authClose();
  }
  // khung đăng nhập / đăng ký nổi lên trên trang chủ công khai
  let authOv = null, authBack = null;
  function authClose() {
    if (!authOv) return;
    authOv.remove(); authOv = null; document.body.classList.remove("auth-open");
    loginPrevTab = null; regPrevMode = null; // mở lại popup: thanh tô màu không trượt từ tab của lần trước
    document.removeEventListener("keydown", authKey);
    if (authBack && authBack.focus) authBack.focus({ preventScroll: true }); authBack = null;
  }
  function authKey(e) { if (e.key === "Escape") authClose(); }
  function authOpen(node, wide) {
    if (authOv) {
      const dlg = authOv.querySelector(".auth-dlg");
      const closeBtn = dlg && dlg.querySelector(".auth-x");
      if (dlg && closeBtn) {
        const oldH = dlg.offsetHeight;
        const exit = regSlide ? regExitLayer(dlg) : null;
        dlg.classList.toggle("wide", !!wide);
        dlg.classList.toggle("scroll-in", node.classList.contains("reg-form"));
        dlg.innerHTML = "";
        dlg.append(closeBtn, node);
        authSwapAnim(dlg, node, oldH, exit);
        return;
      }
      authOv.remove(); authOv = null;
    }
    authBack = document.activeElement;
    const dlg = h("div", { class: "auth-dlg" + (wide ? " wide" : "") + (node.classList.contains("reg-form") ? " scroll-in" : ""), role: "dialog", "aria-modal": "true", "aria-label": "Đăng nhập tài khoản" },
      h("button", { type: "button", class: "auth-x", "aria-label": "Đóng", onclick: authClose }, "×"), node);
    authOv = h("div", { class: "auth-ov", onmousedown: (e) => { if (e.target === authOv) authClose(); } }, dlg);
    document.body.append(authOv); document.body.classList.add("auth-open");
    document.addEventListener("keydown", authKey);
  }
  // đổi nội dung hộp đăng nhập/đăng ký (vd đổi tab đăng ký): chiều cao chuyển dần từ cũ sang mới, nội dung mới hiện dần
  // Đổi tab trong popup (đăng nhập / đăng ký): phần dưới hàng tab của form cũ trượt ra, phần dưới hàng tab của form mới trượt vào
  // (tiêu đề + hàng tab đứng yên, không chớp). regSlide: -1 = sang tab trái, 1 = sang tab phải, 0 = không trượt.
  let regSlide = 0;
  const regHead = (form) => form && (form.querySelector(":scope > .reg-head") || form.querySelector(":scope > .reg-mode"));
  const regBody = (form) => {
    const rm = regHead(form);
    if (!rm) return null;
    const out = []; let el = rm.nextElementSibling;
    while (el) { out.push(el); el = el.nextElementSibling; }
    return out;
  };
  function regExitLayer(dlg) {
    const form = dlg.querySelector(":scope > .login");
    if (!regBody(form)) return null;
    const ghost = form.cloneNode(true);
    // giữ giá trị em đã gõ trong lúc trượt ra; bỏ iframe Turnstile để khỏi tải lại
    const src = form.querySelectorAll("input, select"), dst = ghost.querySelectorAll("input, select");
    dst.forEach((el, i) => { if (src[i]) el.value = src[i].value; el.removeAttribute("id"); el.tabIndex = -1; });
    ghost.querySelectorAll("iframe").forEach((f) => f.remove());
    const rm = regHead(ghost);
    for (let el = ghost.firstElementChild; el; el = el.nextElementSibling) { el.style.visibility = "hidden"; if (el === rm) break; }
    ghost.classList.add("rs-ghost"); ghost.setAttribute("aria-hidden", "true"); ghost.inert = true;
    ghost.dataset.st = String(form.scrollTop); // popup cuộn bên trong: phần trượt ra giữ đúng vị trí đang cuộn
    return ghost;
  }
  function authSwapAnim(dlg, node, oldH, exit) {
    const slide = regSlide; regSlide = 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const body = slide ? regBody(node) : null;
    if (body && exit) {
      const dx = slide * 40 + "px";
      body.forEach((el) => { el.style.setProperty("--rs-dx", dx); el.classList.add("rs-in"); });
      exit.style.setProperty("--rs-dx", -slide * 40 + "px");
      dlg.append(exit);
      exit.scrollTop = +exit.dataset.st || 0;
      setTimeout(() => { exit.remove(); body.forEach((el) => el.classList.remove("rs-in")); }, 260);
    } else {
      node.classList.add("auth-in");
    }
    const newH = dlg.offsetHeight;
    const done = () => { dlg.style.height = ""; dlg.style.overflow = ""; dlg.style.transition = ""; dlg.removeEventListener("transitionend", done); };
    dlg.style.overflow = "hidden";
    if (!oldH || Math.abs(newH - oldH) < 2) { setTimeout(done, 260); return; }
    dlg.style.height = oldH + "px";
    requestAnimationFrame(() => {
      dlg.style.transition = "height .22s ease";
      dlg.style.height = newH + "px";
      dlg.addEventListener("transitionend", done);
      setTimeout(done, 300); // phòng khi transitionend không tới
    });
  }
  // Hàng 2 tab trong popup (Học sinh/Giáo viên, Tự học online/Học ở trung tâm): thanh tô màu bắt đầu ở tab cũ (prevIdx)
  // rồi trượt sang tab đang chọn (idx) sau khi form đã gắn vào trang. pick(i) gọi khi bấm tab khác tab đang chọn.
  function slideTabs(labels, idx, prevIdx, pick, aria) {
    const box = h("div", { class: "roles reg-mode", role: "tablist", "aria-label": aria, "data-i": String(prevIdx == null ? idx : prevIdx) },
      h("span", { class: "rm-ind", "aria-hidden": "true" }),
      labels.map((t, i) => h("button", { type: "button", role: "tab", class: i === idx ? "on" : "", "aria-selected": String(i === idx),
        onclick: () => { if (i === idx) return; regSlide = i > idx ? 1 : -1; pick(i); } }, t)));
    requestAnimationFrame(() => requestAnimationFrame(() => { box.dataset.i = String(idx); }));
    return box;
  }
  function showPortal() { cur = null; setWho(); app.innerHTML = ""; landing(true); }
  // nút Đăng nhập / Đăng ký trên trang chủ công khai mở khung ngay tại chỗ
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[data-auth]");
    if (!a || sess || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (a.dataset.auth === "dk") renderRegister();
    else if (a.dataset.auth === "gv") renderLogin(null, "teacher");
    else renderLogin();
  });
  // sắp bấm "Đăng ký" (rê chuột, chạm, focus bằng phím): tải trước thông tin đăng ký + danh sách khoá học
  const prefetchReg = (e) => {
    const a = e.target.closest && e.target.closest('a[data-auth="dk"]');
    if (!a || sess) return;
    regInfo(store.get("kt_reg_center", null)).catch(() => { });
    if (KT.courses) KT.courses.loadCatalog();
  };
  document.addEventListener("pointerover", prefetchReg);
  document.addEventListener("touchstart", prefetchReg, { passive: true });
  document.addEventListener("focusin", prefetchReg);
  const pendingThi = () => { try { return sessionStorage.getItem("kt_thi"); } catch (e) { return null; } };
  const pendingGiai = () => { try { return sessionStorage.getItem("kt_giai"); } catch (e) { return null; } };
  function pendingNote() {
    if (pendingGiai()) return h("div", { class: "note info" }, "Đăng nhập (hoặc đăng ký miễn phí) để xem lời giải chi tiết đề tự luận em vừa chọn.");
    return pendingThi() ? h("div", { class: "note info" }, "Đăng nhập (hoặc đăng ký) để bắt đầu thi thử đề em vừa chọn.") : null;
  }
  async function openPaperSolutions(id) {
    if (!sess) return renderLogin();
    try {
      const d = await api.rpc("paper_solutions", { p_token: sess.token, p_paper_id: id });
      if (!d || d.error) return KT.toast((d && d.error) || "Không mở được lời giải đề này.", "bad");
      const wrap = h("div", {});
      const box = h("div", {},
        h("h3", {}, d.title || "Lời giải chi tiết"),
        h("p", { class: "sub" }, "Toán " + d.g + " · " + (d.items || []).length + " câu · Thời gian: " + (d.minutes || 90) + " phút"));
      (d.items || []).forEach((it, idx) => {
        wrap.append(h("div", { class: "prev-q" },
          h("div", { class: "bk-meta" }, h("b", {}, "Câu " + (idx + 1) + "."), h("span", { class: "lvl" }, it.t === "TL" ? "Tự luận" : it.t)),
          h("div", { class: "qmini", html: it.q || "" }),
          it.o && it.o.length ? h("ol", { class: "prev-o", type: it.t === "MC" ? "A" : "a" }, it.o.map((o) => h("li", { html: o }))) : null,
          it.s
            ? h("div", { style: "margin-top:8px;padding:10px 12px;border-radius:8px;background:var(--surface-2);border-left:3px solid var(--brand)" },
                h("div", { style: "font-weight:750;color:var(--brand);margin-bottom:4px" }, "Lời giải chi tiết:"),
                h("div", { html: it.s }))
            : h("p", { class: "sub", style: "margin:6px 0 0" }, "Câu này chưa có lời giải chi tiết.")));
      });
      box.append(wrap);
      const close = KT.modal([box, h("div", { class: "acts" },
        h("a", { class: "btn ghost", href: "/de/" + id }, "Về trang đề"),
        h("button", { type: "button", class: "btn", onclick: () => close() }, "Đóng"))], { wide: true });
      KT.typeset(wrap, d.figs || {});
    } catch (e) { fail(e); }
  }
  async function runPending() {
    const gid = pendingGiai();
    if (gid && sess) {
      try { sessionStorage.removeItem("kt_giai"); } catch (e) { }
      return openPaperSolutions(gid);
    }
    const id = pendingThi(); if (!id || !sess) return;
    try { sessionStorage.removeItem("kt_thi"); } catch (e) { }
    try {
      const p = await api.rpc("pub_paper_brief", { p_id: id });
      if (!p) return KT.toast("Không tìm thấy đề này, có thể đề đã được gỡ.", "bad");
      const c = p.counts || {};
      if ((c.TL || 0) > 0 && !(c.MC || 0) && !(c.TF || 0) && !(c.SA || 0)) return openPaperSolutions(id);
      startPaper(p);
    } catch (e) { fail(e); }
  }

  /* ---------------- đăng nhập (Học sinh & Giáo viên trong cùng một cửa sổ) ---------------- */
  let loginPrevTab = null; // tab đăng nhập đang hiện (0 học sinh, 1 giáo viên), để thanh tô màu trượt từ tab cũ
  function renderLogin(msg, role) {
    showPortal();
    const isTeacher = role === "teacher";
    const tabs = slideTabs(["Học sinh", "Giáo viên"], isTeacher ? 1 : 0, loginPrevTab, (i) => (i ? renderLogin(null, "teacher") : renderLogin()), "Chọn vai trò");
    loginPrevTab = isTeacher ? 1 : 0;
    if (isTeacher) {
      const em = h("input", { id: "tEm", type: "email", autocomplete: "username", placeholder: "VD: giaovien@truong.edu.vn", required: true, value: store.get("kt_t_email", "") || "" });
      const rem = KT.rememberBox();
      const pw = h("input", { id: "tPw", type: "password", autocomplete: "current-password", placeholder: "Nhập mật khẩu", required: true });
      const err = h("div", { class: "note bad" + (msg ? "" : " hidden") }, msg || "");
      const btn = h("button", { class: "btn", type: "submit" }, "Đăng nhập");
      const form = h("form", { class: "login panel", onsubmit: async (e) => {
        e.preventDefault(); btn.disabled = true; err.classList.add("hidden");
        try { await api.login(em.value.trim(), pw.value); KT.applyRemember(rem.on(), "kt_t_email", em.value.trim()); location.href = "giaovien.html"; return; }
        catch (ex) { err.textContent = /invalid/i.test(ex.message) ? "Sai email hoặc mật khẩu." : ex.message; err.classList.remove("hidden"); }
        btn.disabled = false;
      } },
        h("h1", {}, "Đăng nhập"), tabs,
        h("p", { class: "sub" }, "Đăng nhập bằng email và mật khẩu tài khoản giáo viên."),
        h("label", { for: "tEm" }, "Email"), em, h("label", { for: "tPw" }, "Mật khẩu"), pw, rem.el, err, btn,
        h("p", { class: "reg-link" }, h("button", { type: "button", class: "linkbtn", onclick: () => renderTeacherForgot(em.value.trim()) }, "Quên mật khẩu?")),
        h("p", { class: "reg-link reg-link2" }, "Giáo viên mới? ", h("button", { type: "button", class: "linkbtn", onclick: () => renderTeacherSignup() }, "Tạo tài khoản giáo viên")));
      authOpen(form);
      (em.value ? pw : em).focus({ preventScroll: true });
      return;
    }
    const code = h("input", { id: "code", autocomplete: "username", placeholder: "VD: 000012 hoặc 0938...", autocapitalize: "characters", inputmode: "tel", required: true });
    const pin = h("input", { id: "pin", type: "password", inputmode: "numeric", autocomplete: "current-password", placeholder: "6 chữ số", required: true });
    const rem = KT.rememberBox();
    const err = h("div", { class: "note bad" + (msg ? "" : " hidden") }, msg || "");
    const btn = h("button", { class: "btn", type: "submit" }, "Đăng nhập");
    // Chỉ hiện ô xác minh khi máy chủ báo need_captcha (đã sai PIN từ 3 lần / IP sai nhiều);
    // từ đó đăng nhập đi qua /api/dang-nhap (máy chủ kiểm Turnstile).
    let ts = null;
    const tsWrap = h("div");
    const form = h("form", { class: "login panel", onsubmit: async (e) => {
      e.preventDefault(); err.classList.add("hidden");
      if (ts && !ts.token()) { err.textContent = "Em tích vào ô xác minh rồi bấm Đăng nhập lại nhé."; err.classList.remove("hidden"); return; }
      btn.disabled = true;
      try {
        const d = ts ? await postLogin({ code: code.value, pin: pin.value, turnstile: ts.token() })
          : await api.rpc("student_login", { p_code: code.value, p_pin: pin.value });
        sess = d; store.set("kt_stu", d); KT.applyRemember(rem.on(), "kt_reg_code", d.code); KT.setCenter(d.center);
        if (d.grade && !store.get("kt_grade", null)) { grade = +d.grade; store.set("kt_grade", grade); }
        renderHome().then(runPending);
        if (d.new_code) { if (rem.on()) store.set("kt_reg_code", d.new_code); const cl = KT.modal([h("h3", {}, "Em đã có số báo danh mới"), h("p", {}, "Từ nay em đăng nhập bằng số báo danh dưới đây và mã PIN cũ. Số này cũng là số báo danh em tô trên phiếu trả lời trắc nghiệm."),
          h("p", { class: "mono", style: "font-size:30px;font-weight:800;letter-spacing:.12em;text-align:center;margin:10px 0" }, d.new_code),
          h("div", { class: "acts" }, h("button", { class: "btn", onclick: () => cl() }, "Em đã ghi lại"))]); }
      } catch (ex) {
        const need = !!(ex.data && ex.data.need_captcha);
        err.textContent = need && !/^Sai/.test(ex.message) ? "Em tích vào ô xác minh bên dưới rồi bấm Đăng nhập lại nhé." : ex.message;
        err.classList.remove("hidden");
        if (ts) ts.reset();
        else if (need) { ts = turnstileWidget(); tsWrap.appendChild(ts.box); }
      }
      btn.disabled = false;
    } },
      h("h1", {}, "Đăng nhập"), pendingNote(), tabs,
      h("p", { class: "sub" }, "Nhập Số báo danh (6 chữ số) hoặc Số điện thoại đã đăng ký cùng mã PIN."),
      h("label", { for: "code" }, "Số báo danh hoặc Số điện thoại"), code, h("label", { for: "pin" }, "Mã PIN"), pin, rem.el, tsWrap, err, btn,
      h("p", { class: "reg-link" }, h("button", { type: "button", class: "linkbtn", onclick: () => renderForgotPin(code.value.trim()) }, "Quên SBD / Mã PIN?")),
      h("p", { class: "reg-link reg-link2" }, "Chưa có tài khoản? ", h("button", { type: "button", class: "linkbtn", onclick: () => renderRegister() }, "Đăng ký")));
    const qsSbd = new URLSearchParams(location.search).get("sbd");
    const saved = (qsSbd && qsSbd.trim()) || store.get("kt_reg_code", null);
    if (saved && !code.value) code.value = saved;
    authOpen(form);
    (code.value ? pin : code).focus({ preventScroll: true });
  }

  /* ---------------- thẻ SBD & QR đăng nhập (tải ảnh PNG về điện thoại) ---------------- */
  // Tạo mã QR ngay trong trình duyệt (không gửi SBD cho dịch vụ ngoài). Thư viện qrcode-generator 2.0.4 (MIT),
  // chép nguyên vào assets/vendor/, chỉ tải khi học sinh mở thẻ. Trả về Promise<window.qrcode | null>.
  let qrLibP = null;
  const loadQr = () => qrLibP || (qrLibP = new Promise((ok) => {
    if (window.qrcode) return ok(window.qrcode);
    const s = document.createElement("script");
    s.src = "/assets/vendor/qrcode-generator-2.0.4.js";
    s.onload = () => ok(window.qrcode || null);
    s.onerror = () => { qrLibP = null; ok(null); };
    document.head.append(s);
  }));
  // vẽ mã QR (đã make()) vào ctx tại (x, y), cạnh size px, có viền trắng 4 ô theo chuẩn QR
  function drawQr(ctx, qr, x, y, size) {
    const n = qr.getModuleCount(), quiet = 4, cell = size / (n + quiet * 2);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#0f172a";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) ctx.fillRect(Math.floor(x + (c + quiet) * cell), Math.floor(y + (r + quiet) * cell), Math.ceil(cell), Math.ceil(cell));
    }
  }
  function showLoginCardModal(info) {
    if (!info || !info.code) return;
    const loginUrl = "https://kienhoctoan.vn/?dn=1&sbd=" + encodeURIComponent(info.code);
    let qr = null;
    const qrCv = h("canvas", { width: 280, height: 280, role: "img", "aria-label": "QR đăng nhập " + info.code, style: "width:140px;height:140px;border-radius:10px;border:1px solid #e2e8f0;background:#fff;display:block;margin:0 auto" });
    const qrNote = h("div", { style: "font-size:11.5px;color:#64748b;margin-top:4px;max-width:150px" }, "Quét QR mở sẵn SBD");
    const qrReady = loadQr().then((lib) => {
      try {
        if (!lib) throw new Error("no lib");
        const q = lib(0, "M"); q.addData(loginUrl); q.make();
        qr = q; drawQr(qrCv.getContext("2d"), q, 0, 0, 280);
      } catch (_) { qrCv.remove(); qrNote.textContent = "Không tạo được QR, em dùng SBD để đăng nhập nhé."; }
    });
    const dlPng = async () => {
      await qrReady;
      const cv = document.createElement("canvas");
      cv.width = 760; cv.height = 420;
      const ctx = cv.getContext("2d");
      const g = ctx.createLinearGradient(0, 0, 760, 420);
      g.addColorStop(0, "#4527a0"); g.addColorStop(1, "#6d28d9");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 760, 420);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.roundRect(22, 22, 716, 376, 20); ctx.fill();
      ctx.fillStyle = "#4527a0"; ctx.font = "800 22px system-ui,sans-serif";
      ctx.fillText("KIẾN HỌC TOÁN · THẺ ĐĂNG NHẬP HỌC SINH", 48, 68);
      ctx.fillStyle = "#64748b"; ctx.font = "600 16px system-ui,sans-serif";
      ctx.fillText("Họ và tên:", 48, 120);
      ctx.fillStyle = "#0f172a"; ctx.font = "800 26px system-ui,sans-serif";
      ctx.fillText(String(info.name || ""), 48, 154);
      ctx.fillStyle = "#64748b"; ctx.font = "600 16px system-ui,sans-serif";
      ctx.fillText("Số báo danh (SBD):", 48, 206);
      ctx.fillStyle = "#4527a0"; ctx.font = "900 44px ui-monospace,Consolas,monospace";
      ctx.fillText(String(info.code || ""), 48, 258);
      ctx.fillStyle = "#475569"; ctx.font = "600 16px system-ui,sans-serif";
      if (info.phone) ctx.fillText("SĐT đăng ký: " + info.phone + " (có thể dùng SĐT để đăng nhập)", 48, 304);
      ctx.fillStyle = "#64748b"; ctx.font = "500 14px system-ui,sans-serif";
      ctx.fillText("Quét mã QR hoặc vào kienhoctoan.vn để đăng nhập. Đừng tạo tài khoản mới nếu quên PIN!", 48, 368);
      if (qr) { drawQr(ctx, qr, 520, 110, 180); ctx.fillStyle = "#64748b"; ctx.font = "600 13px system-ui,sans-serif"; ctx.fillText("Quét QR đăng nhập nhanh", 530, 312); }
      const a = document.createElement("a");
      a.href = cv.toDataURL("image/png");
      a.download = "the-dang-nhap-" + info.code + ".png";
      a.click();
    };
    const cl = KT.modal([
      h("h3", {}, "Thẻ đăng nhập học sinh"),
      h("div", { style: "display:flex;gap:18px;flex-wrap:wrap;align-items:center;padding:16px;border-radius:16px;background:linear-gradient(135deg,#f5f3ff,#ffffff);border:1.5px solid #ddd6fe;margin:10px 0" },
        h("div", { style: "flex:1 1 220px;min-width:0" },
          h("div", { style: "font-size:12.5px;color:#64748b;font-weight:700" }, "HỌC SINH"),
          h("div", { style: "font-size:19px;font-weight:800;color:#1e1b4b;margin-bottom:8px" }, info.name || ""),
          h("div", { style: "font-size:12.5px;color:#64748b;font-weight:700" }, "SỐ BÁO DANH (MÃ ĐĂNG NHẬP)"),
          h("div", { class: "mono", style: "font-size:32px;font-weight:900;letter-spacing:.12em;color:#4527a0;margin:2px 0 8px" }, info.code),
          info.phone ? h("div", { style: "font-size:13.5px;color:#334155" }, "SĐT đăng nhập: ", h("b", {}, info.phone)) : null,
          h("div", { style: "font-size:12.5px;color:#64748b;margin-top:6px" }, "Em lưu ảnh thẻ này vào điện thoại để không quên SBD và không phải tạo tài khoản mới nhé.")),
        h("div", { style: "text-align:center;flex:none" },
          qrCv, qrNote)),
      h("div", { class: "acts" },
        h("button", { type: "button", class: "btn acc", onclick: dlPng }, "Lưu ảnh thẻ (.png)"),
        h("button", { type: "button", class: "btn ghost", onclick: () => cl() }, "Đóng")),
    ]);
  }

  /* ---------------- quên SBD / mã PIN ---------------- */
  function renderForgotPin(prefill) {
    showPortal();
    const B = KT.BRAND;
    const ident = h("input", { id: "fpIdent", type: "text", value: prefill || "", placeholder: "Nhập SĐT, SBD (6 số) hoặc Họ tên đầy đủ", required: true });
    const note = h("input", { id: "fpNote", type: "text", placeholder: "VD: Lớp 8A1 (không bắt buộc)", maxlength: 180 });
    const err = h("div", { class: "note bad hidden" });
    const ts = turnstileWidget();
    const btn = h("button", { class: "btn", type: "submit" }, "Gửi yêu cầu đặt lại PIN");
    const form = h("form", { class: "login panel", onsubmit: async (e) => {
      e.preventDefault(); err.classList.add("hidden");
      if (!ident.value.trim()) { err.textContent = "Em nhập SĐT, SBD hoặc Họ tên đầy đủ nhé."; err.classList.remove("hidden"); return; }
      if (!ts.token()) { err.textContent = "Em tích vào ô xác minh trước khi gửi nhé."; err.classList.remove("hidden"); return; }
      btn.disabled = true;
      try {
        // đi qua /api/quen-pin (có Turnstile, giới hạn theo IP); máy chủ không trả họ tên, chỉ trả SBD khi tra đúng SĐT
        const rr = await fetch("/api/quen-pin", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ident: ident.value.trim(), note: note.value.trim() || null, turnstile: ts.token() }) });
        const r = await rr.json().catch(() => ({}));
        if (!rr.ok || !r || r.error) throw new Error((r && r.error) || "Chưa gửi được yêu cầu. Em thử lại sau ít phút nhé.");
        if (r.code) store.set("kt_reg_code", r.code);
        const zaloUrl = B.phone ? ("https://zalo.me/" + String(B.phone).replace(/[^0-9]/g, "")) : "";
        authOpen(h("div", { class: "login panel regdone" },
          h("h1", {}, "Đã gửi yêu cầu!"),
          r.code ? h("p", { class: "sub" }, "Số báo danh gắn với số điện thoại em nhập là:") : null,
          r.code ? h("div", { class: "regcode" }, r.code) : null,
          h("p", {}, "Hệ thống đã gửi yêu cầu đặt lại mã PIN về trang Quản trị của ", h("b", {}, B.teacher || "thầy"), ". Em ", h("b", {}, "không cần tạo tài khoản mới"), " để giữ nguyên điểm và lịch sử làm bài nhé!"),
          zaloUrl ? h("p", { class: "sub" }, "Cần mở ngay trong giờ học? ", h("a", { href: zaloUrl, target: "_blank", rel: "noopener", style: "font-weight:700" }, "Nhắn Zalo " + (B.teacher || "thầy") + " (" + KT.phoneFmt(B.phone) + ") →")) : null,
          h("div", { class: "acts", style: "justify-content:center;margin-top:12px" },
            h("button", { class: "btn", type: "button", onclick: () => renderLogin() }, "Quay lại Đăng nhập"))));
        return;
      } catch (ex) { err.textContent = ex.message || String(ex); err.classList.remove("hidden"); ts.reset(); }
      btn.disabled = false;
    } },
      h("h1", {}, "Quên SBD / Mã PIN"),
      h("p", { class: "sub" }, "Nhập Số điện thoại đã đăng ký (hoặc SBD / Họ tên). Nếu nhập đúng SĐT, hệ thống hiện lại Số báo danh; thầy sẽ đặt lại mã PIN mới cho em — không cần tạo tài khoản mới!"),
      h("label", { for: "fpIdent" }, "Số điện thoại, SBD hoặc Họ tên"), ident,
      h("label", { for: "fpNote" }, "Lớp / Lời nhắn thêm cho thầy (tuỳ chọn)"), note,
      ts.box, err, btn,
      h("p", { class: "reg-link" }, h("button", { type: "button", class: "linkbtn", onclick: () => renderLogin() }, "← Quay lại Đăng nhập")));
    authOpen(form);
    ident.focus({ preventScroll: true });
  }

  /* ---------------- quên mật khẩu giáo viên (trong cùng cửa sổ) ---------------- */
  function renderTeacherForgot(prefill) {
    showPortal();
    const em = h("input", { id: "tf_em", type: "email", autocomplete: "username", value: prefill || "", placeholder: "VD: giaovien@truong.edu.vn", required: true });
    const err = h("div", { class: "note bad hidden" });
    const ok = h("div", { class: "note ok hidden" });
    const btn = h("button", { class: "btn", type: "submit" }, "Gửi liên kết đặt lại mật khẩu");
    const form = h("form", { class: "login panel", onsubmit: async (e) => {
      e.preventDefault(); err.classList.add("hidden"); ok.classList.add("hidden");
      const v = em.value.trim(); if (!v) return;
      btn.disabled = true;
      try {
        await api.recover(v);
        ok.textContent = "Đã gửi liên kết đặt lại mật khẩu tới " + v + ". Thầy/cô kiểm tra hộp thư (kể cả mục Spam) và bấm vào liên kết để đặt mật khẩu mới.";
        ok.classList.remove("hidden");
      } catch (ex) { err.textContent = ex.message || "Không gửi được email đặt lại mật khẩu."; err.classList.remove("hidden"); }
      btn.disabled = false;
    } },
      h("h1", {}, "Lấy lại mật khẩu giáo viên"),
      h("p", { class: "sub" }, "Nhập email tài khoản giáo viên. Hệ thống sẽ gửi đường dẫn đặt lại mật khẩu về hộp thư của thầy/cô."),
      h("label", { for: "tf_em" }, "Email đã đăng ký"), em, err, ok, btn,
      h("p", { class: "reg-link" }, h("button", { type: "button", class: "linkbtn", onclick: () => renderLogin(null, "teacher") }, "← Quay lại Đăng nhập")));
    authOpen(form);
    em.focus({ preventScroll: true });
  }

  /* ---------------- tạo tài khoản giáo viên (trong cùng cửa sổ) ---------------- */
  function renderTeacherSignup() {
    showPortal();
    const f = (id, type, ac, ph) => h("input", { id, type, autocomplete: ac, placeholder: ph || "", required: true });
    const nm = f("tsu_nm", "text", "name", "Ví dụ: Nguyễn Thị Lan"), tt = f("tsu_tt", "text", "off", "Ví dụ: Cô Lan");
    const ph = h("input", { id: "tsu_ph", type: "tel", autocomplete: "tel", placeholder: "Để thầy Hùng liên hệ khi duyệt" });
    const em = f("tsu_em", "email", "username", "VD: giaovien@truong.edu.vn");
    const pw = f("tsu_pw", "password", "new-password", "Ít nhất 8 kí tự"), pw2 = f("tsu_pw2", "password", "new-password", "Nhập lại mật khẩu");
    const cen = h("select", { id: "tsu_cen" }, h("option", { value: "1" }, "KIẾN HỌC TOÁN"));
    const cenRow = h("div", { class: "hidden" }, h("label", { for: "tsu_cen" }, "Trung tâm thầy cô dạy"), cen);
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
        if (ok) { location.href = "giaovien.html"; return; }
        authOpen(h("div", { class: "login panel" }, h("h1", {}, "Kiểm tra hộp thư"),
          h("p", {}, "Hệ thống vừa gửi thư xác nhận tới ", h("b", {}, em.value.trim()), ". Mở thư và bấm vào đường link xác nhận, sau đó quay lại đây đăng nhập."),
          h("p", { class: "sub" }, "Sau khi đăng nhập, tài khoản cần " + (cen.value === "1" ? "thầy Hùng" : "chủ trung tâm") + " duyệt thì mới dùng được."),
          h("button", { class: "btn", type: "button", onclick: () => renderLogin(null, "teacher") }, "Về trang đăng nhập")));
        return;
      } catch (ex) {
        bad(/already|registered|exists/i.test(ex.message) ? "Email này đã có tài khoản. Hãy đăng nhập." : /signup.*disabled|not allowed/i.test(ex.message) ? "Hệ thống chưa mở tạo tài khoản. Liên hệ thầy Hùng để được cấp tài khoản." : ex.message);
      }
      btn.disabled = false;
    } }, h("h1", {}, "Tạo tài khoản giáo viên"),
      h("p", { class: "sub" }, "Tài khoản mới cần chủ trung tâm duyệt. Sau khi được duyệt, thầy cô quản lí lớp và học sinh của trung tâm mình."),
      cenRow, h("label", { for: "tsu_nm" }, "Họ và tên"), nm, h("label", { for: "tsu_tt" }, "Học sinh gọi thầy cô là"), tt,
      h("label", { for: "tsu_ph" }, "Số điện thoại"), ph, h("label", { for: "tsu_em" }, "Email"), em,
      h("div", { class: "two" }, h("div", {}, h("label", { for: "tsu_pw" }, "Mật khẩu"), pw), h("div", {}, h("label", { for: "tsu_pw2" }, "Nhập lại mật khẩu"), pw2)), err, btn,
      h("p", { class: "reg-link" }, "Đã có tài khoản? ", h("button", { type: "button", class: "linkbtn", onclick: () => renderLogin(null, "teacher") }, "Đăng nhập")));
    authOpen(form);
    nm.focus({ preventScroll: true });
  }

  let tsLoading = null;
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    if (!tsLoading) tsLoading = new Promise((ok, no) => {
      const sc = document.createElement("script");
      sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      sc.async = true; sc.onload = () => ok(); sc.onerror = () => { tsLoading = null; no(new Error("turnstile")); };
      document.head.appendChild(sc);
    });
    return tsLoading;
  }
  // Ô xác minh Cloudflare Turnstile dùng chung cho 2 form đăng ký (máy chủ /api/dang-ky kiểm lại mã này)
  function turnstileWidget() {
    const box = h("div", { class: "ts-box", style: "margin:16px 0 0;min-height:65px" });
    let tok = "", id = null;
    const key = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "1x00000000000000000000AA" : ((window.KT_CONFIG || {}).TURNSTILE_SITEKEY || "");
    loadTurnstile().then(() => {
      id = window.turnstile.render(box, { sitekey: key, language: "vi", callback: (t) => { tok = t; }, "expired-callback": () => { tok = ""; }, "error-callback": () => { tok = ""; } });
    }).catch(() => { box.textContent = "Không tải được ô xác minh. Em kiểm tra mạng rồi tải lại trang nhé."; });
    return { box, token: () => tok, reset: () => { tok = ""; try { if (id != null) window.turnstile.reset(id); } catch (_) { } } };
  }
  async function postLogin(body) {
    const rr = await fetch("/api/dang-nhap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const r = await rr.json().catch(() => ({}));
    if (!rr.ok || !r || r.error || !r.token) throw Object.assign(new Error((r && r.error) || "Chưa đăng nhập được. Em thử lại sau ít phút nhé."), { data: r });
    return r;
  }
  async function postRegister(body) {
    const rr = await fetch("/api/dang-ky", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const r = await rr.json().catch(() => ({}));
    if (!rr.ok || !r || r.error || !r.code) throw Object.assign(new Error((r && r.error) || "Chưa đăng ký được. Em thử lại sau ít phút nhé."), { data: r });
    return r;
  }
  function normPhoneClient(v) {
    let d = String(v || "").replace(/[^0-9]/g, "");
    if (/^84[0-9]{8,10}$/.test(d)) d = "0" + d.slice(2);
    return d;
  }
  // nhãn ô bắt buộc trong 2 form đăng ký: dấu * tô đỏ
  const reqLbl = (id, text) => h("label", { for: id }, text + " ", h("span", { class: "req-star", "aria-hidden": "true" }, "*"));
  // lỗi đăng ký (kể cả SĐT đã dùng cho tài khoản khác): chỉ hiện thông báo; SĐT trùng thì em đăng ký bằng số khác
  function showRegErr(errEl, ex) {
    errEl.textContent = ex.message || String(ex);
    errEl.classList.remove("hidden");
    errEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ---------------- yêu cầu HS cũ bổ sung SĐT nếu chưa có ---------------- */
  let phonePromptOpen = false;
  function ensureStudentPhone() {
    if (!sess || !home || !home.student || phonePromptOpen) return;
    if (home.student.phone || sess.phone) return;
    phonePromptOpen = true;
    const phIn = h("input", { id: "updPhone", type: "tel", inputmode: "tel", autocomplete: "tel", placeholder: "VD: 0938123456 (SĐT của em hoặc phụ huynh)", required: true });
    const err = h("div", { class: "note bad hidden", style: "margin-top:8px" });
    const btn = h("button", { type: "submit", class: "btn" }, "Lưu số điện thoại");
    let cl = null;
    const form = h("form", { onsubmit: async (e) => {
      e.preventDefault(); err.classList.add("hidden");
      const ph = normPhoneClient(phIn.value);
      if (!/^0[0-9]{8,10}$/.test(ph)) { err.textContent = "Em nhập đúng số điện thoại (9–11 chữ số, bắt đầu bằng 0) nhé."; err.classList.remove("hidden"); return; }
      btn.disabled = true;
      try {
        const r = await rpc("student_update_phone", { p_phone: ph });
        if (r && r.error) throw new Error(r.error);
        sess.phone = r.phone || ph;
        if (home && home.student) home.student.phone = sess.phone;
        store.set("kt_stu", sess);
        phonePromptOpen = false;
        if (cl) cl();
        KT.toast("Đã lưu số điện thoại! Lần sau em có thể đăng nhập bằng SĐT này.", "ok");
      } catch (ex) {
        err.textContent = ex.message || String(ex);
        err.classList.remove("hidden");
        btn.disabled = false;
      }
    } },
      h("h3", {}, "Bổ sung số điện thoại bảo vệ tài khoản"),
      h("p", { class: "sub" }, "Tài khoản của em (SBD ", h("b", { class: "mono" }, sess.code), ") chưa có số điện thoại. Em nhập SĐT của em hoặc phụ huynh để dễ đăng nhập và lấy lại mã PIN nếu quên nhé!"),
      h("label", { for: "updPhone" }, "Số điện thoại *"), phIn, err,
      h("div", { class: "acts", style: "margin-top:12px" }, btn));
    // SĐT là bắt buộc: không đóng được bằng Esc / bấm ra ngoài, chỉ đóng khi lưu xong
    cl = KT.modal([form], { sticky: true });
    phIn.focus();
  }

  /* ---------------- đăng ký tự học online (chọn 1 hoặc nhiều khoá học) ---------------- */
  async function registerOnline(info, shell, back, modeBox) {
    const name = h("input", { id: "oName", autocomplete: "name", placeholder: "VD: Nguyễn Văn An", required: true, maxlength: 60 });
    const g0 = store.get("kt_grade", null);
    const catalog = KT.courses ? await KT.courses.loadCatalog() : [];
    const preSel = g0 && g0 >= 1 && g0 <= 12 ? ["TOAN_" + g0] : [];
    const picker = KT.courses ? KT.courses.picker({ catalog, selected: preSel, compact: true }) : null;
    const pin = h("input", { id: "oPin", type: "password", inputmode: "numeric", autocomplete: "new-password", placeholder: "6 chữ số", required: true, maxlength: 6, pattern: "[0-9]{6}" });
    const pin2 = h("input", { id: "oPin2", type: "password", inputmode: "numeric", autocomplete: "new-password", placeholder: "Nhập lại 6 chữ số", required: true, maxlength: 6 });
    const phone = h("input", { id: "oPhone", type: "tel", inputmode: "tel", autocomplete: "tel", placeholder: "VD: 0938123456 (bắt buộc)", required: true });
    const err = h("div", { class: "note bad hidden" });
    const ts = turnstileWidget();
    const btn = h("button", { class: "btn", type: "submit" }, "Tạo tài khoản và vào học");
    const form = h("form", { class: "login panel reg-courses-form reg-form", onsubmit: async (e) => {
      e.preventDefault(); err.classList.add("hidden");
      const bad = (m) => { err.textContent = m; err.classList.remove("hidden"); err.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
      const ph = normPhoneClient(phone.value);
      if (!/^0[0-9]{8,10}$/.test(ph)) return bad("Em cần nhập đúng số điện thoại (của em hoặc phụ huynh, 9–11 chữ số) để đăng nhập và lấy lại mã PIN khi quên.");
      const picked = picker ? picker.getSelected() : [];
      if (!picked.length) return bad("Em chọn ít nhất 1 khoá học muốn theo học nhé.");
      if (!/^[0-9]{6}$/.test(pin.value)) return bad("Mã PIN phải gồm đúng 6 chữ số.");
      if (pin.value !== pin2.value) return bad("Hai lần nhập mã PIN chưa giống nhau.");
      const firstG = catalog.find((c) => picked.includes(c.id) && c.category === "grade" && c.grade)
        || catalog.find((c) => picked.includes(c.id) && c.grade);
      const inferredG = (firstG && firstG.grade) || 9;
      if (!ts.token()) return bad("Em đợi ô xác minh hiện dấu tích ✓ rồi bấm lại nhé.");
      btn.disabled = true;
      try {
        const r = await postRegister({
          p_name: name.value, p_grade: inferredG, p_pin: pin.value,
          p_phone: ph, p_center: +info.center || null, p_courses: picked, turnstile: ts.token(),
        });
        store.set("kt_reg_code", r.code);
        grade = +r.grade || inferredG; store.set("kt_grade", grade);
        curCourse = picked[0]; store.set("kt_course", curCourse);
        const d = await api.rpc("student_login", { p_code: r.code, p_pin: pin.value });
        sess = d; store.set("kt_stu", d); KT.setCenter(d.center);
        await renderHome();
        const cl = KT.modal([h("h3", {}, "Chào mừng " + r.name + "!"),
          h("p", {}, "Số báo danh của em là (lần sau có thể đăng nhập bằng SBD này hoặc SĐT ", h("b", {}, ph), "):"),
          h("p", { class: "mono", style: "font-size:30px;font-weight:800;letter-spacing:.12em;text-align:center;margin:10px 0" }, r.code),
          h("p", {}, "Em đã đăng ký ", h("b", {}, picked.length + " khoá học"), "." + (r.credits ? " Em được tặng " + r.credits + " điểm làm bài." : "") + " Lưu ảnh thẻ để không quên tài khoản nhé!"),
          h("div", { class: "acts" },
            h("button", { type: "button", class: "btn ghost", onclick: () => { cl(); showLoginCardModal({ name: r.name, code: r.code, phone: ph }); } }, "Xem & Lưu thẻ QR"),
            h("button", { class: "btn", onclick: () => { cl(); runPending(); } }, "Em đã ghi lại, vào học ngay"))]);
      } catch (ex) { showRegErr(err, ex); ts.reset(); btn.disabled = false; }
    } },
      h("div", { class: "reg-head" }, h("h1", {}, "Đăng ký tài khoản học sinh"), pendingNote(), modeBox),
      h("p", { class: "sub" }, "Chọn 1 hoặc nhiều khoá học em quan tâm — hệ thống sẽ tập trung đề xuất đúng bài giảng, bài tập và đề thi của khoá đó." + (info.online_credits ? " Tặng " + info.online_credits + " điểm làm bài." : "")),
      h("div", { class: "two" },
        h("div", {}, reqLbl("oName", "Họ và tên"), name),
        h("div", {}, reqLbl("oPhone", "Số điện thoại (HS hoặc phụ huynh)"), phone)),
      h("div", { class: "two" },
        h("div", {}, reqLbl("oPin", "Mã PIN (dùng để đăng nhập)"), pin),
        h("div", {}, reqLbl("oPin2", "Nhập lại mã PIN"), pin2)),
      h("label", { style: "margin-top:12px" }, "Chọn khoá học muốn theo học (có thể chọn nhiều)"),
      picker ? picker.el : null,
      ts.box, err, h("div", { class: "reg-foot" }, btn, back));
    shell(form, true);
    name.focus({ preventScroll: true });
  }

  /* ---------------- tự đăng ký ---------------- */
  // register_info lưu trong bộ nhớ 5 phút theo trung tâm: đổi tab đăng ký không phải gọi lại máy chủ
  const REG_TTL = 5 * 60 * 1000, regCache = new Map();
  let regPrevMode = null; // tab đăng ký đang hiện ("online" / "center"), để thanh tô màu trượt từ tab cũ sang tab mới
  function regInfo(cen) {
    const k = String(cen ?? ""), c = regCache.get(k);
    if (c && Date.now() - c.at < REG_TTL) return c.p;
    const p = api.rpc("register_info", { p_center: cen });
    const e = { at: Date.now(), p, val: null };
    regCache.set(k, e);
    p.then((v) => { e.val = v; }, () => { if (regCache.get(k) === e) regCache.delete(k); });
    return p;
  }
  const regInfoReady = (cen) => { const c = regCache.get(String(cen ?? "")); return !!(c && c.val && Date.now() - c.at < REG_TTL); };
  async function renderRegister() {
    showPortal();
    const B = KT.BRAND;
    const back = h("p", { class: "reg-link" }, "Đã có tài khoản? ", h("button", { type: "button", class: "linkbtn", onclick: () => renderLogin() }, "Đăng nhập"));
    const shell = (inner, wide) => authOpen(inner, wide);
    let info; const cen = store.get("kt_reg_center", null);
    const ready = regInfoReady(cen) && (!KT.courses || KT.courses.catalogReady());
    if (!ready) shell(h("div", { class: "login panel" }, h("h1", {}, "Đăng ký tài khoản học sinh"), h("p", { class: "sub" }, "Đang tải…")));
    try { info = await regInfo(cen); } catch (e) { info = { open: false, classes: [], centers: [], err: e.message }; }
    const cens = info.centers || [];
    // nhiều trung tâm: em chọn trung tâm mình học trước
    const cenSel = cens.length > 1 ? h("select", { id: "rCenter", onchange: () => { store.set("kt_reg_center", +cenSel.value); renderRegister(); } },
      cens.map((c) => h("option", { value: c.id, selected: +c.id === +info.center }, c.name))) : null;
    const cenBox = cenSel ? h("div", {}, h("label", { for: "rCenter" }, "Trung tâm em học"), cenSel) : null;
    const cenName = (cens.find((c) => +c.id === +info.center) || {}).name;
    if (!info.open && !info.online) {
      shell(h("div", { class: "login panel" }, h("h1", {}, "Đăng ký tài khoản học sinh"), cenBox,
        h("p", { class: "sub" }, info.err || ((cenName && cens.length > 1 ? cenName + " hiện" : "Hiện thầy") + " chưa mở đăng ký tài khoản mới.")),
        B.phone ? h("p", {}, "Em liên hệ ", h("b", {}, B.teacher || "thầy"), " qua số ", h("a", { href: "tel:" + B.phone }, KT.phoneFmt(B.phone)), " để được cấp tài khoản.") : null, back));
      return;
    }
    // tự học online: đăng ký là dùng ngay, không chờ duyệt
    let mode = store.get("kt_reg_mode", null) || (info.online ? "online" : "center");
    if (!info.online) mode = "center";
    if (!info.open) mode = "online";
    const MODES = ["online", "center"];
    const modeBox = info.online && info.open
      ? slideTabs(["Tự học online", "Học ở trung tâm"], MODES.indexOf(mode), regPrevMode == null ? null : MODES.indexOf(regPrevMode),
        (i) => { store.set("kt_reg_mode", MODES[i]); renderRegister(); }, "Em học theo cách nào")
      : null;
    regPrevMode = mode;
    if (mode === "online") return registerOnline(info, shell, back, modeBox);
    const catalog = KT.courses ? await KT.courses.loadCatalog() : [];
    const extraPicker = KT.courses ? KT.courses.picker({ catalog, selected: [], compact: true }) : null;
    const name = h("input", { id: "rName", autocomplete: "name", placeholder: "VD: Nguyễn Văn An", required: true, maxlength: 60 });
    const cls = h("select", { id: "rClass", required: true },
      h("option", { value: "", disabled: true, selected: true }, "— Chọn lớp em đang học ở trung tâm —"),
      info.classes.map((c) => h("option", { value: c.id }, c.name + (c.teacher && c.teacher !== "Thầy" ? " (" + c.teacher + ")" : ""))),
      h("option", { value: "none" }, "Chưa có lớp – thầy sẽ xếp lớp"));
    const pin = h("input", { id: "rPin", type: "password", inputmode: "numeric", autocomplete: "new-password", placeholder: "6 chữ số", required: true, maxlength: 6, pattern: "[0-9]{6}" });
    const pin2 = h("input", { id: "rPin2", type: "password", inputmode: "numeric", autocomplete: "new-password", placeholder: "Nhập lại 6 chữ số", required: true, maxlength: 6 });
    const phone = h("input", { id: "rPhone", type: "tel", inputmode: "tel", autocomplete: "tel", placeholder: "VD: 0938123456 (bắt buộc)", required: true });
    const note = h("input", { id: "rNote", placeholder: "VD: học ca tối thứ 3 – 5 (không bắt buộc)", maxlength: 200 });
    const ts = turnstileWidget();
    const err = h("div", { class: "note bad hidden" });
    const btn = h("button", { class: "btn", type: "submit" }, "Gửi đăng ký");
    const form = h("form", { class: "login panel reg-form", onsubmit: async (e) => {
      e.preventDefault(); err.classList.add("hidden");
      const bad = (m) => { err.textContent = m; err.classList.remove("hidden"); err.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
      const ph = normPhoneClient(phone.value);
      if (!/^0[0-9]{8,10}$/.test(ph)) return bad("Em cần nhập đúng số điện thoại (của em hoặc phụ huynh, 9–11 chữ số) để đăng nhập và lấy lại mã PIN khi quên.");
      if (!cls.value) return bad("Em chọn lớp nhé.");
      if (!/^[0-9]{6}$/.test(pin.value)) return bad("Mã PIN phải gồm đúng 6 chữ số.");
      if (pin.value !== pin2.value) return bad("Hai lần nhập mã PIN chưa giống nhau.");
      if (!ts.token()) return bad("Em đợi ô xác minh hiện dấu tích ✓ rồi bấm lại nhé.");
      btn.disabled = true;
      try {
        const picked = extraPicker ? extraPicker.getSelected() : [];
        const r = await postRegister({ mode: "center", p_center: +info.center || null, p_name: name.value, p_class: cls.value === "none" ? null : +cls.value, p_pin: pin.value, p_phone: ph, p_note: note.value || null, p_courses: picked.length ? picked : null, turnstile: ts.token() });
        store.set("kt_reg_code", r.code);
        shell(h("div", { class: "login panel regdone" },
          h("h1", {}, "Đã gửi đăng ký!"),
          h("p", { class: "sub" }, "Số báo danh (mã đăng nhập) của em là"),
          h("div", { class: "regcode" }, r.code),
          h("p", {}, "Khi ", B.teacher || "thầy", " duyệt xong, em đăng nhập bằng SBD này hoặc SĐT ", h("b", {}, ph), " cùng mã PIN em vừa đặt."),
          B.phone ? h("p", { class: "sub" }, "Muốn được duyệt nhanh, em nhắn ", B.teacher || "thầy", " qua số ", h("a", { href: "tel:" + B.phone }, KT.phoneFmt(B.phone)), ".") : null,
          h("div", { class: "acts", style: "justify-content:center;margin-top:10px" },
            h("button", { class: "btn ghost", type: "button", onclick: () => showLoginCardModal({ name: r.name, code: r.code, phone: ph }) }, "Lưu ảnh thẻ QR"),
            h("button", { class: "btn", type: "button", onclick: () => renderLogin() }, "Về trang đăng nhập"))));
      } catch (ex) { showRegErr(err, ex); ts.reset(); btn.disabled = false; }
    } },
      h("div", { class: "reg-head" }, h("h1", {}, "Đăng ký tài khoản học sinh"), pendingNote(), modeBox),
      h("p", { class: "sub" }, "Dành cho học sinh đang học ở trung tâm. Tài khoản dùng được sau khi thầy duyệt."),
      cenBox,
      h("div", { class: "two" },
        h("div", {}, reqLbl("rName", "Họ và tên"), name),
        h("div", {}, reqLbl("rPhone", "Số điện thoại (HS hoặc phụ huynh)"), phone)),
      reqLbl("rClass", "Lớp"), cls,
      h("div", { class: "two" }, h("div", {}, reqLbl("rPin", "Mã PIN (dùng để đăng nhập)"), pin), h("div", {}, reqLbl("rPin2", "Nhập lại mã PIN"), pin2)),
      h("label", { for: "rNote" }, "Lời nhắn cho thầy"), note,
      extraPicker ? h("details", { class: "cpk-det" }, h("summary", {}, "Chọn thêm khoá luyện thi online (tuỳ chọn)"), extraPicker.el) : null,
      ts.box, err, h("div", { class: "reg-foot" }, btn, back));
    shell(form, true);
    name.focus();
  }

  /* ---------------- khu học sinh: 4 mục chính tinh gọn (Khoá học, Luyện đề, Bài thầy giao, Sổ câu sai) ---------------- */
  let view = "home", homeAt = 0, liveProm = null, essays = [];
  const essayCtx = () => ({ rpc, fail, onChange: () => renderHome(view) });
  const NAV = [["home", "Khoá học"], ["learn", "Luyện đề"], ["tests", "Bài thầy giao"], ["book", "Sổ câu sai"]];
  const ALLOWED_VIEWS = new Set(["home", "learn", "tests", "book", "achieve", "game", "notes", "must"]);

  /* ---------------- quản lí khoá học của học sinh ---------------- */
  const courseCatalog = () => KT.courses ? KT.courses.mergeCatalog(home && home.course_catalog) : [];
  const courseById = (id) => courseCatalog().find((c) => c.id === id) || null;
  function myCourseIds() {
    const cat = courseCatalog(), valid = new Set(cat.map((c) => c.id));
    const list = ((home && home.courses) || []).filter((id) => valid.has(id));
    if (list.length) return list;
    const g = (home && home.student && home.student.grade) || grade || KT.guessGrade(home && home.student && home.student.class) || 9;
    const fb = "TOAN_" + Math.min(12, Math.max(1, +g || 9));
    return valid.has(fb) ? [fb] : (cat[0] ? [cat[0].id] : []);
  }
  const myCourses = () => myCourseIds().map(courseById).filter(Boolean);
  function activeCourse() {
    const list = myCourses();
    if (!list.length) return null;
    let c = list.find((x) => x.id === curCourse);
    if (!c) {
      c = list[0];
      curCourse = c.id;
      store.set("kt_course", curCourse);
    }
    if (c.grade && CUR[c.grade] && grade !== c.grade) {
      grade = c.grade;
      store.set("kt_grade", grade);
    }
    return c;
  }
  function selectCourse(cid, targetView) {
    curCourse = cid;
    store.set("kt_course", cid);
    const c = courseById(cid);
    if (c && c.grade && CUR[c.grade]) { grade = c.grade; store.set("kt_grade", grade); }
    pKind = "all"; pQuery = ""; pShow = 9;
    renderHome(targetView || view, { cache: true });
  }
  function coursePickerModal() {
    if (!KT.courses) return;
    const pk = KT.courses.picker({ catalog: courseCatalog(), selected: myCourseIds() });
    const err = h("div", { class: "note bad hidden", style: "margin-top:10px" });
    const close = KT.modal([
      h("div", { class: "cm-head" },
        h("h3", {}, "Chọn khoá học của em"),
        h("p", { class: "sub" }, "Chọn 1 hoặc nhiều khoá (Toán lớp 1–12 và các khoá Luyện thi). Hệ thống sẽ chỉ hiển thị bài giảng, bài tập và đề thi thuộc những khoá em chọn.")),
      pk.el,
      err,
      h("div", { class: "acts" },
        h("button", { type: "button", class: "btn ghost", onclick: () => close() }, "Huỷ"),
        h("button", { type: "button", class: "btn acc", onclick: async () => {
          err.classList.add("hidden");
          const picked = pk.getSelected();
          if (!picked.length) { err.textContent = "Em chọn ít nhất 1 khoá học nhé."; err.classList.remove("hidden"); return; }
          try {
            const r = await rpc("student_set_courses", { p_courses: picked });
            if (r && r.error) { err.textContent = r.error; err.classList.remove("hidden"); return; }
            home.courses = r.courses || picked;
            if (!home.courses.includes(curCourse)) { curCourse = home.courses[0]; store.set("kt_course", curCourse); }
            Object.keys(coursePaperCache).forEach((k) => delete coursePaperCache[k]);
            close();
            KT.toast("Đã cập nhật " + home.courses.length + " khoá học của em!", "ok");
            renderHome(view, { cache: true });
          } catch (ex) { err.textContent = ex.message || String(ex); err.classList.remove("hidden"); }
        } }, "Lưu khoá học")),
    ], { wide: true });
  }
  const SV = {
    home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.8V20h13V9.8"/><path d="M10 20v-5.5h4V20"/>',
    learn: '<path d="M3.5 5.5h6A2.5 2.5 0 0 1 12 8v12a2 2 0 0 0-2-2H3.5z"/><path d="M20.5 5.5h-6A2.5 2.5 0 0 0 12 8v12a2 2 0 0 1 2-2h6.5z"/>',
    tests: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>',
    book: '<path d="M6 3.5h10.5A2.5 2.5 0 0 1 19 6v14.5H7.5A2.5 2.5 0 0 1 5 18V4.5a1 1 0 0 1 1-1z"/><path d="M5 18a2.5 2.5 0 0 1 2.5-2.5H19"/><path d="m9.5 7.5 4 4m0-4-4 4"/>',
    achieve: '<path d="M8 3.5h8V9a4 4 0 0 1-8 0z"/><path d="M16 5h3.5v1.5A3.5 3.5 0 0 1 16 10M8 5H4.5v1.5A3.5 3.5 0 0 0 8 10"/><path d="M12 13v4M8.5 20.5h7M9.5 17h5"/>',
    game: '<path d="M12 20c-3.6 0-6.5-2-6.5-4.6 0-2.2 2.4-4.4 6.5-4.4s6.5 2.2 6.5 4.4C18.5 18 15.6 20 12 20z"/><circle cx="6" cy="8.5" r="2"/><circle cx="18" cy="8.5" r="2"/><circle cx="9.5" cy="5" r="2"/><circle cx="14.5" cy="5" r="2"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    chev: '<path d="m7 10 5 5 5-5"/>', lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>', out: '<path d="M14 4h4.5a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 16.5 5.5 12 10 7.5M5.5 12H15"/>',
    calc: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8 6h8v3H8z"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>',
    moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  };
  const svg = (k, cls) => h("span", { class: "si" + (cls ? " " + cls : ""), "aria-hidden": "true", html: '<svg viewBox="0 0 24 24">' + SV[k] + "</svg>" });
  const topEl = document.querySelector(".top");
  const snav = h("nav", { class: "snav", "aria-label": "Mục chính" });
  const bnav = h("nav", { class: "bnav", "aria-label": "Mục chính" });
  topEl.querySelector(".wrap").insertBefore(snav, topEl.querySelector(".sp"));
  document.body.append(bnav);
  // đang làm bài thì hỏi trước khi rời trang
  const leave = (fn) => { if (cur && cur.status === "doing") KT.confirm("Rời bài đang làm?", "Bài làm được lưu trên máy chủ, em có thể quay lại làm tiếp (đồng hồ vẫn chạy).", "Rời bài", () => { flush(); fn(); }); else fn(); };
  // bài kiểm tra được giao đang mở mà em chưa làm xong: phải làm xong mới dùng được các mục khác
  const mustList = () => (home ? (home.assignments || []).filter((a) => ["todo", "doing", "rem"].includes(tStatus(a)))
    .sort((a, b) => (b.doing ? 1 : 0) - (a.doing ? 1 : 0) || new Date(a.closes_at) - new Date(b.closes_at)) : []);
  const locked = () => !!sess && !(cur && cur.status === "doing") && mustList().length > 0;
  const lockedMsg = () => { KT.toast("Em làm xong bài kiểm tra được giao trước, rồi các mục khác sẽ mở.", "bad"); const c = document.querySelector(".must-hero"); if (c) { c.classList.remove("nudge"); void c.offsetWidth; c.classList.add("nudge"); } };
  const go = (k) => leave(() => { if (locked() && k !== "must") { if (view !== "must") renderHome("must", { cache: true }); lockedMsg(); return; } renderHome(k, { cache: true }); });
  function drawNav() {
    const due = home && home.review ? home.review.due || 0 : 0;
    const openTests = home ? (home.assignments || []).filter((a) => ["todo", "doing", "rem"].includes(tStatus(a))).length : 0;
    [snav, bnav].forEach((nv) => {
      nv.innerHTML = "";
      const lk = locked();
      NAV.forEach(([k, l]) => nv.append(h("a", { href: "#" + k, class: (k === view || (lk && k === "tests") ? "on" : "") + (lk ? " lk" : ""), "aria-current": k === view ? "page" : null,
        "aria-disabled": lk && k !== "tests" ? "true" : null, title: lk && k !== "tests" ? "Làm xong bài kiểm tra được giao để mở mục này" : null,
        onclick: (e) => { e.preventDefault(); if (lk) { if (k === "tests") { if (view !== "must") renderHome("must", { cache: true }); } else lockedMsg(); return; } go(k); } },
        svg(lk && k !== "tests" ? "lock" : k), h("span", {}, l),
        !lk && k === "book" && due ? h("i", { class: "nbdg", "aria-label": due + " câu đến hạn" }, String(due > 99 ? "99+" : due)) : null,
        !lk && k === "tests" && openTests ? h("i", { class: "nbdg", "aria-label": openTests + " bài cần làm" }, String(openTests)) : null,
        lk && k === "tests" ? h("i", { class: "nbdg", "aria-label": mustList().length + " bài cần làm" }, String(mustList().length)) : null)));
    });
  }
  new MutationObserver(() => document.body.classList.toggle("has-nav", !!(sess && app.querySelector(":scope > .view")))).observe(app, { childList: true });

  async function renderHome(v, opt) {
    landing(false);
    view = typeof v === "string" && ALLOWED_VIEWS.has(v) ? v : "home";
    stopTimers(); cur = null; window.scrollTo(0, 0);
    const cached = opt && opt.cache && home && Date.now() - homeAt < 60000;
    if (!cached) {
      setWho();
      app.innerHTML = ""; app.append(skeleton());
      try {
        [home, stats, lboard] = await Promise.all([rpc("student_home"), stats ? Promise.resolve(stats) : api.rpc("bank_stats", {}), api.rpc("leaderboard", { p_limit: 50, p_token: sess.token }).catch(() => null), loadVids(),
          dstats ? null : api.rpc("dgnl_stats", {}).then((d) => (dstats = d || {})).catch(() => (dstats = {})),
          rpc("fee_status").then((f) => (fees = (f && f.rows) || [])).catch(() => (fees = [])),
          rpc("my_credits").then((c) => (credit = c)).catch(() => (credit = null)),
          rpc("nb_list").then((l) => (nbList = l || [])).catch(() => (nbList = [])),
          rpc("essay_tasks").then((l) => (essays = l || [])).catch(() => (essays = []))]);
        clockSkew = new Date(home.server_now).getTime() - Date.now();
        if (home.center && (!sess.center || sess.center.id !== home.center.id || sess.center.phone !== home.center.phone || sess.center.name !== home.center.name)) { sess.center = home.center; store.set("kt_stu", sess); KT.setCenter(home.center); }
        if (home.student && home.student.phone && sess.phone !== home.student.phone) { sess.phone = home.student.phone; store.set("kt_stu", sess); }
        if (grade == null || !CUR[grade]) grade = (home.student && home.student.grade) || KT.guessGrade(home.student.class) || (CUR[10] ? 10 : KT.GRADES[0]);
        activeCourse();
        homeAt = Date.now(); liveProm = rpc("live_list").catch(() => []);
        ensureStudentPhone();
      } catch (e) { app.innerHTML = ""; fail(e); app.append(h("div", { class: "wrap view empty-state" }, h("h2", {}, "Không tải được dữ liệu"), h("p", {}, "Kiểm tra kết nối mạng rồi thử lại."), h("button", { class: "btn", onclick: () => renderHome(view) }, "Thử lại"))); return; }
    }
    if (locked()) view = "must"; else if (view === "must") view = "home";
    setWho(); drawNav();
    if (!cached && !gateOk) rpc("gate_get").then((g) => { if (g && g.need) showGate(g); else gateOk = true; }).catch(() => { });
    try { history.replaceState(null, "", "#" + view); } catch (e) { }
    app.innerHTML = "";
    const w = h("section", { class: "wrap view v-" + view });
    ({ home: viewHome, learn: viewLearn, tests: viewTests, book: viewBook, achieve: viewAchieve, game: viewGame, notes: viewNotes, must: viewMust })[view](w);
    if (view !== "must") {
      nbFab();
    } else if (fabEl) { fabEl.remove(); fabEl = null; }
    app.append(w);
    KT.typeset(app);
    if (!cached && view !== "must") setTimeout(celebrate, 500);
  }
  function skeleton() {
    const b = (cls) => h("div", { class: "skel " + (cls || "") });
    return h("div", { class: "wrap view-skel", "aria-busy": "true", "aria-label": "Đang tải" }, b("sk-hero"), h("div", { class: "sk-row" }, b(), b(), b()), b("sk-wide"));
  }
  const secHead = (t, sub, act) => h("div", { class: "sec-h" }, h("div", {}, h("h2", {}, t), sub ? h("p", {}, sub) : null), act || null);
  const linkBtn = (t, k) => h("button", { class: "btn ghost sm", onclick: () => go(k) }, t);
  const firstName = () => String(home.student.name || "").trim().split(/\s+/).slice(-1)[0];

  // ngày học trong tuần này (thứ Hai → Chủ nhật), tính từ các bài đã nộp
  function weekDays() {
    const t = new Date(), dow = (t.getDay() + 6) % 7, mon = new Date(t.getFullYear(), t.getMonth(), t.getDate() - dow);
    const on = new Set((home.history || []).map((r) => new Date(r.submitted_at).toDateString()));
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i); return { d, on: on.has(d.toDateString()), today: i === dow, future: i > dow }; });
  }
  const WEEK_GOAL = 5;
  function weekGoal(days) {
    const n = days.filter((x) => x.on).length, lab = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
    return h("div", { class: "wgoal" },
      h("div", { class: "wg-h" }, h("b", {}, "Mục tiêu tuần: học " + WEEK_GOAL + " ngày"), h("span", {}, Math.min(n, WEEK_GOAL) + "/" + WEEK_GOAL + (n >= WEEK_GOAL ? ", đã đạt" : ""))),
      h("ol", { class: "wg-days" }, days.map((x, i) => h("li", { class: (x.on ? "on" : "") + (x.today ? " is-today" : "") + (x.future ? " fut" : ""), title: x.d.toLocaleDateString("vi-VN") + (x.on ? ": có học" : "") },
        h("span", {}, lab[i]), h("i", { "aria-hidden": "true" }, x.on ? svg("check") : null)))));
  }

  /* ----- Trang chủ: Không gian Khoá học của tôi (tinh gọn, tập trung theo khoá đã đăng ký) ----- */
  function enrolledSwitcher(targetView) {
    const mine = myCourses(), act = activeCourse();
    return h("nav", { class: "crs-tabs", role: "tablist", "aria-label": "Khoá học em đang theo" },
      mine.map((c) => h("button", {
        type: "button",
        role: "tab",
        class: "crs-tab ac-" + (c.accent || "purple") + (act && act.id === c.id ? " on" : ""),
        "aria-selected": String(!!(act && act.id === c.id)),
        onclick: () => selectCourse(c.id, targetView),
      }, h("span", { class: "crs-ic", "aria-hidden": "true" }, KT.courses.iconOf(c)), h("span", {}, c.short_title || c.title))),
      h("button", { type: "button", class: "crs-tab crs-add", onclick: coursePickerModal }, "+ Thêm / Đổi khoá"));
  }

  function openModuleVideo(m) {
    const pv = KT.courses.parseVideo(m.video_url);
    if (!pv) return;
    if (pv.p === "yt" || pv.p === "tt") {
      KT.videoModal([{ p: pv.p, vid: pv.vid, url: pv.url, title: m.title, g: grade || 9, l: 1 }], m.title);
    } else {
      window.open(pv.url, "_blank", "noopener");
    }
  }

  async function startPaperById(pid) {
    if (!pid) return;
    try {
      const p = await api.rpc("pub_paper_brief", { p_id: pid });
      if (!p) return KT.toast("Không tìm thấy đề thi mã " + pid + ".", "bad");
      startPaper(p);
    } catch (e) { fail(e); }
  }

  function courseModulesSection(c) {
    const mods = Array.isArray(c.modules) ? c.modules : [];
    const box = h("section", { class: "crs-sec" });
    if (mods.length) {
      box.append(
        secHead("Bài giảng & Chuyên đề khoá học", mods.length + " chuyên đề do thầy biên soạn riêng cho khoá " + c.title + "."),
        h("ol", { class: "crs-mods" }, mods.map((m, idx) => h("li", { class: "crs-mod" },
          h("span", { class: "crs-mno" }, String(idx + 1).padStart(2, "0")),
          h("div", { class: "crs-mb" },
            h("b", {}, m.title),
            m.summary ? h("p", {}, m.summary) : null,
            h("div", { class: "crs-macts" },
              m.video_url ? h("button", { type: "button", class: "btn sm acc", onclick: () => openModuleVideo(m) }, "▶ Xem bài giảng") : null,
              m.doc_url ? h("a", { class: "btn ghost sm", href: m.doc_url, target: "_blank", rel: "noopener" }, "📄 Tài liệu") : null,
              m.paper_id ? h("button", { type: "button", class: "btn sm", onclick: () => startPaperById(m.paper_id) }, "Làm đề kèm theo") : null,
              Array.isArray(m.lesson_keys) && m.lesson_keys.length
                ? h("button", { type: "button", class: "btn ghost sm", onclick: () => setup(improveBp(m.lesson_keys, { kind: "Luyện chuyên đề", title: m.title })) }, "Luyện bài tập")
                : null)))))
      );
      return box;
    }

    // Với khoá Toán lớp 1–12 chưa có bài giảng riêng: hiện lộ trình các chương SGK gọn gàng
    if (c.category === "grade" && c.grade && CUR[c.grade]) {
      const C = CUR[c.grade];
      const agg = KT.aggMastery(home.mastery, c.grade);
      const byCh = {};
      agg.lessons.forEach((x) => {
        const L = LESSON[x.key]; if (!L) return;
        const o = (byCh[L.c] = byCh[L.c] || { m: 0, w: 0, nl: 0 });
        o.m += x.m * x.w; o.w += x.w; o.nl++;
      });
      const chRows = C.chapters.map((ch) => {
        const st = byCh[ch.no];
        const mPct = st && st.w ? KT.pct(st.m / st.w) : 0;
        const lKeys = KT.chapterLessons(c.grade, ch.no);
        const nQ = countsFor(lKeys);
        const totalQ = nQ.MC + nQ.TF + nQ.SA;
        const chVids = KT.videosFor(vids || [], lKeys);
        return h("div", { class: "crs-ch" },
          h("span", { class: "crs-chno" }, romans[ch.no] || String(ch.no)),
          h("div", { class: "crs-chb" },
            h("b", {}, "Chương " + (romans[ch.no] || ch.no) + ". " + ch.name),
            h("small", {}, ch.lessons.length + " bài học" + (chVids.length ? " · " + chVids.length + " video" : "") + (st ? " · Nắm vững " + mPct + "%" : "")),
            st ? h("span", { class: "co-bar" }, h("i", { style: "--w:" + Math.max(4, mPct) + "%" })) : null),
          h("div", { class: "crs-cha" },
            chVids.length ? h("button", { type: "button", class: "btn ghost sm", onclick: () => KT.videoModal(chVids, "Chương " + romans[ch.no] + ". " + ch.name) }, "▶ Video") : null,
            h("button", { type: "button", class: "btn sm" + (totalQ < 5 ? " ghost" : ""), disabled: totalQ < 5, onclick: () => setup(KT.blueprint.chapter(c.grade, ch.no)) }, totalQ >= 5 ? "Luyện chương" : "Đang cập nhật")));
      });
      box.append(
        secHead("Lộ trình các chương · " + c.title, "Bám sát SGK Kết nối tri thức — chọn chương để xem video và luyện tập trọng tâm."),
        h("div", { class: "crs-chs" }, chRows)
      );
      return box;
    }
    return null;
  }

  function coursePracticeCards(c, compact) {
    const B = KT.blueprint;
    const cards = h("div", { class: "cards crs-pcards" });
    const cnt = (ls) => { const x = countsFor(ls); return x.MC + x.TF + x.SA; };

    const addVdvdc = (gradesArr, title, desc, minutes) => {
      const ls = gradesArr.flatMap((gr) => CUR[gr] ? KT.lessonsOf(gr) : []);
      const ok = cnt(ls) >= 6;
      const bp = { kind: c.short_title || c.title, grade: gradesArr[gradesArr.length - 1], title, lessons: ls, counts: { MC: 10, TF: 2, SA: 4 }, minutes: minutes || 45, levels: ["VD", "VDC"] };
      cards.append(h("div", { class: "card" },
        h("span", { class: "tag acc" }, (minutes || 45) + " phút · Nâng cao"),
        h("h3", {}, title),
        h("p", {}, desc),
        h("div", { class: "row" }, h("button", { class: "btn acc", disabled: !ok, onclick: () => setup(bp) }, ok ? "Luyện ngay" : "Đang bổ sung câu hỏi"))));
    };

    if (c.id === "LT_TS6") {
      cards.append(h("div", { class: "card" }, h("span", { class: "tag acc" }, "60 phút"), h("h3", {}, "Đề tổng hợp vào lớp 6 CLC"),
        h("p", {}, "Luyện các dạng toán trọng tâm Toán 5 và tư duy nâng cao tuyển sinh trường chất lượng cao."),
        h("div", { class: "row" }, h("button", { class: "btn acc", disabled: cnt(B.ts6().lessons) < 6, onclick: () => setup(B.ts6()) }, "Thi thử ngay"))));
      if (CUR[5]) cards.append(h("div", { class: "card" }, h("span", { class: "tag" }, "40 phút"), h("h3", {}, "Ôn nền tảng Toán lớp 5"),
        h("p", {}, "Củng cố phân số, số thập phân, tỉ số phần trăm và chuyển động đều."),
        h("div", { class: "row" }, h("button", { class: "btn", disabled: cnt(KT.lessonsOf(5)) < 6, onclick: () => setup(B.grade(5)) }, "Làm bài Toán 5"))));
      cards.append(h("div", { class: "card" }, h("span", { class: "tag" }, "Tiện ích Tiểu học"), h("h3", {}, "Phiếu rèn chữ 4 ô ly PDF"),
        h("p", {}, "Công cụ tạo phiếu luyện chữ đẹp chuẩn Bộ GD&ĐT cho học sinh Tiểu học."),
        h("div", { class: "row" }, h("a", { class: "btn ghost", href: "/tien-ich/tao-phieu-ren-chu" }, "Mở công cụ"))));
      return cards;
    }

    if (c.id === "LT_TS10") {
      cards.append(h("div", { class: "card" }, h("span", { class: "tag acc" }, "90 phút"), h("h3", {}, "Thi thử Tuyển sinh vào lớp 10"),
        h("p", {}, "Đề tổng hợp kiến thức trọng tâm Toán 9 và các chuyên đề hay gặp trong kì thi vào 10."),
        h("div", { class: "row" }, h("button", { class: "btn acc", disabled: cnt(B.ts10().lessons) < 6, onclick: () => setup(B.ts10()) }, "Thi thử ngay"))));
      addVdvdc([9], "Luyện câu phân loại vào 10", "Tập trung các câu Vận dụng & Vận dụng cao Toán 9 (căn thức, Viète, hình đường tròn).", 45);
      const agg9 = KT.aggMastery(home.mastery, 9);
      const weak9 = agg9.lessons.filter((x) => x.w >= 2 && x.m < 0.8).sort((a, b) => a.m - b.m).slice(0, 3);
      cards.append(h("div", { class: "card" + (weak9.length ? "" : " disabled") }, h("span", { class: "tag" }, "Cá nhân hoá"), h("h3", {}, "Khắc phục phần yếu Toán 9"),
        h("p", {}, weak9.length ? "Ưu tiên ôn lại " + weak9.map((x) => "Bài " + LESSON[x.key].l).join(", ") + " em còn hay sai." : "Làm vài đề Toán 9 để hệ thống phát hiện đúng chuyên đề em cần cải thiện."),
        h("div", { class: "row" }, h("button", { class: "btn", disabled: !weak9.length, onclick: () => setup(improveBp(weak9.map((x) => x.key))) }, "Luyện cải thiện"))));
      return cards;
    }

    if (c.id === "LT_THPT") {
      cards.append(h("div", { class: "card" }, h("span", { class: "tag acc" }, "90 phút · 12–4–6"), h("h3", {}, "Thi thử Tốt nghiệp THPT"),
        h("p", {}, "Đề chuẩn cấu trúc Bộ GD&ĐT 2025: 12 trắc nghiệm nhiều phương án, 4 đúng/sai, 6 trả lời ngắn."),
        h("div", { class: "row" }, h("button", { class: "btn acc", onclick: () => setup(B.tn()) }, "Thi thử ngay"))));
      addVdvdc([12, 11], "Chinh phục điểm 8–9–10 THPT", "Tập trung câu hỏi Vận dụng & Vận dụng cao (Hàm số, Tích phân, Oxyz, Xác suất).", 45);
      const agg12 = KT.aggMastery(home.mastery, 12);
      const weak12 = agg12.lessons.filter((x) => x.w >= 2 && x.m < 0.8).sort((a, b) => a.m - b.m).slice(0, 3);
      cards.append(h("div", { class: "card" + (weak12.length ? "" : " disabled") }, h("span", { class: "tag" }, "Cá nhân hoá"), h("h3", {}, "Bài cải thiện Toán 12"),
        h("p", {}, weak12.length ? "Tập trung " + weak12.map((x) => "Bài " + LESSON[x.key].l).join(", ") + " để bứt phá điểm số." : "Làm một đề thi thử để hệ thống gợi ý bài cải thiện riêng cho em."),
        h("div", { class: "row" }, h("button", { class: "btn", disabled: !weak12.length, onclick: () => setup(improveBp(weak12.map((x) => x.key))) }, "Làm bài cải thiện"))));
      return cards;
    }

    if (c.id === "LT_DGNL") {
      cards.append(dgnlCard());
      addVdvdc([12, 11, 10], "Luyện nhanh phần Toán ĐGNL", "Tổng hợp câu hỏi tư duy, tính toán nhanh Toán 10–12 hay gặp trong đề ĐGNL.", 40);
      return cards;
    }

    if (c.id === "LT_CASIO") {
      cards.append(h("div", { class: "card" }, h("span", { class: "tag acc" }, "Thực hành trực tiếp"), h("h3", {}, "Máy tính khoa học fx-580VN X"),
        h("p", {}, "Mở máy tính giả lập fx-580VN X ngay tại đây để thực hành bấm phím, giải phương trình, bảng giá trị và thống kê."),
        h("div", { class: "row" }, window.KHCalc
          ? h("button", { class: "btn acc", onclick: () => window.KHCalc.open() }, "Mở máy tính ngay")
          : h("a", { class: "btn acc", href: "/tien-ich/may-tinh-khoa-hoc" }, "Mở máy tính ngay"))));
      addVdvdc([9, 10, 11, 12], "Luyện tính nhanh & Trả lời ngắn", "Thực hành kĩ năng bấm máy và kiểm tra kết quả trên các bài toán Vận dụng.", 30);
      return cards;
    }

    if (c.id === "LT_CHUYEN") {
      addVdvdc([9, 8], "Chuyên đề Toán Chuyên (VD – VDC)", "Chọn lọc các câu hỏi nâng cao Toán 8–9 rèn tư duy cho kì thi vào lớp 10 Chuyên Toán.", 60);
      cards.append(h("div", { class: "card" }, h("span", { class: "tag" }, "90 phút"), h("h3", {}, "Tổng ôn nền tảng vào 10"),
        h("p", {}, "Giữ vững điểm tối đa phần cơ bản trước khi chinh phục câu phân loại chuyên."),
        h("div", { class: "row" }, h("button", { class: "btn", disabled: cnt(B.ts10().lessons) < 6, onclick: () => setup(B.ts10()) }, "Làm đề tổng ôn"))));
      return cards;
    }

    if (c.id === "LT_HSG_THCS") {
      addVdvdc([8, 9], "Luyện đề Bồi dưỡng HSG THCS (Lớp 8–9)", "Tập trung các câu Vận dụng & Vận dụng cao Toán 8–9 cho đội tuyển HSG THCS.", 60);
      addVdvdc([6, 7], "Luyện đề Bồi dưỡng HSG THCS (Lớp 6–7)", "Bồi dưỡng tư duy nâng cao Toán 6–7 cho học sinh khá giỏi.", 45);
      return cards;
    }

    if (c.id === "LT_HSG_THPT") {
      addVdvdc([10, 11, 12], "Luyện đề Bồi dưỡng HSG THPT (Lớp 10–12)", "Các câu hỏi Vận dụng & Vận dụng cao chuyên sâu THPT.", 60);
      cards.append(h("div", { class: "card" }, h("span", { class: "tag" }, "90 phút"), h("h3", {}, "Thử sức đề THPT Quốc gia"),
        h("p", {}, "Cấu trúc mới 12–4–6 để rèn tốc độ và độ chính xác tuyệt đối."),
        h("div", { class: "row" }, h("button", { class: "btn", onclick: () => setup(B.tn()) }, "Thi thử ngay"))));
      return cards;
    }

    // Khoá Toán phổ thông (TOAN_1..12)
    const g = c.grade;
    if (g && CUR[g]) {
      const full = practiceCards(g);
      if (compact) {
        // Trên trang chủ chỉ lấy tối đa 3 thẻ gọn nhất (Theo bài, Giữa kì/Cuối kì, Bài cải thiện)
        const kids = [...full.children];
        const pick = [kids[0], kids[2], kids[kids.length - 1]].filter(Boolean);
        return h("div", { class: "cards crs-pcards" }, pick);
      }
      return full;
    }
    return h("div", { class: "empty-state" }, h("h3", {}, "Ngân hàng bài tập đang được cập nhật"), h("p", {}, "Thầy đang bổ sung thêm bài tập cho khoá " + c.title + ". Em xem các đề thi hoặc bài giảng bên trên nhé."));
  }

  function coursePaperSection(c, previewOnly) {
    const box = h("section", { class: "papers crs-sec" });
    const chips = h("div", { class: "chips", role: "tablist", "aria-label": "Loại đề" });
    const q = h("input", { type: "search", class: "search", placeholder: "Tìm theo tên trường, tỉnh/TP, năm học…", value: pQuery, "aria-label": "Tìm đề" });
    const bar = h("div", { class: "toolbar" }, chips, q);
    const list = h("div", { class: "pp-list", "aria-live": "polite" });
    const headAct = previewOnly ? h("button", { type: "button", class: "btn ghost sm", onclick: () => go("learn") }, "Xem tất cả đề →") : null;
    box.append(
      secHead(previewOnly ? "Đề thi đề xuất cho khoá này" : "Kho đề thi · " + c.title,
        previewOnly ? "Đề thi phù hợp trực tiếp với khoá " + c.title + ". Bấm làm ngay có chấm điểm và lời giải chi tiết." : "Chỉ hiển thị đề thi thuộc khoá " + c.title + " em đang chọn.", headAct)
    );
    if (!previewOnly) box.append(bar);
    box.append(list);

    const draw = () => {
      const all = coursePaperCache[c.id] || [];
      chips.innerHTML = ""; list.innerHTML = "";
      if (!all.length) {
        if (!previewOnly) bar.hidden = true;
        list.append(h("div", { class: "empty-state" },
          h("h3", {}, "Chưa có đề thi nào gắn riêng cho " + c.title),
          h("p", {}, "Thầy đang tiếp tục cập nhật kho đề cho khoá này. Trong lúc chờ, em luyện các bài tập đề xuất ở trên nhé.")));
        return;
      }
      if (!previewOnly) {
        bar.hidden = false;
        const pinnedN = all.filter((p) => p.pinned).length;
        const kinds = PAPER_ORDER.filter((k) => all.some((p) => p.kind === k));
        if (pKind !== "all" && pKind !== "pinned" && !kinds.includes(pKind)) pKind = "all";
        const tabs = [["all", "Tất cả", all.length]];
        if (pinnedN) tabs.push(["pinned", "★ Đề thầy chọn", pinnedN]);
        kinds.forEach((k) => tabs.push([k, PAPER_KIND[k], all.filter((p) => p.kind === k).length]));
        tabs.forEach(([k, l, n]) =>
          chips.append(h("button", { class: pKind === k ? "on" : "", role: "tab", "aria-selected": String(pKind === k), onclick: () => { pKind = k; pShow = 9; draw(); } }, l, h("b", {}, String(n)))));
      }
      const s = previewOnly ? "" : foldVi(pQuery.trim());
      const rows = all.filter((p) => {
        if (!previewOnly) {
          if (pKind === "pinned" && !p.pinned) return false;
          if (pKind !== "all" && pKind !== "pinned" && p.kind !== pKind) return false;
        }
        return !s || foldVi(p.title + " " + (p.province || "")).includes(s);
      });
      if (!rows.length) {
        list.append(h("div", { class: "empty-state" }, h("h3", {}, "Không có đề nào khớp"), h("p", {}, "Thử chọn loại đề khác hoặc xoá từ khoá tìm kiếm.")));
        return;
      }
      const lim = previewOnly ? 6 : pShow;
      list.append(h("div", { class: "tgrid" }, rows.slice(0, lim).map(paperCard)));
      if (previewOnly && rows.length > 6) {
        list.append(h("div", { class: "pp-more" }, h("button", { class: "btn ghost", onclick: () => go("learn") }, "Xem toàn bộ " + rows.length + " đề của khoá " + (c.short_title || c.title) + " →")));
      } else if (!previewOnly && rows.length > pShow) {
        list.append(h("div", { class: "pp-more" }, h("button", { class: "btn ghost", onclick: () => { pShow += 12; draw(); } }, "Xem thêm " + Math.min(12, rows.length - pShow) + " đề (còn " + (rows.length - pShow) + ")")));
      }
      if (KT.ui) KT.ui.reveal(list);
    };

    if (!previewOnly) q.addEventListener("input", () => { pQuery = q.value; pShow = 9; draw(); });
    if (coursePaperCache[c.id]) draw();
    else list.append(h("p", { class: "muted pp-wait" }, "Đang tải đề thi của khoá…"));
    rpc("course_papers", { p_course_id: c.id })
      .then((r) => { coursePaperCache[c.id] = r || []; if (box.isConnected) draw(); })
      .catch((e) => { if (/SESSION_EXPIRED/.test(e.message)) return fail(e); if (!coursePaperCache[c.id]) { list.innerHTML = ""; list.append(h("p", { class: "muted" }, "Chưa tải được danh sách đề.")); } });
    return box;
  }

  /* ----- Lan toả web: mời bạn học cùng, chia sẻ đề, cài web lên điện thoại như ứng dụng ----- */
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; });
  window.addEventListener("appinstalled", () => { store.set("kt_installed", 1); });
  const isStandalone = () => (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent);
  async function shareLink(o) {
    const url = o.url, text = o.text || "";
    if (navigator.share && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) {
      try { await navigator.share({ title: o.title, text, url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    const box = h("input", { type: "text", value: url, readonly: true, class: "shr-in", "aria-label": "Đường dẫn" });
    const close = KT.modal([h("h3", {}, o.heading || "Chia sẻ"), text ? h("p", { class: "sub" }, text) : null, box,
      h("div", { class: "acts" },
        h("a", { class: "btn ghost", href: "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url), target: "_blank", rel: "noopener" }, "Facebook"),
        h("button", { type: "button", class: "btn acc", onclick: async () => {
          try { await navigator.clipboard.writeText(text ? text + " " + url : url); KT.toast("Đã chép link, em dán vào Zalo hoặc Messenger để gửi bạn nhé", "ok"); close(); }
          catch { box.select(); KT.toast("Em bấm giữ vào ô link để chép"); }
        } }, "Chép link"))]);
  }
  const inviteFriends = () => shareLink({ heading: "Mời bạn học cùng", title: "Kiến Học Toán",
    text: "Mình đang luyện Toán trên Kiến Học Toán: đề có đáp án, làm xong chấm điểm ngay. Vào thử nhé!", url: "https://kienhoctoan.vn/?nguon=ban-be" });
  async function installApp() {
    if (installEvt) {
      const ev = installEvt; installEvt = null; ev.prompt();
      const r = await ev.userChoice.catch(() => null);
      if (r && r.outcome === "accepted") { store.set("kt_installed", 1); KT.toast("Đã cài Kiến Học Toán lên máy 🎉", "ok"); renderHome(); }
      return;
    }
    const steps = isIOS()
      ? ["Mở kienhoctoan.vn bằng Safari.", "Bấm nút Chia sẻ (ô vuông có mũi tên lên) ở cạnh dưới màn hình.", "Kéo xuống, chọn “Thêm vào MH chính”, rồi bấm Thêm."]
      : ["Mở kienhoctoan.vn bằng Chrome.", "Bấm nút ⋮ (ba chấm) ở góc trên bên phải.", "Chọn “Thêm vào màn hình chính” hoặc “Cài đặt ứng dụng”, rồi bấm Cài đặt."];
    const close = KT.modal([h("h3", {}, "Cài Kiến Học Toán lên điện thoại"), h("p", { class: "sub" }, "Biểu tượng nằm ngay trên màn hình, mở một chạm như ứng dụng, không cần gõ tìm web."),
      h("ol", { class: "inst-ol" }, steps.map((x) => h("li", {}, x))),
      h("div", { class: "acts" }, h("button", { type: "button", class: "btn acc", onclick: () => { store.set("kt_inst_hide", Date.now()); close(); } }, "Đã hiểu"))]);
  }
  // nhắc nhẹ sau vài lần mở: cài lên máy + mời bạn (ẩn 14 ngày nếu em bấm "Để sau")
  function growthNote() {
    try {
      if (!sessionStorage.getItem("kt_open_counted")) { sessionStorage.setItem("kt_open_counted", "1"); store.set("kt_opens", (store.get("kt_opens", 0) || 0) + 1); }
    } catch { /* bỏ qua nếu trình duyệt chặn sessionStorage */ }
    const hideAt = store.get("kt_grow_hide", 0);
    if ((store.get("kt_opens", 0) || 0) < 3 || (hideAt && Date.now() - hideAt < 14 * 864e5)) return null;
    const canInstall = !isStandalone() && !store.get("kt_installed", 0);
    const el = h("div", { class: "grow-note" },
      h("span", { class: "grow-ic", "aria-hidden": "true" }, canInstall ? "📲" : "🤝"),
      h("div", {}, h("b", {}, canInstall ? "Cài Kiến Học Toán lên điện thoại" : "Học cùng bạn sẽ vui hơn"),
        h("small", {}, canInstall ? "Mở một chạm như ứng dụng, không cần tìm web mỗi lần học." : "Gửi link cho bạn cùng lớp để cùng làm nhiệm vụ mỗi ngày.")),
      h("div", { class: "grow-acts" },
        canInstall ? h("button", { type: "button", class: "btn sm acc", onclick: installApp }, "Cài ngay") : null,
        h("button", { type: "button", class: "btn sm" + (canInstall ? "" : " acc"), onclick: inviteFriends }, "Mời bạn"),
        h("button", { type: "button", class: "btn sm ghost", onclick: () => { store.set("kt_grow_hide", Date.now()); el.remove(); } }, "Để sau")));
    return el;
  }

  /* ----- Quả cầu nhiệm vụ: việc thầy giao trước, rồi nhiệm vụ hôm nay, sổ câu sai, rồi kế hoạch tuần do hệ thống tự đề xuất ----- */
  const GC = { asg: ["Thầy giao", "📘", "#4f46e5"], rem: ["Bắt buộc", "🔥", "#b45309"], essay: ["Thầy giao", "✍", "#4f46e5"], doing: ["Đang làm dở", "↻", "#0369a1"],
    mis: ["Nhiệm vụ hôm nay", "★", "#5b3fd0"], rev: ["Sổ câu sai", "📌", "#e11d48"], weak: ["Kế hoạch tuần", "⚡", "#c2410c"], next: ["Kế hoạch tuần", "📗", "#0f766e"],
    wk: ["Kế hoạch tuần", "🏁", "#2563eb"] };
  const WHY = { asg: "Thầy giao cho lớp, có hạn nộp. Việc thầy giao luôn đứng đầu.", essay: "Bài tự luận thầy giao, nộp ảnh bài làm trước hạn.", doing: "Bài em đang làm dở, đồng hồ vẫn chạy.",
    mis: "Khoảng 15 phút: câu em từng sai, bài em đang yếu và vài câu khó hơn một chút.", rev: "Ôn lại đúng lúc sắp quên giúp nhớ lâu, không mất điểm lặp lại." };
  const WDS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const monday = (d) => { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t; };
  const lessonsShort = (keys) => {
    const by = {};
    (keys || []).forEach((k) => { const L = LESSON[k]; if (L) (by[L.g] = by[L.g] || []).push("Bài " + L.l); });
    return Object.entries(by).map(([g, ls]) => "Lớp " + g + ": " + ls.join(" & ")).join(" · ");
  };
  // các bài của học kì đang học (theo tháng), để chọn "bài học tiếp"
  function termLessons(g) {
    const T = (CUR[g] && CUR[g].terms) || {}, m = new Date().getMonth() + 1;
    const r = m >= 8 || m === 1 ? (m >= 8 && m <= 10 ? T.GK1 || T.HK1 : T.HK1) : (m <= 3 ? T.GK2 || T.HK2 : T.HK2);
    return r ? KT.lessonsInRange(g, r[0], r[1]) : KT.lessonsOf(g);
  }
  /* Kế hoạch tuần (thứ Hai → Chủ nhật), lập một lần đầu tuần cho khoá đang học, lưu trên máy:
     mỗi ngày T2–T7 có 1 bài củng cố (bài yếu nhất chưa ôn) + 1 bài học tiếp trong học kì; Chủ nhật là bài kiểm tra tuần. */
  function weekPlan(c) {
    if (!c || !c.grade || !CUR[c.grade] || !sess) return null;
    const g = c.grade, mon = monday(new Date()), key = "kt_plan_" + sess.code + "_" + c.id + "_" + ymd(mon);
    const old = store.get(key, null);
    if (old && old.v === 1) return old;
    const agg = Object.fromEntries(KT.aggMastery(home.mastery, g).lessons.map((x) => [x.key, x]));
    const ok = (k) => { const x = countsFor([k]); return x.MC + x.TF + x.SA >= 5; };
    const all = KT.lessonsOf(g).filter(ok), term = termLessons(g).filter(ok);
    const weak = all.filter((k) => agg[k] && agg[k].w >= 2 && agg[k].m < 0.6).sort((a, b) => agg[a].m - agg[b].m);
    const mid = all.filter((k) => agg[k] && agg[k].w >= 2 && agg[k].m >= 0.6 && agg[k].m < 0.8).sort((a, b) => agg[a].m - agg[b].m);
    const fix = weak.concat(mid);
    const fresh = term.filter((k) => !agg[k] || agg[k].w < 2);
    const nxt = fresh.length ? fresh : term.filter((k) => !fix.includes(k));
    const today = (new Date().getDay() + 6) % 7, days = [], used = [];
    let a = 0, b = 0;
    for (let d = 0; d < 7; d++) {
      const date = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + d), tasks = [];
      if (d >= today) {
        if (d < 6) {
          if (fix.length) { const k = fix[a++ % fix.length]; tasks.push({ id: ymd(date) + "-f", type: "weak", keys: [k] }); used.push(k); }
          if (nxt.length) { const k = nxt[b++ % nxt.length]; tasks.push({ id: ymd(date) + "-n", type: "next", keys: [k] }); used.push(k); }
        } else {
          const ks = [...new Set(used)].slice(0, 8);
          if (ks.length) tasks.push({ id: ymd(date) + "-w", type: "wk", keys: ks });
        }
      }
      days.push({ date: ymd(date), tasks });
    }
    const P = { v: 1, course: c.id, g, start: ymd(mon), made: ymd(new Date()), days };
    store.set(key, P);
    return P;
  }
  // việc trong kế hoạch: bắt đầu từ quả cầu thì ghi giờ; có bài nộp sau giờ đó (cùng ngày) là xong
  const PKEY = () => "kt_plan_mark_" + (sess ? sess.code : "");
  function planMarks() {
    const M = store.get(PKEY(), {}), hist = home.history || [];
    let ch = false;
    for (const [id, m] of Object.entries(M)) {
      if (m.done) continue;
      if (hist.some((r) => new Date(r.submitted_at).getTime() > m.at && ymd(new Date(r.submitted_at)) === ymd(new Date(m.at)))) { m.done = ymd(new Date()); ch = true; }
    }
    if (ch) store.set(PKEY(), M);
    return M;
  }
  function planTask(t, g) {
    const keys = t.keys, vs = KT.videosFor(vids || [], keys), L = LESSON[keys[0]];
    const mark = () => { const M = store.get(PKEY(), {}); M[t.id] = { at: Date.now() + clockSkew }; store.set(PKEY(), M); };
    const agg = Object.fromEntries(KT.aggMastery(home.mastery, g).lessons.map((x) => [x.key, x]));
    if (t.type === "weak") return { k: "weak", id: t.id, t: "Củng cố Bài " + L.l + ": " + L.name, short: "Củng cố Bài " + L.l, s: agg[keys[0]] ? "Em đang đúng " + pct(agg[keys[0]].m) + "% ở bài này." : "", plan: true,
      cta: "Luyện cải thiện", go: () => { mark(); setup(improveBp(keys, { kind: "Kế hoạch tuần" })); }, video: vs.length ? () => KT.videoModal(vs, "Video " + L.name) : null, videoN: vs.length,
      why: "Hệ thống chọn bài em làm sai nhiều nhất để củng cố trước khi học sang bài mới." };
    if (t.type === "next") return { k: "next", id: t.id, t: "Học bài " + L.l + ": " + L.name, short: "Học Bài " + L.l, s: (vs.length ? "Xem video rồi " : "") + "làm bài kiểm tra ngắn của bài này.", plan: true,
      cta: "Làm bài", go: () => { mark(); setup(KT.blueprint.lesson(L.g, L.l)); }, video: vs.length ? () => KT.videoModal(vs, "Video " + L.name) : null, videoN: vs.length,
      why: "Bài trong học kì này em chưa luyện. Mỗi ngày học thêm một bài để không bị dồn trước kì kiểm tra." };
    return { k: "wk", id: t.id, t: "Kiểm tra tuần: " + lessonsShort(keys), short: "Kiểm tra tuần", s: "Ôn lại các bài của tuần này trong 30 phút.", plan: true, cta: "Làm bài",
      go: () => { mark(); setup({ kind: "Kiểm tra tuần", grade: g, title: "Kiểm tra cuối tuần · Toán " + g, lessons: keys, counts: { MC: 10, TF: 2, SA: 3 }, minutes: 30 }); },
      why: "Cuối tuần kiểm tra lại để biết bài nào đã vững, bài nào tuần sau cần củng cố tiếp." };
  }
  function globeItems(c) {
    const out = [];
    const add = (k, o) => { const [cat, icon, color] = GC[k] || GC.weak; out.push(Object.assign({ k, cat, icon, color }, o)); };
    // 1. việc thầy cô giao (bài kiểm tra, tự luận) — luôn đứng đầu
    const todo = todoItems();
    todo.filter((it) => it.k === "asg" || it.k === "essay").forEach((it) => add(it.k, { t: it.t.replace(/^Bài thầy giao: /, ""), short: it.k === "essay" ? "Tự luận thầy giao" : null, s: it.s, cta: it.cta, go: it.go, teacher: true, why: WHY[it.k] }));
    // 2. bài bổ sung bắt buộc (sau bài kiểm tra của thầy)
    (home.remedials || []).forEach((r) => {
      const vs = KT.videosFor(vids || [], r.lessons || []);
      add("rem", { t: "Củng cố " + (lessonsShort(r.lessons) || "bài em còn yếu"), short: "Bài bổ sung", teacher: true,
        s: (r.detail && r.detail.length ? r.detail : (r.lessons || []).map((k) => ({ key: k }))).map((d) => (LESSON[d.key] ? LESSON[d.key].name : d.key) + (d.m != null ? " (" + pct(d.m) + "%)" : "")).join(" · "),
        src: "Từ bài: " + (r.src_title || "") + (r.src_score != null ? " · " + fmt(r.src_score) + " điểm" : ""),
        cta: r.doing ? "Làm tiếp" : "Làm bài bổ sung", go: () => startRemedial(r.id), video: vs.length ? () => KT.videoModal(vs, "Video ôn trước khi làm bài bổ sung") : null, videoN: vs.length,
        why: "Bài kiểm tra thầy giao em chưa vững các bài này. Làm xong bài bổ sung mới làm lại được bài kiểm tra." });
    });
    // 3. bài đang dở, nhiệm vụ hôm nay, sổ câu sai đến hạn
    todo.filter((it) => ["doing", "mis", "rev"].includes(it.k)).forEach((it) => add(it.k, { t: it.t, short: it.k === "rev" ? "Ôn câu sai" : it.k === "mis" ? "Nhiệm vụ 15 phút" : null, s: it.s, cta: it.cta, go: it.go, why: WHY[it.k] }));
    // 4. kế hoạch tuần của hôm nay (chưa xong)
    const P = weekPlan(c), M = planMarks(), td = ymd(new Date());
    const day = P && P.days.find((d) => d.date === td);
    if (day) day.tasks.filter((t) => !(M[t.id] && M[t.id].done)).forEach((t) => { const x = planTask(t, P.g); add(x.k, x); });
    return out;
  }
  // số việc đã xong hôm nay: việc trong kế hoạch tuần + nhiệm vụ hôm nay
  function doneTodayCount() {
    const td = ymd(new Date()), M = store.get(PKEY(), {}), ms = home.mission;
    return Object.values(M).filter((m) => m.done === td).length + (ms && ms.status === "done" ? 1 : 0);
  }
  function weekRoadmap(P) {
    if (!P) return h("p", { class: "wk-note" }, "Em chọn một khoá Toán theo lớp để hệ thống lập kế hoạch tuần.");
    const M = store.get(PKEY(), {}), td = ymd(new Date());
    const doneN = P.days.reduce((s, d) => s + d.tasks.filter((t) => M[t.id] && M[t.id].done).length, 0), all = P.days.reduce((s, d) => s + d.tasks.length, 0);
    return h("div", {},
      h("div", { class: "wk-h" }, h("b", {}, "Kế hoạch tuần · Toán " + P.g), h("span", {}, "Đã xong " + doneN + "/" + all + " việc")),
      h("ol", { class: "wk-days" }, P.days.map((d, i) => {
        const dt = new Date(d.date + "T00:00:00"), past = d.date < td, isToday = d.date === td;
        return h("li", { class: "wk-day" + (isToday ? " today" : "") + (past ? " past" : "") },
          h("div", { class: "wk-dn" }, WDS[i], h("small", {}, dt.getDate() + "/" + (dt.getMonth() + 1) + (isToday ? " · hôm nay" : ""))),
          d.tasks.length ? h("ul", { class: "wk-ts" }, d.tasks.map((t) => {
            const x = planTask(t, P.g), dn = M[t.id] && M[t.id].done;
            return h("li", { class: "wk-t" + (dn ? " done" : past ? " miss" : "") }, dn ? "✓ " : "", x.short + " · " + (LESSON[t.keys[0]] ? LESSON[t.keys[0]].name : ""));
          })) : h("span", { class: "wk-note" }, past ? "—" : "Nghỉ / ôn tự do"));
      })),
      h("p", { class: "wk-note" }, "Kế hoạch tự lập vào thứ Hai từ kết quả các bài em đã làm. Việc thầy cô giao luôn được xếp trước kế hoạch."));
  }
  function taskGlobe(st, mine, c) {
    const items = globeItems(c);
    // việc vừa xong kể từ lần mở trước -> chúc mừng ngắn
    try {
      const prev = JSON.parse(sessionStorage.getItem("kt_globe_prev") || "[]"), now = items.map((x) => x.id || x.t);
      const gone = prev.filter((p) => !now.includes(p.id));
      if (gone.length) setTimeout(() => KT.toast("Đã xong: " + gone.map((g) => g.t).join(", ") + " ✓", "ok"), 600);
      sessionStorage.setItem("kt_globe_prev", JSON.stringify(items.map((x) => ({ id: x.id || x.t, t: x.short || x.t }))));
    } catch { /* trình duyệt chặn sessionStorage thì bỏ qua lời chúc */ }
    const P = weekPlan(c);
    const tmr = ymd(new Date(Date.now() + 864e5)), td = P && P.days.find((d) => d.date === tmr);
    return KT.taskGlobe({
      greet: greet(), name: firstName(), items, doneToday: doneTodayCount(),
      sub: (st.class ? "Lớp " + st.class + " · " : "") + mine.length + " khoá học",
      streak: home.streak || 0, credits: credit ? credit.credits : null, onCredits: creditModal,
      tomorrow: td ? td.tasks.map((t) => planTask(t, P.g).short) : null,
      extra: { label: "Muốn học thêm? Vào kho đề", go: () => go("learn") },
      roadmap: weekRoadmap(P),
      dock: [window.KHCalc && (!c || !c.grade || c.grade >= 6) ? { label: "🧮 fx-580", go: () => window.KHCalc.open() } : null,
        { label: "📤 Mời bạn", go: inviteFriends },
        !isStandalone() && !store.get("kt_installed", 0) ? { label: "📲 Cài lên điện thoại", go: installApp } : null].filter(Boolean),
    });
  }
  function viewHome(w) {
    w.classList.add("lms");
    const st = home.student, mine = myCourses(), c = activeCourse();

    // 1–2. Quả cầu nhiệm vụ: chào + tiến độ hôm nay + mọi việc cần làm xếp theo ưu tiên (assets/task-globe.js)
    if (KT.taskGlobe) w.append(taskGlobe(st, mine, c));
    // lời chào: quả cầu nhiệm vụ đã có lời chào ở thanh trên, chỉ thêm tiêu đề riêng khi không có quả cầu
    const gn = growthNote(); if (gn) w.append(gn);
    else if (!KT.taskGlobe) w.append(h("header", { class: "lms-top" }, h("div", { class: "lms-top-l" }, h("h1", {}, greet() + " ", h("em", {}, firstName())))));
    w.append(liveSlot(liveProm));

    // 3. Thanh chuyển nhanh giữa CÁC KHOÁ EM ĐÃ ĐĂNG KÝ
    w.append(enrolledSwitcher("home"));

    if (!c) {
      w.append(h("div", { class: "empty-state" },
        h("h3", {}, "Em chưa chọn khoá học nào"),
        h("p", {}, "Hãy chọn 1 hoặc nhiều khoá học để hệ thống đề xuất đúng bài giảng, bài tập và đề thi cho em."),
        h("button", { class: "btn acc", onclick: coursePickerModal }, "Chọn khoá học ngay")));
      return;
    }

    // 4. Banner tập trung của khoá đang chọn
    const gbk = c.grade ? nbGradeBook(c.grade) : null;
    const heroActs = [
      h("button", { type: "button", class: "btn acc", onclick: () => go("learn") }, "Vào kho đề của khoá →"),
      gbk ? h("button", { type: "button", class: "btn ghost", onclick: () => openNote(null, null, gbk.id) }, "📗 Sổ tay Toán " + c.grade) : null,
      c.id === "LT_CASIO" && window.KHCalc ? h("button", { type: "button", class: "btn ghost", onclick: () => window.KHCalc.open() }, "🧮 Mở máy tính fx-580") : null,
      c.id === "TOAN_8" ? h("a", { class: "btn ghost", href: "/ai-geolab" }, "📐 Phòng thí nghiệm AI-GeoLab") : null,
      (c.grade && c.grade <= 5) || c.id === "LT_TS6" ? h("a", { class: "btn ghost", href: "/tien-ich/tao-phieu-ren-chu" }, "✍️ Tạo phiếu rèn chữ PDF") : null,
    ].filter(Boolean);

    w.append(h("section", { class: "cl-hero ac-" + (c.accent || "purple") },
      h("div", { class: "cl-hero-l" },
        h("span", { class: "cl-badge" }, KT.courses.iconOf(c) + " " + (c.badge || c.level_group || "Khoá học")),
        h("h2", {}, c.title),
        h("p", {}, c.description || "Lộ trình bài giảng, bài tập trọng tâm và đề thi được tuyển chọn riêng cho khoá học này.")),
      h("div", { class: "cl-hero-a" }, heroActs)));

    // 5. Bài giảng / Lộ trình chương của khoá
    const modSec = courseModulesSection(c);
    if (modSec) w.append(modSec);

    // 6. Bài tập trọng tâm đề xuất cho khoá
    w.append(h("section", { class: "crs-sec" },
      secHead("Bài tập đề xuất · " + (c.short_title || c.title), "Tự tạo đề luyện đúng trọng tâm khoá học em đang theo."),
      coursePracticeCards(c, true)));

    // 7. Đề thi tiêu biểu của khoá
    w.append(coursePaperSection(c, true));
  }
  // số câu đã làm mỗi ngày (từ các bài đã nộp)
  function activity(n) {
    const t = new Date(), days = [];
    for (let i = n - 1; i >= 0; i--) { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - i); days.push({ d, k: d.toDateString(), q: 0, b: 0 }); }
    const by = Object.fromEntries(days.map((x) => [x.k, x]));
    (home.history || []).forEach((r) => { const x = by[new Date(r.submitted_at).toDateString()]; if (x) { x.q += +r.n || 0; x.b++; } });
    const WD2 = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    return { total: days.reduce((s, x) => s + x.q, 0), nb: days.reduce((s, x) => s + x.b, 0),
      pts: days.map((x) => ({ lab: n <= 7 ? WD2[x.d.getDay()] : x.d.getDate() + "/" + (x.d.getMonth() + 1), v: x.q,
        tip: x.d.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit" }) + "<br><b>" + x.q + " câu</b>, " + x.b + " bài" })) };
  }
  // biểu đồ đường cong mượt, tô chuyển màu, vẽ dần khi hiện
  function smoothChart(pts) {
    const W = 640, H = 240, L = 36, Rr = 14, T = 16, Bb = 30, n = pts.length;
    const mx = Math.max(4, ...pts.map((p) => p.v)), step = Math.ceil(mx / 4), top = step * 4;
    const x = (i) => L + (W - L - Rr) * (n <= 1 ? 0.5 : i / (n - 1)), y = (v) => T + (H - T - Bb) * (1 - v / top);
    const P = pts.map((p, i) => [x(i), y(p.v)]);
    let d = "M" + P[0][0].toFixed(1) + "," + P[0][1].toFixed(1);
    for (let i = 0; i < P.length - 1; i++) {   // Catmull–Rom → Bézier, kẹp để không vượt dưới trục
      const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(y(0), p1[1] + (p2[1] - p0[1]) / 6)], c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(y(0), p2[1] - (p3[1] - p1[1]) / 6)];
      d += "C" + c1.map((v) => v.toFixed(1)).join(",") + " " + c2.map((v) => v.toFixed(1)).join(",") + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
    }
    let g = "";
    for (let v = 0; v <= top; v += step) g += '<line class="gl" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ax" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + "</text>";
    const every = n > 10 ? Math.ceil(n / 8) : 1;
    pts.forEach((p, i) => { if (i % every === 0 || i === n - 1) g += '<text class="ax" x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + KT.esc(p.lab) + "</text>"; });
    let hits = "";
    pts.forEach((p, i) => { hits += '<g class="hit" data-tip="' + KT.esc(p.tip).replace(/&lt;(\/?b|br)&gt;/g, "<$1>") + '"><rect x="' + (x(i) - (W - L) / n / 2) + '" y="' + T + '" width="' + ((W - L) / n) + '" height="' + (H - T - Bb) + '" fill="transparent"/><line class="xh" x1="' + x(i) + '" x2="' + x(i) + '" y1="' + y(p.v) + '" y2="' + y(0) + '"/>'
      + (p.v ? '<circle class="dot" cx="' + x(i) + '" cy="' + y(p.v) + '" r="4.5"/>' : "") + "</g>"; });
    const el = h("div", { class: "schart", html: '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Số câu em làm mỗi ngày"><defs>'
      + '<linearGradient id="scL" x1="0" x2="1"><stop offset="0" stop-color="#4527a0"/><stop offset=".55" stop-color="#8b4fe0"/><stop offset="1" stop-color="#e44fb4"/></linearGradient>'
      + '<linearGradient id="scA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b4fe0" stop-opacity=".28"/><stop offset="1" stop-color="#8b4fe0" stop-opacity="0"/></linearGradient></defs>'
      + g + '<path class="sc-area" d="' + d + "L" + x(n - 1) + "," + y(0) + "L" + x(0) + "," + y(0) + 'Z" fill="url(#scA)"/><path class="sc-ln" d="' + d + '" stroke="url(#scL)" pathLength="1"/>' + hits + "</svg>" });
    return KT.tipify(el);
  }
  // tiến độ từng chương: gom mức nắm vững các bài theo chương, chương làm nhiều gần đây đứng trước
  function chapterProgress() {
    const agg = KT.aggMastery(home.mastery), M = {};
    agg.lessons.forEach((x) => { const L = LESSON[x.key]; if (!L) return; const k = L.g + "-" + L.c; const o = (M[k] = M[k] || { g: L.g, c: L.c, name: L.cname, m: 0, w: 0, nl: 0 }); o.m += x.m * x.w; o.w += x.w; o.nl++; });
    const recent = {}; (home.history || []).forEach((r, i) => { if (r.grade) recent[r.grade] = Math.max(recent[r.grade] || 0, 60 - i); });
    return Object.values(M).map((o) => Object.assign(o, { m: o.w ? o.m / o.w : 0 })).sort((a, b) => ((recent[b.g] || 0) - (recent[a.g] || 0)) || b.w - a.w);
  }
  // các việc cần làm (dùng cho thẻ nhiệm vụ và chuông thông báo), tính từ dữ liệu thật
  /* học phí: học sinh chỉ xem trạng thái */
  const FEE_ST = { paid: "Đã đóng", partial: "Đóng thiếu", late: "Quá hạn", unpaid: "Chưa đóng", free: "Được miễn", nofee: "Chưa có" };
  const vnd = (n) => KT.num(n || 0) + " đ";
  const mLabel = (m) => { const d = new Date(m + "T00:00:00"); return "Tháng " + (d.getMonth() + 1) + "/" + d.getFullYear(); };
  const dLabel = (m) => { const d = new Date(m + "T00:00:00"); return d.getDate() + "/" + (d.getMonth() + 1); };
  const feeOwed = () => fees.filter((f) => ["late", "partial", "unpaid"].includes(f.status));
  /* điểm làm bài: mỗi bài tự luyện hoặc đề có sẵn dùng 1 điểm, thầy cô cấp thêm */
  const creditLine = () => !credit ? "" : credit.credits > 0 ? " Bài này dùng <b>1 điểm làm bài</b> (em còn " + credit.credits + " điểm)." : "";
  const noCredit = () => credit && credit.credits <= 0;
  const shopCtx = () => ({ rpc, fail, onChange: () => afterStart() });
  function creditOut(need) {
    const cl = KT.modal([h("div", { class: "cr-out" }, h("h3", {}, need > 1 ? "Đề đặc biệt cần " + need + " điểm làm bài" : "Em đã dùng hết điểm làm bài"),
      h("p", {}, (need > 1 ? "Em đang có " + (credit ? credit.credits : 0) + " điểm. " : "Mỗi bài tự luyện hoặc đề có sẵn cần 1 điểm. ") + "Em nạp thêm điểm, hoặc mỗi ngày nộp ít nhất 1 bài để được tặng điểm."),
      h("p", { class: "sub" }, "Bài thầy cô giao, Ôn câu sai, Nhiệm vụ hôm nay và Bài bổ sung vẫn làm bình thường, không cần điểm.")),
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => cl() }, "Để sau"), KT.shop ? h("button", { class: "btn acc", onclick: () => { cl(); KT.shop.topup(shopCtx()); } }, "Nạp thêm điểm") : null)]);
  }
  const afterStart = () => { rpc("my_credits").then((c) => (credit = c)).catch(() => { }); };
  function creditBar() {
    if (!credit) return null;
    const n = credit.credits;
    return h("div", { class: "cr-bar" + (n <= 0 ? " out" : n <= 2 ? " low" : "") },
      h("div", { class: "cr-n" }, h("b", {}, String(n)), h("span", {}, "điểm làm bài")),
      h("p", {}, n <= 0 ? "Em đã dùng hết điểm. Em nhờ thầy cô cấp thêm để làm tiếp bài tự luyện và đề có sẵn. Bài thầy cô giao vẫn làm bình thường."
        : "Mỗi lần bắt đầu một bài tự luyện hoặc một đề có sẵn dùng 1 điểm (đề đặc biệt: lần đầu dùng nhiều hơn). Mỗi ngày nộp ít nhất 1 bài được tặng điểm. Bài thầy cô giao không mất điểm."),
      h("span", { class: "cr-acts" }, KT.shop ? h("button", { class: "btn sm acc", onclick: () => KT.shop.topup(shopCtx()) }, "Nạp điểm") : null,
        h("button", { class: "btn ghost sm", onclick: creditModal }, "Lịch sử")));
  }
  function creditModal() {
    const log = (credit && credit.log) || [];
    KT.modal(h("div", { class: "cr-hist" }, h("h3", {}, "Điểm làm bài của em: " + (credit ? credit.credits : 0)),
      log.length ? h("ul", { class: "cr-list" }, log.map((l) => h("li", {},
        h("span", { class: "cr-d " + (l.d > 0 ? "up" : "dn") }, (l.d > 0 ? "+" : "") + l.d),
        h("div", {}, h("b", {}, l.d > 0 ? (l.reason || "Thầy cô cấp thêm") : l.reason || "Bài tự luyện"), h("small", {}, KT.dt(l.at) + ", còn " + l.bal + " điểm")))))
        : h("p", { class: "sub" }, "Chưa có thay đổi nào."),
      h("p", { class: "sub" }, "Mỗi bài tự luyện hoặc đề có sẵn dùng 1 điểm; đề đặc biệt lần đầu dùng nhiều hơn. Có thêm điểm khi học mỗi ngày, khi nạp điểm hoặc thầy cô cấp."),
      KT.shop ? h("div", { class: "acts" }, h("button", { class: "btn acc", onclick: () => KT.shop.topup(shopCtx()) }, "Nạp thêm điểm")) : null));
  }
  function feeModal() {
    KT.modal(h("div", { class: "fee-st" }, h("h3", {}, "Học phí của em"),
      fees.length ? h("ul", { class: "fee-list" }, fees.map((f) => h("li", {},
        h("div", {}, h("b", {}, mLabel(f.month)), h("small", {}, f.status === "free" ? "Em được miễn học phí tháng này" : f.status === "nofee" ? "Thầy cô chưa đặt học phí" :
          vnd(f.amount) + (f.paid && f.paid < f.amount ? ", đã đóng " + vnd(f.paid) : "") + (["unpaid", "late", "partial"].includes(f.status) ? ", hạn " + dLabel(f.due) : ""))),
        h("span", { class: "fee-badge fs-" + f.status }, FEE_ST[f.status] || f.status))))
        : h("p", { class: "sub" }, "Chưa có thông tin học phí."),
      h("p", { class: "sub" }, "Thông tin do thầy cô cập nhật sau khi nhận học phí. Nếu em thấy chưa đúng, em báo lại thầy cô nhé.")));
  }
  function todoItems() {
    const now = Date.now() + clockSkew, items = [];
    (home.remedials || []).forEach((r) => items.push({ k: "rem", pri: 0, t: "Làm bài bổ sung bắt buộc", s: remNames(r).join("; "), go: () => startRemedial(r.id), cta: r.doing ? "Làm tiếp" : "Làm ngay", st: "Bắt buộc", xp: "KN theo số câu đúng" }));
    (home.assignments || []).forEach((a) => {
      const op = new Date(a.opens_at).getTime(), cl = new Date(a.closes_at).getTime();
      if (a.remedial || now < op || now > cl) return;
      if (!a.doing && a.done > 0) return;
      const urgent = cl - now < 864e5;
      items.push({ k: "asg", pri: urgent ? 1 : 2, urgent, t: (a.doing ? "Làm tiếp bài: " : "Bài thầy giao: ") + a.title, s: a.n_q + " câu, " + a.minutes + " phút. Hạn nộp " + KT.dt(a.closes_at),
        go: () => openAssignment(a), cta: a.doing ? "Làm tiếp" : "Làm bài", st: a.doing ? "Đang làm" : urgent ? "Sắp hết hạn" : "Chưa làm", xp: "KN theo số câu đúng" });
    });
    if (KT.essay) items.push(...KT.essay.todo(essays, essayCtx()));
    (home.doing || []).forEach((d) => items.push({ k: "doing", pri: 2, t: "Làm tiếp: " + d.title, s: "Hết giờ lúc " + KT.dt(d.ends_at), go: () => viewAttempt(d.id), cta: "Làm tiếp", st: "Đang làm", xp: "KN theo số câu đúng" }));
    const ms = home.mission;
    if (!ms || ms.status === "doing") items.push({ k: "mis", pri: 3, t: "Nhiệm vụ hôm nay", s: ms ? "Em đang làm dở, hết giờ lúc " + hm(ms.ends_at) + "." : "Khoảng 12 câu trong 15 phút: câu em từng sai, bài em đang yếu và 2 câu khó hơn một chút.",
      go: startMission, cta: ms ? "Làm tiếp" : "Bắt đầu", st: ms ? "Đang làm" : "Chưa bắt đầu", xp: "+30 KN thưởng khi xong" });
    const due = (home.review || {}).due || 0;
    if (due) items.push({ k: "rev", pri: 4, t: "Ôn lại " + Math.min(due, 10) + " câu từng làm sai", s: due + " câu trong sổ câu sai đã đến hạn ôn.", go: startReview, cta: "Ôn ngay", st: "Đến hạn", xp: "+5 KN mỗi câu ôn đúng" });
    const owed = feeOwed().filter((f) => f.status !== "unpaid" || new Date(f.due + "T23:59:59").getTime() - now < 3 * 864e5);
    if (owed.length) {
      const f = owed[owed.length - 1], late = owed.some((x) => x.status === "late");
      items.push({ k: "fee", pri: late ? 1 : 5, urgent: late, t: "Học phí " + mLabel(f.month).toLowerCase() + (owed.length > 1 ? " và " + (owed.length - 1) + " tháng khác" : ""),
        s: late ? "Đã quá hạn đóng. Em nhắc bố mẹ đóng học phí giúp thầy cô nhé." : "Sắp đến hạn đóng (" + dLabel(f.due) + "). Em nhắc bố mẹ giúp thầy cô nhé.",
        go: feeModal, cta: "Xem học phí", st: late ? "Quá hạn" : FEE_ST[f.status], xp: "" });
    }
    return items.sort((a, b) => a.pri - b.pri);
  }
  const MIC = { rem: "!", asg: "✎", doing: "↻", mis: "★", rev: "⟲", live: "●", fee: "₫", essay: "✍" };
  function missionGrid(items) {
    const grid = h("div", { class: "mgrid" });
    const card = (it, done) => h("article", { class: "mcard m-" + it.k + (done ? " done" : "") + (it.urgent ? " urgent" : "") },
      h("div", { class: "mc-top" }, h("span", { class: "mc-ic", "aria-hidden": "true" }, MIC[it.k] || "•"), h("span", { class: "mc-st" }, done ? "Đã hoàn thành" : it.st)),
      h("h3", {}, it.t), h("p", {}, it.s),
      it.prog != null ? h("div", { class: "mc-prog", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(it.prog * 100)) }, h("i", { style: "--w:" + Math.round(it.prog * 100) + "%" })) : null,
      h("div", { class: "mc-foot" }, it.xp ? h("span", { class: "mc-xp" }, it.xp) : h("span", {}),
        done ? h("span", { class: "mc-end" }, h("span", { class: "mc-done" }, svg("check"), "Xong"), it.go ? h("button", { class: "btn ghost sm", onclick: it.go }, "Xem kết quả") : null)
          : h("button", { class: "btn sm" + (it.pri <= 1 ? " acc" : ""), onclick: it.go }, it.cta)));
    items.forEach((it) => grid.append(card(it)));
    const ms = home.mission, rv = home.review || {};
    if (ms && ms.status === "done") grid.append(card({ k: "mis", t: "Nhiệm vụ hôm nay", s: "Hoàn thành với " + fmt(ms.score) + " điểm. Hẹn em ngày mai để giữ chuỗi " + (home.streak || 0) + " ngày học.", xp: "Đã nhận thưởng", prog: 1,
      go: () => viewAttempt(ms.id) }, true));
    if (!rv.due && (rv.total || rv.mastered)) grid.append(card({ k: "rev", t: "Ôn câu sai", s: "Chưa có câu nào đến hạn. Lần ôn tiếp theo: " + (rv.next ? hm(rv.next) : "–") + ".", xp: "Đã thuộc " + (rv.mastered || 0) + " câu",
      prog: (rv.mastered || 0) / Math.max(1, (rv.total || 0) + (rv.mastered || 0)) }, true));
    if (!grid.children.length) grid.append(h("div", { class: "empty-state" }, h("h3", {}, "Hôm nay chưa có việc nào"), h("p", {}, "Chọn một đề trong mục Học tập để bắt đầu."), linkBtn("Vào Học tập", "learn")));
    (liveProm || Promise.resolve([])).then((ls) => (ls || []).filter((x) => x.status === "live").forEach((x) =>
      grid.prepend(card({ k: "live", pri: -1, t: "Đang dạy live: " + x.title, s: "Lớp đã bắt đầu, vào ngay để không lỡ bài.", go: () => renderLive(x.id), cta: "Vào lớp", st: "Đang diễn ra", xp: "Có điểm danh" }))));
    return grid;
  }
  // số liệu tóm tắt từ bài đã làm (không có dữ liệu thì hiện gạch ngang)
  function learnStats() {
    const hist = home.history || [];
    let m = 0, wt = 0; (home.mastery || []).forEach((r) => { m += +r.m || 0; wt += +r.w || 0; });
    const last = hist.slice(0, 10).filter((r) => r.score != null);
    return { n: hist.length, capped: hist.length >= 60, acc: wt ? m / wt : null, avg: last.length ? last.reduce((s, r) => s + +r.score, 0) / last.length : null, nq: hist.reduce((s, r) => s + (+r.n || 0), 0) };
  }
  function quickStats() {
    const S = learnStats(), rv = home.review || {};
    const k = (n, l, sub) => h("div", { class: "kpi" }, h("div", { class: "n" }, n), h("div", { class: "l" }, l), sub ? h("div", { class: "kpi-sub" }, sub) : null);
    return h("div", { class: "kpis" },
      k(KT.num(S.n), "bài đã nộp", S.capped ? "tính 60 bài gần nhất" : null),
      k(S.nq ? KT.num(S.nq) : "–", "câu đã làm", S.capped ? "trong 60 bài gần nhất" : null),
      k(S.acc == null ? "–" : KT.pct(S.acc) + "%", "tỉ lệ đúng", "tính trên mọi câu đã làm"),
      k(S.avg == null ? "–" : fmt(S.avg), "điểm trung bình", "10 bài gần nhất"),
      k(KT.num(rv.mastered || 0), "câu sai đã thuộc", rv.due ? rv.due + " câu đến hạn ôn" : null));
  }

  /* ----- Bài kiểm tra ----- */
  function tStatus(a) {
    const now = Date.now() + clockSkew, op = new Date(a.opens_at).getTime(), cl = new Date(a.closes_at).getTime();
    if (a.doing) return "doing";
    if (now < op) return "soon";
    if (now > cl) return a.done ? "closed" : "late";
    if (a.remedial) return "rem";
    if (a.done >= a.max_attempts || a.done > 0) return "done";
    return "todo";
  }
  const TST = { todo: ["Chưa làm", "info"], doing: ["Đang làm", "warn"], done: ["Đã hoàn thành", "ok"], late: ["Quá hạn", "bad"], closed: ["Đã đóng", ""], soon: ["Sắp mở", ""], rem: ["Cần làm bài bổ sung", "warn"] };
  const leftTxt = (ms) => { const hh = Math.floor(ms / 36e5); return hh >= 48 ? "còn " + Math.floor(hh / 24) + " ngày" : hh >= 1 ? "còn " + hh + " giờ" : "còn " + Math.max(1, Math.floor(ms / 6e4)) + " phút"; };
  function testCard(a) {
    const s = tStatus(a), now = Date.now() + clockSkew, op = new Date(a.opens_at).getTime(), cl = new Date(a.closes_at).getTime();
    let btn = null;
    if (s === "doing") btn = h("button", { class: "btn acc", onclick: () => openAssignment(a) }, "Làm tiếp");
    else if (s === "rem") btn = h("button", { class: "btn acc", onclick: () => startRemedial(a.remedial) }, "Làm bài bổ sung");
    else if (s === "todo") btn = h("button", { class: "btn acc", onclick: () => openAssignment(a) }, "Bắt đầu");
    else if (s === "done" && a.done < a.max_attempts && now < cl) btn = h("button", { class: "btn", onclick: () => openAssignment(a) }, "Làm lại");
    const res = a.last_attempt ? h("button", { class: "btn ghost", onclick: () => viewAttempt(a.last_attempt) }, "Xem kết quả") : null;
    const tf = now < op ? 0 : Math.min(1, (now - op) / Math.max(1, cl - op));
    const row = (k, v) => h("div", {}, h("dt", {}, k), h("dd", {}, v));
    return h("article", { class: "tcard st-" + s },
      h("div", { class: "tc-top" }, h("span", { class: "tag" }, a.kind), h("span", { class: "pill " + TST[s][1] }, TST[s][0])),
      h("h3", {}, a.title),
      h("dl", { class: "tc-meta" }, row("Số câu", String(a.n_q)), row("Thời gian", a.minutes + " phút"), row("Hạn nộp", KT.dt(a.closes_at)), row("Lượt làm", a.done + "/" + a.max_attempts)),
      ["todo", "doing", "rem", "done"].includes(s) && now < cl ? h("div", { class: "tc-time" }, h("div", { class: "tc-bar", title: "Thời gian mở bài đã trôi qua" }, h("i", { style: "--w:" + Math.round(tf * 100) + "%" })), h("span", {}, "Hạn nộp " + leftTxt(cl - now)))
        : s === "soon" ? h("div", { class: "tc-time" }, h("span", {}, "Mở lúc " + KT.dt(a.opens_at))) : null,
      a.best != null ? h("p", { class: "tc-score" }, "Điểm cao nhất ", h("b", {}, fmt(a.best))) : null,
      h("div", { class: "tc-act" }, btn, res));
  }
  const testGrid = (list) => h("div", { class: "tgrid" }, list.map(testCard));
  // màn hình bắt buộc: bài được giao chưa làm xong
  function viewMust(w) {
    const list = mustList(), all = home.assignments || [];
    const soon = all.filter((a) => tStatus(a) === "soon");
    const doneOpen = all.filter((a) => tStatus(a) === "done").length, total = list.length + doneOpen;
    const name = String(home.student.name || sess.name || "").trim().split(/\s+/).slice(-1)[0];
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ticks = [];
    const seg = (lab) => { const v = h("b", {}, "00"); return [h("span", { class: "cd-seg" }, v, h("small", {}, lab)), v]; };
    const card = (a, i) => {
      const s = tStatus(a), op = new Date(a.opens_at).getTime(), cl = new Date(a.closes_at).getTime();
      const cta = s === "doing" ? "Làm tiếp bài" : s === "rem" ? "Làm bài bổ sung" : "Bắt đầu làm bài";
      const act = () => (s === "rem" ? startRemedial(a.remedial) : openAssignment(a));
      const [dS, dV] = seg("ngày"), [hS, hV] = seg("giờ"), [mS, mV] = seg("phút"), [sS, sV] = seg("giây");
      const R = 21, C = 2 * Math.PI * R;
      const ring = h("span", { class: "must-ring", "aria-hidden": "true" });
      ring.innerHTML = '<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="21" class="ring-b"/><circle cx="26" cy="26" r="21" class="ring-v" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '"/></svg>';
      const arc = ring.querySelector(".ring-v");
      const pct = h("i", {}, "");
      ring.append(pct);
      const cdBox = h("div", { class: "must-cd", role: "timer", "aria-label": "Thời gian còn lại đến hạn nộp" }, dS, hS, mS, sS);
      ticks.push((now) => {
        const ms = cl - now, left = Math.max(0, ms);
        const d = Math.floor(left / 864e5), hh = Math.floor(left % 864e5 / 36e5), mm = Math.floor(left % 36e5 / 6e4), ss = Math.floor(left % 6e4 / 1e3);
        dS.hidden = d === 0; sS.hidden = d > 0;
        dV.textContent = String(d); hV.textContent = String(hh).padStart(2, "0"); mV.textContent = String(mm).padStart(2, "0");
        if (sV.textContent !== String(ss).padStart(2, "0")) { sV.textContent = String(ss).padStart(2, "0"); if (!reduce) { sV.classList.remove("flip"); void sV.offsetWidth; sV.classList.add("flip"); } }
        const f = Math.min(1, Math.max(0, left / Math.max(1, cl - op)));
        arc.setAttribute("stroke-dashoffset", (C * (1 - f)).toFixed(1));
        pct.textContent = Math.round(f * 100) + "%";
        el.classList.toggle("hot", ms < 864e5); el.classList.toggle("fire", ms < 36e5);
        return ms <= 0;
      });
      const row = (k, v) => h("div", {}, h("dt", {}, k), h("dd", {}, v));
      const el = h("article", { class: "must-card" + (i === 0 ? " first" : "") + " st-" + s, style: "--d:" + (0.18 + i * 0.09) + "s" },
        i === 0 ? h("span", { class: "must-flag" }, "Làm bài này trước") : null,
        h("div", { class: "must-top" }, h("span", { class: "tag" }, a.kind || "Bài kiểm tra"), h("span", { class: "pill " + TST[s][1] }, TST[s][0])),
        h("h3", {}, a.title),
        h("dl", { class: "must-meta" }, row("Số câu", String(a.n_q)), row("Làm trong", a.minutes + " phút"),
          row("Hạn nộp", KT.dt(a.closes_at)), a.max_attempts > 1 ? row("Lượt làm", a.done + "/" + a.max_attempts) : row("Lượt làm", "1 lần")),
        h("div", { class: "must-due" }, ring, h("div", { class: "must-due-r" }, h("span", { class: "must-due-t" }, "Còn lại đến hạn nộp"), cdBox)),
        s === "doing" ? h("p", { class: "must-note" }, "Em đang làm dở bài này, đồng hồ làm bài vẫn đang chạy.") : s === "rem" ? h("p", { class: "must-note" }, "Thầy cô yêu cầu em làm thêm bài bổ sung cho bài này.") : null,
        h("button", { class: "btn acc must-go", onclick: act }, h("span", {}, cta), h("span", { class: "must-arr", "aria-hidden": "true" }, "→")));
      if (!reduce) {     // nghiêng nhẹ theo chuột
        el.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = el.getBoundingClientRect(); el.style.setProperty("--rx", ((e.clientY - r.top) / r.height - 0.5) * -5 + "deg"); el.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 7 + "deg"); });
        el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
      }
      return el;
    };
    const tickAll = () => {
      const now = Date.now() + clockSkew;
      let expired = false;
      ticks.forEach((f) => { if (f(now)) expired = true; });
      if (expired) { clearInterval(mustTimer); setTimeout(() => renderHome("must"), 1500); }
    };
    const GLY = ["π", "∑", "√", "∫", "△", "x²", "∞", "÷", "θ", "%"];
    const float = h("div", { class: "must-float", "aria-hidden": "true" }, GLY.map((g, i) => h("span", { style: "--x:" + ((i * 37) % 100) + "%;--y:" + ((i * 53 + 11) % 90) + "%;--t:" + (14 + (i % 4) * 4) + "s;--dl:" + (-i * 1.7) + "s;--sz:" + (18 + (i % 3) * 10) + "px" }, g)));
    const bar = h("i", {});
    const LOCK = [["learn", "Học tập"], ["book", "Sổ câu sai"], ["achieve", "Thành tích"], ["game", "Linh thú"], ["notes", "Sổ tay"]];
    w.append(h("div", { class: "must-hero", role: "region", "aria-labelledby": "mustT" }, float,
      h("div", { class: "must-head" },
        h("div", {},
          h("p", { class: "must-hi" }, "Chào " + (name || "em") + " 👋"),
          h("h2", { id: "mustT" }, "Em có ", h("span", { class: "must-n" }, String(list.length)), list.length === 1 ? " bài kiểm tra cần hoàn thành" : " bài kiểm tra cần hoàn thành"),
          h("p", { class: "must-sub" }, "Thầy cô đã giao bài cho lớp " + (home.student.class || "của em") + ". Em làm xong bài thì các mục khác sẽ mở lại.")),
        total > 1 ? h("div", { class: "must-prog", "aria-label": "Đã làm xong " + doneOpen + " trên " + total + " bài" },
          h("span", {}, "Đã xong ", h("b", {}, doneOpen + "/" + total), " bài"), h("div", { class: "must-bar" }, bar)) : null),
      h("div", { class: "must-grid" }, list.map(card)),
      h("div", { class: "must-locked" }, h("span", { class: "must-lk-t" }, svg("lock"), "Tạm khoá đến khi em làm xong:"),
        LOCK.map(([k, l], i) => h("span", { class: "must-lk", style: "--i:" + i }, svg("lock"), l)))),
      soon.length ? h("div", { class: "must-soon" }, h("h3", {}, "Sắp mở"),
        h("ul", {}, soon.map((a) => h("li", {}, h("b", {}, a.title), h("span", {}, "mở lúc " + KT.dt(a.opens_at) + ", " + a.n_q + " câu, " + a.minutes + " phút"))))) : null);
    tickAll(); mustTimer = setInterval(tickAll, 1000);
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = (total ? Math.round(doneOpen / total * 100) : 0) + "%"; }));
    setTimeout(() => { const b = w.querySelector(".must-go"); if (b) try { b.focus({ preventScroll: true }); } catch (e) { } }, 60);
  }

  let tFilter = "all", tQuery = "";
  function viewTests(w) {
    const all = home.assignments || [];
    w.append(secHead("Bài kiểm tra được giao", "Bài thầy cô giao cho lớp " + (home.student.class || "của em") + ". Bài đóng sau 14 ngày sẽ không hiện ở đây nữa."));
    const F = [["all", "Tất cả"], ["todo", "Chưa làm"], ["doing", "Đang làm"], ["done", "Đã hoàn thành"], ["late", "Quá hạn"], ["closed", "Đã đóng"], ["soon", "Sắp mở"]];
    const cnt = (k) => (k === "all" ? all.length : all.filter((a) => tStatus(a) === k || (k === "doing" && tStatus(a) === "rem")).length);
    const grid = h("div", {});
    const chips = h("div", { class: "chips", role: "tablist", "aria-label": "Lọc theo trạng thái" });
    const q = h("input", { type: "search", class: "search", placeholder: "Tìm theo tên bài", value: tQuery, "aria-label": "Tìm bài kiểm tra" });
    const draw = () => {
      chips.innerHTML = "";
      F.forEach(([k, l]) => { const n = cnt(k); if (k !== "all" && !n) return; chips.append(h("button", { class: tFilter === k ? "on" : "", role: "tab", "aria-selected": String(tFilter === k), onclick: () => { tFilter = k; draw(); } }, l, h("b", {}, String(n)))); });
      const s = tQuery.trim().toLowerCase();
      const list = all.filter((a) => (tFilter === "all" || tStatus(a) === tFilter || (tFilter === "doing" && tStatus(a) === "rem")) && (!s || a.title.toLowerCase().includes(s)));
      grid.innerHTML = "";
      grid.append(list.length ? testGrid(list) : h("div", { class: "empty-state" }, h("h3", {}, all.length ? "Không có bài nào khớp" : "Hiện chưa có bài nào được giao"), h("p", {}, all.length ? "Thử chọn trạng thái khác hoặc xoá từ khoá tìm kiếm." : "Khi thầy cô giao bài, bài sẽ hiện ở đây. Trong lúc chờ, em có thể tự luyện ở mục Học tập."),
        all.length ? null : linkBtn("Vào Học tập", "learn")));
      if (KT.ui) KT.ui.reveal(grid);
    };
    q.addEventListener("input", () => { tQuery = q.value; draw(); });
    w.append(h("div", { class: "toolbar" }, chips, q), grid);
    draw();
    if (essays.length && KT.essay) {
      w.append(secHead("Bài tự luận trên giấy", "Làm bài trên giấy rồi chụp từng trang nộp ở đây. Thầy cô chấm và ghi nhận xét từng câu."));
      w.append(KT.essay.studentCards(essays, essayCtx()));
    }
    const doing = home.doing || [];
    if (doing.length) {
      w.append(secHead("Bài tự luyện đang làm dở"));
      w.append(h("div", { class: "tgrid" }, doing.map((d) => h("article", { class: "tcard st-doing" }, h("div", { class: "tc-top" }, h("span", { class: "tag" }, "Tự luyện"), h("span", { class: "pill warn" }, "Đang làm")),
        h("h3", {}, d.title), h("p", { class: "tc-score" }, "Hết giờ lúc " + KT.dt(d.ends_at)), h("div", { class: "tc-act" }, h("button", { class: "btn acc", onclick: () => viewAttempt(d.id) }, "Làm tiếp"))))));
    }
  }

  /* ----- Học tập ----- */
  // video bắt buộc của thầy cô: phải bấm xem và xem đủ thời gian mới dùng được trang
  let gateOk = false, gateEl = null, gateClose = null;
  function showGate(g) {
    if (gateEl) gateEl.remove();
    let left = g.left, timer = null, opened = !!g.opened;
    const mmss = (x) => Math.floor(x / 60) + ":" + String(x % 60).padStart(2, "0");
    const clock = h("b", { class: "gate-clock" }, mmss(left));
    const bar = h("i", { style: "width:" + Math.round((1 - left / Math.max(1, g.secs)) * 100) + "%" });
    const stage = h("div", { class: "gate-stage" });
    const doneBtn = h("button", { class: "btn acc", type: "button", disabled: true, onclick: async () => {
      const r = await rpc("gate_done").catch((e) => { fail(e); return null; });
      if (!r) return;
      if (r.ok) { gateOk = true; close(); KT.toast("Cảm ơn em đã xem video. Chúc em học tốt!", "ok"); return; }
      left = r.left || 1; tick(); KT.toast("Em xem thêm một chút nữa nhé.", "bad");
    } }, "Em đã xem xong");
    const status = h("p", { class: "gate-st", "aria-live": "polite" });
    const tick = () => {
      clearInterval(timer);
      const upd = () => {
        clock.textContent = mmss(left); bar.style.width = Math.round((1 - left / Math.max(1, g.secs)) * 100) + "%";
        doneBtn.disabled = left > 0;
        status.textContent = left > 0 ? "Xem video thêm " + mmss(left) + " nữa thì nút bên dưới sẽ mở." : "Em đã xem đủ thời gian. Bấm “Em đã xem xong” để vào học.";
        if (left <= 0) clearInterval(timer);
      };
      upd(); timer = setInterval(() => { if (!document.hidden || opened) left = Math.max(0, left - 1); upd(); }, 1000);
    };
    const showVideo = () => { stage.innerHTML = ""; stage.append(KT.videoFrame({ p: g.p, vid: g.vid })); };
    const openBtn = h("a", { class: "btn gate-open", href: g.url, target: "_blank", rel: "noopener", onclick: async () => {
      const r = await rpc("gate_open").catch(() => null);
      opened = true; if (r && r.left != null) left = r.left;
      showVideo(); openBtn.classList.add("ghost"); openBtn.textContent = "Mở lại video";
      tick();
    } }, opened ? "Mở lại video" : "▶ Bấm để xem video");
    if (opened) { openBtn.classList.add("ghost"); showVideo(); }
    gateEl = h("div", { class: "gate", role: "dialog", "aria-modal": "true", "aria-labelledby": "gateT" },
      h("div", { class: "gate-card" },
        h("p", { class: "gate-from" }, (g.teacher || "Thầy cô") + " gửi em một video"),
        h("h2", { id: "gateT" }, g.title || "Video quan trọng"),
        h("p", { class: "gate-sub" }, "Em bấm vào nút bên dưới để xem video. Xem đủ " + mmss(g.secs) + " thì em mới vào học được."),
        stage,
        h("div", { class: "gate-acts" }, openBtn),
        h("div", { class: "gate-prog" }, h("div", { class: "gate-bar" }, bar), clock),
        status, doneBtn,
        h("button", { class: "gate-out", type: "button", onclick: () => { close(); logout(); } }, "Đăng xuất")));
    document.body.append(gateEl); document.body.classList.add("gate-on");
    const close = () => { clearInterval(timer); if (gateEl) gateEl.remove(); gateEl = null; gateClose = null; document.body.classList.remove("gate-on"); };
    gateClose = close;
    // chặn bấm phím Tab ra khỏi hộp
    gateEl.addEventListener("keydown", (e) => { if (e.key !== "Tab") return; const f = [...gateEl.querySelectorAll("a,button:not([disabled]),iframe")]; if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } });
    setTimeout(() => { try { openBtn.focus(); } catch (e) { } }, 50);
    if (opened) tick(); else { status.textContent = "Nút “Em đã xem xong” sẽ mở sau khi em xem đủ thời gian."; }
  }
  // xem video bài học đủ lâu: linh thú nhận kinh nghiệm
  KT.onVideoWatched = (v) => { if (!sess) return; rpc("g_video", { p_p: v.p, p_vid: v.vid }).then((r) => { if (r && r.xp) KT.toast(r.nick + " nhận +" + r.xp + " KN vì em xem video bài học.", "ok"); }).catch(() => { }); };
  // game Hành trình Linh Thú (game.js)
  function viewGame(w) {
    const box = h("div", { class: "gm-host" });
    w.append(box);
    if (KT.game) KT.game.mount(box, { rpc, fail }); else box.append(h("p", { class: "empty" }, "Không tải được game."));
  }
  function viewLearn(w) {
    const c = activeCourse();
    w.append(secHead("Luyện đề & Bài tập theo khoá học",
      "Chỉ hiển thị đề thi và bài tự luyện thuộc các khoá em đã đăng ký — không bị lẫn các khối lớp khác.",
      h("button", { type: "button", class: "btn ghost sm", onclick: coursePickerModal }, "+ Thêm / Đổi khoá")));
    const cb = creditBar(); if (cb) w.append(cb);
    w.append(enrolledSwitcher("learn"));
    if (!c) {
      w.append(h("div", { class: "empty-state" }, h("h3", {}, "Chưa có khoá học nào"), h("button", { class: "btn acc", onclick: coursePickerModal }, "Chọn khoá học")));
      return;
    }
    w.append(coursePaperSection(c, false));
    w.append(h("section", { class: "crs-sec" },
      secHead("Tự tạo đề luyện tập · " + c.title, "Mỗi lần bắt đầu hệ thống sẽ sinh đề mới theo đúng phạm vi khoá học."),
      coursePracticeCards(c, false)));
  }

  /* ----- Sổ tay video: mục lục Toán 10–11–12 theo từng bài, mỗi bài gắn video của thầy ----- */
  async function viewVidBook(w, g) {
    const box = h("div", { class: "vb" }, h("p", { class: "muted", style: "padding:24px 0" }, "Đang mở mục lục…")); w.append(box);
    await loadVids(); box.innerHTML = "";
    const C = CUR[g]; if (!C) { box.append(h("p", { class: "muted" }, "Chưa có chương trình Toán " + g + ".")); return; }
    const gv = (vids || []).filter((v) => v.g === g), byL = {}; gv.forEach((v) => (byL[v.l] = byL[v.l] || []).push(v));
    const all = C.chapters.flatMap((ch) => ch.lessons), has = all.filter((L) => byL[L.no]).length;
    const q = h("input", { type: "search", class: "search", placeholder: "Tìm bài: vectơ, tích phân, xác suất…", "aria-label": "Tìm bài trong mục lục" });
    box.append(h("div", { class: "vb-head" }, h("div", {}, h("h1", {}, "Video bài giảng · Toán " + g), h("p", {}, all.length + " bài · " + has + " bài đã có video của thầy")), q));
    const toc = h("nav", { class: "vb-toc", "aria-label": "Mục lục" }), main = h("div", { class: "vb-main" }), cards = {};
    box.append(h("div", { class: "vb-grid" }, toc, main));
    const id = (L) => "L" + g + "-" + L.no;
    const name = (L) => "Bài " + L.no + ". " + L.name;
    C.chapters.forEach((ch) => {
      const lis = ch.lessons.map((L) => h("li", {}, h("a", { href: "#" + id(L), class: byL[L.no] ? "on" : "", onclick: (e) => { e.preventDefault(); const c = cards[L.no]; c.scrollIntoView({ behavior: "smooth", block: "center" }); c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); } },
        h("span", { class: "vb-no" }, String(L.no)), h("span", {}, L.name), byL[L.no] ? h("i", { class: "vb-dot", title: "Có video" }) : null)));
      toc.append(h("div", { class: "vb-ch" }, h("b", {}, "Chương " + romans[ch.no] + ". " + ch.name), h("ol", {}, lis)));
      const sec = h("section", { class: "vb-sec" }, h("h2", {}, h("small", {}, "Chương " + romans[ch.no]), ch.name));
      ch.lessons.forEach((L) => {
        const vs = byL[L.no] || [];
        const card = h("article", { class: "vb-card" + (vs.length ? "" : " none"), id: id(L), "data-q": KT.fold ? KT.fold(name(L)) : name(L).toLowerCase() },
          h("div", { class: "vb-card-h" }, h("span", { class: "vb-no big" }, String(L.no)), h("b", {}, L.name)),
          vs.length ? h("div", { class: "vb-vids" }, vs.map((v) => h("button", { type: "button", class: "vcard", onclick: () => KT.videoModal(vs, name(L)) },
            h("span", { class: "vi" }, "▶"), h("span", {}, h("b", {}, v.title || "Video bài giảng"), h("small", {}, v.p === "yt" ? "YouTube" : "TikTok")))))
            : h("p", { class: "vb-empty" }, "Thầy chưa gắn video cho bài này."));
        cards[L.no] = card; sec.append(card);
      });
      main.append(sec);
    });
    const fold = (t) => (KT.fold ? KT.fold(t) : t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d"));
    q.addEventListener("input", () => { const t = fold(q.value.trim()); main.querySelectorAll(".vb-card").forEach((c) => { c.hidden = !!t && !fold(c.textContent).includes(t); });
      main.querySelectorAll(".vb-sec").forEach((s) => { s.hidden = ![...s.querySelectorAll(".vb-card")].some((c) => !c.hidden); }); });
  }
  /* ----- Sổ tay kiến thức: thầy sửa file .tex trên máy, công cụ đồng bộ đưa lên. Mọi khối đều tra cứu được ----- */
  let nbBook = null; const nbFigs = {}; let nbQ = "", nbKey = null, nbFocus = null, nbKeyBook = null;
  const nbCache = {};
  // sổ theo khối: sotay6, sotay7, sotay8, sotay9k (sotay9 đã là sổ chung), sotay10, sotay11, sotay12 – mỗi mục là một bài SGK
  const NB_GID = (g) => (+g === 9 ? "sotay9k" : "sotay" + g);
  const nbGradeOf = (id) => { const m = /^sotay(\d+)k?$/.exec(id || ""); const g = m ? +m[1] : 0; return g >= 6 && g <= 12 && NB_GID(g) === id ? g : 0; };
  const nbIsGrade = (id) => nbGradeOf(id) > 0;
  const nbGradeBook = (g) => nbList.find((b) => b.id === NB_GID(g));
  const nbMain = () => nbList.find((b) => !nbIsGrade(b.id));
  const nbLastKey = (id) => "kt_nb_last" + (nbIsGrade(id) ? "_" + id : "");
  async function nbFetch(meta) {
    let b = nbCache[meta.id];
    if (!b || b.updated_at !== meta.updated_at) { b = await rpc("nb_get", { p_id: meta.id }); if (b.error) throw new Error(b.error); nbCache[meta.id] = b; }
    return b;
  }
  const nbRM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  // mở sổ tay tại một mục (và khung kiến thức thứ i trong mục đó)
  function openNote(key, box, book) {
    const m = nbMain(); book = book || (m && m.id);
    if (book !== nbKeyBook) nbKey = null;
    nbKeyBook = book; nbKey = key || nbKey; nbFocus = box != null ? +box : null; nbQ = "";
    nbView = nbIsGrade(book) ? "v" + nbGradeOf(book) : "main"; store.set("kt_nb_view", nbView); go("notes");
  }
  let nbView = store.get("kt_nb_view", "main");
  function openVid(g) { nbView = "v" + g; store.set("kt_nb_view", nbView); go("notes"); }
  async function viewNotes(w) {
    const mainB = nbMain();
    if (!mainB && nbView === "main") nbView = "v" + (grade >= 10 ? grade : 10);
    const books = (mainB ? [["main", "📘 " + mainB.title]] : []).concat(KT.GRADES.filter((g) => g >= 10 || nbGradeBook(g)).map((g) => ["v" + g, nbGradeBook(g) ? "📗 Toán " + g : "🎬 Video Toán " + g]));
    w.append(h("div", { class: "nb-books", role: "tablist", "aria-label": "Chọn sổ tay" }, books.map(([k, t]) => h("button", { type: "button", role: "tab", class: "nb-book" + (k === nbView ? " on" : ""), "aria-selected": String(k === nbView),
      onclick: () => { if (k === nbView) return; nbView = k; store.set("kt_nb_view", k); go("notes"); } }, t))));
    let meta = mainB;
    if (nbView !== "main") { const g = +nbView.slice(1) || 10; meta = nbGradeBook(g); if (!meta) return viewVidBook(w, g); }
    if (!meta) { w.append(h("div", { class: "empty-state" }, h("h2", {}, "Chưa có sổ tay"), h("p", {}, "Thầy cô chưa đưa sổ tay kiến thức lên web."), linkBtn("Về Học tập", "learn"))); return; }
    const box = h("div", { class: "nb" }, h("p", { class: "muted", style: "padding:24px 0" }, "Đang mở sổ tay…"));
    w.append(box);
    try {
      nbBook = await nbFetch(meta);
      if (nbIsGrade(meta.id)) await loadVids();
      if (nbKeyBook !== meta.id) { nbKeyBook = meta.id; nbKey = null; }
      const ids = [...new Set(nbBook.secs.flatMap((x) => [...x.html.matchAll(/data-fig="([0-9a-f]+)"/g)].map((m) => m[1])))].filter((k) => !nbFigs[k]);
      for (let i = 0; i < ids.length; i += 150) Object.assign(nbFigs, await api.rpc("get_figs", { p_ids: ids.slice(i, i + 150) }));
    } catch (e) { box.innerHTML = ""; box.append(h("p", { class: "muted" }, "Chưa mở được sổ tay. Em thử tải lại trang nhé.")); if (/SESSION_EXPIRED/.test(e.message)) fail(e); return; }
    drawNotes(box);
  }
  function drawNotes(box) {
    const B = nbBook, marks = new Set(B.marks || []);
    const GB = nbIsGrade(B.id), G = nbGradeOf(B.id), PW = GB ? "Chương " : "Phần ";
    const vidsOf = (x) => GB && x.no ? (vids || []).filter((v) => v.g === G && v.l === +x.no) : [];
    const secs = B.secs, learn = secs.filter((x) => x.no);
    if (!nbKey || !secs.some((x) => x.key === nbKey)) {
      const last = store.get(nbLastKey(B.id));
      nbKey = secs.some((x) => x.key === last) ? last : (learn.find((x) => !marks.has(x.key)) || secs[0]).key;
    }
    const prog = h("span", { class: "nb-prog" });
    const setProg = () => { const d = learn.filter((x) => marks.has(x.key)).length; prog.textContent = "Đã thuộc " + d + "/" + learn.length + (GB ? " bài" : " mục"); const m = nbList.find((x) => x.id === B.id); if (m) m.done = d; nbTick.forEach((t) => { if (t.book === B.id) t.done = marks.has(t.key); }); };
    const q = h("input", { type: "search", class: "search", placeholder: "Tra cứu: Viète, tiếp tuyến, hằng đẳng thức…", value: nbQ, "aria-label": "Tra cứu trong sổ tay" });
    const toc = h("nav", { class: "nb-toc", "aria-label": "Mục lục sổ tay" });
    const main = h("div", { class: "nb-main", "aria-live": "polite" });
    const tocEls = {};
    const wide = () => matchMedia("(min-width: 901px)").matches;
    const det = h("details", { class: "nb-tocwrap", open: wide() }, h("summary", {}, h("span", {}, "Mục lục"), h("small", { class: "nb-cur" })), toc);
    // điện thoại: dải số mục dính trên đầu, chạm để chuyển nhanh
    const strip = h("nav", { class: "nb-strip", "aria-label": "Chuyển nhanh giữa các mục" });
    const stripEls = {};
    secs.forEach((x) => { const b = h("button", { class: "nb-sn", "aria-label": (x.no ? "Mục " + x.no + ": " : "") + x.title.replace(/<[^>]+>/g, ""), onclick: () => show(x.key, null, true) }, x.no || "✎"); stripEls[x.key] = b; strip.append(b); });
    const stripBar = h("div", { class: "nb-stripwrap" }, strip, h("button", { class: "nb-sn nb-sn-toc", "aria-label": "Mở mục lục", onclick: () => { const f = document.querySelector("#nbFab .fab-btn"); if (f && getComputedStyle(f).display !== "none") f.click(); else { det.open = true; det.scrollIntoView({ behavior: "smooth", block: "start" }); } } }, "☰"));
    const partName = (no) => { const p = (B.parts || []).find((x) => x.no === no); return p ? p.name : ""; };
    const tick = (x) => {
      const on = marks.has(x.key);
      return h("button", { class: "nb-tick" + (on ? " on" : ""), "aria-pressed": String(on), onclick: async (e) => {
        const v = !marks.has(x.key), btn = e.currentTarget;
        v ? marks.add(x.key) : marks.delete(x.key); btn.replaceWith(tick(x)); markToc(); setProg();
        if (v && !nbRM()) burst(main.querySelector(".nb-tick"));
        try { await rpc("nb_mark", { p_id: B.id, p_key: x.key, p_done: v }); } catch (err) { v ? marks.delete(x.key) : marks.add(x.key); markToc(); setProg(); fail(err); }
      } }, h("span", { class: "nb-box", "aria-hidden": "true" }), on ? "Đã thuộc" : "Đánh dấu đã thuộc");
    };
    const burst = (el) => { if (!el) return; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); };
    const markToc = () => Object.entries(tocEls).forEach(([k, a]) => {
      a.classList.toggle("on", marks.has(k)); a.classList.toggle("cur", k === nbKey && !nbQ.trim()); if (k === nbKey) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      const sb = stripEls[k]; if (sb) { sb.classList.toggle("on", marks.has(k)); sb.classList.toggle("cur", k === nbKey); if (k === nbKey) sb.setAttribute("aria-current", "true"); else sb.removeAttribute("aria-current"); }
    });
    // mục lục
    let lastPart = null;
    secs.forEach((x) => {
      if (x.part !== lastPart) { lastPart = x.part; toc.append(h("div", { class: "nb-toc-p" }, x.part ? PW + x.part + " · " + partName(x.part) : B.title)); }
      const a = h("a", { href: "#notes", onclick: (e) => { e.preventDefault(); show(x.key, null, true); } },
        x.no ? h("b", {}, x.no) : h("b", {}, "✎"), h("span", { html: x.title }), vidsOf(x).length ? h("i", { class: "nb-hasv", title: "Có video" }, "▶") : null, h("i", { class: "nb-dot", "aria-hidden": "true" }));
      tocEls[x.key] = a; toc.append(a);
    });
    // một mục
    let lastIdx = -1;
    function show(key, boxIdx, fromToc) {
      const dir = lastIdx < 0 ? 0 : secs.findIndex((s) => s.key === key) - lastIdx;
      nbKey = key; store.set(nbLastKey(B.id), key);
      if (nbQ) { nbQ = ""; q.value = ""; }
      const i = secs.findIndex((s) => s.key === key), x = secs[i], prev = secs[i - 1], next = secs[i + 1];
      det.querySelector(".nb-cur").innerHTML = (x.no ? x.no + " · " : "") + x.title;
      lastIdx = i;
      const art = h("article", { class: "nb-sec" + (dir > 0 ? " fwd" : dir < 0 ? " back" : ""), tabindex: "-1" },
        h("p", { class: "nb-crumb" }, x.part ? PW + x.part + " · " + partName(x.part) : ""),
        h("header", { class: "nb-sh" }, x.no ? h("span", { class: "nb-no" }, x.no) : null, h("h2", { html: x.title }), x.no ? tick(x) : null),
        GB ? lessonBody(x) : h("div", { class: "nb-body", html: x.html }),
        h("nav", { class: "nb-pn", "aria-label": "Chuyển mục" },
          prev ? h("button", { class: "nb-pv", onclick: () => show(prev.key, null, true) }, h("small", {}, "← Mục trước"), h("span", { html: (prev.no ? prev.no + " · " : "") + prev.title })) : h("span"),
          next ? h("button", { class: "nb-nx", onclick: () => show(next.key, null, true) }, h("small", {}, "Mục sau →"), h("span", { html: (next.no ? next.no + " · " : "") + next.title })) : h("span")));
      main.innerHTML = ""; main.append(art);
      KT.typeset(art, nbFigs); fitFigs(art); KT.typeset(det.querySelector(".nb-cur"));
      markToc();
      const sb = stripEls[key]; if (sb && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: sb.offsetLeft - strip.clientWidth / 2 + sb.offsetWidth / 2, behavior: nbRM() ? "auto" : "smooth" });
      if (!wide()) det.open = false;
      if (fromToc || boxIdx != null) {
        const top = main.getBoundingClientRect().top + window.scrollY - (wide() ? 84 : 126);
        if (window.scrollY > top || boxIdx == null) window.scrollTo({ top: Math.max(0, top), behavior: nbRM() ? "auto" : "smooth" });
        art.focus({ preventScroll: true });
      }
      if (boxIdx != null) {
        const bx = art.querySelectorAll(".nb-ct, .nb-chuy")[boxIdx - 1];
        if (bx) { setTimeout(() => bx.scrollIntoView({ behavior: nbRM() ? "auto" : "smooth", block: "center" }), 60); bx.classList.add("nb-hl"); setTimeout(() => bx.classList.remove("nb-hl"), 2600); }
      }
    }
    // sổ theo khối: mỗi bài chia ba phần – Ghi nhớ, Ví dụ, Video
    function lessonBody(x) {
      const tmp = h("div", { html: x.html }), memo = [], ex = [];
      [...tmp.childNodes].forEach((n) => (n.nodeType === 1 && n.matches(".nb-ex, .nb-mh") ? ex : memo).push(n));
      tmp.querySelectorAll(".nb-ct > .nb-bh").forEach((b) => { if (b.textContent.replace(/Σ/, "").trim() === "Ghi nhớ") b.remove(); });
      const vs = vidsOf(x), nm = "Bài " + +x.no + ". " + x.title.replace(/<[^>]+>/g, "");
      const part = (cls, ic, t, sub, kids) => h("section", { class: "nl-part " + cls }, h("h3", {}, h("span", { class: "nb-pi", "aria-hidden": "true" }, ic), t, sub ? h("small", {}, sub) : null), kids);
      return h("div", { class: "nb-body nb-lesson" },
        part("nb-p-memo", "Σ", "Ghi nhớ", "", h("div", {}, memo)),
        ex.length ? part("nb-p-ex", "✎", "Ví dụ", ex.length + " ví dụ có lời giải", h("div", {}, ex)) : null,
        part("nb-p-vid", "▶", "Video bài giảng", "", vs.length
          ? h("div", { class: "vb-vids" }, vs.map((v) => h("button", { type: "button", class: "vcard", onclick: () => KT.videoModal(vs, nm) },
              h("span", { class: "vi" }, "▶"), h("span", {}, h("b", {}, v.title || "Video bài giảng"), h("small", {}, v.p === "yt" ? "YouTube" : "TikTok")))))
          : h("p", { class: "vb-empty" }, "Thầy chưa gắn video cho bài này.")));
    }
    const fitFigs = (root) => root.querySelectorAll("img.fig").forEach((img) => {   // hình vẽ cho khổ A6: phóng to hơn hình câu hỏi
      const fit = () => { if (img.naturalWidth) img.style.width = Math.round(img.naturalWidth * 2) + "px"; };
      if (img.complete) fit(); else img.addEventListener("load", fit, { once: true });
    });
    // tra cứu: hiện danh sách mục khớp, bấm để mở
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
    function search() {
      nbQ = q.value; const k = foldVi(nbQ.trim());
      if (!k) { Object.values(tocEls).forEach((a) => (a.hidden = false)); toc.querySelectorAll(".nb-toc-p").forEach((p) => (p.hidden = false)); return show(nbKey); }
      const hits = secs.map((x) => { const f = foldVi(x.title + " " + x.txt), at = f.indexOf(k); return { x, at, inTitle: foldVi(x.title).includes(k) }; }).filter((r) => r.at >= 0)
        .sort((a, b) => (b.inTitle ? 1 : 0) - (a.inTitle ? 1 : 0));
      const hitKeys = new Set(hits.map((r) => r.x.key));
      Object.entries(tocEls).forEach(([key, a]) => (a.hidden = !hitKeys.has(key)));
      toc.querySelectorAll(".nb-toc-p").forEach((p) => { let e = p.nextElementSibling, any = false; while (e && !e.classList.contains("nb-toc-p")) { if (!e.hidden) any = true; e = e.nextElementSibling; } p.hidden = !any; });
      main.innerHTML = "";
      main.append(h("p", { class: "nb-found" }, hits.length ? "Có " + hits.length + " mục chứa “" + nbQ.trim() + "”" : "Không có mục nào chứa “" + nbQ.trim() + "”. Em thử từ khoá khác nhé."));
      hits.forEach(({ x }) => {
        const txt = x.txt || "", f = foldVi(txt), at = f.indexOf(k);
        const snip = at >= 0 ? (at > 40 ? "…" : "") + esc(txt.slice(Math.max(0, at - 40), at)) + "<mark>" + esc(txt.slice(at, at + nbQ.trim().length)) + "</mark>" + esc(txt.slice(at + nbQ.trim().length, at + 110)) + "…" : "";
        main.append(h("button", { class: "nb-hit", onclick: () => show(x.key, null, true) },
          h("span", { class: "nb-no sm" }, x.no || "✎"), h("span", {}, h("b", { html: x.title }), snip ? h("small", { html: snip }) : null)));
      });
      KT.typeset(main);
    }
    q.addEventListener("input", search);
    let tx = null, ty = 0;
    main.addEventListener("touchstart", (e) => { const t = e.touches[0]; tx = t.clientX; ty = t.clientY; }, { passive: true });
    main.addEventListener("touchend", (e) => {
      if (tx == null || nbQ.trim()) return;
      const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
      if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy) || (e.target.closest && e.target.closest(".katex-display, table, .nb-strip"))) return;
      const i = secs.findIndex((s) => s.key === nbKey), to = secs[i + (dx < 0 ? 1 : -1)];
      if (to) show(to.key, null, true);
    }, { passive: true });
    box.innerHTML = "";
    box.append(h("div", { class: "nb-head" }, h("div", {}, h("h1", {}, B.title), h("p", {}, prog, (GB ? " · Mỗi bài: ghi nhớ, ví dụ, video" : " · Dùng cho mọi khối lớp") + " · Cập nhật " + KT.dt(B.updated_at))), q),
      stripBar,
      h("div", { class: "nb-grid" }, h("aside", { class: "nb-side" }, det), main));
    setProg();
    KT.typeset(toc);
    if (nbQ) search(); else show(nbKey, nbFocus);
    nbFocus = null;
  }

  /* ----- Dải kiến thức chạy ngang: các khung kiến thức của sổ tay, chạm để mở ----- */
  let tickPaused = false;
  function nbTicker() {
    const items = nbTick.filter((t) => !nbIsGrade(t.book) || t.book === NB_GID(grade)).slice(0, 36);
    if (!items.length) return null;
    const chip = (t) => h("button", { class: "tk-chip" + (t.done ? " done" : ""), onclick: () => openNote(t.key, t.i, t.book), title: "Mở sổ tay: " + t.sec.replace(/<[^>]+>/g, "") },
      h("span", { class: "tk-no" }, t.no), h("span", { class: "tk-t" }, h("b", { html: t.box }), h("small", { html: t.sec })), t.done ? h("span", { class: "tk-ok", "aria-label": "đã thuộc" }, "✓") : null);
    const run = h("div", { class: "tk-run" }, items.map(chip), items.map((t) => { const c = chip(t); c.setAttribute("aria-hidden", "true"); c.tabIndex = -1; return c; }));
    run.style.setProperty("--tk-dur", Math.max(40, items.length * 5) + "s");
    const pause = h("button", { class: "tk-pause", "aria-label": "Tạm dừng dải kiến thức", "aria-pressed": "false", onclick: () => { tickPaused = !tickPaused; set(); } });
    const el = h("section", { class: "tk", "aria-label": "Kiến thức trong sổ tay — chạm để xem" },
      h("button", { class: "tk-lab", onclick: () => openNote(null) }, h("span", { class: "tk-ic", "aria-hidden": "true" }, "Σ"), h("span", {}, "Sổ tay")),
      h("div", { class: "tk-view" }, run), pause);
    const set = () => { el.classList.toggle("paused", tickPaused); pause.setAttribute("aria-pressed", String(tickPaused)); pause.setAttribute("aria-label", tickPaused ? "Chạy tiếp dải kiến thức" : "Tạm dừng dải kiến thức"); pause.textContent = tickPaused ? "▶" : "❚❚"; };
    set();
    return el;
  }

  /* ----- Nút Sổ tay nổi ở góc màn hình: bấm để hiện mục lục, chọn mục để mở ----- */
  let fabEl = null;
  function nbFab() {
    if (!nbList.length) { if (fabEl) { fabEl.remove(); fabEl = null; } return; }
    if (fabEl && document.body.contains(fabEl)) return;
    const btn = h("button", { class: "fab-btn", "aria-label": "Ghi nhớ: sổ tay kiến thức", "aria-expanded": "false", "aria-haspopup": "dialog" },
      h("span", { class: "fab-ring", "aria-hidden": "true" }), h("span", { class: "fab-ic", "aria-hidden": "true" }, "Σ"), h("span", { class: "fab-lab" }, "Ghi nhớ"));
    const panel = h("div", { class: "fab-panel", role: "dialog", "aria-label": "Ghi nhớ", hidden: true });
    fabEl = h("div", { id: "nbFab", class: "fab" }, panel, btn);
    document.body.append(fabEl);
    const onDoc = (e) => { if (!fabEl.contains(e.target)) close(); };
    const onKey = (e) => { if (e.key === "Escape") { close(); btn.focus(); } };
    function close() { if (panel.hidden) return; panel.hidden = true; btn.setAttribute("aria-expanded", "false"); fabEl.classList.remove("open"); document.removeEventListener("pointerdown", onDoc); document.removeEventListener("keydown", onKey); }
    const showPanel = () => {
      panel.innerHTML = ""; panel.hidden = false; btn.setAttribute("aria-expanded", "true"); fabEl.classList.add("open");
      setTimeout(() => { document.addEventListener("pointerdown", onDoc); document.addEventListener("keydown", onKey); }, 0);
    };
    const xBtn = () => h("button", { class: "fab-x", "aria-label": "Đóng", onclick: () => { close(); btn.focus(); } }, "×");
    // bước 1: chọn sổ (Chủ đề, Toán 6 … Toán 12)
    function chooser() {
      showPanel();
      const items = [["main", "Chủ đề", "Σ", nbMain()]].concat(KT.GRADES.filter((g) => g >= 6 || nbGradeBook(g)).map((g) => [g, "Toán " + g, String(g), nbGradeBook(g)]));
      const grid = h("div", { class: "fab-pick" }, items.map(([k, t, ic, b], i) => h("button", { type: "button", class: "fab-pb" + (b ? "" : " off") + (k === grade ? " mine" : ""), disabled: !b, style: "--d:" + i * 30 + "ms",
        onclick: (e) => { e.stopPropagation(); open(b.id); } },
        h("span", { class: "fab-pi", "aria-hidden": "true" }, ic), h("span", { class: "fab-pt" }, h("b", {}, t), h("small", {}, b ? (k === "main" ? "Kiến thức theo chủ đề" : b.n + " bài") + (b.done ? " · thuộc " + b.done : "") : "Đang cập nhật")))));
      panel.append(h("div", { class: "fab-ph" }, h("span", { class: "fab-ic sm", "aria-hidden": "true" }, "Σ"),
        h("div", {}, h("b", {}, "Ghi nhớ"), h("small", {}, "Chọn sổ để xem mục lục")), xBtn()), grid);
      const f = grid.querySelector(".fab-pb.mine:not(.off)") || grid.querySelector(".fab-pb:not(.off)"); if (f) f.focus({ preventScroll: true });
    }
    // bước 2: mục lục của sổ đã chọn
    async function open(pick) {
      const meta = nbList.find((b) => b.id === pick);
      if (!meta) return chooser();
      const GBk = nbIsGrade(meta.id), PWk = GBk ? "Chương " : "Phần ";
      const back = h("button", { type: "button", class: "fab-back", "aria-label": "Chọn sổ khác", onclick: (e) => { e.stopPropagation(); chooser(); } }, "‹");
      showPanel();
      let B = nbCache[meta.id];
      if (!B || B.updated_at !== meta.updated_at) {
        panel.append(h("div", { class: "fab-ph" }, back, h("div", {}, h("b", {}, GBk ? "Toán " + nbGradeOf(meta.id) : "Chủ đề")), xBtn()), h("p", { class: "fab-wait" }, "Đang mở mục lục…"));
        try { B = await nbFetch(meta); }
        catch (e) { panel.innerHTML = ""; panel.append(h("p", { class: "fab-wait" }, "Chưa mở được mục lục. Em thử lại sau nhé.")); return; }
        if (panel.hidden) return;
      }
      const marks = new Set(B.marks || []), learn = B.secs.filter((x) => x.no);
      const done = learn.filter((x) => marks.has(x.key)).length;
      const partName = (no) => { const p = (B.parts || []).find((x) => x.no === no); return p ? p.name : ""; };
      const list = h("nav", { class: "fab-toc", "aria-label": "Mục lục" });
      let lastPart = null, i = 0;
      B.secs.forEach((x) => {
        if (x.part !== lastPart) { lastPart = x.part; list.append(h("div", { class: "fab-part" }, x.part ? PWk + x.part + " · " + partName(x.part) : "")); }
        list.append(h("button", { class: "fab-it" + (marks.has(x.key) ? " done" : "") + (x.key === store.get(nbLastKey(meta.id)) ? " last" : ""), style: "--d:" + Math.min(i++, 14) * 22 + "ms",
          onclick: () => { close(); openNote(x.key, null, meta.id); } },
          h("span", { class: "fab-no" }, x.no || "✎"), h("span", { class: "fab-t", html: x.title }), marks.has(x.key) ? h("span", { class: "fab-ok", "aria-label": "đã thuộc" }, "✓") : null));
      });
      panel.innerHTML = "";
      panel.append(
        h("div", { class: "fab-ph" }, back,
          h("div", {}, h("b", {}, GBk ? "Sổ tay Toán " + nbGradeOf(meta.id) : "Ghi nhớ theo chủ đề"), h("small", {}, "Đã thuộc " + done + "/" + learn.length + (GBk ? " bài · ghi nhớ, ví dụ, video" : " mục · dùng cho mọi khối"))),
          xBtn()),
        h("div", { class: "fab-bar", "aria-hidden": "true" }, h("i", { style: "width:" + (learn.length ? Math.round((100 * done) / learn.length) : 0) + "%" })),
        list);
      KT.typeset(list);
      const first = list.querySelector(".fab-it.last") || list.querySelector(".fab-it:not(.done)") || list.querySelector(".fab-it");
      if (first) { first.scrollIntoView({ block: "center" }); first.focus({ preventScroll: true }); }
    }
    btn.addEventListener("click", () => { if (panel.hidden) chooser(); else close(); });
  }

  /* ----- Luyện theo đề có sẵn (đề thật của các trường, sở: đúng câu, đúng thứ tự như đề gốc) ----- */
  const PAPER_KIND = { TS6: "Tuyển sinh lớp 6", TS10: "Tuyển sinh lớp 10", TNTHPT: "Thi thử TN THPT", DGNL: "Đánh giá năng lực", HSG: "Học sinh giỏi", GHK1: "Giữa kì I", CHK1: "Cuối kì I", GHK2: "Giữa kì II", CHK2: "Cuối kì II", BAI: "Theo bài", KHAC: "Đề khác" };
  const PAPER_ORDER = ["TS6", "TS10", "TNTHPT", "DGNL", "HSG", "GHK1", "CHK1", "GHK2", "CHK2", "BAI", "KHAC"];
  const paperCache = {};
  let pKind = "all", pQuery = "", pShow = 9;
  const foldVi = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
  function paperSection(g) {
    const box = h("section", { class: "papers", "aria-labelledby": "papH" });
    const chips = h("div", { class: "chips", role: "tablist", "aria-label": "Loại đề" });
    const q = h("input", { type: "search", class: "search", placeholder: "Tìm theo tên trường, sở, bài", value: pQuery, "aria-label": "Tìm đề" });
    const bar = h("div", { class: "toolbar" }, chips, q);
    const list = h("div", { class: "pp-list", "aria-live": "polite" });
    box.append(secHead("Luyện theo đề có sẵn", "Đề thật của các trường và sở, giữ nguyên câu hỏi và thứ tự như đề gốc. Em chọn đề nào thì làm đề đó, làm lại bao nhiêu lần cũng được."), bar, list);
    const draw = () => {
      const all = paperCache[g] || [];
      chips.innerHTML = ""; list.innerHTML = "";
      if (!all.length) {
        bar.hidden = true;
        list.append(h("div", { class: "empty-state" }, h("h3", {}, "Chưa có đề Toán " + g), h("p", {}, "Thầy cô đang cập nhật thêm đề. Trong lúc chờ, em làm các đề luyện tập ở phía trên nhé.")));
        return;
      }
      bar.hidden = false;
      const kinds = PAPER_ORDER.filter((k) => all.some((p) => p.kind === k));
      if (pKind !== "all" && !kinds.includes(pKind)) pKind = "all";
      [["all", "Tất cả", all.length]].concat(kinds.map((k) => [k, PAPER_KIND[k], all.filter((p) => p.kind === k).length])).forEach(([k, l, n]) =>
        chips.append(h("button", { class: pKind === k ? "on" : "", role: "tab", "aria-selected": String(pKind === k), onclick: () => { pKind = k; pShow = 9; draw(); } }, l, h("b", {}, String(n)))));
      const s = foldVi(pQuery.trim());
      const rows = all.filter((p) => (pKind === "all" || p.kind === pKind) && (!s || foldVi(p.title).includes(s)))
        .sort((a, b) => (b.doing ? 1 : 0) - (a.doing ? 1 : 0) || PAPER_ORDER.indexOf(a.kind) - PAPER_ORDER.indexOf(b.kind) || a.title.localeCompare(b.title, "vi"));
      if (!rows.length) { list.append(h("div", { class: "empty-state" }, h("h3", {}, "Không có đề nào khớp"), h("p", {}, "Thử chọn loại đề khác hoặc xoá từ khoá tìm kiếm."))); return; }
      list.append(h("div", { class: "tgrid" }, rows.slice(0, pShow).map(paperCard)));
      if (rows.length > pShow) list.append(h("div", { class: "pp-more" }, h("button", { class: "btn ghost", onclick: () => { pShow += 12; draw(); } }, "Xem thêm " + Math.min(12, rows.length - pShow) + " đề (còn " + (rows.length - pShow) + ")")));
      if (KT.ui) KT.ui.reveal(list);
    };
    q.addEventListener("input", () => { pQuery = q.value; pShow = 9; draw(); });
    if (paperCache[g]) draw(); else list.append(h("p", { class: "muted pp-wait" }, "Đang tải danh sách đề…"));
    rpc("papers_list", { p_grade: g }).then((r) => { paperCache[g] = r || []; if (box.isConnected) draw(); })
      .catch((e) => { if (/SESSION_EXPIRED/.test(e.message)) return fail(e); if (!paperCache[g]) { list.innerHTML = ""; list.append(h("p", { class: "muted" }, "Chưa tải được danh sách đề. Em thử tải lại trang nhé.")); } });
    return box;
  }
  function paperCard(p) {
    const c = p.counts || {};
    const parts = [c.MC ? c.MC + " trắc nghiệm" : "", c.TF ? c.TF + " đúng/sai" : "", c.SA ? c.SA + " trả lời ngắn" : ""].filter(Boolean).join(", ");
    return h("article", { class: "tcard ppcard" + (p.doing ? " st-doing" : p.tries ? " st-done" : "") },
      h("div", { class: "tc-top" }, h("span", { class: "tag" }, PAPER_KIND[p.kind] || "Đề"),
        p.price > 1 ? h("span", { class: "pill sp-pill", title: p.paid ? "Em đã mở đề này, làm lại 1 điểm" : "Lần đầu làm dùng " + p.price + " điểm" }, p.paid ? "Đặc biệt · đã mở" : "Đặc biệt · " + p.price + " điểm") : null,
        p.doing ? h("span", { class: "pill warn" }, "Đang làm") : p.tries ? h("span", { class: "pill ok" }, "Đã làm " + p.tries + " lần") : null),
      h("h3", {}, p.title),
      h("p", { class: "pc-meta" }, h("b", {}, p.n + " câu"), " trong " + p.minutes + " phút", parts ? h("span", {}, parts) : null),
      p.best != null ? h("p", { class: "tc-score" }, "Điểm cao nhất ", h("b", {}, fmt(p.best))) : null,
      h("div", { class: "tc-act" }, h("button", { class: "btn" + (p.doing ? " acc" : p.tries ? " ghost" : ""), onclick: () => startPaper(p) }, p.doing ? "Làm tiếp" : p.tries ? "Làm lại" : "Làm đề")));
  }
  function startPaper(p) {
    const bp = { paper: p.id, kind: "Luyện đề", title: p.title, grade: p.g };
    const go = async () => {
      delete paperCache[p.g];
      Object.keys(coursePaperCache).forEach((k) => delete coursePaperCache[k]);
      try { const r = await rpc("start_attempt", { p_blueprint: bp }); lastCtx = { bp }; afterStart(); startExam(r); }
      catch (e) { fail(e); }
    };
    if (p.doing) return go();
    const cost = p.price > 1 && !p.paid ? p.price : 1;
    if (credit && credit.credits < cost) return creditOut(cost);
    const c = p.counts || {};
    KT.confirm(p.title, "Đề gồm <b>" + p.n + " câu</b>" + (c.TF || c.SA ? " (" + [c.MC ? c.MC + " trắc nghiệm" : "", c.TF ? c.TF + " đúng/sai" : "", c.SA ? c.SA + " trả lời ngắn" : ""].filter(Boolean).join(", ") + ")" : "")
      + ", làm trong <b>" + p.minutes + " phút</b>. Câu hỏi và phương án giữ đúng thứ tự như đề gốc. Đồng hồ vẫn chạy nếu em thoát ra giữa chừng."
      + (cost > 1 ? " Đây là <b>đề đặc biệt</b>: lần đầu dùng <b>" + cost + " điểm làm bài</b> (em còn " + (credit ? credit.credits : "?") + " điểm), làm lại chỉ 1 điểm." : creditLine()), "Bắt đầu", go, "Huỷ", { wait: true });
  }

  /* ----- Sổ câu sai ----- */
  let bFilter = "all", bLv = "", bTopic = "", bQuery = "";
  function viewBook(w) {
    const rv = home.review || {};
    w.append(secHead("Sổ câu sai", "Câu nào em làm sai sẽ tự vào sổ. Hệ thống hẹn em ôn lại sau 1, 3, 7 rồi 21 ngày; đúng đủ 4 lần là đã thuộc."));
    const body = h("div", {}, h("div", { class: "sk-row" }, h("div", { class: "skel" }), h("div", { class: "skel" }), h("div", { class: "skel" })));
    w.append(body);
    rpc("review_list").then(async (d) => {
      body.innerHTML = "";
      const now = new Date(d.server_now).getTime(), items = d.items || [];
      const isDue = (x) => !x.done && new Date(x.due_at).getTime() <= now + 6 * 3600e3;
      const due = items.filter(isDue).length, mastered = items.filter((x) => x.done).length, inProg = items.length - due - mastered;
      const tile = (n, l, cls) => h("div", { class: "kpi " + (cls || "") }, h("div", { class: "n" }, KT.num(n)), h("div", { class: "l" }, l));
      body.append(h("div", { class: "book-top" },
        h("div", { class: "kpis" }, tile(items.length, "câu trong sổ"), tile(due, "đến hạn ôn", due ? "k-due" : ""), tile(inProg, "đang ôn"), tile(mastered, "đã thuộc", "k-ok")),
        h("div", { class: "book-cta" + (due ? " hot" : "") },
          h("div", {}, h("b", {}, due ? "Có " + due + " câu đến hạn ôn" : items.length ? "Chưa có câu nào đến hạn" : "Sổ đang trống"),
            h("span", {}, due ? "Mỗi lượt ôn 10 câu, câu “tưởng đúng mà sai” được ôn trước." : rv.next ? "Lần ôn tiếp theo: " + hm(rv.next) + "." : "Làm bài kiểm tra, câu sai sẽ tự vào đây.")),
          due ? h("button", { class: "btn acc lg", onclick: startReview }, "Ôn tập ngay") : null)));
      if (!items.length) { KT.ui && KT.ui.reveal(body); return; }
      // câu sai theo bài
      const byL = {}; items.filter((x) => !x.done).forEach((x) => { const k = x.g + "-" + x.l; byL[k] = (byL[k] || 0) + 1; });
      const top = Object.entries(byL).sort((a, b) => b[1] - a[1]).slice(0, 8), mx = top.length ? top[0][1] : 1;
      const byLv = {}; items.filter((x) => !x.done).forEach((x) => (byLv[x.lv] = (byLv[x.lv] || 0) + 1));
      body.append(h("div", { class: "book-charts" },
        h("div", { class: "panel" }, h("h3", {}, "Câu chưa thuộc theo bài"), h("p", { class: "sub" }, "Bài nhiều câu sai nhất ở trên cùng: nên ôn bài đó trước."),
          top.length ? KT.tipify(h("div", { class: "cbars" }, top.map(([k, n]) => h("div", { class: "cb", "data-tip": KT.esc(KT.lessonName(k, true)) + ": <b>" + n + " câu</b>" },
            h("span", { class: "cb-l" }, KT.lessonName(k, true)), h("span", { class: "cb-t" }, h("i", { style: "--w:" + Math.round(n / mx * 100) + "%" })), h("b", {}, String(n)))))) : h("p", { class: "empty" }, "Em đã thuộc hết các câu trong sổ.")),
        h("div", { class: "panel" }, h("h3", {}, "Theo mức độ"), h("p", { class: "sub" }, "Số câu chưa thuộc ở từng mức."),
          h("div", { class: "lvchips" }, ["NB", "TH", "VD", "VDC"].map((k) => h("div", { class: "lvc lv-" + k }, h("b", {}, String(byLv[k] || 0)), h("span", {}, LV[k] || k)))))));
      // bộ lọc + tìm kiếm + danh sách
      const strip = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/\$[^$]*\$/g, " ").toLowerCase();
      const topics = [...new Set(items.map((x) => x.g + "-" + x.l))].sort((a, b) => (LESSON[a] && LESSON[b] ? LESSON[a].g - LESSON[b].g || LESSON[a].l - LESSON[b].l : 0));
      const chips = h("div", { class: "chips", role: "tablist", "aria-label": "Lọc theo trạng thái" });
      const lvSel = h("select", { "aria-label": "Lọc theo mức độ" }, h("option", { value: "" }, "Mọi mức độ"), ["NB", "TH", "VD", "VDC"].map((k) => h("option", { value: k, selected: bLv === k }, LV[k] || k)));
      const tpSel = h("select", { "aria-label": "Lọc theo bài" }, h("option", { value: "" }, "Mọi bài"), topics.map((k) => h("option", { value: k, selected: bTopic === k }, KT.lessonName(k, true))));
      const q = h("input", { type: "search", class: "search", placeholder: "Tìm trong nội dung câu", value: bQuery, "aria-label": "Tìm câu sai" });
      const list = h("div", { class: "booklist" });
      const steps = (b, done) => h("span", { class: "boxes", title: done ? "Đã thuộc" : "Đã ôn đúng " + b + "/4 lần" }, [0, 1, 2, 3].map((i) => h("i", { class: done || i < b ? "on" : "" })));
      const draw = () => {
        chips.innerHTML = "";
        [["all", "Tất cả", items.length], ["due", "Đến hạn", due], ["prog", "Đang ôn", inProg], ["done", "Đã thuộc", mastered]].forEach(([k, l, n]) =>
          chips.append(h("button", { class: bFilter === k ? "on" : "", role: "tab", "aria-selected": String(bFilter === k), onclick: () => { bFilter = k; draw(); } }, l, h("b", {}, String(n)))));
        const s = bQuery.trim().toLowerCase();
        const rows = items.filter((x) => (bFilter === "all" || (bFilter === "due" ? isDue(x) : bFilter === "done" ? x.done : !x.done && !isDue(x)))
          && (!bLv || x.lv === bLv) && (!bTopic || x.g + "-" + x.l === bTopic) && (!s || strip(x.q).includes(s) || KT.lessonName(x.g + "-" + x.l).toLowerCase().includes(s)));
        list.innerHTML = "";
        if (!rows.length) list.append(h("div", { class: "empty-state" }, h("h3", {}, "Không có câu nào khớp"), h("p", {}, "Thử bỏ bớt bộ lọc hoặc đổi từ khoá.")));
        rows.slice(0, 120).forEach((x) => {
          const when = x.done ? h("span", { class: "pill ok" }, "Đã thuộc") : isDue(x) ? h("span", { class: "pill warn" }, "Đến hạn ôn") : h("span", { class: "pill" }, "Ôn lúc " + hm(x.due_at));
          list.append(h("div", { class: "bk-item" + (x.done ? " done" : "") },
            h("div", { class: "bk-meta" }, h("b", {}, KT.lessonName(x.g + "-" + x.l, true)), h("span", { class: "lvl" }, LV[x.lv] || x.lv), h("span", {}, TYPE_SHORT[x.t]),
              x.cw ? h("span", { class: "conftag cw" }, "Tưởng đúng mà sai") : null, x.wrong_n > 1 ? h("span", { class: "pill bad" }, "Sai " + x.wrong_n + " lần") : null,
              h("span", { class: "sp" }), when, steps(x.box, x.done)),
            h("div", { class: "qmini", html: x.q })));
        });
        if (rows.length > 120) list.append(h("p", { class: "sub" }, "Đang hiện 120 trên " + rows.length + " câu. Dùng bộ lọc để thu hẹp."));
        KT.typeset(list, figCache);
      };
      lvSel.addEventListener("change", () => { bLv = lvSel.value; draw(); });
      tpSel.addEventListener("change", () => { bTopic = tpSel.value; draw(); });
      q.addEventListener("input", () => { bQuery = q.value; draw(); });
      body.append(secHead("Danh sách câu sai"), h("div", { class: "toolbar" }, chips, h("div", { class: "tb-r" }, lvSel, tpSel, q)), list);
      const need = [...new Set(items.flatMap((x) => [...(x.q || "").matchAll(/data-fig="([0-9a-f]+)"/g)].map((m) => m[1])))].filter((k) => !figCache[k]);
      if (need.length) { try { Object.assign(figCache, await api.rpc("get_figs", { p_ids: need.slice(0, 200) })); } catch (e) { } }
      draw();
      if (KT.ui) KT.ui.reveal(body);
    }).catch((e) => { body.innerHTML = ""; body.append(h("div", { class: "empty-state" }, h("h3", {}, "Không tải được sổ câu sai"), h("p", {}, e.message || ""), h("button", { class: "btn", onclick: () => renderHome("book") }, "Thử lại"))); });
  }
  const renderBook = () => renderHome("book");

  /* ----- Thành tích: danh hiệu, huy hiệu, chuỗi ngày, vinh danh, thống kê ----- */
  const GEO = /hình|tam giác|tứ giác|đa giác|vectơ|véc|đường tròn|góc|song song|vuông góc|khối|mặt cầu|mặt phẳng|đường thẳng|tọa độ|toạ độ|lăng trụ|chóp|trụ|nón|cầu|đối xứng|định lí thalès|pythagore|đồng dạng/i;
  function maxStreak() {
    const ds = [...new Set((home.history || []).map((r) => { const d = new Date(r.submitted_at); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; }))].sort((a, b) => a - b);
    let best = ds.length ? 1 : 0, run = 1;
    for (let i = 1; i < ds.length; i++) { run = ds[i] - ds[i - 1] === 1 ? run + 1 : 1; best = Math.max(best, run); }
    return Math.max(best, home.streak || 0);
  }
  function badges() {
    const hist = home.history || [], agg = KT.aggMastery(home.mastery);
    const strong = agg.lessons.filter((x) => x.w >= 10 && x.m >= 0.8 && LESSON[x.key]);
    const isGeo = (k) => GEO.test(LESSON[k].cname + " " + LESSON[k].name);
    const nGeo = strong.filter((x) => isGeo(x.key)).length, nAlg = strong.length - nGeo;
    const vd = ["VD", "VDC"].reduce((o, k) => { const v = agg.levels[k]; if (v) { o.m += v.m; o.w += v.w; } return o; }, { m: 0, w: 0 });
    const vdOk = vd.w >= 20 && vd.m / vd.w >= 0.7;
    return [
      { id: "first", ic: "⚑", n: "Bước chân đầu tiên", d: "Nộp bài kiểm tra đầu tiên.", cur: Math.min(hist.length, 1), need: 1 },
      { id: "chamchi", ic: "🐜", n: "Kiến chăm chỉ", d: "Học 7 ngày liên tiếp.", cur: maxStreak(), need: 7, unit: "ngày" },
      { id: "benbi", ic: "⛰", n: "Học tập bền bỉ", d: "Nộp 30 bài.", cur: hist.length, need: 30, unit: "bài" },
      { id: "daiso", ic: "𝑥", n: "Chiến binh Đại số", d: "Vững (từ 80%) 3 bài Đại số, Giải tích hoặc Số học, mỗi bài làm từ 10 câu.", cur: nAlg, need: 3, unit: "bài" },
      { id: "hinhhoc", ic: "△", n: "Bậc thầy Hình học", d: "Vững (từ 80%) 3 bài Hình học, mỗi bài làm từ 10 câu.", cur: nGeo, need: 3, unit: "bài" },
      { id: "thuthach", ic: "⚡", n: "Nhà chinh phục thử thách", d: "Đúng từ 70% câu Vận dụng và Vận dụng cao, tính trên ít nhất 20 câu.", cur: vdOk ? 20 : Math.min(19, Math.round(vd.w)), need: 20, unit: "câu", note: vd.w >= 20 && !vdOk ? "Đã đủ 20 câu, cần đúng từ 70% (hiện " + KT.pct(vd.m / vd.w) + "%)" : null },
      { id: "tuyetdoi", ic: "✦", n: "Điểm tuyệt đối", d: "Đạt 10 điểm ở một bài.", cur: hist.some((r) => +r.score === 10) ? 1 : 0, need: 1 },
      { id: "trinho", ic: "◆", n: "Trí nhớ thép", d: "Thuộc 20 câu trong sổ câu sai.", cur: (home.review || {}).mastered || 0, need: 20, unit: "câu" },
    ].map((b) => Object.assign(b, { ok: b.cur >= b.need }));
  }
  function badgeGrid() {
    const B = badges();
    return h("div", { class: "bgrid" }, B.map((b) => h("article", { class: "badge" + (b.ok ? " ok" : ""), title: b.d },
      h("span", { class: "bd-ic", "aria-hidden": "true" }, b.ic),
      h("div", { class: "bd-tx" }, h("b", {}, b.n), h("span", {}, b.d)),
      b.ok ? h("span", { class: "bd-st" }, svg("check"), "Đã mở khoá")
        : h("div", { class: "bd-prog" }, h("div", { class: "mc-prog" }, h("i", { style: "--w:" + Math.round(Math.min(1, b.cur / b.need) * 100) + "%" })), h("span", {}, b.note || (Math.min(b.cur, b.need) + "/" + b.need + (b.unit ? " " + b.unit : "")))))));
  }
  function streakPanel() {
    const s = home.streak || 0, MS = [3, 7, 14, 30, 60, 100, 200, 365], nx = MS.find((m) => m > s);
    return h("div", { class: "panel streakp" },
      h("div", { class: "sp-top" }, h("div", { class: "sp-fire", "aria-hidden": "true" }, "🔥"), h("div", {}, h("b", { "data-count": s }, KT.num(s)), h("span", {}, "ngày học liên tiếp"))),
      weekGoal(weekDays()),
      h("p", { class: "sub" }, s ? (nx ? "Còn " + (nx - s) + " ngày nữa để đạt mốc " + nx + " ngày. Mỗi ngày chỉ cần nộp một bài là giữ được chuỗi." : "Em đã vượt mọi mốc chuỗi ngày. Quá xuất sắc!") : "Nộp một bài hôm nay để bắt đầu chuỗi ngày học."));
  }
  function journeyList() {
    const I = KT.levelInfo(home.xp), ti = KT.tierOf(I.L), list = h("ol", { class: "tj" });
    KT.TITLES.forEach(([lv, name], i) => {
      const next = KT.TITLES[i + 1], need = KT.lvXp(lv), got = i < ti ? "done" : i === ti ? "now" : "lock";
      list.append(h("li", { class: "tj-" + got }, KT.levelBadge(lv, "md"),
        h("div", { class: "tj-tx" }, h("b", {}, name), h("span", {}, (next ? "Cấp " + lv + "–" + (next[0] - 1) : "Cấp " + lv + " trở lên") + ", từ " + KT.num(need) + " KN")),
        h("span", { class: "tj-st" }, got === "done" ? "✓ Đã đạt" : got === "now" ? "Em đang ở đây" : "Còn " + KT.num(need - home.xp) + " KN")));
    });
    return list;
  }
  function viewAchieve(w) {
    w.append(secHead("Thành tích", "Kinh nghiệm (KN) cộng dồn từ mọi bài em làm và không bao giờ bị trừ."));
    const jp = h("div", { class: "panel jpanel" }, h("h3", {}, "Hành trình danh hiệu"), journeyList());
    w.append(h("div", { class: "ach-top" }, h("div", { class: "ach-l" }, levelCard(), streakPanel()), jp));
    setTimeout(() => { const c = jp.querySelector(".tj-now"); if (c) jp.querySelector(".tj").scrollTop = c.offsetTop - 120; }, 80);
    const B = badges();
    w.append(secHead("Huy hiệu", "Đã mở khoá " + B.filter((b) => b.ok).length + "/" + B.length + ". Điều kiện tính từ bài em đã làm."), badgeGrid());
    if (lboard) w.append(fameBlock());
    // thống kê học tập
    w.append(secHead("Thống kê học tập", "Chỉ tính từ bài em đã nộp."));
    w.append(quickStats());
    const hist = (home.history || []).filter((r) => r.score != null).slice(0, 20).reverse();
    const pts = hist.map((r) => ({ x: new Date(r.submitted_at).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }), y: +r.score, tip: KT.esc(r.title) + "<br><b>" + fmt(r.score) + " điểm</b>, " + KT.dt(r.submitted_at) }));
    const agg = KT.aggMastery(home.mastery, grade);
    const weakRows = agg.lessons.filter((x) => LESSON[x.key]).sort((a, b) => a.m - b.m).slice(0, 8).map((x) => ({ label: KT.lessonName(x.key), m: x.m, sub: Math.round(x.w) + " lượt câu" }));
    w.append(h("div", { class: "stat-grid" },
      h("div", { class: "panel" }, h("h3", {}, "Điểm các bài gần đây"), h("p", { class: "sub" }, "20 bài gần nhất, thang 10. Rê chuột vào từng điểm để xem bài."),
        pts.length ? KT.lineChart(pts, { label: "Điểm các bài gần đây" }) : h("div", { class: "empty-state" }, h("h3", {}, "Chưa có bài nào"), h("p", {}, "Nộp bài đầu tiên để thấy biểu đồ tiến bộ."), linkBtn("Bắt đầu học", "learn"))),
      h("div", { class: "panel" }, h("h3", {}, "Mức nắm vững theo bài, Toán " + grade), h("p", { class: "sub" }, "Bài yếu nhất ở trên. Đổi khối ở mục Học tập."),
        weakRows.length ? KT.hbars(weakRows) : h("div", { class: "empty-state" }, h("h3", {}, "Chưa có dữ liệu Toán " + grade), h("p", {}, "Làm vài bài để hệ thống biết em mạnh, yếu phần nào."))),
      KT.statusLegend()));
    const pr = h("div", { class: "profile" });
    const left = h("div", {});
    left.append(KT.radarPanel("Đa giác năng lực Toán " + grade, "Tổng hợp tất cả bài em đã làm (cả bài giao và tự luyện).", KT.contentAxes(agg.lessons)));
    const sk = KT.skillAxes(agg.levels, agg.types);
    if (sk.length >= 3) left.append(h("div", { style: "height:14px" }), KT.radarPanel("Theo mức độ & dạng câu", "", sk));
    pr.append(left);
    const hp = h("div", { class: "panel" }, h("h3", {}, "Lịch sử làm bài"));
    if (!home.history.length) hp.append(h("div", { class: "empty" }, "Chưa có bài nào."));
    else {
      const ul = h("ul", { class: "hist" });
      home.history.forEach((r) => ul.append(h("li", { class: "click", onclick: () => viewAttempt(r.id, r.kind), tabindex: 0, onkeydown: (e) => { if (e.key === "Enter") viewAttempt(r.id, r.kind); } }, h("span", { class: "sc" }, fmt(r.score)),
        h("div", { class: "ti" }, h("b", {}, r.title), h("span", {}, (r.kind === "Phiếu tô" ? "Bài trên giấy, chấm lúc " : r.kind + (r.assigned ? " (bài giao)" : "") + ", nộp lúc ") + KT.dt(r.submitted_at))))));
      hp.append(ul);
    }
    pr.append(hp); w.append(pr);
  }

  // chúc mừng: lên cấp, xong nhiệm vụ hôm nay, mở khoá huy hiệu mới (mỗi việc chỉ một lần, nhớ trên máy)
  function celebrate() {
    if (!home || !sess) return;
    const key = (k) => "kt_" + k + "_" + sess.code;
    const I = KT.levelInfo(home.xp), prevL = store.get(key("lvl"), null);
    store.set(key("lvl"), I.L);
    if (prevL != null && I.L > prevL) { levelUp(prevL, I); KT.ui && KT.ui.confetti(); return; }
    const ms = home.mission, today = new Date().toDateString();
    if (ms && ms.status === "done" && store.get(key("msok"), null) !== today) {
      store.set(key("msok"), today);
      KT.ui && KT.ui.confetti(); KT.toast("Em đã hoàn thành nhiệm vụ hôm nay và nhận thêm 30 KN thưởng. Giỏi lắm!", "ok");
    }
    const got = badges().filter((b) => b.ok).map((b) => b.id), seen = store.get(key("badges"), null);
    store.set(key("badges"), got);
    if (seen) {
      const fresh = got.filter((id) => !seen.includes(id));
      if (fresh.length) {
        const b = badges().find((x) => x.id === fresh[0]);
        KT.ui && KT.ui.confetti(); KT.toast("Mở khoá huy hiệu mới: " + b.n + (fresh.length > 1 ? " và " + (fresh.length - 1) + " huy hiệu khác" : ""), "ok");
      }
    }
  }

  /* ---------------- thăng cấp + vinh danh ---------------- */
  const greet = () => { const hr = new Date().getHours(); return hr < 11 ? "Chào buổi sáng," : hr < 14 ? "Chào buổi trưa," : hr < 18 ? "Chào buổi chiều," : "Chào buổi tối,"; };
  // việc cần làm: tính từ dữ liệu thật, làm xong việc nào thì việc đó tự biến mất
  function todoBox(liveProm) {
    const box = h("div", { class: "todo" });
    const now = Date.now() + clockSkew, items = [];
    const add = (o) => items.push(o);
    (home.remedials || []).forEach((r) => add({ k: "rem", ic: "!", pri: 0, t: "Làm bài bổ sung bắt buộc", s: remNames(r).join("; "), go: () => startRemedial(r.id), cta: r.doing ? "Làm tiếp" : "Làm ngay" }));
    (home.assignments || []).forEach((a) => {
      const op = new Date(a.opens_at).getTime(), cl = new Date(a.closes_at).getTime();
      if (a.remedial || now < op || now > cl) return;
      if (!a.doing && a.done > 0) return;                  // đã nộp: xong việc
      const left = cl - now, urgent = left < 864e5;
      add({ k: "asg", ic: "✎", pri: urgent ? 1 : 2, urgent, t: (a.doing ? "Làm tiếp bài: " : "Bài thầy giao: ") + a.title,
        s: a.n_q + " câu, " + a.minutes + " phút. Hạn nộp " + KT.dt(a.closes_at) + (urgent ? ", sắp hết hạn" : ""), go: () => openAssignment(a), cta: a.doing ? "Làm tiếp" : "Làm bài" });
    });
    (home.doing || []).forEach((d) => add({ k: "doing", ic: "↻", pri: 2, t: "Làm tiếp: " + d.title, s: "Hết giờ lúc " + KT.dt(d.ends_at), go: () => viewAttempt(d.id), cta: "Làm tiếp" }));
    const ms = home.mission;
    if (!ms || ms.status === "doing") add({ k: "mis", ic: "★", pri: 3, t: "Nhiệm vụ hôm nay", s: ms ? "Em đang làm dở — làm tiếp cho xong nhé" : "Khoảng 12 câu trong 15 phút, giữ chuỗi " + (home.streak || 0) + " ngày học liên tiếp", go: startMission, cta: ms ? "Làm tiếp" : "Bắt đầu" });
    const due = (home.review || {}).due || 0;
    if (due) add({ k: "rev", ic: "⟲", pri: 4, t: "Ôn lại " + Math.min(due, 10) + " câu từng làm sai", s: due + " câu trong sổ câu sai đã đến hạn ôn", go: startReview, cta: "Ôn ngay" });
    const list = h("ul", { class: "todo-l" });
    const head = h("p", { class: "todo-h" });
    const draw = () => {
      items.sort((a, b) => a.pri - b.pri);
      list.innerHTML = ""; head.innerHTML = "";
      if (!items.length) {
        box.classList.add("clear");
        head.append(h("span", { class: "todo-done", html: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M4 22 L17 34 L44 5"/></svg>' }),
          h("span", {}, h("b", {}, "Hôm nay em đã xong hết việc."), h("span", {}, "Muốn học thêm thì chọn một đề tự luyện hoặc xem video ôn tập bên dưới.")));
        return;
      }
      box.classList.remove("clear");
      head.append("Hôm nay em có ", h("b", {}, items.length + " việc"), " cần làm. Làm xong việc nào, việc đó tự biến khỏi danh sách.");
      items.forEach((it, i) => list.append(h("li", { class: "todo-i " + it.k + (it.urgent ? " urgent" : ""), style: "--i:" + i, role: "button", tabindex: "0",
          onclick: it.go, onkeydown: (e) => { if (e.key === "Enter") it.go(); } },
        h("span", { class: "todo-box", "aria-hidden": "true" }),
        h("span", { class: "todo-tx" }, h("b", {}, it.t), h("small", {}, it.s)),
        h("span", { class: "todo-go" }, it.cta))));
    };
    draw();
    box.append(head, list);
    liveProm.then((ls) => { (ls || []).filter((x) => x.status === "live").forEach((x) => items.push({ k: "live", ic: "●", pri: -1, t: "Thầy đang dạy live: " + x.title, s: "Lớp đã bắt đầu, vào ngay để không lỡ bài", go: () => renderLive(x.id), cta: "Vào lớp" }));
      if (items.some((x) => x.k === "live")) { box.classList.remove("clear"); draw(); } });
    return box;
  }
  // đếm số chạy dần lên (hiệu ứng)
  function countUp(el, to, ms = 900) {
    to = +to || 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || to <= 0) { el.textContent = KT.num(to); return; }
    const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = KT.num(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  // thẻ hồ sơ: màu, khung, hiệu ứng theo bậc danh hiệu; KN và danh hiệu cộng dồn, không reset
  function levelCard() {
    const I = KT.levelInfo(home.xp), rk = home.rank || {}, tier = KT.tierOf(I.L), st = home.student || {};
    const total = h("b", {}, "0"), bar = h("i", { style: "width:0%" });
    const card = h("div", { class: "pcard pt" + tier, role: "button", tabindex: "0", title: "Xem hành trình danh hiệu",
      onclick: () => titleJourney(), onkeydown: (e) => { if (e.key === "Enter") titleJourney(); } },
      h("div", { class: "pc-top" },
        KT.levelBadge(I.L, "lg"),
        h("div", { class: "pc-id" },
          h("span", { class: "pc-lv" }, "Cấp " + I.L + ", bậc " + (tier + 1) + " trên 9"),
          h("b", { class: "pc-title" }, I.title),
          h("span", { class: "pc-name" }, st.name + (st.class ? ", lớp " + st.class : "")))),
      h("div", { class: "pc-xp" },
        h("div", { class: "pc-bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(I.need), "aria-valuenow": String(I.cur) }, bar),
        h("span", {}, "Còn " + KT.num(I.toNext) + " KN nữa lên cấp " + (I.L + 1))),
      h("div", { class: "pc-stats" },
        h("div", {}, total, h("span", {}, "KN tích luỹ")),
        h("div", {}, h("b", {}, String(home.streak || 0)), h("span", {}, "ngày liên tiếp")),
        h("div", {}, h("b", {}, rk.all_rank ? "#" + rk.all_rank : "–"), h("span", {}, "hạng toàn trường"))),
      h("div", { class: "pc-foot" }, I.nextTitle ? "Đến cấp " + I.nextTitleAt + " em nhận danh hiệu " + I.nextTitle + "." : "Em đã đạt danh hiệu cao nhất."), h("span", { class: "pc-more" }, "Xem hành trình danh hiệu"));
    requestAnimationFrame(() => setTimeout(() => { bar.style.width = Math.round(I.pct * 100) + "%"; countUp(total, home.xp); }, 250));
    return card;
  }
  // hành trình 9 danh hiệu
  function titleJourney() {
    const I = KT.levelInfo(home.xp), ti = KT.tierOf(I.L);
    const list = h("ol", { class: "tj" });
    KT.TITLES.forEach(([lv, name], i) => {
      const next = KT.TITLES[i + 1], need = KT.lvXp(lv), got = i < ti ? "done" : i === ti ? "now" : "lock";
      const range = next ? "Cấp " + lv + "–" + (next[0] - 1) : "Cấp " + lv + " trở lên";
      list.append(h("li", { class: "tj-" + got, style: "--i:" + i },
        KT.levelBadge(lv, "md"),
        h("div", { class: "tj-tx" }, h("b", {}, name), h("span", {}, range + ", từ " + KT.num(need) + " KN")),
        h("span", { class: "tj-st" }, got === "done" ? "✓ Đã đạt" : got === "now" ? "Em đang ở đây" : "Còn " + KT.num(need - home.xp) + " KN")));
    });
    const close = KT.modal([h("div", { class: "tj-head" }, h("h3", {}, "Hành trình danh hiệu"),
        h("p", { class: "sub" }, "Kinh nghiệm (KN) được cộng dồn từ mọi bài em làm và không bao giờ bị trừ hay làm lại. Danh hiệu đã đạt sẽ theo em mãi. Riêng bảng “Đua top tuần” mới tính lại từ thứ Hai.")),
      list, h("div", { class: "acts" }, h("button", { class: "btn", onclick: () => close() }, "Đóng"))]);
    setTimeout(() => { const cur = list.querySelector(".tj-now"); if (cur) cur.scrollIntoView({ block: "center" }); }, 60);
  }
  function fameBlock() {
    const box = h("div", { class: "fame" });
    const myCls = home.student.class;
    const draw = () => {
      box.innerHTML = "";
      const rk = home.rank || {};
      const T = [["all", "🏆 Tổng tích luỹ"], ["week", "⚡ Đua top tuần"]].concat(myCls ? [["class", "Lớp " + myCls]] : []);
      const tabs = h("div", { class: "filters", role: "tablist" }, T.map(([k, l]) => h("button", { class: fameTab === k ? "on" : "", role: "tab", "aria-selected": String(fameTab === k), onclick: () => { fameTab = k; draw(); } }, l)));
      const key = fameTab === "week" ? "w" : "xp";
      const rows = (fameTab === "week" ? lboard.week : fameTab === "class" ? (lboard.all || []).filter((r) => r.class === myCls) : lboard.all) || [];
      const myRank = fameTab === "week" ? rk.week_rank : fameTab === "all" ? rk.all_rank : null;
      box.append(h("div", { class: "fame-head" }, tabs,
        h("span", { class: "fame-me" }, rk.hidden ? "Em đang được ẩn khỏi bảng vinh danh." : myRank ? "Em đang xếp hạng " + myRank + (fameTab === "week" ? " tuần này, " + KT.num(rk.week_xp) + " KN" : "") : fameTab === "class" ? "Bạn trong lớp em có mặt trong top 50." : "Làm bài để có tên trên bảng.")));
      if (rows.length >= 3) {
        const pod = h("ol", { class: "podium", "aria-label": "Ba bạn dẫn đầu" });
        [1, 0, 2].forEach((i) => { const r = rows[i], L = KT.lvOf(r.xp);
          pod.append(h("li", { class: "pd p" + (i + 1) }, h("span", { class: "pd-rk" }, String(i + 1)), KT.levelBadge(L, "md"), h("b", {}, r.name), h("small", {}, KT.titleOf(L) + (r.class ? ", lớp " + r.class : "")),
            h("span", { class: "pd-xp" }, KT.num(r[key]), " KN"), h("i", { class: "pd-step", "aria-hidden": "true" }))); });
        box.append(pod, KT.rankList(rows.slice(3, 10), key, { start: 3 }));
      } else box.append(KT.rankList(rows.slice(0, 10), key, { empty: fameTab === "week" ? "Tuần mới vừa bắt đầu. Ai làm bài đầu tiên sẽ đứng đầu bảng!" : undefined }));
      box.append(h("p", { class: "fame-note" }, fameTab === "week" ? "Bảng đua top tuần tính lại từ thứ Hai. KN và danh hiệu của em vẫn được giữ nguyên." : "Xếp theo tổng KN tích luỹ từ trước đến nay, không bao giờ reset. Chỉ hiện tên viết tắt."));
    };
    draw();
    return h("div", {}, secHead("Bảng vinh danh", "Các bạn học cùng thầy cô của em."), box);
  }
  function xpBlock(p, fresh) {
    const gained = +p.xp || 0, total = +p.student_xp || 0;
    const I = KT.levelInfo(total), before = KT.lvOf(total - gained);
    const el = h("div", { class: "xpgain" },
      h("div", { class: "xg-n" }, "+", h("span", { "data-count": gained }, KT.num(gained)), h("small", {}, " kinh nghiệm")),
      h("div", { class: "xg-lv" }, KT.levelBadge(I.L, "sm"), h("div", {},
        h("b", {}, "Cấp " + I.L + " · " + I.title),
        h("div", { class: "xpbar" }, h("i", { style: "width:" + Math.round(I.pct * 100) + "%" })),
        h("small", {}, "Còn " + KT.num(I.toNext) + " KN lên cấp " + (I.L + 1)))));
    if (fresh && I.L > before) setTimeout(() => levelUp(before, I), 600);
    return el;
  }
  function levelUp(from, I) {
    const newTitle = KT.titleOf(from) !== I.title;
    const close = KT.modal([h("div", { class: "lvup pt" + KT.tierOf(I.L) },
      h("div", { class: "lvup-burst", "aria-hidden": "true" }, Array.from({ length: 14 }, (_, i) => h("i", { style: "--a:" + (i * 360 / 14) + "deg" }))),
      KT.levelBadge(I.L, "xl"),
      h("h3", {}, "Lên cấp " + I.L + "!"),
      h("p", {}, newTitle ? "Em nhận danh hiệu mới: " : "Danh hiệu của em: ", h("b", {}, I.title)),
      I.nextTitle ? h("p", { class: "sub" }, "Cố lên! Đến cấp " + I.nextTitleAt + " em sẽ là " + I.nextTitle + ".") : null,
      h("div", { class: "acts" }, h("button", { class: "btn acc", onclick: () => close() }, "Tuyệt vời!")))]);
  }

  /* ---------------- nhiệm vụ hôm nay + sổ câu sai ---------------- */
  const hm = (d) => new Date(d).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
  async function startMission() {
    try {
      const p = await rpc("daily_mission", { p_grade: grade });
      lastCtx = null;
      if (p.status === "done") showResult(p); else startExam(p);
    } catch (e) { fail(e); }
  }
  async function startReview() {
    try { const p = await rpc("start_review", { p_n: 10 }); lastCtx = { review: true }; startExam(p); } catch (e) { fail(e); }
  }
  const figCache = {};
  function countsFor(lessons, mixGrades) {
    const set = new Set(lessons), c = { MC: 0, TF: 0, SA: 0 };
    for (const s of stats || []) if (set.has(s.g + "-" + s.l)) c[s.t] += s.n;
    return c;
  }
  function practiceCards(g) {
    const d = CUR[g]; const B = KT.blueprint;
    const cards = h("div", { class: "cards" });
    const cnt = (ls) => { const c = countsFor(ls); return c.MC + c.TF + c.SA; };
    const lsSel = h("select", { "aria-label": "Chọn bài" });
    for (const ch of d.chapters) {
      const og = h("optgroup", { label: "Chương " + romans[ch.no] + ". " + ch.name });
      ch.lessons.forEach((L) => { const n = cnt([g + "-" + L.no]); og.append(h("option", { value: L.no, disabled: n < 3 }, "Bài " + L.no + ". " + L.name + " (" + n + ")")); });
      lsSel.append(og);
    }
    const f1 = [...lsSel.querySelectorAll("option")].find((o) => !o.disabled); if (f1) lsSel.value = f1.value;
    const lsVid = h("div", { class: "vslot" });
    const drawLsVid = () => { lsVid.innerHTML = ""; const k = g + "-" + lsSel.value, b = KT.videoBtn(KT.videosFor(vids, [k]), "Video ôn · " + KT.lessonName(k), "btn ghost vbtn"); if (b) lsVid.append(b); };
    lsSel.addEventListener("change", drawLsVid); drawLsVid();
    cards.append(h("div", { class: "card" }, h("span", { class: "tag" }, "20 phút"), h("h3", {}, "Theo bài"), h("p", {}, g >= 10 ? "10 câu nhiều phương án, 2 đúng/sai, 2 trả lời ngắn." : "Khoảng 14 câu trắc nghiệm của một bài học."),
      h("div", { class: "row stack" }, lsSel, h("button", { class: "btn", disabled: !f1, onclick: () => setup(B.lesson(g, +lsSel.value)) }, "Làm bài"), lsVid)));
    const chSel = h("select", { "aria-label": "Chọn chương" });
    d.chapters.forEach((ch) => { const n = cnt(KT.chapterLessons(g, ch.no)); chSel.append(h("option", { value: ch.no, disabled: n < 5 }, "Chương " + romans[ch.no] + ". " + ch.name + " (" + n + ")")); });
    const f2 = [...chSel.options].find((o) => !o.disabled); if (f2) chSel.value = f2.value;
    cards.append(h("div", { class: "card" }, h("span", { class: "tag" }, "45 phút"), h("h3", {}, "Theo chương"), h("p", {}, "Tổng hợp các bài trong chương."),
      h("div", { class: "row stack" }, chSel, h("button", { class: "btn", disabled: !f2, onclick: () => setup(B.chapter(g, +chSel.value)) }, "Làm bài"))));
    const tb = (code, lab) => { const bp = B.term(g, code); return h("button", { class: "btn", disabled: cnt(bp.lessons) < 6, onclick: () => setup(bp) }, lab); };
    cards.append(h("div", { class: "card" }, h("span", { class: "tag" }, g >= 10 ? "90 phút · 12–4–6" : (g <= 5 ? "40 phút" : "90 phút")), h("h3", {}, "Giữa kì & cuối kì"), h("p", {}, "Đề định kì theo phạm vi từng học kì, thang 10."),
      h("div", { class: "terms" }, tb("GK1", "Giữa kì I"), tb("HK1", "Cuối kì I"), tb("GK2", "Giữa kì II"), tb("HK2", "Cuối kì II"))));
    cards.append(h("div", { class: "card" }, h("span", { class: "tag" }, g <= 5 ? "40 phút" : "90 phút"), h("h3", {}, "Theo khối"), h("p", {}, "Đề tổng hợp cả năm Toán " + g + "."),
      h("div", { class: "row" }, h("button", { class: "btn", disabled: cnt(KT.lessonsOf(g)) < 6, onclick: () => setup(B.grade(g)) }, "Làm đề tổng hợp"))));
    if (g === 5) cards.append(h("div", { class: "card" }, h("span", { class: "tag acc" }, "60 phút"), h("h3", {}, "Ôn thi vào lớp 6"), h("p", {}, "Đề tổng hợp kiến thức Toán lớp 5 (và nâng cao lớp 4) luyện thi trường chất lượng cao."),
      h("div", { class: "row" }, h("button", { class: "btn acc", disabled: cnt(KT.blueprint.ts6().lessons) < 6, onclick: () => setup(B.ts6()) }, "Thi thử"))));
    if (g === 9) cards.append(h("div", { class: "card" }, h("span", { class: "tag acc" }, "90 phút"), h("h3", {}, "Ôn thi vào lớp 10"), h("p", {}, "Đề tổng hợp kiến thức lớp 9 (và một phần lớp 8)."),
      h("div", { class: "row" }, h("button", { class: "btn acc", disabled: cnt(KT.blueprint.ts10().lessons) < 6, onclick: () => setup(B.ts10()) }, "Thi thử"))));
    if (g >= 10) cards.append(h("div", { class: "card" }, h("span", { class: "tag acc" }, "90 phút · 22 câu"), h("h3", {}, "Thi tốt nghiệp THPT"), h("p", {}, "Cấu trúc 2025: 12 câu nhiều phương án, 4 câu đúng/sai, 6 câu trả lời ngắn."),
      h("div", { class: "row" }, h("button", { class: "btn acc", onclick: () => setup(B.tn()) }, "Thi thử"))));
    if (g >= 10) cards.append(dgnlCard());
    const gv = (vids || []).filter((v) => v.g === g);
    if (gv.length) cards.append(h("div", { class: "card" }, h("span", { class: "tag acc" }, gv.length + " video"), h("h3", {}, "Video ôn tập"),
      h("p", {}, "Video thầy giảng lại kiến thức các bài Toán " + g + ". Xem lại trước khi làm bài."),
      h("div", { class: "row" }, h("button", { class: "btn acc", onclick: () => videoLibrary(g) }, "Xem video"))));
    const agg = KT.aggMastery(home.mastery, g);
    const weak = agg.lessons.filter((x) => x.w >= 2 && x.m < 0.8).sort((a, b) => a.m - b.m).slice(0, 3);
    cards.append(h("div", { class: "card" + (weak.length ? "" : " disabled") }, h("span", { class: "tag" }, "Cá nhân hoá"), h("h3", {}, "Bài cải thiện"),
      h("p", {}, weak.length ? "Tập trung vào " + weak.map((x) => "Bài " + LESSON[x.key].l).join(", ") + " — các bài em đang yếu nhất, ưu tiên câu em từng làm sai." : "Làm vài bài lớp " + g + " để hệ thống biết em cần cải thiện phần nào."),
      h("div", { class: "row" }, h("button", { class: "btn", disabled: !weak.length, onclick: () => setup(improveBp(weak.map((x) => x.key))) }, "Làm bài cải thiện"))));
    return cards;
  }
  /* ---------------- thi thử ĐGNL ĐHQG-HCM ---------------- */
  function dgnlCard() {
    const D = KT.DGNL, have = (k) => (dstats && dstats[k] ? dstats[k].n : 0);
    const total = D.secs.reduce((a, x) => a + Math.min(have(x.k), x.n), 0);
    const sel = h("select", { "aria-label": "Chọn phần thi" }, D.secs.map((x) => h("option", { value: x.k, disabled: have(x.k) < 1 }, x.name + " (" + have(x.k) + " câu)")));
    const f = [...sel.options].find((o) => !o.disabled); if (f) sel.value = f.value;
    return h("div", { class: "card dgnl" }, h("span", { class: "tag acc" }, D.minutes + " phút · 120 câu"), h("h3", {}, "Thi thử ĐGNL ĐHQG-HCM"),
      h("p", {}, "Đủ 3 phần theo cấu trúc 2026: Sử dụng ngôn ngữ (Tiếng Việt 30, Tiếng Anh 30), Toán học 30, Tư duy khoa học 30."
        + (total && total < 120 ? " Ngân hàng hiện có " + total + "/120 câu nên đề sẽ ít câu hơn." : "")),
      h("div", { class: "row stack" }, h("button", { class: "btn acc", disabled: !total, onclick: () => startDgnl(KT.blueprint.dgnlFull()) }, "Thi thử đầy đủ"),
        sel, h("button", { class: "btn ghost", disabled: !f, onclick: () => startDgnl(KT.blueprint.dgnlPart(sel.value)) }, "Luyện riêng phần này")));
  }
  function startDgnl(bp) {
    const go = async () => {
      try { const p = await rpc("start_attempt", { p_blueprint: bp }); lastCtx = { bp }; afterStart(); startExam(p); }
      catch (e) { fail(e); }
    };
    if (noCredit()) return creditOut();
    KT.confirm(bp.title, "Đề gồm <b>" + bp.counts.MC + " câu trắc nghiệm</b> (" + esc(KT.bpScope(bp)) + "), làm trong <b>" + bp.minutes + " phút</b>. "
      + "Mỗi lần thi em nhận một đề khác nhau. Đồng hồ vẫn chạy nếu em thoát ra giữa chừng." + creditLine(), "Bắt đầu", go, "Huỷ", { wait: true });
  }
  function improveBp(keys, extra) {
    const g = +keys[0].split("-")[0], one = keys.length === 1;
    return Object.assign({ kind: "Bài cải thiện", grade: g, title: one ? "Luyện tập cải thiện · " + KT.lessonName(keys[0]) : "Bài cải thiện tổng hợp · " + keys.map((k) => "B" + LESSON[k].l).join(", ") + " (Toán " + g + ")",
      lessons: keys, counts: one ? { MC: 8, TF: 2, SA: 2 } : { MC: 10, TF: 3, SA: 3 }, minutes: one ? 20 : 30, prefer_wrong: true }, extra || {});
  }

  /* ---------------- thư viện video của một khối ---------------- */
  function videoLibrary(g) {
    const gv = (vids || []).filter((v) => v.g === g);
    const box = h("div", {});
    for (const ch of CUR[g].chapters) {
      const items = gv.filter((v) => ch.lessons.some((L) => L.no === v.l));
      if (!items.length) continue;
      box.append(h("h4", { class: "vch" }, "Chương " + romans[ch.no] + ". " + ch.name));
      const grid = h("div", { class: "vgrid" });
      items.forEach((v) => grid.append(h("button", { type: "button", class: "vcard", onclick: () => { close(); KT.videoModal(items, "Chương " + romans[ch.no] + ". " + ch.name); } },
        h("span", { class: "vi" }, "▶"), h("span", {}, h("b", {}, v.title || "Video ôn tập"), h("small", {}, KT.lessonName(v.g + "-" + v.l))))));
      box.append(grid);
    }
    const close = KT.modal([h("div", { class: "vhead" }, h("h3", {}, "Video ôn tập · Toán " + g), h("button", { class: "btn ghost sm", onclick: () => close() }, "Đóng")), box], { wide: true });
  }

  /* ---------------- cấu hình đề tự luyện ---------------- */
  function setup(bp) {
    if (noCredit()) return creditOut();
    const av = countsFor(bp.levels ? [] : bp.lessons);
    const avail = bp.levels ? null : av;
    const base = avail ? KT.fitCounts(bp.counts, avail) : bp.counts;
    const inputs = {};
    const fld = (t) => h("div", {}, h("label", { for: "n" + t }, TYPE_SHORT[t]),
      inputs[t] = h("input", { type: "number", id: "n" + t, min: 0, max: 60, value: avail ? Math.min(base[t] || 0, avail[t]) : (base[t] || 0) }),
      avail ? h("div", { class: "avail" }, "Có sẵn: " + avail[t] + " câu") : null);
    const minIn = h("input", { type: "number", id: "nMin", min: 5, max: 180, value: bp.minutes });
    const short = avail ? ["MC", "TF", "SA"].filter((t) => (bp.counts[t] || 0) > avail[t]) : [];
    const close = KT.modal([h("h3", {}, bp.title), h("p", {}, KT.bpScope(bp)),
      short.length ? h("div", { class: "note" }, "Ngân hàng chưa đủ câu cho cấu trúc chuẩn — đề dùng số câu đang có.") : null,
      credit ? h("p", { class: "sub cr-note", html: creditLine() }) : null,
      h("div", { class: "grid3" }, fld("MC"), fld("TF"), fld("SA")),
      h("div", { style: "max-width:160px" }, h("label", { for: "nMin" }, "Thời gian (phút)"), minIn),
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"),
        h("button", { class: "btn", onclick: async (e) => {
          const c = {}; for (const t of ["MC", "TF", "SA"]) c[t] = Math.max(0, Math.min(60, parseInt(inputs[t].value || "0", 10)));
          if (!c.MC && !c.TF && !c.SA) return;
          e.target.disabled = true;
          const b2 = Object.assign({}, bp, { counts: c, minutes: Math.max(5, Math.min(180, parseInt(minIn.value || bp.minutes, 10))) });
          try { const p = await rpc("start_attempt", { p_blueprint: b2 }); close(); lastCtx = { bp }; afterStart(); startExam(p); }
          catch (ex) { e.target.disabled = false; if (ex.data && ex.data.remedial) { close(); remErr(ex); } else fail(ex); }
        } }, "Bắt đầu làm bài"))]);
  }
  async function openAssignment(a) {
    const go = async () => {
      try { const p = await rpc("start_attempt", { p_assignment: a.id }); lastCtx = null; startExam(p); } catch (e) { remErr(e); }
    };
    if (a.doing) return go();
    KT.confirm(a.title, "Bài gồm <b>" + a.n_q + " câu</b>, làm trong <b>" + a.minutes + " phút</b>. Đồng hồ bắt đầu chạy khi em bấm Bắt đầu và vẫn chạy nếu em thoát ra.", "Bắt đầu", go, "Huỷ", { wait: true });
  }
  async function viewAttempt(id, kind) {
    try {
      if (kind === "Phiếu tô") {
        const p = await rpc("omr_attempt", { p_attempt: id });
        if (p.error) throw new Error(p.error);
        const close = KT.modal([KT.omrResult(p), h("p", { class: "muted", style: "margin-top:12px" }, "Xem lại các câu trên đề giấy; hỏi thầy cô nếu em chưa hiểu vì sao sai."),
          h("div", { class: "acts" }, h("button", { class: "btn", onclick: () => close() }, "Đóng"))], { wide: true });
        return;
      }
      const p = await rpc("get_attempt", { p_attempt: id });
      if (p.status === "doing") startExam(p); else showResult(p);
    } catch (e) { fail(e); }
  }


  /* ---------------- báo lỗi câu hỏi ---------------- */
  const reported = new Set(); let reportedLoaded = false;
  function reportDlg(p, it, num, btn) {
    let kind = "key", sug = null;
    const pickBox = h("div", { class: "rep-pick" });
    const drawPick = () => {
      pickBox.innerHTML = "";
      if (kind !== "key") return;
      pickBox.append(h("label", {}, "Theo em, đáp án đúng là:"));
      if (it.t === "MC") {
        const row = h("div", { class: "rep-mc" });
        it.o.forEach((o, i) => row.append(h("button", { type: "button", class: "opt sm" + (sug === i ? " sel" : ""), onclick: () => { sug = i; drawPick(); } }, h("span", { class: "L" }, "ABCD"[i]))));
        pickBox.append(row);
      } else if (it.t === "TF") {
        if (!Array.isArray(sug)) sug = Array.isArray(it.ans) ? it.ans.map((x) => (x == null ? null : x)) : [null, null, null, null];
        it.o.forEach((o, i) => pickBox.append(h("div", { class: "rep-tf" }, h("b", {}, "abcd"[i] + ")"),
          h("button", { type: "button", class: "t" + (sug[i] === true ? " on" : ""), onclick: () => { sug[i] = true; drawPick(); } }, "Đúng"),
          h("button", { type: "button", class: "f" + (sug[i] === false ? " on" : ""), onclick: () => { sug[i] = false; drawPick(); } }, "Sai"))));
      } else {
        const inp = h("input", { type: "text", value: sug ?? "", placeholder: "Đáp số em tính được", oninput: (e) => (sug = e.target.value) });
        pickBox.append(inp);
      }
    };
    const kinds = [["key", "Đáp án bị sai"], ["question", "Đề sai hoặc thiếu dữ kiện"], ["other", "Lỗi khác (hình, chữ, lời giải…)"]];
    const radios = h("div", { class: "rep-kinds" }, kinds.map(([v, l]) => h("label", { class: "chk" }, h("input", { type: "radio", name: "repk", value: v, checked: v === kind, onchange: () => { kind = v; drawPick(); } }), l)));
    const note = h("textarea", { rows: 3, maxlength: 500, placeholder: "Em giải thích ngắn gọn vì sao (không bắt buộc)" });
    drawPick();
    const close = KT.modal([h("h3", {}, "Báo lỗi câu " + (num + 1)), h("p", {}, "Thầy sẽ kiểm tra lại. Nếu đúng là câu bị lỗi, em được cộng 20 điểm kinh nghiệm và bài của em được chấm lại."),
      radios, pickBox, h("label", {}, "Ghi chú"), note,
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Huỷ"),
        h("button", { class: "btn", onclick: async (e) => {
          let s = null;
          if (kind === "key") {
            if (it.t === "MC") { if (sug == null) return KT.toast("Em chọn đáp án em cho là đúng.", "bad"); s = sug; }
            else if (it.t === "TF") { if (!Array.isArray(sug) || sug.some((x) => x == null)) return KT.toast("Em chọn Đúng/Sai cho cả 4 ý.", "bad"); s = sug; }
            else { if (!String(sug || "").trim()) return KT.toast("Em nhập đáp số em tính được.", "bad"); s = String(sug).trim(); }
          } else if (!note.value.trim()) return KT.toast("Em ghi ngắn gọn lỗi ở đâu nhé.", "bad");
          e.target.disabled = true;
          try {
            await rpc("report_question", { p_attempt: p.id, p_idx: it.idx, p_kind: kind, p_suggest: s, p_note: note.value });
            close(); reported.add(it.qid);
            btn.textContent = "✓ Đã báo lỗi"; btn.disabled = true; btn.classList.add("done");
            KT.toast("Cảm ơn em! Thầy sẽ kiểm tra lại câu này.", "ok");
          } catch (ex) { e.target.disabled = false; fail(ex); }
        } }, "Gửi báo lỗi"))]);
  }

  /* ---------------- bài bổ sung ---------------- */
  const remNames = (r) => (r.detail && r.detail.length ? r.detail : (r.lessons || []).map((k) => ({ key: k })))
    .map((d) => KT.lessonName(d.key, true) + (d.m != null ? " (" + pct(d.m) + "%)" : ""));
  async function startRemedial(id) {
    try { const p = await rpc("start_remedial", { p_id: id }); lastCtx = null; if (p.status === "done") showResult(p); else startExam(p); }
    catch (e) { fail(e); if (sess) renderHome(); }
  }
  function remErr(e) {
    const rid = e && e.data && e.data.remedial;
    if (!rid) return fail(e);
    KT.confirm("Cần làm bài bổ sung trước", "Ở lần kiểm tra trước, em còn yếu một số bài học. Em hãy làm <b>bài bổ sung khoảng 10 câu</b> mức nhận biết – thông hiểu (20 phút) để củng cố, sau đó mới làm lại được bài kiểm tra.", "Làm bài bổ sung", () => startRemedial(rid), "Huỷ", { wait: true });
  }
  function remedialBlock() {
    const box = h("div", { class: "remblock" }, h("div", { class: "rb-head" }, h("h2", {}, "Bài bổ sung cần làm"),
      h("p", {}, "Làm xong bài bổ sung thì em mới làm lại được bài kiểm tra tương ứng.")));
    home.remedials.forEach((r) => box.append(h("div", { class: "rb-item" },
      h("div", { class: "tx" }, h("b", {}, "Củng cố: " + remNames(r).join("; ")),
        h("span", {}, "Từ bài: " + (r.src_title || "") + (r.src_score != null ? " · " + fmt(r.src_score) + " điểm" : "") + " · " + KT.dt(r.created_at))),
      h("div", { class: "rb-acts" }, vSlot(r.lessons || [], "Video ôn trước khi làm bài bổ sung"),
        h("button", { class: "btn acc sm", onclick: () => startRemedial(r.id) }, r.doing ? "Làm tiếp" : "Làm bài bổ sung")))));
    return box;
  }
  function remedialCard(r, p) {
    const names = remNames(r);
    const retake = (r.retake_left || 0) > 0;
    if (r.status === "done") return h("div", { class: "remcard done" }, h("div", { class: "ic", "aria-hidden": "true" }, "✓"),
      h("div", { class: "tx" }, h("h3", {}, "Đã hoàn thành bài bổ sung"), h("p", {}, "Em đã củng cố " + names.join("; ") + (r.score != null ? " — đạt " + fmt(r.score) + " điểm." : ".") + (retake ? " Em có thể làm lại bài kiểm tra." : ""))),
      r.attempt_id ? h("button", { class: "btn ghost sm", onclick: () => viewAttempt(r.attempt_id) }, "Xem bài bổ sung") : null);
    return h("div", { class: "remcard" }, h("div", { class: "ic", "aria-hidden": "true" }, "!"),
      h("div", { class: "tx" }, h("h3", {}, "Bài bổ sung bắt buộc"),
        h("p", {}, "Em đang yếu: ", h("b", {}, names.join("; ")), ". Thầy giao khoảng 10 câu mức nhận biết – thông hiểu của " + (names.length > 1 ? "các bài này" : "bài này") + " (20 phút) để em củng cố."),
        h("p", { class: "muted" }, retake ? "Em cần hoàn thành bài bổ sung trước khi làm lại bài kiểm tra." : "Bài kiểm tra này đã hết lượt làm, nhưng em vẫn nên làm bài bổ sung để không bị hổng kiến thức.")),
      h("div", { class: "rb-acts" }, vSlot(r.lessons || [], "Xem video ôn trước khi làm bài bổ sung", "btn ghost vbtn"),
        h("button", { class: "btn acc", onclick: () => startRemedial(r.id) }, r.doing ? "Làm tiếp" : "Làm bài bổ sung ngay")));
  }
  function remDoneBlock(p) {
    const r = p.remedial_of;
    const box = h("div", { class: "remcard done" }, h("div", { class: "ic", "aria-hidden": "true" }, "✓"),
      h("div", { class: "tx" }, h("h3", {}, "Hoàn thành bài bổ sung!"), h("p", {}, "Em vừa củng cố " + remNames(r).join("; ") + ". Bây giờ em có thể làm lại bài kiểm tra “" + (r.src_title || "") + "”.")));
    const btn = h("button", { class: "btn acc", onclick: async () => {
      btn.disabled = true;
      try {
        let pp;
        if (r.assignment_id) pp = await rpc("start_attempt", { p_assignment: r.assignment_id });
        else if (r.src_bp) pp = await rpc("start_attempt", { p_blueprint: r.src_bp });
        else return;
        lastCtx = r.src_bp ? { bp: r.src_bp } : null; startExam(pp);
      } catch (e) { btn.disabled = false; remErr(e); }
    } }, "Làm lại bài kiểm tra");
    if ((r.retake_left || 0) > 0 && (r.assignment_id || r.src_bp)) box.append(btn);
    else if (r.assignment_id) box.querySelector("p").textContent = "Em vừa củng cố " + remNames(r).join("; ") + ". Bài kiểm tra “" + (r.src_title || "") + "” đã hết lượt làm hoặc đã đóng.";
    return box;
  }

  /* ---------------- làm bài ---------------- */
  const localKey = () => "kt_ans_" + cur.id;
  function startExam(p) {
    cur = p; dirty = new Set();
    clockSkew = new Date(p.server_now).getTime() - Date.now();
    const backup = store.get(localKey(), null);        // khôi phục câu trả lời chưa kịp gửi
    if (backup) for (const [idx, a] of Object.entries(backup)) { const it = cur.items.find((x) => x.idx === +idx); if (it) { it.ans = a; dirty.add(+idx); } }
    renderExam();
    if (dirty.size) scheduleSave(200);
  }
  function onChange(it, flagOnly) {
    if (!flagOnly) {
      dirty.add(it.idx);
      const b = store.get(localKey(), {}); b[it.idx] = it.ans; store.set(localKey(), b);
      scheduleSave(1200);
    }
    updNav();
  }
  function scheduleSave(ms) { clearTimeout(saveTimer); saveTimer = setTimeout(flush, ms); }
  const saveEl = h("span", { class: "savest" });
  function setSave(s, cls) { saveEl.textContent = s; saveEl.className = "savest " + (cls || ""); }
  async function flush() {
    if (!cur || cur.status !== "doing" || !dirty.size || saving) return;
    saving = true;
    const idxs = [...dirty]; dirty.clear();
    const payload = idxs.map((i) => { const it = cur.items.find((x) => x.idx === i); return { idx: i, ans: it.ans ?? null, conf: it.conf ?? null }; });
    setSave("Đang lưu…");
    try {
      const r = await rpc("save_answers", { p_attempt: cur.id, p_answers: payload });
      takeEnd(r);
      setSave("Đã lưu ✓", "ok");
      const b = store.get(localKey(), {}); idxs.forEach((i) => { if (!dirty.has(i)) delete b[i]; }); store.set(localKey(), b);
    } catch (e) {
      idxs.forEach((i) => dirty.add(i));
      if (e.data && e.data.closed) { setSave("Bài đã đóng", "bad"); submit(true); }
      else { setSave("Mất kết nối — sẽ thử lại", "bad"); scheduleSave(4000); }
      if (/SESSION_EXPIRED/.test(e.message)) fail(e);
    }
    saving = false;
    if (dirty.size) scheduleSave(1500);
  }
  let updNav = () => { };
  function renderExam() {
    stopTimers(); window.scrollTo(0, 0); app.innerHTML = ""; setWho();
    const timerEl = h("span", { class: "timer", role: "timer" }, "--:--");
    const progEl = h("span", { class: "prog" });
    setSave("Đã lưu ✓", "ok");
    const guardEl = h("span", { class: "guard", title: "Mỗi lần em chuyển sang tab hoặc ứng dụng khác đều được ghi lại và thầy sẽ thấy." });
    const head = h("div", { class: "exam-head" }, h("div", { class: "wrap" }, h("h2", {}, cur.title), guardEl, saveEl, progEl, timerEl,
      window.KHCalc ? h("button", { type: "button", class: "btn ghost sm", title: "Mở máy tính Casio fx-580VN X ngay khi làm bài", onclick: () => window.KHCalc.open() }, "🧮 Máy tính") : null,
      h("button", { class: "btn acc sm", onclick: askSubmit }, "Nộp bài")));
    // hiển thị từng câu một: trả lời xong mới sang câu tiếp theo (không xem được cả đề cùng lúc)
    const n = cur.items.length;
    const reach = () => { let i = 0; while (i < n && KT.answered(cur.items[i]) === 2) i++; return Math.min(i, n - 1); };
    let pos = reach();
    const rng = cur.exam ? KT.groupRange(cur.items) : {};
    const stage = h("div", { class: "one-q" });
    const hint = h("span", { class: "onehint" });
    const prevB = h("button", { type: "button", class: "btn ghost", onclick: () => go(pos - 1) }, "← Câu trước");
    const nextB = h("button", { type: "button", class: "btn", onclick: () => (pos === n - 1 ? askSubmit() : go(pos + 1)) }, "Câu tiếp theo →");
    const go = (i) => {
      if (i < 0 || i >= n || i === pos) return;
      if (i > reach()) return KT.toast("Em trả lời xong câu " + (reach() + 1) + " mới sang được câu tiếp theo.", "bad");
      pos = i; draw();
    };
    const sectionLabel = (it) => {
      if (cur.exam) { const S = KT.dgnlSec(it.sec); return S.part + " · " + S.name; }
      return PART[it.t] + ". " + TYPES[it.t];
    };
    const draw = () => {
      stage.innerHTML = "";
      const it = cur.items[pos];
      stage.append(h("div", { class: "one-top" }, h("span", { class: "one-sec" }, sectionLabel(it)), h("span", { class: "one-pos" }, "Câu " + (pos + 1) + " / " + n)));
      if (it.grp && cur.passages && cur.passages[it.grp]) stage.append(KT.passageBlock(cur.passages[it.grp], rng[it.grp][0], rng[it.grp][1]));
      stage.append(KT.qBlock(it, pos, "exam", onChange));
      KT.typeset(stage, cur.figs);
      updNav();
      const top = stage.getBoundingClientRect().top + window.scrollY - 150;
      if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    };
    const grid = h("div", { class: "navgrid" });
    cur.items.forEach((it, i) => grid.append(h("button", { type: "button", onclick: () => go(i) }, String(i + 1))));
    const nav = h("aside", { class: "navbox" }, h("h4", {}, "Danh sách câu"), grid,
      h("div", { class: "legend" }, h("span", {}, h("i", { style: "background:var(--brand)" }), "Đã làm"), h("span", {}, h("i", { style: "background:var(--surface-2);border:1px solid var(--line-2)" }), "Chưa làm"), h("span", {}, h("i", { style: "background:var(--accent)" }), "Đánh dấu")),
      h("p", { class: "sub", style: "margin:8px 0 12px;font-size:12.5px" }, "Mỗi lần chỉ hiện một câu. Em trả lời xong mới sang được câu tiếp theo; có thể quay lại các câu đã làm."),
      h("button", { class: "btn acc", onclick: askSubmit }, "Nộp bài"));
    updNav = () => {
      let done = 0; const r = reach();
      cur.items.forEach((it, i) => { const a = KT.answered(it); if (a === 2) done++;
        grid.children[i].className = (a === 2 ? "done" : "") + (it.flag ? " flagged" : "") + (i === pos ? " cur" : "") + (i > r ? " locked" : "");
        grid.children[i].disabled = i > r; });
      progEl.textContent = "Đã làm " + done + "/" + n;
      const ok = KT.answered(cur.items[pos]) === 2;
      prevB.disabled = pos === 0;
      nextB.textContent = pos === n - 1 ? "Nộp bài" : "Câu tiếp theo →";
      nextB.className = "btn" + (pos === n - 1 ? " acc" : "");
      nextB.disabled = !ok && pos < n - 1;
      hint.textContent = ok ? "" : cur.items[pos].t === "TF" ? "Chọn Đúng/Sai cho cả 4 ý để sang câu tiếp theo." : cur.items[pos].t === "SA" ? "Nhập đáp số để sang câu tiếp theo." : "Chọn một phương án để sang câu tiếp theo.";
    };
    const list = h("div", {}, stage, h("div", { class: "one-nav" }, prevB, hint, nextB));
    app.append(head, h("div", { class: "wrap exam-grid" }, h("div", {}, list), nav));
    draw();
    startGuard(guardEl);
    examEnd = new Date(cur.ends_at).getTime();
    let checking = false;
    const tick = async () => {
      const left = Math.max(0, examEnd - (Date.now() + clockSkew));
      const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
      timerEl.textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
      timerEl.classList.toggle("low", left < 5 * 60000);
      if (left <= 0 && !checking) {
        checking = true; const before = examEnd; await beat(); checking = false;   // hỏi lại lần cuối: có thể thầy vừa cộng giờ
        if (examEnd > before && examEnd - (Date.now() + clockSkew) > 0) return;
        stopTimers(); submit(true);
      }
    };
    tick(); timerId = setInterval(tick, 1000); beatId = setInterval(beat, 45000);
  }
  function askSubmit() {
    const miss = cur.items.filter((it) => KT.answered(it) < 2).length;
    KT.confirm("Nộp bài?", miss ? "Em còn <b>" + miss + "</b> câu chưa làm xong. Nộp bài luôn?" : "Em đã làm hết các câu. Nộp bài để xem kết quả.", "Nộp bài", () => submit(false), "Làm tiếp");
  }
  async function submit(auto, tries = 0) {
    stopTimers();
    if (!cur || cur.status !== "doing") return;
    const all = cur.items.map((it) => ({ idx: it.idx, ans: it.ans ?? null, conf: it.conf ?? null }));
    app.querySelectorAll(".exam-head .btn, .navbox .btn").forEach((b) => (b.disabled = true));
    setSave("Đang nộp bài…");
    try {
      const p = await rpc("submit_attempt", { p_attempt: cur.id, p_answers: all });
      store.del(localKey()); store.del("kt_focus_" + cur.id); cur = null;
      showResult(p, auto, true);
    } catch (e) {
      if (/SESSION_EXPIRED/.test(e.message)) return fail(e);
      setSave("Chưa nộp được — đang thử lại…", "bad");
      if (tries < 20) setTimeout(() => submit(auto, tries + 1), 3000);
      else KT.toast("Không nộp được bài. Kiểm tra mạng rồi bấm Nộp bài lần nữa.", "bad");
      app.querySelectorAll(".exam-head .btn, .navbox .btn").forEach((b) => (b.disabled = false));
    }
  }

  /* ---------------- kết quả ---------------- */
  function showResult(p, auto, fresh) {
    stopTimers(); cur = null; window.scrollTo(0, 0); app.innerHTML = ""; setWho();
    if (p.exam) return dgnlResult(p, auto, fresh);
    const ev = KT.evalPayload(p);
    const w = h("section", { class: "wrap" });
    const s = +p.score;
    const rank = s >= 9 ? "Xuất sắc" : s >= 8 ? "Giỏi" : s >= 6.5 ? "Khá" : s >= 5 ? "Trung bình" : s >= 3.5 ? "Yếu" : "Kém";
    const nOk = p.items.filter((r) => r.status === "ok").length;
    const dur = Math.round((new Date(p.submitted_at) - new Date(p.started_at)) / 1000);
    w.append(h("div", { class: "review-t", style: "margin-top:24px" }, h("h2", { style: "margin:0;font-size:22px" }, p.title), h("span", { class: "sp" }),
      h("button", { class: "btn ghost sm", onclick: renderHome }, "Về trang chủ"),
      lastCtx && lastCtx.bp && lastCtx.bp.paper ? h("button", { class: "btn ghost sm", onclick: () => go("learn") }, "Chọn đề khác") : null,
      lastCtx && lastCtx.bp && /^[0-9a-f]{12}$/.test(String(lastCtx.bp.paper || "")) ? h("button", { class: "btn ghost sm", onclick: () => shareLink({ heading: "Mời bạn làm đề này", title: p.title,
        text: "Mình vừa làm đề “" + p.title + "” được " + fmt(+p.score) + " điểm. Bạn thử làm xem được mấy điểm nhé!", url: "https://kienhoctoan.vn/de/de-" + lastCtx.bp.paper }) }, "📤 Mời bạn làm đề này") : null,
      lastCtx && lastCtx.bp && lastCtx.bp.paper ? h("button", { class: "btn sm", onclick: async (e) => {
        e.currentTarget.disabled = true; const bp = lastCtx.bp; delete paperCache[bp.grade];
        if (noCredit()) { e.target.disabled = false; return creditOut(); }
        try { const r = await rpc("start_attempt", { p_blueprint: bp }); lastCtx = { bp }; afterStart(); startExam(r); } catch (ex) { e.target.disabled = false; fail(ex); } } }, "Làm lại đề này") : null,
      lastCtx && lastCtx.bp && !lastCtx.bp.paper ? h("button", { class: "btn sm", onclick: () => (lastCtx.bp.exam ? startDgnl(lastCtx.bp) : setup(lastCtx.bp)) }, "Làm đề khác cùng loại") : null));
    if (auto) w.append(h("div", { class: "note" }, "Hết giờ — bài đã được nộp tự động."));
    const nRv = p.items.filter((x) => x.rv), nWrong = p.items.filter((x) => !x.rv && (x.status === "bad" || x.status === "part")).length;
    if (nRv.length || nWrong) {
      const okRv = nRv.filter((x) => x.status === "ok").length, badRv = nRv.filter((x) => x.status === "bad" || x.status === "part").length, skRv = nRv.length - okRv - badRv;
      const parts = [];
      if (okRv) parts.push(okRv + " câu đúng được hẹn ôn xa hơn");
      if (badRv) parts.push(badRv + " câu sai quay lại ôn từ ngày mai");
      if (skRv) parts.push(skRv + " câu bỏ trống vẫn chờ em ôn");
      const txt = (nRv.length ? "Câu ôn lại: đúng " + okRv + "/" + nRv.length + (parts.length ? ". " + parts.join(", ") : "") + ". " : "")
        + (nWrong ? nWrong + " câu sai đã vào Sổ câu sai, em sẽ được nhắc ôn lại từ ngày mai." : "");
      w.append(h("div", { class: "bknote" }, h("span", {}, txt), h("button", { class: "btn ghost sm", onclick: renderBook }, "Xem sổ")));
    }
    const kp = h("div", { class: "kpis" });
    kp.append(kpi(nOk + "/" + p.items.length, "Câu đúng hoàn toàn", nOk / p.items.length));
    for (const t of ["MC", "TF", "SA"]) {
      const its = p.items.filter((x) => x.t === t); if (!its.length) continue;
      const a = its.reduce((x, it) => x + it.pts[0], 0), b = its.reduce((x, it) => x + it.pts[1], 0);
      kp.append(kpi(fmt(a) + " / " + fmt(b) + " đ", PART[t] + " · " + TYPE_SHORT[t], a / b));
    }
    kp.append(kpi(Math.floor(dur / 60) + ":" + String(dur % 60).padStart(2, "0"), "Thời gian làm bài (phút:giây)", null));
    w.append(h("div", { class: "res-top" }, h("div", { class: "score" }, h("div", { class: "big" }, fmt(s), h("small", {}, " /10")), h("div", { class: "lab" }, (sess ? sess.name : "") + " · " + p.kind), h("div", { class: "rank" }, "Xếp loại: " + rank)), kp));
    if (p.xp != null) w.append(xpBlock(p, fresh));
    if (p.remedial_of) w.append(remDoneBlock(p));
    const multiG0 = new Set(p.items.map((x) => x.g)).size > 1;
    const lRows = Object.entries(ev.byL).map(([k, v]) => ({ label: KT.lessonName(k, multiG0), m: v.m / v.w, sub: v.ok + "/" + v.n + " câu đúng hoàn toàn" })).sort((a, b) => a.m - b.m);
    if (lRows.length) {
      w.append(h("div", { class: "section-t" }, "Phân tích theo bài học"));
      const vbox = h("div", {});
      w.append(h("div", { class: "panel" }, h("p", { class: "muted", style: "margin:0 0 12px" }, "Tỉ lệ điểm em đạt được ở từng bài trong đề này (bài yếu nhất ở trên)."), KT.hbars(lRows), KT.statusLegend(), vbox));
      const weakKeys = Object.entries(ev.byL).filter(([, v]) => v.m / v.w < 0.8).sort((a, b) => a[1].m / a[1].w - b[1].m / b[1].w).map(([k]) => k);
      loadVids().then((v) => {
        const chips = weakKeys.map((k) => { const list = KT.videosFor(v, [k]); if (!list.length) return null;
          return h("button", { type: "button", class: "btn ghost sm vbtn", onclick: () => KT.videoModal(list, "Video ôn · " + KT.lessonName(k, multiG0)) },
            "▶ " + (multiG0 ? "Lớp " + k.split("-")[0] + " · " : "") + "Bài " + k.split("-")[1] + (list.length > 1 ? " (" + list.length + " video)" : "")); }).filter(Boolean);
        if (!chips.length) return;
        vbox.append(h("div", { class: "vtip" }, h("b", {}, "Xem lại video bài em còn yếu:"), h("div", { class: "vchips" }, chips)));
      });
    }
    if (p.remedial) w.append(remedialCard(p.remedial, p));

    // đa giác
    w.append(h("div", { class: "section-t" }, "Thống kê đa giác điểm mạnh – điểm yếu"));
    const lessonList = Object.entries(ev.byL).map(([k, v]) => ({ key: k, m: v.m / v.w, w: v.w }));
    const cAx = KT.contentAxes(lessonList);
    const prof = home ? KT.aggMastery(home.mastery) : null;
    const profAx = prof ? Object.fromEntries(KT.contentAxes(prof.lessons).map((a) => [a.key, a.m])) : {};
    const hasProf = prof && prof.lessons.length;
    const sAx = KT.skillAxes(ev.byLv, ev.byT);
    const profS = prof ? Object.fromEntries(KT.skillAxes(prof.levels, prof.types).map((a) => [a.key, a.m])) : {};
    const multiG = new Set(p.items.map((x) => x.g)).size > 1;
    w.append(h("div", { class: "radars" },
      KT.radarPanel("Theo nội dung kiến thức", cAx.length && cAx[0].key.includes("C") ? "Gom theo chương" : "Theo từng bài học", cAx, hasProf ? cAx.map((a) => ({ v: profAx[a.key] })) : null, hasProf ? "Trung bình các bài trước" : null),
      KT.radarPanel("Theo mức độ & dạng câu", "Nhận biết → Vận dụng cao; ba dạng câu hỏi", sAx, hasProf ? sAx.map((a) => ({ v: profS[a.key] })) : null, hasProf ? "Trung bình các bài trước" : null)));
    const all = cAx.map((a) => ({ name: a.full, m: a.m })).concat(sAx.map((a) => ({ name: (LV[a.key] ? "Mức " : "Dạng ") + a.label.toLowerCase(), m: a.m })));
    const strong = all.filter((x) => x.m >= 0.8).sort((a, b) => b.m - a.m), weakA = all.filter((x) => x.m < 0.6).sort((a, b) => a.m - b.m);
    const li = (x, cls, lab) => h("li", {}, h("span", { class: "nm" }, x.name), h("span", { class: "pill " + cls }, lab), h("span", { class: "pct" }, pct(x.m) + "%"));
    w.append(h("div", { class: "sw-list" },
      h("div", { class: "panel" }, h("h3", {}, "Điểm mạnh"), strong.length ? h("ul", {}, strong.slice(0, 6).map((x) => li(x, "ok", "Vững"))) : h("div", { class: "empty" }, "Chưa có nội dung đạt từ 80% trở lên.")),
      h("div", { class: "panel" }, h("h3", {}, "Cần cải thiện"), weakA.length ? h("ul", {}, weakA.slice(0, 6).map((x) => li(x, x.m < 0.35 ? "bad" : "warn", x.m < 0.35 ? "Hổng" : "Chưa chắc"))) : h("div", { class: "empty" }, "Không có nội dung dưới 60%. Rất tốt!"))));

    // độ chắc chắn
    const withConf = p.items.filter((x) => x.conf === 0 || x.conf === 1);
    if (withConf.length) {
      const isOk = (x) => x.status === "ok";
      const cnt = (c, ok) => withConf.filter((x) => x.conf === c && isOk(x) === ok).length;
      const cw = cnt(1, false);
      const cell = (n, l, d, cls) => h("div", { class: "cq " + cls }, h("b", {}, String(n)), h("span", {}, l), h("small", {}, d));
      w.append(h("div", { class: "section-t" }, "Em có thực sự chắc chắn?"));
      w.append(h("div", { class: "confgrid" },
        cell(cnt(1, true), "Chắc chắn và đúng", "Kiến thức vững", "ok"),
        cell(cw, "Chắc chắn nhưng sai", "Hiểu nhầm, cần xem kĩ lời giải", "cw"),
        cell(cnt(0, true), "Đoán mà đúng", "Chưa thực sự vững, nên ôn lại", "guess"),
        cell(cnt(0, false), "Đoán và sai", "Phần em cần học thêm", "bad")));
      if (withConf.length < p.items.length) w.append(h("p", { class: "foot", style: "padding:8px 0 0;text-align:left" }, (p.items.length - withConf.length) + " câu em chưa chọn mức chắc chắn."));
    }

    // đề xuất
    w.append(h("div", { class: "section-t" }, "Đề xuất bài cải thiện"));
    const rb = h("div", { class: "recs" });
    recs(p, ev, multiG).forEach((r) => rb.append(h("div", { class: "rec" }, h("div", { class: "tx" }, h("b", {}, r.title), h("span", {}, r.text)), h("button", { class: "btn acc sm", onclick: () => setup(r.bp) }, r.label))));
    w.append(rb);

    // xem lại
    w.append(h("div", { class: "section-t" }, "Xem lại bài làm" + (p.keys ? " & đáp án" : "")));
    if (!p.keys) w.append(h("div", { class: "note" }, "Giáo viên chưa cho xem đáp án của bài này."));
    const rv = reviewList(p, multiG);
    w.append(...rv.el);
    w.append(h("p", { class: "foot" }, "* Mức độ có dấu sao là mức ước lượng."));
    app.append(w); rv.show(() => true); KT.typeset(w, p.figs);
    // làm mới hồ sơ ngầm
    rpc("student_home").then((d) => (home = d)).catch(() => { });
  }
  function reviewList(p, multiG) {
    const fl = h("div", { class: "filters" }), listBox = h("div", { style: "margin-top:12px" });
    const mk = (lab, f) => h("button", { onclick: (e) => { fl.querySelectorAll("button").forEach((b) => b.classList.remove("on")); e.target.classList.add("on"); show(f); } }, lab);
    fl.append(mk("Tất cả", () => true), mk("Sai / chưa đủ", (r) => r.status === "bad" || r.status === "part"), mk("Chưa làm", (r) => r.status === "skip"), mk("Đúng", (r) => r.status === "ok"));
    if (p.items.some((r) => r.conf === 1 && (r.status === "bad" || r.status === "part"))) fl.append(mk("Tưởng đúng mà sai", (r) => r.conf === 1 && (r.status === "bad" || r.status === "part")));
    if (p.exam) KT.DGNL.secs.filter((S) => p.items.some((x) => x.sec === S.k)).forEach((S) => fl.append(mk(S.name, (r) => r.sec === S.k)));
    fl.firstChild.classList.add("on");
    const canRep = p.status === "done" && !!sess;
    const rng = KT.groupRange(p.items);
    const show = (f) => {
      listBox.innerHTML = ""; const seen = new Set();
      p.items.forEach((it, i) => {
        if (!f(it)) return;
        if (it.grp && !seen.has(it.grp) && p.passages && p.passages[it.grp]) { seen.add(it.grp); listBox.append(KT.passageBlock(p.passages[it.grp], rng[it.grp][0], rng[it.grp][1])); }
        listBox.append(KT.qBlock(it, i, "review", null, { withGrade: multiG, pts: p.exam ? null : it.pts, onReport: canRep ? (x, btn) => reportDlg(p, x, i, btn) : null, reported: reported.has(it.qid) }));
      });
      if (!listBox.children.length) listBox.append(h("div", { class: "empty" }, "Không có câu nào."));
      KT.typeset(listBox, p.figs);
    };
    if (canRep && !reportedLoaded) rpc("my_reports").then((rs) => { reportedLoaded = true; (rs || []).forEach((r) => r.status === "open" && reported.add(r.qid));
      if (reported.size && fl.querySelector(".on")) fl.querySelector(".on").click(); }).catch(() => { });
    return { el: [fl, listBox], show };
  }
  function dgnlResult(p, auto, fresh) {
    const ev = KT.evalPayload(p);
    const w = h("section", { class: "wrap" });
    const n = p.items.length, nOk = p.items.filter((r) => r.status === "ok").length, nSkip = p.items.filter((r) => r.status === "skip").length;
    const full = n >= 100, scale = Math.round(nOk * 10);
    const dur = Math.round((new Date(p.submitted_at) - new Date(p.started_at)) / 1000);
    w.append(h("div", { class: "review-t", style: "margin-top:24px" }, h("h2", { style: "margin:0;font-size:22px" }, p.title), h("span", { class: "sp" }),
      h("button", { class: "btn ghost sm", onclick: renderHome }, "Về trang chủ"),
      lastCtx && lastCtx.bp && lastCtx.bp.exam ? h("button", { class: "btn sm", onclick: () => startDgnl(lastCtx.bp) }, "Làm đề khác") : null));
    if (auto) w.append(h("div", { class: "note" }, "Hết giờ — bài đã được nộp tự động."));
    const kp = h("div", { class: "kpis" });
    KT.DGNL.secs.forEach((S) => { const v = ev.bySec[S.k]; if (v) kp.append(kpi(v.ok + "/" + v.n, S.name, v.ok / v.n)); });
    kp.append(kpi(Math.floor(dur / 60) + ":" + String(dur % 60).padStart(2, "0"), "Thời gian làm bài (phút:giây)", null));
    w.append(h("div", { class: "res-top" }, h("div", { class: "score" },
      h("div", { class: "big" }, full ? String(scale) : nOk + "", h("small", {}, full ? " /1200" : " /" + n)),
      h("div", { class: "lab" }, (sess ? sess.name : "") + " · " + p.kind),
      h("div", { class: "rank" }, full ? "Ước tính: mỗi câu đúng 10 điểm" : "Thang 10: " + fmt(+p.score))), kp));
    w.append(h("p", { class: "muted", style: "margin:8px 0 0" }, "Đúng " + nOk + "/" + n + " câu" + (nSkip ? ", bỏ trống " + nSkip + " câu" : "") + ". "
      + (full ? "Điểm thi thật được ĐHQG-HCM quy đổi theo độ khó từng câu, nên điểm này chỉ mang tính tham khảo." : "")));
    if (p.xp != null) w.append(xpBlock(p, fresh));
    const rows = KT.DGNL.secs.filter((S) => ev.bySec[S.k]).map((S) => ({ label: S.name, m: ev.bySec[S.k].ok / ev.bySec[S.k].n, sub: ev.bySec[S.k].ok + "/" + ev.bySec[S.k].n + " câu đúng" }));
    if (rows.length > 1) w.append(h("div", { class: "section-t" }, "Kết quả theo phần thi"), h("div", { class: "panel" }, KT.hbars(rows.slice().sort((a, b) => a.m - b.m)), KT.statusLegend()));
    const weak = rows.filter((r) => r.m < 0.6).sort((a, b) => a.m - b.m);
    if (weak.length) {
      const rb = h("div", { class: "recs" });
      weak.slice(0, 3).forEach((r) => { const S = KT.DGNL.secs.find((x) => x.name === r.label);
        rb.append(h("div", { class: "rec" }, h("div", { class: "tx" }, h("b", {}, r.label), h("span", {}, "Đạt " + pct(r.m) + "%. Luyện riêng phần này để cải thiện.")),
          h("button", { class: "btn acc sm", onclick: () => startDgnl(KT.blueprint.dgnlPart(S.k)) }, "Luyện phần này"))); });
      w.append(h("div", { class: "section-t" }, "Đề xuất luyện tập"), rb);
    }
    w.append(h("div", { class: "section-t" }, "Xem lại bài làm" + (p.keys ? " & đáp án" : "")));
    if (!p.keys) w.append(h("div", { class: "note" }, "Giáo viên chưa cho xem đáp án của bài này."));
    const rv = reviewList(p, false);
    w.append(...rv.el);
    app.append(w); rv.show(() => true);
    rpc("student_home").then((d) => (home = d)).catch(() => { });
  }
  function kpi(n, l, frac) { return h("div", { class: "kpi" }, h("div", { class: "n" }, n), h("div", { class: "l" }, l), frac != null ? h("div", { class: "bar" }, h("i", { style: "width:" + pct(frac) + "%" })) : null); }
  function recs(p, ev, multiG) {
    const out = [];
    const lessons = Object.entries(ev.byL).map(([k, v]) => ({ key: k, m: v.m / v.w, n: v.n, ok: v.ok }));
    const weak = lessons.filter((x) => x.m < 0.8).sort((a, b) => a.m - b.m);
    weak.slice(0, 4).forEach((x) => {
      const acc = {};
      p.items.forEach((it) => { if (it.g + "-" + it.l !== x.key) return; (acc[it.lv] = acc[it.lv] || [0, 0]); acc[it.lv][0] += +it.m; acc[it.lv][1]++; });
      const lw = Object.entries(acc).map(([k, [m, n]]) => [k, m / n]).sort((a, b) => a[1] - b[1])[0];
      out.push({ title: KT.lessonName(x.key, multiG), text: "Đạt " + pct(x.m) + "% (" + x.ok + "/" + x.n + " câu đúng hoàn toàn)" + (lw && lw[1] < 0.6 ? ". Cần luyện thêm câu mức " + LV[lw[0]] + "." : "."), label: "Luyện bài này", bp: improveBp([x.key]) });
    });
    if (weak.length >= 2) out.push({ title: "Bài cải thiện tổng hợp", text: "Gộp các bài yếu nhất vào một đề 16 câu, ưu tiên câu em vừa làm sai.", label: "Làm bài tổng hợp", bp: improveBp(weak.slice(0, 4).map((x) => x.key)) });
    const scope = lessons.map((x) => x.key);
    const lv = (k) => (ev.byLv[k] ? ev.byLv[k].m / ev.byLv[k].w : null);
    const vd = [lv("VD"), lv("VDC")].filter((x) => x != null);
    if (vd.length && Math.min(...vd) < 0.5) out.push({ title: "Câu hỏi vận dụng", text: "Tỉ lệ đúng ở mức vận dụng còn thấp (" + pct(Math.min(...vd)) + "%). Luyện riêng các câu VD/VDC.", label: "Luyện vận dụng",
      bp: improveBp(scope, { title: "Luyện câu vận dụng", kind: "Bài cải thiện", levels: ["VD", "VDC"], counts: { MC: 6, TF: 2, SA: 4 }, minutes: 30 }) });
    for (const t of ["TF", "SA"]) {
      const v = ev.byT[t]; if (!v) continue; const m = v.m / v.w;
      if (m < 0.6) out.push({ title: "Dạng " + TYPES[t].toLowerCase(), text: "Em mới đạt " + pct(m) + "% ở dạng này. " + (t === "TF" ? "Đọc kĩ từng ý — mỗi ý sai đều làm giảm điểm cả câu." : "Kiểm tra lại cách làm tròn và dấu của đáp số."), label: "Luyện dạng này",
        bp: improveBp(scope, { title: "Luyện dạng " + TYPE_SHORT[t], counts: t === "TF" ? { MC: 0, TF: 6, SA: 0 } : { MC: 0, TF: 0, SA: 8 }, minutes: 25 }) });
    }
    if (!out.length) out.push({ title: "Thử sức đề khó hơn", text: "Em đã nắm vững phạm vi này. Hãy thử đề rộng hơn.", label: p.grade === 12 ? "Thi thử tốt nghiệp" : p.grade === 9 ? "Ôn thi vào 10" : "Đề cả năm", bp: p.grade === 12 ? KT.blueprint.tn() : p.grade === 9 ? KT.blueprint.ts10() : KT.blueprint.grade(p.grade || grade) });
    return out;
  }

  /* ================================================================ LỚP HỌC LIVE */
  let liveTimer = null, liveWm = null;
  const stopLive = () => { clearTimeout(liveTimer); liveTimer = null; clearInterval(liveWm); liveWm = null; };
  const liveTab = (() => { let t = null; try { t = sessionStorage.getItem("kt_tab"); if (!t) { t = Math.random().toString(36).slice(2, 10); sessionStorage.setItem("kt_tab", t); } } catch (e) { t = Math.random().toString(36).slice(2, 10); } return t; })();
  const WD = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  const liveWhen = (s) => { const d = new Date(s); return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) + ", " + WD[d.getDay()].toLowerCase() + " " + d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }); };
  const liveLeft = (ms) => {
    if (ms <= 0) return "sắp bắt đầu";
    const m = Math.round(ms / 60000), d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60), mm = m % 60;
    return "còn " + (d ? d + " ngày " : "") + (hh ? hh + " giờ " : "") + (!d ? mm + " phút" : "");
  };
  const lessonChip = (s) => (s.g && s.l && LESSON[s.g + "-" + s.l] ? h("span", { class: "lv-chip" }, KT.lessonName(s.g + "-" + s.l, true).replace(" · ", ", ")) : null);

  // khối "Lớp học trực tuyến" trên trang chủ
  function liveSlot(prom) {
    const box = h("div", {});
    (prom || rpc("live_list")).then((list) => {
      if (!list || !list.length) return;
      const now = Date.now() + clockSkew;
      const live = list.filter((s) => s.status === "live");
      const soon = list.filter((s) => s.status === "scheduled");
      const done = list.filter((s) => s.status === "ended").reverse();
      if (live.length || soon.length || done.length) {
        box.append(h("div", { class: "section-t" }, "Lớp học trực tuyến"));
        const row = h("div", { class: "lv-cards" });
        live.forEach((s) => row.append(h("div", { class: "lv-card on" },
          h("div", { class: "lv-date" }, h("i", {}), h("span", {}, "Live")),
          h("div", { class: "lv-card-tx" }, h("b", {}, s.title), h("span", {}, "Thầy đang dạy, bắt đầu lúc " + liveWhen(s.started_at || s.starts_at))),
          h("button", { class: "btn sm lv-join", onclick: () => renderLive(s.id) }, "Vào lớp"))));
        soon.forEach((s) => {
          const ms = new Date(s.starts_at).getTime() - now;
          row.append(h("div", { class: "lv-card" + (ms < 3600e3 ? " near" : "") },
            h("div", { class: "lv-date" }, h("b", {}, new Date(s.starts_at).getDate()), h("span", {}, "Th" + (new Date(s.starts_at).getMonth() + 1))),
            h("div", { class: "lv-card-tx" }, h("b", {}, s.title), h("span", {}, liveWhen(s.starts_at) + " (" + s.minutes + " phút)"),
              h("span", { class: "lv-left" }, liveLeft(ms))),
            h("button", { class: "btn ghost sm", onclick: () => renderLive(s.id) }, "Xem")));
        });
        done.slice(0, 3).forEach((s) => row.append(h("div", { class: "lv-card past" },
          h("div", { class: "lv-date" }, h("b", {}, new Date(s.starts_at).getDate()), h("span", {}, "Th" + (new Date(s.starts_at).getMonth() + 1))),
          h("div", { class: "lv-card-tx" }, h("b", {}, s.title), h("span", {}, "Đã học lúc " + liveWhen(s.starts_at))),
          h("button", { class: "btn ghost sm", onclick: () => renderLive(s.id) }, "Kết quả"))));
        box.append(row);
      }
    }).catch(() => { });
    return box;
  }

  // phòng học
  function renderLive(id) {
    stopTimers(); stopLive(); cur = null; window.scrollTo(0, 0); app.innerHTML = ""; setWho();
    let st = null, lastChat = 0, mode = null, pollShown = null, picked = null, sending = false; const tabNow = "chat", unread = 0;
    const figs = {};
    const titleEl = h("h1", {}, "Đang vào lớp…");
    const statusEl = h("span", { class: "lv-badge off" }, "…");
    const onlineEl = h("span", { class: "lv-online" });
    const top = h("div", { class: "lv-top" },
      h("button", { class: "btn ghost sm", onclick: () => { stopLive(); renderHome(); } }, "← Trang chủ"),
      h("div", { class: "lv-top-t" }, titleEl, h("div", { class: "lv-meta" }, statusEl, onlineEl)));
    const stage = h("div", { class: "lv-stage" });
    const under = h("div", { class: "lv-under" });
    // cột phải
    const pollBox = h("div", { class: "lv-poll hidden" });
    const chatList = h("div", { class: "lv-chat", "aria-live": "polite" });
    const chatIn = h("input", { type: "text", maxlength: 300, placeholder: "Nhắn cho thầy và cả lớp…", "aria-label": "Tin nhắn" });
    const sendBtn = h("button", { class: "btn sm", onclick: () => send() }, "Gửi");
    chatIn.addEventListener("keydown", (e) => { if (e.key === "Enter") send(); });
    const quick = h("div", { class: "lv-quick" }, ["👍 Em hiểu rồi", "🙋 Thầy giảng lại giúp em", "❓ Em có câu hỏi"].map((t) => h("button", { type: "button", onclick: () => send(t) }, t)));
    const sendRow = h("div", { class: "lv-send" }, chatIn, sendBtn);
    const closedNote = h("div", { class: "lv-closed" });
    const chatPane = h("div", { class: "lv-pane" }, chatList, quick, sendRow, closedNote);
    chatList.append(h("div", { class: "lv-empty" }, "Chưa có tin nhắn nào."));
    const side = h("aside", { class: "lv-side" }, pollBox, h("div", { class: "lv-side-h" }, h("b", {}, "Trò chuyện"), h("span", { class: "sub" }, "Thầy và các bạn cùng lớp")), chatPane);
    const room = h("section", { class: "wrap lv-room" }, top, h("div", { class: "lv-grid" }, h("div", {}, stage, under), side));
    app.append(room);

    async function send(text) {
      const m = (text || chatIn.value).trim();
      if (!m || sending) return;
      sending = true;
      try { const r = await rpc("live_chat_send", { p_session: id, p_msg: m }); if (r && r.error) KT.toast(r.error, "bad"); else { if (!text) chatIn.value = ""; tick(true); } }
      catch (e) { fail(e); }
      sending = false;
    }
    const addChat = (list, hidden) => {
      (hidden || []).forEach((hid) => { const el = chatList.querySelector('[data-id="' + hid + '"]'); if (el) el.remove(); });
      if (!list || !list.length) return;
      const atBottom = chatList.scrollHeight - chatList.scrollTop - chatList.clientHeight < 60;
      list.forEach((c) => {
        if (c.id <= lastChat) return; lastChat = c.id;
        chatList.append(h("div", { class: "lv-msg" + (c.t ? " t" : "") + (c.me ? " me" : ""), "data-id": c.id },
          h("div", { class: "lv-msg-h" }, c.t ? h("span", { class: "lv-tbadge" }, "Thầy") : h("b", {}, c.me ? "Em" : c.name),
            h("time", {}, new Date(c.at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }))),
          h("div", { class: "lv-msg-b" }, c.msg)));
      });
      while (chatList.children.length > 200) chatList.firstChild.remove();
      if (atBottom) chatList.scrollTop = chatList.scrollHeight;
      if (!chatList.querySelector(".lv-msg")) chatList.append(h("div", { class: "lv-empty" }, "Chưa có tin nhắn nào."));
      else { const e = chatList.querySelector(".lv-empty"); if (e) e.remove(); }
    };

    // vùng video theo trạng thái
    function drawStage() {
      const s = st.session;
      if (mode === s.status + (st.vid || "")) return;
      mode = s.status + (st.vid || "");
      stage.innerHTML = ""; under.innerHTML = ""; clearInterval(liveWm);
      titleEl.textContent = s.title;
      if (s.status === "live" && st.vid) {
        const wm = h("div", { class: "lv-wm" }, st.me.name + " · " + st.me.code);
        const move = () => {   // đặt tên học sinh ở vị trí ngẫu nhiên, luôn nằm trọn trong khung video
          const box = wm.parentNode; if (!box) return;
          const W = box.clientWidth, H = box.clientHeight, w = wm.offsetWidth, hh = wm.offsetHeight;
          wm.style.left = Math.round(8 + Math.random() * Math.max(0, W - w - 16)) + "px"; wm.style.top = Math.round(8 + Math.random() * Math.max(0, H - hh - 50)) + "px";
        };
        setTimeout(move, 50); liveWm = setInterval(move, 14000);
        stage.append(h("div", { class: "lv-video" },
          h("iframe", { src: "https://www.youtube-nocookie.com/embed/" + st.vid + "?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3",
            title: s.title, allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowfullscreen: "", referrerpolicy: "strict-origin-when-cross-origin" }), wm));
        under.append(h("div", { class: "lv-info" }, lessonChip(s), s.note ? h("p", {}, s.note) : null,
          h("p", { class: "sub" }, "Không thấy hình? Bấm nút phát trên khung video. Khi thầy hỏi, khung “Câu hỏi nhanh” sẽ tự hiện để em trả lời.")));
      } else if (s.status === "ended") {
        const sm = st.summary || {};
        stage.append(h("div", { class: "lv-wait ended" },
          h("div", { class: "lv-wait-ic" }, "✓"), h("h2", {}, "Buổi học đã kết thúc"), h("p", {}, s.title),
          h("div", { class: "lv-stats" },
            h("div", {}, h("b", {}, sm.seconds ? Math.max(1, Math.round(sm.seconds / 60)) + "′" : "–"), h("span", {}, "Thời gian em tham gia")),
            h("div", {}, h("b", {}, (sm.correct || 0) + "/" + (sm.polls || 0)), h("span", {}, "Câu hỏi nhanh trả lời đúng")),
            h("div", {}, h("b", {}, String(sm.answered || 0)), h("span", {}, "Câu em đã trả lời"))),
          h("button", { class: "btn acc", onclick: () => { stopLive(); renderHome(); } }, "Về trang chủ")));
      } else {
        const cd = h("div", { class: "lv-count" });
        stage.append(h("div", { class: "lv-wait" },
          h("span", { class: "lv-badge soon" }, "Sắp diễn ra"), h("h2", {}, s.title),
          h("p", {}, "Bắt đầu lúc " + liveWhen(s.starts_at) + ", học " + s.minutes + " phút"), lessonChip(s), cd,
          h("p", { class: "sub" }, "Em cứ để trang này mở. Khi thầy bắt đầu, video sẽ tự hiện.")));
        const upd = () => {
          const ms = Math.max(0, new Date(s.starts_at).getTime() - (Date.now() + clockSkew));
          const v = [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60];
          cd.innerHTML = ""; [["ngày", v[0]], ["giờ", v[1]], ["phút", v[2]], ["giây", v[3]]].forEach(([l, x], i) => { if (i || x) cd.append(h("div", {}, h("b", {}, String(x).padStart(2, "0")), h("span", {}, l))); });
        };
        upd(); liveWm = setInterval(upd, 1000);
      }
      statusEl.className = "lv-badge" + (s.status === "live" ? "" : s.status === "ended" ? " off" : " soon");
      statusEl.innerHTML = ""; statusEl.append(s.status === "live" ? h("i", {}) : "", s.status === "live" ? "Đang live" : s.status === "ended" ? "Đã kết thúc" : "Sắp diễn ra");
    }

    // câu hỏi nhanh
    let ringT = null;
    function drawPoll() {
      const p = st.poll;
      if (!p) { pollBox.classList.add("hidden"); pollShown = null; clearInterval(ringT); return; }
      const sig = p.id + p.status + (p.my != null ? "m" + p.my : "") + (p.res ? JSON.stringify(p.res) : "");
      if (sig === pollShown) return;
      const fresh = !pollShown || !pollShown.startsWith(String(p.id));
      pollShown = sig; pollBox.classList.remove("hidden"); pollBox.innerHTML = ""; clearInterval(ringT);
      if (fresh) { pollBox.classList.remove("pop"); void pollBox.offsetWidth; pollBox.classList.add("pop"); picked = null;
        if (window.innerWidth < 1000 && p.status === "open") setTimeout(() => pollBox.scrollIntoView({ behavior: "smooth", block: "center" }), 80); }
      const letters = p.o.every((x, i) => String(x).trim() === "ABCDEFGH"[i]);
      const head = h("div", { class: "lv-poll-h" }, h("span", {}, "⚡ Câu hỏi nhanh"));
      if (p.status === "open") {
        const R = 16, C = 2 * Math.PI * R, ring = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        ring.setAttribute("viewBox", "0 0 40 40"); ring.setAttribute("class", "lv-ring");
        ring.innerHTML = '<circle cx="20" cy="20" r="16" class="bg"/><circle cx="20" cy="20" r="16" class="fg" stroke-dasharray="' + C + '"/><text x="20" y="24" text-anchor="middle"></text>';
        const fg = ring.querySelector(".fg"), tx = ring.querySelector("text");
        const end = Date.now() + p.left_ms;
        const step = () => { const left = Math.max(0, end - Date.now()); tx.textContent = Math.ceil(left / 1000); fg.style.strokeDashoffset = String(C * (1 - left / (p.seconds * 1000))); ring.classList.toggle("low", left < 6000); };
        step(); ringT = setInterval(step, 250);
        head.append(ring);
      } else head.append(h("span", { class: "lv-poll-st" }, p.status === "revealed" ? "Đã công bố đáp án" : "Hết giờ · chờ thầy công bố"));
      pollBox.append(head);
      if (p.q && !letters) pollBox.append(h("div", { class: "lv-poll-q", html: p.q }));
      else if (letters) pollBox.append(h("div", { class: "lv-poll-q sub" }, "Thầy đang hỏi câu trên bảng. Em chọn đáp án:"));
      const total = p.res ? p.res.n || 0 : 0;
      const opts = h("div", { class: "lv-opts" + (letters ? " letters" : "") });
      p.o.forEach((o, i) => {
        const mine = p.my === i || (p.my == null && picked === i);
        let cls = "lv-opt" + (mine ? " sel" : "");
        if (p.status === "revealed" && p.key != null) cls += i === p.key ? " ok" : mine ? " bad" : "";
        const b = h("button", { type: "button", class: cls, disabled: p.status !== "open" || p.my != null,
          onclick: async () => {
            picked = i; pollShown = null; drawPoll();
            try { const r = await rpc("live_answer", { p_poll: p.id, p_ans: i }); if (r && r.error) { KT.toast(r.error, "bad"); picked = null; } else { p.my = i; pollShown = null; drawPoll(); } }
            catch (e) { picked = null; fail(e); }
          } }, h("span", { class: "L" }, "ABCDEFGH"[i]), letters ? null : h("span", { class: "lv-opt-t", html: o }));
        if (p.status === "revealed" && p.res) {
          const c = (p.res.counts || [])[i] || 0, pc = total ? Math.round(100 * c / total) : 0;
          b.append(h("span", { class: "lv-bar" }, h("i", { style: "width:" + pc + "%" })), h("span", { class: "lv-pc" }, pc + "%"));
        }
        opts.append(b);
      });
      pollBox.append(opts);
      if (p.status === "revealed" && p.graded) {
        if (p.my == null) pollBox.append(h("div", { class: "lv-res" }, "Em chưa trả lời câu này. Đáp án đúng là " + "ABCDEFGH"[p.key] + "."));
        else if (p.ok) { pollBox.append(h("div", { class: "lv-res ok" }, "🎉 Chính xác! Giỏi lắm.")); if (fresh || !pollBox.dataset.boom) { pollBox.dataset.boom = p.id; confetti(pollBox); } }
        else pollBox.append(h("div", { class: "lv-res bad" }, "Chưa đúng rồi — đáp án là " + "ABCDEFGH"[p.key] + ". Nghe thầy giải thích nhé."));
        if (total) pollBox.append(h("div", { class: "sub", style: "margin-top:6px" }, total + " bạn đã trả lời"));
      } else if (p.my != null) pollBox.append(h("div", { class: "lv-res wait" }, "✓ Đã gửi đáp án " + "ABCDEFGH"[p.my] + ". Chờ thầy công bố…"));
      const need = [...new Set(((p.q || "") + JSON.stringify(p.o)).match(/data-fig=\\?"([0-9a-f]+)/g) || [])].map((x) => x.replace(/.*"/, "")).filter((k) => !figs[k]);
      if (need.length) api.rpc("get_figs", { p_ids: need }).then((f) => { Object.assign(figs, f); KT.typeset(pollBox, figs); }).catch(() => { });
      KT.typeset(pollBox, figs);
    }
    function confetti(el) {
      const box = h("div", { class: "lv-confetti", "aria-hidden": "true" });
      const cols = ["#ffd23f", "#4f2bbd", "#1d9a5b", "#ff5d73", "#2fa4ff"];
      for (let i = 0; i < 26; i++) box.append(h("i", { style: "left:" + (Math.random() * 100) + "%;background:" + cols[i % 5] + ";animation-delay:" + (Math.random() * 0.3) + "s;transform:rotate(" + (Math.random() * 360) + "deg)" }));
      el.append(box); setTimeout(() => box.remove(), 1800);
    }

    let first = true;
    async function tick(once) {
      if (!once) clearTimeout(liveTimer);
      try {
        const r = await rpc("live_state", { p_session: id, p_tab: liveTab, p_after: lastChat });
        if (r.error) { KT.toast(r.error, "bad"); stopLive(); renderHome(); return; }
        st = r; clockSkew = new Date(r.server_now).getTime() - Date.now();
        const live = r.session.status === "live";
        if (r.session.status === "ended") r.poll = null;
        quick.style.display = sendRow.style.display = live ? "" : "none"; closedNote.style.display = live ? "none" : "";
        closedNote.textContent = r.session.status === "ended" ? "Buổi học đã kết thúc, phần trò chuyện đã đóng." : "Phần trò chuyện mở khi thầy bắt đầu buổi học.";
        drawStage(); drawPoll(); addChat(r.chat, r.hidden);
        onlineEl.textContent = r.session.status === "live" ? "👁 " + r.online + " đang xem" : r.session.classes.join(", ");
        if (r.dup && first === false) KT.toast("Tài khoản của em đang mở lớp học ở một nơi khác. Thầy sẽ thấy cảnh báo này.", "bad");
        first = false;
      } catch (e) { if (/SESSION_EXPIRED/.test(e.message)) { stopLive(); return fail(e); } }
      if (once) return;
      const s = st && st.session && st.session.status;
      const wait = s === "live" ? (document.visibilityState === "visible" ? 3000 : 8000) : s === "scheduled" ? 10000 : 0;
      if (wait) liveTimer = setTimeout(tick, wait);
    }
    tick();
  }

  /* ---------------- Bảng phụ của thầy cô ---------------- */
  let bdNow = null, bdOpenEl = null;
  const bdPill = h("button", { type: "button", class: "bd-pill", hidden: true, onclick: () => boardOpen() },
    h("i", { class: "bd-pulse", "aria-hidden": "true" }), h("span", { class: "bd-pill-t" }), h("b", {}, "Vào bảng"));
  document.body.append(bdPill);
  async function boardCheck() {
    if (!sess || bdOpenEl || document.visibilityState !== "visible") return;
    if (cur && cur.status === "doing") { bdPill.hidden = true; return; }
    let b = null; try { b = await rpc("board_now"); } catch (e) { return; }
    bdNow = b; bdPill.hidden = !b;
    if (!b) return;
    bdPill.querySelector(".bd-pill-t").textContent = (b.teacher || "Thầy cô") + " đang mở bảng phụ: " + b.title;
    if (store.get("kt_bd_seen", "") !== b.id) { store.set("kt_bd_seen", b.id); bdPill.classList.remove("new"); void bdPill.offsetWidth; bdPill.classList.add("new"); }
  }
  setInterval(boardCheck, 12000); setTimeout(boardCheck, 1200);
  async function boardOpen() {
    if (!bdNow || bdOpenEl) return;
    const id = bdNow.id;
    let d; try { d = await rpc("board_pull", { p_id: id, p_since: 0 }); } catch (e) { return KT.toast(e.message, "bad"); }
    let since = d.rev, can = !!d.can, pulling = false;
    const st = h("span", { class: "bd-st" });
    const drawSt = () => { st.className = "bd-st " + (can ? "can" : "lock"); st.textContent = can ? "✏️ Em được viết, vẽ lên bảng chung" : "🔒 Em xem và kéo thử hình trên máy mình"; };
    const frame = KT.boardFrame({ role: "s", me: d.me, can, init: d,
      push: (x) => rpc("board_push", { p_id: id, p_set: x.set, p_del: x.del, p_imgs: x.imgs }).catch((e) => (e.data && e.data.error ? e.data : { error: e.message })),
      onCan: (v) => { can = v; drawSt(); } });
    const close = () => { clearInterval(t); bdOpenEl.remove(); bdOpenEl = null; document.body.classList.remove("bd-on"); boardCheck(); };
    bdOpenEl = h("div", { class: "bd-ov", role: "dialog", "aria-modal": "true", "aria-label": "Bảng phụ" },
      h("div", { class: "bd-bar" }, h("div", { class: "bd-ttl" }, h("b", {}, d.title), st), h("span", { class: "sp" }),
        h("button", { class: "btn ghost sm", title: "Bỏ các thay đổi trên máy em, hiện lại đúng bảng của thầy cô", onclick: () => { const sy = frame.sy(); if (sy) sy.resetAll(); } }, "↺ Bảng của thầy cô"),
        h("button", { class: "btn sm", onclick: () => close() }, "Đóng")),
      h("div", { class: "bd-main" }, frame));
    document.body.append(bdOpenEl); document.body.classList.add("bd-on"); bdPill.hidden = true; drawSt();
    async function pull() {
      const sy = frame.sy(); if (pulling || !sy) return; pulling = true;
      try {
        const r = await rpc("board_pull", { p_id: id, p_since: since });
        sy.apply(r, false); since = Math.max(since, r.rev);
        if (!!r.can !== can) { sy.setCan(r.can); can = !!r.can; drawSt(); }
        if (r.status !== "open") { KT.toast("Thầy cô đã đóng bảng phụ.", "ok"); close(); }
      } catch (e) { if (e.soft) { KT.toast(e.message, "bad"); close(); } }
      pulling = false;
    }
    const t = setInterval(() => { if (document.visibilityState === "visible") pull(); }, 1000);
  }

  /* ---------------- khởi động ---------------- */
  window.addEventListener("beforeunload", () => { if (cur && dirty.size) flush(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  if (!KT_CONFIG.SUPABASE_URL || /DIEN_/.test(KT_CONFIG.SUPABASE_URL)) app.append(h("div", { class: "wrap empty" }, "Chưa cấu hình máy chủ (assets/config.js)."));
  else {
    // đến từ trang công khai: /?thi=<mã đề> (thi thử đề), /?giai=<mã đề> (xem lời giải tự luận), /?dk=1 (đăng ký), /?dn=1 (đăng nhập)
    const qp = new URLSearchParams(location.search);
    if (qp.get("sbd")) store.set("kt_reg_code", qp.get("sbd").trim());
    if (/^[0-9a-f]{12}$/.test(qp.get("thi") || "")) { try { sessionStorage.setItem("kt_thi", qp.get("thi")); } catch (e) { } }
    if (/^[0-9a-f]{12}$/.test(qp.get("giai") || "")) { try { sessionStorage.setItem("kt_giai", qp.get("giai")); } catch (e) { } }
    if (qp.has("thi") || qp.has("giai") || qp.has("dk") || qp.has("dn") || qp.has("sbd")) history.replaceState(null, "", location.pathname + location.hash);
    if (sess) renderHome().then(runPending);
    else if (qp.has("dk")) renderRegister();
    else if (qp.get("dn") === "gv") renderLogin(null, "teacher");
    else if (qp.has("dn") || pendingThi() || pendingGiai()) renderLogin();
    else showPortal();
  }
})();
