import { siteOrigin, oldHost, allPapers, allCollections, paperPath, kindPath, provincePath, GRADES, KIND_ORDER, KIND_SLUG, esc } from "./_lib.js";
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

  // Các trang đích SEO theo Tỉnh / Thành phố (và Tỉnh × Lớp) cho đề chung Sở GD
  const provMap = new Map();
  for (const p of list) {
    if (!p.province) continue;
    const d = String(p.updated_at || "").slice(0, 10);
    let rec = provMap.get(p.province);
    if (!rec) { rec = { latest: "", grades: new Map() }; provMap.set(p.province, rec); }
    if (d > rec.latest) rec.latest = d;
    const prevG = rec.grades.get(p.g) || "";
    if (d > prevG) rec.grades.set(p.g, d);
  }
  const provUrls = [];
  for (const [pv, rec] of provMap.entries()) {
    provUrls.push(u(provincePath(pv), rec.latest || null, "0.85"));
    for (const g of GRADES) {
      if (!rec.grades.has(g)) continue;
      provUrls.push(u(provincePath(pv, g), rec.grades.get(g) || null, "0.8"));
    }
  }

  const ts6Items = list.filter((p) => p.kind === "TS6");
  let ts6Latest = "";
  for (const it of ts6Items) { const d = String(it.updated_at || "").slice(0, 10); if (d > ts6Latest) ts6Latest = d; }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${u("/", null, "1.0")}
${u("/gioi-thieu", null, "0.85")}
${u("/thu-vien", null, "0.9")}
${u("/tien-ich", null, "0.85")}
${TOOL_SLUGS.map((s) => u("/tien-ich/" + s, null, "0.85")).join("\n")}
${ts6Items.length ? u("/de/tuyen-sinh-lop-6", ts6Latest || null, "0.85") : ""}
${cols.map((c) => u("/bo-de/" + c.slug, c.updated_at, "0.85")).join("\n")}
${GRADES.filter((g) => has.has(g)).map((g) => u("/de/lop-" + g, null, "0.85")).join("\n")}
${catUrls.join("\n")}
${provUrls.join("\n")}
${list.map((p) => u(paperPath(p), p.updated_at, "0.7")).join("\n")}
</urlset>`;
  return new Response(xml, { headers: HEADERS });
}
