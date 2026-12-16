// Trang chủ "Kiến Học Toán" theo mẫu thầy Hùng gửi: đổi màu theo 5 khung giờ, thanh LỚP 1–12 + menu lớn,
// hero có khối đa diện, sân khấu thẻ 3D xoay (Chủ đề hot & Bộ đề nổi bật), dải đề mới tự cuộn.
// Mọi số liệu lấy từ dữ liệu thật (pub_papers / bộ đề quản trị); không có lượt xem vì hệ thống chưa ghi nhận.
// Phần chuyển động nằm ở assets/home.js; không có JS thì trang vẫn đọc được và mọi liên kết vẫn bấm được.
import { BRAND, GRADES, KIND, esc, kindPath, newest, papersInCollection, paperPath, fmtDate, SEASONS } from "./_lib.js";
import { KIND_SHORT, I, LOGO, shortTitle } from "./_ui.js";

const GRADE_META = {
  1: ["#0D9488", "Số học phạm vi 100", "Hình phẳng cơ bản"],
  2: ["#16A34A", "Bảng nhân chia 2–5", "Đường gấp khúc & khối"],
  3: ["#EF4444", "Biểu thức & số có 4 chữ số", "Chu vi, diện tích"],
  4: ["#F97316", "Phân số & Tổng – Hiệu", "Góc, hình bình hành"],
  5: ["#2563EB", "Số thập phân & Tỉ số %", "Tam giác, hình thang"],
  6: ["#9333EA", "Số nguyên, ƯCLN/BCNN", "Điểm, đường thẳng, góc"],
  7: ["#4338CA", "Số hữu tỉ & Đa thức", "Tam giác bằng nhau"],
  8: ["#DB2777", "Hằng đẳng thức, Phân thức", "Tứ giác & Định lí Thalès"],
  9: ["#D97706", "Căn bậc hai, Hệ PT, Vi-ét", "Đường tròn & Tứ giác nội tiếp"],
  10: ["#0284C7", "Hàm bậc hai, Tổ hợp – Xác suất", "Vectơ & Tọa độ Oxy"],
  11: ["#4F46E5", "Lượng giác, CSC/CSN, Giới hạn", "Hình học không gian"],
  12: ["#BE123C", "Khảo sát hàm số, Tích phân", "Hệ tọa độ Oxyz"],
};
const GRAD = {
  purple: "linear-gradient(135deg,#4F46E5 0%,#7C3AED 100%)", indigo: "linear-gradient(135deg,#4338CA 0%,#2563EB 100%)",
  rose: "linear-gradient(135deg,#BE123C 0%,#7C3AED 100%)", gold: "linear-gradient(135deg,#EA580C 0%,#E11D48 100%)",
  teal: "linear-gradient(135deg,#0284C7 0%,#0D9488 100%)", emerald: "linear-gradient(135deg,#059669 0%,#0F766E 100%)",
};
const MAJOR = new Set(["TNTHPT", "DGNL", "TS10", "TS6", "HSG", "CASIO"]);
const PHASES = [
  ["dawn", "🌅", "Sương Mai", "Sương Mai Hổ Phách", "05:00 – 08:59", 420, ["#D97706", "#4338CA", "#EA580C"]],
  ["day", "☀️", "Nắng Trưa", "Nắng Trưa Lam Ngọc", "09:00 – 14:59", 799, ["#0284C7", "#4F46E5", "#0D9488"]],
  ["sunset", "🌇", "Hoàng Hôn", "Hoàng Hôn Cánh Sen", "15:00 – 17:59", 990, ["#E11D48", "#7C3AED", "#D97706"]],
  ["evening", "🌆", "Chạng Vạng", "Chạng Vạng Chàm Sâu", "18:00 – 20:59", 1170, ["#A78BFA", "#FBBF24", "#22D3EE"]],
  ["night", "🌙", "Đêm Tinh Tú", "Đêm Tinh Tú Dịu Mắt", "21:00 – 04:59", 1350, ["#22D3EE", "#818CF8", "#34D399"]],
];
export const phaseOf = (h) => (h >= 5 && h <= 8 ? 0 : h >= 9 && h <= 14 ? 1 : h >= 15 && h <= 17 ? 2 : h >= 18 && h <= 20 ? 3 : 4);
const ZALO = `https://zalo.me/${BRAND.phone}`;
const PH = BRAND.phone.replace(/(\d{3})(\d{2})(\d{2})(\d{3})/, "$1 $2 $3 $4");
const ddmm = (d) => `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
const majority = (items) => {
  const c = {};
  items.forEach((p) => { c[p.kind] = (c[p.kind] || 0) + 1; });
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || "KHAC";
};
const mode = (arr) => {
  const c = {};
  arr.forEach((x) => { if (x) c[x] = (c[x] || 0) + 1; });
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0];
};

/* ---------------- đầu trang 2 tầng ---------------- */
function header(all, ph, active) {
  // all = null: trang không có sẵn danh sách đề -> menu lớn dùng danh mục chuẩn, không kèm số đề
  const P = PHASES[ph];
  const has = Array.isArray(all);
  const byG = Object.fromEntries(GRADES.map((g) => [g, has ? all.filter((p) => p.g === g) : []]));
  const on = (k) => (k === active ? ' aria-current="page"' : "");
  const tabs = GRADES.map((g) => `<a class="hm-gt" href="/de/lop-${g}"${on(g)} data-mega="g${g}" aria-controls="mega-g${g}" aria-expanded="false">LỚP ${g}</a>`).join("");
  const STD = (g) => ["GHK1", "CHK1", "GHK2", "CHK2", ...(g === 5 ? ["TS6"] : []), ...(g === 9 ? ["TS10"] : []), ...(g === 12 ? ["TNTHPT", "DGNL"] : [])];
  const kindsOf = (g) => (has ? Object.keys(KIND).filter((k) => byG[g].some((p) => p.kind === k)) : STD(g));
  const nG = (g, k) => (has ? `<em>${byG[g].filter((p) => p.kind === k).length} đề</em>` : "");
  const megaG = GRADES.map((g) => {
    const [color, alg, geo] = GRADE_META[g];
    const kinds = kindsOf(g);
    const fresh = newest(byG[g], 4);
    return `<div class="hm-mega" id="mega-g${g}" data-panel="g${g}" hidden><div class="hm-mi">
  <div class="hm-mtop"><div class="hm-mt"><span class="hm-gsq" style="background:${color}">${g}</span><div><b>Toán lớp ${g} — Đề thi &amp; lộ trình</b><small>${esc(alg)} • ${esc(geo)}</small></div></div><a class="hm-mall" href="/de/lop-${g}">Tất cả ${has ? byG[g].length + " " : ""}đề Toán ${g} →</a></div>
  <div class="hm-mgrid">
    <div><div class="hm-mct">📄 Đề thi Toán ${g} theo kỳ</div>${kinds.length ? kinds.map((k) => `<a class="hm-ml" href="${kindPath(g, k)}"><span>${esc(KIND[k][0])} Toán ${g}</span>${nG(g, k)}</a>`).join("") : `<p class="hm-mnone">Đang cập nhật đề Toán ${g}.</p>`}</div>
    ${!has ? `<div><div class="hm-mct">🔎 Xem nhanh Toán ${g}</div><a class="hm-ml" href="/de/lop-${g}"><span>Tất cả đề Toán ${g} (mới nhất trước)</span></a><a class="hm-ml" href="/thu-vien"><span>Tìm theo trường, tỉnh/thành trong thư viện</span></a><a class="hm-ml" href="/de-thi/cuoi-ki-1"><span>Đề cuối kì 1 mọi lớp</span></a></div>` : `<div><div class="hm-mct">🆕 Đề mới nhất Toán ${g}</div>${fresh.length ? fresh.map((p) => `<a class="hm-ml" href="${paperPath(p)}"><span>${esc(shortTitle(p))}</span><em>${esc(KIND_SHORT[p.kind] || "Đề")}</em></a>`).join("") : `<p class="hm-mnone">Chưa có đề mới.</p>`}</div>`}
    <div><div class="hm-mct">🎓 Học cùng thầy Hùng</div>
      <a class="hm-mcard" href="${ZALO}" target="_blank" rel="noopener"><span><b>Lớp Toán ${g} · Thầy Hùng</b><small>Vững nền tảng • Bứt phá điểm số</small></span><span>›</span></a>
      <a class="hm-mcard" href="/de/lop-${g}"><span><b class="y">Thi thử Toán ${g} trực tuyến</b><small>Chấm điểm ngay, có lời giải</small></span><span>›</span></a>
      <div class="hm-mtools"><a href="/tien-ich/may-tinh-khoa-hoc">Máy tính fx-580VN X</a><a href="/tien-ich/bang-phu-ve-hinh">Bảng phụ vẽ hình</a></div>
    </div>
  </div></div></div>`;
  }).join("");
  const cnt = (k) => (has ? all.filter((p) => p.kind === k).length : 1);
  const nK = (k) => (has ? `<em>${cnt(k)} đề</em>` : "");
  const special = [["TS6", "/de/tuyen-sinh-lop-6", "Tuyển sinh vào lớp 6"], ["TS10", "/de/lop-9/tuyen-sinh-lop-10", "Tuyển sinh vào lớp 10"], ["TNTHPT", "/de/lop-12/thi-thu-tn-thpt", "Thi thử Tốt nghiệp THPT"], ["DGNL", kindPath(12, "DGNL"), "Đánh giá năng lực"], ["HSG", "/thu-vien?loai=HSG", "Học sinh giỏi"], ["CASIO", "/thu-vien?loai=CASIO", "Giải toán Casio (MTCT)"]].filter(([k]) => cnt(k));
  const megaDe = `<div class="hm-mega" id="mega-de" data-panel="de" hidden><div class="hm-mi">
  <div class="hm-mtop"><div class="hm-mt"><b>📚 Kho đề thi Toán 1–12 (có đáp án, lời giải, tải PDF)</b></div><a class="hm-mall" href="/thu-vien">Mở thư viện →</a></div>
  <div class="hm-mgrid">
    <div><div class="hm-mct">🏆 Kỳ thi chuyển cấp &amp; tốt nghiệp</div>${special.map(([k, h, t]) => `<a class="hm-ml" href="${h}"><span>${t}</span>${nK(k)}</a>`).join("")}</div>
    <div><div class="hm-mct">📄 Đề học kì (mọi lớp)</div>${Object.entries(SEASONS).map(([s, v]) => `<a class="hm-ml" href="/de-thi/${s}"><span>Đề thi ${v.name}</span>${nK(v.k)}</a>`).join("")}</div>
    <div><div class="hm-mct">🧮 Công cụ &amp; luyện thi</div>
      <a class="hm-mcard" href="/tien-ich/may-tinh-khoa-hoc"><span><b>Máy tính fx-580VN X online</b><small>Bấm máy như máy thật</small></span><span>›</span></a>
      <a class="hm-mcard" href="/ai-geolab"><span><b class="y">AI-GeoLab Tứ giác</b><small>Khám phá hình học tương tác</small></span><span>›</span></a>
      <div class="hm-mtools"><a href="/tien-ich/bang-phu-ve-hinh">Bảng phụ vẽ hình 2D &amp; 3D</a><a href="/tien-ich/tao-phieu-ren-chu">Phiếu rèn chữ PDF</a></div>
    </div>
  </div></div></div>`;
  const presets = PHASES.map((p, i) => `<button type="button" class="hm-preset${i === ph ? " on" : ""}" data-preset="${p[5]}"><span><b>${p[1]} ${p[3]}</b><small>${p[4]}</small></span><span class="hm-sw">${p[6].map((c) => `<i style="background:${c}"></i>`).join("")}</span></button>`).join("");
  return `<header class="hm-hd" id="top">
