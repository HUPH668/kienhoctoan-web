/* AI-GeoLab – Phiên bản nghiên cứu v1.0
   Chu trình khám phá chạy theo ĐIỀU KIỆN THỰC NGHIỆM của lớp (xem KHGeoLabData.CONDITIONS):
   - PS-I (khám phá trước – dạy sau): Tình huống → Dự đoán → Khám phá → Giả thuyết → Kiểm chứng | Đối chiếu → Khái quát → Vận dụng
   - I-PS (dạy trước – khám phá sau): Tình huống → Học kiến thức → Thực hành → Khái quát → Vận dụng
   Pha 1 (tự khám phá): không có đèn báo tính chất, không có kí hiệu bằng nhau/song song tự động, AI tối đa Mức 2,
   học sinh phải tự viết dự đoán, quan sát, giả thuyết. Mọi phiên bản giả thuyết được lưu (không ghi đè).
   Các bước bị khoá cho tới khi học sinh hoàn thành bước trước. */
(function (global) {
  "use strict";

  const KATEX_MACROS = {
    "\\hoac": "\\left[\\begin{aligned}#1\\end{aligned}\\right.",
    "\\heva": "\\left\\{\\begin{aligned}#1\\end{aligned}\\right.",
    "\\vv": "\\overrightarrow{#1}",
    "\\vec": "\\overrightarrow{#1}",
    "\\R": "\\mathbb{R}",
  };

  const IC = {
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

  const SHAPE_SVG = {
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

  // Ảnh chụp hình học (data:image/png;base64,…) do học sinh gửi: chỉ dùng khi đúng dạng, không thì bỏ (chống chèn HTML).
  function safeSnap(s) {
    return typeof s === "string" && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(s) ? s : "";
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

  function mount(root) {
    const DATA = global.KHGeoLabData;
    const ENGINE = global.KHGeoLabEngine;
    const ACTS = global.KHGeoLabActivities || {};
    if (!DATA || !ENGINE) {
      root.innerHTML = '<div class="gl-card">Không tải được mô-đun AI-GeoLab. Vui lòng tải lại trang.</div>';
      return;
    }

    let sess = null;
    try { const el = document.getElementById("glSession"); if (el) sess = JSON.parse(el.textContent); } catch { /* dùng mặc định */ }
    sess = sess || global.KHT_GEOLAB_SESSION || { role: "student", name: "", className: "", anonCode: "" };
    const isTeacher = sess.role === "teacher";
    const APP_VERSION = DATA.APP_VERSION || "1.0.0";
    const AI_MODE = (sess.aiMode === "off" || sess.aiMode === "full") ? sess.aiMode : "limited";
    let previewCond = "ps-i"; // GV xem thử theo điều kiện nào

    // ---- Điều kiện thực nghiệm & trình tự bước ----
    function condCode() {
      const c = isTeacher ? previewCond : (sess.condition || "ps-i");
      return DATA.CONDITIONS[c] ? c : "ps-i";
    }
    function seq() { return DATA.CONDITIONS[condCode()].seq; }
    function seqLen() { return seq().length; }
    function stepKeyOf(n) { return seq()[Math.min(seqLen(), Math.max(1, n)) - 1]; }
    function phaseOf(n) { return DATA.STEP_DEFS[stepKeyOf(n)].phase; }
    function isTopicDone(p) { return (p.completed_steps || []).length >= seqLen(); }
    function aiCap(n) {
      if (AI_MODE === "off") return 0;
      const c = (DATA.PHASE_AI_CAP || {})[phaseOf(n)] || 2;
      return AI_MODE === "limited" ? Math.min(c, 2) : c;
    }
    function canEnter(n) {
      if (isTeacher || n <= 1) return true;
      const done = getProg(curTopicId).completed_steps || [];
      for (let i = 1; i < n; i++) if (done.indexOf(i) < 0) return false;
      return true;
    }
    function isReadOnly(n) {
      const k = stepKeyOf(n);
      return !isTeacher && phaseOf(n) === "explore" && k !== "situation" && !!getJournal(curTopicId).phase1_locked;
    }
    function srcLabel(s) { return { typed: "tự viết", blocks: "có dùng mảnh ghép", revised: "sửa khi kiểm chứng" }[s] || s; }
    function plainPreviewKeepMath(s) { return String(s || "").replace(/\*\*/g, "").replace(/\*/g, "").trim(); }
    function saveHypVersion(text, source) {
      const j = getJournal(curTopicId);
      text = String(text || "").trim();
      if (!text) return false;
      const h = j.hypothesis_history || [];
      if (h.length && h[h.length - 1].text === text) return false;
      h.push({ at: new Date().toISOString(), text: text, source: source, step: stepKeyOf(curStep) });
      j.hypothesis_history = h;
      j.hypothesis = text;
      logEvent("hypothesis_saved", { source: source, version: h.length, len: text.length });
      return true;
    }
    // Điều kiện để sang bước tiếp theo (trả về lí do nếu CHƯA được đi tiếp)
    function stepGateReason(key) {
      const j = getJournal(curTopicId), p = getProg(curTopicId);
      const len = function (s) { return String(s || "").trim().length; };
      if (key === "predict" && !(j.prediction && j.prediction.locked)) return "Em cần lưu dự đoán trước.";
      if (key === "explore" || key === "practice") {
        if ((p.measurements || []).length < 3) return "Em cần lưu ít nhất 3 lần đo ở các hình dạng khác nhau.";
        if (len(j.observations) < 15) return "Em hãy viết điều em quan sát được (ít nhất một câu).";
      }
      if (key === "hypothesis" && !(j.hypothesis_history || []).length) return "Em hãy viết và bấm “Lưu giả thuyết”.";
      if (key === "verify" && !j.phase1_locked) {
        if (len(j.verification_text) < 10) return "Em hãy ghi lại những trường hợp em đã thử.";
        if (!j.verdict) return "Em hãy chọn: giữ hay sửa giả thuyết.";
        if (j.verdict === "revise" && !(j.hypothesis_history || []).some(function (h) { return h.source === "revised"; })) return "Em chọn sửa giả thuyết — hãy bấm “Lưu giả thuyết đã sửa”.";
      }
      if (key === "compare") {
        if (!j.compare_self) return "Em hãy tự đánh giá giả thuyết của em so với kiến thức chuẩn.";
        if (len(j.compare_text) < 10) return "Em hãy viết giả thuyết của em giống/khác ở đâu.";
        if (!j.proof_attempts) return "Em hãy xếp và kiểm tra thứ tự chứng minh.";
        if (len(j.explanation_typed) < 20) return "Em hãy giải thích lại bằng lời của em.";
      }
      if (key === "lecture" && len(j.explanation_typed) < 20) return "Em hãy giải thích lại bằng lời của em.";
      if (key === "generalize" && !j.cloze_attempts) return "Em hãy điền và bấm “Kiểm tra phát biểu” ít nhất một lần.";
      return "";
    }
    const cacheKey = "kht_geolab_cache_" + (sess.anonCode || sess.role);

    function loadCache() {
      try {
        const d = JSON.parse(localStorage.getItem(cacheKey) || "null");
        if (d && typeof d === "object") return d;
      } catch (e) { }
      return { consent: { anon_code: sess.anonCode || "PREVIEW", consented: true }, progress: {}, journals: {}, assessments: [], ai_logs: [] };
    }
    function saveCache(st) {
      try { localStorage.setItem(cacheKey, JSON.stringify(st)); } catch (e) { }
    }

    let state = loadCache();
    let activeTab = isTeacher ? "teacher" : "home";
    let curTopicId = "t1";
    let curStep = 1;
    let stepEnteredAt = Date.now();
    let curAiLevel = 1;
    let aiDrawerOpen = false;
    let engine = null;
    let videoPlayer = null;
    let lastMeas = null;
    let draggedInStep = false;
    let syncStatus = isTeacher ? "Chế độ Giáo viên" : "Đã đồng bộ GV ✓";

    // Trạng thái tương tác trong phiên cho từng bài (chạm chọn thẻ, thứ tự chứng minh, từ điền, câu hỏi quiz hiện tại)
    let uiMem = {};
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
          prediction: null,                 // {choice, correct, reason, at, locked}
          observations: "",                 // CHỈ chữ học sinh tự viết
          hypothesis: "", hypothesis_history: [], hyp_blocks_used: false, final_hypothesis: "",
          verification_chips: [], verification_text: "", verdict: "",
          obs_cards_picked: [], obs_cards_trap: [],
          phase1_locked: false,
          compare_self: "", compare_text: "", proof_order: [], proof_attempts: 0, proof_correct: null,
          explanation_typed: "", conclusion: "", cloze_attempts: 0, cloze_correct: null,
          difficulties: "", ai_level_used: 0, snapshot_data: null,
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
      const el = root.querySelector("#glSyncPill");
      if (el) el.textContent = txt;
    }

    function logEvent(type, payload) {
      if (type === "drag") draggedInStep = true;
      if (isTeacher) return;
      apiData("log_event", {
        topic_id: curTopicId, step_no: curStep, step_key: stepKeyOf(curStep), phase: phaseOf(curStep),
        event_type: type, payload: payload || {}, client_ts: new Date().toISOString(), app_version: APP_VERSION,
      }).catch(function () { });
    }

    function markStepDone(stepNo) {
      const p = getProg(curTopicId);
      const set = new Set(p.completed_steps || []);
      set.add(stepNo);
      p.completed_steps = Array.from(set).sort(function (a, b) { return a - b; });
      p.independent_complete = isTopicDone(p) && (p.max_ai_level || 0) <= 2;
    }

    function persistProgress() {
      saveCache(state);
      if (isTeacher) return;
      const p = getProg(curTopicId);
      setSyncBadge("Đang lưu…");
      apiData("save_progress", {
        topic_id: curTopicId, current_step: p.current_step,
        completed_steps: p.completed_steps || [], van_hiele: p.van_hiele_reached || getTopic(curTopicId).vanHiele,
        max_ai_level: p.max_ai_level || 0, ai_requests: p.ai_requests || 0,
        independent: !!p.independent_complete, canvas_state: p.canvas_state, measurements: p.measurements || [],
      }).then(function () { setSyncBadge("Đã lưu về GV ✓"); }).catch(function () { setSyncBadge("Lưu tạm máy"); });
    }

    const JOURNAL_FIELDS = ["prediction", "observations", "hypothesis", "hypothesis_history", "hyp_blocks_used", "final_hypothesis",
      "verification_chips", "verification_text", "verdict", "obs_cards_picked", "obs_cards_trap", "phase1_locked", "phase1_locked_at",
      "compare_self", "compare_text", "proof_order", "proof_attempts", "proof_correct", "explanation_typed",
      "conclusion", "cloze_attempts", "cloze_correct", "difficulties", "ai_level_used", "snapshot_data"];
    async function persistJournal() {
      const j = getJournal(curTopicId);
      saveCache(state);
      if (isTeacher) return { ok: true, preview: true };
      setSyncBadge("Đang lưu bài…");
      const body = { topic_id: curTopicId, step_key: stepKeyOf(curStep), app_version: APP_VERSION };
      JOURNAL_FIELDS.forEach(function (f) { body[f] = j[f]; });
      try {
        const r = await apiData("save_journal", body);
        setSyncBadge("Đã lưu về GV ✓");
        return r;
      } catch (e) { setSyncBadge("Lưu tạm máy"); return { ok: false }; }
    }

    async function persistAssessment(topicId, kind, score, answers, rubricAi) {
      const idx = (state.assessments || []).findIndex(function (a) { return a.topic_id === topicId && a.kind === kind; });
      const rec = { topic_id: topicId, kind: kind, score: score, answers: answers || {}, rubric_ai: rubricAi || null, updated_at: new Date().toISOString() };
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
      const topic = getTopic(curTopicId);
      const j = getJournal(curTopicId);
      const p = getProg(curTopicId);
      const w = window.open("", "_blank", "width=920,height=980");
      if (!w) { alert("Trình duyệt đang chặn cửa sổ bật lên — em hãy cho phép pop-up để xuất PDF nhé."); return; }
      const measRows = (p.measurements || []).map(function (m, i) {
        return "<tr><td>" + (i + 1) + "</td><td>" + esc(m.presetName) + "</td><td>AB=" + m.sides.AB + ", BC=" + m.sides.BC + ", CD=" + m.sides.CD + ", DA=" + m.sides.DA + "</td><td>A=" + m.angles.A + "°, B=" + m.angles.B + "°, C=" + m.angles.C + "°, D=" + m.angles.D + "° (Σ=" + m.angles.sum + "°)</td><td>AC=" + m.diagonals.AC + ", BD=" + m.diagonals.BD + (m.diagonals.angleO != null ? ", ∠O=" + m.diagonals.angleO + "°" : "") + "</td></tr>";
      }).join("");
      const htmlDoc = '<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Nhật kí khám phá – ' + esc(topic.title) + '</title>'
        + '<link rel="stylesheet" href="/assets/katex/katex.min.css">'
        + '<style>body{font-family:"Be Vietnam Pro",system-ui,sans-serif;max-width:800px;margin:24px auto;padding:0 18px;color:#0f172a;line-height:1.55}h1{font-size:20px;color:#312e81;margin:0 0 4px}h2{font-size:14.5px;color:#4527a0;border-bottom:1.5px solid #cbd5e1;padding-bottom:4px;margin:16px 0 8px}.meta{font-size:12.5px;color:#475569;margin-bottom:14px}.box{border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;margin-bottom:10px;background:#f8fafc}.box b{display:block;font-size:12.5px;color:#334155;margin-bottom:4px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left}th{background:#f1f5f9}img{max-width:100%;max-height:280px;border:1px solid #cbd5e1;border-radius:6px;display:block;margin:8px auto}@media print{.noprint{display:none}}</style>'
        + '</head><body>'
        + '<div class="noprint" style="text-align:right;margin-bottom:10px"><button type="button" id="glPrintBtn" style="padding:8px 16px;background:#4527a0;color:#fff;border:0;border-radius:8px;font-weight:700;cursor:pointer">In / Lưu thành PDF</button></div>'
        + '<h1>NHẬT KÍ KHÁM PHÁ HÌNH HỌC — AI-GEOLAB</h1>'
        + '<div class="meta">Học sinh: <b>' + esc(sess.name || "Giáo viên xem thử") + '</b> (' + esc(sess.className || "—") + ' · Mã NC: <b>' + esc(sess.anonCode || "PREVIEW") + '</b>) · Bài ' + topic.order + ': <b>' + esc(topic.title) + '</b> · Mức AI cao nhất: <b>Mức ' + (p.max_ai_level || 0) + '/5</b> · Ngày: ' + new Date().toLocaleDateString("vi-VN") + '</div>'
        + (safeSnap(j.snapshot_data) ? '<h2>Sản phẩm hình học động</h2><img src="' + esc(safeSnap(j.snapshot_data)) + '" alt="Sản phẩm khám phá">' : "")
        + (measRows ? '<h2>Bảng số đo thực nghiệm (' + p.measurements.length + ' lần)</h2><table><thead><tr><th>#</th><th>Hình</th><th>Độ dài cạnh</th><th>Số đo góc</th><th>Đường chéo</th></tr></thead><tbody>' + measRows + '</tbody></table>' : "")
        + '<h2>Nội dung Nhật kí khám phá</h2>'
        + (function () {
          const pr = j.prediction, pq = DATA.PREDICT[topic.id];
          const hist = (j.hypothesis_history || []).map(function (h, i) { return "<li>" + mdInline(h.text) + " <small>(" + esc(srcLabel(h.source)) + ", " + esc(new Date(h.at).toLocaleString("vi-VN")) + ")</small></li>"; }).join("");
          return '<div class="box"><b>1. Dự đoán ban đầu</b>' + (pr ? mdInline(pq.o[pr.choice] || "") + "<br><i>Lí do:</i> " + mdInline(pr.reason || "") : "(Không có)") + '</div>'
            + '<div class="box"><b>2. Điều em quan sát được</b>' + mdInline(j.observations || "(Chưa ghi)") + '</div>'
            + '<div class="box"><b>3. Các phiên bản giả thuyết</b>' + (hist ? "<ol>" + hist + "</ol>" : "(Chưa ghi)") + '</div>'
            + '<div class="box"><b>4. Kiểm chứng</b>' + mdInline((j.verification_chips || []).join("; ")) + (j.verification_text ? "<br>" + mdInline(j.verification_text) : "") + (j.verdict ? "<br><i>Kết luận:</i> " + (j.verdict === "keep" ? "Giữ giả thuyết" : "Sửa giả thuyết") : "") + '</div>'
            + '<div class="box"><b>5. Đối chiếu với kiến thức chuẩn</b>' + mdInline(j.compare_text || "(Chưa ghi)") + '</div>'
            + '<div class="box"><b>6. Giải thích bằng lời của em</b>' + mdInline(j.explanation_typed || "(Chưa ghi)") + '</div>'
            + '<div class="box"><b>7. Phát biểu kiến thức</b>' + mdInline(j.conclusion || "(Chưa ghi)") + '</div>'
            + '<div class="box"><b>8. Cảm nhận / Khó khăn</b>' + mdInline(j.difficulties || "(Không ghi nhận)") + '</div>';
        })()
        + '<script src="/assets/katex/katex.min.js"><\/script><script src="/assets/katex/auto-render.min.js"><\/script>'
        + '</body></html>';
      w.document.open(); w.document.write(htmlDoc); w.document.close();
      // Cửa sổ trống mang theo CSP của trang mẹ: không dùng onclick hay script viết thẳng, gắn từ đây.
      const pb = w.document.getElementById("glPrintBtn");
      if (pb) pb.addEventListener("click", function () { w.print(); });
      let tries = 0;
      const typeset = setInterval(function () {
        if (w.closed || ++tries > 60) { clearInterval(typeset); return; }
        if (!w.renderMathInElement) return;
        clearInterval(typeset);
        try {
          w.renderMathInElement(w.document.body, { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }], throwOnError: false });
        } catch { /* công thức lỗi thì để nguyên chữ */ }
      }, 100);
    }

    async function askAi(promptText) {
      const topic = getTopic(curTopicId);
      const p = getProg(curTopicId);
      const j = getJournal(curTopicId);
      const meas = engine ? engine.getMeasurements() : lastMeas;
      const cap = aiCap(curStep);
      const reqLevel = Math.min(cap, Math.max(1, curAiLevel));
      const payload = {
        topicId: curTopicId, stepNo: curStep, stepKey: stepKeyOf(curStep), phase: phaseOf(curStep),
        condition: condCode(), vanHieleLevel: topic.vanHiele,
        requestedLevel: reqLevel, maxLevel: cap, studentPrompt: promptText,
        observations: j.observations, hypothesis: j.hypothesis, explanation: j.explanation_typed,
        measurements: meas, hintCount: p.ai_requests || 0,
        // Bằng chứng "đã tự nỗ lực" dựa trên HÀNH ĐỘNG, không dựa vào độ dài chữ
        effort: {
          predictionDone: !!(j.prediction && j.prediction.locked),
          measurementCount: (p.measurements || []).length,
          hypothesisVersions: (j.hypothesis_history || []).length,
          observationWritten: String(j.observations || "").trim().length >= 15,
        },
      };
      const r = await fetch("/api/geolab-ai", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      if (!r.ok) {
        const e = await r.json().catch(function () { return {}; });
        const err = new Error(e.error || ("API " + r.status));
        err.server = !!e.error;   // lời nhắn từ máy chủ (vd. hết lượt hỏi) thì hiện nguyên văn
        throw err;
      }
      const data = await r.json();
      p.ai_requests = (p.ai_requests || 0) + 1;
      p.max_ai_level = Math.max(p.max_ai_level || 0, data.scaffoldingLevel || curAiLevel);
      j.ai_level_used = Math.max(j.ai_level_used || 0, data.scaffoldingLevel || curAiLevel);
      const logEntry = {
        topic_id: curTopicId, step_no: curStep, step_key: stepKeyOf(curStep), phase: phaseOf(curStep),
        requested_level: reqLevel, scaffolding_level: data.scaffoldingLevel,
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
          topic_id: curTopicId, step_no: curStep, step_key: stepKeyOf(curStep), phase: phaseOf(curStep),
          requested_level: reqLevel, level: data.scaffoldingLevel, mode: logEntry.mode, app_version: APP_VERSION,
          prompt: logEntry.student_prompt, reply: data.reply, provider: logEntry.provider,
          misconception: logEntry.misconception_detected, flags: data.guardrailFlags || [],
        }).catch(function () { });
      }
      return data;
    }

    function openLesson(topicId, stepOpt) {
      if (!isTeacher && !getAssess("pre")) {
        alert("Em hãy làm Khảo sát đầu vào trước khi bắt đầu các bài khám phá nhé!");
        activeTab = "pretest"; render(); return;
      }
      curTopicId = topicId;
      const p = getProg(topicId);
      curStep = Math.min(seqLen(), stepOpt || p.current_step || 1);
      while (curStep > 1 && !canEnter(curStep)) curStep--;
      p.current_step = curStep;
      stepEnteredAt = Date.now();
      logEvent("lesson_open", { step: curStep, key: stepKeyOf(curStep) });
      activeTab = "lesson";
      draggedInStep = false;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function goStep(nextStep) {
      logEvent("step_leave", { step: curStep, key: stepKeyOf(curStep), ms: Date.now() - stepEnteredAt });
      curStep = Math.min(seqLen(), Math.max(1, nextStep));
      stepEnteredAt = Date.now();
      getProg(curTopicId).current_step = curStep;
      logEvent("step_change", { step: curStep, key: stepKeyOf(curStep) });
      persistProgress();
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // Đèn báo bất biến hình học trực tiếp ngay dưới hình (tự động phát sáng khi học sinh kéo đỉnh!)
    function buildLivePropBadges(m) {
      const pills = ['<span class="gl-lprop">✓ Tổng 4 góc = ' + m.angles.sum + '°</span>'];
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
      const presetOpts = Object.keys(ENGINE.PRESETS).map(function (k) {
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
        + ((opts && opts.phase === "explore") ? "" : '<button type="button" class="gl-chip-t" data-show="ticks">Dấu =</button>'
          + '<button type="button" class="gl-chip-t" data-show="rels">// &amp; ⊥</button>')
        + '</div>'
        + '<div class="gl-canvas-wrap">'
        + '<canvas class="gl-canvas" id="glCanvas" style="height:' + ((opts && opts.height) || 380) + 'px" aria-label="Hình học động AI-GeoLab"></canvas>'
        + '<div class="gl-canvas-tip" id="glPresetHint">✋ Kéo các đỉnh tròn A, B, C, D để quan sát hình thay đổi</div>'
        + '</div>'
        + ((opts && opts.phase === "explore") ? "" : '<div class="gl-live-props" id="glLiveProps"></div>')
        + '<div class="gl-meas-strip" id="glLiveMeas"></div>'
        + '</div>';
    }

    // phase = "explore": Pha 1 – tắt đèn báo tính chất và kí hiệu tự động (bằng nhau, song song, góc vuông)
    function wireGeometryLab(wrap, topic, onAfterAction, phase) {
      const exploring = phase === "explore";
      if (engine) { engine.destroy(); engine = null; }
      const canvas = wrap.querySelector("#glCanvas");
      if (!canvas) return;
      const prog = getProg(curTopicId);
      const journal = getJournal(curTopicId);
      const liveMeasEl = wrap.querySelector("#glLiveMeas");
      const livePropsEl = wrap.querySelector("#glLiveProps");

      function updateLiveMeas(m) {
        lastMeas = m;
        if (livePropsEl) livePropsEl.innerHTML = buildLivePropBadges(m);
        if (!liveMeasEl) return;
        liveMeasEl.innerHTML = '<div class="gl-meas-chip"><b>Độ dài cạnh</b><span>AB=' + m.sides.AB + ' · BC=' + m.sides.BC + '<br>CD=' + m.sides.CD + ' · DA=' + m.sides.DA + '</span></div>'
          + '<div class="gl-meas-chip"><b>Số đo 4 góc</b><span>A=' + m.angles.A + '° · B=' + m.angles.B + '°<br>C=' + m.angles.C + '° · D=' + m.angles.D + '°</span></div>'
          + (exploring ? "" : '<div class="gl-meas-chip sum"><b>Tổng 4 góc</b><span>' + m.angles.sum + '°</span></div>')
          + '<div class="gl-meas-chip"><b>Đường chéo &amp; O</b><span>AC=' + m.diagonals.AC + ' · BD=' + m.diagonals.BD + (m.diagonals.angleO != null ? '<br>∠O=' + m.diagonals.angleO + '° · OA=' + m.diagonals.OA + ', OC=' + m.diagonals.OC : "") + '</span></div>';
      }

      const showCfg = Object.assign({}, topic.defaultShow, { lengths: true, angles: true });
      if (exploring) { showCfg.ticks = false; showCfg.rels = false; }
      engine = ENGINE.create(canvas, {
        preset: topic.preset, show: showCfg,
        onChange: updateLiveMeas,
        onEvent: function (t, pl) { logEvent(t, pl); if (t === "drag" && onAfterAction) onAfterAction(); },
      });
      if (prog.canvas_state) engine.importState(prog.canvas_state);
      if (exploring) { engine.setShow("ticks", false); engine.setShow("rels", false); }

      const sh = engine.getShow();
      wrap.querySelectorAll("[data-show]").forEach(function (b) {
        b.classList.toggle("on", !!sh[b.dataset.show]);
        b.onclick = function () {
          const k = b.dataset.show, next = !engine.getShow()[k];
          engine.setShow(k, next); b.classList.toggle("on", next);
          logEvent("toggle_show", { key: k, value: next });
        };
      });
      wrap.querySelector("#glPresetSel").onchange = function (e) {
        engine.setPreset(e.target.value, exploring ? { ticks: false, rels: false } : null);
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
        const m = engine.getMeasurements();
        // Chỉ nhận lần đo ở HÌNH DẠNG KHÁC các lần trước (lệch cạnh > 0,15 hoặc lệch góc > 3°)
        const same = (prog.measurements || []).some(function (o) {
          if (!o || !o.sides || !o.angles) return false;
          const dS = ["AB", "BC", "CD", "DA"].some(function (k) { return Math.abs((o.sides[k] || 0) - (m.sides[k] || 0)) > 0.15; });
          const dA = ["A", "B", "C", "D"].some(function (k) { return Math.abs((o.angles[k] || 0) - (m.angles[k] || 0)) > 3; });
          return !dS && !dA;
        });
        const spx = this.querySelector("span");
        if (same) {
          logEvent("record_measurement_duplicate", {});
          if (spx) { spx.textContent = "Hình gần giống lần đo trước — kéo sang dáng khác!"; setTimeout(function () { if (spx.isConnected) spx.textContent = "Lưu lần đo này"; }, 1800); }
          return;
        }
        m.step_key = stepKeyOf(curStep);
        m.at = new Date().toISOString();
        prog.measurements = (prog.measurements || []).concat([m]).slice(-60);
        prog.canvas_state = engine.exportState();
        logEvent("record_measurement", m);
        persistProgress();
        const sp = this.querySelector("span");
        if (sp) { sp.textContent = "Đã lưu lần " + prog.measurements.length + " ✓"; setTimeout(function () { if (sp.isConnected) sp.textContent = "Lưu lần đo này"; }, 1300); }
        if (onAfterAction) onAfterAction();
      };
      wrap.querySelector("#glSnapBtn").onclick = async function () {
        journal.snapshot_data = engine.snapshotPng();
        prog.canvas_state = engine.exportState();
        logEvent("snapshot", { preset: engine.getMeasurements().preset });
        persistProgress();
        await persistJournal();
        const sp = this.querySelector("span");
        if (sp) { sp.textContent = "Đã chụp ✓"; setTimeout(function () { sp.textContent = "Chụp hình"; }, 1400); }
        if (onAfterAction) onAfterAction();
      };
      wrap.querySelector("#glResetLab").onclick = function () {
        engine.reset(); prog.canvas_state = null; persistProgress();
      };
    }

    function renderTopBar() {
      const doneTopics = DATA.TOPICS.filter(function (t) { return isTopicDone(getProg(t.id)); }).length;
      if (isTeacher) {
        const condSel = '<select class="gl-sel" id="glPrevCond" title="Xem thử giao diện học sinh theo điều kiện thực nghiệm">'
          + Object.keys(DATA.CONDITIONS).map(function (c) { return '<option value="' + c + '"' + (c === previewCond ? " selected" : "") + '>Xem thử: ' + esc(DATA.CONDITIONS[c].name) + '</option>'; }).join("") + '</select>';
        return '<div class="gl-status-bar">'
          + '<div class="gl-tabs" role="tablist">'
          + '<button type="button" class="gl-tab' + (activeTab === "teacher" ? " on" : "") + '" data-nav="teacher">' + IC.teacher + '<span>Quản lí &amp; Báo cáo Nghiên cứu</span></button>'
          + '<button type="button" class="gl-tab' + (activeTab === "home" || activeTab === "lesson" ? " on" : "") + '" data-nav="home">' + IC.map + '<span>Xem thử hành trình Học sinh</span></button>'
          + '<button type="button" class="gl-tab' + (activeTab === "pretest" || activeTab === "posttest" || activeTab === "rubric" ? " on" : "") + '" data-nav="pretest">' + IC.assess + '<span>Đề Pre/Post &amp; Rubric</span></button>'
          + '</div>'
          + '<div class="gl-status-r">' + condSel + '<span class="gl-pill">AI: ' + esc({ off: "Tắt", limited: "Giới hạn Mức 1–2", full: "Theo pha (tối đa Mức 5)" }[AI_MODE]) + '</span><span class="gl-pill soft">v' + esc(APP_VERSION) + '</span></div></div>';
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
        + '<span class="gl-pill soft">v' + esc(APP_VERSION) + '</span>'
        + '</div></div>';
    }

    // MÀN HÌNH 1: BẢN ĐỒ HÀNH TRÌNH HỌC TẬP
    function renderStudentHome(wrap) {
      stopMedia();
      const preRec = getAssess("pre");
      const postRec = getAssess("post");
      const doneCount = DATA.TOPICS.filter(function (t) { return isTopicDone(getProg(t.id)); }).length;
      const nextTopic = DATA.TOPICS.find(function (t) { return !isTopicDone(getProg(t.id)); }) || DATA.TOPICS[0];
      const nextProg = getProg(nextTopic.id);
      const nextStepNo = Math.min(seqLen(), nextProg.current_step || 1);
      const nextStepName = DATA.STEP_DEFS[stepKeyOf(nextStepNo)].name;

      let heroTag, heroTitle, heroDesc, heroCta, heroAction, heroSkipHtml = "";
      if (!preRec) {
        heroTag = "CHẶNG 1 / 3 · BẮT ĐẦU HÀNH TRÌNH";
        heroTitle = "Chào " + esc(sess.name || "em") + "! Bắt đầu với Khảo sát đầu vào (khoảng 20 phút)";
        heroDesc = "Làm " + DATA.PRETEST.length + " câu trắc nghiệm để ghi nhận điểm xuất phát (chưa học cũng không sao, em cứ làm theo hiểu biết của mình), rồi bắt đầu khám phá chương Tứ giác!";
        heroCta = "Bắt đầu Khảo sát đầu vào →";
        heroAction = "pretest";
        heroSkipHtml = isTeacher ? '<button type="button" class="gl-next-skip" id="glSkipToL1">Hoặc mở ngay Bài 1: Tứ giác</button>' : "";
      } else if (doneCount < 9) {
        heroTag = "CHẶNG 2 / 3 · KHÁM PHÁ CHƯƠNG TỨ GIÁC (" + doneCount + "/9 BÀI)";
        heroTitle = "Tiếp theo: Bài " + nextTopic.order + " – " + esc(nextTopic.title);
        heroDesc = "Em đang ở Bước " + nextStepNo + "/" + seqLen() + " (" + nextStepName + "). Hãy tự dự đoán, kéo thả, đo đạc và tự viết điều em phát hiện!";
        heroCta = (nextProg.completed_steps.length ? "Tiếp tục Bước " + nextStepNo + " →" : "Vào Bài " + nextTopic.order + " ngay →");
        heroAction = "lesson:" + nextTopic.id;
      } else if (!postRec) {
        heroTag = "CHẶNG 3 / 3 · VỀ ĐÍCH";
        heroTitle = "Tuyệt vời! Em đã hoàn thành cả 9 bài khám phá!";
        heroDesc = "Hoàn tất Bài đánh giá sau học tập (" + DATA.POSTTEST.length + " câu) để xem em đã tiến bộ bao nhiêu nhé!";
        heroCta = "Làm Bài đánh giá cuối →";
        heroAction = "posttest";
      } else {
        const gain = Math.round((postRec.score - preRec.score) * 10) / 10;
        heroTag = "🎉 HOÀN THÀNH CHƯƠNG TỨ GIÁC";
        heroTitle = "Xuất sắc " + esc(sess.name || "em") + "! Trước: " + preRec.score + "/10 → Sau: " + postRec.score + "/10 (" + (gain >= 0 ? "+" : "") + gain + ")";
        heroDesc = "Toàn bộ kết quả khám phá của em đã được gửi về trang báo cáo của thầy/cô. Em có thể mở lại bất kỳ bài nào để ôn tập hoặc tải PDF.";
        heroCta = "Xem lại kết quả →";
        heroAction = "posttest";
      }

      const previewBanner = isTeacher
        ? '<div class="gl-consent" style="background:#eff6ff;border-color:#bfdbfe;color:#1e3a8a"><div><b>Chế độ xem thử của Giáo viên:</b> Thầy đang xem đúng giao diện Học sinh. Thao tác xem thử không ghi vào dữ liệu nghiên cứu.</div></div>'
        : "";

      const stagesHtml = '<div class="gl-stages">'
        + '<button type="button" class="gl-stage-card ' + (preRec ? "done" : "active") + '" data-stage="pretest">'
        + '<span class="gl-stage-num">' + (preRec ? "✓" : "1") + '</span>'
        + '<span class="gl-stage-info"><b>Chặng 1 · Khảo sát đầu vào</b><span>' + (preRec ? "Đã xong · " + preRec.score + "/10 điểm" : DATA.PRETEST.length + " câu · Làm đầu tiên") + '</span></span>'
        + '</button>'
        + '<button type="button" class="gl-stage-card ' + (doneCount >= 9 ? "done" : (preRec ? "active" : "")) + '" data-stage="nextlesson">'
        + '<span class="gl-stage-num">' + (doneCount >= 9 ? "✓" : "2") + '</span>'
        + '<span class="gl-stage-info"><b>Chặng 2 · 9 bài khám phá động</b><span>Đã xong ' + doneCount + '/9 bài · Xem video &amp; tương tác</span></span>'
        + '</button>'
        + '<button type="button" class="gl-stage-card ' + (postRec ? "done" : (doneCount >= 9 ? "active" : "")) + '" data-stage="posttest">'
        + '<span class="gl-stage-num">' + (postRec ? "✓" : "3") + '</span>'
        + '<span class="gl-stage-info"><b>Chặng 3 · Đánh giá cuối chương</b><span>' + (postRec ? "Đã xong · " + postRec.score + "/10 điểm" : "Đo sự tiến bộ sau khi học xong") + '</span></span>'
        + '</button></div>';

      const gridHtml = '<div class="gl-sec-hd"><h3>9 bài khám phá chương Tứ giác (Toán 8)</h3><span>Chọn 1 bài để bắt đầu xem video &amp; thí nghiệm</span></div>'
        + '<div class="gl-lesson-grid">'
        + DATA.TOPICS.map(function (t) {
          const tp = getProg(t.id);
          const nDone = (tp.completed_steps || []).length;
          const isDone = nDone >= seqLen();
          const isCur = (t.id === nextTopic.id && !isDone);
          const tv = DATA.VAN_HIELE[t.vanHiele];
          const vhShort = ["", "Nhận biết", "Phân tích", "Suy luận"][t.vanHiele];
          const cta = isDone ? "Hoàn thành ✓" : (nDone > 0 ? "Tiếp Bước " + (tp.current_step || 1) + " →" : "Khám phá →");
          return '<button type="button" class="gl-lcard' + (isDone ? " done" : "") + (isCur ? " current" : "") + '" data-open="' + t.id + '">'
            + '<div class="gl-lcard-top">'
            + '<span class="gl-lcard-svg">' + (SHAPE_SVG[t.id] || SHAPE_SVG.t4) + '</span>'
            + '<span class="gl-pill vh" style="background:' + tv.color + '">' + vhShort + '</span>'
            + '</div>'
            + '<div><h4>Bài ' + t.order + '. ' + esc(t.title) + '</h4>'
            + '<p>' + esc(plainPreview(t.situation).slice(0, 150)) + (plainPreview(t.situation).length > 150 ? "…" : "") + '</p></div>'
            + '<div class="gl-topic-bar"><i style="width:' + Math.round((Math.min(nDone, seqLen()) * 100) / seqLen()) + '%"></i></div>'
            + '<div class="gl-lcard-foot"><span>' + Math.min(nDone, seqLen()) + '/' + seqLen() + ' bước</span><span>' + cta + '</span></div>'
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
      const skipBtn = wrap.querySelector("#glSkipToL1");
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

    // MÀN HÌNH 2: CHU TRÌNH KHÁM PHÁ THEO ĐIỀU KIỆN THỰC NGHIỆM (PS-I: thử trước – dạy sau | I-PS: dạy trước – thử sau)
    function renderLessonStep(wrap) {
      const topic = getTopic(curTopicId);
      const act = getAct(curTopicId);
      const prog = getProg(curTopicId);
      const journal = getJournal(curTopicId);
      const ui = getUi(curTopicId);
      const vh = DATA.VAN_HIELE[topic.vanHiele];
      const doneSet = new Set(prog.completed_steps || []);
      const nextTopicObj = DATA.TOPICS[DATA.TOPICS.findIndex(function (t) { return t.id === curTopicId; }) + 1] || null;
      const key = stepKeyOf(curStep);
      const def = DATA.STEP_DEFS[key];
      const phase = def.phase;
      const N = seqLen();
      const ro = isReadOnly(curStep);
      const dis = ro ? " disabled" : "";
      const cap = aiCap(curStep);
      const canonical = act.hypBlocks.join(" ");
      const pred = DATA.PREDICT[topic.id];
      const meas = prog.measurements || [];
      const MIN_MEAS = 3;

      function aiBtn(lv, label) {
        if (cap < 1) return "";
        return '<button type="button" class="gl-btn sm soft-pr" data-openai="' + Math.min(lv, cap) + '">' + IC.spark + '<span>' + label + '</span></button>';
      }
      function head(badgeIcon, title, lead, rightHtml) {
        return '<div class="gl-step-head"><div><span class="gl-step-badge">' + badgeIcon + ' Bước ' + curStep + ' / ' + N + ' · ' + esc(def.name) + '</span><h3>' + title + '</h3>'
          + (lead ? '<p class="gl-step-lead">' + lead + '</p>' : "") + '</div>' + (rightHtml ? '<div style="display:flex;gap:6px;flex-wrap:wrap">' + rightHtml + '</div>' : "") + '</div>';
      }
      function roNote() {
        return ro ? '<div class="gl-ro-note">🔒 Pha tự khám phá đã khép lại — em chỉ xem lại được, không sửa nữa. Toàn bộ quá trình của em đã được lưu.</div>' : "";
      }

      const phaseTitle = phase === "explore"
        ? '<span class="gl-phase-pill ex">Pha 1 · Tự khám phá</span>'
        : '<span class="gl-phase-pill co">Pha 2 · Củng cố kiến thức</span>';

      const topFocusHtml = '<div class="gl-focus-top">'
        + '<div class="gl-focus-row">'
        + '<div class="gl-focus-title">'
        + '<button type="button" class="gl-btn sm" id="glBackHome">' + IC.back + '<span>Bản đồ</span></button>'
        + '<h2>Bài ' + topic.order + ': ' + esc(topic.title) + '</h2>'
        + '<span class="gl-pill vh" style="background:' + vh.color + '">' + vh.name + '</span>'
        + phaseTitle
        + '</div>'
        + (cap >= 1 ? '<button type="button" class="gl-ai-trigger" id="glOpenAiBtn">' + IC.spark + '<span>Trợ lý AI gợi mở</span></button>' : "")
        + '</div>'
        + '<div class="gl-stepper" role="tablist">'
        + seq().map(function (k, i) {
          const no = i + 1, d = DATA.STEP_DEFS[k], done = doneSet.has(no), open = canEnter(no);
          return '<button type="button" class="gl-st' + (no === curStep ? " on" : "") + (done ? " done" : "") + (open ? "" : " locked") + (d.phase === "consolidate" ? " p2" : "") + '" data-step="' + no + '"' + (open ? "" : ' disabled title="Hoàn thành các bước trước để mở"') + '><b>' + (done ? "✓" : (open ? no : "🔒")) + '</b><span>' + esc(d.short) + '</span></button>';
        }).join("") + '</div></div>';

      let stageBody = "";
      const footLeft = curStep > 1
        ? '<button type="button" class="gl-btn" id="glPrevBtn">← Bước ' + (curStep - 1) + '</button>'
        : '<button type="button" class="gl-btn" id="glBackHome2">← Bản đồ học tập</button>';
      const nextLabel = curStep < N ? "Tiếp: " + DATA.STEP_DEFS[stepKeyOf(curStep + 1)].name + " →" : "";
      let footRight = curStep < N ? '<span class="gl-gate-msg" id="glGateMsg"></span><button type="button" class="gl-btn pr" id="glStepNext" style="padding:11px 20px;font-size:14.5px">' + esc(nextLabel) + '</button>' : "";

      if (key === "situation") {
        stageBody = head("🎬", esc(topic.title) + " trong thực tế", "Xem đoạn phim ngắn và đọc tình huống. Em chưa cần trả lời ngay — hãy nghĩ xem câu hỏi cần khám phá là gì.")
          + '<div id="glIntroVideoHost"></div>'
          + '<div class="gl-recap" style="margin-top:10px"><b>Tình huống:</b> ' + mdInline(topic.situation) + '</div>'
          + '<details class="gl-mission-more"><summary>Kiến thức nền cần nhớ</summary><div class="gl-mission-more-body"><p style="margin:0">' + mdInline(topic.prerequisites) + '</p></div></details>';

      } else if (key === "predict") {
        const pr = journal.prediction || {};
        const locked = !!pr.locked;
        stageBody = head("🤔", "Em dự đoán thế nào?", "Hãy tự dự đoán <b>trước khi đo</b>. Dự đoán sai cũng không sao — các nhà toán học cũng thường đoán sai rồi tự kiểm tra lại!")
          + '<div class="gl-q-stage"><div class="gl-q-title">' + mdInline(pred.q) + '</div>'
          + '<div class="gl-qopts">' + pred.o.map(function (opt, oi) {
            return '<label class="gl-qopt"><input type="radio" name="glPred" value="' + oi + '"' + (pr.choice === oi ? " checked" : "") + (locked ? " disabled" : "") + '><span>' + ["A", "B", "C", "D"][oi] + '. ' + mdInline(opt) + '</span></label>';
          }).join("") + '</div></div>'
          + '<div class="gl-jf"><label for="glPredWhy">Vì sao em nghĩ vậy? <i>(viết bằng lời của em, bắt buộc)</i></label>'
          + '<textarea id="glPredWhy" rows="3"' + (locked ? " disabled" : "") + ' placeholder="Ví dụ: Em nghĩ vậy vì…">' + esc(pr.reason || "") + '</textarea></div>'
          + (locked
            ? '<div class="gl-ok-note">✓ Dự đoán của em đã được lưu lúc ' + esc(new Date(pr.at).toLocaleTimeString("vi-VN")) + '. Ở các bước sau em sẽ tự kiểm tra xem dự đoán này đúng hay chưa.</div>'
            : '<button type="button" class="gl-btn ok" id="glSavePred">Lưu dự đoán (sau khi lưu sẽ không sửa được)</button>');

      } else if (key === "explore" || key === "practice") {
        const isPractice = key === "practice";
        stageBody = head(isPractice ? "✋" : "🔬",
          isPractice ? "Thực hành: quan sát kiến thức vừa học trên nhiều hình" : "Kéo thả, đo đạc và tự tìm ra điều luôn đúng",
          isPractice
            ? "Kéo các đỉnh để tạo nhiều hình dạng khác nhau, lưu ít nhất " + MIN_MEAS + " lần đo và ghi lại điều em quan sát được."
            : "Kéo các đỉnh sang nhiều vị trí thật khác nhau (cả trường hợp đặc biệt), lưu ít nhất " + MIN_MEAS + " lần đo. Hãy tự so sánh các số đo — phần mềm sẽ không nói trước đáp án!",
          aiBtn(2, "Hỏi AI cách quan sát"))
          + roNote()
          + '<div class="gl-checklist" id="glExpChk"></div>'
          + '<div class="gl-split-2"><div>' + buildGeometryLabHtml(topic, { height: 360, hlRec: meas.length < MIN_MEAS, phase: phase }) + '</div>'
          + '<div><div class="gl-slot-grid" id="glSlotGrid"></div>'
          + '<div class="gl-jf"><label for="jObs">Em quan sát được gì? Đại lượng nào thay đổi, đại lượng nào không đổi? <i>(viết bằng lời của em, bắt buộc)</i></label>'
          + '<textarea id="jObs" rows="4"' + dis + ' placeholder="Ví dụ: Khi em kéo đỉnh A, các góc… nhưng…">' + esc(journal.observations) + '</textarea></div>'
          + '</div></div>';

      } else if (key === "hypothesis") {
        const hist = journal.hypothesis_history || [];
        const ownAttempt = hist.some(function (h) { return h.source === "typed"; });
        let chips = act.hypBlocks.map(function (t) { return { t: t, ok: true }; })
          .concat(act.obsCards.filter(function (c) { return !c.ok; }).map(function (c) { return { t: c.text, ok: false }; }));
        chips = chips.filter(function (_, i) { return i % 2 === 0; }).concat(chips.filter(function (_, i) { return i % 2 === 1; }));
        stageBody = head("💡", "Phát biểu giả thuyết của em",
          "Dựa vào các lần đo, em hãy tự viết một câu nêu điều em cho là <b>luôn đúng</b>. Viết bằng lời của em, chưa cần chính xác tuyệt đối.",
          aiBtn(1, "Hỏi AI gợi mở"))
          + roNote()
          + (journal.observations ? '<div class="gl-recap"><b>Em đã quan sát:</b> ' + mdInline(journal.observations) + '</div>' : "")
          + '<div class="gl-jf"><label for="jHyp">Giả thuyết của em:</label>'
          + '<textarea id="jHyp" rows="3"' + dis + ' placeholder="Ví dụ: Em cho rằng trong mọi … thì …">' + esc(journal.hypothesis) + '</textarea></div>'
          + (ro ? "" : '<button type="button" class="gl-btn ok" id="glSaveHyp">Lưu giả thuyết</button> ')
          + (hist.length ? '<div class="gl-hist"><b>Các phiên bản em đã lưu (' + hist.length + '):</b><ol>' + hist.map(function (h) { return '<li>' + mdInline(h.text) + ' <small>(' + esc(srcLabel(h.source)) + ')</small></li>'; }).join("") + '</ol></div>' : "")
          + (ro ? "" : (ownAttempt
            ? '<details class="gl-mission-more" id="glHypHelp"' + (ui.hypHelpOpen ? " open" : "") + '><summary>Em bí? Mở mảnh ghép gợi ý (có cả mảnh sai — hãy chọn cẩn thận)</summary><div class="gl-mission-more-body"><div class="gl-build-chips">'
              + chips.map(function (c, i) { return '<button type="button" class="gl-bchip" data-hchip="' + i + '">+ ' + mdInline(c.t) + '</button>'; }).join("")
              + '</div><small style="color:#64748b">Chạm mảnh ghép để thêm vào ô giả thuyết, rồi sửa lại cho đúng ý em và bấm “Lưu giả thuyết”.</small></div></details>'
            : '<p class="gl-hint-sm">💬 Mảnh ghép gợi ý sẽ mở sau khi em đã tự viết và lưu ít nhất một giả thuyết.</p>'));

      } else if (key === "verify") {
        const verChips = ["Kéo thành góc rất nhọn", "Kéo thành góc rất tù", "Kéo về trường hợp đặc biệt", "Kéo hình thật dẹt / thật dài", "Đổi sang hình khác để tìm phản ví dụ"];
        stageBody = head("🧪", "Kiểm chứng: giả thuyết của em có đúng với MỌI hình không?",
          "Hãy cố tìm một hình làm giả thuyết <b>sai</b>. Nếu tìm được, em sửa giả thuyết; nếu không tìm được, em giữ giả thuyết.",
          aiBtn(2, "Hỏi AI cách kiểm chứng"))
          + roNote()
          + '<div class="gl-split-2"><div>' + buildGeometryLabHtml(topic, { height: 340, phase: phase }) + '</div><div>'
          + '<div class="gl-jf"><label for="jHypV">Giả thuyết em đang kiểm tra (có thể sửa):</label><textarea id="jHypV" rows="3"' + dis + '>' + esc(journal.hypothesis) + '</textarea></div>'
          + '<div class="gl-mini-h">1. Em đã thử những cách nào?</div><div class="gl-build-chips" style="margin-bottom:8px">'
          + verChips.map(function (vc) { const on = (journal.verification_chips || []).indexOf(vc) >= 0; return '<button type="button" class="gl-bchip' + (on ? " used" : "") + '" style="padding:5px 10px;font-size:12.5px" data-vchip="' + esc(vc) + '"' + dis + '>' + (on ? "✓ " : "+ ") + esc(vc) + '</button>'; }).join("")
          + '</div><div class="gl-jf"><label for="jVerT">Em đã thử những trường hợp nào và thấy gì? <i>(bắt buộc)</i></label><textarea id="jVerT" rows="3"' + dis + ' placeholder="Ví dụ: Em kéo góc A rất nhọn thì…">' + esc(journal.verification_text || "") + '</textarea></div>'
          + '<div class="gl-mini-h">2. Kết luận kiểm chứng:</div><div class="gl-verdict-row">'
          + '<button type="button" class="gl-verdict-btn' + (journal.verdict === "keep" ? " on" : "") + '" data-verdict="keep"' + dis + '>✅ Giữ giả thuyết<br><small style="font-weight:500">Em không tìm được hình nào làm nó sai</small></button>'
          + '<button type="button" class="gl-verdict-btn warn' + (journal.verdict === "revise" ? " on" : "") + '" data-verdict="revise"' + dis + '>🔄 Sửa giả thuyết<br><small style="font-weight:500">Em tìm được trường hợp chưa đúng</small></button>'
          + '</div>' + (ro ? "" : '<button type="button" class="gl-btn sm ok" id="glSaveHypV" style="margin-top:8px">Lưu giả thuyết đã sửa</button>')
          + '<details class="gl-mission-more" style="margin-top:10px"><summary>Tự kiểm tra thêm: nhận định nào LUÔN đúng? (có nhận định sai)</summary><div class="gl-mission-more-body"><div class="gl-obs-list">'
          + act.obsCards.map(function (c) {
            const picked = (journal.obs_cards_picked || []).indexOf(c.id) >= 0, trap = (journal.obs_cards_trap || []).indexOf(c.id) >= 0;
            return '<button type="button" class="gl-obs-card' + (picked ? " sel" : "") + (trap ? " trap" : "") + '" data-obs="' + c.id + '"' + dis + '><span class="gl-obs-box">' + (picked ? "✓" : (trap ? "!" : "")) + '</span><span>' + mdInline(c.text) + (trap && c.hint ? '<div class="gl-trap-hint">💡 ' + esc(c.hint) + '</div>' : "") + '</span></button>';
          }).join("") + '</div></div></details>'
          + (ro ? "" : '<p class="gl-hint-sm">⚠️ Sau bước này, Pha tự khám phá sẽ khép lại: dự đoán, quan sát và giả thuyết của em được giữ nguyên để so sánh với kiến thức chuẩn.</p>')
          + '</div></div>';

      } else if (key === "compare") {
        const prd = journal.prediction || {};
        const hist2 = journal.hypothesis_history || [];
        const selfOpts = [["same", "Giống kiến thức chuẩn"], ["missing", "Đúng ý chính nhưng còn thiếu / thừa điều kiện"], ["wrong", "Chưa đúng"]];
        const perm = [2, 0, 3, 1].filter(function (i) { return i < act.proofSteps.length; });
        for (let pi = 0; pi < act.proofSteps.length; pi++) if (perm.indexOf(pi) < 0) perm.push(pi);
        stageBody = head("⚖️", "Đối chiếu với kiến thức chuẩn và giải thích",
          "Bây giờ em mới xem kiến thức chuẩn. Hãy so sánh với dự đoán và giả thuyết của chính em.", aiBtn(4, "AI gợi ý lập luận"))
          + '<div class="gl-cmp-grid">'
          + '<div class="gl-cmp-box"><b>1. Dự đoán ban đầu của em</b>' + (prd.locked ? (mdInline(pred.o[prd.choice] || "") + (prd.choice === pred.k ? ' <span class="gl-pill ok">Đúng</span>' : ' <span class="gl-pill warn">Chưa đúng</span>') + '<div class="gl-cmp-sub">Lí do: ' + mdInline(prd.reason || "") + '</div>') : "<i>(không có)</i>") + '</div>'
          + '<div class="gl-cmp-box"><b>2. Giả thuyết cuối cùng của em</b>' + (journal.final_hypothesis ? mdInline(journal.final_hypothesis) : "<i>(không có)</i>") + (hist2.length > 1 ? '<div class="gl-cmp-sub">Em đã sửa giả thuyết ' + (hist2.length - 1) + ' lần.</div>' : "") + '</div>'
          + '<div class="gl-cmp-box std"><b>3. Kiến thức chuẩn (SGK)</b>' + mdInline(canonical) + '</div>'
          + '</div>'
          + '<div class="gl-mini-h">Giả thuyết của em so với kiến thức chuẩn:</div><div class="gl-mood-row">'
          + selfOpts.map(function (o) { return '<button type="button" class="gl-mood-btn' + (journal.compare_self === o[0] ? " on" : "") + '" data-cself="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join("") + '</div>'
          + '<div class="gl-jf"><label for="jCmp">Giống / khác ở đâu? Nếu dự đoán ban đầu chưa đúng, vì sao lúc đầu em nghĩ vậy? <i>(bắt buộc)</i></label><textarea id="jCmp" rows="3">' + esc(journal.compare_text || "") + '</textarea></div>'
          + '<div class="gl-mini-h">Vì sao kết luận luôn đúng? Chạm các thẻ theo đúng thứ tự chứng minh:</div>'
          + '<div class="gl-proof-list" id="glProofList">'
          + perm.map(function (origIdx) {
            const pos = ui.proofOrder.indexOf(origIdx); let cls = pos >= 0 ? " picked" : "";
            if (ui.proofChecked && pos >= 0) cls += (pos === origIdx ? " right" : " wrong");
            return '<button type="button" class="gl-proof-card' + cls + '" data-pidx="' + origIdx + '"><span class="gl-pnum">' + (pos >= 0 ? (pos + 1) : "?") + '</span><span>' + mdInline(act.proofSteps[origIdx]) + '</span></button>';
          }).join("") + '</div>'
          + '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><button type="button" class="gl-btn soft-ok" id="glCheckProof">✓ Kiểm tra thứ tự</button><button type="button" class="gl-btn sm" id="glResetProof">Xếp lại</button><span id="glProofMsg" style="font-size:13px;font-weight:700"></span></div>'
          + '<div class="gl-jf"><label for="jExpT">Giải thích lại bằng lời của em vì sao kết luận đúng với MỌI hình (không chỉ những hình em đã đo) <i>(bắt buộc)</i>:</label><textarea id="jExpT" rows="3">' + esc(journal.explanation_typed || "") + '</textarea></div>'
          + '<details class="gl-mission-more"><summary>Mục tiêu của bài học</summary><div class="gl-mission-more-body"><ul>' + topic.objectives.map(function (o) { return "<li>" + mdInline(o) + "</li>"; }).join("") + '</ul></div></details>';

      } else if (key === "lecture") {
        stageBody = head("📘", "Kiến thức mới của bài học", "Đọc kĩ kiến thức chuẩn và các bước chứng minh, sau đó giải thích lại bằng lời của em.", aiBtn(4, "Hỏi AI về lập luận"))
          + '<div class="gl-cmp-box std" style="margin-bottom:10px"><b>Kiến thức chuẩn (SGK)</b>' + mdInline(canonical) + '</div>'
          + '<div class="gl-mini-h">Chứng minh:</div><ol class="gl-lecture-proof">' + act.proofSteps.map(function (s) { return "<li>" + mdInline(s) + "</li>"; }).join("") + '</ol>'
          + '<details class="gl-mission-more"><summary>Mục tiêu của bài học</summary><div class="gl-mission-more-body"><ul>' + topic.objectives.map(function (o) { return "<li>" + mdInline(o) + "</li>"; }).join("") + '</ul></div></details>'
          + '<div class="gl-jf"><label for="jExpT">Giải thích lại bằng lời của em vì sao kết luận đúng với MỌI hình <i>(bắt buộc)</i>:</label><textarea id="jExpT" rows="3">' + esc(journal.explanation_typed || "") + '</textarea></div>';

      } else if (key === "generalize") {
        const cl = act.cloze;
        if (ui.clozeVals.length !== cl.answers.length) ui.clozeVals = cl.answers.map(function () { return ""; });
        const renderedCloze = esc(cl.tpl).replace(/\{(\d+)\}/g, function (_, idxStr) {
          const idx = Number(idxStr), val = ui.clozeVals[idx] || "……"; let cls = "gl-blank" + (ui.clozeActive === idx ? " active" : "");
          if (ui.clozeChecked) cls += (ui.clozeVals[idx] === cl.answers[idx] ? " ok" : " bad");
          return '<button type="button" class="' + cls + '" data-blank="' + idx + '">' + esc(val) + '</button>';
        });
        const moods = ["😊 Em tự làm được phần lớn", "🤔 Em thấy khó ở bước chứng minh", "😅 Em cần thầy/cô giảng thêm phần này"];
        stageBody = head("🏆", "Chạm chọn từ khoá điền vào ô trống để chốt kiến thức", "Hoàn thiện phát biểu chuẩn rồi cho thầy/cô biết cảm nhận của em.",
          '<button type="button" class="gl-btn sm" id="glPdfBtn">' + IC.pdf + '<span>Xuất Nhật kí PDF</span></button>')
          + '<div class="gl-cloze-box" id="glClozeBox">' + renderedCloze + '</div>'
          + '<div class="gl-mini-h">Chọn từ khoá điền vào ô đang sáng:</div>'
          + '<div class="gl-word-bank">' + cl.bank.map(function (w) { return '<button type="button" class="gl-wchip" data-word="' + esc(w) + '">' + esc(w) + '</button>'; }).join("") + '</div>'
          + '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px"><button type="button" class="gl-btn soft-ok" id="glCheckCloze">✓ Kiểm tra phát biểu</button><span id="glClozeMsg" style="font-size:13px;font-weight:700"></span></div>'
          + '<div class="gl-mini-h">Cảm nhận của em về bài học này:</div>'
          + '<div class="gl-mood-row">' + moods.map(function (md) { return '<button type="button" class="gl-mood-btn' + (journal.difficulties === md ? " on" : "") + '" data-mood="' + esc(md) + '">' + esc(md) + '</button>'; }).join("") + '</div>';

      } else {
        // VẬN DỤNG – trắc nghiệm từng câu
        const qs = topic.applyQuiz, qTotal = qs.length;
        if (ui.quizDone) {
          const rightCnt = qs.filter(function (q, i) { return ui.quizAns[i] === q.k; }).length;
          const score10 = Math.round((rightCnt * 100) / qTotal) / 10;
          stageBody = head("🎯", "Kết quả phần Vận dụng — Bài " + topic.order + ": " + esc(topic.title), "")
            + '<div class="gl-celebrate" style="margin-top:0;padding:24px"><div><div style="font-size:28px;margin-bottom:6px">' + (score10 >= 9 ? "⭐⭐⭐" : (score10 >= 6 ? "⭐⭐" : "⭐")) + '</div>'
            + '<h4 style="font-size:20px">Em đạt ' + score10 + '/10 điểm (' + rightCnt + '/' + qTotal + ' câu đúng)</h4>'
            + '<p style="margin-top:4px">Quá trình khám phá và kết quả của em đã được lưu về trang của thầy/cô.</p></div>'
            + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="gl-btn" id="glPdfBtn2">' + IC.pdf + '<span>Tải Nhật kí PDF</span></button>'
            + (nextTopicObj ? '<button type="button" class="gl-btn pr" id="glGoNextTopic" style="padding:11px 18px;font-size:14.5px">Sang Bài ' + nextTopicObj.order + ': ' + esc(nextTopicObj.title) + ' →</button>'
              : '<button type="button" class="gl-btn pr" id="glGoPostBtn" style="padding:11px 18px;font-size:14.5px">Sang Chặng 3: Đánh giá cuối →</button>')
            + '</div></div>';
          footRight = '<button type="button" class="gl-btn soft-pr" id="glBackHome3">Về Bản đồ học tập</button>';
        } else {
          const qi = Math.min(qTotal - 1, Math.max(0, ui.quizIdx)), q = qs[qi], chosen = ui.quizAns[qi], answered = chosen != null;
          stageBody = head("🎯", "Câu " + (qi + 1) + " / " + qTotal, "")
            + '<div class="gl-q-prog"><div class="gl-q-bar"><i style="width:' + Math.round(((qi + (answered ? 1 : 0)) * 100) / qTotal) + '%"></i></div><b style="font-size:13px;color:#4527a0">' + (qi + 1) + '/' + qTotal + '</b></div>'
            + '<div class="gl-q-stage"><div class="gl-q-title">' + mdInline(q.q) + '</div><div class="gl-atiles">' + q.o.map(function (opt, oi) {
              let cls = "gl-atile";
              if (answered) { if (oi === q.k) cls += " ok"; else if (oi === chosen) cls += " bad"; }
              return '<button type="button" class="' + cls + '" data-qopt="' + oi + '"' + (answered ? " disabled" : "") + '><span class="gl-ak">' + ["A", "B", "C", "D"][oi] + '</span><span>' + mdInline(opt) + '</span></button>';
            }).join("") + '</div>'
            + (answered ? '<div class="gl-q-fb ' + (chosen === q.k ? "ok" : "bad") + '"><b>' + (chosen === q.k ? "✅ Chính xác! " : "💡 Chưa đúng — ") + '</b>' + mdInline(q.exp) + '</div>' : "")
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

      // ---- Điều hướng chung ----
      wrap.querySelector("#glBackHome").onclick = async function () { await persistJournal(); activeTab = "home"; render(); };
      const bh2 = wrap.querySelector("#glBackHome2"), bh3 = wrap.querySelector("#glBackHome3");
      if (bh2) bh2.onclick = function () { activeTab = "home"; render(); };
      if (bh3) bh3.onclick = function () { activeTab = "home"; render(); };
      const prevBtn = wrap.querySelector("#glPrevBtn");
      if (prevBtn) prevBtn.onclick = async function () { await persistJournal(); goStep(curStep - 1); };
      const nextBtn = wrap.querySelector("#glStepNext");
      if (nextBtn) nextBtn.onclick = async function () {
        const why = stepGateReason(key);
        if (why && !isTeacher) {
          const gm = wrap.querySelector("#glGateMsg");
          if (gm) gm.textContent = why;
          logEvent("gate_blocked", { key: key, reason: why });
          return;
        }
        if (key === "verify" && !journal.phase1_locked) {
          journal.final_hypothesis = (journal.hypothesis || "").trim();
          journal.phase1_locked = true;
          journal.phase1_locked_at = new Date().toISOString();
          logEvent("phase1_locked", { versions: (journal.hypothesis_history || []).length });
        }
        markStepDone(curStep);
        if (engine) prog.canvas_state = engine.exportState();
        persistProgress();
        await persistJournal();
        goStep(curStep + 1);
      };
      wrap.querySelectorAll("[data-step]").forEach(function (b) {
        b.onclick = async function () {
          const n = Number(b.dataset.step);
          if (!canEnter(n)) return;
          await persistJournal(); goStep(n);
        };
      });
      const aiTrig = wrap.querySelector("#glOpenAiBtn");
      if (aiTrig) aiTrig.onclick = function () { openAiDrawer(); };
      wrap.querySelectorAll("[data-openai]").forEach(function (b) { b.onclick = function () { openAiDrawer(Number(b.dataset.openai) || 1); }; });

      // ---- Media ----
      stopMedia();
      if (key === "situation" && global.KHGeoLabVideo) {
        const vHost = wrap.querySelector("#glIntroVideoHost");
        if (vHost) videoPlayer = global.KHGeoLabVideo.create(vHost, topic.id, { onComplete: function () { logEvent("watch_intro_video", { topic: topic.id }); } });
      } else if (key === "explore" || key === "practice" || key === "verify") {
        wireGeometryLab(wrap, topic, refreshLabSide, phase);
        refreshLabSide();
      }
      function refreshLabSide() {
        const m2 = prog.measurements || [];
        const chk = wrap.querySelector("#glExpChk");
        if (chk) {
          chk.innerHTML = '<span class="gl-chk-pill' + (m2.length >= MIN_MEAS ? " done" : "") + '">' + (m2.length >= MIN_MEAS ? "✓" : "1.") + ' Lưu ít nhất ' + MIN_MEAS + ' lần đo ở các hình dạng khác nhau (' + m2.length + '/' + MIN_MEAS + ')</span>'
            + '<span class="gl-chk-pill' + (String(journal.observations || "").trim().length >= 15 ? " done" : "") + '">' + (String(journal.observations || "").trim().length >= 15 ? "✓" : "2.") + ' Viết điều em quan sát được</span>';
        }
        const sg = wrap.querySelector("#glSlotGrid");
        if (sg) {
          const last = m2.slice(-3);
          sg.innerHTML = [0, 1, 2].map(function (idx) {
            const m = last[idx];
            if (!m) return '<div class="gl-slot"><b>Lần đo</b>Kéo hình sang dáng mới rồi bấm "Lưu lần đo này"</div>';
            return '<div class="gl-slot filled"><b>✓ Lần đo #' + (m2.length - last.length + idx + 1) + '</b>AB=' + m.sides.AB + ', BC=' + m.sides.BC + ', CD=' + m.sides.CD + ', DA=' + m.sides.DA
              + '<br>Â=' + m.angles.A + '°, B̂=' + m.angles.B + '°, Ĉ=' + m.angles.C + '°, D̂=' + m.angles.D + '°<br>AC=' + m.diagonals.AC + ', BD=' + m.diagonals.BD + (m.diagonals.angleO != null ? ', ∠O=' + m.diagonals.angleO + '°' : "") + '</div>';
          }).join("");
        }
      }

      // ---- Tương tác từng bước ----
      if (key === "predict" && !(journal.prediction && journal.prediction.locked)) {
        const sp = wrap.querySelector("#glSavePred");
        if (sp) sp.onclick = async function () {
          const chosenEl = wrap.querySelector('input[name="glPred"]:checked');
          const reason = (wrap.querySelector("#glPredWhy").value || "").trim();
          const gm = wrap.querySelector("#glGateMsg");
          if (!chosenEl) { if (gm) gm.textContent = "Em hãy chọn một dự đoán."; return; }
          if (reason.length < 10) { if (gm) gm.textContent = "Em hãy viết lí do (ít nhất một câu ngắn)."; return; }
          const choice = Number(chosenEl.value);
          journal.prediction = { choice: choice, correct: choice === pred.k, reason: reason, at: new Date().toISOString(), locked: true };
          logEvent("prediction_saved", { choice: choice, correct: choice === pred.k, reason_len: reason.length });
          if (!isTeacher) apiData("save_prediction", { topic_id: curTopicId, choice: choice, correct: choice === pred.k, reason: reason, question: pred.q }).catch(function () { });
          await persistJournal();
          render();
        };
      }
      if (key === "explore" || key === "practice") {
        const obsTa = wrap.querySelector("#jObs");
        if (obsTa && !ro) obsTa.oninput = function () { journal.observations = obsTa.value; refreshLabSide(); };
      }
      if (key === "hypothesis" && !ro) {
        const hypTa = wrap.querySelector("#jHyp");
        if (hypTa) hypTa.oninput = function () { journal.hypothesis = hypTa.value; };
        const sh = wrap.querySelector("#glSaveHyp");
        if (sh) sh.onclick = async function () {
          const txt = (hypTa.value || "").trim();
          const gm = wrap.querySelector("#glGateMsg");
          if (txt.length < 15) { if (gm) gm.textContent = "Giả thuyết cần ít nhất một câu hoàn chỉnh."; return; }
          saveHypVersion(txt, ui.hypUsedChips ? "blocks" : "typed");
          ui.hypUsedChips = false;
          await persistJournal();
          render();
        };
        const det = wrap.querySelector("#glHypHelp");
        if (det) det.addEventListener("toggle", function () { ui.hypHelpOpen = det.open; if (det.open) logEvent("hyp_scaffold_opened", {}); });
        let chipList = act.hypBlocks.map(function (t) { return { t: t, ok: true }; }).concat(act.obsCards.filter(function (c) { return !c.ok; }).map(function (c) { return { t: c.text, ok: false }; }));
        chipList = chipList.filter(function (_, i) { return i % 2 === 0; }).concat(chipList.filter(function (_, i) { return i % 2 === 1; }));
        wrap.querySelectorAll("[data-hchip]").forEach(function (b) {
          b.onclick = function () {
            const c = chipList[Number(b.dataset.hchip)];
            if (!c) return;
            hypTa.value = (hypTa.value ? hypTa.value.trim() + " " : "") + plainPreviewKeepMath(c.t);
            journal.hypothesis = hypTa.value;
            journal.hyp_blocks_used = true;
            ui.hypUsedChips = true;
            b.classList.add("used");
            logEvent("hyp_chip_used", { correct_piece: c.ok });
          };
        });
      }
      if (key === "verify" && !ro) {
        const hv = wrap.querySelector("#jHypV");
        if (hv) hv.oninput = function () { journal.hypothesis = hv.value; };
        const vt = wrap.querySelector("#jVerT");
        if (vt) vt.oninput = function () { journal.verification_text = vt.value; };
        wrap.querySelectorAll("[data-vchip]").forEach(function (b) {
          b.onclick = function () {
            const lbl = b.dataset.vchip, arr = journal.verification_chips || [];
            const i = arr.indexOf(lbl);
            if (i >= 0) arr.splice(i, 1); else arr.push(lbl);
            journal.verification_chips = arr;
            b.classList.toggle("used", i < 0);
            b.textContent = (i < 0 ? "✓ " : "+ ") + lbl;
          };
        });
        wrap.querySelectorAll("[data-verdict]").forEach(function (b) {
          b.onclick = function () {
            journal.verdict = b.dataset.verdict;
            wrap.querySelectorAll("[data-verdict]").forEach(function (x) { x.classList.toggle("on", x === b); });
            logEvent("verdict", { verdict: journal.verdict });
          };
        });
        const shv = wrap.querySelector("#glSaveHypV");
        if (shv) shv.onclick = async function () {
          const txt = (hv.value || "").trim();
          if (txt.length < 15) return;
          const changed = saveHypVersion(txt, "revised");
          await persistJournal();
          shv.textContent = changed ? "✓ Đã lưu phiên bản mới" : "Giả thuyết chưa thay đổi";
          setTimeout(function () { shv.textContent = "Lưu giả thuyết đã sửa"; }, 1500);
        };
        wrap.querySelectorAll("[data-obs]").forEach(function (btn) {
          btn.onclick = function () {
            const c = act.obsCards.find(function (x) { return x.id === btn.dataset.obs; });
            if (!c) return;
            const picked = journal.obs_cards_picked || [], trap = journal.obs_cards_trap || [];
            if (c.ok) { const i = picked.indexOf(c.id); if (i >= 0) picked.splice(i, 1); else picked.push(c.id); }
            else if (trap.indexOf(c.id) < 0) trap.push(c.id);
            journal.obs_cards_picked = picked; journal.obs_cards_trap = trap;
            logEvent(c.ok ? "obs_card_pick" : "obs_card_trap", { card: c.id });
            persistJournal().then(render);
          };
        });
      }
      if (key === "compare" || key === "lecture") {
        const et = wrap.querySelector("#jExpT");
        if (et) et.oninput = function () { journal.explanation_typed = et.value; };
      }
      if (key === "compare") {
        const ct = wrap.querySelector("#jCmp");
        if (ct) ct.oninput = function () { journal.compare_text = ct.value; };
        wrap.querySelectorAll("[data-cself]").forEach(function (b) {
          b.onclick = function () {
            journal.compare_self = b.dataset.cself;
            wrap.querySelectorAll("[data-cself]").forEach(function (x) { x.classList.toggle("on", x === b); });
            logEvent("compare_self", { value: journal.compare_self });
          };
        });
        wrap.querySelectorAll("[data-pidx]").forEach(function (b) {
          b.onclick = function () {
            const origIdx = Number(b.dataset.pidx), pos = ui.proofOrder.indexOf(origIdx);
            if (pos >= 0) ui.proofOrder.splice(pos, 1); else ui.proofOrder.push(origIdx);
            ui.proofChecked = false;
            render();
          };
        });
        const rp = wrap.querySelector("#glResetProof");
        if (rp) rp.onclick = function () { ui.proofOrder = []; ui.proofChecked = false; render(); };
        const cp = wrap.querySelector("#glCheckProof");
        if (cp) cp.onclick = function () {
          if (ui.proofOrder.length < act.proofSteps.length) {
            wrap.querySelector("#glProofMsg").innerHTML = '<span style="color:#d97706">Em hãy chạm đủ ' + act.proofSteps.length + ' thẻ theo thứ tự trước nhé!</span>';
            return;
          }
          ui.proofChecked = true;
          const allOk = ui.proofOrder.every(function (origIdx, pos) { return origIdx === pos; });
          journal.proof_attempts = (journal.proof_attempts || 0) + 1;
          journal.proof_order = ui.proofOrder.slice();
          journal.proof_correct = allOk;
          logEvent("proof_check", { correct: allOk, attempt: journal.proof_attempts });
          persistJournal();
          render();
          const msg = root.querySelector("#glProofMsg");
          if (msg) msg.innerHTML = allOk ? '<span style="color:#059669">✅ Đúng thứ tự!</span>' : '<span style="color:#dc2626">💡 Có thẻ chưa đúng thứ tự (viền đỏ) — em thử xếp lại nhé.</span>';
        };
      }
      if (key === "generalize") {
        const cl7 = act.cloze;
        const syncConclusion = function () { journal.conclusion = cl7.tpl.replace(/\{(\d+)\}/g, function (_, s) { return ui.clozeVals[Number(s)] || "…"; }); };
        wrap.querySelectorAll("[data-blank]").forEach(function (b) { b.onclick = function () { ui.clozeActive = Number(b.dataset.blank); ui.clozeChecked = false; render(); }; });
        wrap.querySelectorAll("[data-word]").forEach(function (b) {
          b.onclick = function () {
            ui.clozeVals[ui.clozeActive] = b.dataset.word;
            ui.clozeChecked = false;
            const nextEmpty = ui.clozeVals.findIndex(function (v) { return !v; });
            if (nextEmpty >= 0) ui.clozeActive = nextEmpty;
            syncConclusion();
            render();
          };
        });
        const cc = wrap.querySelector("#glCheckCloze");
        if (cc) cc.onclick = function () {
          ui.clozeChecked = true;
          syncConclusion();
          const allOk = cl7.answers.every(function (a, i) { return ui.clozeVals[i] === a; });
          journal.cloze_attempts = (journal.cloze_attempts || 0) + 1;
          journal.cloze_correct = allOk;
          logEvent("cloze_check", { correct: allOk, attempt: journal.cloze_attempts });
          persistJournal();
          render();
          const msg = root.querySelector("#glClozeMsg");
          if (msg) msg.innerHTML = allOk ? '<span style="color:#059669">🏆 Chính xác!</span>' : '<span style="color:#dc2626">💡 Ô viền đỏ chưa khớp — em chọn lại nhé.</span>';
        };
        wrap.querySelectorAll("[data-mood]").forEach(function (b) {
          b.onclick = function () {
            journal.difficulties = b.dataset.mood;
            wrap.querySelectorAll("[data-mood]").forEach(function (x) { x.classList.toggle("on", x === b); });
          };
        });
        const pdf1 = wrap.querySelector("#glPdfBtn");
        if (pdf1) pdf1.onclick = exportJournalPdf;
      }
      if (key === "apply") {
        const qs8 = topic.applyQuiz;
        wrap.querySelectorAll("[data-qopt]").forEach(function (b) { b.onclick = function () { ui.quizAns[ui.quizIdx] = Number(b.dataset.qopt); render(); }; });
        const nqb = wrap.querySelector("#glNextQuizBtn");
        if (nqb) nqb.onclick = async function () {
          if (ui.quizIdx < qs8.length - 1) { ui.quizIdx++; render(); return; }
          ui.quizDone = true;
          const right = qs8.filter(function (q, i) { return ui.quizAns[i] === q.k; }).length;
          const sc = Math.round((right * 100) / qs8.length) / 10;
          markStepDone(curStep);
          persistProgress();
          await persistAssessment(curTopicId, "apply", sc, ui.quizAns, null);
          render();
        };
        const pdf2 = wrap.querySelector("#glPdfBtn2");
        if (pdf2) pdf2.onclick = exportJournalPdf;
        const gnt = wrap.querySelector("#glGoNextTopic"), gpt = wrap.querySelector("#glGoPostBtn");
        if (gnt) gnt.onclick = function () { openLesson(nextTopicObj.id, 1); };
        if (gpt) gpt.onclick = function () { activeTab = "post"; render(); };
      }

      renderMath(wrap.querySelector("#glStepStage"));
    }

    // MÀN HÌNH 3: KHẢO SÁT ĐẦU VÀO / ĐÁNH GIÁ CUỐI / RUBRIC
    // Mỗi đề chỉ được nộp MỘT lần; học sinh không được xem đáp án đúng (tránh "học từ đề" giữa pre và post).
    function renderAssessScreen(wrap, mode) {
      stopMedia();
      const preRec = getAssess("pre");
      const postRec = getAssess("post");

      function buildTestCard(title, kind, items, rec) {
        const locked = !!(rec && rec.score != null) && !isTeacher;
        return '<div class="gl-card gl-anim-in">'
          + '<div class="gl-card-h"><h3>' + title + ' (' + items.length + ' câu)</h3>'
          + (rec && rec.score != null ? '<span class="gl-pill ok">Đã nộp: ' + rec.score + '/10</span>' : '<span class="gl-pill warn">Chưa làm</span>') + '</div>'
          + (locked ? '<div class="gl-ok-note">Em đã nộp bài này. Kết quả đã gửi về thầy/cô; mỗi bài chỉ được làm một lần.</div>'
            : '<p class="gl-hint-sm">Em đọc kĩ và chọn một đáp án cho mỗi câu. Không cần vội, cũng không cần hỏi bạn — đây là để thầy/cô biết em đang ở đâu.</p>')
          + (locked ? "" : items.map(function (it, idx) {
            const chosen = rec && rec.answers ? rec.answers[it.id] : null;
            return '<div class="gl-qitem" data-tk="' + kind + '" data-id="' + it.id + '"><div style="font-size:14.5px;font-weight:700;color:#0f172a"><span>Câu ' + (idx + 1) + '. ' + mdInline(it.q) + '</span>'
              + (isTeacher ? ' <span class="gl-pill vh" style="background:' + DATA.VAN_HIELE[it.vh].color + '">VH' + it.vh + ' · ' + esc((DATA.TEST_PARTS || {})[it.part] || "") + '</span>' : "") + '</div>'
              + '<div class="gl-qopts">' + it.o.map(function (opt, oi) {
                return '<label class="gl-qopt"><input type="radio" name="' + kind + '_' + it.id + '" value="' + oi + '"' + (chosen === oi ? " checked" : "") + '><span>' + ["A", "B", "C", "D"][oi] + '. ' + mdInline(opt) + '</span></label>';
              }).join("") + '</div></div>';
          }).join(""))
          + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px">'
          + '<button type="button" class="gl-btn" id="glAssessBack">← Về Bản đồ học tập</button>'
          + (locked ? "" : '<button type="button" class="gl-btn pr" data-subtest="' + kind + '" style="padding:10px 20px;font-size:14.5px">Nộp bài</button>')
          + '</div></div>';
      }

      const rubricCard = '<div class="gl-card gl-anim-in"><div class="gl-card-h"><h3>Bảng tiêu chí Rubric 8 năng lực khám phá × 4 mức hành vi</h3>'
        + '<button type="button" class="gl-btn sm" id="glAssessBack">← Về Bản đồ</button></div>'
        + '<p class="gl-hint-sm">Thầy/cô chấm Rubric dựa trên Nhật kí khám phá của em.</p>'
        + '<div style="overflow:auto"><table class="gl-rubric-tbl"><thead><tr><th style="width:190px">Tiêu chí</th><th>Mức 1 · Chưa đạt</th><th>Mức 2 · Đạt một phần</th><th>Mức 3 · Đạt yêu cầu</th><th>Mức 4 · Thành thạo</th></tr></thead><tbody>'
        + DATA.RUBRIC.map(function (c, i) {
          return '<tr><td><b>TC' + (i + 1) + '. ' + esc(c.name) + '</b></td>' + c.levels.map(function (d) { return "<td>" + esc(d) + "</td>"; }).join("") + '</tr>';
        }).join("") + '</tbody></table></div></div>';

      const switcher = '<div class="gl-subtabs" role="tablist">'
        + '<button type="button" class="gl-subtab' + (mode === "pretest" ? " on" : "") + '" data-asub="pretest">1. Khảo sát đầu vào' + (preRec ? " · " + preRec.score + "/10" : "") + '</button>'
        + '<button type="button" class="gl-subtab' + (mode === "posttest" ? " on" : "") + '" data-asub="posttest">2. Đánh giá sau học tập' + (postRec ? " · " + postRec.score + "/10" : "") + '</button>'
        + '<button type="button" class="gl-subtab' + (mode === "rubric" ? " on" : "") + '" data-asub="rubric">3. Bảng tiêu chí Rubric</button>'
        + '</div>';

      wrap.innerHTML = switcher + (mode === "pretest"
        ? buildTestCard("Chặng 1 · Khảo sát đầu vào", "pre", DATA.PRETEST, preRec)
        : (mode === "posttest" ? buildTestCard("Chặng 3 · Đánh giá sau học tập", "post", DATA.POSTTEST, postRec) : rubricCard));

      wrap.querySelectorAll("[data-asub]").forEach(function (b) { b.onclick = function () { activeTab = b.dataset.asub; render(); }; });
      const bk = wrap.querySelector("#glAssessBack");
      if (bk) bk.onclick = function () { activeTab = "home"; render(); };
      wrap.querySelectorAll("[data-subtest]").forEach(function (btn) {
        btn.onclick = async function () {
          const kind = btn.dataset.subtest;
          const items = kind === "pre" ? DATA.PRETEST : DATA.POSTTEST;
          let right = 0; const ans = {}, parts = {}; let blank = 0;
          items.forEach(function (it) {
            const el = wrap.querySelector('input[name="' + kind + '_' + it.id + '"]:checked');
            const v = el ? Number(el.value) : -1;
            if (v < 0) blank++;
            ans[it.id] = v;
            const ok = v === it.k;
            if (ok) right++;
            parts[it.part] = parts[it.part] || { right: 0, total: 0 };
            parts[it.part].total++;
            if (ok) parts[it.part].right++;
          });
          if (blank && !confirm("Em còn " + blank + " câu chưa chọn đáp án. Em vẫn muốn nộp bài? (Mỗi bài chỉ được nộp một lần)")) return;
          if (!blank && !confirm("Em chắc chắn nộp bài? Mỗi bài chỉ được nộp một lần.")) return;
          const sc = Math.round((right * 100) / items.length) / 10;
          await persistAssessment(kind, kind, sc, Object.assign({ _parts: parts, _blank: blank }, ans), null);
          alert("Em đã nộp bài. Cảm ơn em! Kết quả đã gửi về thầy/cô.");
          activeTab = "home";
          render();
        };
      });
      renderMath(wrap);
    }

    // NGĂN KÉO TRỢ LÝ AI TRƯỢT BÊN PHẢI
    function ensureAiDrawer() {
      let ov = document.getElementById("glAiDrawerOv");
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
    function closeAiDrawer() { aiDrawerOpen = false; const ov = document.getElementById("glAiDrawerOv"); if (ov) ov.hidden = true; }
    function openAiDrawer(lv) {
      const cap = aiCap(curStep);
      if (cap < 1) return;
      curAiLevel = Math.min(cap, Math.max(1, lv || curAiLevel || 1));
      aiDrawerOpen = true;
      logEvent("ai_drawer_open", { level: curAiLevel, cap: cap });
      renderAiDrawer();
    }
    // Câu hỏi gợi ý nhanh: ở Pha 1 chỉ dùng câu hỏi CHUNG (không lộ tính chất cần khám phá)
    const GENERIC_PROMPTS = [
      "Em nên kéo đỉnh nào và kéo thế nào để quan sát tốt hơn?",
      "Em nên so sánh những số đo nào với nhau?",
      "Làm sao để biết điều em thấy có đúng với MỌI hình không?",
    ];

    function renderAiDrawer() {
      const ov = ensureAiDrawer();
      ov.hidden = !aiDrawerOpen;
      if (!aiDrawerOpen) return;
      const topic = getTopic(curTopicId);
      const logs = (state.ai_logs || []).filter(function (l) { return l.topic_id === curTopicId; });
      const cap = aiCap(curStep);
      const levels = []; for (let lv0 = 1; lv0 <= cap; lv0++) levels.push(lv0);
      const prompts = phaseOf(curStep) === "explore" ? GENERIC_PROMPTS : topic.quickPrompts;

      ov.innerHTML = '<div class="gl-ai-panel gl-anim-in">'
        + '<div class="gl-card-h"><h3>' + IC.spark + 'Trợ lý AI gợi mở</h3><button type="button" class="gl-btn sm" id="glCloseAi">Đóng ✕</button></div>'
        + '<p class="gl-ai-head-sub">Bài ' + topic.order + ': ' + esc(topic.title) + ' · Bước ' + curStep + '/' + seqLen() + ' — AI chỉ gợi mở, không nói đáp án'
        + (phaseOf(curStep) === "explore" ? ' (đang ở Pha tự khám phá: tối đa Mức ' + cap + ')' : "") + '</p>'
        + '<div class="gl-ai-modes">'
        + levels.map(function (lv) {
          return '<button type="button" class="gl-ai-m' + (lv === curAiLevel ? " on" : "") + '" data-ailvl="' + lv + '">Mức ' + lv + '</button>';
        }).join("") + '</div>'
        + '<div class="gl-ai-desc" id="glAiDesc"><b>' + esc(DATA.SCAFFOLD_MODES[curAiLevel].name) + ':</b> ' + esc(DATA.SCAFFOLD_MODES[curAiLevel].desc) + '</div>'
        + '<div class="gl-ai-feed" id="glAiFeed">'
        + (!logs.length
          ? '<div class="gl-msg ai"><div class="gl-msg-h"><span>Trợ lý AI-GeoLab</span><span>Sẵn sàng</span></div>Em đang làm <b>Bước ' + curStep + ' (' + DATA.STEP_DEFS[stepKeyOf(curStep)].name + ')</b>. Bấm 1 câu gợi ý bên dưới hoặc hỏi AI nhé!</div>'
          : logs.map(function (l) {
            return '<div class="gl-msg stu"><div class="gl-msg-h"><span>Em · Bước ' + l.step_no + '</span></div>' + mdInline(l.student_prompt) + '</div>'
              + '<div class="gl-msg ai"><div class="gl-msg-h"><span>AI · Mức ' + l.scaffolding_level + ' (' + esc(l.mode) + ')</span></div>'
              + (l.misconception_detected ? '<div style="margin-bottom:5px"><span class="gl-pill warn">Cần kiểm chứng lại: ' + esc(l.misconception_detected) + '</span></div>' : "")
              + mdInline(l.ai_reply) + '</div>';
          }).join(""))
        + '</div>'
        + '<div class="gl-ai-quick">' + prompts.map(function (qp) {
          return '<button type="button" class="gl-ai-q" data-qprompt="' + esc(qp) + '">↳ ' + esc(qp) + '</button>';
        }).join("") + '</div>'
        + '<form class="gl-ai-form" id="glAiForm"><textarea class="gl-ai-in" id="glAiIn" placeholder="Gõ câu hỏi của em…" rows="2"></textarea><button type="submit" class="gl-btn pr" id="glAiSend">' + IC.send + '<span>Gửi</span></button></form>'
        + '</div>';

      const feed = ov.querySelector("#glAiFeed");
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
        const btn = ov.querySelector("#glAiSend"), sp = btn.querySelector("span");
        btn.disabled = true; if (sp) sp.textContent = "Đang gợi ý…";
        try { await askAi(txt); renderAiDrawer(); }
        catch (ex) { alert(ex.server ? ex.message : "Không kết nối được AI: " + ex.message); btn.disabled = false; if (sp) sp.textContent = "Gửi"; }
      }
      ov.querySelector("#glAiForm").onsubmit = function (e) { e.preventDefault(); const inp = ov.querySelector("#glAiIn"), txt = inp.value.trim(); inp.value = ""; sendAi(txt); };
      ov.querySelectorAll("[data-qprompt]").forEach(function (b) { b.onclick = function () { sendAi(b.dataset.qprompt); }; });
    }

    function render() {
      root.innerHTML = renderTopBar() + '<div id="glBody"></div>';
      root.querySelectorAll("[data-nav]").forEach(function (b) {
        b.onclick = function () { closeAiDrawer(); activeTab = b.dataset.nav; render(); };
      });
      const pc = root.querySelector("#glPrevCond");
      if (pc) pc.onchange = function () { previewCond = pc.value; uiMem = {}; curStep = 1; render(); };
      const body = root.querySelector("#glBody");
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
    const root = document.getElementById("glAppRoot");
    if (root) mount(root);
  });
})(window);
