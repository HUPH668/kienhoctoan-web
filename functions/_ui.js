// Giao diện công khai "nhà sách Toán học": đầu trang, chân trang, bìa tài liệu, thẻ sách, thư viện có bộ lọc.
// Mọi số liệu lấy từ dữ liệu thật (pub_papers); không có lượt xem / lượt tải vì hệ thống chưa ghi nhận.
import { chromeHeader, chromeFooter, phaseNow, phaseId } from "./_home.js";
import { BRAND, GRADES, gradeLevel, KIND, KIND_ORDER, SCOPE_LABEL, esc, paperInfo, paperPath, fold, fmtDate, byNewest, html, bust } from "./_lib.js";

/* ---------------- biểu tượng ---------------- */
export const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="ktg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a4be0"/><stop offset=".55" stop-color="#4527a0"/><stop offset="1" stop-color="#2f1a73"/></linearGradient></defs><rect width="40" height="40" rx="10" fill="url(#ktg)"/><path d="M7 22.5l4.2-2.6 5.6 10.6L27.6 9H34" fill="none" stroke="#ffd23f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const MARK = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 22.5l4.2-2.6 5.6 10.6L27.6 9H34" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const I = {
  search: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  user: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20.5c1.6-3.6 4.5-5.2 8-5.2s6.4 1.6 8 5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  down: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  filter: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  x: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  dl: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M4.5 19h15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5h2.6l1.5 4.3-2 1.4a11 11 0 0 0 6.1 6.1l1.4-2 4.3 1.5v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
};

/* ---------------- bìa tài liệu ----------------
   Màu theo loại đề (giữa kì, cuối kì…), họa tiết hình học đổi theo mã đề để kệ sách không đơn điệu. */
const MOTIF = [
  // đường tròn và tiếp tuyến
  `<circle cx="78" cy="70" r="34"/><circle cx="78" cy="70" r="2.5" class="f"/><path d="M30 118L128 34"/><path d="M78 70L112 52"/>`,
  // parabol trên hệ trục
  `<path d="M14 96H136M76 16V128"/><path d="M28 24Q76 172 124 24"/><circle cx="76" cy="96" r="2.5" class="f"/>`,
  // tam giác và đường tròn nội tiếp
  `<path d="M20 120L120 120L58 22Z"/><circle cx="66" cy="90" r="24"/><path d="M58 22L66 120"/>`,
  // lưới điểm và đường thẳng
  `<g class="f">${Array.from({ length: 30 }, (_, i) => `<circle cx="${18 + (i % 6) * 22}" cy="${22 + Math.floor(i / 6) * 22}" r="1.8"/>`).join("")}</g><path d="M14 120L128 26"/>`,
  // hình sin
  `<path d="M6 70C26 20 46 20 66 70S106 120 126 70 146 20 160 50"/><path d="M6 70H150"/>`,
  // khối hộp
  `<path d="M40 50L90 30L130 50L80 70Z"/><path d="M40 50V104L80 124V70M130 50V104L80 124"/><path d="M90 30V84L40 104M90 84L130 104" class="d"/>`,
];
const hashN = (s, n) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % n; };
export const KIND_FULL = {
  GHK1: "Giữa học kì 1", CHK1: "Cuối học kì 1", GHK2: "Giữa học kì 2", CHK2: "Cuối học kì 2",
  TS6: "Tuyển sinh vào lớp 6", TS10: "Tuyển sinh vào lớp 10", TNTHPT: "Thi thử tốt nghiệp THPT",
  DGNL: "Thi thử Đánh giá năng lực", HSG: "Thi học sinh giỏi", CASIO: "Giải toán Casio (MTCT)", BAI: "Theo bài học", KHAC: "Đề kiểm tra khác",
};
export const KIND_SHORT = {
  GHK1: "Giữa kì 1", CHK1: "Cuối kì 1", GHK2: "Giữa kì 2", CHK2: "Cuối kì 2",
  TS6: "Tuyển sinh 6", TS10: "Tuyển sinh 10", TNTHPT: "Thi thử TN THPT",
  DGNL: "Đánh giá năng lực", HSG: "Học sinh giỏi", CASIO: "Giải toán Casio", BAI: "Theo bài", KHAC: "Đề kiểm tra",
};
// tên ngắn để in lên bìa / thẻ: trường, hoặc tên bài (bỏ "Đề số …", "Toán 11 (Kết nối tri thức)")
export function shortTitle(p) {
  const i = paperInfo(p);
  if (i.school) return i.school;
  return i.orig.replace(/^Đề số\s*\d+\s*[-–]\s*/i, "").replace(/\s*[-–]\s*Toán\s*\d+\s*(\(.*\))?\s*$/i, "").replace(/\s*[-–]\s*Năm học\s*20\d\d.*$/i, "").trim() || i.orig;
}
export function cover(p, opt = {}) {
  const i = paperInfo(p);
  const k = KIND[p.kind] ? p.kind : "KHAC";
  const title = shortTitle(p);
  return `<span class="cv k-${k}${opt.cls ? " " + opt.cls : ""}" aria-hidden="true">
<svg class="cv-m" viewBox="0 0 150 140" preserveAspectRatio="xMidYMid slice">${MOTIF[hashN(p.id, MOTIF.length)]}</svg>
<span class="cv-top"><i>${MARK}</i>Kiến Học Toán</span>
<span class="cv-g"><small>Toán</small>${p.g}</span>
<span class="cv-k">${esc(KIND_SHORT[k])}</span>
<span class="cv-t">${esc(title)}</span>
${i.year ? `<span class="cv-y">${esc(i.year)}</span>` : ""}
</span>`;
}

