// /de/lop-8  -> thư viện lọc sẵn Toán 8
// /de/<tên-đề>-<mã 12 kí tự>  -> trang đề (xem đề miễn phí; thi thử, đáp án, lời giải cần đăng ký)
// /de/tim?q=  -> chuyển sang /thu-vien?q=
import { siteOrigin, oldHost, rpc, html, esc, plain, paperInfo, paperPath, kindPath, provincePath, gradeLevel, SCOPE_LABEL, KIND_ORDER, KIND_SLUG, breadcrumbLd, KIND, GRADES, BRAND, allPapers, fmtDate, isJunk, texTables, KIND_SLUG as KSLUG, fold } from "../_lib.js";
import { page, notFound, emptyState, library, readFilters, bookGrid, cover, secHead, shareBar, KIND_SHORT, I } from "../_ui.js";
import { gradeSeo, ts6Seo } from "../_seo-content.js";

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const { params } = context;
  const origin = siteOrigin(context);
  const slug = String(params.slug || "");
  try {
    let m = slug.match(/^lop-(\d{1,2})$/);
    if (m && GRADES.includes(+m[1])) return gradePage(context, origin, +m[1]);
    if (slug === "tuyen-sinh-lop-6") return ts6Page(context, origin);
    if (slug === "tim") { const u = new URL(context.request.url); return Response.redirect(u.origin + "/thu-vien" + u.search, 301); }
    m = slug.match(/-?([0-9a-f]{12})$/);
    if (m) return paperPage(context, origin, m[1], slug);
  } catch (e) {
    return html(`<!doctype html><meta charset="utf-8"><title>Lỗi</title><p>Trang tạm thời không tải được, thử lại sau ít phút.</p>`, 503, 0);
  }
  return notFound(origin);
}

const crumb = (items) => `<nav class="crumb" aria-label="Đường dẫn">${items.map(([t, h], i) => i === items.length - 1 ? `<span aria-current="page">${esc(t)}</span>` : `<a href="${h}">${esc(t)}</a><span aria-hidden="true">/</span>`).join("")}</nav>`;

