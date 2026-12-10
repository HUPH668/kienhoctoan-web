/* AI-GeoLab Guided Studio v3 — Trải nghiệm học tập từng bước lần lượt cho Học sinh + Quản lí nghiên cứu cho Giáo viên.
   Học sinh đăng nhập vào thấy ngay Bản đồ Hành trình (biết rõ đang ở đâu, bắt đầu từ đâu),
   khi vào bài học chỉ hiện ĐÚNG 1 hoạt động nhỏ tại 1 thời điểm (8 bước Bruner tuần tự),
   Trợ lý AI mở dạng ngăn kéo trượt khi cần, mọi dữ liệu tự động lưu gửi về trang Giáo viên. */
(function (global) {
  "use strict";

  var KATEX_MACROS = {
    "\\hoac": "\\left[\\begin{aligned}#1\\end{aligned}\\right.",
    "\\heva": "\\left\\{\\begin{aligned}#1\\end{aligned}\\right.",
    "\\vv": "\\overrightarrow{#1}",
    "\\vec": "\\overrightarrow{#1}",
    "\\R": "\\mathbb{R}",
  };

  var IC = {
    map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6zm6-2v14m6-12v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    assess: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3L20 6M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    teacher: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19h16M7 15v-4M12 15V7M17 15v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.5l-1.9-5.4L5 10.2l5.1-1.9L12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5V4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 4v5h7V4M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  // Minh hoạ hình học vector rõ nét cho từng bài trong 9 chủ đề Tứ giác
  var SHAPE_SVG = {
    t1: '<svg viewBox="0 0 64 50"><polygon points="10,38 18,10 52,14 48,40" fill="#eef2ff" stroke="#4527a0" stroke-width="2.4" stroke-linejoin="round"/><circle cx="10" cy="38" r="2.5" fill="#4527a0"/><circle cx="18" cy="10" r="2.5" fill="#4527a0"/><circle cx="52" cy="14" r="2.5" fill="#4527a0"/><circle cx="48" cy="40" r="2.5" fill="#4527a0"/></svg>',
    t2: '<svg viewBox="0 0 64 50"><polygon points="10,38 20,12 44,12 54,38" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.4" stroke-linejoin="round"/><line x1="28" y1="12" x2="34" y2="12" stroke="#f59e0b" stroke-width="3"/></svg>',
    t3: '<svg viewBox="0 0 64 50"><polygon points="10,38 20,12 44,12 54,38" fill="#ede9fe" stroke="#6d28d9" stroke-width="2.4" stroke-linejoin="round"/><line x1="10" y1="38" x2="44" y2="12" stroke="#7c3aed" stroke-width="1.4" stroke-dasharray="3 2"/><line x1="20" y1="12" x2="54" y2="38" stroke="#7c3aed" stroke-width="1.4" stroke-dasharray="3 2"/></svg>',
    t4: '<svg viewBox="0 0 64 50"><polygon points="10,38 20,12 54,12 44,38" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.4" stroke-linejoin="round"/><line x1="10" y1="38" x2="54" y2="12" stroke="#7c3aed" stroke-width="1.3" stroke-dasharray="3 2"/><line x1="20" y1="12" x2="44" y2="38" stroke="#7c3aed" stroke-width="1.3" stroke-dasharray="3 2"/><circle cx="32" cy="25" r="2.5" fill="#f59e0b"/></svg>',
    t5: '<svg viewBox="0 0 64 50"><rect x="10" y="12" width="44" height="26" fill="#dcfce7" stroke="#059669" stroke-width="2.4"/><path d="M10 18h6v-6" fill="none" stroke="#059669" stroke-width="1.5"/><line x1="10" y1="12" x2="54" y2="38" stroke="#047857" stroke-width="1.3" stroke-dasharray="3 2"/><line x1="54" y1="12" x2="10" y2="38" stroke="#047857" stroke-width="1.3" stroke-dasharray="3 2"/></svg>',
    t6: '<svg viewBox="0 0 64 50"><polygon points="32,6 54,25 32,44 10,25" fill="#fef3c7" stroke="#d97706" stroke-width="2.4" stroke-linejoin="round"/><line x1="32" y1="6" x2="32" y2="44" stroke="#b45309" stroke-width="1.4" stroke-dasharray="3 2"/><line x1="10" y1="25" x2="54" y2="25" stroke="#b45309" stroke-width="1.4" stroke-dasharray="3 2"/></svg>',
    t7: '<svg viewBox="0 0 64 50"><rect x="18" y="9" width="28" height="28" fill="#fce7f3" stroke="#be185d" stroke-width="2.4"/><line x1="18" y1="9" x2="46" y2="37" stroke="#be185d" stroke-width="1.3" stroke-dasharray="3 2"/><line x1="46" y1="9" x2="18" y2="37" stroke="#be185d" stroke-width="1.3" stroke-dasharray="3 2"/><circle cx="32" cy="23" r="2.4" fill="#be185d"/></svg>',
    t8: '<svg viewBox="0 0 64 50"><ellipse cx="32" cy="25" rx="26" ry="18" fill="#eef2ff" stroke="#4527a0" stroke-width="1.8"/><ellipse cx="26" cy="25" rx="13" ry="11" fill="rgba(16,185,129,.2)" stroke="#059669" stroke-width="1.6"/><ellipse cx="38" cy="25" rx="13" ry="11" fill="rgba(245,158,11,.22)" stroke="#d97706" stroke-width="1.6"/></svg>',
    t9: '<svg viewBox="0 0 64 50"><polygon points="10,36 26,10 54,14 44,40" fill="#f3e8ff" stroke="#7c3aed" stroke-width="2.2" stroke-linejoin="round"/><path d="M25 25l5 5 11-12" fill="none" stroke="#059669" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  var MATH_CHIPS = [
    ["AB = CD", "$AB = CD$"],
    ["AB ∥ CD", "$AB \\parallel CD$"],
    ["AC ⊥ BD", "$AC \\perp BD$"],
    ["∠A = ∠C", "$\\widehat{A} = \\widehat{C}$"],
    ["∠A + ∠D = 180°", "$\\widehat{A} + \\widehat{D} = 180^\\circ$"],
    ["OA = OC", "$OA = OC$"],
    ["90°", "$90^\\circ$"],
    ["360°", "$360^\\circ$"],
  ];

  function plainPreview(s) {
    return String(s || "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/\([^()]*\$[^()]*\)/g, "")
      .replace(/\$[^$]+\$/g, "")
      .replace(/\(\s*[.,;:]?\s*\)/g, "")
      .replace(/\s+([.,;!?])/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function mdInline(s) {
    return esc(s).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\*([^*]+)\*/g, "<i>$1</i>").replace(/\n/g, "<br>");
  }

  function renderMath(el) {
    if (!el || !global.renderMathInElement) return;
    try {
      global.renderMathInElement(el, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\[", right: "\\]", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\(", right: "\\)", display: false },
        ],
        macros: KATEX_MACROS,
        throwOnError: false,
        strict: "ignore",
      });
    } catch (e) { }
  }

  async function apiData(action, payload) {
    var r = await fetch("/api/geolab-data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ action: action }, payload || {})),
    });
    if (!r.ok) {
      var err = await r.json().catch(function () { return {}; });
      throw new Error(err.error || ("HTTP " + r.status));
    }
    return r.json();
  }

  function mount(root) {
    var DATA = global.KHGeoLabData;
    var ENGINE = global.KHGeoLabEngine;
    if (!DATA || !ENGINE) {
      root.innerHTML = '<div class="gl-card">Không tải được mô-đun AI-GeoLab. Vui lòng tải lại trang.</div>';
      return;
    }

    var sess = global.KHT_GEOLAB_SESSION || { role: "student", name: "", className: "", anonCode: "" };
    var isTeacher = sess.role === "teacher";
    var cacheKey = "kht_geolab_cache_" + (sess.anonCode || sess.role);

    function loadCache() {
      try {
        var d = JSON.parse(localStorage.getItem(cacheKey) || "null");
        if (d && typeof d === "object") return d;
      } catch (e) { }
      return {
        consent: { anon_code: sess.anonCode || "PREVIEW", consented: true },
        progress: {}, journals: {}, assessments: [], ai_logs: [],
      };
    }
    function saveCache(st) {
      try { localStorage.setItem(cacheKey, JSON.stringify(st)); } catch (e) { }
    }

    var state = loadCache();
    // Giáo viên: teacher | student_view | assess
    // Học sinh:  home (Bản đồ hành trình) | lesson (Từng bước 1..8) | pretest | posttest | rubric
    var activeTab = isTeacher ? "teacher" : "home";
    var curTopicId = "t1";
    var curStep = 1;
    var curAiLevel = 1;
    var aiDrawerOpen = false;
    var engine = null;
    var videoPlayer = null;
    var lastMeas = null;
    var draggedInStep = false;
    var syncStatus = isTeacher ? "Chế độ Giáo viên" : "Đã đồng bộ GV ✓";

    function getTopic(id) {
      return DATA.TOPICS.find(function (t) { return t.id === id; }) || DATA.TOPICS[0];
    }
    function getProg(id) {
      if (!state.progress[id]) {
        state.progress[id] = {
          current_step: 1, completed_steps: [], van_hiele_reached: getTopic(id).vanHiele,
          max_ai_level: 0, ai_requests: 0, independent_complete: false,
          canvas_state: null, measurements: [],
        };
      }
      return state.progress[id];
    }
    function getJournal(id) {
      if (!state.journals[id]) {
        state.journals[id] = {
          observations: "", hypothesis: "", verification_method: "", survey_results: "",
          conclusion: "", explanation: "", difficulties: "", ai_level_used: 0,
          hypothesis_history: [], snapshot_data: null,
        };
      }
      return state.journals[id];
    }
    function getAssess(kind, topicId) {
      return (state.assessments || []).find(function (a) {
        return a.kind === kind && (!topicId || a.topic_id === topicId);
      });
    }

    function setSyncBadge(txt) {
      syncStatus = txt;
      var el = root.querySelector("#glSyncPill");
      if (el) el.textContent = txt;
    }

    function logEvent(type, payload) {
      if (type === "drag") draggedInStep = true;
      if (isTeacher) return;
      apiData("log_event", {
        topic_id: curTopicId, step_no: curStep, event_type: type, payload: payload || {},
      }).catch(function () { });
    }

    function markStepDone(stepNo) {
      var p = getProg(curTopicId);
      var set = new Set(p.completed_steps || []);
      set.add(stepNo);
      p.completed_steps = Array.from(set).sort(function (a, b) { return a - b; });
      p.independent_complete = p.completed_steps.length >= 8 && (p.max_ai_level || 0) <= 2;
    }

    function persistProgress() {
      saveCache(state);
      if (isTeacher) return;
      var p = getProg(curTopicId);
      setSyncBadge("Đang lưu…");
      apiData("save_progress", {
        topic_id: curTopicId, current_step: p.current_step,
        completed_steps: p.completed_steps || [], van_hiele: p.van_hiele_reached || getTopic(curTopicId).vanHiele,
        max_ai_level: p.max_ai_level || 0, ai_requests: p.ai_requests || 0,
        independent: !!p.independent_complete, canvas_state: p.canvas_state, measurements: p.measurements || [],
      }).then(function () { setSyncBadge("Đã lưu về GV ✓"); }).catch(function () { setSyncBadge("Lưu tạm máy"); });
    }

    async function persistJournal() {
      var j = getJournal(curTopicId);
      var prev = j.hypothesis_history || [];
      var lastH = prev.length ? prev[prev.length - 1].text : "";
      if (j.hypothesis.trim() && j.hypothesis.trim() !== lastH) {
        prev.push({ at: new Date().toISOString(), text: j.hypothesis.trim() });
        j.hypothesis_history = prev.slice(-25);
      }
      saveCache(state);
      if (isTeacher) return { ok: true, preview: true };
      setSyncBadge("Đang lưu Nhật kí…");
      try {
        var r = await apiData("save_journal", {
          topic_id: curTopicId,
          observations: j.observations, hypothesis: j.hypothesis,
          verification_method: j.verification_method, survey_results: j.survey_results,
          conclusion: j.conclusion, explanation: j.explanation,
          difficulties: j.difficulties, ai_level_used: j.ai_level_used || 0,
          snapshot_data: j.snapshot_data || null,
        });
        setSyncBadge("Đã lưu về GV ✓");
        return r;
      } catch (e) { setSyncBadge("Lưu tạm máy"); return { ok: false }; }
    }

    async function persistAssessment(topicId, kind, score, answers, rubricAi) {
      var idx = (state.assessments || []).findIndex(function (a) { return a.topic_id === topicId && a.kind === kind; });
      var rec = { topic_id: topicId, kind: kind, score: score, answers: answers || {}, rubric_ai: rubricAi || null, updated_at: new Date().toISOString() };
      if (idx >= 0) state.assessments[idx] = Object.assign({}, state.assessments[idx], rec);
      else state.assessments.push(rec);
      saveCache(state);
      if (isTeacher) return;
      setSyncBadge("Đang lưu bài…");
      await apiData("save_assessment", {
        topic_id: topicId, kind: kind, score: score, answers: answers || {}, rubric_ai: rubricAi || null,
      }).then(function () { setSyncBadge("Đã lưu về GV ✓"); }).catch(function () { setSyncBadge("Lưu tạm máy"); });
    }

    function exportJournalPdf() {
      var topic = getTopic(curTopicId);
      var j = getJournal(curTopicId);
      var p = getProg(curTopicId);
      var w = window.open("", "_blank", "width=920,height=980");
      if (!w) { alert("Trình duyệt đang chặn cửa sổ bật lên — em hãy cho phép pop-up để xuất PDF nhé."); return; }
      var measRows = (p.measurements || []).map(function (m, i) {
        return "<tr><td>" + (i + 1) + "</td><td>" + esc(m.presetName) + "</td><td>AB=" + m.sides.AB + ", BC=" + m.sides.BC + ", CD=" + m.sides.CD + ", DA=" + m.sides.DA + "</td><td>A=" + m.angles.A + "°, B=" + m.angles.B + "°, C=" + m.angles.C + "°, D=" + m.angles.D + "° (Σ=" + m.angles.sum + "°)</td><td>AC=" + m.diagonals.AC + ", BD=" + m.diagonals.BD + (m.diagonals.angleO != null ? ", ∠O=" + m.diagonals.angleO + "°" : "") + "</td></tr>";
      }).join("");
      var htmlDoc = '<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Nhật kí khám phá – ' + esc(topic.title) + '</title>'
        + '<link rel="stylesheet" href="/assets/katex/katex.min.css">'
        + '<style>body{font-family:"Be Vietnam Pro",system-ui,sans-serif;max-width:800px;margin:24px auto;padding:0 18px;color:#0f172a;line-height:1.55}h1{font-size:20px;color:#312e81;margin:0 0 4px}h2{font-size:14.5px;color:#4527a0;border-bottom:1.5px solid #cbd5e1;padding-bottom:4px;margin:16px 0 8px}.meta{font-size:12.5px;color:#475569;margin-bottom:14px}.box{border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;margin-bottom:10px;background:#f8fafc}.box b{display:block;font-size:12.5px;color:#334155;margin-bottom:4px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left}th{background:#f1f5f9}img{max-width:100%;max-height:280px;border:1px solid #cbd5e1;border-radius:6px;display:block;margin:8px auto}@media print{.noprint{display:none}}</style>'
        + '</head><body>'
        + '<div class="noprint" style="text-align:right;margin-bottom:10px"><button onclick="window.print()" style="padding:8px 16px;background:#4527a0;color:#fff;border:0;border-radius:8px;font-weight:700;cursor:pointer">In / Lưu thành PDF</button></div>'
        + '<h1>NHẬT KÍ KHÁM PHÁ HÌNH HỌC — AI-GEOLAB</h1>'
        + '<div class="meta">Học sinh: <b>' + esc(sess.name || "Giáo viên xem thử") + '</b> (' + esc(sess.className || "—") + ' · Mã NC: <b>' + esc(sess.anonCode || "PREVIEW") + '</b>) · Bài ' + topic.order + ': <b>' + esc(topic.title) + '</b> · Mức AI cao nhất: <b>Mức ' + (p.max_ai_level || 0) + '/5</b> · Ngày: ' + new Date().toLocaleDateString("vi-VN") + '</div>'
        + (j.snapshot_data ? '<h2>Sản phẩm hình học động</h2><img src="' + j.snapshot_data + '" alt="Sản phẩm khám phá">' : "")
        + (measRows ? '<h2>Bảng số đo thực nghiệm (' + p.measurements.length + ' lần)</h2><table><thead><tr><th>#</th><th>Hình</th><th>Độ dài cạnh</th><th>Số đo góc</th><th>Đường chéo</th></tr></thead><tbody>' + measRows + '</tbody></table>' : "")
        + '<h2>Nội dung Nhật kí khám phá</h2>'
        + '<div class="box"><b>1. Điều em quan sát được</b>' + mdInline(j.observations || "(Chưa ghi)") + '</div>'
        + '<div class="box"><b>2. Giả thuyết ban đầu</b>' + mdInline(j.hypothesis || "(Chưa ghi)") + '</div>'
        + '<div class="box"><b>3. Cách em kiểm chứng</b>' + mdInline(j.verification_method || "(Chưa ghi)") + '</div>'
        + '<div class="box"><b>4. Kết quả khảo sát</b>' + mdInline(j.survey_results || "(Chưa ghi)") + '</div>'
        + '<div class="box"><b>5. Lập luận giải thích</b>' + mdInline(j.explanation || "(Chưa ghi)") + '</div>'
        + '<div class="box"><b>6. Kết luận khái quát hóa</b>' + mdInline(j.conclusion || "(Chưa ghi)") + '</div>'
        + '<div class="box"><b>7. Khó khăn gặp phải</b>' + mdInline(j.difficulties || "(Không ghi nhận)") + '</div>'
        + '<script src="/assets/katex/katex.min.js"><\/script><script src="/assets/katex/auto-render.min.js"><\/script>'
        + '<script>window.addEventListener("load",function(){if(window.renderMathInElement)renderMathInElement(document.body,{delimiters:[{left:"$$",right:"$$",display:true},{left:"$",right:"$",display:false}],throwOnError:false});});<\/script>'
        + '</body></html>';
      w.document.open(); w.document.write(htmlDoc); w.document.close();
    }

    async function askAi(promptText) {
      var topic = getTopic(curTopicId);
      var p = getProg(curTopicId);
      var j = getJournal(curTopicId);
      var meas = engine ? engine.getMeasurements() : lastMeas;
      var payload = {
        topicId: curTopicId, stepNo: curStep, vanHieleLevel: topic.vanHiele,
        requestedLevel: curAiLevel, studentPrompt: promptText,
        observations: j.observations, hypothesis: j.hypothesis, explanation: j.explanation,
        measurements: meas, hintCount: p.ai_requests || 0,
      };
      var r = await fetch("/api/geolab-ai", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      if (!r.ok) throw new Error("API " + r.status);
      var data = await r.json();
      p.ai_requests = (p.ai_requests || 0) + 1;
      p.max_ai_level = Math.max(p.max_ai_level || 0, data.scaffoldingLevel || curAiLevel);
      j.ai_level_used = Math.max(j.ai_level_used || 0, data.scaffoldingLevel || curAiLevel);
      var logEntry = {
        topic_id: curTopicId, step_no: curStep, scaffolding_level: data.scaffoldingLevel,
        mode: (data.mode && data.mode.name) || ("Mức " + data.scaffoldingLevel),
        student_prompt: promptText || "(Yêu cầu gợi ý bước " + curStep + ")",
        ai_reply: data.reply, provider: data.provider || "orchestrator",
        misconception_detected: data.misconception || "", created_at: new Date().toISOString(),
      };
      state.ai_logs = (state.ai_logs || []).concat([logEntry]).slice(-80);
      persistProgress();
      persistJournal();
      if (!isTeacher) {
        apiData("log_ai", {
          topic_id: curTopicId, step_no: curStep, level: data.scaffoldingLevel, mode: logEntry.mode,
          prompt: logEntry.student_prompt, reply: data.reply, provider: logEntry.provider,
          misconception: logEntry.misconception_detected, flags: data.guardrailFlags || [],
        }).catch(function () { });
      }
      return data;
    }

    function openLesson(topicId, stepOpt) {
      curTopicId = topicId;
      var p = getProg(topicId);
      curStep = stepOpt || p.current_step || 1;
      p.current_step = curStep;
      activeTab = "lesson";
      draggedInStep = false;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function goStep(nextStep) {
      curStep = Math.min(8, Math.max(1, nextStep));
      getProg(curTopicId).current_step = curStep;
      logEvent("step_change", { step: curStep });
      persistProgress();
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function mathBarHtml(targetId) {
      return '<div class="gl-math-bar"><span>Chèn nhanh ký hiệu:</span>'
        + MATH_CHIPS.map(function (c) {
          return '<button type="button" class="gl-mchip" data-insert="' + esc(c[1]) + '" data-target="' + targetId + '">' + esc(c[0]) + '</button>';
        }).join("") + '</div>';
    }

    function bindMathChips(scope, jMap, onUpdate) {
      scope.querySelectorAll("[data-insert]").forEach(function (b) {
        b.onclick = function () {
          var ta = scope.querySelector("#" + b.dataset.target);
          if (!ta) return;
          var ins = b.dataset.insert;
          var s = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
          var e = ta.selectionEnd != null ? ta.selectionEnd : ta.value.length;
          var before = ta.value.slice(0, s), after = ta.value.slice(e);
          var spL = before && !/\s$/.test(before) ? " " : "";
          var spR = after && !/^\s/.test(after) ? " " : "";
          ta.value = before + spL + ins + spR + after;
          var pos = (before + spL + ins + spR).length;
          ta.focus();
          ta.setSelectionRange(pos, pos);
          if (jMap[ta.id]) getJournal(curTopicId)[jMap[ta.id]] = ta.value;
          if (onUpdate) onUpdate();
        };
      });
    }

    // Khối Phòng thí nghiệm hình học tái sử dụng gọn gàng ở Bước 2, 3, 5
    function buildGeometryLabHtml(topic, opts) {
      var presetOpts = Object.keys(ENGINE.PRESETS).map(function (k) {
        return '<option value="' + k + '"' + (k === topic.preset ? " selected" : "") + '>' + ENGINE.PRESETS[k].name + '</option>';
      }).join("");
      return '<div class="gl-lab-block">'
        + '<div class="gl-lab-bar">'
        + '<div class="gl-lab-bar-l">'
        + '<select class="gl-sel" id="glPresetSel" aria-label="Chọn loại tứ giác">' + presetOpts + '</select>'
        + '<div class="gl-seg" role="group" aria-label="Công cụ vẽ">'
        + '<button type="button" class="gl-seg-b on" data-tool="move">Kéo đỉnh</button>'
        + '<button type="button" class="gl-seg-b" data-tool="point">+ Điểm</button>'
        + '<button type="button" class="gl-seg-b" data-tool="segment">Đoạn</button>'
        + '<button type="button" class="gl-seg-b" data-tool="line">Đường</button>'
        + '</div></div>'
        + '<div class="gl-lab-bar-r">'
        + '<button type="button" class="gl-btn sm ' + (opts && opts.hlRec ? "ok" : "soft-ok") + '" id="glRecMeas">' + IC.plus + '<span>Ghi số đo</span></button>'
        + '<button type="button" class="gl-btn sm ' + (opts && opts.hlSnap ? "pr" : "soft-pr") + '" id="glSnapBtn">' + IC.cam + '<span>Chụp hình</span></button>'
        + '<button type="button" class="gl-btn sm ghost" id="glResetLab" title="Đặt lại hình">' + IC.reset + '<span>Đặt lại</span></button>'
        + '</div></div>'
        + '<div class="gl-toggles" role="group" aria-label="Hiển thị trên hình">'
        + '<span class="gl-toggles-lb">Hiển thị:</span>'
        + '<button type="button" class="gl-chip-t" data-show="lengths">Cạnh</button>'
        + '<button type="button" class="gl-chip-t" data-show="angles">Góc</button>'
        + '<button type="button" class="gl-chip-t" data-show="diag">Đường chéo</button>'
        + '<button type="button" class="gl-chip-t" data-show="center">Tâm O</button>'
        + '<button type="button" class="gl-chip-t" data-show="ticks">Dấu =</button>'
        + '<button type="button" class="gl-chip-t" data-show="rels">// &amp; ⊥</button>'
        + '<button type="button" class="gl-chip-t" data-show="grid">Lưới</button>'
        + '</div>'
        + '<div class="gl-canvas-wrap">'
        + '<canvas class="gl-canvas" id="glCanvas" style="height:' + ((opts && opts.height) || 390) + 'px" aria-label="Hình học động AI-GeoLab"></canvas>'
        + '<div class="gl-canvas-tip" id="glPresetHint">' + esc(ENGINE.PRESETS[topic.preset].desc) + ' · Kéo các đỉnh A, B, C, D</div>'
        + '</div>'
        + '<div class="gl-meas-strip" id="glLiveMeas"></div>'
        + '</div>';
    }

    function wireGeometryLab(wrap, topic, onAfterAction) {
      if (engine) { engine.destroy(); engine = null; }
      var canvas = wrap.querySelector("#glCanvas");
      if (!canvas) return;
      var prog = getProg(curTopicId);
      var journal = getJournal(curTopicId);
      var liveMeasEl = wrap.querySelector("#glLiveMeas");

      function updateLiveMeas(m) {
        lastMeas = m;
        if (!liveMeasEl) return;
        liveMeasEl.innerHTML = '<div class="gl-meas-chip"><b>Độ dài cạnh</b><span>AB=' + m.sides.AB + ' · BC=' + m.sides.BC + '<br>CD=' + m.sides.CD + ' · DA=' + m.sides.DA + '</span></div>'
          + '<div class="gl-meas-chip"><b>Số đo 4 góc</b><span>A=' + m.angles.A + '° · B=' + m.angles.B + '°<br>C=' + m.angles.C + '° · D=' + m.angles.D + '°</span></div>'
          + '<div class="gl-meas-chip sum"><b>Tổng 4 góc</b><span>' + m.angles.sum + '°</span></div>'
          + '<div class="gl-meas-chip"><b>Đường chéo &amp; O</b><span>AC=' + m.diagonals.AC + ' · BD=' + m.diagonals.BD + (m.diagonals.angleO != null ? '<br>∠O=' + m.diagonals.angleO + '° · OA=' + m.diagonals.OA + ', OC=' + m.diagonals.OC : "") + '</span></div>';
      }

      engine = ENGINE.create(canvas, {
        preset: topic.preset, show: topic.defaultShow,
        onChange: updateLiveMeas,
        onEvent: function (t, pl) {
          logEvent(t, pl);
          if (t === "drag" && onAfterAction) onAfterAction();
        },
      });
      if (prog.canvas_state) engine.importState(prog.canvas_state);

      var sh = engine.getShow();
      wrap.querySelectorAll("[data-show]").forEach(function (b) {
        b.classList.toggle("on", !!sh[b.dataset.show]);
        b.onclick = function () {
          var k = b.dataset.show;
          var next = !engine.getShow()[k];
          engine.setShow(k, next);
          b.classList.toggle("on", next);
          logEvent("toggle_show", { key: k, value: next });
        };
      });
      wrap.querySelector("#glPresetSel").onchange = function (e) {
        var val = e.target.value;
        engine.setPreset(val);
        wrap.querySelector("#glPresetHint").textContent = ENGINE.PRESETS[val].desc + " · Kéo các đỉnh A, B, C, D";
        logEvent("preset_change", { preset: val });
      };
      wrap.querySelectorAll("[data-tool]").forEach(function (b) {
        b.onclick = function () {
          wrap.querySelectorAll("[data-tool]").forEach(function (x) { x.classList.remove("on"); });
          b.classList.add("on");
          engine.setTool(b.dataset.tool);
        };
      });
      wrap.querySelector("#glRecMeas").onclick = function () {
        var m = engine.getMeasurements();
        prog.measurements = (prog.measurements || []).concat([m]).slice(-30);
        prog.canvas_state = engine.exportState();
        logEvent("record_measurement", m);
        persistProgress();
        var sp = this.querySelector("span");
        if (sp) { sp.textContent = "Đã ghi (" + prog.measurements.length + ") ✓"; setTimeout(function () { sp.textContent = "Ghi số đo"; }, 1400); }
        if (onAfterAction) onAfterAction();
      };
      wrap.querySelector("#glSnapBtn").onclick = async function () {
        journal.snapshot_data = engine.snapshotPng();
        prog.canvas_state = engine.exportState();
        logEvent("snapshot", { preset: engine.getMeasurements().preset });
        persistProgress();
        await persistJournal();
        var sp = this.querySelector("span");
        if (sp) { sp.textContent = "Đã chụp ✓"; setTimeout(function () { sp.textContent = "Chụp hình"; }, 1500); }
        if (onAfterAction) onAfterAction();
      };
      wrap.querySelector("#glResetLab").onclick = function () {
        engine.reset();
        prog.canvas_state = null;
        persistProgress();
      };
    }

    function renderMeasTable(list) {
      if (!list || !list.length) {
        return '<div style="padding:12px;text-align:center;font-size:12.5px;color:#64748b;background:#f8faff;border:1px dashed #cbd5e1;border-radius:10px">Chưa có số đo đã lưu — hãy kéo đỉnh rồi bấm <b>+ Ghi số đo</b> trên hình nhé!</div>';
      }
      return '<div style="overflow:auto;max-height:175px"><table class="gl-tbl"><thead><tr><th>#</th><th>Cạnh (AB,BC,CD,DA)</th><th>Góc (A,B,C,D)</th><th>Đường chéo</th></tr></thead><tbody>'
        + list.map(function (m, i) {
          return '<tr><td>' + (i + 1) + '</td><td>' + m.sides.AB + ', ' + m.sides.BC + ', ' + m.sides.CD + ', ' + m.sides.DA + '</td>'
            + '<td>' + m.angles.A + '°, ' + m.angles.B + '°, ' + m.angles.C + '°, ' + m.angles.D + '°</td>'
            + '<td>AC=' + m.diagonals.AC + ', BD=' + m.diagonals.BD + (m.diagonals.angleO != null ? ', ∠O=' + m.diagonals.angleO + '°' : "") + '</td></tr>';
        }).join("") + '</tbody></table></div>';
    }

    // Thanh điều hướng đầu trang gọn gàng
    function renderTopBar() {
      var doneTopics = DATA.TOPICS.filter(function (t) { return (getProg(t.id).completed_steps || []).length >= 8; }).length;
      if (isTeacher) {
        return '<div class="gl-status-bar">'
          + '<div class="gl-tabs" role="tablist">'
          + '<button type="button" class="gl-tab' + (activeTab === "teacher" ? " on" : "") + '" data-nav="teacher">' + IC.teacher + '<span>Quản lí &amp; Báo cáo Nghiên cứu</span></button>'
          + '<button type="button" class="gl-tab' + (activeTab === "home" || activeTab === "lesson" ? " on" : "") + '" data-nav="home">' + IC.map + '<span>Xem thử hành trình Học sinh</span></button>'
          + '<button type="button" class="gl-tab' + (activeTab === "pretest" || activeTab === "posttest" || activeTab === "rubric" ? " on" : "") + '" data-nav="pretest">' + IC.assess + '<span>Đề Pre/Post &amp; Rubric</span></button>'
          + '</div>'
          + '<div class="gl-status-r"><span class="gl-pill ok">Vai trò: Giáo viên / Nghiên cứu sinh</span></div></div>';
      }
      return '<div class="gl-status-bar">'
        + '<div class="gl-tabs" role="tablist">'
        + '<button type="button" class="gl-tab' + (activeTab === "home" || activeTab === "lesson" ? " on" : "") + '" data-nav="home">' + IC.map + '<span>Bản đồ hành trình</span></button>'
        + '<button type="button" class="gl-tab' + (activeTab === "pretest" ? " on" : "") + '" data-nav="pretest">' + IC.assess + '<span>Khảo sát đầu vào</span></button>'
        + '<button type="button" class="gl-tab' + (activeTab === "posttest" || activeTab === "rubric" ? " on" : "") + '" data-nav="posttest">' + IC.assess + '<span>Đánh giá cuối &amp; Rubric</span></button>'
        + '</div>'
        + '<div class="gl-status-r">'
        + '<span class="gl-pill">Tiến độ: ' + doneTopics + '/9 bài</span>'
        + '<span class="gl-pill ok">' + esc(sess.name) + ' · ' + esc(sess.anonCode) + '</span>'
        + '<span class="gl-pill soft" id="glSyncPill">' + esc(syncStatus) + '</span>'
        + '</div></div>';
    }

    function stopMedia() {
      if (engine) { engine.destroy(); engine = null; }
      if (videoPlayer) { videoPlayer.destroy(); videoPlayer = null; }
    }

    // MÀN HÌNH 1: BẢN ĐỒ HÀNH TRÌNH HỌC TẬP (Đăng nhập xong biết ngay phải làm gì!)
    function renderStudentHome(wrap) {
      stopMedia();
      var preRec = getAssess("pretest");
      var postRec = getAssess("posttest");
      var doneCount = DATA.TOPICS.filter(function (t) { return (getProg(t.id).completed_steps || []).length >= 8; }).length;
      var nextTopic = DATA.TOPICS.find(function (t) { return (getProg(t.id).completed_steps || []).length < 8; }) || DATA.TOPICS[0];
      var nextProg = getProg(nextTopic.id);
      var nextStepNo = nextProg.current_step || 1;
      var nextStepName = (DATA.BRUNER_STEPS[nextStepNo - 1] || DATA.BRUNER_STEPS[0]).name;

      // Xác định đúng 1 việc tiếp theo rõ ràng nhất cho học sinh
      var heroTag, heroTitle, heroDesc, heroCta, heroAction, heroSkipHtml = "";
      if (!preRec) {
        heroTag = "CHẶNG 1 / 3 · BẮT ĐẦU HÀNH TRÌNH";
        heroTitle = "Chào " + esc(sess.name || "em") + "! Bước đầu tiên: Làm Khảo sát đầu vào (5 phút)";
        heroDesc = "Bài khảo sát 8 câu ngắn giúp hệ thống ghi nhận điểm xuất phát của em trước khi khám phá 9 bài học hình học động chương Tứ giác.";
        heroCta = "Bắt đầu Khảo sát đầu vào →";
        heroAction = "pretest";
        heroSkipHtml = '<button type="button" class="gl-next-skip" id="glSkipToL1">Hoặc vào ngay Bài 1: Tứ giác</button>';
      } else if (doneCount < 9) {
        heroTag = "CHẶNG 2 / 3 · KHÁM PHÁ CHƯƠNG TỨ GIÁC (" + doneCount + "/9 BÀI)";
        heroTitle = "Tiếp theo: Bài " + nextTopic.order + " – " + esc(nextTopic.title);
        heroDesc = "Em đang ở Bước " + nextStepNo + "/8 (" + nextStepName + "). Mỗi bước chỉ gồm 1 hoạt động nhỏ rõ ràng — hãy làm lần lượt từ Bước 1 đến Bước 8 nhé!";
        heroCta = (nextProg.completed_steps.length ? "Tiếp tục Bước " + nextStepNo + " →" : "Bắt đầu Bài " + nextTopic.order + " ngay →");
        heroAction = "lesson:" + nextTopic.id;
      } else if (!postRec) {
        heroTag = "CHẶNG 3 / 3 · VỀ ĐÍCH";
        heroTitle = "Tuyệt vời! Em đã hoàn thành cả 9 bài khám phá!";
        heroDesc = "Hãy làm Bài đánh giá sau học tập (Post-test · 8 câu) để xem em đã tiến bộ bao nhiêu so với điểm đầu vào (" + preRec.score + "/10) nhé.";
        heroCta = "Làm Bài đánh giá cuối →";
        heroAction = "posttest";
      } else {
        var gain = Math.round((postRec.score - preRec.score) * 10) / 10;
        heroTag = "🎉 HOÀN THÀNH CHƯƠNG TỨ GIÁC";
        heroTitle = "Xuất sắc " + esc(sess.name || "em") + "! Trước: " + preRec.score + "/10 → Sau: " + postRec.score + "/10 (" + (gain >= 0 ? "+" : "") + gain + ")";
        heroDesc = "Toàn bộ Nhật kí khám phá, ảnh hình học và kết quả của em đã được gửi về trang báo cáo của thầy/cô. Em có thể mở lại bất kỳ bài nào bên dưới để ôn tập hoặc xuất PDF.";
        heroCta = "Xem Bảng tiêu chí Rubric →";
        heroAction = "rubric";
      }

      var previewBanner = isTeacher
        ? '<div class="gl-consent" style="background:#eff6ff;border-color:#bfdbfe;color:#1e3a8a"><div><b>Chế độ xem thử của Giáo viên:</b> Đây là màn hình Bản đồ hành trình học sinh sẽ thấy ngay khi đăng nhập. Thao tác xem thử không ghi vào dữ liệu nghiên cứu.</div></div>'
        : "";

      var stagesHtml = '<div class="gl-stages">'
        + '<button type="button" class="gl-stage-card ' + (preRec ? "done" : "active") + '" data-stage="pretest">'
        + '<span class="gl-stage-num">' + (preRec ? "✓" : "1") + '</span>'
        + '<span class="gl-stage-info"><b>Chặng 1 · Khảo sát đầu vào</b><span>' + (preRec ? "Đã hoàn thành · " + preRec.score + "/10 điểm" : "8 câu trắc nghiệm nhanh · Làm đầu tiên") + '</span></span>'
        + '</button>'
        + '<button type="button" class="gl-stage-card ' + (doneCount >= 9 ? "done" : (preRec ? "active" : "")) + '" data-stage="nextlesson">'
        + '<span class="gl-stage-num">' + (doneCount >= 9 ? "✓" : "2") + '</span>'
        + '<span class="gl-stage-info"><b>Chặng 2 · Khám phá 9 bài Tứ giác</b><span>Đã xong ' + doneCount + '/9 bài · Mỗi bài 8 bước nhỏ</span></span>'
        + '</button>'
        + '<button type="button" class="gl-stage-card ' + (postRec ? "done" : (doneCount >= 9 ? "active" : "")) + '" data-stage="posttest">'
        + '<span class="gl-stage-num">' + (postRec ? "✓" : "3") + '</span>'
        + '<span class="gl-stage-info"><b>Chặng 3 · Đánh giá sau học tập</b><span>' + (postRec ? "Đã hoàn thành · " + postRec.score + "/10 điểm" : "Làm sau khi khám phá xong để đo tiến bộ") + '</span></span>'
        + '</button>'
        + '</div>';

      var gridHtml = '<div class="gl-sec-hd"><h3>Lộ trình 9 bài khám phá chương Tứ giác (Toán 8)</h3><span>Bấm vào từng bài để học lần lượt theo 8 bước nhỏ</span></div>'
        + '<div class="gl-lesson-grid">'
        + DATA.TOPICS.map(function (t) {
          var tp = getProg(t.id);
          var nDone = (tp.completed_steps || []).length;
          var isDone = nDone >= 8;
          var isCur = (t.id === nextTopic.id && !isDone);
          var tv = DATA.VAN_HIELE[t.vanHiele];
          var vhShort = ["", "Mức 1 · Nhận biết", "Mức 2 · Phân tích", "Mức 3 · Suy luận"][t.vanHiele];
          var cta = isDone ? "Xem lại ✓" : (nDone > 0 ? "Tiếp tục Bước " + (tp.current_step || 1) + " →" : "Bắt đầu →");
          return '<button type="button" class="gl-lcard' + (isDone ? " done" : "") + (isCur ? " current" : "") + '" data-open="' + t.id + '">'
            + '<div class="gl-lcard-top">'
            + '<span class="gl-lcard-svg">' + (SHAPE_SVG[t.id] || SHAPE_SVG.t4) + '</span>'
            + '<span class="gl-pill vh" style="background:' + tv.color + '">' + vhShort + '</span>'
            + '</div>'
            + '<div><h4>Bài ' + t.order + '. ' + esc(t.title) + '</h4>'
            + '<p>' + esc(plainPreview(t.situation)) + '</p></div>'
            + '<div class="gl-topic-bar"><i style="width:' + Math.round((nDone * 100) / 8) + '%"></i></div>'
            + '<div class="gl-lcard-foot"><span>' + nDone + '/8 bước</span><span>' + cta + '</span></div>'
            + '</button>';
        }).join("") + '</div>';

      wrap.innerHTML = '<div class="gl-anim-in">' + previewBanner
        + '<div class="gl-next-hero">'
        + '<div class="gl-next-hero-l"><span class="gl-next-tag">' + heroTag + '</span><h2>' + heroTitle + '</h2><p>' + heroDesc + '</p></div>'
        + '<div class="gl-next-hero-r"><button type="button" class="gl-btn-gold" id="glHeroCta">' + heroCta + '</button>' + heroSkipHtml + '</div>'
        + '</div>'
        + stagesHtml + gridHtml + '</div>';

      wrap.querySelector("#glHeroCta").onclick = function () {
        if (heroAction.indexOf("lesson:") === 0) openLesson(heroAction.slice(7));
        else { activeTab = heroAction; render(); }
      };
      var skipBtn = wrap.querySelector("#glSkipToL1");
      if (skipBtn) skipBtn.onclick = function () { openLesson("t1", 1); };

      wrap.querySelectorAll("[data-stage]").forEach(function (b) {
        b.onclick = function () {
          var stg = b.dataset.stage;
          if (stg === "nextlesson") openLesson(nextTopic.id);
          else { activeTab = stg; render(); }
        };
      });
      wrap.querySelectorAll("[data-open]").forEach(function (b) {
        b.onclick = function () { openLesson(b.dataset.open); };
      });
    }

    // MÀN HÌNH 2: HỌC TẬP TỪNG BƯỚC LẦN LƯỢT (CHỈ HIỆN ĐÚNG 1 HOẠT ĐỘNG NHỎ!)
    function renderLessonStep(wrap) {
      var topic = getTopic(curTopicId);
      var prog = getProg(curTopicId);
      var journal = getJournal(curTopicId);
      var stepObj = DATA.BRUNER_STEPS[curStep - 1];
      var vh = DATA.VAN_HIELE[topic.vanHiele];
      var doneSet = new Set(prog.completed_steps || []);
      var nextTopicIdx = DATA.TOPICS.findIndex(function (t) { return t.id === curTopicId; }) + 1;
      var nextTopicObj = DATA.TOPICS[nextTopicIdx] || null;

      var topFocusHtml = '<div class="gl-focus-top">'
        + '<div class="gl-focus-row">'
        + '<div class="gl-focus-title">'
        + '<button type="button" class="gl-btn sm" id="glBackHome">' + IC.back + '<span>Bản đồ</span></button>'
        + '<h2>Bài ' + topic.order + ': ' + esc(topic.title) + '</h2>'
        + '<span class="gl-pill vh" style="background:' + vh.color + '">' + vh.name + '</span>'
        + '</div>'
        + '<button type="button" class="gl-ai-trigger" id="glOpenAiBtn">' + IC.spark + '<span>Trợ lý AI gợi mở</span><em style="font-style:normal;opacity:.75">(M' + (prog.max_ai_level || 0) + ')</em></button>'
        + '</div>'
        + '<div class="gl-stepper" role="tablist" aria-label="8 bước khám phá bài học">'
        + DATA.BRUNER_STEPS.map(function (s) {
          var done = doneSet.has(s.no);
          var cls = (s.no === curStep ? " on" : "") + (done ? " done" : "");
          return '<button type="button" class="gl-st' + cls + '" data-step="' + s.no + '" title="Bước ' + s.no + ': ' + esc(s.name) + '"><b>' + (done ? "✓" : s.no) + '</b><span>' + s.short + '</span></button>';
        }).join("") + '</div></div>';

      // Nội dung riêng biệt, gọn đẹp cho ĐÚNG bước hiện tại (curStep = 1..8)
      var stageBody = "";
      var footLeft = curStep > 1
        ? '<button type="button" class="gl-btn" id="glPrevBtn">← Quay lại Bước ' + (curStep - 1) + '</button>'
        : '<button type="button" class="gl-btn" id="glBackHome2">← Về Bản đồ hành trình</button>';
      var footRight = "";

      if (curStep === 1) {
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">Bước 1 / 8 · Khởi động · Video tình huống</span><h3>Xem video tình huống: ' + esc(topic.title) + '</h3>'
          + '<p class="gl-step-lead">Xem đoạn video hoạt hình có phụ đề bên dưới để nắm rõ tình huống thực tế và câu hỏi khám phá của bài học.</p></div></div>'
          + '<div id="glIntroVideoHost"></div>'
          + '<div class="gl-recap" style="margin-bottom:12px"><b>Nhiệm vụ bước 1:</b> ' + mdInline(topic.stepGuides[1]) + '</div>'
          + '<details class="gl-mission-more"><summary>Xem mục tiêu bài học, kiến thức nền &amp; yêu cầu sản phẩm</summary>'
          + '<div class="gl-mission-more-body">'
          + '<p><b>Tóm tắt tình huống:</b> ' + mdInline(topic.situation) + '</p>'
          + '<ul>' + topic.objectives.map(function (o) { return "<li>" + mdInline(o) + "</li>"; }).join("") + '</ul>'
          + '<p><b>Kiến thức nền:</b> ' + mdInline(topic.prerequisites) + '</p>'
          + '<p style="margin-bottom:0"><b>Sản phẩm em sẽ hoàn thành:</b> ' + mdInline(topic.productReq) + '</p>'
          + '</div></details>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:10px 18px;font-size:14px">Em đã hiểu tình huống — Bắt đầu kéo thả hình động →</button>';

      } else if (curStep === 2) {
        var mCnt = (prog.measurements || []).length;
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">Bước 2 / 8 · Khám phá hình học động</span><h3>Thao tác kéo thả &amp; đo đạc trên hình</h3>'
          + '<p class="gl-step-lead">' + mdInline(topic.stepGuides[2]) + '</p></div></div>'
          + '<div class="gl-checklist" id="glStep2Chk">'
          + '<span class="gl-chk-pill' + (draggedInStep || mCnt > 0 ? " done" : "") + '">' + (draggedInStep || mCnt > 0 ? "✓" : "1.") + ' Kéo thả thử các đỉnh A, B, C, D</span>'
          + '<span class="gl-chk-pill' + (mCnt > 0 ? " done" : "") + '">' + (mCnt > 0 ? "✓" : "2.") + ' Bấm "+ Ghi số đo" (' + mCnt + ' lần)</span>'
          + '<span class="gl-chk-pill' + (journal.snapshot_data ? " done" : "") + '">' + (journal.snapshot_data ? "✓" : "3.") + ' Chụp ảnh minh chứng (tuỳ chọn)</span>'
          + '</div>'
          + buildGeometryLabHtml(topic, { height: 400, hlRec: mCnt === 0 });
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:10px 18px;font-size:14px">Sang Bước 3: Ghi điều em quan sát được →</button>';

      } else if (curStep === 3) {
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">Bước 3 / 8 · Phát hiện quy luật</span><h3>Quan sát hình &amp; ghi lại yếu tố bất biến</h3>'
          + '<p class="gl-step-lead">' + mdInline(topic.stepGuides[3]) + '</p></div>'
          + '<button type="button" class="gl-btn sm soft-pr" data-openai="2">' + IC.spark + '<span>Cần gợi ý quan sát?</span></button></div>'
          + '<div class="gl-split-2">'
          + '<div>' + buildGeometryLabHtml(topic, { height: 355 }) + '</div>'
          + '<div style="display:flex;flex-direction:column;gap:10px">'
          + '<div class="gl-jf"><label for="jObs">Điều em quan sát thấy luôn đúng khi kéo hình:</label>'
          + mathBarHtml("jObs")
          + '<textarea id="jObs" rows="5" placeholder="VD: Khi em kéo đỉnh A, B, C, D, cạnh AB luôn bằng CD, góc A bằng góc C và OA luôn bằng OC…">' + esc(journal.observations) + '</textarea></div>'
          + '<div style="font-size:12.5px;font-weight:700;color:#475569">Bảng số đo em đã ghi (' + (prog.measurements || []).length + ' lần):</div>'
          + '<div id="glMeasHost">' + renderMeasTable(prog.measurements || []) + '</div>'
          + '</div></div>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:10px 18px;font-size:14px">Lưu &amp; sang Bước 4: Đưa ra giả thuyết →</button>';

      } else if (curStep === 4) {
        var histLen = (journal.hypothesis_history || []).length;
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">Bước 4 / 8 · Dự đoán</span><h3>Đưa ra giả thuyết toán học của em</h3>'
          + '<p class="gl-step-lead">' + mdInline(topic.stepGuides[4]) + '</p></div>'
          + '<button type="button" class="gl-btn sm soft-pr" data-openai="3">' + IC.spark + '<span>Nhờ AI gợi mở mối quan hệ</span></button></div>'
          + (journal.observations ? '<div class="gl-recap"><b>Quan sát của em ở Bước 3:</b> ' + mdInline(journal.observations) + '</div>' : "")
          + '<div class="gl-jf"><label for="jHyp">Giả thuyết dự đoán của em (có thể sửa nhiều lần — hệ thống tự lưu lịch sử):</label>'
          + mathBarHtml("jHyp")
          + '<textarea id="jHyp" rows="4" placeholder="VD: Em dự đoán trong ' + esc(topic.title.toLowerCase()) + ', hai đường chéo luôn…">' + esc(journal.hypothesis) + '</textarea></div>'
          + '<div class="gl-katex-prev"><b>Xem trước giả thuyết:</b> <span id="glPrevHyp"></span></div>'
          + (histLen ? '<div style="margin-top:8px;font-size:12.5px;color:#64748b">Số phiên bản giả thuyết đã ghi nhận: <b>' + histLen + '</b></div>' : "");
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:10px 18px;font-size:14px">Lưu giả thuyết &amp; sang Bước 5: Kiểm chứng →</button>';

      } else if (curStep === 5) {
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">Bước 5 / 8 · Kiểm chứng thực nghiệm</span><h3>Thử kéo hình qua nhiều trường hợp để kiểm tra giả thuyết</h3>'
          + '<p class="gl-step-lead">' + mdInline(topic.stepGuides[5]) + '</p></div></div>'
          + (journal.hypothesis ? '<div class="gl-recap"><b>Giả thuyết em đang kiểm chứng:</b> ' + mdInline(journal.hypothesis) + '</div>' : "")
          + '<div class="gl-split-2">'
          + '<div>' + buildGeometryLabHtml(topic, { height: 350, hlRec: true, hlSnap: !journal.snapshot_data }) + '</div>'
          + '<div style="display:flex;flex-direction:column;gap:10px">'
          + '<div class="gl-jf"><label for="jVer">1. Em đã kiểm chứng giả thuyết bằng cách nào?</label><textarea id="jVer" rows="3" placeholder="VD: Em kéo góc A sang góc nhọn 50°, góc tù 125° rồi bấm Ghi số đo 3 lần…">' + esc(journal.verification_method) + '</textarea></div>'
          + '<div class="gl-jf"><label for="jRes">2. Kết quả khảo sát thu được:</label><textarea id="jRes" rows="3" placeholder="VD: Cả 3 cấu hình đều cho thấy giả thuyết vẫn đúng (hoặc phát hiện trường hợp sai)…">' + esc(journal.survey_results) + '</textarea></div>'
          + '<div id="glSnapHost">' + (journal.snapshot_data ? '<div class="gl-snap-box"><div style="font-size:12px;font-weight:700;margin-bottom:4px">Ảnh kiểm chứng đã đính kèm ✓</div><img src="' + journal.snapshot_data + '" alt="Ảnh kiểm chứng"></div>' : '<div style="font-size:12.5px;color:#64748b">Mẹo: Bấm nút <b>Chụp hình</b> trên hình học động để đính kèm ảnh minh chứng vào báo cáo nhé!</div>') + '</div>'
          + '</div></div>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:10px 18px;font-size:14px">Lưu &amp; sang Bước 6: Lập luận giải thích →</button>';

      } else if (curStep === 6) {
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">Bước 6 / 8 · Giải thích toán học</span><h3>Vì sao tính chất đó luôn đúng? (Không chỉ dựa vào đo đạc)</h3>'
          + '<p class="gl-step-lead">' + mdInline(topic.stepGuides[6]) + '</p></div>'
          + '<button type="button" class="gl-btn sm soft-pr" data-openai="4">' + IC.spark + '<span>Cần gợi ý hướng chứng minh (Mức 4)?</span></button></div>'
          + (journal.hypothesis ? '<div class="gl-recap"><b>Giả thuyết cần giải thích:</b> ' + mdInline(journal.hypothesis) + (journal.survey_results ? '<br><b>Kết quả kiểm chứng:</b> ' + mdInline(journal.survey_results) : "") + '</div>' : "")
          + '<div class="gl-jf"><label for="jExp">Lập luận giải thích / Chứng minh của em:</label>'
          + mathBarHtml("jExp")
          + '<textarea id="jExp" rows="6" placeholder="Gợi ý: Nối đường chéo để tạo hai tam giác, dùng cặp góc so le trong (vì hai cạnh đối song song) để suy ra hai tam giác bằng nhau…">' + esc(journal.explanation) + '</textarea></div>'
          + '<div class="gl-katex-prev"><b>Xem trước công thức lập luận:</b> <span id="glPrevExp"></span></div>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:10px 18px;font-size:14px">Lưu lập luận &amp; sang Bước 7: Chốt kiến thức →</button>';

      } else if (curStep === 7) {
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">Bước 7 / 8 · Khái quát hóa</span><h3>Chốt định lí / tính chất &amp; hoàn thiện Nhật kí khám phá</h3>'
          + '<p class="gl-step-lead">' + mdInline(topic.stepGuides[7]) + '</p></div>'
          + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
          + '<button type="button" class="gl-btn sm soft-ok" id="glEvalRubricBtn">Chấm sơ bộ Rubric</button>'
          + '<button type="button" class="gl-btn sm" id="glPdfBtn">' + IC.pdf + '<span>Xuất Nhật kí PDF</span></button>'
          + '</div></div>'
          + '<div class="gl-jf" style="margin-bottom:12px"><label for="jCon">Kết luận khái quát hóa (phát biểu tính chất / định lí bằng lời của em):</label>'
          + mathBarHtml("jCon")
          + '<textarea id="jCon" rows="4" placeholder="VD: Trong ' + esc(topic.title.toLowerCase()) + ', các cạnh đối bằng nhau, các góc đối bằng nhau và…">' + esc(journal.conclusion) + '</textarea></div>'
          + '<div class="gl-katex-prev" style="margin-bottom:12px"><b>Xem trước kết luận:</b> <span id="glPrevCon"></span></div>'
          + '<div class="gl-jf"><label for="jDif">Khó khăn em gặp phải trong bài này (không bắt buộc — giúp thầy hỗ trợ em tốt hơn):</label>'
          + '<textarea id="jDif" rows="2" placeholder="VD: Em còn hơi lúng túng ở bước chứng minh hai tam giác bằng nhau…">' + esc(journal.difficulties) + '</textarea></div>'
          + '<div id="glRubricOut"></div>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:10px 18px;font-size:14px">Lưu &amp; sang Bước 8: Bài tập vận dụng →</button>';

      } else {
        // Bước 8: Vận dụng
        var applyRec = getAssess("apply", curTopicId);
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">Bước 8 / 8 · Vận dụng kiến thức</span><h3>Thử sức ' + topic.applyQuiz.length + ' câu hỏi vận dụng</h3>'
          + '<p class="gl-step-lead">' + mdInline(topic.stepGuides[8]) + '</p></div>'
          + '<span class="gl-pill' + (applyRec && applyRec.score != null ? " ok" : "") + '" id="glApplyScorePill">' + (applyRec && applyRec.score != null ? "Điểm: " + applyRec.score + "/10" : "Chưa nộp") + '</span></div>'
          + '<div id="glApplyList">' + topic.applyQuiz.map(function (q, qi) {
            var chosen = applyRec && applyRec.answers ? applyRec.answers[qi] : null;
            return '<div class="gl-qitem" data-qi="' + qi + '"><div style="font-size:14.5px;font-weight:700;color:#0f172a">Câu ' + (qi + 1) + '. ' + mdInline(q.q) + '</div>'
              + '<div class="gl-qopts">' + q.o.map(function (opt, oi) {
                return '<label class="gl-qopt"><input type="radio" name="glAq' + qi + '" value="' + oi + '"' + (chosen === oi ? " checked" : "") + '><span>' + ["A", "B", "C", "D"][oi] + '. ' + mdInline(opt) + '</span></label>';
              }).join("") + '</div><div class="gl-qexp" style="font-size:13px;color:#047857;margin-top:8px;display:none"></div></div>';
          }).join("") + '</div>'
          + '<div style="margin-top:10px"><button type="button" class="gl-btn pr" id="glSubmitApply" style="padding:10px 20px;font-size:14.5px">Nộp bài &amp; Xem đáp án</button></div>'
          + '<div id="glCelebrateHost"></div>';
        footRight = '<button type="button" class="gl-btn" id="glPdfBtn2">' + IC.pdf + '<span>Xuất Nhật kí PDF</span></button>'
          + (nextTopicObj ? '<button type="button" class="gl-btn ok" id="glGoNextTopic">Sang Bài ' + nextTopicObj.order + ': ' + esc(nextTopicObj.title) + ' →</button>' : '<button type="button" class="gl-btn ok" id="glGoPostBtn">Sang Chặng 3: Post-test →</button>');
      }

      wrap.innerHTML = topFocusHtml
        + '<section class="gl-step-stage gl-anim-in" id="glStepStage">'
        + stageBody
        + '<div class="gl-step-foot"><div>' + footLeft + '</div><div class="gl-step-foot-r">' + footRight + '</div></div>'
        + '</section>';

      // Gắn sự kiện điều hướng
      wrap.querySelector("#glBackHome").onclick = function () { activeTab = "home"; render(); };
      var bh2 = wrap.querySelector("#glBackHome2");
      if (bh2) bh2.onclick = function () { activeTab = "home"; render(); };
      var prevBtn = wrap.querySelector("#glPrevBtn");
      if (prevBtn) prevBtn.onclick = async function () { await persistJournal(); goStep(curStep - 1); };
      var nextBtn = wrap.querySelector("#glStepNext");
      if (nextBtn) nextBtn.onclick = async function () {
        markStepDone(curStep);
        if (engine) prog.canvas_state = engine.exportState();
        await persistJournal();
        goStep(curStep + 1);
      };
      wrap.querySelectorAll("[data-step]").forEach(function (b) {
        b.onclick = async function () { await persistJournal(); goStep(Number(b.dataset.step)); };
      });
      wrap.querySelector("#glOpenAiBtn").onclick = function () { openAiDrawer(); };
      wrap.querySelectorAll("[data-openai]").forEach(function (b) {
        b.onclick = function () { openAiDrawer(Number(b.dataset.openai) || 1); };
      });

      // Dừng media cũ rồi gắn Video tình huống (Bước 1) hoặc Geometry Lab (Bước 2, 3, 5)
      stopMedia();
      if (curStep === 1 && global.KHGeoLabVideo) {
        var vHost = wrap.querySelector("#glIntroVideoHost");
        if (vHost) {
          videoPlayer = global.KHGeoLabVideo.create(vHost, topic.id, {
            onComplete: function () { logEvent("watch_intro_video", { topic: topic.id }); },
          });
        }
      } else if (curStep === 2 || curStep === 3 || curStep === 5) {
        wireGeometryLab(wrap, topic, function () {
          if (curStep === 2) {
            var chk = wrap.querySelector("#glStep2Chk");
            var mc = (prog.measurements || []).length;
            if (chk) {
              chk.innerHTML = '<span class="gl-chk-pill' + (draggedInStep || mc > 0 ? " done" : "") + '">' + (draggedInStep || mc > 0 ? "✓" : "1.") + ' Kéo thả thử các đỉnh A, B, C, D</span>'
                + '<span class="gl-chk-pill' + (mc > 0 ? " done" : "") + '">' + (mc > 0 ? "✓" : "2.") + ' Bấm "+ Ghi số đo" (' + mc + ' lần)</span>'
                + '<span class="gl-chk-pill' + (journal.snapshot_data ? " done" : "") + '">' + (journal.snapshot_data ? "✓" : "3.") + ' Chụp ảnh minh chứng (tuỳ chọn)</span>';
            }
          }
          if (curStep === 3) {
            var mh = wrap.querySelector("#glMeasHost");
            if (mh) mh.innerHTML = renderMeasTable(prog.measurements || []);
          }
          if (curStep === 5) {
            var sh = wrap.querySelector("#glSnapHost");
            if (sh && journal.snapshot_data) {
              sh.innerHTML = '<div class="gl-snap-box"><div style="font-size:12px;font-weight:700;margin-bottom:4px">Ảnh kiểm chứng đã đính kèm ✓</div><img src="' + journal.snapshot_data + '" alt="Ảnh kiểm chứng"></div>';
            }
          }
        });
      }

      // Gắn các ô Nhật kí theo đúng bước
      var jMap = { jObs: "observations", jHyp: "hypothesis", jVer: "verification_method", jRes: "survey_results", jExp: "explanation", jCon: "conclusion", jDif: "difficulties" };
      function refreshInlinePrev() {
        var ph = wrap.querySelector("#glPrevHyp");
        if (ph) { ph.innerHTML = journal.hypothesis ? mdInline(journal.hypothesis) : '<span style="color:#94a3b8">Giả thuyết của em sẽ hiển thị đẹp với công thức Toán tại đây…</span>'; renderMath(ph); }
        var pe = wrap.querySelector("#glPrevExp");
        if (pe) { pe.innerHTML = journal.explanation ? mdInline(journal.explanation) : '<span style="color:#94a3b8">Lập luận của em sẽ hiển thị công thức Toán tại đây…</span>'; renderMath(pe); }
        var pc = wrap.querySelector("#glPrevCon");
        if (pc) { pc.innerHTML = journal.conclusion ? mdInline(journal.conclusion) : '<span style="color:#94a3b8">Kết luận của em sẽ hiển thị công thức Toán tại đây…</span>'; renderMath(pc); }
      }
      Object.keys(jMap).forEach(function (id) {
        var ta = wrap.querySelector("#" + id);
        if (!ta) return;
        ta.oninput = function () { journal[jMap[id]] = ta.value; refreshInlinePrev(); };
      });
      bindMathChips(wrap, jMap, refreshInlinePrev);
      refreshInlinePrev();

      var pdf1 = wrap.querySelector("#glPdfBtn"), pdf2 = wrap.querySelector("#glPdfBtn2");
      if (pdf1) pdf1.onclick = exportJournalPdf;
      if (pdf2) pdf2.onclick = exportJournalPdf;

      var evalBtn = wrap.querySelector("#glEvalRubricBtn");
      if (evalBtn) {
        evalBtn.onclick = async function () {
          evalBtn.disabled = true; evalBtn.textContent = "Đang chấm sơ bộ…";
          await persistJournal();
          var curApply = getAssess("apply", curTopicId);
          try {
            var r = await fetch("/api/geolab-ai", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "preliminary_rubric", journal: journal,
                measurementCount: (prog.measurements || []).length,
                maxAiLevel: prog.max_ai_level || 0,
                applyScore: curApply ? curApply.score : null,
              }),
            });
            var rub = await r.json();
            await persistAssessment(curTopicId, "rubric", null, {}, rub);
            var outEl = wrap.querySelector("#glRubricOut");
            outEl.innerHTML = '<div style="margin-top:12px;border:1px solid #c7d2fe;background:#f5f7ff;border-radius:12px;padding:12px">'
              + '<div style="font-size:13.5px;font-weight:800;color:#312e81;margin-bottom:4px">Đánh giá sơ bộ Rubric 8 tiêu chí (Giáo viên sẽ xác nhận chính thức)</div>'
              + '<p style="margin:0 0 8px;font-size:12.5px;color:#475569">' + esc(rub.disclaimer) + '</p>'
              + '<div style="overflow:auto"><table class="gl-rubric-tbl"><thead><tr><th>Tiêu chí</th><th>Mức</th><th>Nhận xét sơ bộ</th></tr></thead><tbody>'
              + DATA.RUBRIC.map(function (c, i) {
                var lv = rub.scores[c.id] || 1;
                return '<tr><td><b>TC' + (i + 1) + '.</b> ' + esc(c.name) + '</td><td><span class="gl-rlvl l' + lv + '">' + lv + '</span></td><td>' + esc(rub.notes[c.id] || "") + '</td></tr>';
              }).join("") + '</tbody></table></div></div>';
          } catch (ex) { alert("Lỗi đánh giá sơ bộ: " + ex.message); }
          evalBtn.textContent = "Chấm sơ bộ Rubric"; evalBtn.disabled = false;
        };
      }

      var subApply = wrap.querySelector("#glSubmitApply");
      if (subApply) {
        subApply.onclick = async function () {
          var right = 0, ans = {};
          topic.applyQuiz.forEach(function (q, qi) {
            var box = wrap.querySelector('[data-qi="' + qi + '"]');
            var sel = box.querySelector('input[name="glAq' + qi + '"]:checked');
            var val = sel ? Number(sel.value) : -1;
            ans[qi] = val;
            if (val === q.k) right++;
            box.querySelectorAll(".gl-qopt").forEach(function (lb, oi) {
              lb.classList.remove("ok", "bad");
              if (oi === q.k) lb.classList.add("ok");
              else if (oi === val) lb.classList.add("bad");
            });
            var exp = box.querySelector(".gl-qexp");
            exp.style.display = "block";
            exp.innerHTML = "<b>Giải thích:</b> " + mdInline(q.exp);
            renderMath(exp);
          });
          var sc = Math.round((right * 100) / topic.applyQuiz.length) / 10;
          var sp = wrap.querySelector("#glApplyScorePill");
          sp.className = "gl-pill ok";
          sp.textContent = "Điểm: " + sc + "/10 (" + right + "/" + topic.applyQuiz.length + ")";
          markStepDone(8);
          persistProgress();
          await persistAssessment(curTopicId, "apply", sc, ans, null);
          var cel = wrap.querySelector("#glCelebrateHost");
          if (cel) {
            cel.innerHTML = '<div class="gl-celebrate"><div><h4>🎉 Chúc mừng em hoàn thành Bài ' + topic.order + ': ' + esc(topic.title) + '!</h4>'
              + '<p>Điểm vận dụng: <b>' + sc + '/10</b> (' + right + '/' + topic.applyQuiz.length + ' câu đúng). Kết quả đã tự động lưu về trang báo cáo của thầy/cô.</p></div>'
              + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
              + (nextTopicObj ? '<button type="button" class="gl-btn pr" id="glCelNext">Sang Bài ' + nextTopicObj.order + ' →</button>' : '<button type="button" class="gl-btn pr" id="glCelPost">Làm Post-test →</button>')
              + '</div></div>';
            var cn = cel.querySelector("#glCelNext"), cp = cel.querySelector("#glCelPost");
            if (cn) cn.onclick = function () { openLesson(nextTopicObj.id, 1); };
            if (cp) cp.onclick = function () { activeTab = "posttest"; render(); };
          }
        };
      }

      var goNt = wrap.querySelector("#glGoNextTopic"), goPt = wrap.querySelector("#glGoPostBtn");
      if (goNt) goNt.onclick = function () { openLesson(nextTopicObj.id, 1); };
      if (goPt) goPt.onclick = function () { activeTab = "posttest"; render(); };

      renderMath(wrap.querySelector("#glStepStage"));
    }

    // MÀN HÌNH 3: KHẢO SÁT ĐẦU VÀO / ĐÁNH GIÁ CUỐI / RUBRIC
    function renderAssessScreen(wrap, mode) {
      stopMedia();
      var preRec = getAssess("pretest");
      var postRec = getAssess("posttest");

      function buildTestCard(title, kind, items, rec) {
        return '<div class="gl-card gl-anim-in">'
          + '<div class="gl-card-h"><h3>' + title + ' (' + items.length + ' câu · 3 mức Van Hiele)</h3>'
          + (rec && rec.score != null ? '<span class="gl-pill ok">Đã làm: ' + rec.score + '/10</span>' : '<span class="gl-pill warn">Chưa làm</span>') + '</div>'
          + items.map(function (it, idx) {
            var chosen = rec && rec.answers ? rec.answers[it.id] : null;
            return '<div class="gl-qitem" data-tk="' + kind + '" data-id="' + it.id + '"><div style="display:flex;justify-content:space-between;gap:8px;font-size:14.5px;font-weight:700;color:#0f172a"><span>Câu ' + (idx + 1) + '. ' + mdInline(it.q) + '</span><span class="gl-pill vh" style="background:' + DATA.VAN_HIELE[it.vh].color + '">VH' + it.vh + '</span></div>'
              + '<div class="gl-qopts">' + it.o.map(function (opt, oi) {
                return '<label class="gl-qopt"><input type="radio" name="' + kind + '_' + it.id + '" value="' + oi + '"' + (chosen === oi ? " checked" : "") + '><span>' + ["A", "B", "C", "D"][oi] + '. ' + mdInline(opt) + '</span></label>';
              }).join("") + '</div></div>';
          }).join("")
          + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px">'
          + '<button type="button" class="gl-btn" id="glAssessBack">← Về Bản đồ hành trình</button>'
          + '<button type="button" class="gl-btn pr" data-subtest="' + kind + '" style="padding:10px 20px;font-size:14.5px">Nộp bài &amp; Lưu kết quả</button>'
          + '</div></div>';
      }

      var rubricCard = '<div class="gl-card gl-anim-in"><div class="gl-card-h"><h3>Bảng tiêu chí Rubric 8 năng lực khám phá × 4 mức hành vi</h3>'
        + '<button type="button" class="gl-btn sm" id="glAssessBack">← Về Bản đồ</button></div>'
        + '<div style="overflow:auto"><table class="gl-rubric-tbl"><thead><tr><th style="width:190px">Tiêu chí</th><th>Mức 1 · Chưa đạt</th><th>Mức 2 · Đạt một phần</th><th>Mức 3 · Đạt yêu cầu</th><th>Mức 4 · Thành thạo</th></tr></thead><tbody>'
        + DATA.RUBRIC.map(function (c, i) {
          return '<tr><td><b>TC' + (i + 1) + '. ' + esc(c.name) + '</b></td>' + c.levels.map(function (d) { return "<td>" + esc(d) + "</td>"; }).join("") + '</tr>';
        }).join("") + '</tbody></table></div></div>';

      var switcher = '<div class="gl-subtabs" role="tablist">'
        + '<button type="button" class="gl-subtab' + (mode === "pretest" ? " on" : "") + '" data-asub="pretest">1. Khảo sát đầu vào (Pre-test)' + (preRec ? " · " + preRec.score + "/10" : "") + '</button>'
        + '<button type="button" class="gl-subtab' + (mode === "posttest" ? " on" : "") + '" data-asub="posttest">2. Đánh giá sau học tập (Post-test)' + (postRec ? " · " + postRec.score + "/10" : "") + '</button>'
        + '<button type="button" class="gl-subtab' + (mode === "rubric" ? " on" : "") + '" data-asub="rubric">3. Bảng tiêu chí Rubric (8×4)</button>'
        + '</div>';

      wrap.innerHTML = switcher + (mode === "pretest"
        ? buildTestCard("Chặng 1 · Khảo sát đầu vào (Pre-test)", "pretest", DATA.PRETEST, preRec)
        : (mode === "posttest" ? buildTestCard("Chặng 3 · Đánh giá sau học tập (Post-test)", "posttest", DATA.POSTTEST, postRec) : rubricCard));

      wrap.querySelectorAll("[data-asub]").forEach(function (b) {
        b.onclick = function () { activeTab = b.dataset.asub; render(); };
      });
      var bk = wrap.querySelector("#glAssessBack");
      if (bk) bk.onclick = function () { activeTab = "home"; render(); };

      wrap.querySelectorAll("[data-subtest]").forEach(function (btn) {
        btn.onclick = async function () {
          var kind = btn.dataset.subtest;
          var items = kind === "pretest" ? DATA.PRETEST : DATA.POSTTEST;
          var right = 0, ans = {};
          items.forEach(function (it) {
            var el = wrap.querySelector('input[name="' + kind + '_' + it.id + '"]:checked');
            var v = el ? Number(el.value) : -1;
            ans[it.id] = v;
            if (v === it.k) right++;
          });
          var sc = Math.round((right * 100) / items.length) / 10;
          await persistAssessment(kind === "pretest" ? "pre" : "post", kind, sc, ans, null);
          alert("Chúc mừng em hoàn thành " + (kind === "pretest" ? "Khảo sát đầu vào" : "Đánh giá sau học tập") + ": " + sc + "/10 (" + right + "/" + items.length + " câu đúng)!\nKết quả đã tự động gửi về báo cáo của thầy/cô.");
          activeTab = "home";
          render();
        };
      });
      renderMath(wrap);
    }

    // NGĂN KÉO TRỢ LÝ AI TRƯỢT BÊN PHẢI (mở khi học sinh cần, không làm rối màn hình)
    function ensureAiDrawer() {
      var ov = document.getElementById("glAiDrawerOv");
      if (!ov) {
        ov = document.createElement("div");
        ov.id = "glAiDrawerOv";
        ov.className = "gl-ai-ov";
        ov.hidden = true;
        document.body.appendChild(ov);
        ov.addEventListener("click", function (e) { if (e.target === ov) closeAiDrawer(); });
      }
      return ov;
    }

    function closeAiDrawer() {
      aiDrawerOpen = false;
      var ov = document.getElementById("glAiDrawerOv");
      if (ov) ov.hidden = true;
    }

    function openAiDrawer(presetLevel) {
      if (presetLevel) curAiLevel = Math.min(5, Math.max(1, presetLevel));
      aiDrawerOpen = true;
      renderAiDrawer();
    }

    function renderAiDrawer() {
      var ov = ensureAiDrawer();
      ov.hidden = !aiDrawerOpen;
      if (!aiDrawerOpen) return;
      var topic = getTopic(curTopicId);
      var prog = getProg(curTopicId);
      var logs = (state.ai_logs || []).filter(function (l) { return l.topic_id === curTopicId; });

      ov.innerHTML = '<div class="gl-ai-panel gl-anim-in">'
        + '<div class="gl-card-h"><h3>' + IC.spark + 'Trợ lý AI gợi mở</h3><button type="button" class="gl-btn sm" id="glCloseAi">Đóng ✕</button></div>'
        + '<p class="gl-ai-head-sub">Bài ' + topic.order + ': ' + esc(topic.title) + ' · Bước ' + curStep + '/8 — AI chỉ gợi mở, không giải thay em</p>'
        + '<div class="gl-ai-modes" role="group">'
        + [1, 2, 3, 4, 5].map(function (lv) {
          return '<button type="button" class="gl-ai-m' + (lv === curAiLevel ? " on" : "") + '" data-ailvl="' + lv + '">Mức ' + lv + '</button>';
        }).join("") + '</div>'
        + '<div class="gl-ai-desc" id="glAiDesc"><b>' + esc(DATA.SCAFFOLD_MODES[curAiLevel].name) + ':</b> ' + esc(DATA.SCAFFOLD_MODES[curAiLevel].desc) + '</div>'
        + '<div class="gl-ai-feed" id="glAiFeed">'
        + (!logs.length
          ? '<div class="gl-msg ai"><div class="gl-msg-h"><span>Trợ lý AI-GeoLab</span><span>Sẵn sàng</span></div>Em đang làm <b>Bước ' + curStep + ' (' + DATA.BRUNER_STEPS[curStep - 1].name + ')</b>. Hãy bấm 1 câu gợi ý bên dưới hoặc gõ điều em đang băn khoăn nhé!</div>'
          : logs.map(function (l) {
            return '<div class="gl-msg stu"><div class="gl-msg-h"><span>Em · Bước ' + l.step_no + '</span></div>' + mdInline(l.student_prompt) + '</div>'
              + '<div class="gl-msg ai"><div class="gl-msg-h"><span>AI · Mức ' + l.scaffolding_level + ' (' + esc(l.mode) + ')</span></div>'
              + (l.misconception_detected ? '<div style="margin-bottom:5px"><span class="gl-pill warn">Cần kiểm chứng lại: ' + esc(l.misconception_detected) + '</span></div>' : "")
              + mdInline(l.ai_reply) + '</div>';
          }).join(""))
        + '</div>'
        + '<div class="gl-ai-quick">' + topic.quickPrompts.map(function (qp) {
          return '<button type="button" class="gl-ai-q" data-qprompt="' + esc(qp) + '">↳ ' + esc(qp) + '</button>';
        }).join("") + '</div>'
        + '<form class="gl-ai-form" id="glAiForm"><textarea class="gl-ai-in" id="glAiIn" placeholder="Gõ câu hỏi hoặc giả thuyết của em…" rows="2"></textarea><button type="submit" class="gl-btn pr" id="glAiSend">' + IC.send + '<span>Gửi</span></button></form>'
        + '</div>';

      var feed = ov.querySelector("#glAiFeed");
      renderMath(feed);
      feed.scrollTop = feed.scrollHeight;

      ov.querySelector("#glCloseAi").onclick = closeAiDrawer;
      ov.querySelectorAll("[data-ailvl]").forEach(function (b) {
        b.onclick = function () {
          curAiLevel = Number(b.dataset.ailvl);
          ov.querySelectorAll("[data-ailvl]").forEach(function (x) { x.classList.toggle("on", x === b); });
          ov.querySelector("#glAiDesc").innerHTML = "<b>" + esc(DATA.SCAFFOLD_MODES[curAiLevel].name) + ":</b> " + esc(DATA.SCAFFOLD_MODES[curAiLevel].desc);
        };
      });

      async function sendAi(txt) {
        var btn = ov.querySelector("#glAiSend"), sp = btn.querySelector("span");
        btn.disabled = true;
        if (sp) sp.textContent = "Đang gợi ý…";
        try {
          await askAi(txt);
          renderAiDrawer();
          var trg = root.querySelector("#glOpenAiBtn em");
          if (trg) trg.textContent = "(M" + (getProg(curTopicId).max_ai_level || 0) + ")";
        } catch (ex) {
          alert("Không kết nối được AI: " + ex.message);
          btn.disabled = false;
          if (sp) sp.textContent = "Gửi";
        }
      }
      ov.querySelector("#glAiForm").onsubmit = function (e) {
        e.preventDefault();
        var inp = ov.querySelector("#glAiIn");
        var txt = inp.value.trim();
        inp.value = "";
        sendAi(txt);
      };
      ov.querySelectorAll("[data-qprompt]").forEach(function (b) {
        b.onclick = function () { sendAi(b.dataset.qprompt); };
      });
    }

    function render() {
      root.innerHTML = renderTopBar() + '<div id="glBody"></div>';
      root.querySelectorAll("[data-nav]").forEach(function (b) {
        b.onclick = function () {
          closeAiDrawer();
          activeTab = b.dataset.nav;
          render();
        };
      });
      var body = root.querySelector("#glBody");
      if (activeTab === "teacher" && global.KHGeoLabAnalytics) { stopMedia(); global.KHGeoLabAnalytics.render(body); }
      else if (activeTab === "home") renderStudentHome(body);
      else if (activeTab === "lesson") renderLessonStep(body);
      else renderAssessScreen(body, activeTab);
    }

    if (!isTeacher) {
      apiData("student_state", {}).then(function (remote) {
        if (remote && remote.progress) {
          state = {
            consent: remote.consent || state.consent,
            progress: remote.progress || {},
            journals: remote.journals || {},
            assessments: remote.assessments || [],
            ai_logs: remote.ai_logs || [],
          };
          saveCache(state);
          syncStatus = "Đã đồng bộ GV ✓";
          render();
        }
      }).catch(function () { render(); });
    }
    render();
  }

  global.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("glAppRoot");
    if (root) mount(root);
  });
})(window);