/* ---------------- thẻ sách ---------------- */
export function bookCard(p) {
  const i = paperInfo(p), c = p.counts || {};
  const head = (i.seo.split(" – ")[0] || i.seo).replace(/ năm học .*/, "");
  return `<li class="bk"><a href="${paperPath(p)}" aria-label="${esc(i.seo)}">
<span class="bk-c">${cover(p)}<span class="bk-go">Xem đề ${I.arrow}</span></span>
<span class="bk-b">
<span class="bk-badges"><span class="bd k-${KIND[p.kind] ? p.kind : "KHAC"}">${esc(KIND_SHORT[p.kind] || "Đề kiểm tra")}</span>${p.province ? `<span class="bd prov">${esc(p.province)}</span>` : ""}${p.price > 1 ? '<span class="bd sp">Đề đặc biệt</span>' : ""}</span>
<b class="bk-t">${esc(shortTitle(p))}</b>
<span class="bk-s">${esc(head)}</span>
<span class="bk-m"><span>${p.n} câu</span><span>${p.minutes} phút</span>${p.updated_at ? `<span>${fmtDate(p.updated_at)}</span>` : ""}</span>
</span>
</a></li>`;
}
export const bookGrid = (list, cls = "") => `<ul class="bkg${cls ? " " + cls : ""}">${list.map(bookCard).join("")}</ul>`;
export const secHead = (title, sub, link) => `<div class="sh"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${link ? `<a class="sh-l" href="${link[0]}">${link[1]} ${I.arrow}</a>` : ""}</div>`;

/* ---------------- thanh chia sẻ nhanh (Facebook / Zalo / Copy link) ---------------- */
const IC_FB = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.87.25-1.46 1.5-1.46h1.6V4.45c-.28-.04-1.22-.12-2.32-.12-2.3 0-3.88 1.4-3.88 3.98v2.2H7.8v3h2.6V21h3.1z" fill="currentColor"/></svg>`;
const IC_LINK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11.2 4.7M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07l1.6-1.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const IC_SHARE = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="19" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" stroke="currentColor" stroke-width="2"/></svg>`;
export function shareBar(fullUrl, title, label = "Chia sẻ nhanh:") {
  const u = encodeURIComponent(fullUrl);
  return `<div class="sh-bar" role="group" aria-label="Chia sẻ trang này">
  <span class="sh-lb">${esc(label)}</span>
  <a class="sh-btn fb" href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener nofollow">${IC_FB}<span>Facebook</span></a>
  <button type="button" class="sh-btn zalo" data-share-native data-share-title="${esc(title)}" data-copy-url="${esc(fullUrl)}" data-copy-ok="Đã chép link Zalo ✓">${IC_SHARE}<span>Gửi Zalo</span></button>
  <button type="button" class="sh-btn cp" data-copy-url="${esc(fullUrl)}" data-copy-ok="Đã sao chép ✓">${IC_LINK}<span>Sao chép link</span></button>
</div>`;
}

