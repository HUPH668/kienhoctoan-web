// /de/lop-8  -> danh sách đề Toán 8
// /de/<tên-đề>-<mã 12 kí tự>  -> trang đề (xem đề miễn phí; thi thử, đáp án, lời giải cần đăng ký)
import { siteOrigin, oldHost, rpc, page, html, notFound, esc, plain, paperInfo, paperPath, breadcrumbLd, KIND, KIND_ORDER, GRADES, BRAND } from "../_lib.js";

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const { params, request } = context;
  const origin = siteOrigin(context);
  const slug = String(params.slug || "");
  try {
    let m = slug.match(/^lop-(\d{1,2})$/);
    if (m && GRADES.includes(+m[1])) return gradePage(context, origin, +m[1]);
    m = slug.match(/-?([0-9a-f]{12})$/);
    if (m) return paperPage(context, origin, m[1], slug);
  } catch (e) {
    return html(`<!doctype html><meta charset="utf-8"><title>Lỗi</title><p>Trang tạm thời không tải được, thử lại sau ít phút.</p>`, 503, 0);
  }
  return notFound(origin);
}

async function gradePage(context, origin, g) {
  const list = await rpc(context, "pub_papers", { p_grade: g });
  const by = {};
  list.forEach((p) => (by[p.kind] = by[p.kind] || []).push(p));
  const kinds = KIND_ORDER.filter((k) => by[k]);
  const title = `Đề thi Toán ${g} có đáp án, lời giải – giữa kì, cuối kì | ${BRAND.name}`;
  const desc = `${list.length} đề kiểm tra Toán ${g} (${kinds.map((k) => KIND[k][0].toLowerCase()).join(", ")}) của các trường, xem đề miễn phí, thi thử trực tuyến chấm điểm ngay, có đáp án và lời giải chi tiết.`;
  const card = (p) => {
    const i = paperInfo(p), c = p.counts || {};
    const parts = [c.MC ? c.MC + " trắc nghiệm" : "", c.TF ? c.TF + " đúng/sai" : "", c.SA ? c.SA + " trả lời ngắn" : ""].filter(Boolean).join(" · ");
    return `<li class="pc" data-k="${esc(p.kind)}" data-s="${esc((i.seo + " " + i.orig).toLowerCase())}">
      <a href="${paperPath(p)}"><span class="pc-k">${esc(i.kindName)}${p.price > 1 ? ' <em class="sp">Đặc biệt</em>' : ""}</span><b>${esc(i.school || i.orig)}</b>
      <span class="pc-m">${i.year ? esc(i.year.replace(/\s*[-–]\s*/, "–")) + " · " : ""}${p.n} câu${parts ? " (" + parts + ")" : ""} · ${p.minutes} phút</span></a></li>`;
  };
  const body = `
<section class="pub-hero sm"><div class="pub-wrap">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span>›</span><a href="/de">Kho đề thi</a><span>›</span><span aria-current="page">Toán ${g}</span></nav>
  <h1>Đề thi Toán ${g} có đáp án</h1>
  <p class="lead">${list.length} đề kiểm tra của các trường, cập nhật liên tục. Xem đề miễn phí; đăng ký tài khoản để thi thử, chấm điểm ngay và xem lời giải chi tiết.</p>
  <div class="grades">${GRADES.map((x) => `<a href="/de/lop-${x}"${x === g ? ' aria-current="page" class="on"' : ""}>Toán ${x}</a>`).join("")}</div>
</div></section>
<section class="pub-wrap">
  ${list.length ? `<div class="pc-tools">
    <div class="chips" role="group" aria-label="Lọc theo loại đề"><button class="chip on" data-k="">Tất cả <span>${list.length}</span></button>${kinds.map((k) => `<button class="chip" data-k="${k}">${esc(KIND[k][0])} <span>${by[k].length}</span></button>`).join("")}</div>
    <label class="pc-search"><span class="sr">Tìm trường</span><input type="search" placeholder="Tìm theo tên trường…" id="q"></label>
  </div>
  ${kinds.map((k) => `<h2 class="pc-h" data-k="${k}">${esc(KIND[k][1])} Toán ${g}</h2><ul class="pc-list" data-k="${k}">${by[k].map(card).join("")}</ul>`).join("")}
  <p class="pc-none" hidden>Không có đề nào khớp.</p>` : `<div class="pub-empty"><h2>Đang cập nhật đề Toán ${g}</h2><p>Thầy đang soạn thêm đề cho khối này. Em xem các khối khác hoặc đăng ký để nhận thông báo khi có đề mới.</p></div>`}
</section>
${cta(null)}
<script>
(function(){var cur="",q=document.getElementById("q");function f(){var s=(q&&q.value||"").toLowerCase().trim(),any=0;
document.querySelectorAll(".pc").forEach(function(li){var ok=(!cur||li.dataset.k===cur)&&(!s||li.dataset.s.indexOf(s)>=0);li.hidden=!ok;if(ok)any=1;});
document.querySelectorAll(".pc-list,.pc-h").forEach(function(el){var k=el.dataset.k;el.hidden=!!(cur&&cur!==k)||!document.querySelector('.pc-list[data-k="'+k+'"] .pc:not([hidden])');});
var n=document.querySelector(".pc-none");if(n)n.hidden=!!any;}
document.querySelectorAll(".chip").forEach(function(b){b.onclick=function(){cur=b.dataset.k;document.querySelectorAll(".chip").forEach(function(x){x.classList.toggle("on",x===b);});f();};});
if(q)q.oninput=f;})();
</script>`;
  const ld = [breadcrumbLd(origin, [["Trang chủ", "/"], ["Kho đề thi", "/de"], ["Toán " + g, "/de/lop-" + g]]),
    { "@context": "https://schema.org", "@type": "ItemList", name: `Đề thi Toán ${g}`, numberOfItems: list.length,
      itemListElement: list.slice(0, 100).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: origin + paperPath(p), name: paperInfo(p).seo })) }];
  return html(page({ title, desc, path: "/de/lop-" + g, origin, body, jsonld: ld }));
}

