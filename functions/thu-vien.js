// /thu-vien : thư viện đề, có tìm kiếm, bộ lọc, sắp xếp, phân trang (dữ liệu thật)
import { siteOrigin, oldHost, html, esc, allPapers, allCollections, provincePath, breadcrumbLd, BRAND, GRADES, KIND } from "./_lib.js";
import { page, library, readFilters, I } from "./_ui.js";

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context), url = new URL(context.request.url);
  let all = [], cols = [];
  try { [all, cols] = await Promise.all([allPapers(context), allCollections(context).catch(() => [])]); } catch (e) { return html(`<!doctype html><meta charset="utf-8"><title>Lỗi</title><p>Thư viện tạm thời không tải được, thử lại sau ít phút.</p>`, 503, 0); }
  const f = readFilters(url);
  const lib = library(all, f, "/thu-vien");
  const recent = all.filter((p) => Date.now() - new Date(p.updated_at || 0) < 30 * 864e5).length;
  const kinds = new Set(all.map((p) => p.kind)).size;
  const filtered = url.search.length > 1;
  const hotStrip = cols.length
    ? `<nav class="hc-strip" aria-label="Bộ đề & chủ đề hot"><span class="hc-strip-l">Chủ đề hot:</span>${cols.map((c) => `<a class="hc-pill hc-c-${esc(c.color || "purple")}" href="/bo-de/${esc(c.slug)}"><span>${esc(c.title)}</span></a>`).join("")}</nav>`
    : "";
  const provMap = new Map();
  for (const p of all) if (p.province) provMap.set(p.province, (provMap.get(p.province) || 0) + 1);
  const topProvs = [...provMap.entries()].sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0], "vi")).slice(0, 8);
  const provStrip = topProvs.length
    ? `<nav class="pv-strip" aria-label="Đề thi theo Tỉnh/Thành phố"><span class="hc-strip-l">Đề theo Tỉnh/TP:</span>${topProvs.map(([pv, n]) => `<a class="pv-pill" href="${provincePath(pv)}">${esc(pv)} <em>${n}</em></a>`).join("")}</nav>`
    : "";
  const body = `<section class="lh"><div class="w">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><span aria-current="page">Thư viện</span></nav>
  <h1>Thư viện tài liệu Toán học</h1>
  <p>Khám phá kho đề Toán được phân loại theo lớp, loại đề và năm học, dành cho học sinh và giáo viên. Xem đề miễn phí; đăng ký để thi thử và xem lời giải.</p>
  <ul class="lh-st"><li><b>${all.length.toLocaleString("vi-VN")}</b><span>đề trong thư viện</span></li><li><b>${GRADES.length}</b><span>khối lớp · ${kinds} loại đề</span></li><li><b>${recent.toLocaleString("vi-VN")}</b><span>đề cập nhật trong 30 ngày</span></li></ul>
  <form class="sb" action="/thu-vien" method="get" role="search" data-suggest>${I.search}<label class="sr" for="libq">Tìm trong thư viện</label><input id="libq" name="q" type="search" value="${f.q.replace(/"/g, "&quot;")}" placeholder="Tên trường, lớp, loại đề… (gõ không dấu cũng được)" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list"><button class="b-pr" type="submit">Tìm</button></form>
  ${hotStrip}${provStrip}
</div></section>
<div class="w">${lib.html}</div>`;
  const title = f.q ? `“${f.q}” – Thư viện đề Toán | ${BRAND.name}` : `Thư viện đề thi Toán 1–12 (Tiểu học, THCS, THPT) có đáp án & tải PDF | ${BRAND.name}`;
  const desc = `Thư viện ${all.length} đề kiểm tra, đề thi Toán lớp 1–12: Tiểu học, THCS, THPT, tuyển sinh lớp 6, lớp 10, thi thử tốt nghiệp THPT. Lọc theo lớp, tỉnh thành, loại đề, năm học; xem đề và tải file PDF miễn phí.`;
  return html(page({ title, desc, path: "/thu-vien", origin, body, active: "lib", noindex: filtered,
    jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Thư viện", "/thu-vien"]])] }), 200, filtered ? 300 : 600);
}
