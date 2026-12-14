// /sitemap-categories.xml : Trang danh mục Lớp (1-12), Lớp × Mùa thi và Tỉnh/Thành phố (Sở GD&ĐT)
import { siteOrigin, oldHost, allPapers, kindPath, provincePath, GRADES, KIND_ORDER, KIND_SLUG, SEASONS, esc } from "./_lib.js";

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
  const gradeLatest = new Map();
  for (const p of list) {
    const d = String(p.updated_at || "").slice(0, 10);
    if (d > (gradeLatest.get(p.g) || "")) gradeLatest.set(p.g, d);
  }

  const lines = [];
  // 1. Trang khối lớp
  for (const g of GRADES) {
    if (!gradeLatest.has(g)) continue;
    lines.push(u("/de/lop-" + g, gradeLatest.get(g) || null, "0.85"));
  }

  // 2. Trang Lớp × Mùa thi
  for (const g of GRADES) {
    if (!gradeLatest.has(g)) continue;
    for (const k of KIND_ORDER) {
      if (!KIND_SLUG[k]) continue;
      const items = list.filter((p) => p.g === g && p.kind === k);
      if (!items.length) continue;
      let latest = "";
      for (const it of items) {
        const d = String(it.updated_at || "").slice(0, 10);
        if (d > latest) latest = d;
      }
      lines.push(u(kindPath(g, k), latest || null, "0.8"));
    }
  }

  // 2b. Trang tổng hợp theo mùa thi (mọi lớp)
  for (const [s, v] of Object.entries(SEASONS)) {
    let latest = "";
    for (const p of list) if (p.kind === v.k) { const d = String(p.updated_at || "").slice(0, 10); if (d > latest) latest = d; }
    if (latest) lines.push(u("/de-thi/" + s, latest, "0.9"));
  }

  // 3. Trang Tỉnh/TP và Tỉnh/TP × Khối lớp
  const provMap = new Map();
  for (const p of list) {
    if (!p.province) continue;
    const d = String(p.updated_at || "").slice(0, 10);
    let rec = provMap.get(p.province);
    if (!rec) { rec = { latest: "", grades: new Map() }; provMap.set(p.province, rec); }
    if (d > rec.latest) rec.latest = d;
    if (d > (rec.grades.get(p.g) || "")) rec.grades.set(p.g, d);
  }
  for (const [pv, rec] of provMap.entries()) {
    lines.push(u(provincePath(pv), rec.latest || null, "0.85"));
    for (const g of GRADES) {
      if (!rec.grades.has(g)) continue;
      lines.push(u(provincePath(pv, g), rec.grades.get(g) || null, "0.8"));
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${lines.join("\n")}
</urlset>`;
  return new Response(xml, { headers: HEADERS });
}
