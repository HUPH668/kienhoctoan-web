// POST /api/dang-ky : đăng ký tài khoản học sinh online, có kiểm Cloudflare Turnstile để chặn bot.
// Trình duyệt gửi { p_name, p_grade, p_pin, p_phone, p_center, p_courses, turnstile }.
// Máy chủ kiểm Turnstile (TURNSTILE_SECRET) rồi mới gọi RPC student_register_online kèm khoá máy chủ REG_DB_KEY.
import { env } from "../_lib.js";

const JSON_HDR = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const res = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: JSON_HDR });
const str = (v, max) => (v == null ? null : String(v).slice(0, max));

async function turnstileOk(context, token) {
  const secret = String((context.env || {}).TURNSTILE_SECRET || "");
  if (!secret || !token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", String(token).slice(0, 2048));
  const ip = context.request.headers.get("CF-Connecting-IP");
  if (ip) form.append("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const d = await r.json();
    return !!(d && d.success);
  } catch (e) {
    console.error("turnstile verify failed", e && e.message);
    return false;
  }
}

export async function onRequestPost(context) {
  const e = context.env || {};
  if (!e.TURNSTILE_SECRET || !e.REG_DB_KEY) {
    console.error("dang-ky: thiếu biến môi trường", !e.TURNSTILE_SECRET ? "TURNSTILE_SECRET" : "", !e.REG_DB_KEY ? "REG_DB_KEY" : "");
    return res({ error: "Đăng ký online đang bảo trì. Em thử lại sau hoặc liên hệ thầy cô nhé." }, 503);
  }
  const raw = await context.request.text();
  if (raw.length > 4096) return res({ error: "Dữ liệu không hợp lệ." }, 413);
  let b;
  try { b = JSON.parse(raw); } catch (_) { return res({ error: "Dữ liệu không hợp lệ." }, 400); }
  if (!b || typeof b !== "object") return res({ error: "Dữ liệu không hợp lệ." }, 400);

  if (!(await turnstileOk(context, b.turnstile))) {
    return res({ error: "Chưa xác minh được em là người thật. Em tải lại trang rồi thử lại nhé." }, 403);
  }

  const courses = Array.isArray(b.p_courses) ? b.p_courses.slice(0, 40).map((x) => String(x).slice(0, 40)) : null;
  const args = {
    p_name: str(b.p_name, 120),
    p_grade: Number.isFinite(+b.p_grade) && b.p_grade !== null && b.p_grade !== "" ? Math.trunc(+b.p_grade) : null,
    p_pin: str(b.p_pin, 12),
    p_phone: str(b.p_phone, 20),
    p_center: Number.isFinite(+b.p_center) && +b.p_center > 0 ? Math.trunc(+b.p_center) : null,
    p_courses: courses,
    p_key: e.REG_DB_KEY,
  };
  const { url, key } = env(context);
  try {
    const r = await fetch(`${url}/rest/v1/rpc/student_register_online`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    const txt = await r.text();
    if (!r.ok) {
      console.error("dang-ky rpc", r.status, txt.slice(0, 200));
      return res({ error: "Chưa đăng ký được. Em thử lại sau ít phút nhé." }, 502);
    }
    const d = JSON.parse(txt);
    return res(d, d && d.error ? 400 : 200);
  } catch (err) {
    console.error("dang-ky", err && err.message);
    return res({ error: "Chưa đăng ký được. Em thử lại sau ít phút nhé." }, 502);
  }
}