async function ts6Page(context, origin) {
  const url = new URL(context.request.url);
  const all = await allPapers(context);
  const mine = all.filter((p) => p.kind === "TS6");
  const f = readFilters(url);
  f.loai = [];
  const lib = library(mine, f, "/de/tuyen-sinh-lop-6");
  const filtered = url.search.length > 1;
  const title = `Đề thi tuyển sinh vào lớp 6 môn Toán có đáp án, tải PDF${mine.length ? ` (${mine.length} đề)` : ""} | ${BRAND.name}`;
  const desc = `Tuyển tập ${mine.length ? mine.length + " " : ""}đề thi tuyển sinh vào lớp 6 môn Toán các trường chất lượng cao (Trần Đại Nghĩa TP.HCM, Hà Nội – Amsterdam, Cầu Giấy, Nguyễn Tất Thành…) có đáp án, lời giải chi tiết và tải PDF miễn phí.`;
  const quickPills = `<nav class="lh-cats" aria-label="Nhóm đề Tiểu học & Tuyển sinh lớp 6">
    <a href="/de/tuyen-sinh-lop-6" aria-current="page">Tuyển sinh lớp 6 <em>${mine.length}</em></a>
    <a href="/de/lop-5">Đề thi Toán 5 <em>${all.filter((p) => p.g === 5).length}</em></a>
    <a href="/thu-vien?cap=th">Toàn bộ Tiểu học (1–5) <em>${all.filter((p) => p.g <= 5).length}</em></a>
    <a href="/tien-ich/tao-phieu-ren-chu">Tạo phiếu rèn chữ PDF</a>
  </nav>`;
  const contentHtml = mine.length
    ? lib.html
    : `<div style="padding:28px 0 64px">${emptyState("Kho đề Tuyển sinh vào lớp 6 đang được cập nhật", "Thầy Hùng đang biên soạn và đưa lên kho đề thi vào lớp 6 (Trần Đại Nghĩa, Hà Nội – Amsterdam, các trường chất lượng cao và đề luyện tổng hợp). Phụ huynh và các em khám phá thêm đề Toán 5–6 hoặc công cụ Tạo phiếu rèn chữ trong thư viện nhé!", `<a class="b-pr" href="/de/lop-6">Xem đề Toán 6</a><a class="b-gh" href="/thu-vien">Mở thư viện</a><a class="b-gh" href="/tien-ich/tao-phieu-ren-chu">Tạo phiếu rèn chữ PDF</a>`)}</div>`;
  const seo = ts6Seo(mine.length);
  const body = `<section class="lh"><div class="w">
  ${crumb([["Trang chủ", "/"], ["Thư viện", "/thu-vien"], ["Tuyển sinh vào lớp 6"]])}
  <h1>Đề thi tuyển sinh vào lớp 6 môn Toán có đáp án, tải PDF</h1>
  <p>Tổng hợp đề thi khảo sát, đánh giá năng lực và tuyển sinh vào lớp 6 các trường chất lượng cao (Trần Đại Nghĩa, Hà Nội – Amsterdam, Cầu Giấy, các tỉnh thành) cùng đề luyện tổng hợp. Xem đề và tải file PDF miễn phí; đăng ký để thi thử chấm điểm ngay.</p>
  <form class="sb" action="/de/tuyen-sinh-lop-6" method="get" role="search">${I.search}<label class="sr" for="ts6q">Tìm đề tuyển sinh lớp 6</label><input id="ts6q" name="q" type="search" value="${esc(f.q)}" placeholder="Tìm theo tên trường (Trần Đại Nghĩa, Amsterdam…), năm học…" autocomplete="off"><button class="b-pr" type="submit">Tìm</button></form>
  ${quickPills}
</div></section>
<div class="w">${contentHtml}</div>${seo.html}`;
  const ld = [breadcrumbLd(origin, [["Trang chủ", "/"], ["Thư viện", "/thu-vien"], ["Tuyển sinh vào lớp 6", "/de/tuyen-sinh-lop-6"]]),
    ...(mine.length ? [{ "@context": "https://schema.org", "@type": "ItemList", name: "Đề thi tuyển sinh vào lớp 6 môn Toán", numberOfItems: lib.total,
      itemListElement: lib.shown.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: origin + paperPath(p), name: paperInfo(p).seo })) }] : []),
    seo.ld];
  return html(page({ title, desc, path: "/de/tuyen-sinh-lop-6", origin, body, jsonld: ld, active: "ts6", noindex: !mine.length || (filtered && !/^\?trang=\d+$/.test(url.search)) }), 200, filtered ? 300 : 600);
}

