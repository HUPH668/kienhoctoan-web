// "/" : trang chủ công khai (banner quảng cáo + tìm kiếm + các đề thi mới tải lên). Lấy index.html tĩnh rồi chèn phần công khai.
import { oldHost, bust, allPapers, allBanners, allCollections, papersInCollection, newest, GRADES, esc, kindPath, SEC_HEADERS } from "./_lib.js";
import { siteHeader, siteFooter, bookCard, cover, secHead, KIND_SHORT, I } from "./_ui.js";

const safeImg = (s) => /^(?:https?:\/\/|\/|data:image\/(?:png|jpeg|jpg|webp|gif);base64,)/i.test(String(s || "").trim());
const safeLink = (s) => /^(?:https?:\/\/|\/|tel:)/i.test(String(s || "").trim());

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const res = await context.next();
  const ct = res.headers.get("content-type") || "";
  if (!res.ok || !ct.includes("text/html")) return res;
  let page = await res.text();
  const [papers, banners, cols] = await Promise.all([
    allPapers(context).catch(() => []),
    allBanners(context).catch(() => []),
    allCollections(context).catch(() => []),
  ]);
  const main = home(papers, banners, cols);
  page = page.replace("<!--PORTAL_HEAD-->", siteHeader("home")).replace("<!--PORTAL_MAIN-->", main).replace("<!--PORTAL_FOOT-->", siteFooter({ noCta: true }));
  page = bust(page);
  return new Response(page, { status: 200, headers: { ...SEC_HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" } });
}

function bannerBlock(banners) {
  const list = (banners || []).filter((b) => b && safeImg(b.img));
  if (!list.length) return "";
  const slides = list.map((b, i) => {
    const alt = esc(b.title || "Thông báo Kiến Học Toán");
    const img = `<img src="${esc(b.img.trim())}" alt="${alt}"${i ? ' loading="lazy"' : ' loading="eager"'} decoding="async">`;
    const lnk = String(b.link || "").trim();
    const inner = safeLink(lnk)
      ? `<a href="${esc(lnk)}"${/^https?:\/\//i.test(lnk) ? ' target="_blank" rel="noopener"' : ""} aria-label="${alt}">${img}</a>`
      : img;
    return `<div class="bn-slide">${inner}</div>`;
  }).join("");
  const multi = list.length > 1;
  const nav = multi
    ? `<button type="button" class="bn-nav bn-prev" data-bn-prev aria-label="Ảnh trước">‹</button><button type="button" class="bn-nav bn-next" data-bn-next aria-label="Ảnh tiếp theo">›</button><div class="bn-dots" role="tablist" aria-label="Chọn banner">${list.map((b, i) => `<button type="button" class="bn-dot${i === 0 ? " on" : ""}" data-bn-dot="${i}" role="tab" aria-selected="${i === 0}" aria-label="Banner ${i + 1}"></button>`).join("")}</div>`
    : "";
  return `<section class="bn-sec" aria-label="Quảng cáo và thông báo"><div class="w"><div class="bn-wrap"${multi ? ' data-bn="1"' : ""}><div class="bn-track">${slides}</div>${nav}</div></div></section>`;
}

function railWrap(listHtml, cls) {
  return `<div class="rail-wrap" data-rail>
    <button type="button" class="rail-btn rail-prev" data-rail-prev aria-label="Cuộn sang trái">‹</button>
    <ul class="rail ${cls}" data-rail-track>${listHtml}</ul>
    <button type="button" class="rail-btn rail-next" data-rail-next aria-label="Cuộn sang phải">›</button>
  </div>`;
}

function collectionsBlock(cols, all) {
  const cards = [];
  const usedHref = new Set();

  // 1) Ưu tiên các Bộ đề & Chủ đề hot do Quản trị tự tạo
  (cols || []).filter((c) => c.show_home).forEach((c) => {
    const items = papersInCollection(c, all);
    const href = "/bo-de/" + c.slug;
    usedHref.add(href);
    const stack = items.slice(0, 3).map((p) => cover(p)).join("");
    cards.push(`<li><a class="hc-card hc-c-${esc(c.color || "purple")}" href="${esc(href)}">
      ${stack ? `<span class="hc-st" aria-hidden="true">${stack}</span>` : `<span class="hc-ico" aria-hidden="true">★</span>`}
      <span class="hc-b">
        <span class="hc-bd">${esc(c.badge || "Chủ đề hot")}</span>
        <b>${esc(c.title)}</b>
        ${c.subtitle ? `<small>${esc(c.subtitle)}</small>` : ""}
        <span class="hc-f"><em>${items.length} đề thi</em><span class="hc-go">Xem bộ đề ${I.arrow}</span></span>
      </span>
    </a></li>`);
  });

  // 2) Bổ sung các Chủ đề nổi bật thật từ kho đề để hàng ngang luôn đầy đặn, hấp dẫn ngay cả khi chưa tạo thêm bộ đề
  const AUTO_COLORS = { TNTHPT: "rose", DGNL: "rose", TS10: "gold", TS6: "teal", HSG: "emerald", CHK1: "purple", CHK2: "indigo", GHK1: "teal", GHK2: "emerald" };
  const AUTO_PRI = { TNTHPT: 1, DGNL: 2, TS10: 3, TS6: 4, HSG: 5, CHK1: 6, CHK2: 7, GHK1: 8, GHK2: 9 };
  const autoSets = [];
  for (const g of GRADES) {
    for (const k of ["TNTHPT", "DGNL", "TS10", "TS6", "HSG", "CHK1", "CHK2", "GHK1", "GHK2"]) {
      const items = all.filter((p) => p.g === g && p.kind === k);
      if (items.length < 3) continue;
      autoSets.push({ g, k, items, pri: AUTO_PRI[k] || 10 });
    }
  }
  autoSets.sort((a, b) => (a.pri - b.pri) || (b.items.length - a.items.length));

  for (const s of autoSets) {
    if (cards.length >= 8) break;
    const href = kindPath(s.g, s.k);
    if (usedHref.has(href)) continue;
    usedHref.add(href);
    const title = s.k === "TNTHPT" ? "Thi thử Tốt nghiệp THPT Toán 12"
      : (s.k === "DGNL" ? "Thi thử Đánh giá năng lực"
      : (s.k === "TS10" ? "Tuyển sinh vào lớp 10"
      : (s.k === "TS6" ? "Tuyển sinh vào lớp 6"
      : `${KIND_SHORT[s.k] || "Đề thi"} Toán ${s.g}`)));
    const sub = `Tuyển tập ${s.items.length} đề chọn lọc có đáp án, lời giải chi tiết và tải file PDF miễn phí.`;
    const stack = newest(s.items, 3).map((p) => cover(p)).join("");
    const color = AUTO_COLORS[s.k] || "purple";
    cards.push(`<li><a class="hc-card hc-c-${color}" href="${esc(href)}">
      ${stack ? `<span class="hc-st" aria-hidden="true">${stack}</span>` : `<span class="hc-ico" aria-hidden="true">★</span>`}
      <span class="hc-b">
        <span class="hc-bd">${esc(KIND_SHORT[s.k] || "Chủ đề hot")}</span>
        <b>${esc(title)}</b>
        <small>${esc(sub)}</small>
        <span class="hc-f"><em>${s.items.length} đề thi</em><span class="hc-go">Xem bộ đề ${I.arrow}</span></span>
      </span>
    </a></li>`);
  }

  if (!cards.length) return "";
  return `<section class="sec w">${secHead("Chủ đề hot & Bộ đề nổi bật", "Các bộ đề trọng tâm theo kỳ thi — bấm xem đề, tải PDF hoặc thi thử ngay.", ["/thu-vien", "Mở thư viện"])}${railWrap(cards.join(""), "rail-hc")}</section>`;
}

function home(all, banners, cols) {
  const byG = Object.fromEntries(GRADES.map((g) => [g, all.filter((p) => p.g === g)]));
  // gợi ý từ khoá: các nhóm (lớp × loại đề) có nhiều đề nhất
  const combos = [];
  GRADES.forEach((g) => ["GHK1", "CHK1", "GHK2", "CHK2", "TS6", "TS10", "TNTHPT", "DGNL", "HSG"].forEach((k) => { const n = byG[g].filter((p) => p.kind === k).length; if (n) combos.push([n, g, k]); }));
  const hot = combos.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, g, k]) => `<a href="${kindPath(g, k)}">${esc(["TNTHPT", "DGNL", "TS6", "TS10"].includes(k) ? KIND_SHORT[k] : KIND_SHORT[k] + " Toán " + g)}</a>`).join("");
  const ad = bannerBlock(banners);
  const glyphs = ["∫", "Σ", "π", "√x", "f(x)", "Δ", "∞", "θ"].map((g, i) => `<span class="hx-g" style="--i:${i}">${g}</span>`).join("");
  const search = `<section class="hx hx-c"><div class="hx-sky" aria-hidden="true">${glyphs}</div><div class="w hx-in">
  <h1>Tìm kiếm đề thi Toán 1–12</h1>
  <form class="sb xl" action="/thu-vien" method="get" role="search" data-suggest>${I.search}<label class="sr" for="heroq">Tìm tài liệu</label><input id="heroq" name="q" type="search" placeholder="Tìm theo tên trường, lớp, loại đề…" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list"><button class="b-pr" type="submit">Tìm kiếm</button></form>
  ${hot ? `<div class="hx-hot"><span>Tìm nhiều:</span>${hot}</div>` : ""}
</div></section>`;
  const hotCols = collectionsBlock(cols, all);
  const freshItems = newest(all, 12);
  const fresh = freshItems.length
    ? `<section class="sec w">${secHead("Đề thi mới tải lên", "Những đề thi, đề kiểm tra vừa được thêm hoặc cập nhật gần đây.", ["/thu-vien?sx=moi", "Xem tất cả"])}${railWrap(freshItems.map(bookCard).join(""), "rail-bk")}</section>`
    : "";
  return ad + search + hotCols + fresh;
}
