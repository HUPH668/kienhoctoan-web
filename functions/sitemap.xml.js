import { siteOrigin, oldHost, allPapers, paperPath, GRADES } from "./_lib.js";
export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  let list = [];
  try { list = await allPapers(context); } catch (e) { list = []; }
  const has = new Set(list.map((p) => p.g));
  const u = (loc, lastmod, pri) => `<url><loc>${origin}${loc}</loc>${lastmod ? `<lastmod>${String(lastmod).slice(0, 10)}</lastmod>` : ""}<priority>${pri}</priority></url>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${u("/", null, "1.0")}
${u("/thu-vien", null, "0.9")}
${u("/tien-ich", null, "0.8")}
${GRADES.filter((g) => has.has(g)).map((g) => u("/de/lop-" + g, null, "0.8")).join("\n")}
${list.map((p) => u(paperPath(p), p.updated_at, "0.7")).join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
