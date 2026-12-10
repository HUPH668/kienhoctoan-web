// /bo-de/<slug> : trang đích SEO công khai cho từng Bộ đề / Chủ đề hot do Quản trị tạo
import { siteOrigin, oldHost, html, esc, allPapers, allCollections, papersInCollection, paperInfo, paperPath, breadcrumbLd, BRAND } from "../_lib.js";
import { page, notFound, library, readFilters, emptyState, I } from "../_ui.js";

const crumb = (items) => `<nav class="crumb" aria-label="Đường dẫn">${items.map(([t, h], i) => i === items.length - 1 ? `<span aria-current="page">${esc(t)}</span>` : `<a href="${h}">${esc(t)}</a><span aria-hidden="true">/</span>`).join("")}</nav>`;

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const slug = String((context.params && context.params.slug) || "").trim().toLowerCase();
  if (!slug) return notFound(origin);

  const [all, cols] = await Promise.all([
    allPapers(context).catch(() => []),
    allCollections(context).catch(() => []),
  ]);
  const col = cols.find((c) => c.slug === slug);
  if (!col) return notFound(origin);

  const items = papersInCollection(col, all);
  const url = new URL(context.request.url);
  const basePath = "/bo-de/" + col.slug;
  const f = readFilters(url);
  const lib = library(items, f, basePath);
  const filtered = url.search.length > 1;

  const siblings = cols.length > 1
    ? `<nav class="hc-strip" aria-label="Bộ đề & chủ đề hot khác">${cols.map((x) => `<a class="hc-pill hc-c-${esc(x.color || "purple")}" href="/bo-de/${esc(x.slug)}"${x.slug === col.slug ? ' aria-current="page"' : ""}><span>${esc(x.title)}</span></a>`).join("")}</nav>`
    : "";

  const contentHtml = items.length
    ? lib.html
    : `<div style="padding:28px 0 64px">${emptyState("Bộ đề đang được cập nhật", "Thầy đang biên soạn và bổ sung đề thi vào chủ đề này. Em khám phá thêm các đề khác trong thư viện nhé!", `<a class="b-pr" href="/thu-vien">Mở toàn bộ thư viện</a>`)}</div>`;

  const body = `<section class="lh hc-hero hc-c-${esc(col.color || "purple")}"><div class="w">
  ${crumb([["Trang chủ", "/"], ["Thư viện", "/thu-vien"], [col.title]])}
  <span class="hc-bd">${esc(col.badge || "Chủ đề hot")}</span>
  <h1>${esc(col.title)}</h1>
  <p>${esc(col.subtitle || `Tuyển tập ${items.length} đề thi chọn lọc trong chủ đề ${col.title}. Xem đề và tải file PDF miễn phí, thi thử trực tuyến chấm điểm ngay.`)}</p>
  <form class="sb" action="${basePath}" method="get" role="search">${I.search}<label class="sr" for="colq">Tìm đề trong bộ đề này</label><input id="colq" name="q" type="search" value="${esc(f.q)}" placeholder="Tìm nhanh trong ${items.length} đề của chủ đề này…" autocomplete="off"><button class="b-pr" type="submit">Tìm</button></form>
  ${siblings}
</div></section>
<div class="w">${contentHtml}</div>`;

  const title = `${col.title} (${items.length} đề, tải PDF) | ${BRAND.name}`;
  const desc = `${col.title}: ${col.subtitle || `Tổng hợp ${items.length} đề thi chọn lọc có đáp án, lời giải chi tiết và tải file PDF miễn phí trên ${BRAND.name}.`}`.slice(0, 300);
  const ld = [
    breadcrumbLd(origin, [["Trang chủ", "/"], ["Thư viện", "/thu-vien"], [col.title, basePath]]),
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: col.title,
      numberOfItems: lib.total,
      itemListElement: lib.shown.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: origin + paperPath(p), name: paperInfo(p).seo })),
    },
  ];

  return html(page({
    title, desc, path: basePath, origin, body, jsonld: ld, active: "lib",
    noindex: filtered && !/^\?trang=\d+$/.test(url.search),
  }), 200, filtered ? 300 : 600);
}
