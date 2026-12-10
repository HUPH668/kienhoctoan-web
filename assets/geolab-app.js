/* AI-GeoLab Studio Controller v2 — Giao diện hiện đại, tối giản, dễ hiểu & dễ sử dụng.
   Tích hợp đầy đủ 6 phân hệ: Geometry Lab, AI Discovery, Learning Path (9 bài × 8 bước Bruner),
   Discovery Journal (LaTeX + thanh chèn ký hiệu 1 chạm + ảnh + lịch sử giả thuyết + xuất PDF),
   Assessment (Pre/Post + Rubric 8×4) và Teacher Analytics. */
(function (global) {
  "use strict";

  var SB_URL = (global.KHT_CONFIG && global.KHT_CONFIG.SUPABASE_URL) || "https://zzsmzgapalhlnynkxidk.supabase.co";
  var SB_KEY = (global.KHT_CONFIG && global.KHT_CONFIG.SUPABASE_KEY) || "sb_publishable_6lESbRO15TZ3Ew3H5QiV8g_8NGzjDEc";
  var LOCAL_KEY = "kht_geolab_local_v1";

  var KATEX_MACROS = {
    "\\hoac": "\\left[\\begin{aligned}#1\\end{aligned}\\right.",
    "\\heva": "\\left\\{\\begin{aligned}#1\\end{aligned}\\right.",
    "\\vv": "\\overrightarrow{#1}",
    "\\vec": "\\overrightarrow{#1}",
    "\\R": "\\mathbb{R}",
  };

  var IC = {
    lab: '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="5,18 9,6 20,6 16,18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9" cy="6" r="1.5" fill="currentColor"/><circle cx="20" cy="6" r="1.5" fill="currentColor"/><circle cx="16" cy="18" r="1.5" fill="currentColor"/><circle cx="5" cy="18" r="1.5" fill="currentColor"/></svg>',
    assess: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3L20 6M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    teacher: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19h16M7 15v-4M12 15V7M17 15v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.5l-1.9-5.4L5 10.2l5.1-1.9L12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 7h8M8 11h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5V4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 4v5h7V4M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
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

  function getStudentSess() {
    try {
      var raw = localStorage.getItem("kt_stu");
      var s = raw ? JSON.parse(raw) : null;
      return s && s.token ? s : null;
    } catch (e) { return null; }
  }

  function hasTeacherSess() {
    try {
      var raw = localStorage.getItem("kt_teacher_sess");
      var s = raw ? JSON.parse(raw) : null;
      return !!(s && s.access_token);
    } catch (e) { return false; }
  }

  async function sbRpc(fn, args) {
    var r = await fetch(SB_URL + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(args || {}),
    });
    if (!r.ok) throw new Error("RPC " + fn + " " + r.status);
    return r.json();
  }

  function loadLocal() {
    try {
      var d = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
      if (d && typeof d === "object") return d;
    } catch (e) { }
    return { consent: { anon_code: "KHACH", consented: false }, progress: {}, journals: {}, assessments: [], ai_logs: [] };
  }

  function saveLocal(store) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(store)); } catch (e) { }
  }

  function mount(root) {
    var DATA = global.KHGeoLabData;
    var ENGINE = global.KHGeoLabEngine;
    if (!DATA || !ENGINE) {
      root.innerHTML = '<div class="gl-card">Không tải được mô-đun AI-GeoLab. Vui lòng tải lại trang.</div>';
      return;
    }

    var stu = getStudentSess();
    var state = loadLocal();
    var activeTab = "lab";        // lab | assess | teacher
    var drawerTab = "journal";    // journal | meas | quiz
    var assessSubTab = "pretest"; // pretest | posttest | rubric
    var curTopicId = "t4";        // Mặc định Hình bình hành
    var curStep = 1;
    var curAiLevel = 1;
    var engine = null;
    var lastMeas = null;
    var lastFocusedTaId = "jCon";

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
    function countJournalFilled(j) {
      return ["observations", "hypothesis", "verification_method", "survey_results", "explanation", "conclusion", "difficulties"]
        .filter(function (k) { return String(j[k] || "").trim().length > 0; }).length;
    }

    function logEvent(type, payload) {
      if (!stu) return;
      sbRpc("geolab_log_event", {
        p_token: stu.token, p_topic_id: curTopicId, p_step_no: curStep, p_event_type: type, p_payload: payload || {},
      }).catch(function () { });
    }

    function persistProgress() {
      saveLocal(state);
      if (!stu) return;
      var p = getProg(curTopicId);
      sbRpc("geolab_save_progress", {
        p_token: stu.token, p_topic_id: curTopicId, p_current_step: p.current_step,
        p_completed_steps: p.completed_steps || [], p_van_hiele: p.van_hiele_reached || getTopic(curTopicId).vanHiele,
        p_max_ai_level: p.max_ai_level || 0, p_ai_requests: p.ai_requests || 0,
        p_independent: !!p.independent_complete, p_canvas_state: p.canvas_state, p_measurements: p.measurements || [],
      }).catch(function () { });
    }

    async function persistJournal() {
      var j = getJournal(curTopicId);
      var prev = j.hypothesis_history || [];
      var lastH = prev.length ? prev[prev.length - 1].text : "";
      if (j.hypothesis.trim() && j.hypothesis.trim() !== lastH) {
        prev.push({ at: new Date().toISOString(), text: j.hypothesis.trim() });
        j.hypothesis_history = prev.slice(-25);
      }
      saveLocal(state);
      if (!stu) return { ok: true, local: true };
      return sbRpc("geolab_save_journal", {
        p_token: stu.token, p_topic_id: curTopicId,
        p_observations: j.observations, p_hypothesis: j.hypothesis,
        p_verification: j.verification_method, p_survey_results: j.survey_results,
        p_conclusion: j.conclusion, p_explanation: j.explanation,
        p_difficulties: j.difficulties, p_ai_level_used: j.ai_level_used || 0,
        p_snapshot: j.snapshot_data || null,
      });
    }

    async function persistAssessment(topicId, kind, score, answers, rubricAi) {
      var idx = (state.assessments || []).findIndex(function (a) { return a.topic_id === topicId && a.kind === kind; });
      var rec = { topic_id: topicId, kind: kind, score: score, answers: answers || {}, rubric_ai: rubricAi || null, updated_at: new Date().toISOString() };
      if (idx >= 0) state.assessments[idx] = Object.assign({}, state.assessments[idx], rec);
      else state.assessments.push(rec);
      saveLocal(state);
      if (!stu) return;
      await sbRpc("geolab_save_assessment", {
        p_token: stu.token, p_topic_id: topicId, p_kind: kind, p_score: score, p_answers: answers || {}, p_rubric_ai: rubricAi || null,
      }).catch(function () { });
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
        + '<div class="meta">Chủ đề ' + topic.order + ': <b>' + esc(topic.title) + '</b> · ' + esc(DATA.VAN_HIELE[topic.vanHiele].name) + ' · Mã học sinh: <b>' + esc((state.consent && state.consent.anon_code) || "KHACH") + '</b> · Mức hỗ trợ AI cao nhất: <b>Mức ' + (p.max_ai_level || 0) + '/5</b> · Ngày xuất: ' + new Date().toLocaleDateString("vi-VN") + '</div>'
        + (j.snapshot_data ? '<h2>Sản phẩm hình học động</h2><img src="' + j.snapshot_data + '" alt="Sản phẩm khám phá">' : "")
        + (measRows ? '<h2>Bảng số đo thực nghiệm (' + p.measurements.length + ' lần)</h2><table><thead><tr><th>#</th><th>Hình</th><th>Độ dài cạnh</th><th>Số đo góc</th><th>Đường chéo</th></tr></thead><tbody>' + measRows + '</tbody></table>' : "")
        + '<h2>Nội dung Nhật kí khám phá của học sinh</h2>'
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
      if (stu) {
        sbRpc("geolab_log_ai", {
          p_token: stu.token, p_topic_id: curTopicId, p_step_no: curStep,
          p_level: data.scaffoldingLevel, p_mode: logEntry.mode,
          p_prompt: logEntry.student_prompt, p_reply: data.reply,
          p_provider: logEntry.provider, p_misconception: logEntry.misconception_detected,
          p_flags: data.guardrailFlags || [],
        }).catch(function () { });
      }
      return data;
    }

    function renderTopStatus() {
      var doneTopics = DATA.TOPICS.filter(function (t) { return (getProg(t.id).completed_steps || []).length >= 8; }).length;
      var anon = (state.consent && state.consent.anon_code) || (stu ? "Đang đồng bộ…" : "Khách");
      var consentHtml = "";
      if (stu && state.consent && !state.consent.consented) {
        consentHtml = '<div class="gl-consent">'
          + '<div><b>Đồng ý tham gia nghiên cứu ẩn danh:</b> Mã nghiên cứu của em là <code>' + esc(anon) + '</code>. Dữ liệu chỉ dùng nghiên cứu giáo dục, không chia sẻ họ tên và không dùng huấn luyện AI.</div>'
          + '<button type="button" class="gl-btn ok sm" id="glConsentBtn">Đồng ý tham gia</button></div>';
      }
      return consentHtml + '<div class="gl-status-bar">'
        + '<div class="gl-tabs" role="tablist">'
        + '<button type="button" class="gl-tab' + (activeTab === "lab" ? " on" : "") + '" data-tab="lab">' + IC.lab + '<span>Phòng khám phá</span></button>'
        + '<button type="button" class="gl-tab' + (activeTab === "assess" ? " on" : "") + '" data-tab="assess">' + IC.assess + '<span>Kiểm tra &amp; Rubric</span></button>'
        + '<button type="button" class="gl-tab' + (activeTab === "teacher" ? " on" : "") + '" data-tab="teacher">' + IC.teacher + '<span>Góc Giáo viên' + (hasTeacherSess() ? " ✓" : "") + '</span></button>'
        + '</div>'
        + '<div class="gl-status-r">'
        + '<span class="gl-pill">Tiến độ: ' + doneTopics + '/9 bài</span>'
        + (stu
          ? '<span class="gl-pill ok">' + esc(stu.name || stu.code) + ' · ' + esc(anon) + '</span>'
          : '<a class="gl-pill soft" href="/?dn=1" style="text-decoration:none" title="Đăng nhập để đồng bộ kết quả vào tài khoản học sinh">Chế độ khách · Đăng nhập ↗</a>')
        + '</div></div>';
    }

    function renderLabView(wrap) {
      var topic = getTopic(curTopicId);
      var prog = getProg(curTopicId);
      var journal = getJournal(curTopicId);
      var vh = DATA.VAN_HIELE[topic.vanHiele];
      var stepObj = DATA.BRUNER_STEPS[curStep - 1];
      var doneSet = new Set(prog.completed_steps || []);
      var filledJ = countJournalFilled(journal);
      var measCount = (prog.measurements || []).length;
      var applyRec = (state.assessments || []).find(function (a) { return a.topic_id === curTopicId && a.kind === "apply"; });

      // Cột trái: Lộ trình 9 bài thân thiện
      var pathHtml = '<aside class="gl-card gl-path">'
        + '<div class="gl-card-h"><h2>' + IC.book + 'Lộ trình 9 bài học</h2></div>'
        + '<p class="gl-path-sub">Chọn một bài để khám phá theo 8 bước</p>'
        + '<ul class="gl-topic-list">'
        + DATA.TOPICS.map(function (t) {
          var tp = getProg(t.id);
          var nDone = (tp.completed_steps || []).length;
          var isDone = nDone >= 8;
          var tv = DATA.VAN_HIELE[t.vanHiele];
          var vhShort = ["", "Nhận biết", "Phân tích", "Suy luận"][t.vanHiele];
          return '<li><button type="button" class="gl-topic-btn' + (t.id === curTopicId ? " on" : "") + (isDone ? " done" : "") + '" data-topic="' + t.id + '">'
            + '<span class="gl-tnum">' + (isDone ? "✓" : t.order) + '</span>'
            + '<span class="gl-tbody">'
            + '<span class="gl-topic-title">' + esc(t.title) + '</span>'
            + '<span class="gl-topic-bar"><i style="width:' + Math.round((nDone * 100) / 8) + '%"></i></span>'
            + '<span class="gl-topic-meta"><span>' + nDone + '/8 bước</span><span class="gl-vh-dot" style="color:' + tv.color + '"><i style="background:' + tv.color + '"></i>' + vhShort + '</span></span>'
            + '</span></button></li>';
        }).join("") + '</ul></aside>';

      // Thanh 8 bước tinh gọn
      var stepperHtml = '<div class="gl-stepper" role="tablist" aria-label="8 bước khám phá">'
        + DATA.BRUNER_STEPS.map(function (s) {
          var done = doneSet.has(s.no);
          var cls = (s.no === curStep ? " on" : "") + (done ? " done" : "");
          return '<button type="button" class="gl-st' + cls + '" data-step="' + s.no + '" title="Bước ' + s.no + ': ' + esc(s.name) + '"><b>' + (done ? "✓" : s.no) + '</b><span>' + s.short + '</span></button>';
        }).join("") + '</div>';

      // Thẻ nhiệm vụ bước hiện tại (ngắn gọn, đi thẳng vào việc cần làm)
      var taskHtml = '<div class="gl-mission" id="glTaskBox">'
        + '<div class="gl-mission-top">'
        + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">'
        + '<h3>Bài ' + topic.order + ': ' + esc(topic.title) + ' · Bước ' + curStep + ' (' + stepObj.name + ')</h3>'
        + '<span class="gl-pill vh" style="background:' + vh.color + '">' + vh.name + '</span>'
        + '</div>'
        + '<div class="gl-mission-act">'
        + '<button type="button" class="gl-btn sm' + (doneSet.has(curStep) ? " soft-ok" : " pr") + '" id="glDoneStepBtn">' + (doneSet.has(curStep) ? "✓ Đã xong bước " + curStep : "✓ Xong bước này") + '</button>'
        + (curStep < 8 ? '<button type="button" class="gl-btn sm" id="glNextStepBtn">Bước tiếp →</button>' : "")
        + '</div></div>'
        + '<p class="gl-mission-guide"><b>Việc em cần làm:</b> ' + mdInline(topic.stepGuides[curStep]) + '</p>'
        + '<details class="gl-mission-more"><summary>Xem tình huống xuất phát &amp; mục tiêu bài học</summary>'
        + '<div class="gl-mission-more-body">'
        + '<p><b>Tình huống thực tế:</b> ' + mdInline(topic.situation) + '</p>'
        + '<p><b>Mục tiêu cần đạt:</b></p><ul>' + topic.objectives.map(function (o) { return "<li>" + mdInline(o) + "</li>"; }).join("") + '</ul>'
        + '<p><b>Kiến thức nền:</b> ' + mdInline(topic.prerequisites) + '</p>'
        + '<p style="margin-bottom:0"><b>Sản phẩm cần hoàn thành:</b> ' + mdInline(topic.productReq) + '</p>'
        + '</div></details>'
        + '</div>';

      // Phòng thí nghiệm hình học động — Toolbar 2 hàng sạch sẽ
      var presetOpts = Object.keys(ENGINE.PRESETS).map(function (k) {
        return '<option value="' + k + '"' + (k === topic.preset ? " selected" : "") + '>' + ENGINE.PRESETS[k].name + '</option>';
      }).join("");

      var labHtml = '<div class="gl-card">'
        + '<div class="gl-lab-bar">'
        + '<div class="gl-lab-bar-l">'
        + '<select class="gl-sel" id="glPresetSel" aria-label="Chọn loại tứ giác">' + presetOpts + '</select>'
        + '<div class="gl-seg" role="group" aria-label="Công cụ vẽ">'
        + '<button type="button" class="gl-seg-b on" data-tool="move">Kéo đỉnh</button>'
        + '<button type="button" class="gl-seg-b" data-tool="point">+ Điểm</button>'
        + '<button type="button" class="gl-seg-b" data-tool="segment">Đoạn thẳng</button>'
        + '<button type="button" class="gl-seg-b" data-tool="line">Đường thẳng</button>'
        + '</div></div>'
        + '<div class="gl-lab-bar-r">'
        + '<button type="button" class="gl-btn sm soft-ok" id="glRecMeas">' + IC.plus + '<span>Ghi số đo</span></button>'
        + '<button type="button" class="gl-btn sm soft-pr" id="glSnapBtn">' + IC.cam + '<span>Chụp hình</span></button>'
        + '<button type="button" class="gl-btn sm" id="glSaveLab">' + IC.save + '<span>Lưu</span></button>'
        + '<button type="button" class="gl-btn sm ghost" id="glResetLab" title="Đưa hình về vị trí ban đầu">' + IC.reset + '<span>Đặt lại</span></button>'
        + '</div></div>'
        + '<div class="gl-toggles" role="group" aria-label="Hiển thị trên hình">'
        + '<span class="gl-toggles-lb">Hiển thị:</span>'
        + '<button type="button" class="gl-chip-t" data-show="lengths">Độ dài cạnh</button>'
        + '<button type="button" class="gl-chip-t" data-show="angles">Số đo góc</button>'
        + '<button type="button" class="gl-chip-t" data-show="diag">Đường chéo</button>'
        + '<button type="button" class="gl-chip-t" data-show="center">Tâm O</button>'
        + '<button type="button" class="gl-chip-t" data-show="ticks">Dấu =</button>'
        + '<button type="button" class="gl-chip-t" data-show="rels">// &amp; ⊥</button>'
        + '<button type="button" class="gl-chip-t" data-show="grid">Lưới</button>'
        + '</div>'
        + '<div class="gl-canvas-wrap">'
        + '<canvas class="gl-canvas" id="glCanvas" aria-label="Phòng thí nghiệm hình học động AI-GeoLab"></canvas>'
        + '<div class="gl-canvas-tip" id="glPresetHint">' + esc(ENGINE.PRESETS[topic.preset].desc) + ' · Kéo các đỉnh A, B, C, D để thử nghiệm</div>'
        + '</div>'
        + '<div class="gl-meas-strip" id="glLiveMeas"></div>'
        + '</div>';

      // Ngăn Tab gọn gàng dưới Canvas (Nhật kí | Bảng số đo | Bài tập vận dụng)
      var journalPanelHtml = '<div id="glPaneJournal"' + (drawerTab !== "journal" ? " hidden" : "") + '>'
        + '<div class="gl-jbar">'
        + '<div style="font-size:13px;color:#475569">Ghi lại quá trình tự khám phá của em — AI không bao giờ tự sửa hay ghi đè nội dung em viết.</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
        + '<button type="button" class="gl-btn sm pr" id="glSaveJBtn">' + IC.save + '<span>Lưu Nhật kí</span></button>'
        + '<button type="button" class="gl-btn sm soft-ok" id="glEvalRubricBtn">Chấm sơ bộ Rubric</button>'
        + '<button type="button" class="gl-btn sm" id="glPdfBtn">' + IC.pdf + '<span>Xuất PDF</span></button>'
        + '</div></div>'
        + '<div class="gl-jsec-title">Phần 1 · Quan sát, giả thuyết &amp; kiểm chứng</div>'
        + '<div class="gl-jgrid">'
        + '<div class="gl-jf"><label for="jObs">1. Điều em quan sát được (Bước 2–3)</label><textarea id="jObs" placeholder="VD: Khi kéo đỉnh, cạnh AB luôn bằng CD và hai góc đối bằng nhau…">' + esc(journal.observations) + '</textarea></div>'
        + '<div class="gl-jf"><label for="jHyp">2. Giả thuyết của em (Bước 4)</label><textarea id="jHyp" placeholder="VD: Em dự đoán hai đường chéo cắt nhau tại trung điểm mỗi đường…">' + esc(journal.hypothesis) + '</textarea></div>'
        + '<div class="gl-jf"><label for="jVer">3. Cách em kiểm chứng (Bước 5)</label><textarea id="jVer" placeholder="VD: Em kéo hình qua 3 góc khác nhau rồi bấm Ghi số đo để đối chiếu…">' + esc(journal.verification_method) + '</textarea></div>'
        + '<div class="gl-jf"><label for="jRes">4. Kết quả khảo sát</label><textarea id="jRes" placeholder="VD: Ở cả 3 vị trí kéo thả đều thấy OA = OC và OB = OD…">' + esc(journal.survey_results) + '</textarea></div>'
        + '</div>'
        + '<div class="gl-jsec-title">Phần 2 · Giải thích &amp; Kết luận (hỗ trợ công thức Toán)</div>'
        + '<div class="gl-math-bar"><span>Chèn nhanh ký hiệu:</span>'
        + MATH_CHIPS.map(function (c) {
          return '<button type="button" class="gl-mchip" data-insert="' + esc(c[1]) + '">' + esc(c[0]) + '</button>';
        }).join("") + '</div>'
        + '<div class="gl-jgrid">'
        + '<div class="gl-jf full"><label for="jExp">5. Lập luận giải thích / Chứng minh (Bước 6)</label><textarea id="jExp" placeholder="Giải thích vì sao tính chất luôn đúng bằng định nghĩa, góc so le trong hoặc tam giác bằng nhau…">' + esc(journal.explanation) + '</textarea></div>'
        + '<div class="gl-jf"><label for="jCon">6. Kết luận khái quát hóa (Bước 7)</label><textarea id="jCon" placeholder="Phát biểu định lí hoặc dấu hiệu nhận biết bằng lời của em…">' + esc(journal.conclusion) + '</textarea></div>'
        + '<div class="gl-jf"><label for="jDif">7. Khó khăn gặp phải (nếu có)</label><textarea id="jDif" placeholder="Ghi lại chỗ em còn băn khoăn để thầy hỗ trợ thêm…">' + esc(journal.difficulties) + '</textarea></div>'
        + '</div>'
        + '<div class="gl-katex-prev" id="glLatexPrev"><b>Xem trước công thức (Kết luận &amp; Lập luận):</b> <span id="glLatexBody"></span></div>'
        + '<div id="glSnapHost"></div>'
        + '<div id="glHistHost"></div>'
        + '<div id="glRubricOut"></div>'
        + '</div>';

      var measPanelHtml = '<div id="glPaneMeas"' + (drawerTab !== "meas" ? " hidden" : "") + '><div id="glMeasLog"></div></div>';

      var quizPanelHtml = '<div id="glPaneQuiz"' + (drawerTab !== "quiz" ? " hidden" : "") + '>'
        + '<div class="gl-card-h"><h3>Bài tập vận dụng — Bước 8 (' + topic.applyQuiz.length + ' câu)</h3>'
        + '<span class="gl-pill' + (applyRec && applyRec.score != null ? " ok" : "") + '" id="glApplyScorePill">' + (applyRec && applyRec.score != null ? "Điểm: " + applyRec.score + "/10" : "Chưa nộp") + '</span></div>'
        + '<div id="glApplyList">' + topic.applyQuiz.map(function (q, qi) {
          return '<div class="gl-qitem" data-qi="' + qi + '"><div style="font-size:14px;font-weight:700;color:#0f172a">Câu ' + (qi + 1) + '. ' + mdInline(q.q) + '</div>'
            + '<div class="gl-qopts">' + q.o.map(function (opt, oi) {
              return '<label class="gl-qopt"><input type="radio" name="glAq' + qi + '" value="' + oi + '"><span>' + ["A", "B", "C", "D"][oi] + '. ' + mdInline(opt) + '</span></label>';
            }).join("") + '</div><div class="gl-qexp" style="font-size:13px;color:#047857;margin-top:7px;display:none"></div></div>';
        }).join("") + '</div>'
        + '<button type="button" class="gl-btn pr" id="glSubmitApply">Chấm điểm phần Vận dụng</button>'
        + '</div>';

      var drawerHtml = '<section class="gl-drawer" id="glDrawer">'
        + '<div class="gl-drawer-tabs" role="tablist">'
        + '<button type="button" class="gl-dtab' + (drawerTab === "journal" ? " on" : "") + '" data-dtab="journal">Nhật kí khám phá <em id="glJCount">' + filledJ + '/7</em></button>'
        + '<button type="button" class="gl-dtab' + (drawerTab === "meas" ? " on" : "") + '" data-dtab="meas">Bảng số đo <em id="glMCount">' + measCount + '</em></button>'
        + '<button type="button" class="gl-dtab' + (drawerTab === "quiz" ? " on" : "") + '" data-dtab="quiz">Bài tập vận dụng <em>' + topic.applyQuiz.length + ' câu</em></button>'
        + '</div>'
        + '<div class="gl-drawer-body">' + journalPanelHtml + measPanelHtml + quizPanelHtml + '</div>'
        + '</section>';

      // Cột phải: Trợ lý AI gợi mở thân thiện
      var aiHtml = '<aside class="gl-card gl-ai">'
        + '<div class="gl-card-h"><h3>' + IC.spark + 'Trợ lý AI gợi mở</h3><span class="gl-pill" id="glAiUsedPill">M' + (prog.max_ai_level || 0) + ' · ' + (prog.ai_requests || 0) + ' lượt</span></div>'
        + '<p class="gl-ai-head-sub">Chọn mức hỗ trợ vừa đủ — AI chỉ gợi mở, không giải thay em</p>'
        + '<div class="gl-ai-modes" role="group" aria-label="Chọn mức gợi ý M1 đến M5">'
        + [1, 2, 3, 4, 5].map(function (lv) {
          return '<button type="button" class="gl-ai-m' + (lv === curAiLevel ? " on" : "") + '" data-ailvl="' + lv + '" title="' + esc(DATA.SCAFFOLD_MODES[lv].name) + '">Mức ' + lv + '</button>';
        }).join("") + '</div>'
        + '<div class="gl-ai-desc" id="glAiDesc"><b>' + esc(DATA.SCAFFOLD_MODES[curAiLevel].name) + ':</b> ' + esc(DATA.SCAFFOLD_MODES[curAiLevel].desc) + '</div>'
        + '<div class="gl-ai-feed" id="glAiFeed"></div>'
        + '<div class="gl-ai-quick">' + topic.quickPrompts.map(function (qp) {
          return '<button type="button" class="gl-ai-q" data-qprompt="' + esc(qp) + '">↳ ' + esc(qp) + '</button>';
        }).join("") + '</div>'
        + '<form class="gl-ai-form" id="glAiForm"><textarea class="gl-ai-in" id="glAiIn" placeholder="Hỏi AI hoặc nêu dự đoán của em…" rows="2"></textarea><button type="submit" class="gl-btn pr" id="glAiSend">' + IC.send + '<span>Gửi</span></button></form>'
        + '</aside>';

      wrap.innerHTML = '<div class="gl-workspace">'
        + pathHtml
        + '<div class="gl-center">' + stepperHtml + taskHtml + labHtml + drawerHtml + '</div>'
        + aiHtml
        + '</div>';

      // Khởi tạo Geometry Lab Engine
      if (engine) { engine.destroy(); engine = null; }
      var canvas = wrap.querySelector("#glCanvas");
      var liveMeasEl = wrap.querySelector("#glLiveMeas");

      function updateLiveMeas(m) {
        lastMeas = m;
        liveMeasEl.innerHTML = '<div class="gl-meas-chip"><b>Độ dài cạnh</b><span>AB = ' + m.sides.AB + ' · BC = ' + m.sides.BC + '<br>CD = ' + m.sides.CD + ' · DA = ' + m.sides.DA + '</span></div>'
          + '<div class="gl-meas-chip"><b>Số đo 4 góc</b><span>A = ' + m.angles.A + '° · B = ' + m.angles.B + '°<br>C = ' + m.angles.C + '° · D = ' + m.angles.D + '°</span></div>'
          + '<div class="gl-meas-chip sum"><b>Tổng 4 góc</b><span>' + m.angles.sum + '°</span></div>'
          + '<div class="gl-meas-chip"><b>Đường chéo &amp; O</b><span>AC = ' + m.diagonals.AC + ' · BD = ' + m.diagonals.BD + (m.diagonals.angleO != null ? '<br>∠O = ' + m.diagonals.angleO + '° · OA = ' + m.diagonals.OA + ', OC = ' + m.diagonals.OC : "") + '</span></div>';
      }

      engine = ENGINE.create(canvas, {
        preset: topic.preset, show: topic.defaultShow, onChange: updateLiveMeas, onEvent: logEvent,
      });
      if (prog.canvas_state) engine.importState(prog.canvas_state);

      function syncShowButtons() {
        var sh = engine.getShow();
        wrap.querySelectorAll("[data-show]").forEach(function (b) {
          b.classList.toggle("on", !!sh[b.dataset.show]);
        });
      }
      syncShowButtons();

      function drawMeasLog() {
        var list = prog.measurements || [];
        var el = wrap.querySelector("#glMeasLog");
        var cntEl = wrap.querySelector("#glMCount");
        if (cntEl) cntEl.textContent = list.length;
        if (!list.length) {
          el.innerHTML = '<div style="padding:18px;text-align:center;font-size:13.5px;color:#64748b;background:#f8faff;border:1px dashed #cbd5e1;border-radius:12px">Chưa có bản ghi số đo nào. Em hãy kéo đỉnh sang vị trí khác rồi bấm nút <b>+ Ghi số đo</b> phía trên hình để so sánh nhiều cấu hình nhé!</div>';
          return;
        }
        el.innerHTML = '<div style="overflow:auto"><table class="gl-tbl"><thead><tr><th>#</th><th>Hình</th><th>Cạnh (AB, BC, CD, DA)</th><th>Góc (A, B, C, D · Tổng)</th><th>Đường chéo</th></tr></thead><tbody>'
          + list.map(function (m, i) {
            return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(m.presetName) + '</b></td><td>' + m.sides.AB + ', ' + m.sides.BC + ', ' + m.sides.CD + ', ' + m.sides.DA + '</td>'
              + '<td>' + m.angles.A + '°, ' + m.angles.B + '°, ' + m.angles.C + '°, ' + m.angles.D + '° (<b>' + m.angles.sum + '°</b>)</td>'
              + '<td>AC=' + m.diagonals.AC + ', BD=' + m.diagonals.BD + (m.diagonals.angleO != null ? ', ∠O=' + m.diagonals.angleO + '°' : "") + '</td></tr>';
          }).join("") + '</tbody></table></div>';
      }
      drawMeasLog();

      function drawAiFeed() {
        var feed = wrap.querySelector("#glAiFeed");
        var logs = (state.ai_logs || []).filter(function (l) { return l.topic_id === curTopicId; });
        if (!logs.length) {
          feed.innerHTML = '<div class="gl-msg ai"><div class="gl-msg-h"><span>Trợ lý AI-GeoLab</span><span>Sẵn sàng</span></div>Chào em! Hãy kéo thả các đỉnh trên hình để quan sát trước nhé. Khi cần định hướng, bấm một câu hỏi gợi ý bên dưới hoặc gõ điều em đang nghĩ.</div>';
        } else {
          feed.innerHTML = logs.map(function (l) {
            return '<div class="gl-msg stu"><div class="gl-msg-h"><span>Em · Bước ' + l.step_no + '</span></div>' + mdInline(l.student_prompt) + '</div>'
              + '<div class="gl-msg ai"><div class="gl-msg-h"><span>AI · Mức ' + l.scaffolding_level + ' (' + esc(l.mode) + ')</span></div>'
              + (l.misconception_detected ? '<div style="margin-bottom:6px"><span class="gl-pill warn">Cần kiểm chứng lại: ' + esc(l.misconception_detected) + '</span></div>' : "")
              + mdInline(l.ai_reply) + '</div>';
          }).join("");
        }
        renderMath(feed);
        feed.scrollTop = feed.scrollHeight;
        wrap.querySelector("#glAiUsedPill").textContent = "M" + (prog.max_ai_level || 0) + " · " + (prog.ai_requests || 0) + " lượt";
      }
      drawAiFeed();

      function drawSnapAndHistory() {
        var sh = wrap.querySelector("#glSnapHost");
        sh.innerHTML = journal.snapshot_data
          ? '<div class="gl-snap-box"><div style="font-size:12.5px;font-weight:700;color:#334155;margin-bottom:6px">Ảnh sản phẩm hình học đã đính kèm</div><img src="' + journal.snapshot_data + '" alt="Ảnh hình học"></div>'
          : "";
        var hh = wrap.querySelector("#glHistHost");
        var hist = journal.hypothesis_history || [];
        hh.innerHTML = hist.length
          ? '<details style="margin-top:10px;font-size:12.5px;color:#475569"><summary style="cursor:pointer;font-weight:700;color:#4527a0">Lịch sử thay đổi giả thuyết (' + hist.length + ' phiên bản)</summary><ol style="margin:6px 0 0;padding-left:18px">'
            + hist.map(function (h) { return '<li><span style="color:#64748b">' + new Date(h.at).toLocaleString("vi-VN") + ':</span> ' + esc(h.text) + '</li>'; }).join("") + '</ol></details>'
          : "";
      }
      drawSnapAndHistory();

      function updateLatexPreview() {
        var box = wrap.querySelector("#glLatexBody");
        var txt = [journal.conclusion, journal.explanation].filter(Boolean).join(" — ");
        box.innerHTML = txt ? mdInline(txt) : '<span style="color:#94a3b8">Bấm các nút chèn ký hiệu ở trên hoặc gõ $...$ để xem công thức Toán hiển thị tại đây.</span>';
        renderMath(box);
        var jc = wrap.querySelector("#glJCount");
        if (jc) jc.textContent = countJournalFilled(journal) + "/7";
      }
      updateLatexPreview();

      function switchDrawer(tabName) {
        drawerTab = tabName;
        wrap.querySelectorAll("[data-dtab]").forEach(function (b) { b.classList.toggle("on", b.dataset.dtab === tabName); });
        wrap.querySelector("#glPaneJournal").hidden = tabName !== "journal";
        wrap.querySelector("#glPaneMeas").hidden = tabName !== "meas";
        wrap.querySelector("#glPaneQuiz").hidden = tabName !== "quiz";
      }
      wrap.querySelectorAll("[data-dtab]").forEach(function (b) {
        b.onclick = function () { switchDrawer(b.dataset.dtab); };
      });

      // Chuyển chủ đề & bước
      wrap.querySelectorAll("[data-topic]").forEach(function (b) {
        b.onclick = function () {
          curTopicId = b.dataset.topic;
          curStep = getProg(curTopicId).current_step || 1;
          drawerTab = curStep === 8 ? "quiz" : "journal";
          render();
        };
      });
      wrap.querySelectorAll("[data-step]").forEach(function (b) {
        b.onclick = function () {
          curStep = Number(b.dataset.step);
          prog.current_step = curStep;
          if (curStep === 8) drawerTab = "quiz";
          logEvent("step_change", { step: curStep });
          persistProgress();
          render();
        };
      });
      wrap.querySelector("#glDoneStepBtn").onclick = function () {
        var set = new Set(prog.completed_steps || []);
        if (set.has(curStep)) set.delete(curStep); else set.add(curStep);
        prog.completed_steps = Array.from(set).sort(function (a, b) { return a - b; });
        prog.independent_complete = prog.completed_steps.length >= 8 && (prog.max_ai_level || 0) <= 2;
        logEvent("step_complete", { step: curStep, done: set.has(curStep) });
        persistProgress();
        render();
      };
      var nextBtn = wrap.querySelector("#glNextStepBtn");
      if (nextBtn) {
        nextBtn.onclick = function () {
          curStep = Math.min(8, curStep + 1);
          prog.current_step = curStep;
          if (curStep === 8) drawerTab = "quiz";
          persistProgress();
          render();
        };
      }

      // Công cụ Geometry Lab
      wrap.querySelector("#glPresetSel").onchange = function (e) {
        var val = e.target.value;
        engine.setPreset(val);
        wrap.querySelector("#glPresetHint").textContent = ENGINE.PRESETS[val].desc + " · Kéo các đỉnh A, B, C, D để thử nghiệm";
        logEvent("preset_change", { preset: val });
      };
      wrap.querySelectorAll("[data-tool]").forEach(function (b) {
        b.onclick = function () {
          wrap.querySelectorAll("[data-tool]").forEach(function (x) { x.classList.remove("on"); });
          b.classList.add("on");
          engine.setTool(b.dataset.tool);
        };
      });
      wrap.querySelectorAll("[data-show]").forEach(function (b) {
        b.onclick = function () {
          var k = b.dataset.show;
          var cur = engine.getShow()[k];
          engine.setShow(k, !cur);
          b.classList.toggle("on", !cur);
          logEvent("toggle_show", { key: k, value: !cur });
        };
      });
      wrap.querySelector("#glRecMeas").onclick = function () {
        var m = engine.getMeasurements();
        prog.measurements = (prog.measurements || []).concat([m]).slice(-30);
        logEvent("record_measurement", m);
        persistProgress();
        drawMeasLog();
        var btn = this;
        var span = btn.querySelector("span");
        if (span) { span.textContent = "Đã ghi (" + prog.measurements.length + ")"; setTimeout(function () { span.textContent = "Ghi số đo"; }, 1400); }
      };
      wrap.querySelector("#glSnapBtn").onclick = async function () {
        journal.snapshot_data = engine.snapshotPng();
        logEvent("snapshot", { preset: engine.getMeasurements().preset });
        await persistJournal();
        drawSnapAndHistory();
        switchDrawer("journal");
        var span = this.querySelector("span");
        if (span) { span.textContent = "Đã chụp ✓"; setTimeout(function () { span.textContent = "Chụp hình"; }, 1500); }
      };
      wrap.querySelector("#glSaveLab").onclick = function () {
        prog.canvas_state = engine.exportState();
        persistProgress();
        var span = this.querySelector("span");
        if (span) { span.textContent = "Đã lưu ✓"; setTimeout(function () { span.textContent = "Lưu"; }, 1400); }
      };
      wrap.querySelector("#glResetLab").onclick = function () {
        engine.reset();
        prog.canvas_state = null;
        persistProgress();
      };

      // Điều khiển AI Discovery
      wrap.querySelectorAll("[data-ailvl]").forEach(function (b) {
        b.onclick = function () {
          curAiLevel = Number(b.dataset.ailvl);
          wrap.querySelectorAll("[data-ailvl]").forEach(function (x) { x.classList.toggle("on", x === b); });
          wrap.querySelector("#glAiDesc").innerHTML = "<b>" + esc(DATA.SCAFFOLD_MODES[curAiLevel].name) + ":</b> " + esc(DATA.SCAFFOLD_MODES[curAiLevel].desc);
        };
      });
      async function sendAiPrompt(txt) {
        var sendBtn = wrap.querySelector("#glAiSend");
        var sp = sendBtn.querySelector("span");
        sendBtn.disabled = true;
        if (sp) sp.textContent = "Đang gợi ý…";
        try {
          await askAi(txt);
          drawAiFeed();
        } catch (ex) {
          alert("Không kết nối được bộ điều phối AI: " + ex.message);
        }
        sendBtn.disabled = false;
        if (sp) sp.textContent = "Gửi";
      }
      wrap.querySelector("#glAiForm").onsubmit = function (e) {
        e.preventDefault();
        var inp = wrap.querySelector("#glAiIn");
        var txt = inp.value.trim();
        inp.value = "";
        sendAiPrompt(txt);
      };
      wrap.querySelectorAll("[data-qprompt]").forEach(function (b) {
        b.onclick = function () { sendAiPrompt(b.dataset.qprompt); };
      });

      // Nhật kí & chèn ký hiệu Toán 1 chạm
      var jMap = { jObs: "observations", jHyp: "hypothesis", jVer: "verification_method", jRes: "survey_results", jExp: "explanation", jCon: "conclusion", jDif: "difficulties" };
      Object.keys(jMap).forEach(function (id) {
        var ta = wrap.querySelector("#" + id);
        if (!ta) return;
        ta.onfocus = function () { lastFocusedTaId = id; };
        ta.oninput = function () {
          journal[jMap[id]] = ta.value;
          updateLatexPreview();
        };
      });
      wrap.querySelectorAll("[data-insert]").forEach(function (b) {
        b.onclick = function () {
          var ta = wrap.querySelector("#" + lastFocusedTaId) || wrap.querySelector("#jCon");
          if (!ta) return;
          var ins = b.dataset.insert;
          var start = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
          var end = ta.selectionEnd != null ? ta.selectionEnd : ta.value.length;
          var before = ta.value.slice(0, start), after = ta.value.slice(end);
          var spaceL = before && !/\s$/.test(before) ? " " : "";
          var spaceR = after && !/^\s/.test(after) ? " " : "";
          ta.value = before + spaceL + ins + spaceR + after;
          var pos = (before + spaceL + ins + spaceR).length;
          ta.focus();
          ta.setSelectionRange(pos, pos);
          journal[jMap[ta.id]] = ta.value;
          updateLatexPreview();
        };
      });

      wrap.querySelector("#glSaveJBtn").onclick = async function () {
        var btn = this, sp = btn.querySelector("span");
        btn.disabled = true;
        await persistJournal();
        drawSnapAndHistory();
        if (sp) sp.textContent = "Đã lưu ✓";
        setTimeout(function () { if (sp) sp.textContent = "Lưu Nhật kí"; btn.disabled = false; }, 1400);
      };
      wrap.querySelector("#glPdfBtn").onclick = exportJournalPdf;
      wrap.querySelector("#glEvalRubricBtn").onclick = async function () {
        var btn = this;
        btn.disabled = true;
        btn.textContent = "Đang phân tích…";
        await persistJournal();
        var curApply = (state.assessments || []).find(function (a) { return a.topic_id === curTopicId && a.kind === "apply"; });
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
            + '<div style="font-size:13.5px;font-weight:800;color:#312e81;margin-bottom:4px">Đánh giá sơ bộ Rubric 8 tiêu chí (AI gợi ý — Giáo viên xác nhận chính thức)</div>'
            + '<p style="margin:0 0 8px;font-size:12.5px;color:#475569">' + esc(rub.disclaimer) + '</p>'
            + '<div style="overflow:auto"><table class="gl-rubric-tbl"><thead><tr><th>Tiêu chí</th><th>Mức</th><th>Giải thích sơ bộ</th></tr></thead><tbody>'
            + DATA.RUBRIC.map(function (c, i) {
              var lv = rub.scores[c.id] || 1;
              return '<tr><td><b>TC' + (i + 1) + '.</b> ' + esc(c.name) + '</td><td><span class="gl-rlvl l' + lv + '">' + lv + '</span></td><td>' + esc(rub.notes[c.id] || "") + '</td></tr>';
            }).join("") + '</tbody></table></div></div>';
        } catch (ex) { alert("Lỗi đánh giá sơ bộ: " + ex.message); }
        btn.textContent = "Chấm sơ bộ Rubric";
        btn.disabled = false;
      };

      // Bài tập vận dụng (Bước 8)
      wrap.querySelector("#glSubmitApply").onclick = async function () {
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
        var set = new Set(prog.completed_steps || []);
        set.add(8);
        prog.completed_steps = Array.from(set).sort(function (a, b) { return a - b; });
        prog.independent_complete = prog.completed_steps.length >= 8 && (prog.max_ai_level || 0) <= 2;
        persistProgress();
        await persistAssessment(curTopicId, "apply", sc, ans, null);
      };

      renderMath(wrap.querySelector("#glTaskBox"));
      renderMath(wrap.querySelector("#glPaneQuiz"));
    }

    function renderAssessView(wrap) {
      var preRec = (state.assessments || []).find(function (a) { return a.kind === "pretest"; });
      var postRec = (state.assessments || []).find(function (a) { return a.kind === "posttest"; });

      function buildTestCard(title, kind, items, rec) {
        return '<div class="gl-card">'
          + '<div class="gl-card-h"><h3>' + title + ' (' + items.length + ' câu · 3 mức Van Hiele)</h3>'
          + (rec && rec.score != null ? '<span class="gl-pill ok">Đã làm: ' + rec.score + '/10</span>' : '<span class="gl-pill warn">Chưa làm</span>') + '</div>'
          + items.map(function (it, idx) {
            var chosen = rec && rec.answers ? rec.answers[it.id] : null;
            return '<div class="gl-qitem" data-tk="' + kind + '" data-id="' + it.id + '"><div style="display:flex;justify-content:space-between;gap:8px;font-size:14px;font-weight:700;color:#0f172a"><span>Câu ' + (idx + 1) + '. ' + mdInline(it.q) + '</span><span class="gl-pill vh" style="background:' + DATA.VAN_HIELE[it.vh].color + '">VH' + it.vh + '</span></div>'
              + '<div class="gl-qopts">' + it.o.map(function (opt, oi) {
                return '<label class="gl-qopt"><input type="radio" name="' + kind + '_' + it.id + '" value="' + oi + '"' + (chosen === oi ? " checked" : "") + '><span>' + ["A", "B", "C", "D"][oi] + '. ' + mdInline(opt) + '</span></label>';
              }).join("") + '</div></div>';
          }).join("")
          + '<button type="button" class="gl-btn pr" data-subtest="' + kind + '">Nộp bài ' + (kind === "pretest" ? "Trước học tập (Pre-test)" : "Sau học tập (Post-test)") + '</button>'
          + '</div>';
      }

      var rubricRef = '<div class="gl-card"><div class="gl-card-h"><h3>Bảng tiêu chí Rubric 8 năng lực khám phá × 4 mức hành vi</h3></div>'
        + '<div style="overflow:auto"><table class="gl-rubric-tbl"><thead><tr><th style="width:190px">Tiêu chí</th><th>Mức 1 · Chưa đạt</th><th>Mức 2 · Đạt một phần</th><th>Mức 3 · Đạt yêu cầu</th><th>Mức 4 · Thành thạo</th></tr></thead><tbody>'
        + DATA.RUBRIC.map(function (c, i) {
          return '<tr><td><b>TC' + (i + 1) + '. ' + esc(c.name) + '</b></td>' + c.levels.map(function (d) { return "<td>" + esc(d) + "</td>"; }).join("") + '</tr>';
        }).join("") + '</tbody></table></div></div>';

      var subTabsHtml = '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">'
        + '<div class="gl-subtabs" role="tablist">'
        + '<button type="button" class="gl-subtab' + (assessSubTab === "pretest" ? " on" : "") + '" data-asub="pretest">1. Trước học tập (Pre-test)' + (preRec && preRec.score != null ? " · " + preRec.score + "/10" : "") + '</button>'
        + '<button type="button" class="gl-subtab' + (assessSubTab === "posttest" ? " on" : "") + '" data-asub="posttest">2. Sau học tập (Post-test)' + (postRec && postRec.score != null ? " · " + postRec.score + "/10" : "") + '</button>'
        + '<button type="button" class="gl-subtab' + (assessSubTab === "rubric" ? " on" : "") + '" data-asub="rubric">3. Bảng tiêu chí Rubric (8×4)</button>'
        + '</div></div>';

      var activeBody = assessSubTab === "pretest"
        ? buildTestCard("Bài đánh giá đầu vào (Pre-test)", "pretest", DATA.PRETEST, preRec)
        : (assessSubTab === "posttest" ? buildTestCard("Bài đánh giá sau học tập (Post-test)", "posttest", DATA.POSTTEST, postRec) : rubricRef);

      wrap.innerHTML = subTabsHtml + activeBody;

      wrap.querySelectorAll("[data-asub]").forEach(function (b) {
        b.onclick = function () { assessSubTab = b.dataset.asub; renderAssessView(wrap); };
      });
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
          alert("Đã ghi nhận điểm " + (kind === "pretest" ? "Pre-test" : "Post-test") + ": " + sc + "/10 (" + right + "/" + items.length + " câu đúng).");
          render();
        };
      });
      renderMath(wrap);
    }

    function render() {
      root.innerHTML = renderTopStatus() + '<div id="glBody"></div>';
      var cBtn = root.querySelector("#glConsentBtn");
      if (cBtn) {
        cBtn.onclick = async function () {
          cBtn.disabled = true;
          try {
            var res = await sbRpc("geolab_save_consent", { p_token: stu.token, p_consented: true, p_guardian_note: "Học sinh xác nhận tham gia ẩn danh trên AI-GeoLab" });
            state.consent = Object.assign(state.consent || {}, { consented: true, anon_code: res.anon_code });
            saveLocal(state);
            render();
          } catch (e) { cBtn.disabled = false; }
        };
      }
      root.querySelectorAll("[data-tab]").forEach(function (b) {
        b.onclick = function () { activeTab = b.dataset.tab; render(); };
      });
      var body = root.querySelector("#glBody");
      if (activeTab === "lab") renderLabView(body);
      else if (activeTab === "assess") renderAssessView(body);
      else if (global.KHGeoLabAnalytics) global.KHGeoLabAnalytics.render(body);
    }

    if (stu) {
      sbRpc("geolab_student_state", { p_token: stu.token }).then(function (remote) {
        if (remote && typeof remote === "object") {
          state = {
            consent: remote.consent || state.consent,
            progress: Object.assign({}, state.progress, remote.progress || {}),
            journals: Object.assign({}, state.journals, remote.journals || {}),
            assessments: remote.assessments || state.assessments || [],
            ai_logs: remote.ai_logs || state.ai_logs || [],
          };
          saveLocal(state);
          curStep = getProg(curTopicId).current_step || 1;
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
