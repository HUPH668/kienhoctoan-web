// POST /api/geolab-data : Cầu nối dữ liệu thực Supabase cho AI-GeoLab (được bảo vệ bởi cookie phiên đã ký)
import { env } from "../_lib.js";
import { getGeolabSession, getDbKey } from "../_geolab-auth.js";

const JSON_HDR = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "private, no-store",
};

// Ảnh chụp hình học: chỉ nhận đúng dạng canvas.toDataURL("image/png"), tối đa ~1,5 MB.
// Giá trị khác (vd. chuỗi có dấu " để chèn thuộc tính HTML) bị bỏ, tránh chèn script vào trang giáo viên.
const SNAP_RE = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/;
const SNAP_MAX = 2000000;
const safeSnapshot = (v) => (typeof v === "string" && v.length <= SNAP_MAX && SNAP_RE.test(v) ? v : null);

// Giới hạn kích thước (chống gửi dữ liệu khổng lồ làm đầy DB):
// - cả thân request tối đa MAX_BODY byte (đủ cho ảnh chụp SNAP_MAX + nhật kí);
// - chữ: cắt bớt theo LEN (không báo lỗi, để học sinh không mất bài);
// - dữ liệu JSON (trạng thái hình, payload sự kiện, đáp án…): quá giới hạn thì trả 413.
const MAX_BODY = 2500000;
const LEN = { id: 40, short: 80, mid: 300, ai: 4000, text: 5000 };
const txt = (v, max) => String(v ?? "").slice(0, max);
class TooBig extends Error {}
function jsonCap(v, max, dflt) {
  if (v == null) return dflt;
  if (JSON.stringify(v).length > max) throw new TooBig();
  return v;
}
// Đọc thân request, dừng ngay khi vượt MAX_BODY (kể cả khi không có Content-Length). Trả null nếu quá lớn.
async function readBody(request) {
  if (Number(request.headers.get("content-length") || 0) > MAX_BODY) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    if (n > MAX_BODY) { try { await reader.cancel(); } catch { /* bỏ qua */ } return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(n);
  let o = 0;
  for (const c of chunks) { all.set(c, o); o += c.byteLength; }
  return new TextDecoder().decode(all);
}

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HDR });
}

async function sbRpc(context, fn, args) {
  const { url, key } = env(context);
  const r = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(args || {}),
  });
  if (!r.ok) {
    const txt = await r.text().catch(() => "");
    throw new Error(`RPC ${fn} (${r.status}): ${txt.slice(0, 160)}`);
  }
  return r.json();
}

