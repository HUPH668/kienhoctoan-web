// /sitemap-pages.xml : Trang chủ, Giới thiệu, Thư viện, Tiện ích, Tuyển sinh lớp 6 và các Bộ đề hot
import { siteOrigin, oldHost, allPapers, allCollections, esc } from "./_lib.js";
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

  const u = (loc, lastmod, pri) => `<url><loc>${esc(origin + loc)}</loc>${lastmod ? `<lastmod>${String(lastmod).slice(0, 10)}</lastmod>` : ""}<priority>${pri}</priority></url>`;

  const ts6Items = list.filter((p) => p.kind === "TS6");
  let ts6Latest = "";
  for (const it of ts6Items) {
    const d = String(it.updated_at || "").slice(0, 10);
    if (d > ts6Latest) ts6Latest = d;
  }

  const lines = [
    u("/", null, "1.0"),
    u("/gioi-thieu", null, "0.85"),
    u("/thu-vien", null, "0.9"),
    u("/tien-ich", null, "0.85"),
    ...TOOL_SLUGS.map((s) => u("/tien-ich/" + s, null, "0.85")),
    ...(ts6Items.length ? [u("/de/tuyen-sinh-lop-6", ts6Latest || null, "0.85")] : []),
    ...cols.map((c) => u("/bo-de/" + c.slug, c.updated_at, "0.85")),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${lines.join("\n")}
</urlset>`;
  return new Response(xml, { headers: HEADERS });
}