/* ---------------- đầu trang / chân trang ---------------- */
export function siteHeader(active) {
  const cur = (k) => (k === active ? ' aria-current="page"' : "");
  const grades = GRADES.map((g) => `<a href="/de/lop-${g}"${cur(g)}><b>Toán ${g}</b><small>${gradeLevel(g)}</small></a>`).join("");
  return `<header class="hd" id="top">
<div class="hd-in w">
  <a class="hd-logo" href="/">${LOGO}<span><b>${esc(BRAND.name)}</b><small>Nhà sách Toán học trực tuyến</small></span></a>
  <nav class="hd-nav" id="hdNav" aria-label="Chính">
    <a href="/"${cur("home")}>Trang chủ</a>
    <a href="/gioi-thieu"${cur("about")}>Giới thiệu</a>
    <a href="/thu-vien"${cur("lib")}>Thư viện</a>
    <div class="nv"><button type="button" class="nv-b" aria-expanded="false" aria-controls="ddDe"${typeof active === "number" || active === "ts6" ? ' data-on="1"' : ""}>Đề thi ${I.down}</button>
      <div class="nv-m" id="ddDe"><div class="nv-g">${grades}</div><a class="nv-x" href="/de-thi/cuoi-ki-1">Đề thi cuối kì 1 (mọi lớp)</a><a class="nv-x" href="/de/tuyen-sinh-lop-6">Tuyển sinh vào lớp 6</a><a class="nv-x" href="/de/lop-9/tuyen-sinh-lop-10">Tuyển sinh vào lớp 10</a><a class="nv-x" href="/de/lop-12/thi-thu-tn-thpt">Thi thử tốt nghiệp THPT</a><a class="nv-x" href="/thu-vien">Toàn bộ thư viện</a></div></div>
    <a href="/tien-ich"${cur("tools")}>Tiện ích</a>
  </nav>
  <form class="hd-s" action="/thu-vien" method="get" role="search" data-suggest><label class="sr" for="hdq">Tìm tài liệu</label>${I.search}<input id="hdq" name="q" type="search" placeholder="Tìm đề, tên trường…" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list"></form>
  <div class="hd-acc"><a class="b-gh" href="/?dn=1" data-auth="dn">${I.user}<span>Đăng nhập</span></a><a class="b-pr sm" href="/?dk=1" data-auth="dk">Đăng ký</a></div>
  <button type="button" class="hd-mb" aria-expanded="false" aria-controls="hdNav" aria-label="Mở menu">${I.menu}</button>
</div>
<nav class="hd-gb" aria-label="Chọn khối lớp 1 đến 12"><div class="w"><a href="/" aria-label="Trang chủ">🏠</a>${GRADES.map((g) => `<a href="/de/lop-${g}"${cur(g)}>LỚP ${g}</a>`).join("")}<a href="/thu-vien"${cur("lib")}>ĐỀ THI</a><a class="y" href="/tien-ich"${cur("tools")}>TIỆN ÍCH ✦</a></div></nav>
</header>`;
}
export function siteFab() {
  const phFmt = BRAND.phone.replace(/(\d{4})(\d{3})(\d{3})/, "$1 $2 $3");
  const icZalo = `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 4C10.27 4 4 9.73 4 16.8c0 3.74 1.77 7.1 4.6 9.42-.14 1.77-.85 3.63-1.56 4.76-.2.32.09.72.46.63 2.4-.57 4.92-1.56 6.48-2.36 1.28.28 2.63.43 4.02.43 7.73 0 14-5.73 14-12.88C32 9.73 25.73 4 18 4z" fill="#fff"/><text x="18" y="20.6" text-anchor="middle" fill="#0068ff" font-family="system-ui,Segoe UI,Arial,sans-serif" font-weight="900" font-size="10.2" letter-spacing="-.3">Zalo</text></svg>`;
  const icMsg = `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 4.5C10.4 4.5 4.5 10.06 4.5 17.2c0 3.87 1.74 7.34 4.5 9.68v4.12c0 .56.6.92 1.09.65l3.7-2.04c1.32.37 2.74.57 4.21.57 7.6 0 13.5-5.56 13.5-12.98C31.5 10.06 25.6 4.5 18 4.5zm1.42 17.42l-3.44-3.67-6.68 3.67 7.34-7.8 3.52 3.67 6.6-3.67-7.34 7.8z" fill="#fff"/></svg>`;
  const fab = `<aside class="ct-fab" aria-label="Liên hệ nhanh">
  <a class="ct-btn ct-zalo" href="https://zalo.me/${BRAND.phone}" target="_blank" rel="noopener" aria-label="Nhắn Zalo ${esc(BRAND.teacher)}"><span class="ct-tip">Nhắn Zalo · ${phFmt}</span>${icZalo}</a>
  <a class="ct-btn ct-msg" href="${esc(BRAND.messenger)}" target="_blank" rel="noopener" aria-label="Nhắn Messenger ${esc(BRAND.teacher)}"><span class="ct-tip">Nhắn Messenger</span>${icMsg}</a>
</aside>`;
  return fab;
}
export function siteFooter() {
  const phFmt = BRAND.phone.replace(/(\d{4})(\d{3})(\d{3})/, "$1 $2 $3");
  const L = (a) => a.map(([h, t]) => `<a href="${h}">${t}</a>`).join("");
  const de = L([["/thu-vien?cap=th", "Tiểu học"], ...[6, 7, 8, 9, 10, 11, 12].map((g) => [`/de/lop-${g}`, `Toán ${g}`]), ["/de/tuyen-sinh-lop-6", "Vào lớp 6"], ["/de/lop-9/tuyen-sinh-lop-10", "Vào lớp 10"], ["/de/lop-12/thi-thu-tn-thpt", "Thi thử TN THPT"]]);
  const ti = L([["/thu-vien", "Thư viện"], ["/gioi-thieu", "Giới thiệu"], ["/ai-geolab", "AI-GeoLab"], ["/tien-ich/may-tinh-khoa-hoc", "Máy tính fx-580VN X"], ["/tien-ich/bang-phu-ve-hinh", "Bảng phụ vẽ hình"], ["/tien-ich/tao-phieu-ren-chu", "Phiếu rèn chữ"]]);
  return `<footer class="ft"><div class="w ft-in">
  <div class="ft-b"><a class="hd-logo" href="/">${LOGO}<span><b>${esc(BRAND.name)}</b><small>${esc(BRAND.teacher)}</small></span></a>
  <p class="ft-ph"><a href="tel:${BRAND.phone}">${I.phone}<span>${phFmt}</span></a><a href="https://zalo.me/${BRAND.phone}" target="_blank" rel="noopener">Zalo</a></p></div>
  <div class="ft-l"><nav aria-label="Đề thi"><b>Đề thi</b>${de}</nav><nav aria-label="Tiện ích"><b>Tiện ích</b>${ti}</nav></div>
</div><div class="w ft-bt"><span>© ${new Date().getUTCFullYear()} ${esc(BRAND.name)} · Đề thi thuộc về các trường ra đề, được biên soạn lại để học sinh luyện tập.</span><span class="ft-acc"><a href="/?dk=1" data-auth="dk">Tạo tài khoản</a><a href="/?dn=1" data-auth="dn">Đăng nhập</a><a href="/?dn=gv" data-auth="gv">Giáo viên</a></span></div></footer>${siteFab()}`;
}

