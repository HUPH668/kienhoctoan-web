// "/" : trang chủ công khai (theo mẫu thầy Hùng: màu theo giờ, thanh lớp, sân khấu 3D, đề mới tự cuộn — xem _home.js, assets/home.css, assets/home.js).
import { oldHost, bust, allPapers, allBanners, allCollections, SEC_HEADERS } from "./_lib.js";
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
  const photos = (banners || []).filter((b) => b && safeImg(b.img)).map((b) => ({ img: String(b.img).trim(), title: b.title || "", link: safeLink(b.link) ? String(b.link).trim() : "" }));
  const h = homeParts(papers, cols, photos);
  page = page.replace('<div class="portal" id="portal">', `<div class="portal homex" id="portal" data-chrono="${h.phase}">`)
    .replace("<!--PORTAL_HEAD-->", h.head).replace("<!--PORTAL_MAIN-->", h.hero + `<div class="hm-w">${h.body}</div>`).replace("<!--PORTAL_FOOT-->", h.foot + siteFab());
  page = bust(page);
  return new Response(page, { status: 200, headers: { ...SEC_HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" } });
}




