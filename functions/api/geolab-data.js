// POST /api/geolab-data : Cầu nối dữ liệu thực Supabase cho AI-GeoLab (được bảo vệ bởi cookie phiên đã ký)
import { env } from "../_lib.js";
import { getGeolabSession, getDbKey } from "../_geolab-auth.js";

const JSON_HDR = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "private, no-store",
};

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

  let body = {};
  try { body = await context.request.json(); } catch (e) { return jsonRes({ error: "Dữ liệu không hợp lệ." }, 400); }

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
        p_topic_id: String(body.topic_id || "t1"),
        p_current_step: Number(body.current_step) || 1,
        p_completed_steps: Array.isArray(body.completed_steps) ? body.completed_steps.map(Number) : [],
        p_van_hiele: Number(body.van_hiele) || 1,
        p_max_ai_level: Number(body.max_ai_level) || 0,
        p_ai_requests: Number(body.ai_requests) || 0,
        p_independent: !!body.independent,
        p_canvas_state: body.canvas_state || null,
        p_measurements: Array.isArray(body.measurements) ? body.measurements.slice(-30) : [],
      });
      return jsonRes(data);
    }

    if (action === "save_journal") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_save_journal", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: String(body.topic_id || "t1"),
        p_observations: String(body.observations || ""),
        p_hypothesis: String(body.hypothesis || ""),
        p_verification: String(body.verification_method || ""),
        p_survey_results: String(body.survey_results || ""),
        p_conclusion: String(body.conclusion || ""),
        p_explanation: String(body.explanation || ""),
        p_difficulties: String(body.difficulties || ""),
        p_ai_level_used: Number(body.ai_level_used) || 0,
        p_snapshot: body.snapshot_data || null,
      });
      return jsonRes(data);
    }

    if (action === "save_assessment") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_save_assessment", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: String(body.topic_id || "pre"),
        p_kind: String(body.kind || "apply"),
        p_score: body.score != null ? Number(body.score) : null,
        p_answers: body.answers || {},
        p_rubric_ai: body.rubric_ai || null,
      });
      return jsonRes(data);
    }

    if (action === "save_prediction") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_log_event", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: String(body.topic_id || "t1"),
        p_step_no: 2,
        p_event_type: "prediction_locked",
        p_payload: {
          choice: body.choice,
          correct: !!body.correct,
          reason: String(body.reason || ""),
          question: String(body.question || ""),
        },
      });
      return jsonRes(data);
    }

    if (action === "log_event") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_log_event", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: String(body.topic_id || "t1"),
        p_step_no: Number(body.step_no) || 1,
        p_event_type: String(body.event_type || "action"),
        p_payload: body.payload || {},
      });
      return jsonRes(data);
    }

    if (action === "log_ai") {
      if (sess.role !== "student" || !sess.pid) return jsonRes({ ok: true, skipped: "teacher_preview" });
      const data = await sbRpc(context, "geolab_r_log_ai", {
        p_key: pKey,
        p_pid: sess.pid,
        p_topic_id: String(body.topic_id || "t1"),
        p_step_no: Number(body.step_no) || 1,
        p_level: Number(body.level) || 1,
        p_mode: String(body.mode || "Gợi mở"),
        p_prompt: String(body.prompt || ""),
        p_reply: String(body.reply || ""),
        p_provider: String(body.provider || "orchestrator"),
        p_misconception: String(body.misconception || ""),
        p_flags: Array.isArray(body.flags) ? body.flags.map(String) : [],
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
        p_class: body.className || null,
      });
      return jsonRes(data);
    }

    if (action === "teacher_student_detail") {
      const data = await sbRpc(context, "geolab_r_student_detail", {
        p_key: pKey,
        p_pid: String(body.studentId || ""),
      });
      return jsonRes(data);
    }

    if (action === "teacher_grade_rubric") {
      const data = await sbRpc(context, "geolab_r_grade_rubric", {
        p_key: pKey,
        p_pid: String(body.studentId || ""),
        p_topic_id: String(body.topicId || "t1"),
        p_rubric: body.rubric || {},
        p_note: String(body.note || ""),
      });
      return jsonRes(data);
    }

    if (action === "teacher_delete_participant") {
      const data = await sbRpc(context, "geolab_r_delete_participant", {
        p_key: pKey,
        p_pid: String(body.studentId || ""),
      });
      return jsonRes(data);
    }

    if (action === "teacher_export") {
      const data = await sbRpc(context, "geolab_r_export", {
        p_key: pKey,
        p_dataset: String(body.dataset || "summary"),
        p_class: body.className || null,
      });
      return jsonRes({ rows: data });
    }

    return jsonRes({ error: "Hành động không được hỗ trợ." }, 400);
  } catch (err) {
    return jsonRes({ error: String((err && err.message) || err) }, 500);
  }
}
