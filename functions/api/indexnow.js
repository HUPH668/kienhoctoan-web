// POST /api/indexnow : Gửi thông báo URL mới/cập nhật tới IndexNow (Bing, Cốc Cốc, ChatGPT Search)
import { MAIN_ORIGIN, siteOrigin } from "../_lib.js";

const INDEXNOW_KEY = "kht-indexnow-2026a8f4c9d1e2b3";
const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

export async function onRequestGet() {
  return new Response(
    JSON.stringify({
      ok: true,
      endpoint: "/api/indexnow",
      method: "POST",
      keyLocation: `${MAIN_ORIGIN}/${INDEXNOW_KEY}.txt`,
      usage: 'POST JSON { "urls": ["https://kienhoctoan.vn/de/..."] }',
    }),
    { status: 200, headers: JSON_HEADERS }
  );
}

export async function onRequestPost(context) {
  let body = {};
  try {
    body = await context.request.json();
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: "JSON không hợp lệ" }), { status: 400, headers: JSON_HEADERS });
  }

  const origin = MAIN_ORIGIN;
  const host = new URL(origin).hostname;
  const altHost = new URL(siteOrigin(context)).hostname;
  const rawList = Array.isArray(body.urls) ? body.urls : (body.url ? [body.url] : []);

  const urlList = [];
  const seen = new Set();
  for (const item of rawList) {
    if (urlList.length >= 500) break;
    const raw = String(item || "").trim();
    if (!raw) continue;
    let normalized = "";
    try {
      const u = raw.startsWith("/") ? new URL(raw, origin) : new URL(raw);
      if (u.hostname !== host && u.hostname !== altHost) continue;
      normalized = origin + u.pathname + u.search;
    } catch (e) {
      continue;
    }
    if (!seen.has(normalized)) {
      seen.add(normalized);
      urlList.push(normalized);
    }
  }

  if (!urlList.length) {
    return new Response(JSON.stringify({ ok: false, error: "Cần ít nhất 1 URL hợp lệ thuộc kienhoctoan.vn" }), { status: 400, headers: JSON_HEADERS });
  }

  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation: `${origin}/${INDEXNOW_KEY}.txt`,
    urlList,
  };

  try {
    const r = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    const text = await r.text().catch(() => "");
    return new Response(
      JSON.stringify({ ok: r.ok, status: r.status, submitted: urlList.length, urls: urlList.slice(0, 10), detail: text.slice(0, 200) }),
      { status: r.ok ? 200 : 502, headers: JSON_HEADERS }
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ ok: false, error: "Không kết nối được máy chủ IndexNow", detail: String(e && e.message || e) }),
      { status: 502, headers: JSON_HEADERS }
    );
  }
}