<div class="hm-w hm-t1">
  <a class="hm-brand" href="/" aria-label="${esc(BRAND.name)} – trang chủ">${LOGO}<span><b>${esc(BRAND.name)}</b><small>Nhà sách Toán học trực tuyến</small></span></a>
  <form class="hm-hs" action="/thu-vien" method="get" role="search" data-suggest>${I.search}<label class="sr" for="hmq">Tìm đề thi</label><input id="hmq" name="q" type="search" placeholder="Tìm đề thi, trường, lớp 1–12…" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list"></form>
  <nav class="hm-qn" aria-label="Lối tắt"><a href="/thu-vien"${on("lib")}>Thư viện</a><a href="/tien-ich"${on("tools")}>Tiện ích</a><a href="/gioi-thieu"${on("about")}>Giới thiệu</a></nav>
  <div class="hm-cw">
    <button type="button" class="hm-cp" id="hmChrono" aria-expanded="false" aria-controls="hmChronoPop" aria-label="Màu giao diện theo giờ"><span class="hm-dot"></span><span data-c="icon">${P[1]}</span><span class="hm-mono" data-c="time">--:--</span><span class="hm-hsm" data-c="short">· ${P[2]}</span></button>
    <div class="hm-pop" id="hmChronoPop" role="dialog" aria-label="Đồng hồ sắc màu 24h" hidden>
      <div class="hm-pophd"><div><b>Đồng hồ sắc màu 24h</b><small>Màu trang chủ đổi theo 5 khung giờ trong ngày</small></div><span class="hm-badge" data-c="mode">Tự động</span></div>
      <div class="hm-arc"><svg viewBox="0 0 280 72" aria-hidden="true"><defs><linearGradient id="hmArcG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22D3EE"/><stop offset=".25" stop-color="#D97706"/><stop offset=".5" stop-color="#0284C7"/><stop offset=".75" stop-color="#E11D48"/><stop offset="1" stop-color="#A78BFA"/></linearGradient></defs><path d="M 18 58 A 122 122 0 0 1 262 58" fill="none" stroke="url(#hmArcG)" stroke-width="3" stroke-dasharray="5 4" opacity=".72"/><circle data-c="glow" cx="140" cy="12" r="13" fill="var(--primary)" opacity=".22"/><circle data-c="orb" cx="140" cy="12" r="6.5" fill="var(--primary)" stroke="#fff" stroke-width="2"/><text x="14" y="69" font-size="9" fill="currentColor" opacity=".55">00:00</text><text x="128" y="69" font-size="9" fill="currentColor" opacity=".55">12:00</text><text x="242" y="69" font-size="9" fill="currentColor" opacity=".55">23:59</text></svg>
        <div class="hm-mono hm-read" data-c="read">--:--</div><input type="range" min="0" max="1439" value="${PHASES[ph][5]}" data-c="range" aria-label="Xem thử màu theo giờ"></div>
      <div class="hm-presets">${presets}</div>
      <button type="button" class="hm-bg hm-full" data-c="reset">↺ Quay về giờ thực tế</button>
    </div>
  </div>
  <div class="hm-acc"><a class="hm-bg hm-hsm" href="/?dn=1" data-auth="dn">Đăng nhập</a><a class="hm-bp" href="/?dk=1" data-auth="dk">Đăng ký</a></div>
