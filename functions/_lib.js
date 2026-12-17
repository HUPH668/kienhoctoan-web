// Dùng chung cho các trang công khai (SEO) chạy trên Cloudflare Pages Functions.
// Chỉ gọi các hàm công khai pub_* bằng khoá publishable (đã công khai trong assets/config.js); không có đáp án, lời giải.
export const SB_URL = "https://zzsmzgapalhlnynkxidk.supabase.co";
export const SB_KEY = "sb_publishable_6lESbRO15TZ3Ew3H5QiV8g_8NGzjDEc";
export const BRAND = { name: "Kiến Học Toán", teacher: "Thầy Lê Văn Hùng", phone: "0938829686", messenger: "https://m.me/thanhhai.le.1694" };
export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const gradeLevel = (g) => (g <= 5 ? "Tiểu học" : g <= 9 ? "THCS" : "THPT");
export const KIND = {
  GHK1: ["Giữa kì 1", "Đề kiểm tra giữa học kì 1"], CHK1: ["Cuối kì 1", "Đề kiểm tra cuối học kì 1"],
  GHK2: ["Giữa kì 2", "Đề kiểm tra giữa học kì 2"], CHK2: ["Cuối kì 2", "Đề kiểm tra cuối học kì 2"],
  TS6: ["Tuyển sinh lớp 6", "Đề thi tuyển sinh vào lớp 6"],
  TS10: ["Tuyển sinh lớp 10", "Đề thi tuyển sinh vào lớp 10"],
  TNTHPT: ["Thi thử TN THPT", "Đề thi thử tốt nghiệp THPT"],
  DGNL: ["Đánh giá năng lực", "Đề thi thử Đánh giá năng lực"],
  HSG: ["Học sinh giỏi", "Đề thi học sinh giỏi"],
  CASIO: ["Giải toán Casio", "Đề thi giải toán trên máy tính cầm tay (Casio)"],
  BAI: ["Theo bài", "Đề kiểm tra theo bài"], KHAC: ["Đề khác", "Đề kiểm tra"],
};
export const KIND_ORDER = ["GHK1", "CHK1", "GHK2", "CHK2", "TS6", "TS10", "TNTHPT", "DGNL", "HSG", "CASIO", "BAI", "KHAC"];
export const KIND_SLUG = {
  GHK1: "giua-ki-1", CHK1: "cuoi-ki-1", GHK2: "giua-ki-2", CHK2: "cuoi-ki-2",
  TS6: "tuyen-sinh-lop-6", TS10: "tuyen-sinh-lop-10", TNTHPT: "thi-thu-tn-thpt",
  DGNL: "danh-gia-nang-luc", HSG: "hoc-sinh-gioi", CASIO: "giai-toan-casio", BAI: "theo-bai",
};
export const SLUG_TO_KIND = Object.fromEntries(Object.entries(KIND_SLUG).map(([k, s]) => [s, k]));
// trang tổng hợp theo mùa thi (mọi lớp): /de-thi/<slug>
export const SEASONS = {
  "giua-ki-1": { k: "GHK1", name: "giữa kì 1", when: "tháng 10–11" },
  "cuoi-ki-1": { k: "CHK1", name: "cuối kì 1", when: "tháng 12 – đầu tháng 1" },
  "giua-ki-2": { k: "GHK2", name: "giữa kì 2", when: "tháng 3" },
  "cuoi-ki-2": { k: "CHK2", name: "cuối kì 2", when: "tháng 4–5" },
};
export const kindPath = (g, k) => (KIND_SLUG[k] ? `/de/lop-${g}/${KIND_SLUG[k]}` : `/de/lop-${g}?loai=${k}`);
export const PROVINCES = [
  "TP. Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "Hải Phòng", "Cần Thơ", "Huế",
  "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Đắk Lắk", "Điện Biên",
  "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Tĩnh", "Hưng Yên", "Khánh Hoà",
  "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình",
  "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh",
  "Thái Nguyên", "Thanh Hoá", "Tuyên Quang", "Vĩnh Long",
];
export const SCOPE_LABEL = {
  PROVINCE: "Đề chung Sở GD",
  STRUCT: "Cấu trúc Sở GD",
};
export const provinceSlug = (prov) => slugify(prov);
export const provincePath = (prov, g) => {
  const s = provinceSlug(prov);
  if (!s) return "/thu-vien";
  return g ? `/tinh/${s}/toan-${g}` : `/tinh/${s}`;
};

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
// mã phiên bản (commit) gắn vào đường dẫn css/js để trình duyệt luôn lấy bản mới sau mỗi lần deploy
const BUILD = "20261210o";   // đổi mỗi lần deploy giao diện (dự phòng khi không có CF_PAGES_COMMIT_SHA)
export let VER = BUILD;
// Gắn ?v=<commit> cho css/js trong assets/ (thay luôn ?v= viết tay nếu có) để trình duyệt luôn lấy bản mới sau mỗi lần deploy
export const bust = (html) => html.replace(/((?:href|src)=")(\/?assets\/[^"?#]+\.(?:css|js))(?:\?v=[^"#]*)?"/g, (m, a, f) => `${a}${f}?v=${VER}"`);
export function setVer(context) { VER = String((context.env || {}).CF_PAGES_COMMIT_SHA || BUILD).slice(0, 8); }
export async function oldHost(context) {
  setVer(context);
  const u = new URL(context.request.url);
  if (u.hostname === "kienhoctoan.vn") { live = true; return null; }
  if (!OLD_HOSTS.includes(u.hostname)) return null;
  if (!(await mainLive())) return null;
  return Response.redirect(MAIN_ORIGIN + u.pathname + u.search, 301);
}
// Chống CSRF cho form POST: request phải đến từ chính trang này (cùng origin).
// Trình duyệt luôn gửi Origin khi POST form; thiếu Origin thì xét Sec-Fetch-Site. Không có cả hai (công cụ dòng lệnh,
// không phải trình duyệt) thì cho qua, vì CSRF chỉ xảy ra trong trình duyệt của nạn nhân.
export function sameOrigin(request) {
  const self = new URL(request.url).origin;
  const origin = request.headers.get("Origin");
  if (origin) return origin === self;   // gồm cả "null" (trang sandbox, chuyển hướng lạ) -> từ chối
  const site = request.headers.get("Sec-Fetch-Site");
  if (site) return site === "same-origin" || site === "none";
  return true;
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
const KEEP_UP = new Set(["THCS", "THPT", "TH", "TP", "HCM", "TP.HCM", "PTDTNT", "PTDTBT", "GDTX", "II", "I", "III", "IV", "Q.", "ĐHSP", "ĐHQG", "GDĐT", "GD", "ĐT", "UBND", "TN", "KS"]);
const SMALL = new Set(["và", "của", "các"]);
function titleCase(s) {
  if (s !== s.toUpperCase()) return s;
  return s.toLowerCase().split(/(\s+|-)/).map((w, i) => {
    const up = w.toUpperCase(), core = up.replace(/[^\p{L}\p{N}.]/gu, "");
    if (KEEP_UP.has(core) || /^[IVX]+$/.test(core) || /^C\d+$/.test(core)) return up;
    if (i > 0 && SMALL.has(w)) return w;
    return w.replace(/\p{L}/u, (c) => c.toUpperCase());
  }).join("");
}
// đề rác do công cụ tự sinh (không hiện ra trang công khai)
export const isJunk = (p) => /^LocCauHoiID/i.test(String(p.title || "").trim());
// tên trường / đơn vị ra đề từ tiêu đề (nhiều kiểu đặt tên khác nhau)
function unitOf(t) {
  let m = t.match(/TR(?:Ư|U)(?:Ờ|O)NG\s+(.+)$/i); if (m) return m[1];
  m = t.match(/^(?:ĐỀ THI\s+)?[CG]HK\s*[12]\s+(?:T\d{1,2}|TOÁN\s*\d{1,2})\s+(.+)$/i); if (m) return m[1];
  const t2 = t.replace(/\bTN\s*THPT\b/gi, "TN_THPT").replace(/tốt nghiệp\s+THPT/gi, "tốt nghiệp_THPT");
  m = t2.match(/((?:Sở|SỞ|Phòng|PHÒNG)\s+G(?:D|IÁO DỤC).+|(?:Cụm|CỤM)\s.+)$/); if (m) return m[1];
  m = t2.match(/(?<![\p{L}_])((?:TH,?\s*)?(?:THCS|THPT|TH)(?![\p{L}_]).*)$/u); if (m) return m[1];
  return "";
}
// tiêu đề SEO: "Đề cuối kì 1 Toán 8 năm học 2025–2026 – THCS An Nhơn"
// nhớ kết quả theo từng đề (danh sách đề nằm trong bộ nhớ isolate, gọi lại hàng nghìn lần mỗi trang -> tránh vượt giới hạn CPU)
const infoMemo = new WeakMap();
export function paperInfo(p) {
  if (p && typeof p === "object") {
    const m = infoMemo.get(p);
    if (m && m.t === p.title && m.k === p.kind && m.g === p.g) return m.v;
    const v = Array.isArray(p._i) && p._i.length === 4 ? infoFrom(p, p._i) : paperInfo0(p);
    infoMemo.set(p, { t: p.title, k: p.kind, g: p.g, v });
    return v;
  }
  return paperInfo0(p);
}
function infoFrom(p, a) {
  const k = KIND[p.kind] || KIND.KHAC;
  return { seo: a[0], school: a[1], year: a[2], kindName: k[0], kindLong: k[1], orig: a[3] === 0 ? String(p.title || "").replace(/\s+/g, " ").trim() : a[3] };
}
function paperInfo0(p) {
  const t = String(p.title || "").replace(/\s+/g, " ").replace(/\s*--\s*/g, " - ").trim();
  const year = (t.match(/(20\d\d)\s*[-–]+\s*(20\d\d)/) || [])[0];
  let school = unitOf(t);
  school = school.replace(/\s*\([^()]*20\d\d[^()]*\)/g, "").replace(/\s+20\d\d(\s*[-–]+\s*20\d\d)?\s*$/, "").replace(/TN_THPT/g, "TN THPT").replace(/tốt nghiệp_THPT/g, "tốt nghiệp THPT");
  school = titleCase(school.replace(/^[-–:,.\s]+|[-–:,.\s]+$/g, "").trim());
  const k = KIND[p.kind] || KIND.KHAC;
  const head = `${k[0] === "Đề khác" ? "Đề kiểm tra" : (["TNTHPT", "DGNL", "TS6", "TS10", "HSG"].includes(p.kind) ? k[1] : "Đề " + k[0].toLowerCase())} Toán ${p.g}`;
  const yr = year ? year.replace(/\s*[-–]+\s*/, "–") : "";
  const seo = school ? `${head}${yr ? " năm học " + yr : ""} – ${school}` : `${head} – ${titleCase(t)}`;
  const orig = titleCase(t);
  return { seo: seo.slice(0, 120), school, year: yr, kindName: k[0], kindLong: k[1], orig, t0: String(p.title || "").replace(/\s+/g, " ").trim() };
}
const pathMemo = new WeakMap();
export const paperPath = (p) => {
  const info = paperInfo(p);
  if (p && typeof p === "object") { const m = pathMemo.get(p); if (m && m.i === info && m.id === p.id) return m.v; }
  const v = `/de/${slugify(info.seo)}-${p.id}`;
  if (p && typeof p === "object") pathMemo.set(p, { i: info, id: p.id, v });
  return v;
};

const fmtDate = (d) => { const x = new Date(d); return isNaN(x) ? "" : `${String(x.getUTCDate()).padStart(2, "0")}/${String(x.getUTCMonth() + 1).padStart(2, "0")}/${x.getUTCFullYear()}`; };
export { fmtDate };
export const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase();

// toàn bộ danh sách đề (nặng, pub_papers có thể mất vài giây hoặc lỗi timeout):
// - bản mới (< 10 phút): dùng luôn
// - bản cũ (giữ tới 1 ngày): trả ngay bản cũ, làm mới ngầm; làm mới lỗi thì vẫn dùng bản cũ
// - chưa có bản nào: phải chờ gọi Supabase (lỗi thì throw như trước)
// Mỗi isolate chỉ gọi pub_papers 1 lần cùng lúc (paperInflight).
const PAPERS_FRESH_MS = 600000, PAPERS_KEEP_S = 86400;
let memAll = null, memAt = 0, paperInflight = null;
async function fetchPapers(context, key, cache) {
  let raw = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try { raw = await rpc(context, "pub_papers", {}); if (Array.isArray(raw)) break; } catch (e) { if (attempt === 1) throw e; }
  }
  const list = (Array.isArray(raw) ? raw : []).filter((p) => !isJunk(p));
  for (const p of list) if (p && typeof p === "object") { const v = paperInfo0(p); p._i = [v.seo, v.school, v.year, v.orig === v.t0 ? 0 : v.orig]; } // tính sẵn 1 lần, lưu kèm cache
  if (list.length) {
    memAll = list; memAt = Date.now();
    if (cache) { try { await cache.put(key, new Response(JSON.stringify(list), { headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${PAPERS_KEEP_S}`, "X-Kht-At": String(memAt) } })); } catch (e) { } }
  }
  return list;
}
function refreshPapers(context, key, cache) {
  if (!paperInflight) paperInflight = fetchPapers(context, key, cache).finally(() => { paperInflight = null; });
  return paperInflight;
}
export async function allPapers(context) {
  const fresh = () => memAll && memAll.length && Date.now() - memAt < PAPERS_FRESH_MS;
  if (fresh()) return memAll;
  const key = new Request("https://cache.kienhoctoan.vn/pub_papers_v7");
  const cache = globalThis.caches && globalThis.caches.default;
  if (cache) {
    try {
      const hit = await cache.match(key);
      if (hit) {
        const at = Number(hit.headers.get("X-Kht-At")) || 0; // bản cũ (trước khi có header) coi như đã cũ
        const arr = await hit.json();
        if (Array.isArray(arr) && arr.length && (!memAll || !memAll.length || at > memAt)) { memAll = arr; memAt = at; }
      }
    } catch (e) { }
  }
  if (fresh()) return memAll;
  if (memAll && memAll.length) {
    const p = refreshPapers(context, key, cache).catch(() => null);
    if (context.waitUntil) context.waitUntil(p);
    return memAll;
  }
  return refreshPapers(context, key, cache);
}
// danh sách banner quảng cáo trang chủ (nhớ 60 giây để quản trị sửa là thấy sớm)
// img là đường dẫn /anh-trang-chu/<id>-<v> (functions/anh-trang-chu/[file].js), không nhúng base64 vào HTML.
// pub_banner_list lỗi (chưa có hàm) thì quay về pub_banners cũ (img là data URL).
let memBn = null, memBnAt = 0;
async function fetchBanners(context) {
  try {
    const raw = await rpc(context, "pub_banner_list", {});
    if (Array.isArray(raw)) return raw.filter((b) => b && /^\d+$/.test(String(b.id)) && /^\d+$/.test(String(b.v))).map((b) => ({ ...b, img: "/anh-trang-chu/" + b.id + "-" + b.v }));
  } catch (e) { }
  const old = await rpc(context, "pub_banners", {});
  return Array.isArray(old) ? old : [];
}
export async function allBanners(context) {
  if (memBn && Date.now() - memBnAt < 60000) return memBn;
  const key = new Request("https://cache.kienhoctoan.vn/pub_banners_v2");
  const cache = globalThis.caches && globalThis.caches.default;
  if (cache) { try { const hit = await cache.match(key); if (hit) { memBn = await hit.json(); memBnAt = Date.now(); return memBn; } } catch (e) { } }
  try {
    const raw = await fetchBanners(context);
    const list = Array.isArray(raw) ? raw.filter((b) => b && b.img) : [];
    memBn = list; memBnAt = Date.now();
    if (cache) { try { const put = cache.put(key, new Response(JSON.stringify(list), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } })); if (context.waitUntil) context.waitUntil(put); else await put; } catch (e) { } }
    return list;
  } catch (e) { return []; }
}
// danh sách bộ đề / chủ đề hot (nhớ 60 giây để quản trị tạo/sửa là thấy sớm)
let memCol = null, memColAt = 0;
export async function allCollections(context) {
  if (memCol && Date.now() - memColAt < 60000) return memCol;
  const key = new Request("https://cache.kienhoctoan.vn/pub_collections_v2");
  const cache = globalThis.caches && globalThis.caches.default;
  if (cache) { try { const hit = await cache.match(key); if (hit) { memCol = await hit.json(); memColAt = Date.now(); return memCol; } } catch (e) { } }
  try {
    const raw = await rpc(context, "pub_collections", {});
    const list = Array.isArray(raw) ? raw.filter((c) => c && c.slug && c.title) : [];
    memCol = list; memColAt = Date.now();
    if (cache) { try { const put = cache.put(key, new Response(JSON.stringify(list), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } })); if (context.waitUntil) context.waitUntil(put); else await put; } catch (e) { } }
    return list;
  } catch (e) { return []; }
}
export function papersInCollection(col, all) {
  if (!col || !Array.isArray(all)) return [];
  const byId = new Map(all.map((p) => [p.id, p]));
  const out = [];
  const seen = new Set();
  for (const id of (col.paper_ids || [])) {
    const p = byId.get(id);
    if (p && !seen.has(p.id)) { seen.add(p.id); out.push(p); }
  }
  const hasAuto = !!(col.tag_match || col.filter_grade || col.filter_kind || col.filter_province);
  if (hasAuto) {
    const wantTag = fold(col.tag_match || "");
    const wantProv = fold(col.filter_province || "");
    const matched = all.filter((p) => {
      if (seen.has(p.id)) return false;
      if (col.filter_grade && p.g !== +col.filter_grade) return false;
      if (col.filter_kind) {
        if (col.filter_kind === "CASIO") {
          const ptags = Array.isArray(p.tags) ? p.tags.map(fold) : [];
          const hay = fold((p.title || "") + " " + (p.src || ""));
          const isCasio = p.kind === "CASIO" || ptags.some((t) => t.includes("casio") || t.includes("mtct")) || /\b(casio|mtct)\b|may tinh cam tay/.test(hay);
          if (!isCasio) return false;
        } else if (p.kind !== col.filter_kind) return false;
      }
      if (wantProv && fold(p.province || "") !== wantProv) return false;
      if (wantTag) {
        const ptags = Array.isArray(p.tags) ? p.tags.map(fold) : [];
        if (!ptags.includes(wantTag)) return false;
      }
      return true;
    }).sort(byNewest);
    for (const p of matched) { seen.add(p.id); out.push(p); }
  }
  return out;
}
export const byNewest = (a, b) => { const x = String(b.updated_at || ""), y = String(a.updated_at || ""); return x > y ? 1 : x < y ? -1 : (a.id < b.id ? -1 : 1); }; // so sánh chuỗi ISO (nhanh hơn localeCompare)
export const newest = (list, n, skip) => list.filter((p) => !skip || p.id !== skip).slice().sort(byNewest).slice(0, n);

// Header bảo mật cho mọi trang HTML do Functions tạo ra (file _headers không áp dụng cho Functions).
// Giữ giống khối "/*" trong _headers (scripts/check.sh bước 9 kiểm tra).
// CSP (B5): CHẶN THẬT (từ 2026-12-16; trước đó chạy Report-Only). Vi phạm bị chặn và vẫn báo về /api/csp-report
// (xem: npx wrangler pages deployment tail, dòng bắt đầu bằng "csp ").
// Giữ GIỐNG HỆT dòng Content-Security-Policy trong _headers (scripts/check.sh kiểm tra).
// Thêm host mới (ảnh, video, API…) thì sửa cả hai chỗ, nếu không nội dung từ host đó sẽ không hiện.
// static.cloudflareinsights.com + cloudflareinsights.com: Cloudflare Web Analytics (Cloudflare có thể tự chèn beacon.min.js vào trang HTML).
// Quay lại chế độ chỉ báo: đổi tên header "Content-Security-Policy" thành "Content-Security-Policy-Report-Only" ở cả hai chỗ
// (khi đó frame-ancestors mất tác dụng, cần thêm lại dòng "Content-Security-Policy: frame-ancestors 'self'").
export const CSP = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://img.vietqr.io",
  "font-src 'self' data:",
  "connect-src 'self' https://zzsmzgapalhlnynkxidk.supabase.co https://kienhoctoan.vn https://cloudflareinsights.com",
  "frame-src 'self' blob: https://www.youtube-nocookie.com https://www.tiktok.com https://challenges.cloudflare.com",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "report-uri /api/csp-report",
].join("; ");
// Bảng phụ vẽ đồ thị bằng new Function (công thức đã lọc chỉ còn số, x, hàm toán, + - * / ^ ( )) nên cần 'unsafe-eval', chỉ ở /bangphu.
export const CSP_BANGPHU = CSP.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'");
export const SEC_HEADERS = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Frame-Options": "SAMEORIGIN",
  "Content-Security-Policy": CSP,
  "Permissions-Policy": "camera=(self), microphone=(), geolocation=(), payment=()",
  // trình duyệt không đoán kiểu file (chặn file tải lên bị hiểu thành script/HTML); link ra trang ngoài chỉ gửi tên miền, không gửi đường dẫn đầy đủ
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};
export function html(s, status = 200, maxAge = 600) {
  return new Response(s, { status, headers: { ...SEC_HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": `public, max-age=${maxAge}` } });
}
export const breadcrumbLd = (origin, items) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: origin + path })),
});

// Bảng LaTeX còn sót trong HTML câu hỏi (\begin{tabular}...\end{tabular}, do công cụ đồng bộ cũ chưa đổi) -> <table class="tb">.
// Bản giống hệt nằm trong assets/core.js (KT.texTables) cho phần ứng dụng.
export function texTables(s) {
  s = String(s == null ? "" : s);
  // danh sách LaTeX còn sót (\begin{enumEX}[a)]{2} … \item … \end{enumEX}) -> <ol>; \item đã thành <li> ở công cụ đồng bộ
  if (/\\(begin|end)\{(enumEX|listEX|enumerate|itemize)\}/.test(s)) {
    s = s.replace(/\\begin\{(enumEX|listEX|enumerate|itemize)\}\s*(?:\[([^\]]*)\])?\s*(?:\{(\d+)\})?(?:\s*<br\s*\/?>)*/g, (m, env, f, n) => {
      const t = env === "itemize" ? "disc" : !f ? "a" : /A/.test(f) ? "A" : /I/.test(f) ? "I" : /i/.test(f) ? "i" : /\d/.test(f) ? "1" : "a";
      const cols = +n > 1 ? ` style="columns:${+n};column-gap:2.5em"` : "";
      return t === "disc" ? `<ul class="tl"${cols}>` : `<ol class="tl" type="${t}"${cols}>`;
    }).replace(/(?:<br\s*\/?>\s*)*\\end\{(enumEX|listEX|enumerate|itemize)\}/g, (m, env) => (env === "itemize" ? "</ul>" : "</ol>"));
  }
  // minipage/center còn sót -> khối div (minipage hẹp đặt cạnh nhau)
  if (/\\(begin|end)\{(minipage|center|flushleft|flushright)\}/.test(s)) {
    s = s.replace(/\\begin\{minipage\}\s*(?:\[[^\]]*\]\s*)*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}(?:\s*<br\s*\/?>)*/g, (m, w) => {
      const k = /^\s*([\d.]*)\s*\\(?:linewidth|textwidth|columnwidth|hsize)\s*$/.exec(w);
      const p = k ? Math.min(100, Math.round((k[1] === "" ? 1 : parseFloat(k[1]) || 1) * 100)) : 100;
      return `<div class="tmini" style="display:inline-block;vertical-align:top;width:${p >= 95 ? 100 : p}%">`;
    }).replace(/(?:<br\s*\/?>\s*)*\\end\{minipage\}(?:\s*<br\s*\/?>)*/g, "</div>")
      .replace(/\\begin\{(center|flushleft|flushright)\}(?:\s*<br\s*\/?>)*/g, (m, e) => `<div style="text-align:${e === "center" ? "center" : e === "flushleft" ? "left" : "right"}">`)
      .replace(/(?:<br\s*\/?>\s*)*\\end\{(center|flushleft|flushright)\}(?:\s*<br\s*\/?>)*/g, "</div>");
  }
  if (!/\\begin\{(tabular|tabularx|longtable)/.test(s)) return s;
  const grp = (t, i) => { // nhóm {...} cân bằng bắt đầu tại i (bỏ khoảng trắng) -> [nội dung, vị trí sau }]
    while (t[i] === " " || t[i] === "\n") i++;
    if (t[i] !== "{") return null;
    let d = 0;
    for (let j = i; j < t.length; j++) {
      if (t[j] === "\\") { j++; continue; }
      if (t[j] === "{") d++;
      else if (t[j] === "}" && --d === 0) return [t.slice(i + 1, j), j + 1];
    }
    return null;
  };
  const splitTop = (t, sepRe) => { // tách ở cấp ngoài cùng (ngoài $...$ và {...})
    const out = []; let d = 0, m = false, last = 0;
    for (let j = 0; j < t.length; j++) {
      const c = t[j];
      if (c === "\\") { if (!d && !m) { const r = t.slice(j).match(sepRe); if (r && r.index === 0) { out.push(t.slice(last, j)); j += r[0].length - 1; last = j + 1; continue; } } j++; continue; }
      if (c === "$") m = !m;
      else if (c === "{") d++;
      else if (c === "}") d--;
      else if (!d && !m) { const r = t.slice(j).match(sepRe); if (r && r.index === 0) { out.push(t.slice(last, j)); j += r[0].length - 1; last = j + 1; } }
    }
    out.push(t.slice(last));
    return out;
  };
  const cell = (c, al) => {
    c = c.trim();
    let span = 1;
    const mc = c.match(/^\\multicolumn\s*\{\s*(\d+)\s*\}/);
    if (mc) {
      const a = grp(c, mc[0].length), b = a && grp(c, a[1]);
      if (b) { span = +mc[1]; c = b[0].trim(); const x = a[0].match(/[lcr]/); if (x) al = x[0]; }
    }
    const mr = c.match(/^\\multirow\s*\{[^}]*\}\s*\{[^}]*\}/);
    if (mr) { const a = grp(c, mr[0].length); if (a) c = a[0].trim(); }
    c = c.replace(/^\\(centering|raggedright|raggedleft)\b\s*/, "");
    const st = al === "l" ? "left" : al === "r" ? "right" : "center";
    return `<td${span > 1 ? ` colspan="${span}"` : ""} style="text-align:${st}">${c}</td>`;
  };
  const re = /\\begin\{(tabularx|tabular\*?|longtable)\}/g;
  let out = "", pos = 0, m;
  while ((m = re.exec(s))) {
    const env = m[1];
    let i = m.index + m[0].length;
    if (env === "tabularx" || env === "tabular*") { const w = grp(s, i); if (w) i = w[1]; }
    const opt = s.slice(i).match(/^\s*\[[^\]]*\]/);
    if (opt) i += opt[0].length;
    const spec = grp(s, i);
    if (!spec) continue;
    const endTag = "\\end{" + env + "}";
    const e = s.indexOf(endTag, spec[1]);
    if (e < 0) continue;
    const aligns = (spec[0].replace(/[pmb]\s*\{[^}]*\}/g, "l").replace(/[@!>]\s*\{[^}]*\}|<\s*\{[^}]*\}/g, "").replace(/\*\s*\{(\d+)\}\s*\{([^}]*)\}/g, (_, n, x) => x.repeat(+n)).match(/[lcrX]/g) || []).map((x) => (x === "X" ? "l" : x));
    const border = spec[0].includes("|");
    const body = s.slice(spec[1], e)
      .replace(/\\(hline|toprule|midrule|bottomrule)(?![a-zA-Z])/g, "\\\\")
      .replace(/\\(endhead|endfirsthead|endfoot|endlastfoot)(?![a-zA-Z])/g, "")
      .replace(/\\cline\s*\{[^}]*\}/g, "").replace(/\\rowcolor\s*(\[[^\]]*\])?\s*\{[^}]*\}/g, "");
    const rows = splitTop(body, /^(\\\\(\s*\[[^\]]*\])?|<br\s*\/?>)/i)
      .map((r) => r.replace(/^(\s|<br\s*\/?>)+|(\s|<br\s*\/?>)+$/gi, ""))
      .filter((r) => r.replace(/&nbsp;/g, "").trim());
    const trs = rows.map((r) => {
      let cells = splitTop(r, /^&(?!amp;|nbsp;|lt;|gt;|quot;|#)/);
      if (cells.length === 1 && r.includes("&amp;")) cells = r.split(/(?<!\\)&amp;/);
      let k = 0;
      return "<tr>" + cells.map((c) => { const al = aligns[k] || "c"; const h = cell(c, al); const sp = h.match(/colspan="(\d+)"/); k += sp ? +sp[1] : 1; return h; }).join("") + "</tr>";
    });
    out += s.slice(pos, m.index) + `<table class="tb${border ? "" : " nb"}"><tbody>${trs.join("")}</tbody></table>`;
    pos = e + endTag.length;
    re.lastIndex = pos;
  }
  return out + s.slice(pos);
}
