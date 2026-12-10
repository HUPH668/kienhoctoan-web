// "/" : trang chủ công khai (banner quảng cáo + tìm kiếm + các đề thi mới tải lên). Lấy index.html tĩnh rồi chèn phần công khai.
import { oldHost, bust, allPapers, allBanners, allCollections, papersInCollection, newest, GRADES, esc, kindPath } from "./_lib.js";
import { siteHeader, siteFooter, bookGrid, cover, secHead, KIND_SHORT, I } from "./_ui.js";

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
  page = page.replace("<!--PORTAL_HEAD-->", siteHeader("home")).replace("<!--PORTAL_MAIN-->", main).replace("<!--PORTAL_FOOT-->", siteFooter());
  page = bust(page);
  return new Response(page, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" } });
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

function collectionsBlock(cols, all) {
  const shown = (cols || []).filter((c) => c.show_home);
  if (!shown.length) return "";
  const cards = shown.map((c) => {
    const items = papersInCollection(c, all);
    const stack = items.slice(0, 3).map((p) => cover(p)).join("");
    return `<li><a class="hc-card hc-c-${esc(c.color || "purple")}" href="/bo-de/${esc(c.slug)}">
      ${stack ? `<span class="hc-st" aria-hidden="true">${stack}</span>` : `<span class="hc-ico" aria-hidden="true">★</span>`}
      <span class="hc-b">
        <span class="hc-bd">${esc(c.badge || "Chủ đề hot")}</span>
        <b>${esc(c.title)}</b>
        ${c.subtitle ? `<small>${esc(c.subtitle)}</small>` : ""}
        <span class="hc-f"><em>${items.length} đề thi</em><span class="hc-go">Xem bộ đề ${I.arrow}</span></span>
      </span>
    </a></li>`;
  }).join("");
  return `<section class="sec w">${secHead("Bộ đề & Chủ đề hot", "Các chuyên mục ôn thi và bộ đề nổi bật được tuyển chọn theo mùa thi.", ["/thu-vien", "Mở thư viện"])}<ul class="hc-grid">${cards}</ul></section>`;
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
  <h1>Tìm kiếm đề thi Toán 6–12</h1>
  <form class="sb xl" action="/thu-vien" method="get" role="search" data-suggest>${I.search}<label class="sr" for="heroq">Tìm tài liệu</label><input id="heroq" name="q" type="search" placeholder="Tìm theo tên trường, lớp, loại đề…" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list"><button class="b-pr" type="submit">Tìm kiếm</button></form>
  ${hot ? `<div class="hx-hot"><span>Tìm nhiều:</span>${hot}</div>` : ""}
</div></section>`;
  const hotCols = collectionsBlock(cols, all);
  const fresh = all.length ? `<section class="sec w">${secHead("Đề thi mới tải lên", "Những đề thi, đề kiểm tra vừa được thêm hoặc cập nhật gần đây.", ["/thu-vien?sx=moi", "Xem tất cả"])}${bookGrid(newest(all, 12))}</section>` : "";
  return ad + search + hotCols + fresh;
}