</div>
<div class="hm-gb"><nav class="hm-gbs" aria-label="Chọn khối lớp 1 đến 12"><a class="hm-gt" href="/"${on("home")} aria-label="Trang chủ">🏠</a>${tabs}<a class="hm-gt" href="/thu-vien"${on("lib")} data-mega="de" aria-controls="mega-de" aria-expanded="false">ĐỀ THI</a><a class="hm-gt y" href="/tien-ich"${on("tools")}>TIỆN ÍCH ✦</a></nav>${megaG}${megaDe}</div>
</header>`;
}

/* ---------------- hero ---------------- */
function gallery(list) {
  // ảnh thầy tải lên ở trang giáo viên › Ảnh trang chủ (trung tâm, lớp học, sách đã viết…): dải ảnh ngang tự trượt
  if (!list || !list.length) return "";
  const tiles = list.map((b, i) => {
    const alt = esc(b.title || "Hình ảnh Trung tâm Kiến Học Toán");
    const ext = /^https?:\/\//i.test(b.link);
    const pic = `<span class="hm-gfb" style="background-image:url('${esc(String(b.img).replace(/'/g, "%27"))}')" aria-hidden="true"></span><img src="${esc(b.img)}" alt="${alt}"${i > 2 ? ' loading="lazy"' : ""} decoding="async">${b.title ? `<figcaption>${esc(b.title)}</figcaption>` : ""}`;
    return `<figure class="hm-gf">${b.link ? `<a href="${esc(b.link)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${pic}</a>` : pic}</figure>`;
  }).join("");
  const nav = list.length > 1 ? `<button type="button" class="hm-gn prev" data-g="prev" aria-label="Ảnh trước">‹</button><button type="button" class="hm-gn next" data-g="next" aria-label="Ảnh tiếp theo">›</button>` : "";
  return `<section class="hm-gal" aria-label="Hình ảnh Trung tâm Kiến Học Toán"><div class="hm-w"><div class="hm-gw" id="hmGal"><div class="hm-gt2" data-g="track">${tiles}</div>${nav}</div></div></section>`;
}

function hero(all, ph) {
  const combos = [];
  GRADES.forEach((g) => ["CHK1", "GHK1", "GHK2", "CHK2", "TS6", "TS10", "TNTHPT", "DGNL", "HSG"].forEach((k) => {
    const n = all.filter((p) => p.g === g && p.kind === k).length;
    if (n) combos.push([n, g, k]);
  }));
  const hot = combos.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, g, k]) => `<a class="hm-chip" href="${kindPath(g, k)}">${esc(["TNTHPT", "DGNL", "TS6", "TS10"].includes(k) ? KIND_SHORT[k] : KIND_SHORT[k] + " Toán " + g)}</a>`).join("");
  return `<section class="hm-hero"><canvas class="hm-cv" id="hmHeroCv" aria-hidden="true"></canvas><div class="hm-w hm-hg">
  <div>
    <div class="hm-hb" data-c="hbadge"><span data-c="icon">${PHASES[ph][1]}</span><span>Nền tảng luyện đề Toán 1–12 • ${all.length.toLocaleString("vi-VN")} đề có đáp án</span></div>
    <h1 class="hm-h1">Chinh phục <span class="hm-gt-txt">Toán học</span> với<br>kho đề chuẩn cấu trúc mới</h1>
    <form class="hm-sf" action="/thu-vien" method="get" role="search" data-suggest>${I.search}<label class="sr" for="heroq">Tìm đề thi</label><input id="heroq" name="q" type="search" placeholder="Nhập tên trường, lớp hoặc kỳ thi (VD: Toán 9 HK1, Lê Hồng Phong)…" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list"><button class="hm-bp" type="submit">Tìm kiếm</button></form>
    ${hot ? `<div class="hm-hot"><span>Tìm nhiều:</span>${hot}</div>` : ""}
  </div>
  <div class="hm-spw"><div class="hm-sp" id="hmSpot"><div class="hm-sheen"></div>
    <svg class="hm-spg" viewBox="0 0 240 110" fill="none" aria-hidden="true"><path d="M 0 84 Q 42 14, 90 62 T 180 42 T 240 18" stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round"/><path d="M 0 98 Q 62 36, 125 76 T 240 36" stroke="#FBBF24" stroke-width="1.8" stroke-dasharray="4 4"/></svg>
    <div class="hm-spc">
      <div class="hm-sph"><span class="hm-sptag">Trung tâm Kiến Học Toán</span><span class="hm-mono hm-spd">kienhoctoan.vn</span></div>
      <h2>KHAI GIẢNG LỚP TOÁN<br>THCS &amp; THPT</h2>
      <p>Luyện thi bài bản • Vững nền tảng • Bứt phá điểm số cùng thầy Lê Văn Hùng và đội ngũ giáo viên chuyên Toán.</p>
      <div class="hm-spf"><a class="hm-spcta" href="${ZALO}" target="_blank" rel="noopener">Nhận tư vấn lộ trình học →</a><span class="hm-mono hm-spd">Zalo: ${PH}</span></div>
    </div>
  </div></div>
