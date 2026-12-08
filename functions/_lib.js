// Dùng chung cho các trang công khai (SEO) chạy trên Cloudflare Pages Functions.
// Chỉ gọi các hàm công khai pub_* bằng khoá publishable (đã công khai trong assets/config.js); không có đáp án, lời giải.
export const SB_URL = "https://zzsmzgapalhlnynkxidk.supabase.co";
export const SB_KEY = "sb_publishable_6lESbRO15TZ3Ew3H5QiV8g_8NGzjDEc";
export const BRAND = { name: "Kiến Học Toán", teacher: "Thầy Lê Văn Hùng", phone: "0938829686" };
export const GRADES = [6, 7, 8, 9, 10, 11, 12];
export const KIND = {
  GHK1: ["Giữa kì 1", "Đề kiểm tra giữa học kì 1"], CHK1: ["Cuối kì 1", "Đề kiểm tra cuối học kì 1"],
  GHK2: ["Giữa kì 2", "Đề kiểm tra giữa học kì 2"], CHK2: ["Cuối kì 2", "Đề kiểm tra cuối học kì 2"],
  TNTHPT: ["Thi thử TN THPT", "Đề thi thử tốt nghiệp THPT"], BAI: ["Theo bài", "Đề kiểm tra theo bài"], KHAC: ["Đề khác", "Đề kiểm tra"],
};
export const KIND_ORDER = ["GHK1", "CHK1", "GHK2", "CHK2", "TNTHPT", "BAI", "KHAC"];

// địa chỉ chính của web: Google chỉ lập chỉ mục 1 địa chỉ (có thể đổi bằng biến SITE_ORIGIN)
export const MAIN_ORIGIN = "https://kienhoctoan.vn";
const OLD_HOSTS = ["kienhoctoan.pages.dev", "www.kienhoctoan.vn"];
let live = false, liveAt = 0;   // tên miền chính đã chạy chưa (nhớ 10 phút)
async function mainLive() {
  if (live) return true;
  if (Date.now() - liveAt < 600000) return false;
  liveAt = Date.now();
  try {
    const r = await fetch(MAIN_ORIGIN + "/robots.txt", { signal: AbortSignal.timeout(2500), redirect: "manual" });
    live = r.status === 200 && (await r.text()).includes("Sitemap:");
  } catch (e) { live = false; }
  return live;
}
export function siteOrigin(context) {
  const e = (context.env || {}).SITE_ORIGIN;
  const u = new URL(context.request.url);
  if (e) return String(e).replace(/\/+$/, "");
  if (u.hostname === "kienhoctoan.vn") live = true;
  return live ? MAIN_ORIGIN : u.origin;   // chưa chạy thì vẫn dùng địa chỉ đang mở (thử trên máy, pages.dev)
}
// địa chỉ cũ (kienhoctoan.pages.dev, www.) -> chuyển hẳn (301) sang tên miền chính, chỉ khi tên miền chính đã chạy
export async function oldHost(context) {
  const u = new URL(context.request.url);
  if (u.hostname === "kienhoctoan.vn") { live = true; return null; }
  if (!OLD_HOSTS.includes(u.hostname)) return null;
  if (!(await mainLive())) return null;
  return Response.redirect(MAIN_ORIGIN + u.pathname + u.search, 301);
}
export function env(context) {
  const e = context.env || {};
  return { url: e.SUPABASE_URL || SB_URL, key: e.SUPABASE_KEY || SB_KEY };
}
export async function rpc(context, fn, args) {
  const { url, key } = env(context);
  const r = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(args || {}), cf: { cacheTtl: 300, cacheEverything: false },
  });
  if (!r.ok) throw new Error(`rpc ${fn}: ${r.status}`);
  return r.json();
}

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const plain = (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/\$+/g, "").replace(/\\[a-zA-Z]+/g, " ").replace(/[{}]/g, "").replace(/\s+/g, " ").trim();

