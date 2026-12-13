// Trang HTML tĩnh (giaovien.html, bangphu.html) đi qua Function chỉ để gắn ?v=<commit> cho css/js (bust),
// nhờ đó không phải tăng ?v= bằng tay mỗi lần sửa. Header giống _headers (/giaovien, /*.html) và SEC_HEADERS.
import { bust, setVer, SEC_HEADERS, CSP_BANGPHU } from "./_lib.js";

export async function onRequestGet(context) {
  setVer(context);
  const res = await context.next();
  const ct = res.headers.get("content-type") || "";
  if (!res.ok || !ct.includes("text/html")) return res;
  return new Response(bust(await res.text()), {
    status: res.status,
    headers: {
      ...SEC_HEADERS,
      ...(new URL(context.request.url).pathname.startsWith("/bangphu") ? { "Content-Security-Policy-Report-Only": CSP_BANGPHU } : {}),
      "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
