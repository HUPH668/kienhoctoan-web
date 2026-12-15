// "/" : trang chủ công khai (theo mẫu thầy Hùng: màu theo giờ, thanh lớp, sân khấu 3D, đề mới tự cuộn — xem _home.js, assets/home.css, assets/home.js).
import { oldHost, bust, allPapers, allBanners, allCollections, esc, SEC_HEADERS } from "./_lib.js";
import { homeParts } from "./_home.js";
import { siteFab } from "./_ui.js";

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
  const h = homeParts(papers, cols);
  page = page.replace('<div class="portal" id="portal">', `<div class="portal homex" id="portal" data-chrono="${h.phase}">`)
    .replace("<!--PORTAL_HEAD-->", h.head).replace("<!--PORTAL_MAIN-->", h.hero + bannerBlock(banners) + `<div class="hm-w">${h.body}</div>`).replace("<!--PORTAL_FOOT-->", h.foot + siteFab());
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



