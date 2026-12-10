/* AI-GeoLab Interactive Studio v4 — Trực quan, sinh động, chạm-chọn-ghép thuận tiện cho học sinh lớp 8.
   Bước 1: Video động 16:9 có phụ đề | Bước 2: Kéo thả + đèn báo tính chất trực tiếp
   Bước 3: Chạm chọn thẻ phát hiện (có bẫy) | Bước 4: Ghép thẻ Giả thuyết 1 chạm
   Bước 5: 3 khe thí nghiệm đo đạc + nút chốt kết quả | Bước 6: Sắp xếp thứ tự các bước chứng minh
   Bước 7: Điền từ khoá chốt Định lí + chọn cảm nhận + PDF/Rubric | Bước 8: Trắc nghiệm tương tác từng câu! */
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
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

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
    var ACTS = global.KHGeoLabActivities || {};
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
      return { consent: { anon_code: sess.anonCode || "PREVIEW", consented: true }, progress: {}, journals: {}, assessments: [], ai_logs: [] };
    }
    function saveCache(st) {
      try { localStorage.setItem(cacheKey, JSON.stringify(st)); } catch (e) { }
    }

    var state = loadCache();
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

    // Trạng thái tương tác trong phiên cho từng bài (chạm chọn thẻ, thứ tự chứng minh, từ điền, câu hỏi quiz hiện tại)
    var uiMem = {};
    function getUi(tid) {
      if (!uiMem[tid]) {
        uiMem[tid] = {
          obsPicked: {},     // id -> true
          obsTrap: {},       // id -> true
          verMethods: {},    // label -> true
          verdict: "",       // "ok" | "revise"
          proofOrder: [],    // array of original indices in student-chosen order
          proofChecked: false,
          clozeVals: [],     // array of strings for blanks
          clozeActive: 0,
          clozeChecked: false,
          mood: "",
          quizIdx: 0,
          quizAns: {},       // qi -> chosen index
          quizDone: false,
        };
      }
      return uiMem[tid];
    }

    function getTopic(id) { return DATA.TOPICS.find(function (t) { return t.id === id; }) || DATA.TOPICS[0]; }
    function getAct(id) { return ACTS[id] || ACTS.t4; }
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
      return (state.assessments || []).find(function (a) { return a.kind === kind && (!topicId || a.topic_id === topicId); });
    }

    function stopMedia() {
      if (engine) { engine.destroy(); engine = null; }
      if (videoPlayer) { videoPlayer.destroy(); videoPlayer = null; }
    }

    function setSyncBadge(txt) {
      syncStatus = txt;
      var el = root.querySelector("#glSyncPill");
      if (el) el.textContent = txt;
    }

    function logEvent(type, payload) {
      if (type === "drag") draggedInStep = true;
      if (isTeacher) return;
      apiData("log_event", { topic_id: curTopicId, step_no: curStep, event_type: type, payload: payload || {} }).catch(function () { });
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
      setSyncBadge("Đang lưu bài…");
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
      setSyncBadge("Đang lưu điểm…");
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
        + '<div class="box"><b>7. Cảm nhận / Khó khăn</b>' + mdInline(j.difficulties || "(Không ghi nhận)") + '</div>'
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

    // Đèn báo bất biến hình học trực tiếp ngay dưới hình (tự động phát sáng khi học sinh kéo đỉnh!)
    function buildLivePropBadges(m) {
      var pills = ['<span class="gl-lprop">✓ Tổng 4 góc = ' + m.angles.sum + '°</span>'];
      if (m.relations.abParCd) pills.push('<span class="gl-lprop b">✓ AB ∥ CD</span>');
      if (m.relations.adParBc) pills.push('<span class="gl-lprop b">✓ AD ∥ BC</span>');
      if (Math.abs(m.sides.AB - m.sides.CD) < 0.06 && Math.abs(m.sides.DA - m.sides.BC) < 0.06) {
        if (Math.abs(m.sides.AB - m.sides.BC) < 0.06) pills.push('<span class="gl-lprop v">✓ 4 cạnh bằng nhau</span>');
        else pills.push('<span class="gl-lprop v">✓ AB = CD, AD = BC</span>');
      } else if (Math.abs(m.sides.DA - m.sides.BC) < 0.06) {
        pills.push('<span class="gl-lprop v">✓ AD = BC</span>');
      }
      if (Math.abs(m.angles.A - 90) < 0.6 && Math.abs(m.angles.B - 90) < 0.6) pills.push('<span class="gl-lprop">✓ 4 góc vuông 90°</span>');
      if (m.diagonals.AC && Math.abs(m.diagonals.AC - m.diagonals.BD) < 0.06) pills.push('<span class="gl-lprop b">✓ AC = BD</span>');
      if (m.diagonals.OA != null && Math.abs(m.diagonals.OA - m.diagonals.OC) < 0.06 && Math.abs(m.diagonals.OB - m.diagonals.OD) < 0.06) pills.push('<span class="gl-lprop v">✓ OA = OC, OB = OD</span>');
      if (m.relations.diagPerp) pills.push('<span class="gl-lprop">✓ AC ⊥ BD (90°)</span>');
      return pills.join("");
    }

    // Phòng thí nghiệm hình học tối giản & thân thiện (chỉ 4 nút chính, công cụ vẽ nâng cao gập gọn)
    function buildGeometryLabHtml(topic, opts) {
      var presetOpts = Object.keys(ENGINE.PRESETS).map(function (k) {
        return '<option value="' + k + '"' + (k === topic.preset ? " selected" : "") + '>' + ENGINE.PRESETS[k].name + '</option>';
      }).join("");
      return '<div class="gl-lab-block">'
        + '<div class="gl-lab-bar">'
        + '<div class="gl-lab-bar-l">'
        + '<select class="gl-sel" id="glPresetSel" aria-label="Chọn hình">' + presetOpts + '</select>'
        + '<button type="button" class="gl-btn sm ' + (opts && opts.hlRec ? "ok" : "soft-ok") + '" id="glRecMeas">' + IC.plus + '<span>Lưu lần đo này</span></button>'
        + '<button type="button" class="gl-btn sm ' + (opts && opts.hlSnap ? "pr" : "soft-pr") + '" id="glSnapBtn">' + IC.cam + '<span>Chụp hình</span></button>'
        + '<button type="button" class="gl-btn sm ghost" id="glResetLab">' + IC.reset + '<span>Đặt lại</span></button>'
        + '</div>'
        + '<details style="font-size:12px"><summary style="cursor:pointer;font-weight:700;color:#475569;padding:4px 8px;border-radius:8px;background:#f1f4fb;list-style:none">Vẽ thêm ▾</summary>'
        + '<div class="gl-seg" style="margin-top:6px" role="group">'
        + '<button type="button" class="gl-seg-b on" data-tool="move">Kéo đỉnh</button>'
        + '<button type="button" class="gl-seg-b" data-tool="point">+ Điểm</button>'
        + '<button type="button" class="gl-seg-b" data-tool="segment">Đoạn</button>'
        + '<button type="button" class="gl-seg-b" data-tool="line">Đường</button>'
        + '</div></details>'
        + '</div>'
        + '<div class="gl-toggles" role="group">'
        + '<span class="gl-toggles-lb">Bật/tắt:</span>'
        + '<button type="button" class="gl-chip-t" data-show="lengths">Cạnh</button>'
        + '<button type="button" class="gl-chip-t" data-show="angles">Góc</button>'
        + '<button type="button" class="gl-chip-t" data-show="diag">Đường chéo</button>'
        + '<button type="button" class="gl-chip-t" data-show="center">Tâm O</button>'
        + '<button type="button" class="gl-chip-t" data-show="ticks">Dấu =</button>'
        + '<button type="button" class="gl-chip-t" data-show="rels">// &amp; ⊥</button>'
        + '</div>'
        + '<div class="gl-canvas-wrap">'
        + '<canvas class="gl-canvas" id="glCanvas" style="height:' + ((opts && opts.height) || 380) + 'px" aria-label="Hình học động AI-GeoLab"></canvas>'
        + '<div class="gl-canvas-tip" id="glPresetHint">✋ Kéo các đỉnh tròn A, B, C, D để quan sát hình thay đổi</div>'
        + '</div>'
        + '<div class="gl-live-props" id="glLiveProps"></div>'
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
      var livePropsEl = wrap.querySelector("#glLiveProps");

      function updateLiveMeas(m) {
        lastMeas = m;
        if (livePropsEl) livePropsEl.innerHTML = buildLivePropBadges(m);
        if (!liveMeasEl) return;
        liveMeasEl.innerHTML = '<div class="gl-meas-chip"><b>Độ dài cạnh</b><span>AB=' + m.sides.AB + ' · BC=' + m.sides.BC + '<br>CD=' + m.sides.CD + ' · DA=' + m.sides.DA + '</span></div>'
          + '<div class="gl-meas-chip"><b>Số đo 4 góc</b><span>A=' + m.angles.A + '° · B=' + m.angles.B + '°<br>C=' + m.angles.C + '° · D=' + m.angles.D + '°</span></div>'
          + '<div class="gl-meas-chip sum"><b>Tổng 4 góc</b><span>' + m.angles.sum + '°</span></div>'
          + '<div class="gl-meas-chip"><b>Đường chéo &amp; O</b><span>AC=' + m.diagonals.AC + ' · BD=' + m.diagonals.BD + (m.diagonals.angleO != null ? '<br>∠O=' + m.diagonals.angleO + '° · OA=' + m.diagonals.OA + ', OC=' + m.diagonals.OC : "") + '</span></div>';
      }

      engine = ENGINE.create(canvas, {
        preset: topic.preset, show: topic.defaultShow,
        onChange: updateLiveMeas,
        onEvent: function (t, pl) { logEvent(t, pl); if (t === "drag" && onAfterAction) onAfterAction(); },
      });
      if (prog.canvas_state) engine.importState(prog.canvas_state);

      var sh = engine.getShow();
      wrap.querySelectorAll("[data-show]").forEach(function (b) {
        b.classList.toggle("on", !!sh[b.dataset.show]);
        b.onclick = function () {
          var k = b.dataset.show, next = !engine.getShow()[k];
          engine.setShow(k, next); b.classList.toggle("on", next);
          logEvent("toggle_show", { key: k, value: next });
        };
      });
      wrap.querySelector("#glPresetSel").onchange = function (e) {
        engine.setPreset(e.target.value);
        logEvent("preset_change", { preset: e.target.value });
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
        if (sp) { sp.textContent = "Đã lưu lần " + prog.measurements.length + " ✓"; setTimeout(function () { sp.textContent = "Lưu lần đo này"; }, 1300); }
        if (onAfterAction) onAfterAction();
      };
      wrap.querySelector("#glSnapBtn").onclick = async function () {
        journal.snapshot_data = engine.snapshotPng();
        prog.canvas_state = engine.exportState();
        logEvent("snapshot", { preset: engine.getMeasurements().preset });
        persistProgress();
        await persistJournal();
        var sp = this.querySelector("span");
        if (sp) { sp.textContent = "Đã chụp ✓"; setTimeout(function () { sp.textContent = "Chụp hình"; }, 1400); }
        if (onAfterAction) onAfterAction();
      };
      wrap.querySelector("#glResetLab").onclick = function () {
        engine.reset(); prog.canvas_state = null; persistProgress();
      };
    }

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
        + '<button type="button" class="gl-tab' + (activeTab === "home" || activeTab === "lesson" ? " on" : "") + '" data-nav="home">' + IC.map + '<span>Bản đồ học tập</span></button>'
        + '<button type="button" class="gl-tab' + (activeTab === "pretest" ? " on" : "") + '" data-nav="pretest">' + IC.assess + '<span>Khảo sát đầu vào</span></button>'
        + '<button type="button" class="gl-tab' + (activeTab === "posttest" || activeTab === "rubric" ? " on" : "") + '" data-nav="posttest">' + IC.assess + '<span>Đánh giá cuối</span></button>'
        + '</div>'
        + '<div class="gl-status-r">'
        + '<span class="gl-pill">⭐ ' + doneTopics + '/9 bài</span>'
        + '<span class="gl-pill ok">' + esc(sess.name) + ' · ' + esc(sess.anonCode) + '</span>'
        + '<span class="gl-pill soft" id="glSyncPill">' + esc(syncStatus) + '</span>'
        + '</div></div>';
    }

    // MÀN HÌNH 1: BẢN ĐỒ HÀNH TRÌNH HỌC TẬP
    function renderStudentHome(wrap) {
      stopMedia();
      var preRec = getAssess("pretest");
      var postRec = getAssess("posttest");
      var doneCount = DATA.TOPICS.filter(function (t) { return (getProg(t.id).completed_steps || []).length >= 8; }).length;
      var nextTopic = DATA.TOPICS.find(function (t) { return (getProg(t.id).completed_steps || []).length < 8; }) || DATA.TOPICS[0];
      var nextProg = getProg(nextTopic.id);
      var nextStepNo = nextProg.current_step || 1;
      var nextStepName = (DATA.BRUNER_STEPS[nextStepNo - 1] || DATA.BRUNER_STEPS[0]).name;

      var heroTag, heroTitle, heroDesc, heroCta, heroAction, heroSkipHtml = "";
      if (!preRec) {
        heroTag = "CHẶNG 1 / 3 · BẮT ĐẦU HÀNH TRÌNH";
        heroTitle = "Chào " + esc(sess.name || "em") + "! Bắt đầu với Khảo sát đầu vào (5 phút)";
        heroDesc = "Làm nhanh 8 câu trắc nghiệm để ghi nhận điểm xuất phát, rồi cùng xem video hoạt hình và khám phá 9 bài hình học động siêu thú vị!";
        heroCta = "Bắt đầu Khảo sát đầu vào →";
        heroAction = "pretest";
        heroSkipHtml = '<button type="button" class="gl-next-skip" id="glSkipToL1">Hoặc mở ngay Bài 1: Tứ giác</button>';
      } else if (doneCount < 9) {
        heroTag = "CHẶNG 2 / 3 · KHÁM PHÁ CHƯƠNG TỨ GIÁC (" + doneCount + "/9 BÀI)";
        heroTitle = "Tiếp theo: Bài " + nextTopic.order + " – " + esc(nextTopic.title);
        heroDesc = "Em đang ở Bước " + nextStepNo + "/8 (" + nextStepName + "). Chỉ cần chạm chọn, kéo thả và ghép thẻ — vô cùng trực quan và dễ hiểu!";
        heroCta = (nextProg.completed_steps.length ? "Tiếp tục Bước " + nextStepNo + " →" : "Vào Bài " + nextTopic.order + " ngay →");
        heroAction = "lesson:" + nextTopic.id;
      } else if (!postRec) {
        heroTag = "CHẶNG 3 / 3 · VỀ ĐÍCH";
        heroTitle = "Tuyệt vời! Em đã hoàn thành cả 9 bài khám phá!";
        heroDesc = "Hoàn tất Bài đánh giá sau học tập (8 câu) để xem em đã tiến bộ bao nhiêu so với lúc bắt đầu (" + preRec.score + "/10) nhé!";
        heroCta = "Làm Bài đánh giá cuối →";
        heroAction = "posttest";
      } else {
        var gain = Math.round((postRec.score - preRec.score) * 10) / 10;
        heroTag = "🎉 HOÀN THÀNH CHƯƠNG TỨ GIÁC";
        heroTitle = "Xuất sắc " + esc(sess.name || "em") + "! Trước: " + preRec.score + "/10 → Sau: " + postRec.score + "/10 (" + (gain >= 0 ? "+" : "") + gain + ")";
        heroDesc = "Toàn bộ kết quả khám phá của em đã được gửi về trang báo cáo của thầy/cô. Em có thể mở lại bất kỳ bài nào để ôn tập hoặc tải PDF.";
        heroCta = "Xem Bảng tiêu chí Rubric →";
        heroAction = "rubric";
      }

      var previewBanner = isTeacher
        ? '<div class="gl-consent" style="background:#eff6ff;border-color:#bfdbfe;color:#1e3a8a"><div><b>Chế độ xem thử của Giáo viên:</b> Thầy đang xem đúng giao diện Học sinh. Thao tác xem thử không ghi vào dữ liệu nghiên cứu.</div></div>'
        : "";

      var stagesHtml = '<div class="gl-stages">'
        + '<button type="button" class="gl-stage-card ' + (preRec ? "done" : "active") + '" data-stage="pretest">'
        + '<span class="gl-stage-num">' + (preRec ? "✓" : "1") + '</span>'
        + '<span class="gl-stage-info"><b>Chặng 1 · Khảo sát đầu vào</b><span>' + (preRec ? "Đã xong · " + preRec.score + "/10 điểm" : "8 câu nhanh · Làm đầu tiên") + '</span></span>'
        + '</button>'
        + '<button type="button" class="gl-stage-card ' + (doneCount >= 9 ? "done" : (preRec ? "active" : "")) + '" data-stage="nextlesson">'
        + '<span class="gl-stage-num">' + (doneCount >= 9 ? "✓" : "2") + '</span>'
        + '<span class="gl-stage-info"><b>Chặng 2 · 9 bài khám phá động</b><span>Đã xong ' + doneCount + '/9 bài · Xem video &amp; tương tác</span></span>'
        + '</button>'
        + '<button type="button" class="gl-stage-card ' + (postRec ? "done" : (doneCount >= 9 ? "active" : "")) + '" data-stage="posttest">'
        + '<span class="gl-stage-num">' + (postRec ? "✓" : "3") + '</span>'
        + '<span class="gl-stage-info"><b>Chặng 3 · Đánh giá cuối chương</b><span>' + (postRec ? "Đã xong · " + postRec.score + "/10 điểm" : "Đo sự tiến bộ sau khi học xong") + '</span></span>'
        + '</button></div>';

      var gridHtml = '<div class="gl-sec-hd"><h3>9 bài khám phá chương Tứ giác (Toán 8)</h3><span>Chọn 1 bài để bắt đầu xem video &amp; thí nghiệm</span></div>'
        + '<div class="gl-lesson-grid">'
        + DATA.TOPICS.map(function (t) {
          var tp = getProg(t.id);
          var nDone = (tp.completed_steps || []).length;
          var isDone = nDone >= 8;
          var isCur = (t.id === nextTopic.id && !isDone);
          var tv = DATA.VAN_HIELE[t.vanHiele];
          var vhShort = ["", "Nhận biết", "Phân tích", "Suy luận"][t.vanHiele];
          var cta = isDone ? "Hoàn thành ✓" : (nDone > 0 ? "Tiếp Bước " + (tp.current_step || 1) + " →" : "Khám phá →");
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
          if (b.dataset.stage === "nextlesson") openLesson(nextTopic.id);
          else { activeTab = b.dataset.stage; render(); }
        };
      });
      wrap.querySelectorAll("[data-open]").forEach(function (b) {
        b.onclick = function () { openLesson(b.dataset.open); };
      });
    }

    // MÀN HÌNH 2: 8 BƯỚC TƯƠNG TÁC TRỰC QUAN SINH ĐỘNG (CHẠM – CHỌN – GHÉP – KÉO THẢ)
    function renderLessonStep(wrap) {
      var topic = getTopic(curTopicId);
      var act = getAct(curTopicId);
      var prog = getProg(curTopicId);
      var journal = getJournal(curTopicId);
      var ui = getUi(curTopicId);
      var vh = DATA.VAN_HIELE[topic.vanHiele];
      var doneSet = new Set(prog.completed_steps || []);
      var nextTopicObj = DATA.TOPICS[DATA.TOPICS.findIndex(function (t) { return t.id === curTopicId; }) + 1] || null;

      var topFocusHtml = '<div class="gl-focus-top">'
        + '<div class="gl-focus-row">'
        + '<div class="gl-focus-title">'
        + '<button type="button" class="gl-btn sm" id="glBackHome">' + IC.back + '<span>Bản đồ</span></button>'
        + '<h2>Bài ' + topic.order + ': ' + esc(topic.title) + '</h2>'
        + '<span class="gl-pill vh" style="background:' + vh.color + '">' + vh.name + '</span>'
        + '</div>'
        + '<button type="button" class="gl-ai-trigger" id="glOpenAiBtn">' + IC.spark + '<span>Trợ lý AI gợi mở</span></button>'
        + '</div>'
        + '<div class="gl-stepper" role="tablist">'
        + DATA.BRUNER_STEPS.map(function (s) {
          var done = doneSet.has(s.no);
          return '<button type="button" class="gl-st' + (s.no === curStep ? " on" : "") + (done ? " done" : "") + '" data-step="' + s.no + '"><b>' + (done ? "✓" : s.no) + '</b><span>' + s.short + '</span></button>';
        }).join("") + '</div></div>';

      var stageBody = "";
      var footLeft = curStep > 1
        ? '<button type="button" class="gl-btn" id="glPrevBtn">← Bước ' + (curStep - 1) + '</button>'
        : '<button type="button" class="gl-btn" id="glBackHome2">← Bản đồ học tập</button>';
      var footRight = "";

      if (curStep === 1) {
        // BƯỚC 1: VIDEO HOẠT HÌNH 16:9 CÓ PHỤ ĐỀ
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">🎬 Bước 1 / 8 · Xem Video Tình huống</span><h3>' + esc(topic.title) + ' trong thực tế</h3>'
          + '<p class="gl-step-lead">Xem đoạn phim ngắn 20 giây có phụ đề bên dưới để hiểu ngay câu hỏi khám phá của bài học!</p></div></div>'
          + '<div id="glIntroVideoHost"></div>'
          + '<details class="gl-mission-more"><summary>Xem thêm mục tiêu bài học &amp; kiến thức nền</summary>'
          + '<div class="gl-mission-more-body"><ul>' + topic.objectives.map(function (o) { return "<li>" + mdInline(o) + "</li>"; }).join("") + '</ul>'
          + '<p style="margin-bottom:0"><b>Kiến thức nền:</b> ' + mdInline(topic.prerequisites) + '</p></div></details>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:11px 20px;font-size:14.5px">Bắt đầu thí nghiệm kéo thả →</button>';

      } else if (curStep === 2) {
        // BƯỚC 2: THÍ NGHIỆM KÉO THẢ + ĐÈN BÁO TÍNH CHẤT TRỰC TIẾP
        var mCnt = (prog.measurements || []).length;
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">✋ Bước 2 / 8 · Thí nghiệm Kéo thả</span><h3>Kéo các đỉnh A, B, C, D &amp; lưu 2 lần đo</h3>'
          + '<p class="gl-step-lead">Kéo các đỉnh tròn sang vị trí khác nhau, chú ý các thẻ màu xanh sáng lên dưới hình và bấm <b>Lưu lần đo này</b> nhé!</p></div></div>'
          + '<div class="gl-checklist" id="glStep2Chk">'
          + '<span class="gl-chk-pill' + (draggedInStep || mCnt > 0 ? " done" : "") + '">' + (draggedInStep || mCnt > 0 ? "✓" : "1.") + ' Kéo thử các đỉnh A, B, C, D</span>'
          + '<span class="gl-chk-pill' + (mCnt >= 2 ? " done" : "") + '">' + (mCnt >= 2 ? "✓" : "2.") + ' Lưu ít nhất 2 lần đo (' + mCnt + '/2)</span>'
          + '<span class="gl-chk-pill' + (journal.snapshot_data ? " done" : "") + '">' + (journal.snapshot_data ? "✓" : "3.") + ' Chụp 1 ảnh minh chứng</span>'
          + '</div>'
          + buildGeometryLabHtml(topic, { height: 390, hlRec: mCnt < 2 });
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:11px 20px;font-size:14.5px">Tiếp: Chọn điều em phát hiện →</button>';

      } else if (curStep === 3) {
        // BƯỚC 3: CHẠM CHỌN THẺ PHÁT HIỆN QUY LUẬT (CÓ BẪY KIỂM TRA QUAN SÁT THẬT!)
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">🔍 Bước 3 / 8 · Phát hiện quy luật</span><h3>Chạm chọn những tính chất em thấy LUÔN ĐÚNG trên hình</h3>'
          + '<p class="gl-step-lead">Vừa kéo hình bên trái vừa chạm chọn các thẻ đúng bên phải (cẩn thận có thẻ "bẫy" không đúng đâu nhé!).</p></div>'
          + '<button type="button" class="gl-btn sm soft-pr" data-openai="2">' + IC.spark + '<span>Hỏi AI gợi ý</span></button></div>'
          + '<div class="gl-split-2">'
          + '<div>' + buildGeometryLabHtml(topic, { height: 345 }) + '</div>'
          + '<div><div class="gl-obs-list" id="glObsCards">'
          + act.obsCards.map(function (c) {
            var isSel = !!ui.obsPicked[c.id], isTrap = !!ui.obsTrap[c.id];
            return '<button type="button" class="gl-obs-card' + (isSel ? " sel" : "") + (isTrap ? " trap" : "") + '" data-obs="' + c.id + '">'
              + '<span class="gl-obs-box">' + (isSel ? "✓" : (isTrap ? "!" : "")) + '</span>'
              + '<span>' + mdInline(c.text) + (isTrap && c.hint ? '<div class="gl-trap-hint">💡 ' + esc(c.hint) + '</div>' : "") + '</span></button>';
          }).join("") + '</div>'
          + '<div class="gl-jf"><label for="jObsExtra" style="font-size:12px;color:#64748b">Ghi chú thêm của em (không bắt buộc):</label>'
          + '<textarea id="jObsExtra" rows="2" placeholder="Các thẻ em chọn đã tự động lưu vào Nhật kí; em có thể ghi thêm nếu muốn…">' + esc(journal.observations) + '</textarea></div>'
          + '</div></div>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:11px 20px;font-size:14.5px">Tiếp: Ghép Giả thuyết của em →</button>';

      } else if (curStep === 4) {
        // BƯỚC 4: GHÉP THẺ TẠO GIẢ THUYẾT (1 CHẠM!)
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">💡 Bước 4 / 8 · Đưa ra giả thuyết</span><h3>Chạm các mảnh ghép bên dưới để tạo thành Giả thuyết của em</h3>'
          + '<p class="gl-step-lead">Em chỉ cần bấm lần lượt các mảnh ghép câu rồi chỉnh sửa thêm bằng lời của mình nếu muốn!</p></div>'
          + '<button type="button" class="gl-btn sm soft-pr" data-openai="3">' + IC.spark + '<span>Nhờ AI nhận xét giả thuyết</span></button></div>'
          + (journal.observations ? '<div class="gl-recap"><b>Em vừa phát hiện ở Bước 3:</b> ' + mdInline(journal.observations) + '</div>' : "")
          + '<div style="font-size:12.5px;font-weight:700;color:#475569;margin-bottom:6px">Bấm vào các mảnh ghép để thêm vào giả thuyết:</div>'
          + '<div class="gl-build-chips" id="glHypChips">'
          + act.hypBlocks.map(function (txt, idx) {
            var used = journal.hypothesis.indexOf(txt) >= 0;
            return '<button type="button" class="gl-bchip' + (used ? " used" : "") + '" data-hblock="' + idx + '">' + (used ? "✓ " : "+ ") + mdInline(txt) + '</button>';
          }).join("") + '</div>'
          + '<div class="gl-jf"><div style="display:flex;justify-content:space-between;align-items:center"><label for="jHyp">Giả thuyết của em (có thể tự gõ thêm):</label><button type="button" class="gl-btn sm ghost" id="glClearHyp">Xoá làm lại</button></div>'
          + '<textarea id="jHyp" rows="3" placeholder="Chạm các thẻ phía trên để ghép nhanh giả thuyết…">' + esc(journal.hypothesis) + '</textarea></div>'
          + '<div class="gl-katex-prev"><b>Hiển thị đẹp:</b> <span id="glPrevHyp"></span></div>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:11px 20px;font-size:14.5px">Lưu giả thuyết &amp; Kiểm chứng →</button>';

      } else if (curStep === 5) {
        // BƯỚC 5: THỬ THÁCH KIỂM CHỨNG 3 CẤU HÌNH TRỰC QUAN
        var meas = prog.measurements || [];
        var slotsHtml = [0, 1, 2].map(function (idx) {
          var m = meas[idx];
          if (!m) return '<div class="gl-slot"><b>Mẫu đo #' + (idx + 1) + '</b>Kéo đỉnh sang góc mới rồi bấm "Lưu lần đo này"</div>';
          return '<div class="gl-slot filled"><b>✓ Mẫu đo #' + (idx + 1) + '</b>Cạnh: ' + m.sides.AB + ', ' + m.sides.BC + '<br>Góc A=' + m.angles.A + '° · Σ=' + m.angles.sum + '°<br>AC=' + m.diagonals.AC + ', BD=' + m.diagonals.BD + '</div>';
        }).join("");
        var verChips = ["Kéo đỉnh thành góc nhọn", "Kéo đỉnh thành góc tù", "So sánh 3 lần đo khác nhau", "Bật xem đường chéo & tâm O"];

        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">🧪 Bước 5 / 8 · Thí nghiệm Kiểm chứng</span><h3>Kéo hình thành 3 dáng khác nhau &amp; chốt kết quả kiểm tra</h3>'
          + '<p class="gl-step-lead">Thử kéo hình sang 3 hình dáng khác nhau, lưu số đo vào 3 ô bên phải rồi chọn kết luận kiểm chứng!</p></div></div>'
          + (journal.hypothesis ? '<div class="gl-recap"><b>Giả thuyết em đang kiểm tra:</b> ' + mdInline(journal.hypothesis) + '</div>' : "")
          + '<div class="gl-split-2">'
          + '<div>' + buildGeometryLabHtml(topic, { height: 340, hlRec: meas.length < 3, hlSnap: !journal.snapshot_data }) + '</div>'
          + '<div>'
          + '<div class="gl-slot-grid" id="glSlotGrid">' + slotsHtml + '</div>'
          + '<div style="font-size:12.5px;font-weight:700;color:#475569;margin-bottom:6px">1. Cách em kiểm chứng (chạm chọn nhanh):</div>'
          + '<div class="gl-build-chips" style="margin-bottom:10px">'
          + verChips.map(function (vc) {
            var on = !!ui.verMethods[vc];
            return '<button type="button" class="gl-bchip' + (on ? " used" : "") + '" style="padding:5px 10px;font-size:12.5px" data-vchip="' + esc(vc) + '">' + (on ? "✓ " : "+ ") + esc(vc) + '</button>';
          }).join("") + '</div>'
          + '<div style="font-size:12.5px;font-weight:700;color:#475569;margin-bottom:6px">2. Kết quả kiểm chứng:</div>'
          + '<div class="gl-verdict-row">'
          + '<button type="button" class="gl-verdict-btn' + (ui.verdict === "ok" ? " on" : "") + '" data-verdict="ok">✅ Đúng ở cả 3 cấu hình!<br><small style="font-weight:500">Giả thuyết luôn được bảo toàn</small></button>'
          + '<button type="button" class="gl-verdict-btn warn' + (ui.verdict === "revise" ? " on" : "") + '" data-verdict="revise">🔄 Phát hiện điểm chưa đúng<br><small style="font-weight:500">Em cần quay lại chỉnh giả thuyết</small></button>'
          + '</div>'
          + '<div id="glSnapHost">' + (journal.snapshot_data ? '<div class="gl-snap-box"><div style="font-size:12px;font-weight:700;margin-bottom:4px">📸 Ảnh minh chứng đã đính kèm ✓</div><img src="' + journal.snapshot_data + '" alt="Ảnh minh chứng"></div>' : "") + '</div>'
          + '</div></div>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:11px 20px;font-size:14.5px">Tiếp: Sắp xếp bước chứng minh →</button>';

      } else if (curStep === 6) {
        // BƯỚC 6: SẮP XẾP THỨ TỰ CÁC BƯỚC CHỨNG MINH (TRỰC QUAN, KHÔNG BÍ Ý!)
        var perm = [2, 0, 3, 1].filter(function (i) { return i < act.proofSteps.length; });
        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">🧩 Bước 6 / 8 · Giải thích toán học</span><h3>Chạm chọn các thẻ theo đúng thứ tự chứng minh (1 → 2 → 3 → 4)</h3>'
          + '<p class="gl-step-lead">Đo đạc chỉ giúp dự đoán — hãy xếp đúng trình tự lập luận toán học để chứng minh định lí luôn đúng!</p></div>'
          + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
          + '<button type="button" class="gl-btn sm soft-pr" data-openai="4">' + IC.spark + '<span>AI gợi ý lập luận</span></button>'
          + '<button type="button" class="gl-btn sm" id="glResetProof">Xếp lại</button></div></div>'
          + '<div class="gl-proof-list" id="glProofList">'
          + perm.map(function (origIdx) {
            var pos = ui.proofOrder.indexOf(origIdx);
            var cls = pos >= 0 ? " picked" : "";
            if (ui.proofChecked && pos >= 0) cls += (pos === origIdx ? " right" : " wrong");
            return '<button type="button" class="gl-proof-card' + cls + '" data-pidx="' + origIdx + '">'
              + '<span class="gl-pnum">' + (pos >= 0 ? (pos + 1) : "?") + '</span>'
              + '<span>' + mdInline(act.proofSteps[origIdx]) + '</span></button>';
          }).join("") + '</div>'
          + '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">'
          + '<button type="button" class="gl-btn soft-ok" id="glCheckProof">✓ Kiểm tra thứ tự chứng minh</button>'
          + '<span id="glProofMsg" style="font-size:13px;font-weight:700"></span>'
          + '</div>'
          + '<details style="font-size:13px"><summary style="cursor:pointer;font-weight:700;color:#4527a0">Xem / Tự chỉnh sửa đoạn chứng minh hoàn chỉnh</summary>'
          + '<div class="gl-jf" style="margin-top:8px"><textarea id="jExp" rows="4" placeholder="Đoạn chứng minh tự động ghép khi em xếp xong các thẻ trên…">' + esc(journal.explanation) + '</textarea></div></details>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:11px 20px;font-size:14.5px">Tiếp: Chốt Định lí &amp; Nhật kí →</button>';

      } else if (curStep === 7) {
        // BƯỚC 7: ĐIỀN TỪ KHOÁ CHỐT ĐỊNH LÍ + CHỌN CẢM NHẬN + RUBRIC/PDF
        var cl = act.cloze;
        if (ui.clozeVals.length !== cl.answers.length) {
          ui.clozeVals = cl.answers.map(function () { return ""; });
        }
        var renderedCloze = esc(cl.tpl).replace(/\{(\d+)\}/g, function (_, idxStr) {
          var idx = Number(idxStr);
          var val = ui.clozeVals[idx] || "……";
          var cls = "gl-blank" + (ui.clozeActive === idx ? " active" : "");
          if (ui.clozeChecked) cls += (ui.clozeVals[idx] === cl.answers[idx] ? " ok" : " bad");
          return '<button type="button" class="' + cls + '" data-blank="' + idx + '">' + esc(val) + '</button>';
        });
        var moods = ["😊 Rất dễ hiểu, em tự làm được", "🤔 Hơi khó ở bước chứng minh", "😅 Em cần thầy giảng thêm phần này"];

        stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">🏆 Bước 7 / 8 · Khái quát hóa kiến thức</span><h3>Chạm chọn từ khoá điền vào ô trống để chốt Định lí</h3>'
          + '<p class="gl-step-lead">Hoàn thiện phát biểu chuẩn kiến thức Toán 8 rồi tải báo cáo PDF hoặc chấm sơ bộ Rubric nhé!</p></div>'
          + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
          + '<button type="button" class="gl-btn sm soft-ok" id="glEvalRubricBtn">Chấm sơ bộ Rubric</button>'
          + '<button type="button" class="gl-btn sm" id="glPdfBtn">' + IC.pdf + '<span>Xuất Nhật kí PDF</span></button>'
          + '</div></div>'
          + '<div class="gl-cloze-box" id="glClozeBox">' + renderedCloze + '</div>'
          + '<div style="font-size:12.5px;font-weight:700;color:#475569;margin-bottom:6px">Chọn từ khoá điền vào ô đang sáng:</div>'
          + '<div class="gl-word-bank">' + cl.bank.map(function (w) {
            return '<button type="button" class="gl-wchip" data-word="' + esc(w) + '">' + esc(w) + '</button>';
          }).join("") + '</div>'
          + '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">'
          + '<button type="button" class="gl-btn soft-ok" id="glCheckCloze">✓ Kiểm tra phát biểu định lí</button>'
          + '<span id="glClozeMsg" style="font-size:13px;font-weight:700"></span>'
          + '</div>'
          + '<div style="font-size:12.5px;font-weight:700;color:#475569;margin-bottom:6px">Cảm nhận của em về bài học này:</div>'
          + '<div class="gl-mood-row">' + moods.map(function (md) {
            return '<button type="button" class="gl-mood-btn' + (ui.mood === md ? " on" : "") + '" data-mood="' + esc(md) + '">' + esc(md) + '</button>';
          }).join("") + '</div>'
          + '<div id="glRubricOut"></div>';
        footRight = '<button type="button" class="gl-btn pr" id="glStepNext" style="padding:11px 20px;font-size:14.5px">Tiếp: Thử thách Vận dụng (Bước 8) →</button>';

      } else {
        // BƯỚC 8: TRẮC NGHIỆM TƯƠNG TÁC TỪNG CÂU (GAMIFIED!)
        var qs = topic.applyQuiz;
        var qTotal = qs.length;
        if (ui.quizDone) {
          var rightCnt = qs.filter(function (q, i) { return ui.quizAns[i] === q.k; }).length;
          var score10 = Math.round((rightCnt * 100) / qTotal) / 10;
          var stars = score10 >= 9 ? "⭐⭐⭐" : (score10 >= 6 ? "⭐⭐" : "⭐");
          stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">🎯 Bước 8 / 8 · Hoàn thành bài học!</span><h3>Kết quả phần Vận dụng — Bài ' + topic.order + ': ' + esc(topic.title) + '</h3></div></div>'
            + '<div class="gl-celebrate" style="margin-top:0;padding:24px">'
            + '<div><div style="font-size:28px;margin-bottom:6px">' + stars + '</div>'
            + '<h4 style="font-size:20px">Tuyệt vời! Em đạt ' + score10 + '/10 điểm (' + rightCnt + '/' + qTotal + ' câu đúng)</h4>'
            + '<p style="margin-top:4px">Toàn bộ quá trình khám phá, số đo, giả thuyết và điểm vận dụng của em đã được tự động gửi về trang báo cáo của thầy/cô.</p></div>'
            + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
            + '<button type="button" class="gl-btn" id="glRetryQuiz">Làm lại quiz</button>'
            + '<button type="button" class="gl-btn" id="glPdfBtn2">' + IC.pdf + '<span>Tải Nhật kí PDF</span></button>'
            + (nextTopicObj ? '<button type="button" class="gl-btn pr" id="glGoNextTopic" style="padding:11px 18px;font-size:14.5px">Sang Bài ' + nextTopicObj.order + ': ' + esc(nextTopicObj.title) + ' →</button>'
              : '<button type="button" class="gl-btn pr" id="glGoPostBtn" style="padding:11px 18px;font-size:14.5px">Sang Chặng 3: Đánh giá cuối →</button>')
            + '</div></div>';
          footRight = '<button type="button" class="gl-btn soft-pr" id="glBackHome3">Về Bản đồ học tập</button>';
        } else {
          var qi = Math.min(qTotal - 1, Math.max(0, ui.quizIdx));
          var q = qs[qi];
          var chosen = ui.quizAns[qi];
          var answered = chosen != null;
          stageBody = '<div class="gl-step-head"><div><span class="gl-step-badge">🎯 Bước 8 / 8 · Thử thách Vận dụng</span><h3>Câu ' + (qi + 1) + ' / ' + qTotal + '</h3></div></div>'
            + '<div class="gl-q-prog"><div class="gl-q-bar"><i style="width:' + Math.round(((qi + (answered ? 1 : 0)) * 100) / qTotal) + '%"></i></div><b style="font-size:13px;color:#4527a0">' + (qi + 1) + '/' + qTotal + '</b></div>'
            + '<div class="gl-q-stage">'
            + '<div class="gl-q-title">' + mdInline(q.q) + '</div>'
            + '<div class="gl-atiles">' + q.o.map(function (opt, oi) {
              var cls = "gl-atile";
              if (answered) {
                if (oi === q.k) cls += " ok";
                else if (oi === chosen) cls += " bad";
              }
              return '<button type="button" class="' + cls + '" data-qopt="' + oi + '"' + (answered ? " disabled" : "") + '>'
                + '<span class="gl-ak">' + ["A", "B", "C", "D"][oi] + '</span><span>' + mdInline(opt) + '</span></button>';
            }).join("") + '</div>'
            + (answered
              ? '<div class="gl-q-fb ' + (chosen === q.k ? "ok" : "bad") + '"><b>' + (chosen === q.k ? "✅ Chính xác! " : "💡 Chưa đúng rồi — ") + '</b>' + mdInline(q.exp) + '</div>'
              : "")
            + '</div>';
          footRight = answered
            ? '<button type="button" class="gl-btn pr" id="glNextQuizBtn" style="padding:11px 20px;font-size:14.5px">' + (qi < qTotal - 1 ? "Câu tiếp theo →" : "Xem tổng kết bài học 🎉") + '</button>'
            : '<span style="font-size:13px;color:#64748b">Chạm vào 1 đáp án A, B, C hoặc D ở trên</span>';
        }
      }

      wrap.innerHTML = topFocusHtml
        + '<section class="gl-step-stage gl-anim-in" id="glStepStage">'
        + stageBody
        + '<div class="gl-step-foot"><div>' + footLeft + '</div><div class="gl-step-foot-r">' + footRight + '</div></div>'
        + '</section>';

      // Điều hướng chung
      wrap.querySelector("#glBackHome").onclick = function () { activeTab = "home"; render(); };
      var bh2 = wrap.querySelector("#glBackHome2"), bh3 = wrap.querySelector("#glBackHome3");
      if (bh2) bh2.onclick = function () { activeTab = "home"; render(); };
      if (bh3) bh3.onclick = function () { activeTab = "home"; render(); };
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

      // Dừng media cũ & khởi tạo Video (Bước 1) hoặc Geometry Lab (Bước 2, 3, 5)
      stopMedia();
      if (curStep === 1 && global.KHGeoLabVideo) {
        var vHost = wrap.querySelector("#glIntroVideoHost");
        if (vHost) videoPlayer = global.KHGeoLabVideo.create(vHost, topic.id, { onComplete: function () { logEvent("watch_intro_video", { topic: topic.id }); } });
      } else if (curStep === 2 || curStep === 3 || curStep === 5) {
        wireGeometryLab(wrap, topic, function () {
          if (curStep === 2) {
            var chk = wrap.querySelector("#glStep2Chk"), mc = (prog.measurements || []).length;
            if (chk) {
              chk.innerHTML = '<span class="gl-chk-pill' + (draggedInStep || mc > 0 ? " done" : "") + '">' + (draggedInStep || mc > 0 ? "✓" : "1.") + ' Kéo thử các đỉnh A, B, C, D</span>'
                + '<span class="gl-chk-pill' + (mc >= 2 ? " done" : "") + '">' + (mc >= 2 ? "✓" : "2.") + ' Lưu ít nhất 2 lần đo (' + mc + '/2)</span>'
                + '<span class="gl-chk-pill' + (journal.snapshot_data ? " done" : "") + '">' + (journal.snapshot_data ? "✓" : "3.") + ' Chụp 1 ảnh minh chứng</span>';
            }
          }
          if (curStep === 5) {
            var sg = wrap.querySelector("#glSlotGrid"), meas = prog.measurements || [];
            if (sg) {
              sg.innerHTML = [0, 1, 2].map(function (idx) {
                var m = meas[idx];
                if (!m) return '<div class="gl-slot"><b>Mẫu đo #' + (idx + 1) + '</b>Kéo đỉnh sang góc mới rồi bấm "Lưu lần đo này"</div>';
                return '<div class="gl-slot filled"><b>✓ Mẫu đo #' + (idx + 1) + '</b>Cạnh: ' + m.sides.AB + ', ' + m.sides.BC + '<br>Góc A=' + m.angles.A + '° · Σ=' + m.angles.sum + '°<br>AC=' + m.diagonals.AC + ', BD=' + m.diagonals.BD + '</div>';
              }).join("");
            }
            var sh = wrap.querySelector("#glSnapHost");
            if (sh && journal.snapshot_data) {
              sh.innerHTML = '<div class="gl-snap-box"><div style="font-size:12px;font-weight:700;margin-bottom:4px">📸 Ảnh minh chứng đã đính kèm ✓</div><img src="' + journal.snapshot_data + '" alt="Ảnh minh chứng"></div>';
            }
          }
        });
      }

      // Gắn tương tác Bước 3 (Chạm chọn thẻ phát hiện)
      if (curStep === 3) {
        function syncObsText() {
          var pickedTexts = act.obsCards.filter(function (c) { return ui.obsPicked[c.id]; }).map(function (c) { return c.text; });
          journal.observations = pickedTexts.join("; ");
          var ta = wrap.querySelector("#jObsExtra");
          if (ta) ta.value = journal.observations;
        }
        wrap.querySelectorAll("[data-obs]").forEach(function (btn) {
          btn.onclick = function () {
            var c = act.obsCards.find(function (x) { return x.id === btn.dataset.obs; });
            if (!c) return;
            if (c.ok) {
              ui.obsPicked[c.id] = !ui.obsPicked[c.id];
              syncObsText();
              logEvent("obs_card_pick", { card: c.id, ok: true });
            } else {
              ui.obsTrap[c.id] = true;
              logEvent("obs_card_trap", { card: c.id });
            }
            render();
          };
        });
        var extraTa = wrap.querySelector("#jObsExtra");
        if (extraTa) extraTa.oninput = function () { journal.observations = extraTa.value; };
      }

      // Gắn tương tác Bước 4 (Ghép mảnh Giả thuyết 1 chạm)
      if (curStep === 4) {
        var hypTa = wrap.querySelector("#jHyp"), prevHyp = wrap.querySelector("#glPrevHyp");
        function updHypPrev() {
          if (!prevHyp) return;
          prevHyp.innerHTML = journal.hypothesis ? mdInline(journal.hypothesis) : '<span style="color:#94a3b8">Chạm vào các thẻ màu tím phía trên để ghép nhanh giả thuyết…</span>';
          renderMath(prevHyp);
        }
        updHypPrev();
        if (hypTa) hypTa.oninput = function () { journal.hypothesis = hypTa.value; updHypPrev(); };
        wrap.querySelectorAll("[data-hblock]").forEach(function (b) {
          b.onclick = function () {
            var txt = act.hypBlocks[Number(b.dataset.hblock)] || "";
            if (!txt) return;
            if (journal.hypothesis.indexOf(txt) < 0) {
              journal.hypothesis = (journal.hypothesis ? journal.hypothesis.trim() + " " : "") + txt;
              if (hypTa) hypTa.value = journal.hypothesis;
              b.classList.add("used");
              updHypPrev();
            }
          };
        });
        var clrH = wrap.querySelector("#glClearHyp");
        if (clrH) clrH.onclick = function () { journal.hypothesis = ""; if (hypTa) hypTa.value = ""; wrap.querySelectorAll("[data-hblock]").forEach(function (x) { x.classList.remove("used"); }); updHypPrev(); };
      }

      // Gắn tương tác Bước 5 (Kiểm chứng)
      if (curStep === 5) {
        wrap.querySelectorAll("[data-vchip]").forEach(function (b) {
          b.onclick = function () {
            var lbl = b.dataset.vchip;
            ui.verMethods[lbl] = !ui.verMethods[lbl];
            b.classList.toggle("used", !!ui.verMethods[lbl]);
            journal.verification_method = Object.keys(ui.verMethods).filter(function (k) { return ui.verMethods[k]; }).join("; ");
          };
        });
        wrap.querySelectorAll("[data-verdict]").forEach(function (b) {
          b.onclick = function () {
            ui.verdict = b.dataset.verdict;
            wrap.querySelectorAll("[data-verdict]").forEach(function (x) { x.classList.toggle("on", x === b); });
            journal.survey_results = ui.verdict === "ok"
              ? "Đã kiểm chứng qua " + Math.max(1, (prog.measurements || []).length) + " cấu hình kéo thả khác nhau — giả thuyết luôn đúng."
              : "Phát hiện trường hợp kéo thả chưa khớp với giả thuyết ban đầu, cần điều chỉnh lại.";
            if (!journal.verification_method) journal.verification_method = "Kéo thả thay đổi hình dạng và đối chiếu số đo trực tiếp trên Geometry Lab.";
          };
        });
      }

      // Gắn tương tác Bước 6 (Sắp xếp bước chứng minh)
      if (curStep === 6) {
        function syncProofText() {
          if (ui.proofOrder.length) {
            journal.explanation = ui.proofOrder.map(function (idx, i) { return (i + 1) + ") " + act.proofSteps[idx]; }).join("\n");
          }
        }
        wrap.querySelectorAll("[data-pidx]").forEach(function (b) {
          b.onclick = function () {
            var origIdx = Number(b.dataset.pidx);
            var pos = ui.proofOrder.indexOf(origIdx);
            if (pos >= 0) ui.proofOrder.splice(pos, 1);
            else ui.proofOrder.push(origIdx);
            ui.proofChecked = false;
            syncProofText();
            render();
          };
        });
        var rp = wrap.querySelector("#glResetProof");
        if (rp) rp.onclick = function () { ui.proofOrder = []; ui.proofChecked = false; render(); };
        var cp = wrap.querySelector("#glCheckProof");
        if (cp) cp.onclick = function () {
          if (ui.proofOrder.length < act.proofSteps.length) {
            wrap.querySelector("#glProofMsg").innerHTML = '<span style="color:#d97706">Em hãy chạm chọn đủ cả ' + act.proofSteps.length + ' thẻ theo thứ tự 1 → ' + act.proofSteps.length + ' trước nhé!</span>';
            return;
          }
          ui.proofChecked = true;
          syncProofText();
          var allOk = ui.proofOrder.every(function (origIdx, pos) { return origIdx === pos; });
          render();
          var msg = root.querySelector("#glProofMsg");
          if (msg) {
            msg.innerHTML = allOk
              ? '<span style="color:#059669">✅ Chuẩn xác! Trình tự chứng minh hoàn hảo và đã lưu vào Nhật kí!</span>'
              : '<span style="color:#dc2626">💡 Có bước chưa đúng thứ tự (thẻ viền đỏ) — em bấm "Xếp lại" hoặc hỏi AI gợi ý nhé!</span>';
          }
        };
        var expTa = wrap.querySelector("#jExp");
        if (expTa) expTa.oninput = function () { journal.explanation = expTa.value; };
      }

      // Gắn tương tác Bước 7 (Điền từ khoá chốt Định lí + Cảm nhận + Rubric/PDF)
      if (curStep === 7) {
        var cl7 = act.cloze;
        function syncConclusion() {
          journal.conclusion = cl7.tpl.replace(/\{(\d+)\}/g, function (_, s) { return ui.clozeVals[Number(s)] || "…"; });
        }
        wrap.querySelectorAll("[data-blank]").forEach(function (b) {
          b.onclick = function () { ui.clozeActive = Number(b.dataset.blank); ui.clozeChecked = false; render(); };
        });
        wrap.querySelectorAll("[data-word]").forEach(function (b) {
          b.onclick = function () {
            ui.clozeVals[ui.clozeActive] = b.dataset.word;
            ui.clozeChecked = false;
            var nextEmpty = ui.clozeVals.findIndex(function (v) { return !v; });
            if (nextEmpty >= 0) ui.clozeActive = nextEmpty;
            syncConclusion();
            render();
          };
        });
        var cc = wrap.querySelector("#glCheckCloze");
        if (cc) cc.onclick = function () {
          ui.clozeChecked = true;
          syncConclusion();
          var allOk = cl7.answers.every(function (a, i) { return ui.clozeVals[i] === a; });
          render();
          var msg = root.querySelector("#glClozeMsg");
          if (msg) {
            msg.innerHTML = allOk
              ? '<span style="color:#059669">🏆 Chính xác tuyệt đối! Định lí đã được lưu vào Nhật kí của em!</span>'
              : '<span style="color:#dc2626">💡 Ô viền đỏ chưa khớp — em bấm vào ô đó rồi chọn lại từ khoá nhé!</span>';
          }
        };
        wrap.querySelectorAll("[data-mood]").forEach(function (b) {
          b.onclick = function () {
            ui.mood = b.dataset.mood;
            journal.difficulties = ui.mood;
            wrap.querySelectorAll("[data-mood]").forEach(function (x) { x.classList.toggle("on", x === b); });
          };
        });
        var pdf1 = wrap.querySelector("#glPdfBtn");
        if (pdf1) pdf1.onclick = exportJournalPdf;
        var evalBtn = wrap.querySelector("#glEvalRubricBtn");
        if (evalBtn) {
          evalBtn.onclick = async function () {
            evalBtn.disabled = true; evalBtn.textContent = "Đang chấm…";
            await persistJournal();
            var curApply = getAssess("apply", curTopicId);
            try {
              var r = await fetch("/api/geolab-ai", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "preliminary_rubric", journal: journal, measurementCount: (prog.measurements || []).length, maxAiLevel: prog.max_ai_level || 0, applyScore: curApply ? curApply.score : null }),
              });
              var rub = await r.json();
              await persistAssessment(curTopicId, "rubric", null, {}, rub);
              var outEl = wrap.querySelector("#glRubricOut");
              outEl.innerHTML = '<div style="margin-top:12px;border:1px solid #c7d2fe;background:#f5f7ff;border-radius:12px;padding:12px">'
                + '<div style="font-size:13.5px;font-weight:800;color:#312e81;margin-bottom:4px">Đánh giá sơ bộ Rubric 8 tiêu chí (Giáo viên sẽ xác nhận chính thức)</div>'
                + '<div style="overflow:auto"><table class="gl-rubric-tbl"><thead><tr><th>Tiêu chí</th><th>Mức</th><th>Nhận xét sơ bộ</th></tr></thead><tbody>'
                + DATA.RUBRIC.map(function (c, i) {
                  var lv = rub.scores[c.id] || 1;
                  return '<tr><td><b>TC' + (i + 1) + '.</b> ' + esc(c.name) + '</td><td><span class="gl-rlvl l' + lv + '">' + lv + '</span></td><td>' + esc(rub.notes[c.id] || "") + '</td></tr>';
                }).join("") + '</tbody></table></div></div>';
            } catch (ex) { alert("Lỗi đánh giá sơ bộ: " + ex.message); }
            evalBtn.textContent = "Chấm sơ bộ Rubric"; evalBtn.disabled = false;
          };
        }
      }

      // Gắn tương tác Bước 8 (Trắc nghiệm từng câu)
      if (curStep === 8) {
        var qs8 = topic.applyQuiz;
        wrap.querySelectorAll("[data-qopt]").forEach(function (b) {
          b.onclick = function () {
            ui.quizAns[ui.quizIdx] = Number(b.dataset.qopt);
            render();
          };
        });
        var nqb = wrap.querySelector("#glNextQuizBtn");
        if (nqb) {
          nqb.onclick = async function () {
            if (ui.quizIdx < qs8.length - 1) {
              ui.quizIdx++;
              render();
            } else {
              ui.quizDone = true;
              var right = qs8.filter(function (q, i) { return ui.quizAns[i] === q.k; }).length;
              var sc = Math.round((right * 100) / qs8.length) / 10;
              markStepDone(8);
              persistProgress();
              await persistAssessment(curTopicId, "apply", sc, ui.quizAns, null);
              render();
            }
          };
        }
        var rq = wrap.querySelector("#glRetryQuiz");
        if (rq) rq.onclick = function () { ui.quizIdx = 0; ui.quizAns = {}; ui.quizDone = false; render(); };
        var pdf2 = wrap.querySelector("#glPdfBtn2");
        if (pdf2) pdf2.onclick = exportJournalPdf;
        var gnt = wrap.querySelector("#glGoNextTopic"), gpt = wrap.querySelector("#glGoPostBtn");
        if (gnt) gnt.onclick = function () { openLesson(nextTopicObj.id, 1); };
        if (gpt) gpt.onclick = function () { activeTab = "posttest"; render(); };
      }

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
          + '<button type="button" class="gl-btn" id="glAssessBack">← Về Bản đồ học tập</button>'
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

      wrap.querySelectorAll("[data-asub]").forEach(function (b) { b.onclick = function () { activeTab = b.dataset.asub; render(); }; });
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
          alert("Chúc mừng em hoàn thành: " + sc + "/10 (" + right + "/" + items.length + " câu đúng)! Kết quả đã gửi về trang báo cáo của thầy/cô.");
          activeTab = "home";
          render();
        };
      });
      renderMath(wrap);
    }

    // NGĂN KÉO TRỢ LÝ AI TRƯỢT BÊN PHẢI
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
    function closeAiDrawer() { aiDrawerOpen = false; var ov = document.getElementById("glAiDrawerOv"); if (ov) ov.hidden = true; }
    function openAiDrawer(lv) { if (lv) curAiLevel = Math.min(5, Math.max(1, lv)); aiDrawerOpen = true; renderAiDrawer(); }

    function renderAiDrawer() {
      var ov = ensureAiDrawer();
      ov.hidden = !aiDrawerOpen;
      if (!aiDrawerOpen) return;
      var topic = getTopic(curTopicId);
      var logs = (state.ai_logs || []).filter(function (l) { return l.topic_id === curTopicId; });

      ov.innerHTML = '<div class="gl-ai-panel gl-anim-in">'
        + '<div class="gl-card-h"><h3>' + IC.spark + 'Trợ lý AI gợi mở</h3><button type="button" class="gl-btn sm" id="glCloseAi">Đóng ✕</button></div>'
        + '<p class="gl-ai-head-sub">Bài ' + topic.order + ': ' + esc(topic.title) + ' · Bước ' + curStep + '/8 — AI gợi mở từng bước</p>'
        + '<div class="gl-ai-modes">'
        + [1, 2, 3, 4, 5].map(function (lv) {
          return '<button type="button" class="gl-ai-m' + (lv === curAiLevel ? " on" : "") + '" data-ailvl="' + lv + '">Mức ' + lv + '</button>';
        }).join("") + '</div>'
        + '<div class="gl-ai-desc" id="glAiDesc"><b>' + esc(DATA.SCAFFOLD_MODES[curAiLevel].name) + ':</b> ' + esc(DATA.SCAFFOLD_MODES[curAiLevel].desc) + '</div>'
        + '<div class="gl-ai-feed" id="glAiFeed">'
        + (!logs.length
          ? '<div class="gl-msg ai"><div class="gl-msg-h"><span>Trợ lý AI-GeoLab</span><span>Sẵn sàng</span></div>Em đang làm <b>Bước ' + curStep + ' (' + DATA.BRUNER_STEPS[curStep - 1].name + ')</b>. Bấm 1 câu gợi ý bên dưới hoặc hỏi AI nhé!</div>'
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
        + '<form class="gl-ai-form" id="glAiForm"><textarea class="gl-ai-in" id="glAiIn" placeholder="Gõ câu hỏi của em…" rows="2"></textarea><button type="submit" class="gl-btn pr" id="glAiSend">' + IC.send + '<span>Gửi</span></button></form>'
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
        btn.disabled = true; if (sp) sp.textContent = "Đang gợi ý…";
        try { await askAi(txt); renderAiDrawer(); }
        catch (ex) { alert("Không kết nối được AI: " + ex.message); btn.disabled = false; if (sp) sp.textContent = "Gửi"; }
      }
      ov.querySelector("#glAiForm").onsubmit = function (e) { e.preventDefault(); var inp = ov.querySelector("#glAiIn"), txt = inp.value.trim(); inp.value = ""; sendAi(txt); };
      ov.querySelectorAll("[data-qprompt]").forEach(function (b) { b.onclick = function () { sendAi(b.dataset.qprompt); }; });
    }

    function render() {
      root.innerHTML = renderTopBar() + '<div id="glBody"></div>';
      root.querySelectorAll("[data-nav]").forEach(function (b) {
        b.onclick = function () { closeAiDrawer(); activeTab = b.dataset.nav; render(); };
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
            progress: remote.progress || {}, journals: remote.journals || {},
            assessments: remote.assessments || [], ai_logs: remote.ai_logs || [],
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