export function slugify(s) {
  return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90).replace(/-+$/, "");
}
const KEEP_UP = new Set(["THCS", "THPT", "TH", "TP", "HCM", "TP.HCM", "PTDTNT", "GDTX", "II", "I", "III", "IV", "Q.", "ĐHSP", "ĐHQG"]);
const SMALL = new Set(["và", "của", "các"]);
function titleCase(s) {
  if (s !== s.toUpperCase()) return s;
  return s.toLowerCase().split(/(\s+|-)/).map((w, i) => {
    const up = w.toUpperCase(), core = up.replace(/[^\p{L}\p{N}.]/gu, "");
    if (KEEP_UP.has(core) || /^[IVX]+$/.test(core) || /^C\d+$/.test(core)) return up;
    if (i > 0 && SMALL.has(w)) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join("");
}
// tiêu đề SEO: "Đề cuối kì 1 Toán 8 năm học 2025–2026 – THCS An Nhơn"
export function paperInfo(p) {
  const t = String(p.title || "").replace(/\s+/g, " ").trim();
  const year = (t.match(/(20\d\d)\s*[-–]\s*(20\d\d)/) || [])[0];
  let school = (t.match(/TR(?:Ư|U)(?:Ờ|O)NG\s+(.+)$/i) || [])[1] || (t.match(/\b((?:TH,?\s*)?(?:THCS|THPT|TH)\b.*)$/i) || [])[1] || "";
  school = titleCase(school.replace(/^[-–:,.\s]+|[-–:,.\s]+$/g, "").replace(/\s*\(.*$/, ""));
  const k = KIND[p.kind] || KIND.KHAC;
  const head = `${k[0] === "Đề khác" ? "Đề kiểm tra" : (p.kind === "TNTHPT" ? k[1] : "Đề " + k[0].toLowerCase())} Toán ${p.g}`;
  const seo = school ? `${head}${year ? " năm học " + year.replace(/\s*[-–]\s*/, "–") : ""} – ${school}` : `${head} – ${titleCase(t)}`;
  return { seo: seo.slice(0, 120), school, year, kindName: k[0], kindLong: k[1], orig: titleCase(t) };
}
export const paperPath = (p) => `/de/${slugify(paperInfo(p).seo)}-${p.id}`;

const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#4527a0"/><path d="M7 22.5l4.2-2.6 5.6 10.6L27.6 9H34" fill="none" stroke="#ffd23f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function page({ title, desc, path, origin, body, jsonld, noindex, image, katex }) {
  const url = origin + path;
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
${noindex ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BRAND.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(origin + (image || "/assets/og.png"))}">
<meta property="og:locale" content="vi_VN">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#4527a0">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
${katex ? '<link rel="stylesheet" href="/assets/katex/katex.min.css">' : ""}
<link rel="stylesheet" href="/assets/style.css">
<link rel="stylesheet" href="/assets/pub.css">
${(jsonld || []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("\n")}
</head>
<body class="pub">
<a class="skip" href="#main">Bỏ qua, tới nội dung</a>
<header class="pub-top"><div class="pub-wrap">
  <a class="pub-logo" href="/">${LOGO}<span><b>${esc(BRAND.name)}</b><small>${esc(BRAND.teacher)}</small></span></a>
  <nav class="pub-nav" aria-label="Chính">
    <a href="/de">Kho đề thi</a>
    <a href="/?dn=1" class="pub-login">Đăng nhập</a>
    <a href="/?dk=1" class="btn pub-reg">Đăng ký<span class="pub-long">&nbsp;miễn phí</span></a>
  </nav>
</div></header>
<main id="main">${body}</main>
<footer class="pub-foot"><div class="pub-wrap">
  <div><b>${esc(BRAND.name)}</b> · ${esc(BRAND.teacher)}<br>Học Toán 6–12, kho đề thi có lời giải, thi thử chấm điểm ngay.</div>
  <div><a href="/de">Kho đề thi</a> · ${GRADES.map((g) => `<a href="/de/lop-${g}">Toán ${g}</a>`).join(" · ")}</div>
  <div>Liên hệ: <a href="tel:${BRAND.phone}">${BRAND.phone.replace(/(\d{4})(\d{3})(\d{3})/, "$1 $2 $3")}</a></div>
</div></footer>
${katex ? `<script src="/assets/katex/katex.min.js" defer></script><script src="/assets/katex/auto-render.min.js" defer></script>
<script>addEventListener("DOMContentLoaded",function(){var t=0,i=setInterval(function(){if(window.renderMathInElement||++t>50){clearInterval(i);if(window.renderMathInElement)renderMathInElement(document.getElementById("main"),{delimiters:[{left:"$$",right:"$$",display:true},{left:"$",right:"$",display:false},{left:"\\\\(",right:"\\\\)",display:false},{left:"\\\\[",right:"\\\\]",display:true}],throwOnError:false});}},60);});</script>` : ""}
</body>
</html>`;
}

export function html(s, status = 200, maxAge = 600) {
  return new Response(s, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": `public, max-age=${maxAge}` } });
}
export function notFound(origin) {
  return html(page({ title: "Không tìm thấy trang – " + BRAND.name, desc: "Trang không tồn tại.", path: "/404", origin, noindex: true,
    body: `<section class="pub-wrap pub-empty"><h1>Không tìm thấy trang này</h1><p>Đề có thể đã được đổi tên hoặc gỡ xuống.</p><p><a class="btn" href="/de">Xem kho đề thi</a></p></section>` }), 404, 60);
}
export const breadcrumbLd = (origin, items) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: origin + path })),
});
