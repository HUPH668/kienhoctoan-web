/* Bài tự luận đi kèm phiếu tô: học sinh chụp bài giấy nộp trên web, giáo viên chấm từng câu (AI gợi ý, giáo viên duyệt).
   Ảnh được nén trên máy (cạnh dài 1600px, JPEG) rồi gửi từng trang. Lời giải/hướng dẫn chấm chỉ giáo viên thấy. */
(() => {
  "use strict";
  const KT = window.KT, h = KT.h, num = KT.fmt;
  const MAX_PAGES = 12;
  const step = (x) => Math.round(x * 4) / 4;

  /* ---------- ảnh ---------- */
  async function loadImg(file) {
    if (window.createImageBitmap) {
      try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { }
    }
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { res(im); setTimeout(() => URL.revokeObjectURL(url), 1000); };
      im.onerror = () => rej(new Error("Không đọc được ảnh " + (file.name || "")));
      im.src = url;
    });
  }
  async function compress(file, maxSide = 1600, q = 0.72) {
    const im = await loadImg(file);
    const w0 = im.width, h0 = im.height, k = Math.min(1, maxSide / Math.max(w0, h0));
    const c = document.createElement("canvas"); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    if (im.close) im.close();
    const url = c.toDataURL("image/jpeg", q);
    return { url, b64: url.slice(url.indexOf(",") + 1), w: c.width, h: c.height };
  }
  function rotate(pg) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement("canvas"); c.width = im.height; c.height = im.width;
        const g = c.getContext("2d"); g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(im, 0, 0);
        const url = c.toDataURL("image/jpeg", 0.8); res({ url, b64: url.slice(url.indexOf(",") + 1), w: c.width, h: c.height });
      };
      im.src = pg.url;
    });
  }
  const dataUrl = (r) => "data:" + (r.mime || "image/jpeg") + ";base64," + r.b64;

  /* ---------- đề ---------- */
  function questionList(qs, opts = {}) {
    return h("ol", { class: "es-qs" }, (qs || []).map((q) => h("li", {},
      h("div", { class: "es-qh" }, h("b", {}, "Câu " + (q.c || q.cau)), h("span", { class: "es-pt" }, num(q.diem) + " điểm")),
      h("div", { class: "es-de", html: q.de || "" }),
      opts.key && q.loigiai ? h("details", { class: "es-key" }, h("summary", {}, "Hướng dẫn chấm / lời giải"), h("div", { html: q.loigiai })) : null)));
  }

  /* ================================================================ HỌC SINH */
  const stInfo = (t) => {
    if (t.status === "graded") return { cls: "ok", txt: "Đã chấm: " + num(t.total) + "/" + num(t.max) + " điểm" };
    if (t.status === "submitted") return { cls: "info", txt: "Đã nộp " + t.n_pages + " trang, chờ chấm" };
    if (!t.open) return { cls: "bad", txt: "Đã hết hạn nộp" };
    return { cls: "warn", txt: "Chưa nộp" };
  };
  // thẻ bài tự luận (mục Bài kiểm tra)
  function studentCards(tasks, ctx) {
    if (!tasks || !tasks.length) return null;
    return h("div", { class: "tgrid es-grid" }, tasks.map((t) => {
      const s = stInfo(t);
      const act = t.status === "graded" ? h("button", { class: "btn ghost", onclick: () => resultDialog(t) }, "Xem điểm từng câu")
        : t.open ? h("button", { class: "btn" + (t.status === "none" || t.status === "draft" ? " acc" : " ghost"), onclick: () => submitDialog(t, ctx) }, t.status === "submitted" ? "Nộp lại" : "Chụp bài & nộp")
          : null;
      return h("article", { class: "tcard es-card st-" + s.cls },
        h("div", { class: "tc-top" }, h("span", { class: "tag" }, "Tự luận · nộp ảnh"), h("span", { class: "pill " + s.cls }, s.txt)),
        h("h3", {}, t.title),
        h("p", { class: "tc-score" }, (t.questions || []).length + " câu, " + num(t.max) + " điểm" + (t.closes_at ? " · Hạn nộp " + KT.dt(t.closes_at) : "")),
        h("div", { class: "tc-act" }, act));
    }));
  }
  // việc cần làm ở trang chủ
  function todo(tasks, ctx) {
    return (tasks || []).filter((t) => t.open && (t.status === "none" || t.status === "draft")).map((t) => {
      const urgent = t.closes_at && new Date(t.closes_at).getTime() - Date.now() < 864e5;
      return { k: "essay", pri: urgent ? 1 : 2, urgent, t: "Nộp bài tự luận: " + t.title,
        s: (t.questions || []).length + " câu tự luận. Làm trên giấy rồi chụp từng trang nộp" + (t.closes_at ? ", hạn " + KT.dt(t.closes_at) : "") + ".",
        go: () => submitDialog(t, ctx), cta: "Chụp bài & nộp", st: urgent ? "Sắp hết hạn" : "Chưa nộp", xp: "" };
    });
  }

  function submitDialog(t, ctx) {
    const pages = [];             // {url, b64, w, h}
    let busy = false, close;
    const grid = h("div", { class: "es-pages" });
    const cam = h("input", { type: "file", accept: "image/*", capture: "environment", class: "hidden", onchange: () => add(cam) });
    const gal = h("input", { type: "file", accept: "image/*", multiple: true, class: "hidden", onchange: () => add(gal) });
    const note = h("p", { class: "es-note", role: "status" });
    const sendBtn = h("button", { class: "btn acc", disabled: true, onclick: () => send() }, "Nộp bài");
    const bar = h("div", { class: "es-prog", hidden: true }, h("i"));
    async function add(inp) {
      const files = [...inp.files]; inp.value = "";
      for (const f of files) {
        if (pages.length >= MAX_PAGES) { KT.toast("Tối đa " + MAX_PAGES + " trang.", "bad"); break; }
        try { note.textContent = "Đang xử lí ảnh…"; pages.push(await compress(f)); } catch (e) { KT.toast(e.message, "bad"); }
      }
      note.textContent = ""; draw();
    }
    function draw() {
      grid.innerHTML = "";
      pages.forEach((p, i) => grid.append(h("figure", { class: "es-page" },
        h("img", { src: p.url, alt: "Trang " + (i + 1), onclick: () => zoom(pages.map((x) => x.url), i) }),
        h("figcaption", {}, h("b", {}, "Trang " + (i + 1)),
          h("span", { class: "es-pact" },
            h("button", { class: "ic", title: "Xoay", "aria-label": "Xoay trang " + (i + 1), onclick: async () => { pages[i] = await rotate(p); draw(); } }, "⟳"),
            i > 0 ? h("button", { class: "ic", title: "Lên trước", "aria-label": "Đưa trang " + (i + 1) + " lên trước", onclick: () => { [pages[i - 1], pages[i]] = [pages[i], pages[i - 1]]; draw(); } }, "←") : null,
            i < pages.length - 1 ? h("button", { class: "ic", title: "Ra sau", "aria-label": "Đưa trang " + (i + 1) + " ra sau", onclick: () => { [pages[i + 1], pages[i]] = [pages[i], pages[i + 1]]; draw(); } }, "→") : null,
            h("button", { class: "ic del", title: "Xoá", "aria-label": "Xoá trang " + (i + 1), onclick: () => { pages.splice(i, 1); draw(); } }, "✕"))))));
      grid.append(h("div", { class: "es-add" },
        h("button", { class: "btn", onclick: () => cam.click() }, pages.length ? "Chụp thêm trang" : "Chụp trang 1"),
        h("button", { class: "btn ghost", onclick: () => gal.click() }, "Chọn ảnh có sẵn")));
      sendBtn.disabled = !pages.length || busy;
      sendBtn.textContent = pages.length ? "Nộp bài (" + pages.length + " trang)" : "Nộp bài";
    }
    async function send() {
      if (busy || !pages.length) return;
      busy = true; draw(); bar.hidden = false;
      const fill = bar.firstChild;
      try {
        for (let i = 0; i < pages.length; i++) {
          note.textContent = "Đang gửi trang " + (i + 1) + "/" + pages.length + "…";
          fill.style.width = Math.round(i / pages.length * 100) + "%";
          await ctx.rpc("essay_page_put", { p_exam: t.exam, p_ord: i + 1, p_b64: pages[i].b64 });
        }
        fill.style.width = "100%";
        await ctx.rpc("essay_submit", { p_exam: t.exam, p_n: pages.length });
        close();
        KT.toast("Đã nộp " + pages.length + " trang. Thầy cô sẽ chấm và báo điểm cho em.", "ok");
        ctx.onChange && ctx.onChange();
      } catch (e) { busy = false; bar.hidden = true; note.textContent = ""; draw(); ctx.fail(e); }
    }
    close = KT.modal([
      h("h3", {}, "Nộp bài tự luận"), h("p", { class: "sub" }, t.title + (t.closes_at ? " · hạn nộp " + KT.dt(t.closes_at) : "")),
      h("details", { class: "es-dewrap", open: true }, h("summary", {}, "Đề bài (" + (t.questions || []).length + " câu, " + num(t.max) + " điểm)"), questionList(t.questions)),
      h("div", { class: "es-tips" }, "Chụp thẳng từng trang, đủ sáng, thấy rõ chữ. Ghi rõ số câu trước mỗi bài làm. Có thể xoay, đổi thứ tự hoặc xoá trang trước khi nộp.",
        t.status === "submitted" ? h("b", {}, " Nộp lại sẽ thay toàn bộ " + t.n_pages + " trang đã nộp trước đó.") : null),
      grid, bar, note, cam, gal,
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => { if (!busy) close(); } }, "Để sau"), sendBtn)], { wide: true, sticky: true, figs: t.figs, noFocus: true, cls: "es-smodal" });
    draw();
  }

  function resultDialog(t) {
    let close;
    close = KT.modal([h("div", { class: "omr-res" }, essayBlock({ scores: t.scores, comment: t.comment, total: t.total, max: (t.questions || []).map((q) => ({ c: q.c, diem: q.diem })) }, t.title, t.questions)),
      h("div", { class: "acts" }, h("button", { class: "btn", onclick: () => close() }, "Đóng"))], { wide: true, figs: t.figs });
  }
  // khối điểm tự luận (dùng cả trong kết quả phiếu tô ở lịch sử bài làm)
  function essayBlock(es, title, qs) {
    if (!es) return null;
    const mx = {}; (es.max || []).forEach((m) => (mx[m.c] = +m.diem));
    const all = Object.values(mx).reduce((s, x) => s + x, 0);
    return h("div", { class: "es-res" },
      h("div", { class: "omr-res-ph" }, h("span", {}, title ? "Tự luận · " + title : "Phần tự luận (chấm trên bài giấy)"), h("b", {}, num(es.total) + "/" + num(all) + " điểm")),
      h("ul", { class: "es-rlist" }, (es.scores || []).map((s) => {
        const m = mx[s.c], full = m && +s.p >= m;
        const q = qs && qs.find((x) => (x.c || x.cau) === s.c);
        return h("li", { class: full ? "ok" : +s.p > 0 ? "half" : "no" },
          h("div", { class: "es-rh" }, h("b", {}, "Câu " + s.c), h("span", { class: "es-sc" }, num(s.p) + (m != null ? "/" + num(m) : ""))),
          q ? h("details", {}, h("summary", {}, "Xem đề"), h("div", { html: q.de || "" })) : null,
          s.cm ? h("p", { class: "es-cm" }, s.cm) : null);
      })),
      es.comment ? h("p", { class: "es-gc" }, h("b", {}, "Nhận xét của thầy cô: "), es.comment) : null);
  }

  /* ---------- xem ảnh phóng to ---------- */
  function zoom(srcs, i0, loader) {
    let i = i0, scale = 1, rot = 0;
    const img = h("img", { alt: "" });
    const cap = h("span", {});
    const show = async () => {
      cap.textContent = "Trang " + (i + 1) + "/" + srcs.length;
      scale = 1; rot = 0; apply();
      img.src = srcs[i] || (loader ? (srcs[i] = await loader(i)) : "");
    };
    const apply = () => { img.style.transform = "rotate(" + rot + "deg) scale(" + scale + ")"; };
    const wrap = h("div", { class: "es-zoom", role: "dialog", "aria-modal": "true", "aria-label": "Xem trang bài làm" },
      h("div", { class: "es-ztop" }, cap,
        h("span", {}, h("button", { class: "ic", "aria-label": "Thu nhỏ", onclick: () => { scale = Math.max(0.5, scale / 1.25); apply(); } }, "−"),
          h("button", { class: "ic", "aria-label": "Phóng to", onclick: () => { scale = Math.min(4, scale * 1.25); apply(); } }, "+"),
          h("button", { class: "ic", "aria-label": "Xoay", onclick: () => { rot = (rot + 90) % 360; apply(); } }, "⟳"),
          h("button", { class: "ic", "aria-label": "Đóng", onclick: () => end() }, "✕"))),
      h("div", { class: "es-zbody" }, img),
      srcs.length > 1 ? h("div", { class: "es-znav" },
        h("button", { class: "btn ghost sm", onclick: () => { if (i > 0) { i--; show(); } } }, "Trang trước"),
        h("button", { class: "btn ghost sm", onclick: () => { if (i < srcs.length - 1) { i++; show(); } } }, "Trang sau")) : null);
    const key = (e) => { if (e.key === "Escape") end(); if (e.key === "ArrowRight" && i < srcs.length - 1) { i++; show(); } if (e.key === "ArrowLeft" && i > 0) { i--; show(); } };
    function end() { document.removeEventListener("keydown", key); wrap.remove(); }
    document.addEventListener("keydown", key); document.body.append(wrap); show();
  }

  /* ================================================================ GIÁO VIÊN */
  function toLocal(d) { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); }

  async function teacherPanel(box, ctx, ex, cls) {
    const { T, fail } = ctx;
    box.innerHTML = "";
    if (!ex || !ex.n_essay) return;
    const wrap = h("div", { class: "panel es-panel", style: "margin-top:14px" }, h("p", { class: "sub" }, "Đang tải bài tự luận…"));
    box.append(wrap);
    let d; try { d = await T("t_essay_list", { p_exam: ex.id, p_class: cls }); } catch (e) { fail(e); return; }
    wrap.innerHTML = "";
    if (d.error) { wrap.append(h("div", { class: "note bad" }, d.error)); return; }
    const rows = d.rows || [], subs = rows.filter((r) => r.status === "submitted" || r.status === "graded");
    const graded = rows.filter((r) => r.status === "graded").length;
    const reload = () => teacherPanel(box, ctx, ex, cls);
    // mở / đóng nộp bài
    const dl = h("input", { type: "datetime-local", id: "esDl", value: toLocal(d.open && d.open.closes_at ? d.open.closes_at : Date.now() + 3 * 864e5) });
    const setOpen = async (open) => {
      try {
        const r = await T("t_essay_open", { p_exam: ex.id, p_class: cls, p_closes: open && dl.value ? new Date(dl.value).toISOString() : null, p_open: open });
        if (r && r.error) throw new Error(r.error);
        KT.toast(open ? "Đã mở nộp bài tự luận cho lớp." : "Đã đóng nộp bài.", "ok"); reload();
      } catch (e) { fail(e); }
    };
    const act = d.open && d.open.active;
    wrap.append(h("div", { class: "es-head" },
      h("div", {}, h("h3", {}, "Bài tự luận · " + (d.questions || []).length + " câu, " + num(d.max) + " điểm"),
        h("p", { class: "sub" }, act ? "Đang mở nộp bài, hạn " + KT.dt(d.open.closes_at) + ". Học sinh chụp bài giấy nộp trên web."
          : d.open ? "Đã đóng nộp bài lúc " + KT.dt(d.open.closes_at) + "." : "Chưa mở cho lớp này. Mở để học sinh chụp bài làm trên giấy và nộp lên.")),
      h("div", { class: "es-open" }, h("label", { for: "esDl" }, "Hạn nộp"), dl,
        h("button", { class: "btn" + (act ? " ghost" : ""), onclick: () => setOpen(true) }, act ? "Đổi hạn" : d.open ? "Mở lại" : "Mở nộp bài"),
        act ? h("button", { class: "btn ghost", onclick: () => setOpen(false) }, "Đóng nộp bài") : null)),
      h("details", { class: "es-dewrap" }, h("summary", {}, "Xem đề và hướng dẫn chấm"), questionList(d.questions, { key: true })));
    // tiến độ
    wrap.append(h("div", { class: "es-kpis" },
      kpi(subs.length + "/" + rows.length, "đã nộp"), kpi(graded + "/" + subs.length, "đã chấm"),
      kpi(graded ? num(rows.filter((r) => r.status === "graded").reduce((s, r) => s + +r.total, 0) / graded) : "–", "điểm TB tự luận"),
      subs.length > graded ? h("button", { class: "btn acc", onclick: () => grade(rows.find((r) => r.status === "submitted").sub) }, "Chấm bài tiếp theo") : null));
    const tb = h("tbody");
    rows.forEach((r) => {
      const st = r.status === "graded" ? h("span", { class: "pill ok" }, "Đã chấm") : r.status === "submitted" ? h("span", { class: "pill warn" }, "Chờ chấm" + (r.ai ? " · có gợi ý AI" : ""))
        : h("span", { class: "pill" }, "Chưa nộp");
      tb.append(h("tr", { class: r.sub && r.status !== "draft" && r.status !== "none" ? "click" : "", onclick: () => r.sub && (r.status === "submitted" || r.status === "graded") && grade(r.sub) },
        h("td", { class: "mono" }, r.sbd || r.code), h("td", {}, h("b", {}, r.name)), h("td", {}, st),
        h("td", { class: "num" }, r.n_pages ? String(r.n_pages) : "–"), h("td", { class: "num" }, r.total != null ? num(r.total) : "–"),
        h("td", { class: "num" }, r.omr != null ? num(r.omr) : h("span", { class: "muted", title: "Chưa quét phiếu trắc nghiệm" }, "–"))));
    });
    wrap.append(h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["SBD", "Học sinh", "Trạng thái", "Số trang", "Tự luận", "Tổng (phiếu)"].map((x) => h("th", {}, x)))), tb)));

    async function grade(subId) { gradeDialog(ctx, subId, rows, () => reload()); }
  }
  const kpi = (n, l) => h("div", { class: "es-kpi" }, h("b", {}, n), h("span", {}, l));

  async function gradeDialog(ctx, subId, rows, onDone) {
    const { T, fail } = ctx;
    let g; try { g = await T("t_essay_get", { p_sub: subId }); } catch (e) { fail(e); return; }
    if (g.error) { fail(new Error(g.error)); return; }
    const pages = (g.pages || []), srcs = pages.map(() => null);
    const loadPage = async (i) => { const r = await T("t_essay_page", { p_sub: subId, p_ord: pages[i] }); if (r.error) throw new Error(r.error); return dataUrl(r); };
    const sc = {}; (g.scores || []).forEach((s) => (sc[s.c] = s));
    const viewer = h("div", { class: "es-viewer" });
    pages.forEach((p, i) => {
      const im = h("img", { alt: "Trang " + p, loading: "lazy", onclick: () => zoom(srcs, i, loadPage) });
      viewer.append(h("figure", {}, im, h("figcaption", {}, "Trang " + p)));
      loadPage(i).then((u) => { srcs[i] = u; im.src = u; }).catch(() => (im.alt = "Không tải được trang " + p));
    });
    if (!pages.length) viewer.append(h("p", { class: "sub" }, "Không có ảnh bài làm (có thể đã được dọn sau 120 ngày)."));
    const inputs = {};
    const totalEl = h("b", {});
    const upd = () => { let t = 0; Object.values(inputs).forEach((x) => (t += +x.p.value || 0)); totalEl.textContent = num(t) + "/" + num(g.max); };
    const aiBox = h("div", { class: "es-ai" });
    const qbox = h("div", { class: "es-gq" }, (g.questions || []).map((q) => {
      const c = q.cau, s = sc[c] || {};
      const p = h("input", { type: "number", min: 0, max: q.diem, step: 0.25, value: s.p != null ? s.p : "", inputmode: "decimal", "aria-label": "Điểm câu " + c, oninput: upd });
      const cm = h("textarea", { rows: 2, placeholder: "Nhận xét cho học sinh (không bắt buộc)", "aria-label": "Nhận xét câu " + c }, s.cm || "");
      const quick = h("span", { class: "es-quick" }, [0, q.diem / 2, q.diem].map((v) => h("button", { type: "button", class: "chip", onclick: () => { p.value = step(v); upd(); } }, num(step(v)))));
      const aiHint = h("div", { class: "es-aihint" });
      inputs[c] = { p, cm, aiHint, max: +q.diem };
      return h("section", { class: "es-gitem" },
        h("div", { class: "es-qh" }, h("b", {}, "Câu " + c), h("span", { class: "es-pt" }, "tối đa " + num(q.diem) + " điểm")),
        h("div", { class: "es-de", html: q.de || "" }),
        q.loigiai ? h("details", { class: "es-key" }, h("summary", {}, "Hướng dẫn chấm"), h("div", { html: q.loigiai })) : null,
        aiHint,
        h("div", { class: "es-score" }, h("label", {}, "Điểm"), p, quick), cm);
    }));
    const gc = h("textarea", { rows: 2, placeholder: "Nhận xét chung (không bắt buộc)", "aria-label": "Nhận xét chung" }, g.comment || "");
    const showAi = (ai) => {
      aiBox.innerHTML = "";
      if (!ai) return;
      (ai.scores || []).forEach((s) => {
        const it = inputs[s.c]; if (!it) return;
        it.aiHint.innerHTML = "";
        it.aiHint.append(h("div", { class: "es-aisug" }, h("span", { class: "es-aitag" }, "AI gợi ý " + num(s.p) + "/" + num(it.max)),
          s.read ? h("p", { class: "es-airead" }, h("i", {}, "AI đọc được: "), s.read) : null, s.cm ? h("p", {}, s.cm) : null,
          h("button", { type: "button", class: "btn ghost sm", onclick: () => { it.p.value = step(Math.min(it.max, Math.max(0, +s.p))); if (s.cm && !it.cm.value) it.cm.value = s.cm; upd(); } }, "Dùng điểm này")));
      });
      aiBox.append(h("p", { class: "sub" }, "Gợi ý của AI" + (ai.model ? " (" + ai.model + ")" : "") + ": thầy cô xem lại ảnh trước khi dùng. AI có thể đọc sai chữ viết tay."),
        h("button", { class: "btn ghost sm", onclick: () => { (ai.scores || []).forEach((s) => { const it = inputs[s.c]; if (it) { it.p.value = step(Math.min(it.max, Math.max(0, +s.p))); if (s.cm && !it.cm.value) it.cm.value = s.cm; } }); if (ai.comment && !gc.value) gc.value = ai.comment; upd(); } }, "Dùng tất cả điểm AI gợi ý"));
    };
    const aiBtn = h("button", { class: "btn ghost", onclick: async () => {
      aiBtn.disabled = true; aiBtn.textContent = "AI đang đọc bài…";
      try {
        const r = await KT.api.fn("cham-tu-luan", { sub: subId });
        if (!r || r.error) throw new Error((r && r.error) || "AI chưa trả lời được");
        g.ai = r; showAi(r);
      } catch (e) { fail(e.status === 404 ? new Error("Chưa bật chức năng AI chấm trên máy chủ (cần cài hàm cham-tu-luan và khoá API).") : e); }
      aiBtn.disabled = false; aiBtn.textContent = "AI gợi ý lại";
    } }, g.ai ? "AI gợi ý lại" : "AI gợi ý điểm");
    let close;
    const save = async (next) => {
      const scores = Object.entries(inputs).map(([c, x]) => ({ c: +c, p: x.p.value === "" ? null : +x.p.value, cm: x.cm.value }));
      const miss = scores.find((s) => s.p == null);
      if (miss) { inputs[miss.c].p.focus(); KT.toast("Chưa nhập điểm câu " + miss.c + ".", "bad"); return; }
      try {
        const r = await T("t_essay_grade", { p_sub: subId, p_scores: scores, p_comment: gc.value });
        if (r.error) throw new Error(r.error);
        KT.toast("Đã lưu " + num(r.total) + " điểm tự luận" + (r.omr ? ", tổng điểm " + num(r.score) + "." : ". Tổng điểm sẽ cộng khi quét phiếu trắc nghiệm."), "ok");
        close(); onDone && onDone();
        if (next) { const nx = rows.find((x) => x.status === "submitted" && x.sub !== subId); if (nx) gradeDialog(ctx, nx.sub, rows.map((x) => x.sub === subId ? Object.assign({}, x, { status: "graded" }) : x), onDone); else KT.toast("Đã chấm hết bài đã nộp.", "ok"); }
      } catch (e) { fail(e); }
    };
    const hasNext = rows.some((x) => x.status === "submitted" && x.sub !== subId);
    close = KT.modal([
      h("div", { class: "es-ghead" }, h("div", {}, h("h3", {}, g.student + (g.sbd ? " · SBD " + g.sbd : "")), h("p", { class: "sub" }, g.title + " · nộp " + KT.dt(g.submitted_at) + " · " + pages.length + " trang")),
        h("div", { class: "es-gtot" }, h("span", {}, "Tổng tự luận"), totalEl)),
      h("div", { class: "es-gbody" }, viewer, h("div", { class: "es-gright" }, h("div", { class: "es-aibar" }, aiBtn), aiBox, qbox,
        h("label", { class: "es-gcl" }, "Nhận xét chung"), gc)),
      h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Đóng"),
        h("button", { class: hasNext ? "btn ghost" : "btn", onclick: () => save(false) }, "Lưu điểm"),
        hasNext ? h("button", { class: "btn", onclick: () => save(true) }, "Lưu & chấm bài tiếp") : null)], { wide: true, sticky: true, figs: g.figs, noFocus: true, cls: "es-gmodal" });
    upd(); if (g.ai) showAi(g.ai);
  }

  KT.essay = { studentCards, todo, submitDialog, resultDialog, essayBlock, teacherPanel, compress };
})();