</div></section>`;
}

/* ---------------- Chủ đề hot & Bộ đề nổi bật: sân khấu 3D ---------------- */
function featured(cols, all) {
  const sets = [];
  const used = new Set();
  (cols || []).filter((c) => c.show_home).forEach((c) => {
    const items = papersInCollection(c, all);
    if (!items.length) return;
    const href = "/bo-de/" + c.slug;
    used.add(href);
    sets.push({ href, items, title: c.title, desc: c.subtitle || "", badge: c.badge || "Chủ đề hot", color: c.color || "purple" });
  });
  const AUTO_COLORS = { TNTHPT: "rose", DGNL: "rose", TS10: "gold", TS6: "teal", HSG: "emerald", CASIO: "emerald", CHK1: "purple", CHK2: "indigo", GHK1: "teal", GHK2: "emerald" };
  const AUTO_PRI = { TNTHPT: 1, DGNL: 2, TS10: 3, TS6: 4, HSG: 5, CHK1: 6, CHK2: 7, GHK1: 8, GHK2: 9 };
  const auto = [];
  for (const g of GRADES) for (const k of Object.keys(AUTO_PRI)) {
    const items = all.filter((p) => p.g === g && p.kind === k);
    if (items.length >= 3) auto.push({ g, k, items, pri: AUTO_PRI[k] });
  }
  auto.sort((a, b) => (a.pri - b.pri) || (b.items.length - a.items.length));
  for (const s of auto) {
    if (sets.length >= 8) break;
    const href = kindPath(s.g, s.k);
    if (used.has(href)) continue;
    used.add(href);
    const title = s.k === "TNTHPT" ? "Thi thử Tốt nghiệp THPT Toán 12" : s.k === "DGNL" ? "Thi thử Đánh giá năng lực" : s.k === "TS10" ? "Tuyển sinh vào lớp 10" : s.k === "TS6" ? "Tuyển sinh vào lớp 6" : `${KIND_SHORT[s.k]} Toán ${s.g}`;
    sets.push({ href, items: s.items, title, desc: `Tuyển tập ${s.items.length} đề chọn lọc có đáp án, lời giải chi tiết và tải PDF miễn phí.`, badge: KIND_SHORT[s.k], color: AUTO_COLORS[s.k] || "purple" });
  }
  if (!sets.length) return "";
  const cards = sets.map((s, i) => {
    const k = majority(s.items);
    const cat = MAJOR.has(k) ? "major" : "sem";
    const gs = [...new Set(s.items.map((p) => p.g))].sort((a, b) => a - b);
    const tag = gs.length === 1 ? `Toán ${gs[0]}` : gs.length ? `Toán ${gs[0]}–${gs[gs.length - 1]}` : "Toán";
    const mins = mode(s.items.map((p) => p.minutes)) || 90;
    const last = newest(s.items, 1)[0];
    return `<article class="hm-oc" data-i="${i}" data-cat="${cat}" style="background:${GRAD[s.color] || GRAD.purple}">
  <svg class="hm-ocd" viewBox="0 0 160 160" fill="none" aria-hidden="true"><circle cx="95" cy="65" r="50" stroke="#fff" stroke-width="1.5" stroke-dasharray="5 5"/><polygon points="95,20 135,90 55,90" stroke="#fff" stroke-width="1.4"/></svg>
  <div class="hm-och"><span class="hm-ocb">🔥 ${esc(s.badge)}</span><span class="hm-mono hm-oct">${esc(tag)}</span></div>
  <div class="hm-ocx"><h3><a href="${esc(s.href)}">${esc(s.title)}</a></h3><p>${esc(s.desc)}</p></div>
  <div class="hm-ocm"><div><b class="hm-mono">${s.items.length} đề</b><small>Số đề thi</small></div><div><b class="hm-mono">${mins} phút</b><small>Thời lượng</small></div><div><b class="hm-mono">${last && last.updated_at ? fmtDate(last.updated_at).slice(0, 5) : "—"}</b><small>Cập nhật</small></div></div>
  <div class="hm-oca"><a class="hm-ocl" href="${esc(s.href)}">Xem bộ đề →</a>${last ? `<a class="hm-ocg" href="${paperPath(last)}">▶ Thi thử ngay</a>` : ""}</div>
  <div class="hm-ocp"><i></i></div>
