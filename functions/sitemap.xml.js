// /sitemap.xml : Sitemap Index chuẩn Google/Bing tách thành 3 sitemap con (trang chính, danh mục, chi tiết đề)
import { siteOrigin, oldHost, allPapers, esc } from "./_lib.js";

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
  let latest = "";
  try {
    const list = await allPapers(context);
    for (const p of list) {
      const d = String(p.updated_at || "").slice(0, 10);
      if (d > latest) latest = d;
    }
  } catch (e) { }
  const today = new Date().toISOString().slice(0, 10);
  const lm = latest || today;

  const entry = (loc, lastmod) => `  <sitemap>\n    <loc>${esc(origin + loc)}</loc>\n    <lastmod>${esc(lastmod)}</lastmod>\n  </sitemap>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entry("/sitemap-pages.xml", today)}
${entry("/sitemap-categories.xml", lm)}
${entry("/sitemap-papers.xml", lm)}
</sitemapindex>`;
  return new Response(xml, { headers: HEADERS });
}
