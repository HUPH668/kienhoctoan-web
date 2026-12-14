// /de-thi/cuoi-ki-1, /de-thi/giua-ki-1, /de-thi/cuoi-ki-2, /de-thi/giua-ki-2
// Trang tổng hợp theo mùa thi cho mọi lớp: "Đề thi cuối kì 1 Toán lớp 1–12 năm học 2025–2026 có đáp án".
import { siteOrigin, oldHost, html, esc, paperInfo, paperPath, kindPath, provincePath, breadcrumbLd, KIND, GRADES, BRAND, allPapers, gradeLevel, SEASONS } from "../_lib.js";
import { page, notFound, bookGrid, secHead } from "../_ui.js";


const crumb = (items) => `<nav class="crumb" aria-label="Đường dẫn">${items.map(([t, h], i) => i === items.length - 1 ? `<span aria-current="page">${esc(t)}</span>` : `<a href="${h}">${esc(t)}</a><span aria-hidden="true">/</span>`).join("")}</nav>`;

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const slug = String(context.params.slug || "");
  const S = SEASONS[slug];
  if (!S) return notFound(origin);
  let all = [];
  try { all = await allPapers(context); } catch (e) {
    return html(`<!doctype html><meta charset="utf-8"><title>Lỗi</title><p>Trang tạm thời không tải được, thử lại sau ít phút.</p>`, 503, 0);
  }
  const mine = all.filter((p) => p.kind === S.k);
  if (!mine.length) return notFound(origin);
  const withInfo = mine.map((p) => ({ p, i: paperInfo(p) }));
  const years = [...new Set(withInfo.map((x) => x.i.year).filter(Boolean))].sort().reverse();
  const yr = years[0] || "";
  const byNew = (a, b) => (b.i.year || "").localeCompare(a.i.year || "") || String(b.p.updated_at || "").localeCompare(String(a.p.updated_at || ""));
  const grades = GRADES.filter((g) => mine.some((p) => p.g === g));
  const provs = {};
  for (const p of mine) if (p.province) provs[p.province] = (provs[p.province] || 0) + 1;
  const topProv = Object.entries(provs).sort((a, b) => b[1] - a[1]).slice(0, 14);
  const K = KIND[S.k];
  const path = "/de-thi/" + slug;
  const rng = grades[0] === grades[grades.length - 1] ? String(grades[0]) : grades[0] + "–" + grades[grades.length - 1];
  const title = `Đề thi ${S.name} Toán lớp ${rng}${yr ? " năm học " + yr : ""} có đáp án, PDF (${mine.length} đề) | ${BRAND.name}`;
  const desc = `Tổng hợp ${mine.length} ${K[1].toLowerCase()} môn Toán lớp ${rng}${yr ? ", mới nhất năm học " + yr : ""}, đề của các trường và Sở GD&ĐT trên cả nước. Xem đề, tải PDF miễn phí, thi thử trực tuyến chấm điểm ngay, có đáp án và lời giải chi tiết.`;
  const other = Object.entries(SEASONS).filter(([s]) => s !== slug && all.some((p) => p.kind === SEASONS[s].k))
    .map(([s, v]) => `<a href="/de-thi/${s}">Đề thi ${esc(v.name)}</a>`).join("");
  const sections = grades.map((g) => {
    const list = withInfo.filter((x) => x.p.g === g).sort(byNew);
    return `<section class="sec" id="lop-${g}">${secHead(`Đề thi ${esc(S.name)} Toán ${g}`, `${gradeLevel(g)}${list[0] && list[0].i.year ? " · mới nhất năm học " + esc(list[0].i.year) : ""}`, [kindPath(g, S.k), "Xem tất cả " + list.length + " đề"])}${bookGrid(list.slice(0, 5).map((x) => x.p), "row5")}</section>`;
  }).join("");
  const body = `<section class="lh"><div class="w">
  ${crumb([["Trang chủ", "/"], ["Thư viện", "/thu-vien"], ["Đề thi " + S.name]])}
  <h1>Đề thi ${esc(S.name)} môn Toán lớp ${rng}${yr ? " năm học " + esc(yr) : ""} có đáp án</h1>
  <p>${mine.length} ${esc(K[1].toLowerCase())} môn Toán của các trường và Sở GD&amp;ĐT, sắp theo lớp, đề mới nhất lên trước. Kì thi ${esc(S.name)} thường diễn ra vào ${esc(S.when)}: em nên làm thử 3–5 đề của đúng trường, đúng quận/huyện mình để quen cấu trúc. Xem đề và tải PDF miễn phí; đăng ký tài khoản để thi thử, chấm điểm và xem lời giải chi tiết.</p>
  <nav class="lh-cats" aria-label="Chọn lớp">${grades.map((g) => `<a href="#lop-${g}">Toán ${g} <em>${mine.filter((p) => p.g === g).length}</em></a>`).join("")}</nav>
  ${topProv.length ? `<nav class="lh-cats" aria-label="Theo tỉnh/thành">${topProv.map(([pv, n]) => `<a href="${provincePath(pv)}">${esc(pv)} <em>${n}</em></a>`).join("")}</nav>` : ""}
</div></section>
<div class="w">${sections}
  ${other ? `<section class="sec">${secHead("Các kì thi khác", "", null)}<nav class="lh-cats" aria-label="Kì thi khác">${other}</nav></section>` : ""}
</div>`;
  const shown = grades.flatMap((g) => withInfo.filter((x) => x.p.g === g).sort(byNew).slice(0, 5));
  const ld = [breadcrumbLd(origin, [["Trang chủ", "/"], ["Thư viện", "/thu-vien"], ["Đề thi " + S.name, path]]),
    { "@context": "https://schema.org", "@type": "ItemList", name: `Đề thi ${S.name} môn Toán lớp ${rng}`, numberOfItems: mine.length,
      itemListElement: shown.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: origin + paperPath(x.p), name: x.i.seo })) }];
  return html(page({ title, desc, path, origin, body, jsonld: ld, active: "lib" }), 200, 600);
}
