// Trang đích SEO theo Tỉnh / Thành phố (dùng chung cho /tinh/<slug> và /tinh/<slug>/toan-<6..12>)
import { siteOrigin, oldHost, html, esc, allPapers, paperInfo, paperPath, provinceSlug, provincePath, breadcrumbLd, BRAND, GRADES } from "./_lib.js";
import { page, notFound, library, readFilters, I } from "./_ui.js";
import { provinceSeo } from "./_seo-content.js";

const crumb = (items) => `<nav class="crumb" aria-label="Đường dẫn">${items.map(([t, h], i) => i === items.length - 1 ? `<span aria-current="page">${esc(t)}</span>` : `<a href="${h}">${esc(t)}</a><span aria-hidden="true">/</span>`).join("")}</nav>`;

export async function renderProvincePage(context, slugRaw, fixedG = null) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const slug = String(slugRaw || "").trim().toLowerCase();
  if (!slug) return notFound(origin);

  let all = [];
  try { all = await allPapers(context); } catch (e) {
    return html(`<!doctype html><meta charset="utf-8"><title>Lỗi</title><p>Trang tạm thời không tải được, thử lại sau ít phút.</p>`, 503, 0);
  }

  // Tìm tên Tỉnh/TP chuẩn khớp với slug trong kho đề thật
  const provMap = new Map();
  let provName = "";
  for (const p of all) {
    if (!p.province) continue;
    provMap.set(p.province, (provMap.get(p.province) || 0) + 1);
    if (!provName && provinceSlug(p.province) === slug) provName = p.province;
  }
  if (!provName) return notFound(origin);

  const byProv = all.filter((p) => p.province === provName);
  const mine = fixedG ? byProv.filter((p) => p.g === fixedG) : byProv;
  if (!mine.length) return notFound(origin);

  const url = new URL(context.request.url);
  const basePath = provincePath(provName, fixedG);
  const f = readFilters(url, fixedG, provName);
  const lib = library(mine, f, basePath, fixedG, {
    fixedProv: provName,
    gradeHref: (gr) => byProv.some((p) => p.g === gr) ? provincePath(provName, gr) : `/de/lop-${gr}`,
  });
  const filtered = url.search.length > 1;
  const provScopeCount = mine.filter((p) => p.scope === "PROVINCE").length;

  const gradePills = [`<a href="${provincePath(provName)}"${!fixedG ? ' aria-current="page"' : ""}>Tất cả <em>${byProv.length}</em></a>`]
    .concat(GRADES.map((g) => [g, byProv.filter((p) => p.g === g).length]).filter(([, n]) => n > 0)
      .map(([g, n]) => `<a href="${provincePath(provName, g)}"${g === fixedG ? ' aria-current="page"' : ""}>Toán ${g} <em>${n}</em></a>`))
    .join("");

  const otherProvs = [...provMap.entries()]
    .filter(([pv]) => pv !== provName)
    .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0], "vi"))
    .slice(0, 7);
  const provStrip = otherProvs.length
    ? `<nav class="pv-strip" aria-label="Tỉnh/Thành phố khác"><span class="hc-strip-l">Tỉnh/TP khác:</span>${otherProvs.map(([pv, n]) => `<a class="pv-pill" href="${provincePath(pv)}">${esc(pv)} <em>${n}</em></a>`).join("")}</nav>`
    : "";

  const heading = fixedG
    ? `Đề thi Toán ${fixedG} ${provName} (Sở GD&ĐT) có đáp án, tải PDF`
    : `Đề thi học kì Toán ${provName} (Sở GD&ĐT) có đáp án, tải PDF`;
  const title = fixedG
    ? `Đề thi Toán ${fixedG} ${provName} – Sở GD&ĐT (${mine.length} đề, tải PDF) | ${BRAND.name}`
    : `Đề thi Toán ${provName} – Sở GD&ĐT (${mine.length} đề, có đáp án & tải PDF) | ${BRAND.name}`;
  const desc = fixedG
    ? `Tổng hợp ${mine.length} đề thi, đề kiểm tra Toán ${fixedG} tại ${provName} (đề chung Sở GD&ĐT, đề tham khảo, cấu trúc mới). Xem đề và tải file PDF miễn phí, thi thử chấm điểm ngay, có đáp án và lời giải chi tiết.`
    : `Tổng hợp ${mine.length} đề thi học kì, đề kiểm tra Toán 1–12 tại ${provName} theo đề chung Sở GD&ĐT và các trường tiêu biểu. Xem đề và tải file PDF miễn phí, thi thử trực tuyến chấm điểm ngay.`;

  const crumbs = fixedG
    ? [["Trang chủ", "/"], ["Thư viện", "/thu-vien"], [provName, provincePath(provName)], ["Toán " + fixedG]]
    : [["Trang chủ", "/"], ["Thư viện", "/thu-vien"], [provName]];

  const seo = provinceSeo(provName, fixedG, mine.length, provScopeCount);
  const body = `<section class="lh"><div class="w">
  ${crumb(crumbs)}
  <h1>${esc(heading)}</h1>
  <p>Kho <b>${mine.length}</b> đề thi${fixedG ? ` Toán ${fixedG}` : " Toán 1–12"} tại <b>${esc(provName)}</b>${provScopeCount ? ` (gồm <b>${provScopeCount}</b> đề chung cấp Sở GD&ĐT)` : ""}, cập nhật liên tục theo năm học. Xem đề và tải file PDF miễn phí; đăng ký tài khoản học sinh để thi thử trực tuyến, chấm điểm ngay và xem lời giải chi tiết.</p>
  <form class="sb" action="${basePath}" method="get" role="search">${I.search}<label class="sr" for="pvq">Tìm đề Toán ${esc(provName)}</label><input id="pvq" name="q" type="search" value="${esc(f.q)}" placeholder="Tìm theo tên trường, năm học, kì thi tại ${esc(provName)}…" autocomplete="off"><button class="b-pr" type="submit">Tìm</button></form>
  <nav class="lh-cats" aria-label="Lọc theo lớp tại ${esc(provName)}">${gradePills}</nav>
  ${provStrip}
</div></section>
<div class="w">${lib.html}</div>${seo.html}`;

  const ldCrumbs = fixedG
    ? [["Trang chủ", "/"], ["Thư viện", "/thu-vien"], [provName, provincePath(provName)], ["Toán " + fixedG, basePath]]
    : [["Trang chủ", "/"], ["Thư viện", "/thu-vien"], [provName, basePath]];
  const ld = [
    breadcrumbLd(origin, ldCrumbs),
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: heading,
      numberOfItems: lib.total,
      itemListElement: lib.shown.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: origin + paperPath(p), name: paperInfo(p).seo })),
    },
    seo.ld,
  ];

  return html(page({
    title, desc, path: basePath, origin, body, jsonld: ld,
    active: fixedG || "lib",
    noindex: filtered && !/^\?trang=\d+$/.test(url.search),
  }), 200, filtered ? 300 : 600);
}