async function gradePage(context, origin, g) {
  const url = new URL(context.request.url);
  const all = await allPapers(context);
  const f = readFilters(url, g);
  const lib = library(all, f, "/de/lop-" + g, g);
  const mine = all.filter((p) => p.g === g);
  const filtered = url.search.length > 1;
  const lvl = gradeLevel(g);
  const extraDesc = g === 12 ? ", thi thử tốt nghiệp THPT" : (g === 9 ? ", tuyển sinh vào lớp 10" : (g === 5 ? ", ôn thi tuyển sinh vào lớp 6" : ""));
  const title = `Đề thi Toán ${g} (${lvl}) có đáp án, lời giải & tải PDF – giữa kì, cuối kì | ${BRAND.name}`;
  const desc = `${mine.length ? mine.length + " " : ""}đề kiểm tra Toán ${g} (${lvl}) của các trường: giữa kì, cuối kì${extraDesc}. Xem đề và tải file PDF miễn phí, thi thử trực tuyến chấm điểm ngay, có đáp án và lời giải chi tiết.`;
  const catPillsArr = KIND_ORDER.filter((k) => KIND_SLUG[k]).map((k) => [k, mine.filter((p) => p.kind === k).length]).filter(([, n]) => n > 0)
    .map(([k, n]) => `<a href="${kindPath(g, k)}">${esc(KIND_SHORT[k])} <em>${n}</em></a>`);
  if (g === 5) catPillsArr.push(`<a href="/de/tuyen-sinh-lop-6">Tuyển sinh vào lớp 6 <em>${all.filter((p) => p.kind === "TS6").length}</em></a>`);
  const catPills = catPillsArr.join("");
  const contentHtml = mine.length
    ? lib.html
    : `<div style="padding:28px 0 64px">${emptyState("Kho đề Toán " + g + " (" + lvl + ") đang được cập nhật", "Thầy Hùng đang biên soạn và bổ sung đề kiểm tra giữa kì, cuối kì Toán " + g + " theo chương trình GDPT 2018. Phụ huynh và các em khám phá thêm thư viện đề hoặc các tiện ích học tập nhé!", `<a class="b-pr" href="/thu-vien">Mở toàn bộ thư viện</a>${g <= 5 ? `<a class="b-gh" href="/de/tuyen-sinh-lop-6">Tuyển sinh lớp 6</a><a class="b-gh" href="/tien-ich/tao-phieu-ren-chu">Tạo phiếu rèn chữ PDF</a>` : ""}`)}</div>`;
  const seo = gradeSeo(g, mine.length);
  const body = `<section class="lh"><div class="w">
  ${crumb([["Trang chủ", "/"], ["Thư viện", "/thu-vien"], ["Toán " + g]])}
  <h1>Đề thi Toán ${g} (${lvl}) có đáp án, lời giải</h1>
  <p>${mine.length ? `${mine.length} đề` : "Kho đề"} kiểm tra Toán ${g} (${lvl}) của các trường${extraDesc}, cập nhật thường xuyên theo chương trình GDPT 2018. Xem đề và tải file PDF miễn phí; đăng ký tài khoản để thi thử, chấm điểm và xem lời giải chi tiết.</p>
  <form class="sb" action="/de/lop-${g}" method="get" role="search">${I.search}<label class="sr" for="libq">Tìm đề Toán ${g}</label><input id="libq" name="q" type="search" value="${esc(f.q)}" placeholder="Tìm đề Toán ${g} theo tên trường…" autocomplete="off"><button class="b-pr" type="submit">Tìm</button></form>
  ${catPills ? `<nav class="lh-cats" aria-label="Loại đề Toán ${g}">${catPills}</nav>` : ""}
</div></section>
<div class="w">${contentHtml}</div>${seo.html}`;
  const ld = [breadcrumbLd(origin, [["Trang chủ", "/"], ["Thư viện", "/thu-vien"], ["Toán " + g, "/de/lop-" + g]]),
    ...(mine.length ? [{ "@context": "https://schema.org", "@type": "ItemList", name: `Đề thi Toán ${g}`, numberOfItems: lib.total,
      itemListElement: lib.shown.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: origin + paperPath(p), name: paperInfo(p).seo })) }] : []),
    seo.ld];
  return html(page({ title, desc, path: "/de/lop-" + g, origin, body, jsonld: ld, active: g, noindex: !mine.length || (filtered && !/^\?trang=\d+$/.test(url.search)) }), 200, filtered ? 300 : 600);
}