</article>`;
  }).join("");
  const nMajor = sets.filter((s) => MAJOR.has(majority(s.items))).length;
  return `<section class="hm-sec" id="hmFeat"><div class="hm-sh"><div>
    <h2 class="hm-st">Chủ đề hot &amp; Bộ đề nổi bật</h2>
    <p class="hm-ss">${sets.length} bộ đề trọng tâm tự xoay mỗi 3,8 giây — rê chuột để tạm dừng, vuốt hoặc bấm thẻ bên cạnh để chuyển.</p></div>
    <div class="hm-shr"><div class="hm-pills" role="tablist" aria-label="Lọc bộ đề"><button type="button" class="on" data-of="all">Tất cả ${sets.length}</button>${nMajor ? `<button type="button" data-of="major">Kỳ thi lớn</button>` : ""}${nMajor < sets.length ? `<button type="button" data-of="sem">Học kì</button>` : ""}</div>
    <span class="hm-status" data-o="status"><span class="hm-dot"></span><span data-o="stext">Đang tự xoay</span></span></div></div>
  <div class="hm-stage hm-glass"><canvas class="hm-burst" aria-hidden="true"></canvas><div class="hm-ov" data-o="vp">${cards}</div>
    <div class="hm-octl"><div class="hm-row"><button type="button" class="hm-sq" data-o="prev" aria-label="Bộ đề trước">←</button><button type="button" class="hm-sq" data-o="next" aria-label="Bộ đề sau">→</button><button type="button" class="hm-bg" data-o="toggle">⏸ Tạm dừng</button></div>
    <div class="hm-dots" data-o="dots"></div>
    <button type="button" class="hm-bp" data-o="shuffle">🎲 Xáo ngẫu nhiên</button></div>
  </div>
