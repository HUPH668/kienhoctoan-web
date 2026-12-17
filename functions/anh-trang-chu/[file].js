// Ảnh trang chủ (trang giáo viên › Ảnh trang chủ), phục vụ ở /anh-trang-chu/<id>-<v>.
// Ảnh lưu trong site_banners.img dạng data URL base64; trước đây nhúng thẳng vào HTML trang chủ (7 MB).
// <v> = thời điểm sửa banner (pub_banner_list), đổi ảnh là đổi URL nên cache được 1 năm.
import { rpc } from "../_lib.js";

const MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]); // không nhận SVG (có thể chứa script)
const notFound = () => new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=60" } });

export async function onRequestGet(context) {
  const m = /^(\d{1,12})-(\d{1,12})$/.exec(String(context.params.file || ""));
  if (!m) return notFound();
  const cache = globalThis.caches && globalThis.caches.default;
  const key = new Request(new URL(context.request.url).origin + "/anh-trang-chu/" + m[1] + "-" + m[2]);
  if (cache) { try { const hit = await cache.match(key); if (hit) return hit; } catch (e) { } }
  let img;
  try { img = await rpc(context, "pub_banner_img", { p_id: Number(m[1]) }); } catch (e) {
    return new Response("Tạm thời không tải được ảnh", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  }
  const d = /^data:([a-z0-9/+.-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(typeof img === "string" ? img : "");
  if (!d || !MIME.has(d[1].toLowerCase())) return notFound();
  let bytes;
  try { const bin = atob(d[2].replace(/\s+/g, "")); bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); } catch (e) { return notFound(); }
  const res = new Response(bytes, { headers: {
    "Content-Type": d[1].toLowerCase(),
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  } });
  if (cache) { try { const put = cache.put(key, res.clone()); if (context.waitUntil) context.waitUntil(put); else await put; } catch (e) { } }
  return res;
}
export async function onRequestHead(context) {
  const r = await onRequestGet(context);
  return new Response(null, { status: r.status, headers: r.headers });
}
