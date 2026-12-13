// POST /api/dang-nhap : đăng nhập học sinh SAU KHI đã qua Cloudflare Turnstile.
// Trình duyệt chỉ dùng đường này khi RPC student_login (gọi thẳng) trả need_captcha,
// tức tài khoản đã sai PIN từ 3 lần hoặc IP đang sai nhiều. Chỉ lần thử đã xác minh mới có thể khoá tài khoản.
// Trình duyệt gửi { code, pin, turnstile }. Máy chủ kiểm Turnstile rồi gọi RPC
// student_login(p_code, p_pin, p_ip, p_key): p_ip lấy từ CF-Connecting-IP của request gốc
// (Supabase chỉ thấy IP của Cloudflare), p_key = REG_DB_KEY nên DB tin p_ip.
import { env } from "../_lib.js";
import { res, turnstileOk, readJson } from "../_turnstile.js";

const FAIL = "Chưa đăng nhập được. Em thử lại sau ít phút nhé.";

export async function onRequestPost(context) {
  const e = context.env || {};
  if (!e.TURNSTILE_SECRET || !e.REG_DB_KEY) {
    console.error("dang-nhap: thiếu biến môi trường", !e.TURNSTILE_SECRET ? "TURNSTILE_SECRET" : "", !e.REG_DB_KEY ? "REG_DB_KEY" : "");
    return res({ error: "Đăng nhập đang bảo trì. Em thử lại sau ít phút nhé." }, 503);
  }
  const { body: b, fail } = await readJson(context);
  if (fail) return fail;
  if (!(await turnstileOk(context, b.turnstile))) {
    return res({ error: "Chưa xác minh được em là người thật. Em tích lại ô xác minh rồi thử lại nhé.", need_captcha: true }, 403);
  }
  const args = {
    p_code: String(b.code ?? "").slice(0, 20),
    p_pin: String(b.pin ?? "").slice(0, 12),
    p_ip: context.request.headers.get("CF-Connecting-IP") || null,
    p_key: e.REG_DB_KEY,
  };
  const { url, key } = env(context);
  try {
    const r = await fetch(`${url}/rest/v1/rpc/student_login`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    const txt = await r.text();
    if (!r.ok) {
      console.error("dang-nhap rpc", r.status, txt.slice(0, 200));
      return res({ error: FAIL }, 502);
    }
    const d = JSON.parse(txt);
    return res(d, d && d.token ? 200 : 400);
  } catch (err) {
    console.error("dang-nhap", err && err.message);
    return res({ error: FAIL }, 502);
  }
}
