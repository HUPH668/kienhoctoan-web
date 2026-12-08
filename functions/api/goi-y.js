// /api/goi-y?q=... : gợi ý tìm kiếm (tối đa 8 đề), gõ không dấu được
import { allPapers, paperInfo, paperPath } from "../_lib.js";
import { matchQ, KIND_SHORT } from "../_ui.js";

export async function onRequestGet(context) {
  const q = (new URL(context.request.url).searchParams.get("q") || "").trim().slice(0, 80);
  let out = [], total = 0;
  if (q.length >= 2) {
    try {
      const hits = (await allPapers(context)).filter((p) => matchQ(p, q));
      total = hits.length;
      out = hits.slice(0, 8).map((p) => { const i = paperInfo(p); return { t: i.school || i.orig, s: `${KIND_SHORT[p.kind] || "Đề"} · Toán ${p.g}${i.year ? " · " + i.year.replace(/\s*[-–]\s*/, "–") : ""}`, u: paperPath(p), g: p.g }; });
    } catch (e) { }
  }
  return new Response(JSON.stringify({ q, total, items: out }), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
