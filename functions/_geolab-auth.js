// Xác thực mật khẩu truy cập tiện ích nghiên cứu AI-GeoLab (chạy phía máy chủ, cookie HttpOnly ký HMAC-SHA256)
export const GEOLAB_COOKIE = "kht_geolab_auth";

export function getGeolabPasscode(context) {
  const envPass = context && context.env && context.env.GEOLAB_PASSCODE;
  return String(envPass || "123456").trim();
}

async function signToken(passcode) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode("kht-geolab-research-gate-v1:" + passcode),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode("geolab-access-ok:" + passcode));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  const sa = String(a || ""), sb = String(b || "");
  let diff = sa.length ^ sb.length;
  const len = Math.max(sa.length, sb.length);
  for (let i = 0; i < len; i++) {
    diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function readCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return "";
}

export async function isGeolabUnlocked(context) {
  const token = readCookie(context.request, GEOLAB_COOKIE);
  if (!token) return false;
  const expected = await signToken(getGeolabPasscode(context));
  return timingSafeEqual(token, expected);
}

export async function verifyPasscode(context, input) {
  const expected = getGeolabPasscode(context);
  return timingSafeEqual(String(input || "").trim(), expected);
}

export async function buildAuthCookie(context, clear = false) {
  const url = new URL(context.request.url);
  const secure = url.protocol === "https:" ? "; Secure" : "";
  if (clear) {
    return `${GEOLAB_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
  }
  const token = await signToken(getGeolabPasscode(context));
  // Hợp lệ 12 giờ cho một phiên thực nghiệm/giảng dạy
  return `${GEOLAB_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secure}`;
}
