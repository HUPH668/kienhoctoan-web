// POST /api/quen-pin : học sinh quên SBD / mã PIN, gửi yêu cầu cho thầy cô đặt lại PIN.
// Trình duyệt gửi { ident, note, turnstile }. Máy chủ kiểm Turnstile rồi gọi RPC
// student_request_pin_reset(p_ident, p_note, p_ip, p_key): p_ip lấy từ CF-Connecting-IP (để DB giới hạn số lần mỗi IP),
// p_key = REG_DB_KEY nên DB tin p_ip. Trình duyệt không gọi thẳng RPC này (tránh dò họ tên / SBD hàng loạt).
// RPC không trả họ tên; chỉ trả SBD khi em tra đúng số điện thoại đã đăng ký.
import { env } from "../_lib.js";
import { res, turnstileOk, readJson } from "../_turnstile.js";

const FAIL = "Chưa gửi được yêu cầu. Em thử lại sau ít phút hoặc nhắn Zalo thầy nhé.";

export async function onRequestPost(context) {
  const e = context.env || {};
  if (!e.TURNSTILE_SECRET || !e.REG_DB_KEY) {
    console.error("quen-pin: thiếu biến môi trường", !e.TURNSTILE_SECRET ? "TURNSTILE_SECRET" : "", !e.REG_DB_KEY ? "REG_DB_KEY" : "");
    return res({ error: "Tính năng lấy lại mã PIN đang bảo trì. Em nhắn Zalo thầy nhé." }, 503);
  }
  const { body: b, fail } = await readJson(context);
  if (fail) return fail;
  if (!(await turnstileOk(context, b.turnstile))) {
    return res({ error: "Chưa xác minh được em là người thật. Em tích lại ô xác minh rồi thử lại nhé." }, 403);
  }
  const args = {
    p_ident: String(b.ident ?? "").slice(0, 120),
    p_note: b.note == null ? null : String(b.note).slice(0, 200),
    p_ip: context.request.headers.get("CF-Connecting-IP") || null,
    p_key: e.REG_DB_KEY,
  };
  const { url, key } = env(context);
  try {
    const r = await fetch(`${url}/rest/v1/rpc/student_request_pin_reset`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    const txt = await r.text();
    if (!r.ok) {
      console.error("quen-pin rpc", r.status, txt.slice(0, 200));
      return res({ error: FAIL }, 502);
    }
    const d = JSON.parse(txt);
    return res(d, d && d.error ? 400 : 200);
  } catch (err) {
    console.error("quen-pin", err && err.message);
    return res({ error: FAIL }, 502);
  }
}