</section>`;
}

/* ---------------- Đề thi mới tải lên: dải tự cuộn ---------------- */
function weekly(all, now) {
  const items = newest(all, 16);
  if (!items.length) return "";
  const end = new Date(now.getTime() + 7 * 3600e3);
  const start = new Date(end.getTime() - 6 * 864e5);
  const recent = (p) => p.updated_at && (now - new Date(p.updated_at)) < 3 * 864e5;
  const grades = [...new Set(items.map((p) => p.g))].sort((a, b) => b - a).slice(0, 6);
  const card = (p) => `<div class="hm-ec" data-g="${p.g}">
  <span class="hm-gsq" style="background:linear-gradient(135deg,${GRADE_META[p.g] ? GRADE_META[p.g][0] : "#4F46E5"},#4F46E5)"><small>TOÁN</small>${p.g}</span>
  <span class="hm-ecm"><a class="hm-ecl" href="${paperPath(p)}" title="${esc(shortTitle(p))}">${esc(shortTitle(p))}</a><span class="hm-ect"><span class="hm-tm">${esc(KIND_SHORT[p.kind] || "Đề kiểm tra")}</span>${recent(p) ? '<span class="hm-tn">Mới</span>' : ""}</span><span class="hm-mono hm-ecx">${p.n} câu • ${p.minutes}p${p.updated_at ? " • " + fmtDate(p.updated_at).slice(0, 5) : ""}</span></span>
  <span class="hm-ecr"><button type="button" class="hm-bm" data-save="${esc(p.id)}" aria-label="Lưu đề" title="Lưu đề">☆</button><span class="hm-arr" aria-hidden="true">→</span></span>
