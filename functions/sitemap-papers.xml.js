// /sitemap-papers.xml : Danh sách toàn bộ trang chi tiết đề thi (/de/<slug>-<id>)
import { siteOrigin, oldHost, allPapers, paperPath, esc } from "./_lib.js";

const HEADERS = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=3600, s-maxage=3600",
};

export async function onRequestHead(context) {
  const moved = await oldHost(context); if (moved) return moved;
  return new Response(null, { status: 200, headers: HEADERS });
}

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  let list = [];
  try { list = await allPapers(context); } catch (e) { list = []; }

  const u = (loc, lastmod, pri) => `<url><loc>${esc(origin + loc)}</loc>${lastmod ? `<lastmod>${String(lastmod).slice(0, 10)}</lastmod>` : ""}<priority>${pri}</priority></url>`;
  const lines = list.map((p) => u(paperPath(p), p.updated_at, p.scope === "PROVINCE" ? "0.75" : "0.7"));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${lines.join("\n")}
</urlset>`;
  return new Response(xml, { headers: HEADERS });
}
