// "/" : trang chủ công khai (tìm kiếm + các đề thi mới tải lên). Lấy index.html tĩnh rồi chèn phần công khai.
import { oldHost, bust, allPapers, newest, GRADES, esc } from "./_lib.js";
import { siteHeader, siteFooter, bookGrid, secHead, KIND_SHORT, I } from "./_ui.js";

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const res = await context.next();
  const ct = res.headers.get("content-type") || "";
  if (!res.ok || !ct.includes("text/html")) return res;
  let page = await res.text();
  let main = "";
  try { main = home(await allPapers(context)); } catch (e) { main = home([]); }
  page = page.replace("<!--PORTAL_HEAD-->", siteHeader("home")).replace("<!--PORTAL_MAIN-->", main).replace("<!--PORTAL_FOOT-->", siteFooter());
  page = bust(page);
  return new Response(page, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" } });
}

function home(all) {
  const byG = Object.fromEntries(GRADES.map((g) => [g, all.filter((p) => p.g === g)]));
  // gợi ý từ khoá: các nhóm (lớp × loại đề) có nhiều đề nhất
  const combos = [];
  GRADES.forEach((g) => ["GHK1", "CHK1", "GHK2", "CHK2", "TNTHPT"].forEach((k) => { const n = byG[g].filter((p) => p.kind === k).length; if (n) combos.push([n, g, k]); }));
  const hot = combos.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, g, k]) => `<a href="/de/lop-${g}?loai=${k}">${esc(k === "TNTHPT" ? "Thi thử tốt nghiệp" : KIND_SHORT[k] + " Toán " + g)}</a>`).join("");
  const search = `<section class="hx hx-c"><div class="w hx-in">
  <h1>Tìm kiếm đề thi Toán 6–12</h1>
  <form class="sb xl" action="/thu-vien" method="get" role="search" data-suggest>${I.search}<label class="sr" for="heroq">Tìm tài liệu</label><input id="heroq" name="q" type="search" placeholder="Tìm theo tên trường, lớp, loại đề…" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list"><button class="b-pr" type="submit">Tìm kiếm</button></form>
  ${hot ? `<div class="hx-hot"><span>Tìm nhiều:</span>${hot}</div>` : ""}
</div></section>`;
  const fresh = all.length ? `<section class="sec w">${secHead("Đề thi mới tải lên", "Những đề thi, đề kiểm tra vừa được thêm hoặc cập nhật gần đây.", ["/thu-vien?sx=moi", "Xem tất cả"])}${bookGrid(newest(all, 12))}</section>` : "";
  return search + fresh;
}
