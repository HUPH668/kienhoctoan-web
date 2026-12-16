// Xác thực 2 vai trò truy cập AI-GeoLab: Học sinh (Tên + Lớp + khoá HS) & Giáo viên (khoá GV)
// Cookie HttpOnly được ký HMAC-SHA256 phía máy chủ; không lưu khoá ở trình duyệt.
// Mọi khoá lấy từ biến môi trường Cloudflare Pages (xem .dev.vars.example). Thiếu biến -> từ chối, không có mã mặc định.
export const GEOLAB_COOKIE = "kht_geolab_auth";

function envStr(context, name) {
  const v = context && context.env && context.env[name];
  return String(v || "").trim();
}

export function getGeolabPasscode(context) { return envStr(context, "GEOLAB_PASSCODE"); }
export function getTeacherPasscode(context) { return envStr(context, "GEOLAB_TEACHER_PASSCODE"); }
function getSessionSecret(context) { return envStr(context, "GEOLAB_SESSION_SECRET"); }

// Khoá gửi sang Supabase (p_key). Chỉ máy chủ biết; học sinh/giáo viên không bao giờ thấy.
export function getDbKey(context, role = "student") {
  return envStr(context, role === "teacher" ? "GEOLAB_DB_TEACHER_KEY" : "GEOLAB_DB_KEY");
}

// Trả về danh sách vấn đề cấu hình (rỗng = đủ). Chỉ ghi log phía máy chủ, không hiện cho người dùng.
export function geolabConfigProblems(context) {
  const out = [];
  // TURNSTILE_SECRET: trang đăng nhập có ô xác minh Turnstile để chặn dò khoá truy cập (brute-force)
  for (const n of ["GEOLAB_PASSCODE", "GEOLAB_TEACHER_PASSCODE", "GEOLAB_SESSION_SECRET", "GEOLAB_DB_KEY", "GEOLAB_DB_TEACHER_KEY", "TURNSTILE_SECRET"]) {
    if (!envStr(context, n)) out.push("thiếu " + n);
  }
  const sec = getSessionSecret(context);
  if (sec && sec.length < 32) out.push("GEOLAB_SESSION_SECRET ngắn hơn 32 ký tự");
  return out;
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
  if (geolabConfigProblems(context).length) return false;
  const expected = role === "teacher" ? getTeacherPasscode(context) : getGeolabPasscode(context);
  const given = String(input || "").trim();
  if (!expected || !given) return false;
  return timingSafeEqual(given, expected);
}

export async function getGeolabSession(context) {
  const token = readCookie(context.request, GEOLAB_COOKIE);
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot < 1) return null;
  const payloadB64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const secret = getSessionSecret(context);
  if (!secret) return null;
  const expected = await hmacHex(secret, payloadB64);
  if (!timingSafeEqual(sig, expected)) return null;
  try {
    const data = JSON.parse(fromBase64Url(payloadB64));
    if (!data || !data.role || (data.exp && Date.now() > data.exp)) return null;
    if (data.role !== "student" && data.role !== "teacher") return null;
    data.sid = sig.slice(0, 32);   // mã riêng của lần đăng nhập này (dùng để giới hạn số lượt hỏi AI), không gửi ra trình duyệt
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
  const secret = getSessionSecret(context);
  if (!secret) throw new Error("GEOLAB_SESSION_SECRET chưa được cấu hình");
  const sig = await hmacHex(secret, payloadB64);
  const token = `${payloadB64}.${sig}`;
  return `${GEOLAB_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secure}`;
}
