import { siteOrigin, oldHost, allPapers, allCollections, paperPath, kindPath, GRADES, KIND_ORDER, KIND_SLUG, esc } from "./_lib.js";
import { TOOL_SLUGS } from "./_tien-ich.js";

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
  let list = [], cols = [];
  try { [list, cols] = await Promise.all([allPapers(context), allCollections(context).catch(() => [])]); } catch (e) { list = []; cols = []; }
  const has = new Set(list.map((p) => p.g));
  const u = (loc, lastmod, pri) => `<url><loc>${esc(origin + loc)}</loc>${lastmod ? `<lastmod>${String(lastmod).slice(0, 10)}</lastmod>` : ""}<priority>${pri}</priority></url>`;

  // Các trang đích nhóm đề theo lớp × mùa thi (chỉ thêm nhóm có đề thật)
  const catUrls = [];
  for (const g of GRADES) {
    if (!has.has(g)) continue;
    for (const k of KIND_ORDER) {
      if (!KIND_SLUG[k]) continue;
      const items = list.filter((p) => p.g === g && p.kind === k);
      if (!items.length) continue;
      let latest = "";
      for (const it of items) {
        const d = String(it.updated_at || "").slice(0, 10);
        if (d > latest) latest = d;
      }
      catUrls.push(u(kindPath(g, k), latest || null, "0.8"));
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${u("/", null, "1.0")}
${u("/thu-vien", null, "0.9")}
${u("/tien-ich", null, "0.85")}
${TOOL_SLUGS.map((s) => u("/tien-ich/" + s, null, "0.85")).join("\n")}
${cols.map((c) => u("/bo-de/" + c.slug, c.updated_at, "0.85")).join("\n")}
${GRADES.filter((g) => has.has(g)).map((g) => u("/de/lop-" + g, null, "0.85")).join("\n")}
${catUrls.join("\n")}
${list.map((p) => u(paperPath(p), p.updated_at, "0.7")).join("\n")}
</urlset>`;
  return new Response(xml, { headers: HEADERS });
}
