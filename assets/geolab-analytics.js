/* Trang Quản lí & Dữ liệu nghiên cứu cho Giáo viên – v1.0
   - Thống kê mô tả trước/sau, TÁCH THEO ĐIỀU KIỆN thực nghiệm (PS-I / I-PS).
   - Hiệu ứng ghép cặp trong một nhóm được ghi rõ là d_z (= Δ trung bình / SD của Δ); KHÔNG so với ngưỡng 0,2/0,5/0,8 của d thông thường.
   - So sánh hai nhóm chính thức cần làm bằng ANCOVA (điểm sau ~ điều kiện + điểm trước) trong SPSS/R từ file CSV xuất ra.
   - File CSV xuất ra KHÔNG chứa họ tên học sinh. */
(function (global) {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Ảnh chụp hình học (data:image/png;base64,…) do học sinh gửi: chỉ dùng khi đúng dạng, không thì bỏ (chống chèn HTML).
  function safeSnap(s) {
    return typeof s === "string" && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(s) ? s : "";
  }

  function mean(arr) {
    if (!arr.length) return 0;
    return arr.reduce(function (s, x) { return s + x; }, 0) / arr.length;
  }

  function sd(arr) {
    if (arr.length < 2) return 0;
    const m = mean(arr);
    const v = arr.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (arr.length - 1);
    return Math.sqrt(v);
  }

  function fmt(n, d) {
    if (n == null || isNaN(n)) return "—";
    return Number(n).toFixed(d == null ? 2 : d);
  }

  // Thống kê ghép cặp Trước–Sau chuẩn bài báo khoa học (Mean, SD, Δ, paired t, Cohen's d, Hake <g>)
  function calcResearchStats(students, paired) {
    const preAll = students.filter(function (s) { return s.pre_score != null; }).map(function (s) { return Number(s.pre_score); });
    const postAll = students.filter(function (s) { return s.post_score != null; }).map(function (s) { return Number(s.post_score); });
    const pPre = (paired || []).map(function (p) { return Number(p.pre); });
    const pPost = (paired || []).map(function (p) { return Number(p.post); });
    const diffs = (paired || []).map(function (p) { return Number(p.post) - Number(p.pre); });

    const mPre = preAll.length ? mean(preAll) : null;
    const sdPre = preAll.length >= 2 ? sd(preAll) : null;
    const mPost = postAll.length ? mean(postAll) : null;
    const sdPost = postAll.length >= 2 ? sd(postAll) : null;

    const mDiff = diffs.length ? mean(diffs) : null;
    const sdDiff = diffs.length >= 2 ? sd(diffs) : null;
    const tStat = (diffs.length >= 2 && sdDiff > 0) ? (mDiff / (sdDiff / Math.sqrt(diffs.length))) : null;
    const cohenD = (diffs.length >= 2 && sdDiff > 0) ? (mDiff / sdDiff) : null;
    const effectLabel = cohenD == null ? "Cần ≥ 2 HS có đủ điểm trước & sau"
      : "d_z ghép cặp trong nhóm – chỉ mang tính mô tả; so sánh 2 nhóm dùng ANCOVA";
    const hakeG = (pPre.length && mean(pPre) < 10) ? ((mean(pPost) - mean(pPre)) / (10 - mean(pPre))) : null;

    const aiArr = students.map(function (s) { return Number(s.avg_ai_level || 0); });
    const totalDone = students.reduce(function (s, x) { return s + (x.topics_done || 0); }, 0);
    const totalIndep = students.reduce(function (s, x) { return s + (x.independent_topics || 0); }, 0);
    const totalRev = students.reduce(function (s, x) { return s + (x.hypothesis_revisions || 0); }, 0);
    const totalEvents = students.reduce(function (s, x) { return s + (x.event_count || 0); }, 0);
    const totalAiReq = students.reduce(function (s, x) { return s + (x.ai_requests || 0); }, 0);
    const totalJournals = students.reduce(function (s, x) { return s + (x.journal_count || 0); }, 0);

    return {
      nTotal: students.length,
      nPre: preAll.length,
      nPost: postAll.length,
      nPaired: diffs.length,
      mPre: mPre, sdPre: sdPre, minPre: preAll.length ? Math.min.apply(null, preAll) : null, maxPre: preAll.length ? Math.max.apply(null, preAll) : null,
      mPost: mPost, sdPost: sdPost, minPost: postAll.length ? Math.min.apply(null, postAll) : null, maxPost: postAll.length ? Math.max.apply(null, postAll) : null,
      mDiff: mDiff, sdDiff: sdDiff, tStat: tStat, cohenD: cohenD, effectLabel: effectLabel, hakeG: hakeG,
      mAi: students.length ? mean(aiArr) : 0, sdAi: students.length >= 2 ? sd(aiArr) : 0,
      totalDone: totalDone, totalIndep: totalIndep,
      indepRate: totalDone ? Math.round((totalIndep * 100) / totalDone) : 0,
      totalRev: totalRev, totalEvents: totalEvents, totalAiReq: totalAiReq, totalJournals: totalJournals,
    };
  }

  function byCondition(students, paired) {
    const out = {};
    ["ps-i", "i-ps"].forEach(function (c) {
      const ss = students.filter(function (s) { return s.condition === c; });
      const pp = (paired || []).filter(function (p) { return p.condition === c; });
      if (ss.length) out[c] = calcResearchStats(ss, pp);
    });
    return out;
  }
  const COND_NAME = { "ps-i": "PS-I (khám phá trước – dạy sau)", "i-ps": "I-PS (dạy trước – khám phá sau)" };

  async function api(action, payload) {
    const r = await fetch("/api/geolab-data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ action: action }, payload || {})),
    });
    if (!r.ok) {
      const err = await r.json().catch(function () { return {}; });
      throw new Error(err.error || ("HTTP " + r.status));
    }
    return r.json();
  }

  function downloadCsv(filename, rows) {
    if (!rows || !rows.length) {
      alert("Chưa có dữ liệu thực tế cho tập xuất này.");
      return;
    }
    const keys = Object.keys(rows[0]);
    const csvEscape = function (v) {
      const s = v == null ? "" : String(v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [keys.join(",")].concat(rows.map(function (row) {
      return keys.map(function (k) { return csvEscape(row[k]); }).join(",");
    }));
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 400);
  }

  function renderRadarSvg(means, labels) {
    const cx = 148, cy = 128, R = 88, n = labels.length;
    const rings = [1, 2, 3, 4].map(function (lv) {
      const pts = labels.map(function (_, i) {
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const r = (R * lv) / 4;
        return (cx + r * Math.cos(ang)).toFixed(1) + "," + (cy + r * Math.sin(ang)).toFixed(1);
      }).join(" ");
      return '<polygon points="' + pts + '" fill="none" stroke="#dbe2f0" stroke-width="1"/>';
    }).join("");
    const axes = labels.map(function (lb, i) {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const x2 = cx + R * Math.cos(ang), y2 = cy + R * Math.sin(ang);
      const lx = cx + (R + 20) * Math.cos(ang), ly = cy + (R + 15) * Math.sin(ang);
      return '<line x1="' + cx + '" y1="' + cy + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#e2e8f0"/>'
        + '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" font-size="10.5" font-weight="700" fill="#334155">' + esc(lb) + '</text>';
    }).join("");
    const polyPts = labels.map(function (_, i) {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const val = Math.max(0, Math.min(4, Number(means["c" + (i + 1)] || 0)));
      const r = (R * val) / 4;
      return (cx + r * Math.cos(ang)).toFixed(1) + "," + (cy + r * Math.sin(ang)).toFixed(1);
    }).join(" ");
    return '<svg viewBox="0 0 296 256" style="width:100%;max-width:305px;display:block;margin:0 auto" aria-label="Biểu đồ radar 8 tiêu chí Rubric">'
      + rings + axes
      + '<polygon points="' + polyPts + '" fill="rgba(69,39,160,0.20)" stroke="#4527a0" stroke-width="2.4"/>'
      + '</svg>';
  }

  function renderPrePostSvg(st) {
    const pre = st.mPre != null ? st.mPre : 0;
    const post = st.mPost != null ? st.mPost : 0;
    const hPre = Math.round((pre / 10) * 140), hPost = Math.round((post / 10) * 140);
    return '<svg viewBox="0 0 280 205" style="width:100%;max-width:290px;display:block;margin:0 auto">'
      + '<line x1="36" y1="168" x2="250" y2="168" stroke="#cbd5e1" stroke-width="1.5"/>'
      + '<rect x="66" y="' + (168 - hPre) + '" width="54" height="' + hPre + '" rx="7" fill="#94a3b8"/>'
      + '<text x="93" y="' + (159 - hPre) + '" text-anchor="middle" font-size="12.5" font-weight="800" fill="#334155">' + (st.mPre != null ? fmt(pre, 2) : "—") + '</text>'
      + '<text x="93" y="186" text-anchor="middle" font-size="11.5" font-weight="700" fill="#475569">Trước (n=' + st.nPre + ')</text>'
      + '<rect x="160" y="' + (168 - hPost) + '" width="54" height="' + hPost + '" rx="7" fill="#4527a0"/>'
      + '<text x="187" y="' + (159 - hPost) + '" text-anchor="middle" font-size="12.5" font-weight="800" fill="#312e81">' + (st.mPost != null ? fmt(post, 2) : "—") + '</text>'
      + '<text x="187" y="186" text-anchor="middle" font-size="11.5" font-weight="700" fill="#475569">Sau (n=' + st.nPost + ')</text>'
      + '</svg>';
  }

  function openPaperReportPdf(data, st, clsLabel) {
    const DATA = global.KHGeoLabData;
    const w = window.open("", "_blank", "width=960,height=1000");
    if (!w) { alert("Trình duyệt đang chặn cửa sổ bật lên — thầy vui lòng cho phép pop-up để in báo cáo PDF."); return; }
    const students = data.students || [];
    const rub = data.rubric_means || {};
    const topicMap = {};
    (data.topic_stats || []).forEach(function (t) { topicMap[t.topic_id] = t; });

    const htmlDoc = '<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Báo cáo Thực nghiệm AI-GeoLab</title>'
      + '<style>body{font-family:"Be Vietnam Pro",system-ui,sans-serif;max-width:860px;margin:24px auto;padding:0 18px;color:#0f172a;line-height:1.55}h1{font-size:20px;color:#1e1b4b;margin:0 0 4px}h2{font-size:15px;color:#4527a0;border-bottom:1.5px solid #cbd5e1;padding-bottom:4px;margin:18px 0 8px}.meta{font-size:12.5px;color:#475569;margin-bottom:14px}table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:12px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}th{background:#f1f5f9;font-weight:700}.num{text-align:right;font-variant-numeric:tabular-nums}@media print{.noprint{display:none}}</style>'
      + '</head><body>'
      + '<div class="noprint" style="text-align:right;margin-bottom:10px"><button type="button" id="glPrintBtn" style="padding:8px 16px;background:#4527a0;color:#fff;border:0;border-radius:8px;font-weight:700;cursor:pointer">In / Lưu Báo cáo PDF (A4)</button></div>'
      + '<h1>BÁO CÁO KẾT QUẢ THỰC NGHIỆM SƯ PHẠM — AI-GEOLAB (CHƯƠNG TỨ GIÁC TOÁN 8)</h1>'
      + '<div class="meta">Phạm vi: <b>' + esc(clsLabel) + '</b> · Cỡ mẫu thực nghiệm: <b>N = ' + st.nTotal + ' học sinh</b> · Ngày xuất báo cáo: ' + new Date().toLocaleString("vi-VN") + '</div>'
      + '<h2>Bảng 1. Thống kê mô tả và so sánh kết quả Trước – Sau thực nghiệm (Chuẩn APA)</h2>'
      + '<table><thead><tr><th>Chỉ số nghiên cứu</th><th class="num">Giá trị</th><th>Ghi chú / Diễn giải</th></tr></thead><tbody>'
      + '<tr><td>Cỡ mẫu học sinh tham gia (N)</td><td class="num">' + st.nTotal + '</td><td>HS đăng nhập thực nghiệm có mã ẩn danh GL-XXXXXX</td></tr>'
      + '<tr><td>Điểm Pre-test (Mean ± SD)</td><td class="num">' + (st.mPre != null ? fmt(st.mPre) + ' ± ' + fmt(st.sdPre || 0) : '—') + '</td><td>n = ' + st.nPre + (st.minPre != null ? ' (Min ' + st.minPre + ' – Max ' + st.maxPre + ')' : '') + '</td></tr>'
      + '<tr><td>Điểm Post-test (Mean ± SD)</td><td class="num">' + (st.mPost != null ? fmt(st.mPost) + ' ± ' + fmt(st.sdPost || 0) : '—') + '</td><td>n = ' + st.nPost + (st.minPost != null ? ' (Min ' + st.minPost + ' – Max ' + st.maxPost + ')' : '') + '</td></tr>'
      + '<tr><td>Độ tăng trung bình Δ (Sau − Trước, ghép cặp)</td><td class="num">' + (st.mDiff != null ? (st.mDiff >= 0 ? '+' : '') + fmt(st.mDiff) + ' ± ' + fmt(st.sdDiff || 0) : '—') + '</td><td>n ghép cặp = ' + st.nPaired + '</td></tr>'
      + '<tr><td>Kiểm định t ghép cặp / d_z (mô tả)</td><td class="num">' + (st.tStat != null ? 't = ' + fmt(st.tStat) + ' | d = ' + fmt(st.cohenD) : '—') + '</td><td>' + esc(st.effectLabel) + '</td></tr>'
      + '<tr><td>Hệ số tiến bộ chuẩn hoá Hake &lt;g&gt;</td><td class="num">' + (st.hakeG != null ? fmt(st.hakeG, 3) : '—') + '</td><td>&lt;g&gt; = (Sau − Trước) / (10 − Trước)</td></tr>'
      + '<tr><td>Mức hỗ trợ giàn giáo AI trung bình (0–5)</td><td class="num">' + fmt(st.mAi) + ' ± ' + fmt(st.sdAi) + '</td><td>Tổng ' + st.totalAiReq + ' lượt hỏi AI · Tỉ lệ độc lập: ' + st.indepRate + '%</td></tr>'
      + '<tr><td>Mức độ tham gia khám phá (Nhật kí / Giả thuyết / Thao tác)</td><td class="num">' + st.totalJournals + ' / ' + st.totalRev + ' / ' + st.totalEvents + '</td><td>Số nhật kí đã viết / Lần chỉnh sửa giả thuyết / Thao tác hình học</td></tr>'
      + '</tbody></table>'
      + '<h2>Bảng 2. Điểm trung bình 8 tiêu chí Rubric năng lực khám phá (thang 1–4, n = ' + (rub.n || 0) + ' lượt đánh giá)</h2>'
      + '<table><thead><tr><th>Mã</th><th>Tiêu chí năng lực</th><th class="num">Điểm TB (1–4)</th></tr></thead><tbody>'
      + DATA.RUBRIC.map(function (c, i) {
        return '<tr><td>TC' + (i + 1) + '</td><td>' + esc(c.name) + '</td><td class="num"><b>' + fmt(rub["c" + (i + 1)] || 0, 2) + '</b></td></tr>';
      }).join("") + '</tbody></table>'
      + '<h2>Bảng 3. Mức độ hoàn thành và mức hỗ trợ AI theo 9 chủ đề chương Tứ giác</h2>'
      + '<table><thead><tr><th>Bài</th><th>Chủ đề</th><th class="num">HS tham gia</th><th class="num">Hoàn thành</th><th class="num">Bước TB</th><th class="num">Mức AI TB</th></tr></thead><tbody>'
      + DATA.TOPICS.map(function (t) {
        const ts = topicMap[t.id] || { participants: 0, completed: 0, avg_steps: 0, avg_ai: 0 };
        return '<tr><td>Bài ' + t.order + '</td><td>' + esc(t.title) + '</td><td class="num">' + ts.participants + '</td><td class="num">' + ts.completed + '</td><td class="num">' + ts.avg_steps + '</td><td class="num">M' + ts.avg_ai + '</td></tr>';
      }).join("") + '</tbody></table>'
      + '<h2>Bảng 4. Danh sách học sinh ẩn danh phục vụ phụ lục nghiên cứu (N = ' + students.length + ')</h2>'
      + '<table><thead><tr><th>Mã ẩn danh</th><th>Lớp</th><th class="num">Bài xong</th><th class="num">Pre</th><th class="num">Post</th><th class="num">Δ</th><th class="num">AI TB</th><th class="num">Rubric TB</th></tr></thead><tbody>'
      + students.map(function (s) {
        return '<tr><td><b>' + esc(s.anon_code) + '</b></td><td>' + esc(s.class_name) + '</td><td class="num">' + s.topics_done + '/9</td><td class="num">' + (s.pre_score != null ? s.pre_score : '—') + '</td><td class="num">' + (s.post_score != null ? s.post_score : '—') + '</td><td class="num">' + (s.gain != null ? (s.gain >= 0 ? '+' : '') + s.gain : '—') + '</td><td class="num">M' + s.avg_ai_level + '</td><td class="num">' + (s.rubric_avg != null ? s.rubric_avg : '—') + '</td></tr>';
      }).join("") + '</tbody></table>'
      + '</body></html>';
    w.document.open(); w.document.write(htmlDoc); w.document.close();
    // Cửa sổ trống mang theo CSP của trang mẹ: gắn nút In từ đây thay cho onclick viết thẳng.
    const pb = w.document.getElementById("glPrintBtn");
    if (pb) pb.addEventListener("click", function () { w.print(); });
  }

  async function renderTeacherDashboard(container) {
    const DATA = global.KHGeoLabData;
    let selectedClass = "";
    let searchQ = "";
    let maskNames = false; // Mặc định hiện tên thật để thầy quản lí lớp; 1 chạm bật ẩn danh GL-XXXXXX khi chụp đưa bài báo!
    let lastData = null;

    async function loadAndDraw() {
      container.innerHTML = '<div class="gl-card" style="text-align:center;padding:34px;color:#475569"><b>Đang tổng hợp dữ liệu nghiên cứu…</b></div>';
      try {
        const data = await api("teacher_analytics", { className: selectedClass || null });
        lastData = data;
        draw(data);
      } catch (err) {
        container.innerHTML = '<div class="gl-card" style="border-color:#fecaca;background:#fef2f2;color:#991b1b"><b>Không tải được dữ liệu:</b> ' + esc(err.message) + '</div>';
      }
    }

    function draw(data) {
      const students = data.students || [];
      const filtered = students.filter(function (s) {
        if (!searchQ) return true;
        const q = searchQ.toLowerCase();
        return String(s.full_name || "").toLowerCase().includes(q)
          || String(s.anon_code || "").toLowerCase().includes(q)
          || String(s.class_name || "").toLowerCase().includes(q);
      });
      const st = calcResearchStats(students, data.paired_scores || []);
      const rub = data.rubric_means || {};
      const topicMap = {};
      (data.topic_stats || []).forEach(function (t) { topicMap[t.topic_id] = t; });
      const aiDist = data.ai_level_dist || {};
      const predStats = data.prediction_stats || {};
      const bc = byCondition(students, data.paired_scores || []);
      const maxAiCnt = Math.max(1, Number(aiDist[1] || 0), Number(aiDist[2] || 0), Number(aiDist[3] || 0), Number(aiDist[4] || 0), Number(aiDist[5] || 0));

      const classOpts = '<option value="">Tất cả lớp (' + (data.classes || []).length + ' lớp)</option>'
        + (data.classes || []).map(function (c) {
          return '<option value="' + esc(c) + '"' + (c === selectedClass ? " selected" : "") + '>' + esc(c) + '</option>';
        }).join("");

      container.innerHTML = ''
        // Thanh công cụ quản lí & viết bài báo
        + '<div class="gl-card" style="margin-bottom:14px">'
        + '<div class="gl-lab-bar" style="margin-bottom:0">'
        + '<div class="gl-lab-bar-l">'
        + '<select class="gl-sel" id="glClsFilter" aria-label="Lọc theo lớp">' + classOpts + '</select>'
        + '<input type="search" id="glStuSearch" value="' + esc(searchQ) + '" placeholder="Tìm theo tên hoặc mã GL-…" style="border:1.5px solid #cbd5e1;border-radius:9px;padding:6px 10px;font:inherit;font-size:13px;min-width:200px">'
        + '<button type="button" class="gl-btn sm' + (maskNames ? " pr" : "") + '" id="glToggleAnon">' + (maskNames ? "Đang ẩn tên (Chế độ bài báo)" : "Ẩn tên HS thành GL-XXXXXX") + '</button>'
        + '</div>'
        + '<div class="gl-lab-bar-r">'
        + '<button type="button" class="gl-btn sm soft-pr" id="glCopyApa">Sao chép Bảng APA (Word)</button>'
        + '<button type="button" class="gl-btn sm pr" id="glPdfReport">Xuất Báo cáo PDF (A4)</button>'
        + '<button type="button" class="gl-btn sm" id="glRefreshAn">Làm mới</button>'
        + '</div></div></div>'

        // 5 KPI trọng tâm viết bài báo
        + '<div class="gl-an-kpis">'
        + '<div class="gl-kpi"><b>' + st.nTotal + '</b><span>Học sinh tham gia (N)</span></div>'
        + '<div class="gl-kpi"><b>' + (st.mPre != null ? fmt(st.mPre) : "—") + '</b><span>Pre-test TB (SD=' + (st.sdPre != null ? fmt(st.sdPre) : "—") + ')</span></div>'
        + '<div class="gl-kpi"><b>' + (st.mPost != null ? fmt(st.mPost) : "—") + '</b><span>Post-test TB (SD=' + (st.sdPost != null ? fmt(st.sdPost) : "—") + ')</span></div>'
        + '<div class="gl-kpi"><b>' + (st.mDiff != null ? (st.mDiff >= 0 ? "+" : "") + fmt(st.mDiff) : "—") + '</b><span>Độ tăng Δ · d_z = ' + (st.cohenD != null ? fmt(st.cohenD) : "—") + '</span></div>'
        + '<div class="gl-kpi"><b>M' + fmt(st.mAi, 2) + '</b><span>Mức AI TB · Độc lập ' + st.indepRate + '%</span></div>'
        + '</div>'

        // Bảng 1 APA chuẩn bài báo
        + '<div class="gl-card" style="margin-bottom:14px">'
        + '<div class="gl-card-h"><h3>Bảng thống kê chuẩn bài báo khoa học (APA / SPSS)</h3><span class="gl-pill">' + esc(st.effectLabel) + '</span></div>'
        + '<div style="overflow:auto"><table class="gl-tbl"><thead><tr><th>Chỉ số phân tích</th><th>Kết quả định lượng</th><th>Diễn giải phục vụ báo cáo</th></tr></thead><tbody>'
        + '<tr><td><b>Pre-test vs Post-test</b></td><td>Trước: <b>' + (st.mPre != null ? fmt(st.mPre) + ' ± ' + fmt(st.sdPre || 0) : '—') + '</b> (n=' + st.nPre + ') → Sau: <b>' + (st.mPost != null ? fmt(st.mPost) + ' ± ' + fmt(st.sdPost || 0) : '—') + '</b> (n=' + st.nPost + ')</td><td>Chênh lệch ghép cặp (n=' + st.nPaired + '): <b>Δ = ' + (st.mDiff != null ? (st.mDiff >= 0 ? '+' : '') + fmt(st.mDiff) : '—') + '</b></td></tr>'
        + '<tr><td><b>Kiểm định t &amp; Mức ảnh hưởng</b></td><td><b>t = ' + (st.tStat != null ? fmt(st.tStat) : '—') + '</b> · <b>d_z = ' + (st.cohenD != null ? fmt(st.cohenD) : '—') + '</b> · <b>Hake &lt;g&gt; = ' + (st.hakeG != null ? fmt(st.hakeG, 3) : '—') + '</b></td><td>' + esc(st.effectLabel) + '</td></tr>'
        + '<tr><td><b>Mức độ tự chủ &amp; Giàn giáo AI</b></td><td>Mức AI TB: <b>' + fmt(st.mAi) + ' ± ' + fmt(st.sdAi) + '</b> (thang 0–5) · Tổng <b>' + st.totalAiReq + '</b> lượt hỏi</td><td>Hoàn thành <b>' + st.totalDone + '</b> bài, trong đó <b>' + st.totalIndep + '</b> bài độc lập (' + st.indepRate + '%)</td></tr>'
        + '<tr><td><b>Bằng chứng khám phá thực nghiệm</b></td><td><b>' + st.totalJournals + '</b> Nhật kí · <b>' + st.totalRev + '</b> lần sửa giả thuyết · <b>' + st.totalEvents + '</b> thao tác hình học</td><td>Dữ liệu có dấu thời gian thực, không suy luận năng lực chỉ từ số lần nhấp</td></tr>'
        + '</tbody></table></div></div>'

        // Bảng theo điều kiện thực nghiệm
        + '<div class="gl-card" style="margin-bottom:14px"><div class="gl-card-h"><h3>Theo điều kiện thực nghiệm</h3><span class="gl-pill soft">Phân tích chính thức: ANCOVA trên file CSV “Tổng hợp HS”</span></div>'
        + '<div style="overflow:auto"><table class="gl-tbl"><thead><tr><th>Điều kiện</th><th>N</th><th>Điểm trước (M ± SD)</th><th>Điểm sau (M ± SD)</th><th>Δ ghép cặp (n)</th><th>d_z</th></tr></thead><tbody>'
        + (Object.keys(bc).length ? Object.keys(bc).map(function (c) {
          const x = bc[c];
          return '<tr><td><b>' + esc(COND_NAME[c] || c) + '</b></td><td>' + x.nTotal + '</td><td>' + (x.mPre != null ? fmt(x.mPre) + ' ± ' + fmt(x.sdPre || 0) : '—') + '</td><td>' + (x.mPost != null ? fmt(x.mPost) + ' ± ' + fmt(x.sdPost || 0) : '—') + '</td><td>' + (x.mDiff != null ? (x.mDiff >= 0 ? '+' : '') + fmt(x.mDiff) + ' (' + x.nPaired + ')' : '—') + '</td><td>' + (x.cohenD != null ? fmt(x.cohenD) : '—') + '</td></tr>';
        }).join("") : '<tr><td colspan="6" style="color:#64748b">Chưa có dữ liệu.</td></tr>')
        + '</tbody></table></div></div>'

        // 6 Biểu đồ trực quan
        + '<div class="gl-charts">'
        + '<div class="gl-chart-box"><h3>1. Biểu đồ Radar 8 tiêu chí Rubric (n=' + (rub.n || 0) + ')</h3>' + renderRadarSvg(rub, ["TC1", "TC2", "TC3", "TC4", "TC5", "TC6", "TC7", "TC8"]) + '</div>'
        + '<div class="gl-chart-box"><h3>2. So sánh điểm Trước – Sau học tập</h3>' + renderPrePostSvg(st) + '</div>'
        + '<div class="gl-chart-box"><h3>3. Tỉ lệ dự đoán ban đầu đúng theo bài (Pha 1)</h3>'
        + DATA.TOPICS.map(function (t) {
          const ps = predStats[t.id] || { n: 0, correct: 0 };
          const pct = ps.n ? Math.round((ps.correct * 100) / ps.n) : 0;
          return '<div class="gl-bar-row"><span>Bài ' + t.order + '</span><div class="gl-bar-tr"><i style="width:' + pct + '%"></i></div><b>' + (ps.n ? pct + "% (n=" + ps.n + ")" : "—") + '</b></div>';
        }).join("") + '</div>'
        + '<div class="gl-chart-box"><h3>4. Heatmap 9 chủ đề Tứ giác (Độ khó &amp; AI)</h3><div class="gl-hm-grid">'
        + DATA.TOPICS.map(function (t) {
          const ts = topicMap[t.id] || { participants: 0, completed: 0, avg_ai: 0 };
          const bg = ts.avg_ai >= 3.2 ? "#fee2e2" : (ts.avg_ai >= 2 ? "#fef3c7" : (ts.participants ? "#ecfdf5" : "#f8fafc"));
          return '<div class="gl-hm-cell" style="background:' + bg + '"><b>Bài ' + t.order + '. ' + esc(t.title) + '</b><div style="color:#475569;margin-top:3px">Xong: ' + ts.completed + '/' + ts.participants + ' · Bước TB: ' + (ts.avg_steps || 0) + ' · AI: M' + ts.avg_ai + '</div></div>';
        }).join("") + '</div></div>'
        + '<div class="gl-chart-box"><h3>5. Phân bố mức hỗ trợ AI được cấp (giàn giáo)</h3>'
        + [1, 2, 3, 4, 5].map(function (lv) {
          const c = Number(aiDist[lv] || 0);
          const pct = Math.round((c * 100) / maxAiCnt);
          return '<div class="gl-bar-row"><span>Mức ' + lv + '</span><div class="gl-bar-tr"><i style="width:' + pct + '%"></i></div><b>' + c + ' lượt</b></div>';
        }).join("") + '</div>'
        + '<div class="gl-chart-box"><h3>6. Sai lầm hình học điển hình phát hiện</h3>'
        + ((data.misconceptions || []).length
          ? '<ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.6">' + data.misconceptions.map(function (m) { return '<li><b>' + esc(m.label) + ':</b> ' + m.count + ' lượt</li>'; }).join("") + '</ul>'
          : '<p style="font-size:13px;color:#64748b;margin:0">Chưa ghi nhận sai lầm điển hình nào từ học sinh.</p>')
        + '</div></div>'

        // Bảng quản lí học sinh chi tiết
        + '<div class="gl-card" style="margin-bottom:14px">'
        + '<div class="gl-card-h"><h3>Danh sách học sinh tham gia (' + filtered.length + '/' + students.length + ' HS)</h3>'
        + '<span style="font-size:12.5px;color:#64748b">Bấm <b>Xem bài &amp; Chấm</b> để đọc Nhật kí, ảnh hình học và xác nhận điểm Rubric</span></div>'
        + (filtered.length
          ? '<div style="overflow:auto"><table class="gl-tbl"><thead><tr><th>Mã NC</th><th>Họ tên học sinh</th><th>Lớp</th><th>ĐK</th><th>Tiến độ</th><th>Pre → Post (Δ)</th><th>AI TB</th><th>Nhật kí</th><th>Rubric TB</th><th>Thao tác</th></tr></thead><tbody>'
            + filtered.map(function (s) {
              const displayName = maskNames ? ("<i>(Đã ẩn danh)</i>") : ('<b>' + esc(s.full_name) + '</b>');
              const gainBadge = s.gain != null ? (' <span class="gl-pill ' + (s.gain >= 0 ? "ok" : "warn") + '">' + (s.gain >= 0 ? "+" : "") + s.gain + '</span>') : "";
              return '<tr>'
                + '<td><code>' + esc(s.anon_code) + '</code></td>'
                + '<td>' + displayName + '</td>'
                + '<td>' + esc(s.class_name) + '</td>'
                + '<td><span class="gl-pill soft">' + esc(s.condition || "") + '</span></td>'
                + '<td><b>' + s.topics_done + '/9</b> bài <span style="color:#64748b">(' + s.steps_done + ' bước)</span></td>'
                + '<td>' + (s.pre_score != null ? s.pre_score : "—") + ' → ' + (s.post_score != null ? s.post_score : "—") + gainBadge + '</td>'
                + '<td>M' + s.avg_ai_level + ' <span style="color:#64748b">(' + s.ai_requests + ')</span></td>'
                + '<td>' + s.journal_count + ' bài</td>'
                + '<td>' + (s.rubric_avg != null ? ('<b>' + s.rubric_avg + '/4</b> ' + (s.teacher_graded ? '<span class="gl-pill ok">GV ✓</span>' : "")) : "—") + '</td>'
                + '<td style="white-space:nowrap">'
                + '<button type="button" class="gl-btn sm soft-pr" data-openstu="' + esc(s.student_id) + '">Xem bài &amp; Chấm</button> '
                + '<button type="button" class="gl-btn sm ghost" data-delstu="' + esc(s.student_id) + '" data-stuname="' + esc(s.full_name) + '" title="Xoá bản ghi thử nghiệm này">Xoá</button>'
                + '</td></tr>';
            }).join("") + '</tbody></table></div>'
          : '<div style="padding:24px;text-align:center;color:#64748b;font-size:14px">Chưa có học sinh nào tham gia thực nghiệm. Khi học sinh vào <b>/ai-geolab</b>, chọn mục <b>Học sinh</b>, nhập tên và khoá học sinh do thầy/cô cung cấp rồi thao tác, kết quả sẽ lập tức hiện tại đây!</div>')
        + '</div>'

        // Xuất dữ liệu nghiên cứu (5 CSV chuẩn SPSS/Excel)
        + '<div class="gl-card">'
        + '<div class="gl-card-h"><h3>Xuất dữ liệu nghiên cứu (CSV ẩn danh GL-XXXXXX, không có họ tên · mở bằng Excel / SPSS / R)</h3></div>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
        + '<button type="button" class="gl-btn sm pr" data-exp="summary">1. Tổng hợp HS (điểm trước/sau theo 3 phần)</button>'
        + '<button type="button" class="gl-btn sm pr" data-exp="tests">2. Đề kiểm tra từng câu (0/1 – tính KR-20)</button>'
        + '<button type="button" class="gl-btn sm soft-pr" data-exp="predictions">3. Dự đoán ban đầu</button>'
        + '<button type="button" class="gl-btn sm soft-pr" data-exp="hypotheses">4. Các phiên bản giả thuyết</button>'
        + '<button type="button" class="gl-btn sm soft-pr" data-exp="journals">5. Nhật kí khám phá (bản cuối)</button>'
        + '<button type="button" class="gl-btn sm" data-exp="journal_versions">6. Mọi lần lưu Nhật kí</button>'
        + '<button type="button" class="gl-btn sm" data-exp="rubrics">7. Điểm Rubric (GV chấm)</button>'
        + '<button type="button" class="gl-btn sm" data-exp="ai_logs">8. Hội thoại AI (có cột mã hoá ICAP)</button>'
        + '<button type="button" class="gl-btn sm" data-exp="events">9. Nhật kí thao tác</button>'
        + '</div></div>';

      // Wire events
      container.querySelector("#glClsFilter").onchange = function (e) { selectedClass = e.target.value; loadAndDraw(); };
      container.querySelector("#glStuSearch").oninput = function (e) { searchQ = e.target.value; draw(lastData); };
      container.querySelector("#glToggleAnon").onclick = function () { maskNames = !maskNames; draw(lastData); };
      container.querySelector("#glRefreshAn").onclick = loadAndDraw;
      container.querySelector("#glPdfReport").onclick = function () { openPaperReportPdf(lastData, st, selectedClass || "Tất cả các lớp thực nghiệm"); };

      container.querySelector("#glCopyApa").onclick = function () {
        const btn = this;
        const tsv = [
          "Chỉ số nghiên cứu\tGiá trị\tGhi chú",
          "Cỡ mẫu (N)\t" + st.nTotal + "\tHọc sinh tham gia AI-GeoLab",
          "Điểm Pre-test (Mean ± SD)\t" + (st.mPre != null ? fmt(st.mPre) + " ± " + fmt(st.sdPre || 0) : "—") + "\tn=" + st.nPre,
          "Điểm Post-test (Mean ± SD)\t" + (st.mPost != null ? fmt(st.mPost) + " ± " + fmt(st.sdPost || 0) : "—") + "\tn=" + st.nPost,
          "Độ tăng Δ (ghép cặp)\t" + (st.mDiff != null ? fmt(st.mDiff) + " ± " + fmt(st.sdDiff || 0) : "—") + "\tn=" + st.nPaired,
          "Kiểm định t ghép cặp\t" + (st.tStat != null ? fmt(st.tStat) : "—") + "\t",
          "d_z (ghép cặp)\t" + (st.cohenD != null ? fmt(st.cohenD) : "—") + "\t" + st.effectLabel,
          "Hake <g>\t" + (st.hakeG != null ? fmt(st.hakeG, 3) : "—") + "\t",
          "Mức hỗ trợ AI TB (0-5)\t" + fmt(st.mAi) + " ± " + fmt(st.sdAi) + "\tĐộc lập: " + st.indepRate + "%",
        ].join("\n");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(tsv).then(function () {
            btn.textContent = "✓ Đã chép bảng (dán vào Word/Excel)";
            setTimeout(function () { btn.textContent = "Sao chép Bảng APA (Word)"; }, 2200);
          });
        } else {
          prompt("Sao chép bảng thống kê bên dưới:", tsv);
        }
      };

      container.querySelectorAll("[data-exp]").forEach(function (b) {
        b.onclick = async function () {
          const ds = b.dataset.exp;
          const old = b.textContent;
          b.disabled = true; b.textContent = "Đang xuất…";
          try {
            const res = await api("teacher_export", { dataset: ds, className: selectedClass || null });
            downloadCsv("ai-geolab-" + ds + "-" + new Date().toISOString().slice(0, 10) + ".csv", res.rows || []);
          } catch (ex) { alert("Lỗi xuất CSV: " + ex.message); }
          b.disabled = false; b.textContent = old;
        };
      });

      container.querySelectorAll("[data-delstu]").forEach(function (b) {
        b.onclick = async function () {
          if (!confirm("Thầy có chắc muốn xoá toàn bộ dữ liệu thực nghiệm của học sinh \"" + b.dataset.stuname + "\"? (Hữu ích để xoá bản ghi thử nghiệm trước khi thu thập số liệu thật.)")) return;
          try {
            await api("teacher_delete_participant", { studentId: b.dataset.delstu });
            loadAndDraw();
          } catch (ex) { alert("Lỗi xoá: " + ex.message); }
        };
      });

      container.querySelectorAll("[data-openstu]").forEach(function (b) {
        b.onclick = function () { openStudentModal(b.dataset.openstu); };
      });
    }

    async function openStudentModal(studentId) {
      const ov = document.createElement("div");
      ov.className = "gl-modal-ov";
      ov.innerHTML = '<div class="gl-modal"><p style="text-align:center;color:#475569">Đang tải hồ sơ chi tiết học sinh…</p></div>';
      document.body.appendChild(ov);
      ov.onclick = function (e) { if (e.target === ov) ov.remove(); };

      try {
        const detail = await api("teacher_student_detail", { studentId: studentId });
        const p = detail.participant;
        const jByTopic = {};
        (detail.journals || []).forEach(function (j) { jByTopic[j.topic_id] = j; });
        const rubByTopic = {};
        (detail.assessments || []).forEach(function (a) { if (a.kind === "rubric") rubByTopic[a.topic_id] = a; });
        const progByTopic = {};
        (detail.progress || []).forEach(function (pr) { progByTopic[pr.topic_id] = pr; });

        const firstTopic = (detail.journals && detail.journals.length) ? detail.journals[0].topic_id
          : ((detail.progress && detail.progress.length) ? detail.progress[0].topic_id : "t4");
        let selTopic = firstTopic;

        function drawModal() {
          const j = jByTopic[selTopic] || null;
          const rRec = rubByTopic[selTopic] || null;
          const pr = progByTopic[selTopic] || null;
          const scores = (rRec && rRec.rubric_teacher) || (rRec && rRec.rubric_ai && rRec.rubric_ai.scores) || {};
          const topicLogs = (detail.ai_logs || []).filter(function (l) { return l.topic_id === selTopic; });

          const tOpts = DATA.TOPICS.map(function (t) {
            const hasJ = !!jByTopic[t.id], hasR = !!(rubByTopic[t.id] && rubByTopic[t.id].rubric_teacher);
            return '<option value="' + t.id + '"' + (t.id === selTopic ? " selected" : "") + '>Bài ' + t.order + ': ' + esc(t.title) + (hasJ ? " [Có Nhật kí]" : "") + (hasR ? " [GV đã chấm]" : "") + '</option>';
          }).join("");

          ov.innerHTML = '<div class="gl-modal">'
            + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px">'
            + '<div><h3 style="margin:0;font-size:17px;color:#1e1b4b">' + (maskNames ? esc(p.anon_code) : esc(p.full_name)) + ' <code style="font-size:13px">' + esc(p.anon_code) + '</code></h3>'
            + '<div style="font-size:12.5px;color:#64748b">Lớp: ' + esc(p.class_name) + ' · Hoạt động gần nhất: ' + new Date(p.last_active_at).toLocaleString("vi-VN") + '</div></div>'
            + '<button type="button" class="gl-btn sm" id="glCloseMod">Đóng ✕</button></div>'
            + '<div style="margin-bottom:12px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">'
            + '<label for="glModTopic" style="font-size:13px;font-weight:700">Chọn bài học:</label>'
            + '<select id="glModTopic" class="gl-sel">' + tOpts + '</select>'
            + (pr ? '<span class="gl-pill">Đã xong ' + (pr.completed_steps || []).length + ' bước · Mức AI: M' + (pr.max_ai_level || 0) + '</span>' : '<span class="gl-pill soft">Chưa mở bài này</span>')
            + '</div>'
            + (j && safeSnap(j.snapshot_data) ? '<div class="gl-snap-box" style="margin-bottom:12px"><div style="font-size:12px;font-weight:700;margin-bottom:5px">Ảnh sản phẩm hình học học sinh chụp:</div><img src="' + esc(safeSnap(j.snapshot_data)) + '" alt="Ảnh hình học"></div>' : "")
            + (j ? '<div style="background:#f8faff;border:1px solid #e2e8f0;border-radius:11px;padding:12px;margin-bottom:12px;font-size:13px;line-height:1.55">'
              + (function () {
                const pq = (DATA.PREDICT || {})[selTopic], pr = j.prediction;
                const hist = (j.hypothesis_history || []).map(function (h) { return '<li>' + esc(h.text) + ' <small style="color:#64748b">(' + esc(h.source) + ' · ' + esc(new Date(h.at).toLocaleString("vi-VN")) + ')</small></li>'; }).join("");
                return '<div><b>Dự đoán ban đầu:</b> ' + (pr && pq ? esc(pq.o[pr.choice] || "") + (pr.correct ? ' <span class="gl-pill ok">đúng</span>' : ' <span class="gl-pill warn">chưa đúng</span>') + ' — <i>' + esc(pr.reason || "") + '</i>' : "(Không có)") + '</div>'
                  + '<div><b>Quan sát (tự viết):</b> ' + esc(j.observations || "(Trống)") + '</div>'
                  + '<div><b>Các phiên bản giả thuyết:</b>' + (hist ? '<ol style="margin:2px 0 0;padding-left:18px">' + hist + '</ol>' : " (Trống)") + (j.hyp_blocks_used ? ' <span class="gl-pill warn">có dùng mảnh ghép</span>' : "") + '</div>'
                  + '<div><b>Kiểm chứng:</b> ' + esc((j.verification_chips || []).join("; ")) + ' — ' + esc(j.verification_text || "") + (j.verdict ? ' <span class="gl-pill soft">' + (j.verdict === "keep" ? "giữ" : "sửa") + '</span>' : "") + '</div>'
                  + '<div><b>Tự đối chiếu:</b> ' + esc(j.compare_self || "") + ' — ' + esc(j.compare_text || "") + '</div>'
                  + '<div><b>Giải thích (tự viết):</b> ' + esc(j.explanation_typed || "(Trống)") + '</div>'
                  + '<div><b>Thứ tự chứng minh:</b> ' + (j.proof_attempts ? (j.proof_correct ? "đúng" : "chưa đúng") + " sau " + j.proof_attempts + " lần kiểm tra" : "(chưa làm)") + '</div>'
                  + '<div><b>Phát biểu (điền khuyết):</b> ' + esc(j.conclusion || "(Trống)") + '</div>'
                  + '<div><b>Cảm nhận:</b> ' + esc(j.difficulties || "(Không)") + '</div>';
              })()
              + '</div>'
              : '<p style="font-size:13px;color:#64748b;margin:0 0 12px">Học sinh chưa ghi Nhật kí khám phá cho bài này.</p>')
            + (topicLogs.length ? '<details style="margin-bottom:12px;font-size:12.5px"><summary style="cursor:pointer;font-weight:700;color:#4527a0">Xem lịch sử hỏi Trợ lý AI (' + topicLogs.length + ' lượt)</summary><div style="margin-top:6px;display:flex;flex-direction:column;gap:6px">'
              + topicLogs.map(function (l) {
                return '<div style="padding:7px 9px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px"><b>Bước ' + l.step_no + ' (' + esc(l.step_key || "") + ') · xin Mức ' + (l.requested_level || "?") + ' → cấp Mức ' + l.scaffolding_level + ':</b> ' + esc(l.student_prompt) + '<div style="color:#475569;margin-top:3px">↳ ' + esc(String(l.ai_reply || "").slice(0, 400)) + '</div>' + (l.misconception_detected ? ' <span class="gl-pill warn">' + esc(l.misconception_detected) + '</span>' : "") + '</div>';
              }).join("") + '</div></details>' : "")
            + '<div style="border-top:1.5px solid #e2e8f0;padding-top:12px">'
            + '<h4 style="margin:0 0 8px;font-size:14.5px;color:#1e1b4b">Chấm / Xác nhận điểm Rubric 8 tiêu chí (Giáo viên)</h4>'
            + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">'
            + DATA.RUBRIC.map(function (c, i) {
              const cur = Number(scores[c.id] || 0);
              return '<div style="border:1px solid #e2e8f0;border-radius:9px;padding:7px 9px"><div style="font-size:12px;font-weight:700;margin-bottom:4px">TC' + (i + 1) + '. ' + esc(c.name) + '</div>'
                + '<select class="gl-sel" data-rc="' + c.id + '" style="width:100%;font-size:12.5px">'
                + [1, 2, 3, 4].map(function (lv) {
                  return '<option value="' + lv + '"' + (cur === lv ? " selected" : "") + '>Mức ' + lv + ' — ' + ["", "Chưa đạt", "Đạt một phần", "Đạt yêu cầu", "Thành thạo"][lv] + '</option>';
                }).join("") + '</select></div>';
            }).join("") + '</div>'
            + '<textarea id="glModNote" rows="2" placeholder="Nhận xét chuyên môn của giáo viên…" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:9px;padding:8px 10px;font:inherit;font-size:13px;margin-bottom:10px">' + esc((rRec && rRec.teacher_note) || "") + '</textarea>'
            + '<div style="display:flex;justify-content:flex-end;gap:8px">'
            + '<button type="button" class="gl-btn pr" id="glSaveRubricBtn">Lưu điểm Rubric Giáo viên</button>'
            + '</div></div></div>';

          ov.querySelector("#glCloseMod").onclick = function () { ov.remove(); };
          ov.querySelector("#glModTopic").onchange = function (e) { selTopic = e.target.value; drawModal(); };
          ov.querySelector("#glSaveRubricBtn").onclick = async function () {
            const btn = this;
            btn.disabled = true; btn.textContent = "Đang lưu…";
            const rubricObj = {};
            ov.querySelectorAll("[data-rc]").forEach(function (sel) { rubricObj[sel.dataset.rc] = Number(sel.value); });
            const note = ov.querySelector("#glModNote").value.trim();
            try {
              await api("teacher_grade_rubric", { studentId: studentId, topicId: selTopic, rubric: rubricObj, note: note });
              rubByTopic[selTopic] = Object.assign({}, rubByTopic[selTopic] || {}, { rubric_teacher: rubricObj, teacher_note: note });
              btn.textContent = "✓ Đã lưu đánh giá Giáo viên";
              setTimeout(function () { ov.remove(); loadAndDraw(); }, 700);
            } catch (ex) {
              alert("Lỗi lưu Rubric: " + ex.message);
              btn.disabled = false; btn.textContent = "Lưu điểm Rubric Giáo viên";
            }
          };
        }
        drawModal();
      } catch (err) {
        const md = ov.querySelector(".gl-modal");
        md.innerHTML = '<p style="color:#b91c1c">Lỗi tải hồ sơ: ' + esc(err.message) + '</p><button type="button" class="gl-btn sm">Đóng</button>';
        md.querySelector("button").addEventListener("click", function () { ov.remove(); });
      }
    }

    await loadAndDraw();
  }

  global.KHGeoLabAnalytics = {
    render: renderTeacherDashboard,
  };
})(window);