</div>`;
  return `<section class="hm-sec" id="hmNew"><div class="hm-sh"><div>
    <div class="hm-row"><h2 class="hm-st">Đề thi mới tải lên</h2><span class="hm-wk"><i></i>Tuần này • ${ddmm(start)} – ${ddmm(end)}/${end.getUTCFullYear()}</span></div>
    <p class="hm-ss">${items.length} đề vừa thêm hoặc cập nhật, tự cuộn liên tục — rê chuột để dừng, kéo để xem nhanh, bấm để mở đề.</p></div>
    <div class="hm-row"><button type="button" class="hm-bg" data-m="toggle">⏸ Tạm dừng</button><button type="button" class="hm-sq" data-m="left" aria-label="Trượt sang trái">‹</button><button type="button" class="hm-sq" data-m="right" aria-label="Trượt sang phải">›</button><a class="hm-more" href="/thu-vien?sx=moi">Xem tất cả →</a></div></div>
  <div class="hm-wbar"><div class="hm-row hm-wrap" data-m="filters"><button type="button" class="hm-chip on" data-wg="all">Tất cả (${items.length})</button>${grades.map((g) => `<button type="button" class="hm-chip" data-wg="${g}">Toán ${g}</button>`).join("")}</div><span class="hm-saved">★ Đã lưu: <b class="hm-mono" data-m="saved">0</b> đề</span></div>
  <div class="hm-mq hm-glass"><div class="hm-mqv" data-m="vp"><div class="hm-mqt" data-m="track">${items.map(card).join("")}</div></div></div>