export async function onRequestPost(context) {
  const sess = await getGeolabSession(context);
  if (!sess) return jsonRes({ error: "Phiên AI-GeoLab đã hết hạn hoặc chưa mở khoá." }, 401);

  const raw = await readBody(context.request);
  if (raw === null) return jsonRes({ error: "Dữ liệu gửi lên quá lớn." }, 413);
  let body;
  try { body = JSON.parse(raw); } catch (e) { return jsonRes({ error: "Dữ liệu không hợp lệ." }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return jsonRes({ error: "Dữ liệu không hợp lệ." }, 400);

  const action = String(body.action || "");
  // p_key riêng cho từng vai: RPC học sinh dùng GEOLAB_DB_KEY, RPC giáo viên dùng GEOLAB_DB_TEACHER_KEY
  let pKey = getDbKey(context, "student");
  if (!pKey) return jsonRes({ error: "AI-GeoLab chưa được cấu hình trên máy chủ." }, 503);

  try {
    // --- Các hành động của Học sinh (chỉ đọc/ghi đúng pid trong cookie đã ký) ---
    if (action === "student_state") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, preview: true });
      const data = await sbRpc(context, "geolab_r_state", { p_key: pKey, p_pid: sess.pid });
      return jsonRes(data);
    }

    if (action === "save_progress") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_save_progress", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: txt(body.topic_id || "t1", LEN.id),
        p_current_step: Number(body.current_step) || 1,
        p_completed_steps: Array.isArray(body.completed_steps) ? body.completed_steps.slice(0, 20).map(Number) : [],
        p_van_hiele: Number(body.van_hiele) || 1,
        p_max_ai_level: Number(body.max_ai_level) || 0,
        p_ai_requests: Number(body.ai_requests) || 0,
        p_independent: !!body.independent,
        p_canvas_state: jsonCap(body.canvas_state || null, 50000, null),
        p_measurements: Array.isArray(body.measurements) ? jsonCap(body.measurements.slice(-30), 60000, []) : [],
      });
      return jsonRes(data);
    }

    if (action === "save_journal") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_save_journal", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: txt(body.topic_id || "t1", LEN.id),
        p_observations: txt(body.observations, LEN.text),
        p_hypothesis: txt(body.hypothesis, LEN.text),
        p_verification: txt(body.verification_method, LEN.text),
        p_survey_results: txt(body.survey_results, LEN.text),
        p_conclusion: txt(body.conclusion, LEN.text),
        p_explanation: txt(body.explanation, LEN.text),
        p_difficulties: txt(body.difficulties, LEN.text),
        p_ai_level_used: Number(body.ai_level_used) || 0,
        p_snapshot: safeSnapshot(body.snapshot_data),
      });
      return jsonRes(data);
    }

    if (action === "save_assessment") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_save_assessment", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: txt(body.topic_id || "pre", LEN.id),
        p_kind: txt(body.kind || "apply", LEN.id),
        p_score: body.score != null ? Number(body.score) : null,
        p_answers: jsonCap(body.answers || {}, 20000, {}),
        p_rubric_ai: jsonCap(body.rubric_ai || null, 10000, null),
      });
      return jsonRes(data);
    }

    if (action === "save_prediction") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_log_event", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: txt(body.topic_id || "t1", LEN.id),
        p_step_no: 2,
        p_event_type: "prediction_locked",
        p_payload: {
          choice: jsonCap(body.choice, 100, null),
          correct: !!body.correct,
          reason: txt(body.reason, LEN.text),
          question: txt(body.question, LEN.mid * 3),
        },
      });
      return jsonRes(data);
    }

    if (action === "log_event") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_log_event", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: txt(body.topic_id || "t1", LEN.id),
        p_step_no: Number(body.step_no) || 1,
        p_event_type: txt(body.event_type || "action", LEN.short),
        p_payload: jsonCap(body.payload || {}, 8000, {}),
      });
      return jsonRes(data);
    }

    if (action === "log_ai") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_log_ai", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: txt(body.topic_id || "t1", LEN.id),
        p_step_no: Number(body.step_no) || 1,
        p_level: Number(body.level) || 1,
        p_mode: txt(body.mode || "Gợi mở", LEN.short),
        p_prompt: txt(body.prompt, LEN.ai),
        p_reply: txt(body.reply, LEN.ai),
        p_provider: txt(body.provider || "orchestrator", LEN.short),
        p_misconception: txt(body.misconception, LEN.mid),
        p_flags: Array.isArray(body.flags) ? body.flags.slice(0, 20).map((f) => txt(f, LEN.short)) : [],
      });
      return jsonRes(data);
    }

    // --- Các hành động dành riêng cho Giáo viên / Nghiên cứu sinh ---
    if (sess.role !== "teacher") {
      return jsonRes({ error: "Chức năng này chỉ dành cho vai trò Giáo viên." }, 403);
    }
    pKey = getDbKey(context, "teacher");
    if (!pKey) return jsonRes({ error: "AI-GeoLab chưa được cấu hình trên máy chủ." }, 503);

    if (action === "teacher_analytics") {
      const data = await sbRpc(context, "geolab_r_analytics", {
        p_key: pKey,
        p_class: body.className ? txt(body.className, LEN.short) : null,
      });
      return jsonRes(data);
    }

    if (action === "teacher_student_detail") {
      const data = await sbRpc(context, "geolab_r_student_detail", {
        p_key: pKey,
        p_pid: txt(body.studentId, LEN.id),
      });
      return jsonRes(data);
    }

    if (action === "teacher_grade_rubric") {
      const data = await sbRpc(context, "geolab_r_grade_rubric", {
        p_key: pKey,
        p_pid: txt(body.studentId, LEN.id),
        p_topic_id: txt(body.topicId || "t1", LEN.id),
        p_rubric: jsonCap(body.rubric || {}, 10000, {}),
        p_note: txt(body.note, LEN.text),
      });
      return jsonRes(data);
    }

    if (action === "teacher_delete_participant") {
      const data = await sbRpc(context, "geolab_r_delete_participant", {
        p_key: pKey,
        p_pid: txt(body.studentId, LEN.id),
      });
      return jsonRes(data);
    }

    if (action === "teacher_export") {
      const data = await sbRpc(context, "geolab_r_export", {
        p_key: pKey,
        p_dataset: txt(body.dataset || "summary", LEN.id),
        p_class: body.className ? txt(body.className, LEN.short) : null,
      });
      return jsonRes({ rows: data });
    }

    return jsonRes({ error: "Hành động không được hỗ trợ." }, 400);
  } catch (err) {
    if (err instanceof TooBig) return jsonRes({ error: "Dữ liệu gửi lên quá lớn." }, 413);
    // Chi tiết lỗi (có thể chứa nội dung trả về từ Supabase) chỉ ghi vào log máy chủ, không gửi ra trình duyệt
    console.error("geolab-data", action, String((err && err.message) || err).slice(0, 300));
    return jsonRes({ error: "Máy chủ đang bận, chưa lưu hoặc tải được dữ liệu. Em thử lại sau ít phút nhé." }, 500);
  }
}
