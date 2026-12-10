/* AI-GeoLab Application Controller — Tích hợp toàn bộ 6 phân hệ:
   Geometry Lab, AI Discovery, Learning Path (9 chủ đề × 8 bước Bruner),
   Discovery Journal (LaTeX + ảnh + lịch sử giả thuyết + xuất PDF), Assessment (Pre/Post + Rubric 8×4),
   và Teacher Analytics. Đồng bộ Supabase cho học sinh đăng nhập + localStorage cho khách dùng thử. */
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
    var activeTab = "lab"; // lab | assess | teacher
    var curTopicId = "t4"; // Mặc định Hình bình hành (đẹp & trực quan nhất khi mở lần đầu)
    var curStep = 1;
    var curAiLevel = 1;
    var engine = null;
    var lastMeas = null;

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

    // Xuất báo cáo Nhật kí khám phá PDF (in khổ A4 sạch, đầy đủ công thức KaTeX + hình vẽ + bảng số đo)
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
        + '<style>body{font-family:"Be Vietnam Pro",system-ui,sans-serif;max-width:800px;margin:24px auto;padding:0 18px;color:#0f172a;line-height:1.55}h1{font-size:20px;color:#1e3a8a;margin:0 0 4px}h2{font-size:14.5px;color:#1d4ed8;border-bottom:1.5px solid #cbd5e1;padding-bottom:4px;margin:16px 0 8px}.meta{font-size:12.5px;color:#475569;margin-bottom:14px}.box{border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;margin-bottom:10px;background:#f8fafc}.box b{display:block;font-size:12.5px;color:#334155;margin-bottom:4px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left}th{background:#f1f5f9}img{max-width:100%;max-height:280px;border:1px solid #cbd5e1;border-radius:6px;display:block;margin:8px auto}@media print{.noprint{display:none}}</style>'
        + '</head><body>'
        + '<div class="noprint" style="text-align:right;margin-bottom:10px"><button onclick="window.print()" style="padding:8px 16px;background:#2563eb;color:#fff;border:0;border-radius:8px;font-weight:700;cursor:pointer">In / Lưu thành PDF</button></div>'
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

    // Gọi API Điều phối Sư phạm AI (/api/geolab-ai)
    async function askAi(promptText) {
      var topic = getTopic(curTopicId);
      var p = getProg(curTopicId);
      var j = getJournal(curTopicId);
      var meas = engine ? engine.getMeasurements() : lastMeas;
      var payload = {
        topicId: curTopicId,
        stepNo: curStep,
        vanHieleLevel: topic.vanHiele,
        requestedLevel: curAiLevel,
        studentPrompt: promptText,
        observations: j.observations,
        hypothesis: j.hypothesis,
        explanation: j.explanation,
        measurements: meas,
        hintCount: p.ai_requests || 0,
      };
      var r = await fetch("/api/geolab-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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
      var anon = (state.consent && state.consent.anon_code) || (stu ? "Đang đồng bộ…" : "Chế độ khách");
      var consentHtml = "";
      if (stu && state.consent && !state.consent.consented) {
        consentHtml = '<div class="gl-consent">'
          + '<div><b>Tham gia nghiên cứu khoa học giáo dục (ẩn danh):</b> Mã nghiên cứu của em là <code>' + esc(anon) + '</code>. Dữ liệu học tập chỉ dùng cho nghiên cứu dạy học Toán, KHÔNG chia sẻ họ tên và KHÔNG dùng để huấn luyện AI.</div>'
          + '<button type="button" class="gl-btn ok sm" id="glConsentBtn">Đồng ý tham gia (ẩn danh)</button></div>';
      }
      return consentHtml + '<div class="gl-status-bar">'
        + '<div class="gl-status-l">'
        + (stu ? '<span class="gl-pill ok">HS: ' + esc(stu.name || stu.code) + ' · Mã NC: ' + esc(anon) + '</span>' : '<span class="gl-pill warn">Đang trải nghiệm chế độ khách (lưu trên máy) · <a href="/?dn=1" style="color:inherit">Đăng nhập để lưu vào tài khoản</a></span>')
        + '<span class="gl-pill">Tiến độ chương Tứ giác: ' + doneTopics + '/9 chủ đề</span>'
        + '</div>'
        + '<div class="gl-tabs" role="tablist">'
        + '<button type="button" class="gl-tab' + (activeTab === "lab" ? " on" : "") + '" data-tab="lab">Phòng thí nghiệm &amp; Khám phá</button>'
        + '<button type="button" class="gl-tab' + (activeTab === "assess" ? " on" : "") + '" data-tab="assess">Kiểm tra Trước / Sau &amp; Rubric</button>'
        + '<button type="button" class="gl-tab' + (activeTab === "teacher" ? " on" : "") + '" data-tab="teacher">Phân tích Giáo viên' + (hasTeacherSess() ? " ✓" : "") + '</button>'
        + '</div></div>';
    }

    function renderLabView(wrap) {
      var topic = getTopic(curTopicId);
      var prog = getProg(curTopicId);
      var journal = getJournal(curTopicId);
      var vh = DATA.VAN_HIELE[topic.vanHiele];
      var stepObj = DATA.BRUNER_STEPS[curStep - 1];
      var doneSet = new Set(prog.completed_steps || []);

      // Sidebar 9 chủ đề
      var pathHtml = '<aside class="gl-card gl-path"><div class="gl-card-h"><h2>Lộ trình Tứ giác (9 bài)</h2></div><ul class="gl-topic-list">'
        + DATA.TOPICS.map(function (t) {
          var tp = getProg(t.id);
          var nDone = (tp.completed_steps || []).length;
          var tv = DATA.VAN_HIELE[t.vanHiele];
          return '<li><button type="button" class="gl-topic-btn' + (t.id === curTopicId ? " on" : "") + '" data-topic="' + t.id + '">'
            + '<div class="gl-topic-top"><span class="gl-topic-num">Bài ' + t.order + '</span><span class="gl-topic-vh" style="background:' + tv.color + '">' + tv.short + '</span></div>'
            + '<span class="gl-topic-title">' + esc(t.title) + '</span>'
            + '<div class="gl-topic-bar"><i style="width:' + Math.round((nDone * 100) / 8) + '%"></i></div>'
            + '<div class="gl-topic-meta"><span>' + nDone + '/8 bước</span><span>AI: M' + (tp.max_ai_level || 0) + '</span></div>'
            + '</button></li>';
        }).join("") + '</ul></aside>';

      // Center: Stepper + Situation + Geometry Lab
      var stepperHtml = '<div class="gl-stepper" role="tablist" aria-label="Chu trình khám phá 8 bước Bruner">'
        + DATA.BRUNER_STEPS.map(function (s) {
          var cls = (s.no === curStep ? " on" : "") + (doneSet.has(s.no) ? " done" : "");
          return '<button type="button" class="gl-st' + cls + '" data-step="' + s.no + '"><b>' + s.key + ' · B' + s.no + '</b><span>' + s.short + '</span></button>';
        }).join("") + '</div>';

      var taskHtml = '<div class="gl-task-box" id="glTaskBox">'
        + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">'
        + '<h3>Chủ đề ' + topic.order + ': ' + esc(topic.title) + ' — Bước ' + curStep + '/8: ' + stepObj.name + '</h3>'
        + '<span class="gl-pill vh" style="background:' + vh.color + '">' + vh.name + '</span></div>'
        + '<p><b>Tình huống xuất phát:</b> ' + mdInline(topic.situation) + '</p>'
        + '<p><b>Nhiệm vụ bước ' + curStep + ' (' + stepObj.name + '):</b> ' + mdInline(topic.stepGuides[curStep]) + '</p>'
        + '<details style="font-size:12.5px;color:#475569;margin-top:4px"><summary style="cursor:pointer;font-weight:700;color:#1d4ed8">Mục tiêu học tập, kiến thức nền &amp; yêu cầu sản phẩm</summary>'
        + '<ul style="margin:6px 0 4px;padding-left:18px">' + topic.objectives.map(function (o) { return "<li>" + mdInline(o) + "</li>"; }).join("") + '</ul>'
        + '<p style="margin:4px 0"><b>Kiến thức nền:</b> ' + mdInline(topic.prerequisites) + '</p>'
        + '<p style="margin:4px 0"><b>Yêu cầu sản phẩm:</b> ' + mdInline(topic.productReq) + '</p></details>'
        + '<div class="gl-task-meta"><span>Tiến độ bước: ' + (prog.completed_steps || []).length + '/8 bước</span>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
        + '<button type="button" class="gl-btn sm' + (doneSet.has(curStep) ? " ok" : " pr") + '" id="glDoneStepBtn">' + (doneSet.has(curStep) ? "✓ Đã xong bước " + curStep : "Đánh dấu xong bước " + curStep) + '</button>'
        + (curStep < 8 ? '<button type="button" class="gl-btn sm" id="glNextStepBtn">Bước tiếp theo →</button>' : "")
        + '</div></div></div>';

      var presetOpts = Object.keys(ENGINE.PRESETS).map(function (k) {
        return '<option value="' + k + '"' + (k === topic.preset ? " selected" : "") + '>' + ENGINE.PRESETS[k].name + '</option>';
      }).join("");

      var labHtml = '<div class="gl-card">'
        + '<div class="gl-card-h"><h3>Module 1 · Geometry Lab (Hình học động có ràng buộc)</h3><span id="glPresetHint" style="font-size:12px;color:#475569">' + ENGINE.PRESETS[topic.preset].desc + '</span></div>'
        + '<div class="gl-toolbar">'
        + '<select class="gl-sel" id="glPresetSel" aria-label="Chọn mô hình tứ giác">' + presetOpts + '</select>'
        + '<div class="gl-tb-grp" role="group" aria-label="Công cụ dựng hình">'
        + '<button type="button" class="gl-btn sm on" data-tool="move">Kéo đỉnh</button>'
        + '<button type="button" class="gl-btn sm" data-tool="point">+ Điểm</button>'
        + '<button type="button" class="gl-btn sm" data-tool="segment">Đoạn thẳng</button>'
        + '<button type="button" class="gl-btn sm" data-tool="line">Đường thẳng</button>'
        + '</div>'
        + '<div class="gl-tb-grp" role="group" aria-label="Hiển thị yếu tố hình học">'
        + '<button type="button" class="gl-btn sm" data-show="lengths">Cạnh</button>'
        + '<button type="button" class="gl-btn sm" data-show="angles">Góc</button>'
        + '<button type="button" class="gl-btn sm" data-show="diag">Đường chéo</button>'
        + '<button type="button" class="gl-btn sm" data-show="center">Giao điểm O</button>'
        + '<button type="button" class="gl-btn sm" data-show="ticks">Dấu =</button>'
        + '<button type="button" class="gl-btn sm" data-show="rels">// &amp; ⊥</button>'
        + '<button type="button" class="gl-btn sm" data-show="grid">Lưới</button>'
        + '</div>'
        + '<div class="gl-tb-grp">'
        + '<button type="button" class="gl-btn sm ok" id="glRecMeas">+ Ghi số đo</button>'
        + '<button type="button" class="gl-btn sm pr" id="glSnapBtn">Chụp vào Nhật kí</button>'
        + '<button type="button" class="gl-btn sm" id="glSaveLab">Lưu hình</button>'
        + '<button type="button" class="gl-btn sm" id="glResetLab">Khôi phục</button>'
        + '</div></div>'
        + '<div class="gl-canvas-wrap"><canvas class="gl-canvas" id="glCanvas" aria-label="Phòng thí nghiệm hình học động AI-GeoLab"></canvas></div>'
        + '<div class="gl-meas-strip" id="glLiveMeas"></div>'
        + '<div class="gl-meas-tbl-wrap" id="glMeasLog"></div>'
        + '</div>';

      // Right: AI Discovery Tutor
      var aiHtml = '<aside class="gl-card gl-ai">'
        + '<div class="gl-card-h"><h3>Module 2 · AI Discovery</h3><span class="gl-pill" id="glAiUsedPill">Đã dùng: M' + (prog.max_ai_level || 0) + ' (' + (prog.ai_requests || 0) + ' lượt)</span></div>'
        + '<div class="gl-ai-modes" role="group" aria-label="Chọn mức hỗ trợ giàn giáo Vygotsky">'
        + [1, 2, 3, 4, 5].map(function (lv) {
          var lbl = ["", "M1 Gợi mở", "M2 Quan sát", "M3 Phát hiện", "M4 Lập luận", "M5 Hệ thống"][lv];
          return '<button type="button" class="gl-ai-m' + (lv === curAiLevel ? " on" : "") + '" data-ailvl="' + lv + '">' + lbl + '</button>';
        }).join("") + '</div>'
        + '<div class="gl-ai-desc" id="glAiDesc">' + esc(DATA.SCAFFOLD_MODES[curAiLevel].name + ": " + DATA.SCAFFOLD_MODES[curAiLevel].desc) + '</div>'
        + '<div class="gl-ai-feed" id="glAiFeed"></div>'
        + '<div class="gl-ai-quick">' + topic.quickPrompts.map(function (qp) {
          return '<button type="button" class="gl-ai-q" data-qprompt="' + esc(qp) + '">' + esc(qp) + '</button>';
        }).join("") + '</div>'
        + '<form class="gl-ai-form" id="glAiForm"><textarea class="gl-ai-in" id="glAiIn" placeholder="Chia sẻ quan sát, giả thuyết hoặc khó khăn của em…" rows="2"></textarea><button type="submit" class="gl-btn pr" id="glAiSend">Hỏi AI</button></form>'
        + '</aside>';

      // Bottom: Module 4 Discovery Journal + Module 5 Step 8 Applied Quiz & Rubric
      var journalHtml = '<section class="gl-card">'
        + '<div class="gl-card-h"><h3>Module 4 · Nhật kí khám phá (Chủ đề ' + topic.order + ': ' + esc(topic.title) + ')</h3>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
        + '<button type="button" class="gl-btn sm pr" id="glSaveJBtn">Lưu Nhật kí</button>'
        + '<button type="button" class="gl-btn sm ok" id="glEvalRubricBtn">Đánh giá sơ bộ Rubric</button>'
        + '<button type="button" class="gl-btn sm" id="glPdfBtn">Xuất báo cáo PDF</button>'
        + '</div></div>'
        + '<p style="margin:0 0 10px;font-size:12.5px;color:#64748b">Hỗ trợ công thức LaTeX (VD: <code>$AB = CD$</code>, <code>$\\widehat{A}+\\widehat{D}=180^\\circ$</code>, <code>$AC \\perp BD$</code>). Nội dung em tự viết luôn được giữ nguyên, AI không bao giờ ghi đè.</p>'
        + '<div class="gl-jgrid">'
        + '<div class="gl-jf"><label for="jObs">1. Điều em quan sát được (Bước 2–3)</label><textarea id="jObs" placeholder="VD: Khi kéo thả đỉnh, cạnh AB luôn bằng CD và góc A = góc C…">' + esc(journal.observations) + '</textarea></div>'
        + '<div class="gl-jf"><label for="jHyp">2. Giả thuyết ban đầu (Bước 4)</label><textarea id="jHyp" placeholder="VD: Em dự đoán hai đường chéo của hình bình hành cắt nhau tại trung điểm mỗi đường…">' + esc(journal.hypothesis) + '</textarea></div>'
        + '<div class="gl-jf"><label for="jVer">3. Cách em kiểm chứng (Bước 5)</label><textarea id="jVer" placeholder="VD: Em kéo hình sang góc nhọn 50°, góc tù 130° và ghi 3 bộ số đo…">' + esc(journal.verification_method) + '</textarea></div>'
        + '<div class="gl-jf"><label for="jRes">4. Kết quả khảo sát</label><textarea id="jRes" placeholder="VD: Cả 3 lần đo đều cho OA = OC và OB = OD, nhưng AC khác BD…">' + esc(journal.survey_results) + '</textarea></div>'
        + '<div class="gl-jf full"><label for="jExp">5. Lập luận giải thích / Chứng minh (Bước 6)</label><textarea id="jExp" placeholder="Dùng định nghĩa, góc so le trong hoặc tam giác bằng nhau để giải thích vì sao giả thuyết đúng…">' + esc(journal.explanation) + '</textarea></div>'
        + '<div class="gl-jf"><label for="jCon">6. Kết luận khái quát hóa (Bước 7)</label><textarea id="jCon" placeholder="Phát biểu tính chất, định lí hoặc dấu hiệu nhận biết bằng lời của em…">' + esc(journal.conclusion) + '</textarea></div>'
        + '<div class="gl-jf"><label for="jDif">7. Khó khăn gặp phải</label><textarea id="jDif" placeholder="Ghi lại chỗ em còn băn khoăn để thầy hỗ trợ thêm…">' + esc(journal.difficulties) + '</textarea></div>'
        + '</div>'
        + '<div class="gl-katex-prev" id="glLatexPrev"><b>Xem trước công thức LaTeX (Kết luận &amp; Lập luận):</b> <span id="glLatexBody"></span></div>'
        + '<div id="glSnapHost"></div>'
        + '<div id="glHistHost"></div>'
        + '<div id="glRubricOut"></div>'
        + '</section>';

      var applyHtml = '<section class="gl-card" id="glApplySec">'
        + '<div class="gl-card-h"><h3>Bước 8 · Vận dụng kiến thức (' + topic.applyQuiz.length + ' câu)</h3><span class="gl-pill" id="glApplyScorePill">Chưa nộp</span></div>'
        + '<div id="glApplyList">' + topic.applyQuiz.map(function (q, qi) {
          return '<div class="gl-qitem" data-qi="' + qi + '"><div style="font-size:13.5px;font-weight:700">Câu ' + (qi + 1) + '. ' + mdInline(q.q) + '</div>'
            + '<div class="gl-qopts">' + q.o.map(function (opt, oi) {
              return '<label class="gl-qopt"><input type="radio" name="glAq' + qi + '" value="' + oi + '"><span>' + ["A", "B", "C", "D"][oi] + '. ' + mdInline(opt) + '</span></label>';
            }).join("") + '</div><div class="gl-qexp" style="font-size:12.5px;color:#047857;margin-top:6px;display:none"></div></div>';
        }).join("") + '</div>'
        + '<button type="button" class="gl-btn pr" id="glSubmitApply">Chấm điểm phần Vận dụng</button>'
        + '</section>';

      wrap.innerHTML = '<div class="gl-workspace">' + pathHtml + '<div class="gl-center">' + stepperHtml + taskHtml + labHtml + '</div>' + aiHtml + '</div>'
        + '<div class="gl-bottom">' + journalHtml + applyHtml + '</div>';

      // Khởi tạo Geometry Lab Engine
      if (engine) { engine.destroy(); engine = null; }
      var canvas = wrap.querySelector("#glCanvas");
      var liveMeasEl = wrap.querySelector("#glLiveMeas");

      function updateLiveMeas(m) {
        lastMeas = m;
        liveMeasEl.innerHTML = '<div class="gl-meas-chip"><b>Độ dài cạnh</b><span>AB=' + m.sides.AB + ' · BC=' + m.sides.BC + '<br>CD=' + m.sides.CD + ' · DA=' + m.sides.DA + '</span></div>'
          + '<div class="gl-meas-chip"><b>Số đo 4 góc</b><span>A=' + m.angles.A + '° · B=' + m.angles.B + '°<br>C=' + m.angles.C + '° · D=' + m.angles.D + '°</span></div>'
          + '<div class="gl-meas-chip"><b>Tổng 4 góc</b><span>Σ = ' + m.angles.sum + '°</span></div>'
          + '<div class="gl-meas-chip"><b>Đường chéo &amp; tâm O</b><span>AC=' + m.diagonals.AC + ' · BD=' + m.diagonals.BD + (m.diagonals.angleO != null ? '<br>∠O=' + m.diagonals.angleO + '° · OA=' + m.diagonals.OA + ', OC=' + m.diagonals.OC : "") + '</span></div>';
      }

      engine = ENGINE.create(canvas, {
        preset: topic.preset,
        show: topic.defaultShow,
        onChange: updateLiveMeas,
        onEvent: logEvent,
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
        if (!list.length) {
          el.innerHTML = '<div style="padding:8px 10px;font-size:12.5px;color:#64748b">Chưa có bản ghi số đo. Kéo đỉnh đến vị trí mới rồi bấm <b>+ Ghi số đo</b> để so sánh nhiều cấu hình!</div>';
          return;
        }
        el.innerHTML = '<table class="gl-tbl"><thead><tr><th>#</th><th>Hình</th><th>Cạnh (AB, BC, CD, DA)</th><th>Góc (A, B, C, D · Σ)</th><th>Đường chéo</th></tr></thead><tbody>'
          + list.map(function (m, i) {
            return '<tr><td>' + (i + 1) + '</td><td>' + esc(m.presetName) + '</td><td>' + m.sides.AB + ', ' + m.sides.BC + ', ' + m.sides.CD + ', ' + m.sides.DA + '</td>'
              + '<td>' + m.angles.A + '°, ' + m.angles.B + '°, ' + m.angles.C + '°, ' + m.angles.D + '° (<b>' + m.angles.sum + '°</b>)</td>'
              + '<td>AC=' + m.diagonals.AC + ', BD=' + m.diagonals.BD + (m.diagonals.angleO != null ? ', ∠O=' + m.diagonals.angleO + '°' : "") + '</td></tr>';
          }).join("") + '</tbody></table>';
      }
      drawMeasLog();

      function drawAiFeed() {
        var feed = wrap.querySelector("#glAiFeed");
        var logs = (state.ai_logs || []).filter(function (l) { return l.topic_id === curTopicId; });
        if (!logs.length) {
          feed.innerHTML = '<div class="gl-msg ai"><div class="gl-msg-h"><span>AI-GeoLab · Bộ điều phối sư phạm</span><span>Mức 0</span></div>Em hãy thử tự thao tác trên Geometry Lab trước nhé! Khi cần định hướng, chọn mức gợi ý (M1–M5) hoặc bấm câu gợi mở bên dưới.</div>';
        } else {
          feed.innerHTML = logs.map(function (l) {
            return '<div class="gl-msg stu"><div class="gl-msg-h"><span>Em · Bước ' + l.step_no + '</span></div>' + mdInline(l.student_prompt) + '</div>'
              + '<div class="gl-msg ai"><div class="gl-msg-h"><span>AI · Mức ' + l.scaffolding_level + ' (' + esc(l.mode) + ')</span><span>' + esc(l.provider) + '</span></div>'
              + (l.misconception_detected ? '<div style="margin-bottom:5px"><span class="gl-pill warn">Phát hiện cần kiểm chứng: ' + esc(l.misconception_detected) + '</span></div>' : "")
              + mdInline(l.ai_reply) + '</div>';
          }).join("");
        }
        renderMath(feed);
        feed.scrollTop = feed.scrollHeight;
        wrap.querySelector("#glAiUsedPill").textContent = "Đã dùng: M" + (prog.max_ai_level || 0) + " (" + (prog.ai_requests || 0) + " lượt)";
      }
      drawAiFeed();

      function drawSnapAndHistory() {
        var sh = wrap.querySelector("#glSnapHost");
        sh.innerHTML = journal.snapshot_data
          ? '<div class="gl-snap-box"><div style="font-size:12px;font-weight:700;color:#334155;margin-bottom:5px">Ảnh sản phẩm hình học đã đính kèm</div><img src="' + journal.snapshot_data + '" alt="Ảnh hình học"></div>'
          : "";
        var hh = wrap.querySelector("#glHistHost");
        var hist = journal.hypothesis_history || [];
        hh.innerHTML = hist.length
          ? '<details style="margin-top:8px;font-size:12.5px;color:#475569"><summary style="cursor:pointer;font-weight:700;color:#1d4ed8">Lịch sử thay đổi giả thuyết (' + hist.length + ' phiên bản)</summary><ol style="margin:6px 0 0;padding-left:18px">'
            + hist.map(function (h) { return '<li><span style="color:#64748b">' + new Date(h.at).toLocaleString("vi-VN") + ':</span> ' + esc(h.text) + '</li>'; }).join("") + '</ol></details>'
          : "";
      }
      drawSnapAndHistory();

      function updateLatexPreview() {
        var box = wrap.querySelector("#glLatexBody");
        var txt = [journal.conclusion, journal.explanation].filter(Boolean).join(" — ");
        box.innerHTML = txt ? mdInline(txt) : '<span style="color:#94a3b8">Nhập công thức $...$ ở Kết luận hoặc Lập luận để xem hiển thị toán học tại đây.</span>';
        renderMath(box);
      }
      updateLatexPreview();

      // Wire events
      wrap.querySelectorAll("[data-topic]").forEach(function (b) {
        b.onclick = function () {
          curTopicId = b.dataset.topic;
          curStep = getProg(curTopicId).current_step || 1;
          render();
        };
      });
      wrap.querySelectorAll("[data-step]").forEach(function (b) {
        b.onclick = function () {
          curStep = Number(b.dataset.step);
          prog.current_step = curStep;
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
        persistProgress();
        render();
      };
      var nextBtn = wrap.querySelector("#glNextStepBtn");
      if (nextBtn) nextBtn.onclick = function () {
        var set = new Set(prog.completed_steps || []);
        set.add(curStep);
        prog.completed_steps = Array.from(set).sort(function (a, b) { return a - b; });
        curStep = Math.min(8, curStep + 1);
        prog.current_step = curStep;
        persistProgress();
        render();
      };

      wrap.querySelector("#glPresetSel").onchange = function () {
        var pr = this.value;
        engine.setPreset(pr);
        wrap.querySelector("#glPresetHint").textContent = ENGINE.PRESETS[pr].desc;
        syncShowButtons();
        logEvent("preset", { preset: pr });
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
          engine.setShow(k, !engine.getShow()[k]);
          syncShowButtons();
        };
      });
      wrap.querySelector("#glRecMeas").onclick = function () {
        var m = engine.getMeasurements();
        prog.measurements = (prog.measurements || []).concat([m]).slice(-15);
        logEvent("measure", m.sides);
        persistProgress();
        drawMeasLog();
      };
      wrap.querySelector("#glSnapBtn").onclick = async function () {
        journal.snapshot_data = engine.snapshotPng();
        logEvent("snapshot", { preset: engine.getMeasurements().preset });
        drawSnapAndHistory();
        await persistJournal();
      };
      wrap.querySelector("#glSaveLab").onclick = function () {
        prog.canvas_state = engine.exportState();
        persistProgress();
        this.textContent = "✓ Đã lưu hình";
        var self = this;
        setTimeout(function () { self.textContent = "Lưu hình"; }, 1400);
      };
      wrap.querySelector("#glResetLab").onclick = function () {
        engine.reset();
        prog.canvas_state = null;
        persistProgress();
      };

      // AI controls
      wrap.querySelectorAll("[data-ailvl]").forEach(function (b) {
        b.onclick = function () {
          curAiLevel = Number(b.dataset.ailvl);
          wrap.querySelectorAll("[data-ailvl]").forEach(function (x) { x.classList.toggle("on", x === b); });
          wrap.querySelector("#glAiDesc").textContent = DATA.SCAFFOLD_MODES[curAiLevel].name + ": " + DATA.SCAFFOLD_MODES[curAiLevel].desc;
        };
      });
      async function sendAiPrompt(txt) {
        var sendBtn = wrap.querySelector("#glAiSend");
        sendBtn.disabled = true;
        sendBtn.textContent = "Đang gợi ý…";
        try {
          await askAi(txt);
          drawAiFeed();
        } catch (ex) {
          alert("Không kết nối được bộ điều phối AI: " + ex.message);
        }
        sendBtn.disabled = false;
        sendBtn.textContent = "Hỏi AI";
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

      // Journal bindings
      var jMap = { jObs: "observations", jHyp: "hypothesis", jVer: "verification_method", jRes: "survey_results", jExp: "explanation", jCon: "conclusion", jDif: "difficulties" };
      Object.keys(jMap).forEach(function (id) {
        var ta = wrap.querySelector("#" + id);
        if (!ta) return;
        ta.oninput = function () {
          journal[jMap[id]] = ta.value;
          if (id === "jCon" || id === "jExp") updateLatexPreview();
        };
      });
      wrap.querySelector("#glSaveJBtn").onclick = async function () {
        var btn = this;
        btn.disabled = true;
        await persistJournal();
        drawSnapAndHistory();
        btn.textContent = "✓ Đã lưu Nhật kí";
        setTimeout(function () { btn.textContent = "Lưu Nhật kí"; btn.disabled = false; }, 1400);
      };
      wrap.querySelector("#glPdfBtn").onclick = exportJournalPdf;
      wrap.querySelector("#glEvalRubricBtn").onclick = async function () {
        var btn = this;
        btn.disabled = true;
        btn.textContent = "Đang phân tích…";
        await persistJournal();
        var applyRec = (state.assessments || []).find(function (a) { return a.topic_id === curTopicId && a.kind === "apply"; });
        try {
          var r = await fetch("/api/geolab-ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "preliminary_rubric",
              journal: journal,
              measurementCount: (prog.measurements || []).length,
              maxAiLevel: prog.max_ai_level || 0,
              applyScore: applyRec ? applyRec.score : null,
            }),
          });
          var rub = await r.json();
          await persistAssessment(curTopicId, "rubric", null, {}, rub);
          var outEl = wrap.querySelector("#glRubricOut");
          outEl.innerHTML = '<div style="margin-top:12px;border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;padding:10px">'
            + '<div style="font-size:13px;font-weight:800;color:#1e3a8a;margin-bottom:4px">Đánh giá sơ bộ Rubric 8 tiêu chí (AI gợi ý — Giáo viên xác nhận chính thức)</div>'
            + '<p style="margin:0 0 8px;font-size:12px;color:#334155">' + esc(rub.disclaimer) + '</p>'
            + '<table class="gl-rubric-tbl"><thead><tr><th>Tiêu chí</th><th>Mức</th><th>Giải thích sơ bộ</th></tr></thead><tbody>'
            + DATA.RUBRIC.map(function (c, i) {
              var lv = rub.scores[c.id] || 1;
              return '<tr><td><b>TC' + (i + 1) + '.</b> ' + esc(c.name) + '</td><td><span class="gl-rlvl l' + lv + '">' + lv + '</span></td><td>' + esc(rub.notes[c.id] || "") + '</td></tr>';
            }).join("") + '</tbody></table></div>';
        } catch (ex) { alert("Lỗi đánh giá sơ bộ: " + ex.message); }
        btn.textContent = "Đánh giá sơ bộ Rubric";
        btn.disabled = false;
      };

      // Step 8 Applied Quiz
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
        wrap.querySelector("#glApplyScorePill").textContent = "Điểm: " + sc + "/10 (" + right + "/" + topic.applyQuiz.length + ")";
        var set = new Set(prog.completed_steps || []);
        set.add(8);
        prog.completed_steps = Array.from(set).sort(function (a, b) { return a - b; });
        prog.independent_complete = prog.completed_steps.length >= 8 && (prog.max_ai_level || 0) <= 2;
        persistProgress();
        await persistAssessment(curTopicId, "apply", sc, ans, null);
      };

      renderMath(wrap.querySelector("#glTaskBox"));
      renderMath(wrap.querySelector("#glApplySec"));
    }

    function renderAssessView(wrap) {
      var preRec = (state.assessments || []).find(function (a) { return a.kind === "pretest"; });
      var postRec = (state.assessments || []).find(function (a) { return a.kind === "posttest"; });

      function buildTestCard(title, kind, items, rec) {
        return '<div class="gl-card" style="margin-bottom:16px">'
          + '<div class="gl-card-h"><h3>' + title + ' (' + items.length + ' câu · 3 mức Van Hiele)</h3>'
          + (rec && rec.score != null ? '<span class="gl-pill ok">Đã làm: ' + rec.score + '/10</span>' : '<span class="gl-pill warn">Chưa làm</span>') + '</div>'
          + items.map(function (it, idx) {
            var chosen = rec && rec.answers ? rec.answers[it.id] : null;
            return '<div class="gl-qitem" data-tk="' + kind + '" data-id="' + it.id + '"><div style="display:flex;justify-content:space-between;gap:8px;font-size:13.5px;font-weight:700"><span>Câu ' + (idx + 1) + '. ' + mdInline(it.q) + '</span><span class="gl-pill vh" style="background:' + DATA.VAN_HIELE[it.vh].color + '">VH' + it.vh + '</span></div>'
              + '<div class="gl-qopts">' + it.o.map(function (opt, oi) {
                return '<label class="gl-qopt"><input type="radio" name="' + kind + '_' + it.id + '" value="' + oi + '"' + (chosen === oi ? " checked" : "") + '><span>' + ["A", "B", "C", "D"][oi] + '. ' + mdInline(opt) + '</span></label>';
              }).join("") + '</div></div>';
          }).join("")
          + '<button type="button" class="gl-btn pr" data-subtest="' + kind + '">Nộp bài ' + (kind === "pretest" ? "Trước học tập (Pre-test)" : "Sau học tập (Post-test)") + '</button>'
          + '</div>';
      }

      var rubricRef = '<div class="gl-card"><div class="gl-card-h"><h3>Module 5 · Bảng Rubric 8 tiêu chí × 4 mức đánh giá năng lực khám phá</h3></div>'
        + '<div style="overflow:auto"><table class="gl-rubric-tbl"><thead><tr><th style="width:180px">Tiêu chí</th><th>Mức 1 · Chưa đạt</th><th>Mức 2 · Đạt một phần</th><th>Mức 3 · Đạt yêu cầu</th><th>Mức 4 · Thành thạo</th></tr></thead><tbody>'
        + DATA.RUBRIC.map(function (c, i) {
          return '<tr><td><b>TC' + (i + 1) + '. ' + esc(c.name) + '</b></td>' + c.levels.map(function (d) { return "<td>" + esc(d) + "</td>"; }).join("") + '</tr>';
        }).join("") + '</tbody></table></div></div>';

      wrap.innerHTML = buildTestCard("Bài đánh giá đầu vào (Pre-test)", "pretest", DATA.PRETEST, preRec)
        + buildTestCard("Bài đánh giá sau học tập (Post-test)", "posttest", DATA.POSTTEST, postRec)
        + rubricRef;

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

    // Đồng bộ trạng thái học sinh từ Supabase khi đã đăng nhập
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