</section>`;
}

/* ---------------- chân trang ---------------- */
function footer() {
  return `<footer class="hm-ft"><div class="hm-w"><div class="hm-fg">
  <div><a class="hm-brand" href="/">${LOGO}<span><b>${esc(BRAND.name)}</b><small class="hm-mono">kienhoctoan.vn</small></span></a>
    <p>Trung tâm Kiến Học Toán — Nhà sách Toán học trực tuyến &amp; hệ thống luyện đề Toán 1–12 chuẩn cấu trúc Sở GD&amp;ĐT TP.HCM.</p>
    <ul class="hm-fc"><li>📞 Zalo tư vấn: <a class="hm-mono" href="${ZALO}" target="_blank" rel="noopener">${PH}</a></li><li>📍 Cơ sở 1: Phường Thạnh Mỹ Tây, TP.HCM</li><li>📍 Cơ sở 2: Phường Bình Lợi Trung, TP.HCM</li></ul></div>
  <div><h4>Liên kết nhanh theo khối lớp</h4><div class="hm-row hm-wrap">${GRADES.map((g) => `<a class="hm-chip sm" href="/de/lop-${g}">Toán ${g}</a>`).join("")}</div></div>
  <div><h4>Hỗ trợ học sinh</h4><ul class="hm-fl"><li><a href="/de/lop-9/tuyen-sinh-lop-10">Đề tuyển sinh vào lớp 10</a></li><li><a href="/tien-ich/may-tinh-khoa-hoc">Máy tính fx-580VN X online</a></li><li><a href="/?dk=1" data-auth="dk">Tạo tài khoản thi thử, chấm điểm ngay</a></li></ul>
    <a class="hm-bp hm-full" href="${ZALO}" target="_blank" rel="noopener">Nhận tư vấn lộ trình học →</a></div>
</div>
<div class="hm-fb"><span>© ${new Date().getUTCFullYear()} Trung tâm Kiến Học Toán (kienhoctoan.vn) · Zalo ${PH}</span><span>Đề thi thuộc về các trường ra đề, được biên soạn lại để học sinh luyện tập.</span></div>
</div></footer>`;
}

export const phaseNow = (nowMs = Date.now()) => phaseOf((new Date(nowMs).getUTCHours() + 7) % 24);
export const phaseId = (ph) => PHASES[ph][0];
// đầu trang / chân trang dùng chung cho mọi trang công khai (functions/_ui.js page())
export const chromeHeader = (active, ph = phaseNow()) => header(null, ph, active);
export const chromeFooter = () => footer();

export function homeParts(all, cols, photos, nowMs = Date.now()) {
  const now = new Date(nowMs);
  const ph = phaseNow(nowMs);
  return { phase: PHASES[ph][0], head: header(all, ph, "home"), hero: hero(all, ph) + gallery(photos), body: featured(cols, all) + weekly(all, now), foot: footer() };
}
