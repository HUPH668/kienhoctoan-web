// /de/lop-<1..12>/<loai> : trang đích SEO chuẩn cho từng nhóm đề theo mùa thi (giữa kì, cuối kì, tuyển sinh 6/10, thi thử TN THPT…)
import { siteOrigin, oldHost, html, esc, paperInfo, paperPath, kindPath, gradeLevel, KIND, KIND_ORDER, KIND_SLUG, SLUG_TO_KIND, GRADES, BRAND, allPapers, breadcrumbLd, SEASONS } from "../../_lib.js";
import { page, notFound, library, readFilters, KIND_SHORT, KIND_FULL, I } from "../../_ui.js";
import { kindSeo } from "../../_seo-content.js";

const crumb = (items) => `<nav class="crumb" aria-label="Đường dẫn">${items.map(([t, h], i) => i === items.length - 1 ? `<span aria-current="page">${esc(t)}</span>` : `<a href="${h}">${esc(t)}</a><span aria-hidden="true">/</span>`).join("")}</nav>`;

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const slug = String((context.params && context.params.slug) || "");
  const kindSlug = String((context.params && context.params.kind) || "");
  const m = slug.match(/^lop-(\d{1,2})$/);
  const g = m ? +m[1] : 0;
  const kind = SLUG_TO_KIND[kindSlug];
  if (!g || !GRADES.includes(g) || !kind) return notFound(origin);

  let all = [];
  try { all = await allPapers(context); } catch (e) {
    return html(`<!doctype html><meta charset="utf-8"><title>Lỗi</title><p>Trang tạm thời không tải được, thử lại sau ít phút.</p>`, 503, 0);
  }
  const byGrade = all.filter((p) => p.g === g);
  const mine = byGrade.filter((p) => p.kind === kind);
  if (!mine.length) return notFound(origin);

  const url = new URL(context.request.url);
  const basePath = kindPath(g, kind);
  const f = readFilters(url, g);
  f.loai = [];
  const lib = library(mine, f, basePath, g);
  const filtered = url.search.length > 1;

  const fullKind = KIND[kind] ? KIND[kind][1] : (KIND_FULL[kind] || "Đề kiểm tra");
  const shortKind = KIND_SHORT[kind] || "Đề kiểm tra";
  const heading = kind === "TNTHPT"
    ? `Đề thi thử tốt nghiệp THPT môn Toán ${g} có đáp án, tải PDF`
    : (kind === "TS6" ? `Đề thi tuyển sinh vào lớp 6 môn Toán có đáp án, tải PDF` : `${fullKind} Toán ${g} có đáp án, lời giải & tải PDF`);
  const title = kind === "TNTHPT"
    ? `Đề thi thử tốt nghiệp THPT môn Toán có đáp án, tải PDF (${mine.length} đề) | ${BRAND.name}`
    : (kind === "TS6" ? `Đề thi tuyển sinh vào lớp 6 môn Toán có đáp án, tải PDF (${mine.length} đề) | ${BRAND.name}` : `Đề thi ${shortKind.toLowerCase()} Toán ${g} có đáp án, tải PDF (${mine.length} đề) | ${BRAND.name}`);
  const desc = `Tuyển tập ${mine.length} ${fullKind.toLowerCase()} Toán ${g} (${gradeLevel(g)}) của các trường, cập nhật mới nhất. Xem đề và tải file PDF miễn phí, thi thử trực tuyến chấm điểm ngay, có đáp án và lời giải chi tiết.`;

  const catPills = [`<a href="/de/lop-${g}">Tất cả Toán ${g} <em>${byGrade.length}</em></a>`]
    .concat(KIND_ORDER.filter((k) => KIND_SLUG[k]).map((k) => [k, byGrade.filter((p) => p.kind === k).length]).filter(([, n]) => n > 0)
      .map(([k, n]) => `<a href="${kindPath(g, k)}"${k === kind ? ' aria-current="page"' : ""}>${esc(KIND_SHORT[k])} <em>${n}</em></a>`))
    .join("") + Object.entries(SEASONS).filter(([, v]) => v.k === kind).map(([sl, v]) => `<a href="/de-thi/${sl}">Đề ${esc(v.name)} mọi lớp <em>${all.filter((p) => p.kind === kind).length}</em></a>`).join("");

  const seo = kindSeo(g, kind, mine.length);
  const body = `<section class="lh"><div class="w">
  ${crumb([["Trang chủ", "/"], ["Thư viện", "/thu-vien"], ["Toán " + g, "/de/lop-" + g], [shortKind]])}
  <h1>${esc(heading)}</h1>
  <p>Tổng hợp ${mine.length} ${fullKind.toLowerCase()} Toán ${g} có chọn lọc, cập nhật liên tục theo năm học. Xem đề và tải file PDF miễn phí; đăng ký tài khoản học sinh để thi thử trực tuyến chấm điểm ngay và xem lời giải chi tiết.</p>
  <form class="sb" action="${basePath}" method="get" role="search">${I.search}<label class="sr" for="libq">Tìm ${esc(shortKind)} Toán ${g}</label><input id="libq" name="q" type="search" value="${esc(f.q)}" placeholder="Tìm theo tên trường, năm học…" autocomplete="off"><button class="b-pr" type="submit">Tìm</button></form>
  <nav class="lh-cats" aria-label="Loại đề Toán ${g}">${catPills}</nav>
</div></section>
<div class="w">${lib.html}</div>${seo.html}`;

  const ld = [
    breadcrumbLd(origin, [["Trang chủ", "/"], ["Thư viện", "/thu-vien"], ["Toán " + g, "/de/lop-" + g], [shortKind, basePath]]),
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
    title, desc, path: basePath, origin, body, jsonld: ld, active: g,
    noindex: filtered && !/^\?trang=\d+$/.test(url.search),
  }), 200, filtered ? 300 : 600);
}
