// Dùng chung cho /api/dang-ky và /api/dang-nhap: kiểm mã Cloudflare Turnstile ở máy chủ,
// và đọc thân request JSON có giới hạn kích thước.
export const JSON_HDR = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
export const res = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: JSON_HDR });

export async function turnstileOk(context, token) {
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

// Trả { body } khi hợp lệ, hoặc { fail: Response } khi quá 4 KB / không phải JSON object.
export async function readJson(context) {
  const raw = await context.request.text();
  if (raw.length > 4096) return { fail: res({ error: "Dữ liệu không hợp lệ." }, 413) };
  let b;
  try { b = JSON.parse(raw); } catch (_) { return { fail: res({ error: "Dữ liệu không hợp lệ." }, 400) }; }
  if (!b || typeof b !== "object" || Array.isArray(b)) return { fail: res({ error: "Dữ liệu không hợp lệ." }, 400) };
  return { body: b };
}