const LETTER = ["A", "B", "C", "D", "E", "F"];
function figs(s, fg) {
  return String(s || "").replace(/<img[^>]*data-fig="([0-9a-f]+)"[^>]*>/g, (m, id) => fg[id] ? `<span class="fig">${fg[id]}</span>` : "");
}
function cta(p) {
  const href = p ? `/?thi=${p.id}` : "/?dk=1";
  return `<section class="pub-cta"><div class="pub-wrap">
  <div><h2>${p ? "Thi thử đề này, chấm điểm ngay" : "Học và thi thử miễn phí"}</h2>
  <p>Đăng ký tài khoản miễn phí để làm bài có đồng hồ tính giờ, chấm điểm tự động, xem đáp án, lời giải chi tiết và biết mình yếu bài nào.</p></div>
  <div class="cta-acts"><a class="btn acc big" href="${href}">${p ? "Thi thử ngay" : "Đăng ký miễn phí"}</a><a class="pub-login" href="/?dn=1${p ? "&thi=" + p.id : ""}">Đã có tài khoản? Đăng nhập</a></div>
</div></section>`;
}

async function paperPage(context, origin, id, slug) {
  const p = await rpc(context, "pub_paper", { p_id: id });
  if (!p) return notFound(origin);
  const path = paperPath(p);
  if ("/de/" + slug !== path) return Response.redirect(origin + path, 301);
  const info = paperInfo(p), c = p.counts || {}, fg = p.figs || {}, pgs = p.passages || {};
  const items = p.items || [];
  const PART = { MC: "Câu trắc nghiệm nhiều phương án lựa chọn", TF: "Câu trắc nghiệm đúng sai", SA: "Câu trắc nghiệm trả lời ngắn" };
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
    else opts = `<p class="dq-sa">Đáp số: <span></span></p>`;
    out += `<li class="dq"><div class="dq-h">Câu ${k}.</div><div class="dq-q">${figs(q.q, fg)}</div>${opts}</li>`;
  }
  if (lastT) out += "</ol>";
  const parts = [c.MC ? c.MC + " câu trắc nghiệm" : "", c.TF ? c.TF + " câu đúng/sai" : "", c.SA ? c.SA + " câu trả lời ngắn" : ""].filter(Boolean);
  const first = plain(items[0] && items[0].q).slice(0, 90);
  const title = `${info.seo} (có đáp án) | ${BRAND.name}`;
  const desc = `${info.seo}: ${c.n} câu (${parts.join(", ")}), thời gian ${p.minutes} phút. Xem đề miễn phí, thi thử trực tuyến chấm điểm ngay, có đáp án và lời giải chi tiết. ${first ? "Câu 1: " + first + "…" : ""}`.slice(0, 300);
  const body = `
<section class="pub-hero sm"><div class="pub-wrap">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span>›</span><a href="/de">Kho đề thi</a><span>›</span><a href="/de/lop-${p.g}">Toán ${p.g}</a><span>›</span><span aria-current="page">${esc(info.school || info.kindName)}</span></nav>
  <h1>${esc(info.seo)}</h1>
  ${info.orig && info.orig !== info.seo ? `<p class="orig">${esc(info.orig)}</p>` : ""}
  <ul class="meta">${p.price > 1 ? `<li class="sp">Đề đặc biệt · ${p.price} điểm</li>` : ""}<li><b>${c.n}</b> câu</li><li><b>${p.minutes}</b> phút</li>${parts.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
  <div class="hero-acts"><a class="btn acc big" href="/?thi=${p.id}">Thi thử đề này</a><a class="btn ghost-l" href="#de">Xem đề</a></div>
  <p class="note-l">${p.price > 1 ? `Đề đặc biệt: thi thử dùng ${p.price} điểm làm bài (tài khoản mới được tặng điểm, học mỗi ngày được thêm điểm).` : "Miễn phí khi đăng ký."} Làm bài có đồng hồ, chấm điểm ngay, xem đáp án và lời giải chi tiết.</p>
</div></section>
<article class="pub-wrap dq-wrap" id="de">
  ${out}
  <div class="dq-lock" role="note">
    <div class="dq-blur" aria-hidden="true"><p>Đáp án: 1.B 2.C 3.A 4.D 5.B 6.A 7.C 8.D 9.A 10.B 11.C 12.A</p><p>Lời giải chi tiết từng câu, các bước biến đổi và lưu ý thường gặp…</p></div>
    <div class="dq-lock-c"><h2>Đáp án và lời giải chi tiết</h2><p>Thi thử đề này để xem kết quả, đáp án đúng và lời giải từng câu.</p>
    <a class="btn acc" href="/?thi=${p.id}">Thi thử &amp; xem lời giải</a></div>
  </div>
</article>
${p.related && p.related.length ? `<section class="pub-wrap"><h2 class="pc-h">Đề Toán ${p.g} khác</h2><ul class="pc-list">${p.related.map((r) => {
    const ri = paperInfo(Object.assign({ g: p.g }, r));
    return `<li class="pc"><a href="${paperPath(Object.assign({ g: p.g }, r))}"><span class="pc-k">${esc(ri.kindName)}</span><b>${esc(ri.school || ri.orig)}</b><span class="pc-m">${ri.year ? esc(ri.year.replace(/\s*[-–]\s*/, "–")) : "Toán " + p.g}</span></a></li>`;
  }).join("")}</ul><p><a href="/de/lop-${p.g}">Xem tất cả đề Toán ${p.g} →</a></p></section>` : ""}
${cta(p)}`;
  const ld = [breadcrumbLd(origin, [["Trang chủ", "/"], ["Kho đề thi", "/de"], ["Toán " + p.g, "/de/lop-" + p.g], [info.seo, path]]),
    { "@context": "https://schema.org", "@type": "LearningResource", name: info.seo, description: desc, inLanguage: "vi",
      learningResourceType: "Đề kiểm tra", educationalLevel: "Lớp " + p.g, about: "Toán " + p.g, isAccessibleForFree: true,
      timeRequired: "PT" + p.minutes + "M", url: origin + path, dateModified: p.updated_at,
      provider: { "@type": "EducationalOrganization", name: BRAND.name, url: origin + "/" } }];
  return html(page({ title, desc, path, origin, body, jsonld: ld, katex: true }));
}