/* ---------------- khung trang ---------------- */
// macro TeX riêng của kho đề (giống assets/core.js) để KaTeX hiểu \\heva, \\hoac, \\vv…
const KATEX_MACROS = JSON.stringify({
  "\\hoac": "\\left[\\begin{aligned}#1\\end{aligned}\\right.", "\\heva": "\\left\\{\\begin{aligned}#1\\end{aligned}\\right.",
  "\\vv": "\\overrightarrow{#1}", "\\vec": "\\overrightarrow{#1}", "\\R": "\\mathbb{R}", "\\heo": "\\left\\{\\begin{array}{l}#1\\end{array}\\right.", "\\True": "", "\\False": "",
  "\\hfill": "", "\\centerdot": "\\cdot", "\\tron": "\\circ", "\\allowdisplaybreaks": "", "\\notag": "", "\\nonumber": "",
}).replace(/</g, "\\u003c");
export function page(o) { return bust(page0(o)); }
function page0({ title, desc, path, origin, body, jsonld, noindex, image, katex, calc, pdf, luyenChu, geolab, active }) {
  const url = origin + path;
  const ph = phaseNow();
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
${noindex ? '<meta name="robots" content="noindex,follow">' : ""}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(origin + (image || "/assets/og-home.jpg"))}">${image ? "" : `
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">`}
<meta property="og:locale" content="vi_VN">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#4527a0">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/assets/manifest.webmanifest">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/bevietnampro-700.woff" as="font" type="font/woff" crossorigin>
${katex ? '<link rel="stylesheet" href="/assets/katex/katex.min.css">' : ""}
<link rel="stylesheet" href="/assets/style.css">
<link rel="stylesheet" href="/assets/pub.css">
<link rel="stylesheet" href="/assets/home.css">
${geolab ? '<link rel="stylesheet" href="/assets/geolab.css">' : ""}
${(jsonld || []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("\n")}
</head>
<body class="pub homex" data-chrono="${phaseId(ph)}">
<a class="skip" href="#main">Bỏ qua, tới nội dung</a>
${chromeHeader(active, ph)}
<main id="main">${body}</main>
${chromeFooter()}${siteFab()}
<script src="/assets/pub.js" defer></script>
<script src="/assets/home.js" defer></script>
${calc ? `<script src="/assets/calc.js" defer></script>
` : ""}
${katex ? `<script src="/assets/katex/katex.min.js" defer></script><script src="/assets/katex/auto-render.min.js" defer></script>
<script type="application/json" id="kxMacros">${KATEX_MACROS.replace(/</g, "\\u003c")}</script>` : ""}
${pdf ? '<script src="/assets/exam-pdf.js" defer></script>' : ""}
${luyenChu ? '<script src="/assets/luyen-chu.js" defer></script>' : ""}
${geolab ? '<script src="/assets/config.js" defer></script><script src="/assets/geolab-data.js" defer></script><script src="/assets/geolab-activities.js" defer></script><script src="/assets/geolab-canvas.js" defer></script><script src="/assets/geolab-video.js" defer></script><script src="/assets/geolab-analytics.js" defer></script><script src="/assets/geolab-app.js" defer></script>' : ""}
</body>
</html>`;
}
export function notFound(origin) {
  return html(page({ title: "Không tìm thấy trang – " + BRAND.name, desc: "Trang không tồn tại.", path: "/404", origin, noindex: true,
    body: `<div class="w">${emptyState("Không tìm thấy trang này", "Đề có thể đã được đổi tên hoặc gỡ xuống. Em tìm lại trong thư viện nhé.", `<a class="b-pr" href="/thu-vien">Mở thư viện</a>`)}</div>` }), 404, 60);
}
export function emptyState(h, p, acts) {
  return `<div class="es"><svg viewBox="0 0 160 110" aria-hidden="true"><path d="M14 96H146" stroke="#cfc9e3" stroke-width="3" stroke-linecap="round"/><rect x="30" y="38" width="18" height="58" rx="3" fill="#e4e0f0"/><rect x="52" y="28" width="16" height="68" rx="3" fill="#dcd3fa"/><rect x="72" y="46" width="20" height="50" rx="3" fill="#fff5cc" transform="rotate(-12 82 96)"/><circle cx="118" cy="52" r="16" fill="none" stroke="#4527a0" stroke-width="4"/><path d="M129 64l12 12" stroke="#4527a0" stroke-width="5" stroke-linecap="round"/></svg><h2>${h}</h2><p>${p}</p>${acts ? `<div class="es-a">${acts}</div>` : ""}</div>`;
}

/* ---------------- thư viện: lọc, sắp xếp, phân trang (chạy trên máy chủ, dữ liệu thật) ---------------- */
const PER = 24;
const yearOf = (p) => { const y = paperInfo(p).year; return y ? y.replace(/\s*[-–]\s*/, "–") : ""; };
const SORTS = [["moi", "Mới nhất"], ["cu", "Cũ nhất"], ["az", "Tên A–Z"], ["za", "Tên Z–A"]];
const DANG = [["MC", "Trắc nghiệm nhiều phương án"], ["TF", "Đúng / sai"], ["SA", "Trả lời ngắn"], ["TL", "Tự luận"]];
const PHAM_VI = [["PROVINCE", "Đề chung Sở GD"], ["STRUCT", "Cấu trúc / Tham khảo Sở GD"]];
export function readFilters(url, fixedG, fixedProv) {
  const sp = url.searchParams, list = (k) => sp.getAll(k).flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
  const f = {
    q: (sp.get("q") || "").trim().slice(0, 80),
    lop: fixedG ? [fixedG] : list("lop").map(Number).filter((g) => GRADES.includes(g)),
    cap: ["th", "thcs", "thpt"].includes(sp.get("cap")) ? sp.get("cap") : "",
    loai: list("loai").map((x) => x.toUpperCase()).filter((k) => KIND[k]),
    tinh: fixedProv ? [fixedProv] : list("tinh").slice(0, 8),
    pham_vi: list("pham_vi").map((x) => x.toUpperCase()).filter((x) => x === "PROVINCE" || x === "STRUCT"),
    chu_de: list("chu_de").slice(0, 8),
    nam: list("nam").filter((x) => /^20\d\d–20\d\d$/.test(x.replace("-", "–"))).map((x) => x.replace("-", "–")),
    dang: list("dang").map((x) => x.toUpperCase()).filter((x) => ["MC", "TF", "SA", "TL"].includes(x)),
    sx: SORTS.some(([k]) => k === sp.get("sx")) ? sp.get("sx") : "moi",
    trang: Math.max(1, parseInt(sp.get("trang") || "1", 10) || 1),
  };
  return f;
}
function words(q) {
  let g = null;
  const ws = fold(q).split(/\s+/).filter(Boolean).filter((w) => { const m = w.match(/^(?:lop)?(1[0-2]|[1-9])$/); if (m && !g) { g = +m[1]; return false; } return !["toan", "de", "lop", "thi", "mon"].includes(w); });
  return { g, ws };
}
export function matchQ(p, q) {
  if (!q) return true;
  const { g, ws } = words(q);
  if (g && p.g !== g) return false;
  if (!ws.length) return true;
  const provExtra = p.province === "TP. Hồ Chí Minh" ? " tphcm tp hcm hcm sai gon" : (p.province === "Hà Nội" ? " ha noi hn" : "");
  const t = fold(paperInfo(p).seo + " " + p.title + " " + (KIND[p.kind] || [""])[0] + " " + (p.province || "") + provExtra + " " + (SCOPE_LABEL[p.scope] || "") + " " + (Array.isArray(p.tags) ? p.tags.join(" ") : ""));
  return ws.every((w) => t.includes(w));
}
// bỏ qua 1 nhóm lọc để đếm số đề cho các lựa chọn của nhóm đó
function pass(p, f, skip) {
  if (skip !== "lop" && f.lop.length && !f.lop.includes(p.g)) return false;
  if (skip !== "cap" && f.cap && (f.cap === "th" ? p.g > 5 : (f.cap === "thcs" ? (p.g < 6 || p.g > 9) : p.g < 10))) return false;
  if (skip !== "loai" && f.loai.length && !f.loai.includes(p.kind)) return false;
  if (skip !== "tinh" && f.tinh && f.tinh.length && !f.tinh.includes(p.province || "")) return false;
  if (skip !== "pham_vi" && f.pham_vi && f.pham_vi.length && !f.pham_vi.includes(p.scope || "")) return false;
  if (skip !== "chu_de" && f.chu_de.length && !f.chu_de.some((tg) => Array.isArray(p.tags) && p.tags.includes(tg))) return false;
  if (skip !== "nam" && f.nam.length && !f.nam.includes(yearOf(p))) return false;
  if (skip !== "dang" && f.dang.length && !f.dang.every((d) => (p.counts || {})[d] > 0)) return false;
  return true;
}
function sorter(sx) {
  if (sx === "cu") return (a, b) => -byNewest(a, b);
  if (sx === "az" || sx === "za") { const s = sx === "az" ? 1 : -1; return (a, b) => s * (paperInfo(a).school || a.title).localeCompare(paperInfo(b).school || b.title, "vi"); }
  return byNewest;
}
export function qs(base, f, over = {}, fixedG, fixedProv) {
  const o = Object.assign({}, f, over), sp = new URLSearchParams();
  if (o.q) sp.set("q", o.q);
  if (!fixedG) o.lop.forEach((g) => sp.append("lop", g));
  if (o.cap) sp.set("cap", o.cap);
  o.loai.forEach((k) => sp.append("loai", k));
  if (!fixedProv) (o.tinh || []).forEach((pv) => sp.append("tinh", pv));
  (o.pham_vi || []).forEach((sc) => sp.append("pham_vi", sc));
  (o.chu_de || []).forEach((tg) => sp.append("chu_de", tg));
  o.nam.forEach((y) => sp.append("nam", y));
  o.dang.forEach((d) => sp.append("dang", d));
  if (o.sx && o.sx !== "moi") sp.set("sx", o.sx);
  if (o.trang > 1) sp.set("trang", o.trang);
  const s = sp.toString();
  return base + (s ? "?" + s : "");
}
export function library(all, f, base, fixedG, opt = {}) {
  const fixedProv = opt.fixedProv || "";
  const pool = all.filter((p) => matchQ(p, f.q));
  const hits = pool.filter((p) => pass(p, f)).sort(sorter(f.sx));
  const pages = Math.max(1, Math.ceil(hits.length / PER)), cur = Math.min(f.trang, pages);
  const shown = hits.slice((cur - 1) * PER, cur * PER);
  const count = (skip, fn) => pool.filter((p) => pass(p, f, skip) && fn(p)).length;
  const box = (name, val, label, on, n) => `<label class="ck${n ? "" : " zero"}"><input type="checkbox" name="${name}" value="${esc(val)}"${on ? " checked" : ""}><span>${label}</span><em>${n}</em></label>`;
  const years = [...new Set(pool.map(yearOf).filter(Boolean))].sort().reverse();
  const hotTags = [...new Set(pool.flatMap((p) => Array.isArray(p.tags) ? p.tags : []).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
  const provMap = new Map();
  for (const p of pool) if (p.province) provMap.set(p.province, (provMap.get(p.province) || 0) + 1);
  const provs = [...provMap.keys()].sort((a, b) => (provMap.get(b) - provMap.get(a)) || a.localeCompare(b, "vi"));
  const hasScopes = pool.some((p) => p.scope === "PROVINCE" || p.scope === "STRUCT");
  const group = (title, inner, open = true, cls = "") => `<details class="fgp"${open ? " open" : ""}><summary>${title}</summary><div class="fgp-b${cls ? " " + cls : ""}">${inner}</div></details>`;
  const emptyFilters = { q: f.q, lop: [], cap: "", loai: [], tinh: fixedProv ? [fixedProv] : [], pham_vi: [], chu_de: [], nam: [], dang: [], sx: f.sx, trang: 1 };
  const filters = `<form class="flt" id="flt" action="${base}" method="get" data-auto>
  ${f.q ? `<input type="hidden" name="q" value="${esc(f.q)}">` : ""}${f.sx !== "moi" ? `<input type="hidden" name="sx" value="${f.sx}">` : ""}
  <div class="flt-h"><b>Bộ lọc</b>${anyFilter(f, fixedG, fixedProv) ? `<a href="${qs(base, emptyFilters, {}, fixedG, fixedProv)}">Xoá lọc</a>` : ""}<button type="button" class="flt-x" data-close aria-label="Đóng bộ lọc">${I.x}</button></div>
  ${fixedG ? group("Khối lớp", `<div class="gls">${GRADES.map((g) => `<a href="${opt.gradeHref ? opt.gradeHref(g) : "/de/lop-" + g}"${g === fixedG ? ' aria-current="page"' : ""}>Toán ${g}</a>`).join("")}</div>`) :
    group("Cấp học", [["", "Tất cả"], ["th", "Tiểu học (lớp 1–5)"], ["thcs", "THCS (lớp 6–9)"], ["thpt", "THPT (lớp 10–12)"]].map(([v, l]) => `<label class="ck rd"><input type="radio" name="cap" value="${v}"${f.cap === v ? " checked" : ""}><span>${l}</span><em>${count("cap", (p) => !v || (v === "th" ? p.g <= 5 : (v === "thcs" ? (p.g >= 6 && p.g <= 9) : p.g >= 10)))}</em></label>`).join("")) +
    group("Khối lớp", GRADES.map((g) => box("lop", g, "Lớp " + g, f.lop.includes(g), count("lop", (p) => p.g === g))).join(""))}
  ${group("Loại đề", KIND_ORDER.map((k) => [k, count("loai", (p) => p.kind === k)]).filter(([k, n]) => n || f.loai.includes(k)).map(([k, n]) => box("loai", k, esc(KIND_FULL[k]), f.loai.includes(k), n)).join(""))}
  ${!fixedProv && provs.length ? group("Tỉnh / Thành phố", provs.map((pv) => box("tinh", pv, esc(pv), f.tinh.includes(pv), count("tinh", (p) => p.province === pv))).join(""), true, provs.length > 8 ? "fgp-scroll" : "") : ""}
  ${hasScopes ? group("Phạm vi ra đề", PHAM_VI.map(([sc, l]) => [sc, l, count("pham_vi", (p) => p.scope === sc)]).filter(([sc, , n]) => n || f.pham_vi.includes(sc)).map(([sc, l, n]) => box("pham_vi", sc, l, f.pham_vi.includes(sc), n)).join(""), !!(f.pham_vi && f.pham_vi.length) || !!fixedProv) : ""}
  ${hotTags.length ? group("Chủ đề hot", hotTags.map((tg) => box("chu_de", tg, esc(tg), f.chu_de.includes(tg), count("chu_de", (p) => Array.isArray(p.tags) && p.tags.includes(tg)))).join("")) : ""}
  ${years.length ? group("Năm học", years.map((y) => box("nam", y, y, f.nam.includes(y), count("nam", (p) => yearOf(p) === y))).join("")) : ""}
  ${group("Dạng câu hỏi", DANG.map(([d, l]) => box("dang", d, l, f.dang.includes(d), count("dang", (p) => (p.counts || {})[d] > 0))).join(""), false)}
  <noscript><button class="b-pr" type="submit">Áp dụng</button></noscript>
  <div class="flt-f"><button class="b-pr" type="submit" data-close>Xem ${hits.length} đề</button></div>
</form>`;
  const chipsOn = [
    ...(fixedG ? [] : f.lop.map((g) => ["Lớp " + g, { lop: f.lop.filter((x) => x !== g) }])),
    ...(f.cap ? [[f.cap === "th" ? "Tiểu học" : f.cap.toUpperCase(), { cap: "" }]] : []),
    ...f.loai.map((k) => [KIND[k][0], { loai: f.loai.filter((x) => x !== k) }]),
    ...(fixedProv ? [] : (f.tinh || []).map((pv) => [pv, { tinh: f.tinh.filter((x) => x !== pv) }])),
    ...(f.pham_vi || []).map((sc) => [SCOPE_LABEL[sc] || sc, { pham_vi: f.pham_vi.filter((x) => x !== sc) }]),
    ...f.chu_de.map((tg) => [tg, { chu_de: f.chu_de.filter((x) => x !== tg) }]),
    ...f.nam.map((y) => [y, { nam: f.nam.filter((x) => x !== y) }]),
    ...f.dang.map((d) => [DANG.find((x) => x[0] === d)[1], { dang: f.dang.filter((x) => x !== d) }]),
    ...(f.q ? [[`“${f.q}”`, { q: "" }]] : []),
  ].map(([l, o]) => `<a class="chip-x" href="${qs(base, f, Object.assign({ trang: 1 }, o), fixedG, fixedProv)}" aria-label="Bỏ lọc ${esc(l)}">${esc(l)} ${I.x}</a>`).join("");
  const pager = pages > 1 ? `<nav class="pgn" aria-label="Phân trang">${cur > 1 ? `<a href="${qs(base, f, { trang: cur - 1 }, fixedG, fixedProv)}" rel="prev">‹ Trước</a>` : `<span class="dis">‹ Trước</span>`}${pageList(cur, pages).map((n) => n === "…" ? `<span class="gap">…</span>` : n === cur ? `<span aria-current="page">${n}</span>` : `<a href="${qs(base, f, { trang: n }, fixedG, fixedProv)}">${n}</a>`).join("")}${cur < pages ? `<a href="${qs(base, f, { trang: cur + 1 }, fixedG, fixedProv)}" rel="next">Sau ›</a>` : `<span class="dis">Sau ›</span>`}</nav>` : "";
  const bar = `<div class="lb-bar">
  <p class="lb-n"><b>${hits.length}</b> đề${hits.length > PER ? ` · trang ${cur}/${pages}` : ""}</p>
  <button type="button" class="b-gh flt-open" data-open-filter aria-controls="flt">${I.filter}<span>Bộ lọc</span>${activeCount(f, fixedG, fixedProv) ? `<i>${activeCount(f, fixedG, fixedProv)}</i>` : ""}</button>
  <form class="srt" action="${base}" method="get">${hiddenAll(f, fixedG, fixedProv, "sx")}<label for="sx">Sắp xếp</label><select id="sx" name="sx" data-auto-submit>${SORTS.map(([k, l]) => `<option value="${k}"${f.sx === k ? " selected" : ""}>${l}</option>`).join("")}</select><noscript><button type="submit">OK</button></noscript></form>
</div>${chipsOn ? `<div class="chips-on">${chipsOn}</div>` : ""}`;
  const grid = shown.length ? bookGrid(shown) : emptyState("Không có đề nào khớp", f.q ? `Không tìm thấy đề cho “${esc(f.q)}” với bộ lọc hiện tại. Em thử gõ ngắn hơn, ví dụ chỉ tên trường, hoặc bỏ bớt bộ lọc.` : "Em bỏ bớt bộ lọc để xem thêm đề nhé.",
    `<a class="b-pr" href="${qs(base, Object.assign({}, emptyFilters, { q: "", sx: "moi" }), {}, fixedG, fixedProv)}">Xoá tất cả bộ lọc</a><a class="b-gh" href="/de/tuyen-sinh-lop-6">Tuyển sinh lớp 6</a><a class="b-gh" href="/de/lop-9/tuyen-sinh-lop-10">Tuyển sinh lớp 10</a><a class="b-gh" href="/de/lop-12/thi-thu-tn-thpt">Thi thử tốt nghiệp</a>`);
  return { html: `<div class="lib"><aside class="lib-f" id="libF">${filters}</aside><div class="lib-m">${bar}${grid}${pager}</div></div><div class="scrim" data-close hidden></div>`, total: hits.length, shown, page: cur };
}
function pageList(c, n) {
  const s = new Set([1, n, c, c - 1, c + 1, c - 2, c + 2].filter((x) => x >= 1 && x <= n));
  const a = [...s].sort((x, y) => x - y), out = [];
  a.forEach((x, i) => { if (i && x - a[i - 1] > 1) out.push("…"); out.push(x); });
  return out;
}
const anyFilter = (f, fixedG, fixedProv) => (!fixedG && f.lop.length) || f.cap || f.loai.length || (!fixedProv && f.tinh && f.tinh.length) || (f.pham_vi && f.pham_vi.length) || (f.chu_de && f.chu_de.length) || f.nam.length || f.dang.length;
const activeCount = (f, fixedG, fixedProv) => (fixedG ? 0 : f.lop.length) + (f.cap ? 1 : 0) + f.loai.length + (fixedProv ? 0 : (f.tinh ? f.tinh.length : 0)) + (f.pham_vi ? f.pham_vi.length : 0) + (f.chu_de ? f.chu_de.length : 0) + f.nam.length + f.dang.length;
function hiddenAll(f, fixedG, fixedProv, except) {
  const h = (n, v) => `<input type="hidden" name="${n}" value="${esc(v)}">`;
  return [f.q && except !== "q" ? h("q", f.q) : "", ...(fixedG ? [] : f.lop.map((g) => h("lop", g))), f.cap ? h("cap", f.cap) : "",
    ...f.loai.map((k) => h("loai", k)), ...(fixedProv ? [] : (f.tinh || []).map((pv) => h("tinh", pv))), ...(f.pham_vi || []).map((sc) => h("pham_vi", sc)), ...(f.chu_de || []).map((tg) => h("chu_de", tg)), ...f.nam.map((y) => h("nam", y)), ...f.dang.map((d) => h("dang", d))].join("");
}