const LETTER = ["A", "B", "C", "D", "E", "F"];
function figs(s, fg) {
  return texTables(String(s || "")).replace(/<img[^>]*data-fig="([0-9a-f]+)"[^>]*>/g, (m, id) => fg[id] ? `<span class="fig">${fg[id]}</span>` : "");
}
async function paperPage(context, origin, id, slug) {
  const p = await rpc(context, "pub_paper", { p_id: id });
  if (!p) return movedPaper(context, origin, slug);
  if (isJunk(p)) return notFound(origin);
  const path = paperPath(p);
  if ("/de/" + slug !== path) return Response.redirect(origin + path, 301);
  const info = paperInfo(p), c = p.counts || {}, fg = p.figs || {}, pgs = p.passages || {};
  const items = p.items || [];
  const PART = { MC: "Câu trắc nghiệm nhiều phương án lựa chọn", TF: "Câu trắc nghiệm đúng sai", SA: "Câu trắc nghiệm trả lời ngắn", TL: "Câu tự luận" };
  let out = "", lastT = null, lastGrp = null, part = 0, k = 0;
  for (const q of items) {
    if (q.t !== lastT) {
      if (lastT) out += "</ol>";
      part++; k = 0;
      out += `<h2 class="dq-part">Phần ${["I", "II", "III", "IV"][part - 1] || part}. ${PART[q.t] || ""}</h2><ol class="dq-list">`;
      lastT = q.t;
    }
    if (q.grp && q.grp !== lastGrp && pgs[q.grp]) out += `<li class="dq-pg">${figs(pgs[q.grp], fg)}</li>`;
    lastGrp = q.grp;
    k++;
    const o = Array.isArray(q.o) ? q.o : [];
    let opts = "";
    if (q.t === "MC") opts = `<ol class="dq-o mc">${o.map((x, j) => `<li><b>${LETTER[j]}.</b> ${figs(x, fg)}</li>`).join("")}</ol>`;
    else if (q.t === "TF") opts = `<ol class="dq-o tf">${o.map((x, j) => `<li><b>${"abcdef"[j]})</b> ${figs(x, fg)}</li>`).join("")}</ol>`;
    else if (q.t === "SA") opts = `<p class="dq-sa">Đáp số: <span></span></p>`;
    else opts = "";
    out += `<li class="dq"><div class="dq-h">Câu ${k}.</div><div class="dq-q">${figs(q.q, fg)}</div>${opts}</li>`;
  }
  if (lastT) out += "</ol>";
  const parts = [c.MC ? c.MC + " câu trắc nghiệm" : "", c.TF ? c.TF + " câu đúng/sai" : "", c.SA ? c.SA + " câu trả lời ngắn" : "", c.TL ? c.TL + " câu tự luận" : ""].filter(Boolean);
  const pureEssay = (c.TL || 0) > 0 && !(c.MC || 0) && !(c.TF || 0) && !(c.SA || 0);
  const first = plain(items[0] && items[0].q).slice(0, 90);
  const sh = seoHead(p, info);
  const title = (sh + " có đáp án, tải PDF").length <= 62 ? `${sh} có đáp án, tải PDF | ${BRAND.name}` : `${sh} (có đáp án, PDF)`;
  const desc = `${sh}: ${c.n} câu (${parts.join(", ")}), thời gian ${p.minutes} phút. Xem đề và tải file PDF miễn phí, thi thử trực tuyến chấm điểm ngay, có đáp án và lời giải chi tiết. ${first ? "Câu 1: " + first + "…" : ""}`.slice(0, 300);
  let all = [];
  try { all = await allPapers(context); } catch (e) { }
  const byId = new Map(all.map((x) => [x.id, x]));
  const rel = (p.related || []).map((r) => byId.get(r.id)).filter(Boolean).slice(0, 5);
  const relIds = new Set(rel.map((x) => x.id));
  const provSameG = p.province ? all.filter((x) => x.id !== p.id && x.g === p.g && x.province === p.province && !relIds.has(x.id)) : [];
  const provOtherG = p.province && provSameG.length < 5 ? all.filter((x) => x.id !== p.id && x.g !== p.g && x.province === p.province && !relIds.has(x.id)) : [];
  const provRel0 = provSameG.concat(provOtherG);
  // đề khác của cùng trường (mọi lớp, mọi kì) — liên kết nội bộ theo tên trường
  const sk = schoolKey(info.school);
  const sameSchool = sk ? all.filter((x) => x.id !== p.id && !relIds.has(x.id) && schoolKey(infoOf(x).school) === sk)
    .sort((a, b) => (infoOf(b).year || "").localeCompare(infoOf(a).year || "") || a.g - b.g).slice(0, 5) : [];
  const ssIds = new Set(sameSchool.map((x) => x.id));
  const provRel = provRel0.filter((x) => !ssIds.has(x.id)).slice(0, 5);
  const provAllSameG = provRel.length > 0 && provRel.every((x) => x.g === p.g);
  const utilBox = p.g <= 5
    ? `<aside class="ut-callout" aria-label="Tiện ích hỗ trợ học sinh Tiểu học">
  <div class="ut-callout-t"><b>Tiện ích Tiểu học miễn phí từ Kiến Học Toán</b><span>Tạo phiếu luyện chữ 4 ô ly chuẩn Bộ GD&ĐT (tải PDF in ngay) hoặc khám phá bộ đề ôn thi tuyển sinh vào lớp 6.</span></div>
  <div class="ut-callout-a"><a class="b-pr b-sm" href="/tien-ich/tao-phieu-ren-chu">Tạo phiếu rèn chữ PDF</a><a class="b-gh b-sm" href="/de/tuyen-sinh-lop-6">Tuyển sinh lớp 6</a></div>
</aside>`
    : `<aside class="ut-callout" aria-label="Tiện ích hỗ trợ giải Toán ${p.g}">
  <div class="ut-callout-t"><b>Cần máy tính hay vẽ hình khi làm đề Toán ${p.g}?</b><span>Mở ngay Máy tính khoa học fx-580VN X hoặc Bảng phụ vẽ hình 2D/3D miễn phí ngay trên trình duyệt.</span></div>
  <div class="ut-callout-a"><a class="b-pr b-sm" href="/tien-ich/may-tinh-khoa-hoc">Máy tính fx-580VN X</a><a class="b-gh b-sm" href="/tien-ich/bang-phu-ve-hinh">Bảng phụ 2D/3D</a>${p.g === 8 ? `<a class="b-gh b-sm" href="/ai-geolab">AI-GeoLab Tứ giác</a>` : ""}</div>
</aside>`;
  const kindName = KIND_SHORT[p.kind] || "Đề kiểm tra";
  const dl = [["Khối lớp", `<a href="/de/lop-${p.g}">Toán ${p.g}</a> · ${gradeLevel(p.g)}`], ["Loại đề", `<a href="${kindPath(p.g, p.kind)}">${esc(kindName)}</a>`],
    p.province ? ["Tỉnh / Thành phố", `<a href="${provincePath(p.province, p.g)}">${esc(p.province)}</a>${p.scope && SCOPE_LABEL[p.scope] ? ` · ${esc(SCOPE_LABEL[p.scope])}` : ""}`] : (p.scope && SCOPE_LABEL[p.scope] ? ["Phạm vi đề", esc(SCOPE_LABEL[p.scope])] : null),
    info.year ? ["Năm học", esc(info.year.replace(/\s*[-–]\s*/, "–"))] : null, info.school ? ["Đơn vị ra đề", esc(info.school)] : null,
    ["Số câu", `${c.n} câu (${esc(parts.join(", "))})`], ["Thời gian", `${p.minutes} phút`], ["Hình thức", pureEssay ? "Đề tự luận · Xem đề & tải PDF miễn phí" : "Làm trực tuyến, chấm điểm tự động"], ["Biên tập", `<a href="/gioi-thieu#thay-hung">${esc(BRAND.teacher)}</a>`], p.updated_at ? ["Cập nhật", fmtDate(p.updated_at)] : null].filter(Boolean);
  const pdfName = (slug.replace(/-[0-9a-f]{12}$/, "") || ("de-toan-" + p.g + "-" + p.id)) + ".pdf";
  const body = `<section class="dh"><div class="w">
  ${crumb([["Trang chủ", "/"], ["Thư viện", "/thu-vien"], ["Toán " + p.g, "/de/lop-" + p.g], [info.school || kindName]])}
  <div class="dh-g">
    <div class="dh-cv">${cover(p, { cls: "bl" })}</div>
    <div class="dh-i">
      <span class="bd k-${KIND[p.kind] ? p.kind : "KHAC"}">${esc(kindName)}</span>${p.province ? ` <a class="bd prov" href="${provincePath(p.province)}">${esc(p.province)}</a>` : ""}${p.scope && SCOPE_LABEL[p.scope] ? ` <span class="bd scope">${esc(SCOPE_LABEL[p.scope])}</span>` : ""}${p.price > 1 ? ` <span class="bd sp">Đề đặc biệt · ${p.price} điểm</span>` : ""}${Array.isArray(p.tags) && p.tags.length ? p.tags.map((tg) => ` <a class="bd dh-tag" href="/thu-vien?chu_de=${encodeURIComponent(tg)}">#${esc(tg)}</a>`).join("") : ""}
      <h1>${esc(sh)}</h1>
      ${info.orig && info.orig !== info.seo && info.orig !== sh ? `<p class="dh-o">${esc(info.orig)}</p>` : ""}
      <dl class="dh-dl">${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
      <div class="dh-a">${pureEssay ? `<a class="b-pr b-lg" href="/?giai=${p.id}">Xem lời giải chi tiết</a>` : `<a class="b-pr b-lg" href="/?thi=${p.id}">Thi thử đề này</a>`}<button type="button" class="b-gold b-lg pub-dl" data-pdf-btn data-pdf-name="${esc(pdfName)}" data-pdf-label="Tải đề PDF">${I.dl}<span>Tải đề PDF</span></button><a class="b-gh b-lg" href="#de">Xem trước đề</a></div>
      <p class="dh-n">${pureEssay ? "Xem đề và tải file PDF miễn phí. Đăng nhập tài khoản học sinh miễn phí để xem lời giải chi tiết từng câu tự luận." : `${p.price > 1 ? `Đề đặc biệt: lần thi đầu dùng ${p.price} điểm làm bài; tài khoản mới được tặng điểm, học mỗi ngày được thêm điểm. ` : "Miễn phí với tài khoản học sinh. "}Tải đề PDF miễn phí để in hoặc tự làm; đáp án và lời giải chi tiết hiện sau khi nộp bài.`}</p>
      ${shareBar(origin + path, info.seo, "Chia sẻ đề này:")}
    </div>
  </div>
</div></section>
<div class="w dt-body">
  <article class="sheet" id="de" aria-label="Nội dung đề">
    <div class="sheet-bar"><span class="sheet-bar-note">Bản xem trước đầy đủ đề thi (không gồm đáp án)</span><button type="button" class="b-gh b-sm pub-dl" data-pdf-btn data-pdf-name="${esc(pdfName)}" data-pdf-label="Tải đề PDF">${I.dl}<span>Tải đề PDF</span></button></div>
    <header class="sheet-h"><b>${esc(info.orig || info.seo)}</b><span>Môn Toán ${p.g} · Thời gian làm bài: ${p.minutes} phút</span></header>
    ${out}
    <div class="lock" role="note">
      <div class="lock-blur" aria-hidden="true"><p>Đáp án: 1.B 2.C 3.A 4.D 5.B 6.A 7.C 8.D 9.A 10.B 11.C 12.A</p><p>Lời giải chi tiết từng câu, các bước biến đổi và lưu ý thường gặp…</p></div>
      <div class="lock-c"><h2>${pureEssay ? "Lời giải chi tiết từng câu tự luận" : "Đáp án và lời giải chi tiết"}</h2><p>${pureEssay ? "Đăng nhập tài khoản học sinh (miễn phí) để xem hướng dẫn giải chi tiết của đề này." : "Thi thử đề này để xem điểm, đáp án đúng và lời giải từng câu."}</p><a class="b-pr" href="${pureEssay ? `/?giai=${p.id}` : `/?thi=${p.id}`}">${pureEssay ? "Đăng nhập & xem lời giải" : "Thi thử & xem lời giải"}</a></div>
    </div>
  </article>
  ${utilBox}
  ${sameSchool.length ? `<section class="sec">${secHead(`Đề thi khác của ${esc(info.school)}`, "Các kì, các lớp khác của cùng trường", null)}${bookGrid(sameSchool, "row5")}</section>` : ""}
  ${rel.length ? `<section class="sec">${secHead(`Đề Toán ${p.g} cùng loại`, "", [kindPath(p.g, p.kind), "Xem tất cả"])}${bookGrid(rel, "row5")}</section>` : ""}
  ${provRel.length ? `<section class="sec">${secHead(provAllSameG ? `Đề Toán ${p.g} tại ${esc(p.province)}` : `Đề Toán khác tại ${esc(p.province)}`, "", [provAllSameG ? provincePath(p.province, p.g) : provincePath(p.province), "Xem tất cả"])}${bookGrid(provRel, "row5")}</section>` : ""}
</div>`;
  const ld = [breadcrumbLd(origin, [["Trang chủ", "/"], ["Thư viện", "/thu-vien"], ["Toán " + p.g, "/de/lop-" + p.g], [info.seo, path]]),
    { "@context": "https://schema.org", "@type": "LearningResource", name: info.seo, description: desc, inLanguage: "vi",
      learningResourceType: "Đề kiểm tra", educationalUse: "Luyện thi, tự kiểm tra", encodingFormat: ["text/html", "application/pdf"],
      educationalLevel: "Lớp " + p.g, about: "Toán " + p.g, isAccessibleForFree: true,
      timeRequired: "PT" + p.minutes + "M", url: origin + path, dateModified: p.updated_at,
      provider: { "@type": "EducationalOrganization", name: BRAND.name, url: origin + "/" },
      editor: { "@type": "Person", name: "Lê Văn Hùng", jobTitle: "Giáo viên Toán", url: origin + "/gioi-thieu#thay-hung" } }];
  return html(page({ title, desc, path, origin, body, jsonld: ld, katex: true, pdf: true, active: p.g }));
}

// tiêu đề theo cách người dùng gõ tìm: "Đề thi cuối kì 1 Toán 8 THCS Nguyễn Trường Tộ Hà Nội 2025–2026"
// (đường dẫn vẫn theo paperInfo().seo để không đổi URL)
const EXAM_K = new Set(["GHK1", "CHK1", "GHK2", "CHK2"]);
function seoHead(p, info) {
  const k = KIND[p.kind] || KIND.KHAC;
  const head = EXAM_K.has(p.kind) ? `Đề thi ${k[0].toLowerCase()} Toán ${p.g}` : (["TNTHPT", "DGNL", "TS6", "TS10", "HSG"].includes(p.kind) ? `${k[1]} Toán ${p.g}` : `Đề kiểm tra Toán ${p.g}`);
  return [head, info.school, info.year ? "năm học " + info.year : ""].filter(Boolean).join(" ").replace(/\s+/g, " ").slice(0, 110);
}
const INFO = new Map();
const infoOf = (x) => { let v = INFO.get(x.id); if (!v) { v = paperInfo(x); INFO.set(x.id, v); if (INFO.size > 6000) INFO.clear(); } return v; };
const schoolKey = (s) => { const k = fold(s).replace(/[^a-z0-9]+/g, " ").trim(); return k.length >= 6 && /[a-z]{3}/.test(k) ? k : ""; };

// đề đã ẩn / đổi mã: chuyển (301) sang đề cùng tên còn hiện, nếu không thì trang Lớp × Loại đề, rồi trang Lớp
async function movedPaper(context, origin, slug) {
  const base = slug.replace(/-?[0-9a-f]{12}$/, "");
  let all = [];
  try { all = await allPapers(context); } catch (e) { all = []; }
  if (base) {
    const same = all.find((x) => paperPath(x).replace(/^\/de\//, "").replace(/-[0-9a-f]{12}$/, "") === base);
    if (same) return Response.redirect(origin + paperPath(same), 301);
  }
  const g = +((base.match(/(?:^|-)toan-(\d{1,2})(?:-|$)/) || [])[1] || 0);
  if (GRADES.includes(g)) {
    const k = Object.keys(KSLUG).find((kk) => base.includes(KSLUG[kk]) && all.some((x) => x.g === g && x.kind === kk));
    return Response.redirect(origin + (k ? kindPath(g, k) : "/de/lop-" + g), 301);
  }
  return notFound(origin);
}
