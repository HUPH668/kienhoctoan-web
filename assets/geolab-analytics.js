/* MODULE 6: TEACHER ANALYTICS & RESEARCH EXPORT — Dashboard Giáo viên & Nhà nghiên cứu
   Chỉ hiển thị dữ liệu học sinh THẬT từ Supabase (t_geolab_analytics / t_geolab_export).
   Không tạo dữ liệu giả; hỗ trợ chấm/điều chỉnh Rubric 8 tiêu chí và xuất CSV ẩn danh chuẩn nghiên cứu. */
(function (global) {
  "use strict";

  var SB_URL = (global.KHT_CONFIG && global.KHT_CONFIG.SUPABASE_URL) || "https://zzsmzgapalhlnynkxidk.supabase.co";
  var SB_KEY = (global.KHT_CONFIG && global.KHT_CONFIG.SUPABASE_KEY) || "sb_publishable_6lESbRO15TZ3Ew3H5QiV8g_8NGzjDEc";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function getTeacherToken() {
    try {
      var raw = localStorage.getItem("kt_teacher_sess");
      var s = raw ? JSON.parse(raw) : null;
      return s && s.access_token ? s.access_token : "";
    } catch (e) { return ""; }
  }

  async function teacherRpc(fn, args) {
    var tok = getTeacherToken();
    if (!tok) throw new Error("Chưa đăng nhập tài khoản Giáo viên.");
    var r = await fetch(SB_URL + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: { apikey: SB_KEY, Authorization: "Bearer " + tok, "Content-Type": "application/json" },
      body: JSON.stringify(args || {}),
    });
    if (!r.ok) {
      var t = await r.text();
      throw new Error("Không tải được dữ liệu giáo viên (" + r.status + "): " + t.slice(0, 140));
    }
    return r.json();
  }

  function downloadCsv(filename, rows) {
    if (!rows || !rows.length) {
      alert("Chưa có dữ liệu thật nào trong tập này để xuất CSV.");
      return;
    }
    var cols = Object.keys(rows[0]);
    var cell = function (v) {
      var s = v == null ? "" : (typeof v === "object" ? JSON.stringify(v) : String(v));
      if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    };
    var lines = [cols.map(cell).join(",")].concat(rows.map(function (r) {
      return cols.map(function (c) { return cell(r[c]); }).join(",");
    }));
    var blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  // Biểu đồ Radar 8 tiêu chí năng lực (SVG thuần, nhẹ và chuẩn xác)
  function radarSvg(rubrics, criteria) {
    var sums = {}, cnts = {};
    criteria.forEach(function (c) { sums[c.id] = 0; cnts[c.id] = 0; });
    (rubrics || []).forEach(function (r) {
      var sc = (r.rubric && (r.rubric.scores || r.rubric)) || {};
      criteria.forEach(function (c) {
        var v = Number(sc[c.id]);
        if (v >= 1 && v <= 4) { sums[c.id] += v; cnts[c.id] += 1; }
      });
    });
    var avgs = criteria.map(function (c) { return cnts[c.id] ? +(sums[c.id] / cnts[c.id]).toFixed(2) : 0; });
    var hasAny = avgs.some(function (v) { return v > 0; });
    if (!hasAny) return '<p class="muted" style="font-size:13px;margin:8px 0">Chưa có bản đánh giá Rubric nào để vẽ biểu đồ Radar.</p>';

    var cx = 155, cy = 128, R = 88, n = criteria.length;
    var pt = function (i, val) {
      var ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
      var r = (val / 4) * R;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    };
    var rings = [1, 2, 3, 4].map(function (lv) {
      var pts = criteria.map(function (_, i) { return pt(i, lv).map(function (x) { return x.toFixed(1); }).join(","); }).join(" ");
      return '<polygon points="' + pts + '" fill="none" stroke="#e2e8f0" stroke-width="1"/>';
    }).join("");
    var axes = criteria.map(function (c, i) {
      var p = pt(i, 4);
      var lp = pt(i, 4.75);
      return '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#cbd5e1" stroke-width="1"/>'
        + '<text x="' + lp[0].toFixed(1) + '" y="' + lp[1].toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" font-size="10.5" font-weight="700" fill="#334155">TC' + (i + 1) + ' (' + avgs[i] + ')</text>';
    }).join("");
    var polyPts = avgs.map(function (v, i) { return pt(i, v).map(function (x) { return x.toFixed(1); }).join(","); }).join(" ");
    return '<svg viewBox="0 0 310 256" style="width:100%;max-width:320px;display:block;margin:0 auto" role="img" aria-label="Biểu đồ radar 8 tiêu chí năng lực">'
      + rings + axes
      + '<polygon points="' + polyPts + '" fill="rgba(37,99,235,0.22)" stroke="#2563eb" stroke-width="2.2"/>'
      + avgs.map(function (v, i) { var p = pt(i, v); return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.5" fill="#1d4ed8"/>'; }).join("")
      + '</svg>';
  }

  function prePostChart(students) {
    var paired = (students || []).filter(function (s) { return s.pre_score != null || s.post_score != null; });
    if (!paired.length) return '<p class="muted" style="font-size:13px;margin:8px 0">Chưa có học sinh nào làm bài Pre-test / Post-test.</p>';
    var preList = paired.filter(function (s) { return s.pre_score != null; }).map(function (s) { return +s.pre_score; });
    var postList = paired.filter(function (s) { return s.post_score != null; }).map(function (s) { return +s.post_score; });
    var avgPre = preList.length ? (preList.reduce(function (a, b) { return a + b; }, 0) / preList.length) : 0;
    var avgPost = postList.length ? (postList.reduce(function (a, b) { return a + b; }, 0) / postList.length) : 0;
    var row = function (lbl, val, n, col) {
      return '<div class="gl-bar-row"><span>' + lbl + ' (' + n + ')</span><div class="gl-bar-tr"><i style="width:' + Math.min(100, val * 10) + '%;background:' + col + '"></i></div><b>' + val.toFixed(2) + '</b></div>';
    };
    return row("Trước học (Pre)", avgPre, preList.length, "#64748b")
      + row("Sau học (Post)", avgPost, postList.length, "#059669")
      + (preList.length && postList.length ? '<p style="font-size:12.5px;color:#0f172a;margin:8px 0 0">Chênh lệch trung bình (Post − Pre): <b style="color:' + (avgPost >= avgPre ? "#059669" : "#dc2626") + '">' + (avgPost - avgPre >= 0 ? "+" : "") + (avgPost - avgPre).toFixed(2) + ' điểm</b></p>' : "");
  }

  function openRubricModal(item, criteria, onSaved) {
    var cur = (item.rubric_teacher && (item.rubric_teacher.scores || item.rubric_teacher))
      || (item.rubric_ai && (item.rubric_ai.scores || item.rubric_ai)) || {};
    var ov = document.createElement("div");
    ov.className = "gl-modal-ov";
    ov.innerHTML = '<div class="gl-modal">'
      + '<div class="gl-card-h"><h3>Đánh giá &amp; Hiệu chỉnh Rubric · ' + esc(item.anon_code) + ' (' + esc(item.topic_id.toUpperCase()) + ')</h3><button type="button" class="gl-btn sm" data-x>Đóng</button></div>'
      + '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px;font-size:13px;margin-bottom:12px">'
      + '<div><b>Quan sát:</b> ' + esc(item.observations || "—") + '</div>'
      + '<div><b>Giả thuyết:</b> ' + esc(item.hypothesis || "—") + '</div>'
      + '<div><b>Kết luận:</b> ' + esc(item.conclusion || "—") + '</div>'
      + '<div><b>Lập luận:</b> ' + esc(item.explanation || "—") + '</div>'
      + '<div><b>Mức AI đã dùng:</b> Mức ' + (item.ai_level_used || 0) + ' · Số lần sửa giả thuyết: ' + (item.revisions || 0) + '</div>'
      + '</div>'
      + '<table class="gl-rubric-tbl"><thead><tr><th>Tiêu chí</th><th style="width:120px">Mức (1–4)</th><th>Mô tả hành vi tương ứng</th></tr></thead><tbody>'
      + criteria.map(function (c, idx) {
        var v = Number(cur[c.id]) || 2;
        return '<tr><td><b>TC' + (idx + 1) + '.</b> ' + esc(c.name) + '</td>'
          + '<td><select class="gl-sel" data-cid="' + c.id + '">' + [1, 2, 3, 4].map(function (lv) {
            return '<option value="' + lv + '"' + (lv === v ? " selected" : "") + '>Mức ' + lv + '</option>';
          }).join("") + '</select></td>'
          + '<td data-desc="' + c.id + '" style="font-size:12px;color:#475569">' + esc(c.levels[v - 1]) + '</td></tr>';
      }).join("")
      + '</tbody></table>'
      + '<div class="gl-jf" style="margin-top:10px"><label for="glTNote">Nhận xét sư phạm của giáo viên</label><textarea id="glTNote" rows="2" placeholder="Ghi nhận điểm mạnh, sai lầm cần khắc phục…">' + esc(item.teacher_note || "") + '</textarea></div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button type="button" class="gl-btn" data-x>Huỷ</button><button type="button" class="gl-btn pr" data-save>Lưu đánh giá chính thức</button></div>'
      + '</div>';
    document.body.appendChild(ov);
    ov.querySelectorAll("[data-x]").forEach(function (b) { b.onclick = function () { ov.remove(); }; });
    ov.querySelectorAll("select[data-cid]").forEach(function (sel) {
      sel.onchange = function () {
        var c = criteria.find(function (x) { return x.id === sel.dataset.cid; });
        var td = ov.querySelector('[data-desc="' + sel.dataset.cid + '"]');
        if (c && td) td.textContent = c.levels[Number(sel.value) - 1] || "";
      };
    });
    ov.querySelector("[data-save]").onclick = async function () {
      var btn = this;
      btn.disabled = true;
      var scores = {};
      ov.querySelectorAll("select[data-cid]").forEach(function (sel) { scores[sel.dataset.cid] = Number(sel.value); });
      var note = ov.querySelector("#glTNote").value.trim();
      try {
        await teacherRpc("t_geolab_grade_rubric", {
          p_student_id: item.student_id,
          p_topic_id: item.topic_id,
          p_rubric_teacher: { scores: scores },
          p_teacher_note: note,
        });
        ov.remove();
        if (onSaved) onSaved();
      } catch (e) {
        alert("Lỗi khi lưu Rubric: " + e.message);
        btn.disabled = false;
      }
    };
  }

  async function renderAnalytics(host) {
    var dataLib = global.KHGeoLabData;
    var tok = getTeacherToken();
    if (!tok) {
      host.innerHTML = '<div class="gl-card" style="max-width:680px;margin:18px auto;text-align:center;padding:28px">'
        + '<h2 style="margin:0 0 8px;color:#1e293b">Khu vực Quản trị &amp; Phân tích Nghiên cứu (Dành cho Giáo viên)</h2>'
        + '<p style="color:#475569;font-size:14px;margin:0 0 16px">Để bảo mật dữ liệu học sinh và mã nghiên cứu ẩn danh, bảng phân tích chỉ mở sau khi thầy cô đăng nhập bằng tài khoản Giáo viên Kiến Học Toán.</p>'
        + '<a class="gl-btn pr" href="/giaovien.html" style="text-decoration:none;display:inline-block">Đăng nhập tài khoản Giáo viên ↗</a>'
        + '</div>';
      return;
    }

    var selectedClass = "";
    var consentedOnly = false;

    async function load() {
      host.innerHTML = '<div class="gl-card"><p style="margin:0;color:#64748b">Đang tải dữ liệu thực tế từ Supabase…</p></div>';
      var d;
      try {
        d = await teacherRpc("t_geolab_analytics", { p_class_id: selectedClass ? Number(selectedClass) : null });
      } catch (e) {
        host.innerHTML = '<div class="gl-card"><p style="color:#dc2626;margin:0">' + esc(e.message) + '</p></div>';
        return;
      }

      var students = d.students || [];
      var topics = dataLib.TOPICS;
      var tMap = {};
      (d.topic_stats || []).forEach(function (x) { tMap[x.topic_id] = x; });
      var totalStu = students.length;
      var consentedN = students.filter(function (s) { return s.consented; }).length;
      var totalAi = students.reduce(function (a, s) { return a + (s.ai_requests || 0); }, 0);
      var avgAiLvl = totalStu ? (students.reduce(function (a, s) { return a + Number(s.avg_ai_level || 0); }, 0) / totalStu).toFixed(2) : "0";
      var avgInd = totalStu ? (students.reduce(function (a, s) { return a + Number(s.independent_rate || 0); }, 0) / totalStu).toFixed(1) : "0";

      // Van Hiele distribution
      var vhCnt = { 1: 0, 2: 0, 3: 0 };
      students.forEach(function (s) { var v = Math.min(3, Math.max(1, s.van_hiele || 1)); vhCnt[v]++; });
      var aiDistMap = {};
      (d.ai_level_dist || []).forEach(function (x) { aiDistMap[x.level] = x.n; });
      var maxAiDist = Math.max(1, ...(Object.values(aiDistMap).concat([1])));

      host.innerHTML = '<div class="gl-card" style="margin-bottom:14px">'
        + '<div class="gl-card-h" style="flex-wrap:wrap">'
        + '<h2>Dashboard Phân tích &amp; Nghiên cứu Khoa học (AI-GeoLab)</h2>'
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">'
        + '<select class="gl-sel" id="glAnCls"><option value="">Tất cả lớp (' + (d.classes || []).length + ')</option>'
        + (d.classes || []).map(function (c) { return '<option value="' + c.id + '"' + (String(c.id) === String(selectedClass) ? " selected" : "") + '>' + esc(c.name) + '</option>'; }).join("")
        + '</select>'
        + '<label style="font-size:12.5px;display:inline-flex;align-items:center;gap:5px"><input type="checkbox" id="glExpCons"' + (consentedOnly ? " checked" : "") + '>Chỉ xuất HS đã đồng ý NC</label>'
        + '<button type="button" class="gl-btn sm" data-exp="summary">Xuất CSV Tiến độ</button>'
        + '<button type="button" class="gl-btn sm" data-exp="journals">Xuất CSV Nhật kí</button>'
        + '<button type="button" class="gl-btn sm" data-exp="rubrics">Xuất CSV Rubric</button>'
        + '<button type="button" class="gl-btn sm" data-exp="ai_logs">Xuất CSV Hỗ trợ AI</button>'
        + '<button type="button" class="gl-btn sm" data-exp="events">Xuất CSV Tương tác</button>'
        + '</div></div>'
        + '<p style="margin:0;font-size:12.5px;color:#64748b">Mọi chỉ số hiển thị từ dữ liệu thực tế trên Supabase với mã ẩn danh <code>GL-XXXXXX</code>; không suy luận năng lực chỉ từ thời gian hay số lần bấm chuột.</p>'
        + '</div>'
        + '<div class="gl-an-kpis">'
        + '<div class="gl-kpi"><b>' + totalStu + '</b><span>Học sinh tham gia AI-GeoLab</span></div>'
        + '<div class="gl-kpi"><b>' + consentedN + '/' + totalStu + '</b><span>Đã đồng ý tham gia nghiên cứu</span></div>'
        + '<div class="gl-kpi"><b>' + totalAi + '</b><span>Tổng lượt yêu cầu gợi ý AI</span></div>'
        + '<div class="gl-kpi"><b>' + avgAiLvl + ' / 5</b><span>Mức hỗ trợ AI trung bình</span></div>'
        + '<div class="gl-kpi"><b>' + avgInd + '%</b><span>Tỉ lệ hoàn thành độc lập</span></div>'
        + '</div>'
        + '<div class="gl-charts">'
        + '<div class="gl-chart-box"><h3>1. Biểu đồ Radar 8 tiêu chí năng lực</h3>' + radarSvg(d.rubrics, dataLib.RUBRIC) + '</div>'
        + '<div class="gl-chart-box"><h3>2. So sánh Trước – Sau học tập (Pre / Post)</h3>' + prePostChart(students)
        + '<h3 style="margin-top:16px">3. Phân bố mức tư duy Van Hiele</h3>'
        + [1, 2, 3].map(function (lv) {
          var w = totalStu ? Math.round((vhCnt[lv] * 100) / totalStu) : 0;
          return '<div class="gl-bar-row"><span>Mức ' + lv + '</span><div class="gl-bar-tr"><i style="width:' + w + '%;background:' + dataLib.VAN_HIELE[lv].color + '"></i></div><b>' + vhCnt[lv] + ' HS</b></div>';
        }).join("") + '</div>'
        + '<div class="gl-chart-box"><h3>4. Heatmap mức độ khó khăn theo 9 chủ đề</h3><div class="gl-hm-grid">'
        + topics.map(function (t) {
          var st = tMap[t.id] || { started: 0, completed: 0, avg_ai_level: 0 };
          var lvl = Number(st.avg_ai_level || 0);
          var bg = !st.started ? "#f8fafc" : (lvl >= 3.5 ? "#fee2e2" : (lvl >= 2 ? "#fef3c7" : "#dcfce7"));
          return '<div class="gl-hm-cell" style="background:' + bg + '"><b>' + t.order + '. ' + esc(t.title) + '</b><div style="color:#475569;margin-top:3px">HT: ' + st.completed + '/' + st.started + ' · AI: ' + lvl.toFixed(1) + '</div></div>';
        }).join("") + '</div></div>'
        + '<div class="gl-chart-box"><h3>5. Thống kê mức hỗ trợ giàn giáo AI (1–5)</h3>'
        + [1, 2, 3, 4, 5].map(function (lv) {
          var n = aiDistMap[lv] || 0;
          return '<div class="gl-bar-row"><span>Mức ' + lv + '</span><div class="gl-bar-tr"><i style="width:' + Math.round((n * 100) / maxAiDist) + '%"></i></div><b>' + n + '</b></div>';
        }).join("")
        + '<h3 style="margin-top:14px">6. Sai lầm hình học thường gặp</h3>'
        + ((d.misconceptions && d.misconceptions.length)
          ? '<ul style="margin:0;padding-left:18px;font-size:12.5px;color:#334155">' + d.misconceptions.map(function (m) { return '<li>' + esc(m.name) + ' (<b>' + m.n + '</b> lượt)</li>'; }).join("") + '</ul>'
          : '<p class="muted" style="font-size:12.5px;margin:0">Chưa ghi nhận sai lầm điển hình nào.</p>')
        + '</div></div>'
        + '<div class="gl-card" style="margin-bottom:14px"><div class="gl-card-h"><h3>Danh sách học sinh theo mã nghiên cứu ẩn danh (' + totalStu + ')</h3></div>'
        + (totalStu ? '<div style="overflow:auto"><table class="gl-tbl"><thead><tr><th>Mã NC</th><th>Lớp</th><th>Đồng ý NC</th><th>Chủ đề HT</th><th>Van Hiele</th><th>Pre → Post</th><th>Lượt AI</th><th>Mức AI TB</th><th>Độc lập</th></tr></thead><tbody>'
          + students.map(function (s) {
            return '<tr><td><b>' + esc(s.anon_code) + '</b></td><td>' + esc(s.class_name) + '</td><td>' + (s.consented ? '<span class="gl-pill ok">Đã đồng ý</span>' : '<span class="gl-pill warn">Chưa</span>') + '</td>'
              + '<td>' + s.topics_done + ' / 9</td><td>Mức ' + s.van_hiele + '</td>'
              + '<td>' + (s.pre_score != null ? s.pre_score : "—") + ' → ' + (s.post_score != null ? s.post_score : "—") + '</td>'
              + '<td>' + s.ai_requests + '</td><td>' + s.avg_ai_level + '</td><td>' + s.independent_rate + '%</td></tr>';
          }).join("") + '</tbody></table></div>'
          : '<p class="muted" style="font-size:13.5px;margin:0">Chưa có học sinh nào thực hiện nhiệm vụ trên AI-GeoLab. Khi học sinh đăng nhập và khám phá, dữ liệu thực tế sẽ xuất hiện ngay tại đây.</p>')
        + '</div>'
        + '<div class="gl-card"><div class="gl-card-h"><h3>Nhật kí khám phá &amp; Hiệu chỉnh Rubric (' + (d.journals || []).length + ')</h3></div>'
        + ((d.journals && d.journals.length) ? '<div style="overflow:auto"><table class="gl-tbl"><thead><tr><th>Mã NC</th><th>Chủ đề</th><th>Giả thuyết &amp; Kết luận</th><th>Mức AI</th><th>Trạng thái Rubric</th><th>Thao tác</th></tr></thead><tbody>'
          + d.journals.map(function (j, idx) {
            var verified = !!j.rubric_teacher;
            return '<tr><td><b>' + esc(j.anon_code) + '</b><div style="font-size:11px;color:#64748b">' + esc(j.class_name) + '</div></td>'
              + '<td>' + esc(j.topic_id.toUpperCase()) + '</td>'
              + '<td><div style="font-size:12.5px"><b>GT:</b> ' + esc((j.hypothesis || "—").slice(0, 95)) + '</div><div style="font-size:12px;color:#475569"><b>KL:</b> ' + esc((j.conclusion || "—").slice(0, 95)) + '</div></td>'
              + '<td>Mức ' + (j.ai_level_used || 0) + '</td>'
              + '<td>' + (verified ? '<span class="gl-pill ok">GV đã xác nhận</span>' : (j.rubric_ai ? '<span class="gl-pill warn">AI sơ bộ</span>' : '<span class="gl-pill">Chưa chấm</span>')) + '</td>'
              + '<td><button type="button" class="gl-btn sm pr" data-grade="' + idx + '">Chấm / Sửa Rubric</button></td></tr>';
          }).join("") + '</tbody></table></div>'
          : '<p class="muted" style="font-size:13.5px;margin:0">Chưa có Nhật kí khám phá nào từ học sinh.</p>')
        + '</div>';

      host.querySelector("#glAnCls").onchange = function () { selectedClass = this.value; load(); };
      host.querySelector("#glExpCons").onchange = function () { consentedOnly = this.checked; };
      host.querySelectorAll("[data-exp]").forEach(function (btn) {
        btn.onclick = async function () {
          var ds = btn.dataset.exp;
          btn.disabled = true;
          try {
            var rows = await teacherRpc("t_geolab_export", {
              p_dataset: ds,
              p_class_id: selectedClass ? Number(selectedClass) : null,
              p_consented_only: consentedOnly,
            });
            downloadCsv("ai-geolab-" + ds + "-" + new Date().toISOString().slice(0, 10) + ".csv", rows);
          } catch (ex) { alert("Lỗi xuất CSV: " + ex.message); }
          btn.disabled = false;
        };
      });
      host.querySelectorAll("[data-grade]").forEach(function (btn) {
        btn.onclick = function () {
          var item = d.journals[Number(btn.dataset.grade)];
          if (item) openRubricModal(item, dataLib.RUBRIC, load);
        };
      });
    }

    await load();
  }

  global.KHGeoLabAnalytics = { render: renderAnalytics };
})(window);
