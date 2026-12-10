// Xác thực 2 vai trò truy cập AI-GeoLab: Học sinh (Tên + Lớp + 123456) & Giáo viên (123456)
// Cookie HttpOnly được ký HMAC-SHA256 phía máy chủ; không lưu khoá ở trình duyệt.
export const GEOLAB_COOKIE = "kht_geolab_auth";

export function getGeolabPasscode(context) {
  const envPass = context && context.env && context.env.GEOLAB_PASSCODE;
  return String(envPass || "123456").trim();
}

export function getTeacherPasscode(context) {
  const envPass = context && context.env && context.env.GEOLAB_TEACHER_PASSCODE;
  return String(envPass || getGeolabPasscode(context)).trim();
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64) {
  const norm = String(b64 || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = norm + "=".repeat((4 - (norm.length % 4)) % 4);
  const bin = atob(pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode("kht-geolab-research-session-v2:" + secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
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

export async function verifyPasscode(context, input, role = "student") {
  const expected = role === "teacher" ? getTeacherPasscode(context) : getGeolabPasscode(context);
  return timingSafeEqual(String(input || "").trim(), expected);
}

export async function getGeolabSession(context) {
  const token = readCookie(context.request, GEOLAB_COOKIE);
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot < 1) return null;
  const payloadB64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const secret = getGeolabPasscode(context) + "|" + getTeacherPasscode(context);
  const expected = await hmacHex(secret, payloadB64);
  if (!timingSafeEqual(sig, expected)) return null;
  try {
    const data = JSON.parse(fromBase64Url(payloadB64));
    if (!data || !data.role || (data.exp && Date.now() > data.exp)) return null;
    if (data.role !== "student" && data.role !== "teacher") return null;
    return data;
  } catch (e) {
    return null;
  }
}

export async function isGeolabUnlocked(context) {
  return !!(await getGeolabSession(context));
}

export async function buildSessionCookie(context, sessionObj, clear = false) {
  const url = new URL(context.request.url);
  const secure = url.protocol === "https:" ? "; Secure" : "";
  if (clear || !sessionObj) {
    return `${GEOLAB_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
  }
  const payload = Object.assign({}, sessionObj, { exp: Date.now() + 12 * 3600 * 1000 });
  const payloadB64 = toBase64Url(JSON.stringify(payload));
  const secret = getGeolabPasscode(context) + "|" + getTeacherPasscode(context);
  const sig = await hmacHex(secret, payloadB64);
  const token = `${payloadB64}.${sig}`;
  return `${GEOLAB_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secure}`;
}
