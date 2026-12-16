// POST /api/csp-report: trình duyệt gửi báo cáo khi trang vi phạm CSP (B5, chặn thật từ 2026-12-16: mỗi báo cáo là một thứ ĐÃ BỊ CHẶN trên trang).
// Không lưu gì: chỉ ghi MỘT dòng ngắn vào log của Cloudflare (xem: npx wrangler pages deployment tail).
// Không ghi query string, token hay nội dung người dùng: chỉ directive, host/đường dẫn bị chặn, đường dẫn trang, file + dòng gây lỗi.
// Báo cáo từ tiện ích trình duyệt (chrome-extension://…) thì bỏ qua.
const MAX_BODY = 16 * 1024;
const NO = (status) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

// Bỏ query string và hash; giữ nguyên từ khoá như "inline", "eval", "data", "blob".
function clean(u) {
  if (!u || typeof u !== "string") return "";
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) return u.slice(0, 40);
  try { const x = new URL(u); return (x.origin + x.pathname).slice(0, 160); } catch { return u.slice(0, 40); }
}
const pathOf = (u) => { try { return new URL(u).pathname.slice(0, 120); } catch { return ""; } };
const fromExtension = (s) => /^(chrome|moz|safari|safari-web|ms-browser)-extension:/i.test(s || "");

export async function onRequestPost({ request }) {
  const len = Number(request.headers.get("content-length") || 0);
  if (len > MAX_BODY) return NO(413);
  let data;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return NO(413);
    data = JSON.parse(text);
  } catch { return NO(400); }
  // report-uri gửi { "csp-report": {...} }; Reporting API gửi [ { type: "csp-violation", body: {...} } ]
  const list = Array.isArray(data) ? data.filter((r) => r && r.type === "csp-violation").map((r) => r.body || {}) : [data && data["csp-report"] || {}];
  for (const r of list.slice(0, 10)) {
    const blocked = r["blocked-uri"] || r.blockedURL || "";
    const source = r["source-file"] || r.sourceFile || "";
    if (fromExtension(blocked) || fromExtension(source)) continue;
    console.log("csp " + JSON.stringify({
      d: String(r["effective-directive"] || r.effectiveDirective || r["violated-directive"] || "").slice(0, 40),
      b: clean(blocked),
      p: pathOf(r["document-uri"] || r.documentURL || ""),
      s: clean(source),
      l: Number(r["line-number"] || r.lineNumber || 0) || undefined,
      m: String(r.disposition || "").slice(0, 10),
    }));
  }
  return NO(204);
}

export const onRequest = () => NO(405);
