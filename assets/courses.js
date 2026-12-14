/* Danh mục 20 khoá học online & bộ chọn nhiều khoá dùng chung cho Học sinh và Giáo viên */
(() => {
  "use strict";
  const { h } = KT;

  const FALLBACK = [
    { id: "TOAN_1", title: "Toán lớp 1", short_title: "Toán 1", category: "grade", level_group: "Tiểu học", grade: 1, min_grade: 1, max_grade: 1, description: "Làm quen số đếm, cộng trừ trong phạm vi 100 và tư duy hình học cơ bản.", badge: "Tiểu học", accent: "sky", sort_order: 1, modules: [] },
    { id: "TOAN_2", title: "Toán lớp 2", short_title: "Toán 2", category: "grade", level_group: "Tiểu học", grade: 2, min_grade: 2, max_grade: 2, description: "Cộng trừ có nhớ trong phạm vi 1000, bảng nhân chia 2 & 5 và bài toán có lời văn.", badge: "Tiểu học", accent: "sky", sort_order: 2, modules: [] },
    { id: "TOAN_3", title: "Toán lớp 3", short_title: "Toán 3", category: "grade", level_group: "Tiểu học", grade: 3, min_grade: 3, max_grade: 3, description: "Nhân chia số có nhiều chữ số, chu vi – diện tích hình phẳng và rút về đơn vị.", badge: "Tiểu học", accent: "sky", sort_order: 3, modules: [] },
    { id: "TOAN_4", title: "Toán lớp 4", short_title: "Toán 4", category: "grade", level_group: "Tiểu học", grade: 4, min_grade: 4, max_grade: 4, description: "Phân số, trung bình cộng, bài toán tổng – hiệu và hình bình hành, hình thoi.", badge: "Tiểu học", accent: "sky", sort_order: 4, modules: [] },
    { id: "TOAN_5", title: "Toán lớp 5", short_title: "Toán 5", category: "grade", level_group: "Tiểu học", grade: 5, min_grade: 5, max_grade: 5, description: "Số thập phân, tỉ số phần trăm, chuyển động đều, diện tích – thể tích hình học.", badge: "Tiểu học", accent: "sky", sort_order: 5, modules: [] },
    { id: "TOAN_6", title: "Toán lớp 6", short_title: "Toán 6", category: "grade", level_group: "THCS", grade: 6, min_grade: 6, max_grade: 6, description: "Số tự nhiên, số nguyên, phân số, hình học trực quan và thống kê – xác suất.", badge: "THCS", accent: "indigo", sort_order: 6, modules: [] },
    { id: "TOAN_7", title: "Toán lớp 7", short_title: "Toán 7", category: "grade", level_group: "THCS", grade: 7, min_grade: 7, max_grade: 7, description: "Số hữu tỉ – số thực, tỉ lệ thức, đa thức một biến và tam giác bằng nhau.", badge: "THCS", accent: "indigo", sort_order: 7, modules: [] },
    { id: "TOAN_8", title: "Toán lớp 8", short_title: "Toán 8", category: "grade", level_group: "THCS", grade: 8, min_grade: 8, max_grade: 8, description: "Đa thức, hằng đẳng thức, phân thức đại số, tứ giác, định lí Thalès và hàm số bậc nhất.", badge: "THCS", accent: "indigo", sort_order: 8, modules: [] },
    { id: "TOAN_9", title: "Toán lớp 9", short_title: "Toán 9", category: "grade", level_group: "THCS", grade: 9, min_grade: 9, max_grade: 9, description: "Hệ phương trình, căn thức, phương trình bậc hai – Viète, hệ thức lượng và đường tròn.", badge: "THCS", accent: "indigo", sort_order: 9, modules: [] },
    { id: "TOAN_10", title: "Toán lớp 10", short_title: "Toán 10", category: "grade", level_group: "THPT", grade: 10, min_grade: 10, max_grade: 10, description: "Mệnh đề – tập hợp, hàm số bậc hai, hệ thức lượng tam giác, vectơ Oxy và tổ hợp.", badge: "THPT", accent: "purple", sort_order: 10, modules: [] },
    { id: "TOAN_11", title: "Toán lớp 11", short_title: "Toán 11", category: "grade", level_group: "THPT", grade: 11, min_grade: 11, max_grade: 11, description: "Lượng giác, dãy số – cấp số, giới hạn, mũ – lôgarit, hình không gian và đạo hàm.", badge: "THPT", accent: "purple", sort_order: 11, modules: [] },
    { id: "TOAN_12", title: "Toán lớp 12", short_title: "Toán 12", category: "grade", level_group: "THPT", grade: 12, min_grade: 12, max_grade: 12, description: "Khảo sát hàm số, nguyên hàm – tích phân, Oxyz và xác suất có điều kiện.", badge: "THPT", accent: "purple", sort_order: 12, modules: [] },
    { id: "LT_TS6", title: "Luyện thi vào lớp 6 CLC", short_title: "Vào lớp 6 CLC", category: "exam", level_group: "Luyện thi", grade: 5, min_grade: 5, max_grade: 6, description: "Toán tư duy và đề khảo sát các trường chất lượng cao (Trần Đại Nghĩa, Amsterdam, Cầu Giấy…).", badge: "Luyện thi", accent: "amber", sort_order: 21, modules: [] },
    { id: "LT_TS10", title: "Luyện thi Tuyển sinh 10", short_title: "Tuyển sinh 10", category: "exam", level_group: "Luyện thi", grade: 9, min_grade: 9, max_grade: 9, description: "Chuyên đề trọng tâm và kho đề tuyển sinh vào lớp 10 công lập các Sở GD&ĐT.", badge: "Luyện thi", accent: "amber", sort_order: 22, modules: [] },
    { id: "LT_THPT", title: "Luyện thi THPT Quốc gia", short_title: "THPT Quốc gia", category: "exam", level_group: "Luyện thi", grade: 12, min_grade: 12, max_grade: 12, description: "Luyện đề thi thử tốt nghiệp THPT chuẩn cấu trúc 3 phần mới (12–4–6).", badge: "Luyện thi", accent: "rose", sort_order: 23, modules: [] },
    { id: "LT_DGNL", title: "Luyện thi Đánh giá năng lực", short_title: "Luyện thi ĐGNL", category: "exam", level_group: "Luyện thi", grade: 12, min_grade: 11, max_grade: 12, description: "Luyện đề ĐGNL ĐHQG-HCM / ĐHQG-HN phần Toán học, Tư duy logic và Xử lí số liệu.", badge: "Luyện thi", accent: "rose", sort_order: 24, modules: [] },
    { id: "LT_CASIO", title: "Luyện thi Giải toán Casio", short_title: "Giải toán Casio", category: "exam", level_group: "Luyện thi", grade: null, min_grade: 6, max_grade: 12, description: "Thuật toán, dãy số, số học, hình học và kĩ năng giải toán nhanh trên máy tính cầm tay.", badge: "Chuyên sâu", accent: "teal", sort_order: 25, modules: [] },
    { id: "LT_CHUYEN", title: "Luyện thi Toán Chuyên", short_title: "Toán Chuyên", category: "exam", level_group: "Luyện thi", grade: 9, min_grade: 8, max_grade: 10, description: "Số học, Bất đẳng thức, Tổ hợp, Hình học phẳng và đề tuyển sinh lớp 10 Chuyên Toán.", badge: "Chuyên sâu", accent: "emerald", sort_order: 26, modules: [] },
    { id: "LT_HSG_THCS", title: "Luyện thi HSG Toán THCS", short_title: "HSG Toán THCS", category: "exam", level_group: "Luyện thi", grade: 9, min_grade: 6, max_grade: 9, description: "Bồi dưỡng học sinh giỏi Toán cấp trường, quận/huyện và tỉnh/TP bậc THCS (lớp 6–9).", badge: "Bồi dưỡng", accent: "emerald", sort_order: 27, modules: [] },
    { id: "LT_HSG_THPT", title: "Luyện thi HSG Toán THPT", short_title: "HSG Toán THPT", category: "exam", level_group: "Luyện thi", grade: 12, min_grade: 10, max_grade: 12, description: "Bồi dưỡng học sinh giỏi Toán bậc THPT (lớp 10–12), Olympic và đội tuyển tỉnh/TP.", badge: "Bồi dưỡng", accent: "emerald", sort_order: 28, modules: [] },
  ];

  const ICONS = {
    grade: "📘",
    LT_TS6: "🎯",
    LT_TS10: "🏫",
    LT_THPT: "🎓",
    LT_DGNL: "⚡",
    LT_CASIO: "🧮",
    LT_CHUYEN: "💎",
    LT_HSG_THCS: "🏅",
    LT_HSG_THPT: "🏆",
  };

  function iconOf(c) {
    if (!c) return "📘";
    return ICONS[c.id] || (c.category === "grade" ? String(c.grade || "T") : "★");
  }

  function parseVideo(url) {
    const s = String(url || "").trim();
    if (!s) return null;
    let m = s.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (m) return { p: "yt", vid: m[1], url: s };
    m = s.match(/tiktok\.com\/.*\/video\/(\d+)/);
    if (m) return { p: "tt", vid: m[1], url: s };
    return { p: "ext", vid: "", url: s };
  }

  function mergeCatalog(list) {
    if (!Array.isArray(list) || !list.length) return FALLBACK.map((x) => Object.assign({}, x));
    return list.slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  }

  /* Bộ chọn 1 hoặc nhiều khoá học (dùng cho Đăng ký, Hồ sơ học sinh, và trang Giáo viên) */
  function picker(opts) {
    const o = opts || {};
    const catalog = mergeCatalog(o.catalog);
    const sel = new Set(Array.isArray(o.selected) ? o.selected : []);
    const compact = !!o.compact;
    const byId = Object.fromEntries(catalog.map((c) => [c.id, c]));

    const wrap = h("div", { class: "cpk" + (compact ? " cpk-sm" : "") });
    const summary = h("div", { class: "cpk-sum" });
    const btns = new Map();

    const sync = () => {
      btns.forEach((btn, id) => {
        const on = sel.has(id);
        btn.classList.toggle("on", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      summary.innerHTML = "";
      const list = [...sel].map((id) => byId[id]).filter(Boolean).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
      if (!list.length) {
        summary.append(h("span", { class: "cpk-empty" }, "Chưa chọn khoá nào — chạm để chọn 1 hoặc nhiều khoá học."));
      } else {
        summary.append(
          h("span", { class: "cpk-cnt" }, "Đã chọn " + list.length + " khoá:"),
          h("div", { class: "cpk-tags" }, list.map((c) =>
            h("span", { class: "cpk-tag ac-" + (c.accent || "purple") },
              c.short_title || c.title,
              h("button", { type: "button", "aria-label": "Bỏ " + c.title, onclick: () => { sel.delete(c.id); sync(); } }, "×"))))
        );
      }
      if (o.onChange) o.onChange([...sel]);
    };

    const toggle = (id) => {
      if (sel.has(id)) sel.delete(id); else sel.add(id);
      sync();
    };

    const grades = catalog.filter((c) => c.category === "grade");
    const exams = catalog.filter((c) => c.category === "exam");

    const mkGradeGrp = (label, minG, maxG) => {
      const items = grades.filter((c) => c.grade >= minG && c.grade <= maxG);
      if (!items.length) return null;
      return h("div", { class: "cpk-sub" },
        h("div", { class: "cpk-sub-h" }, label),
        h("div", { class: "cpk-grid-g" }, items.map((c) => {
          const b = h("button", { type: "button", class: "cpk-pill ac-" + (c.accent || "purple"), "aria-pressed": "false", onclick: () => toggle(c.id) },
            h("span", { class: "cpk-ck", "aria-hidden": "true" }, "✓"),
            h("b", {}, c.title));
          btns.set(c.id, b);
          return b;
        })));
    };

    wrap.append(
      summary,
      h("div", { class: "cpk-sec" },
        h("div", { class: "cpk-h" }, h("b", {}, "1. Khoá Toán phổ thông (Lớp 1 – 12)"), h("small", {}, "Chọn lớp em đang học")),
        mkGradeGrp("Tiểu học (Lớp 1 – 5)", 1, 5),
        mkGradeGrp("THCS (Lớp 6 – 9)", 6, 9),
        mkGradeGrp("THPT (Lớp 10 – 12)", 10, 12)),
      h("div", { class: "cpk-sec" },
        h("div", { class: "cpk-h" }, h("b", {}, "2. Khoá Luyện thi chuyên sâu"), h("small", {}, "Có thể chọn thêm nhiều mục tiêu thi")),
        h("div", { class: "cpk-grid-e" }, exams.map((c) => {
          const b = h("button", { type: "button", class: "cpk-card ac-" + (c.accent || "amber"), "aria-pressed": "false", onclick: () => toggle(c.id) },
            h("span", { class: "cpk-ic", "aria-hidden": "true" }, iconOf(c)),
            h("span", { class: "cpk-tx" },
              h("b", {}, c.title),
              !compact && c.description ? h("small", {}, c.description) : h("small", {}, c.badge || "Luyện thi")),
            h("span", { class: "cpk-ck", "aria-hidden": "true" }, "✓"));
          btns.set(c.id, b);
          return b;
        })))
    );

    sync();
    return {
      el: wrap,
      getSelected: () => [...sel],
      setSelected: (arr) => { sel.clear(); (arr || []).forEach((id) => sel.add(id)); sync(); },
    };
  }

  let catalogProm = null;
  let catalogDone = false;
  function loadCatalog(force) {
    if (!force && catalogProm) return catalogProm;
    catalogDone = false;
    catalogProm = KT.api.rpc("courses_catalog", {})
      .then((list) => mergeCatalog(list))
      .catch(() => mergeCatalog(null))
      .then((v) => { catalogDone = true; return v; });
    return catalogProm;
  }
  const catalogReady = () => catalogDone;

  KT.courses = { FALLBACK, iconOf, parseVideo, mergeCatalog, picker, loadCatalog, catalogReady };
})();
