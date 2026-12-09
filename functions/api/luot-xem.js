// POST /api/luot-xem : ghi nhận lượt xem thật (bỏ qua bot tìm kiếm và máy thử localhost)
import { rpc } from "../_lib.js";

const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|discordbot|lighthouse|headless|puppeteer|playwright|wget|curl/i;

export async function onRequestPost(context) {
  try {
    const u = new URL(context.request.url);
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") {
      return new Response(null, { status: 204 });
    }
    const ua = context.request.headers.get("user-agent") || "";
    if (!ua || BOT_RE.test(ua)) {
      return new Response(null, { status: 204 });
    }
    const body = await context.request.json().catch(() => ({}));
    const rawPath = String(body.path || "/").trim();
    const path = (rawPath.startsWith("/") ? rawPath : "/" + rawPath).slice(0, 160);
    const label = String(body.label || "").trim().slice(0, 140);
    const vid = String(body.vid || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
    const task = rpc(context, "pub_track_view", { p_path: path, p_label: label, p_vid: vid }).catch(() => {});
    if (context.waitUntil) context.waitUntil(task);
    else await task;
  } catch (e) { }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
