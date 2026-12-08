// "/" : trang chủ "nhà sách Toán học". Lấy index.html tĩnh (ứng dụng học sinh) rồi chèn phần công khai
// (đầu trang, hero, danh mục, bộ sưu tập, đề mới, góc giáo viên, chân trang) — Google đọc được, khách thấy ngay.
import { oldHost, bust, allPapers, newest, paperInfo, paperPath, GRADES, KIND, KIND_ORDER, esc, BRAND } from "./_lib.js";
import { siteHeader, siteFooter, bookGrid, cover, secHead, KIND_SHORT, I } from "./_ui.js";

const COLL_DESC = {
  GHK1: "Đề giữa học kì 1 các trường, ôn sau 8–9 tuần học đầu năm.",
  CHK1: "Đề cuối học kì 1, bám sát ma trận kiểm tra của các trường.",
  GHK2: "Đề giữa học kì 2, ôn lại nửa đầu học kì 2.",
  CHK2: "Đề cuối học kì 2, tổng ôn cả năm học.",
  TNTHPT: "Đề thi thử tốt nghiệp THPT theo cấu trúc mới: trắc nghiệm, đúng/sai, trả lời ngắn.",
  BAI: "Đề kiểm tra ngắn theo từng bài trong sách giáo khoa.",
  KHAC: "Đề kiểm tra, đề ôn tập tổng hợp của các trường.",
};
const GRADE_DESC = { 6: "Số tự nhiên, phân số, hình học trực quan", 7: "Số hữu tỉ, số thực, tam giác", 8: "Đa thức, phân thức, định lí Pythagore", 9: "Căn thức, hàm số bậc hai, đường tròn", 10: "Mệnh đề, tập hợp, vectơ, thống kê", 11: "Lượng giác, dãy số, đạo hàm, xác suất", 12: "Khảo sát hàm số, tích phân, toạ độ không gian" };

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
  const nQ = all.reduce((s, p) => s + (p.n || 0), 0);
  const schools = new Set(all.map((p) => paperInfo(p).school).filter(Boolean)).size;
  const byG = Object.fromEntries(GRADES.map((g) => [g, all.filter((p) => p.g === g)]));
  const byK = Object.fromEntries(KIND_ORDER.map((k) => [k, all.filter((p) => p.kind === k)]));
  // gợi ý từ khoá: các nhóm (lớp × loại đề) có nhiều đề nhất
  const combos = [];
  GRADES.forEach((g) => ["GHK1", "CHK1", "GHK2", "CHK2", "TNTHPT"].forEach((k) => { const n = byG[g].filter((p) => p.kind === k).length; if (n) combos.push([n, g, k]); }));
  const hot = combos.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, g, k]) => `<a href="/de/lop-${g}?loai=${k}">${esc(k === "TNTHPT" ? "Thi thử tốt nghiệp" : KIND_SHORT[k] + " Toán " + g)}</a>`).join("");
  // kệ sách: đề mới nhất của các lớp khác nhau
  const shelf = []; const seen = new Set();
  for (const p of newest(all, all.length)) { if (!seen.has(p.g)) { seen.add(p.g); shelf.push(p); } if (shelf.length === 5) break; }
  const fmt = (n) => n.toLocaleString("vi-VN");
  const hero = `<section class="hx"><div class="w hx-in">
  <div class="hero-t">
    <p class="hx-k">Nhà sách Toán học trực tuyến của ${esc(BRAND.teacher.replace(/^Thầy /, "thầy "))}</p>
    <h1>Kho tri thức Toán học – khám phá, học tập và chinh phục.</h1>
    <p class="hx-s">Thư viện tài liệu Toán học dành cho học sinh và giáo viên, được tuyển chọn và hệ thống hoá khoa học.</p>
    <form class="sb xl" action="/thu-vien" method="get" role="search" data-suggest>${I.search}<label class="sr" for="heroq">Tìm tài liệu</label><input id="heroq" name="q" type="search" placeholder="Tìm theo tên trường, lớp, loại đề…" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list"><button class="b-pr" type="submit">Tìm kiếm</button></form>
    ${hot ? `<div class="hx-hot"><span>Tìm nhiều:</span>${hot}</div>` : ""}
    <div class="hx-a"><a class="b-pr bl" href="/thu-vien">Khám phá thư viện ${I.arrow}</a><a class="b-gh bl" href="/?dk=1" data-auth="dk">Đăng ký miễn phí</a></div>
    ${all.length ? `<ul class="hx-st"><li><b>${fmt(all.length)}</b><span>đề thi, đề kiểm tra</span></li><li><b>${fmt(nQ)}</b><span>câu hỏi có lời giải</span></li><li><b>${fmt(schools)}</b><span>trường ra đề</span></li></ul>` : ""}
  </div>
  ${shelf.length ? `<div class="shelf" aria-label="Tài liệu mới">${shelf.map((p, i) => `<a class="shelf-i s${i}" href="${paperPath(p)}" aria-label="${esc(paperInfo(p).seo)}">${cover(p)}</a>`).join("")}<span class="shelf-b" aria-hidden="true"></span></div>` : ""}
</div></section>`;
  const cats = `<section class="sec w">${secHead("Danh mục theo khối lớp", "Chọn lớp để xem toàn bộ đề kiểm tra, đề thi của khối đó.", ["/thu-vien", "Mở thư viện"])}
<ul class="cats">${GRADES.map((g) => `<li><a class="cat" href="/de/lop-${g}"><span class="cat-i" aria-hidden="true"><i>Toán</i>${g}</span><span class="cat-b"><b>Toán lớp ${g}</b><small>${esc(GRADE_DESC[g])}</small><em>${byG[g].length ? fmt(byG[g].length) + " đề" : "Đang cập nhật"} · ${g <= 9 ? "THCS" : "THPT"}</em></span></a></li>`).join("")}
${byK.TNTHPT.length ? `<li><a class="cat tn" href="/thu-vien?loai=TNTHPT"><span class="cat-i" aria-hidden="true"><i>Thi</i>TN</span><span class="cat-b"><b>Thi tốt nghiệp THPT</b><small>Đề thi thử theo cấu trúc mới</small><em>${fmt(byK.TNTHPT.length)} đề · THPT</em></span></a></li>` : ""}</ul></section>`;
  const colls = KIND_ORDER.filter((k) => byK[k].length >= 3 && k !== "KHAC").slice(0, 6);
  const coll = colls.length ? `<section class="sec w">${secHead("Bộ sưu tập nổi bật", "Các tuyển tập đề được nhóm theo kì kiểm tra.", null)}
<ul class="cols">${colls.map((k) => { const top = newest(byK[k], 3); return `<li><a class="col k-${k}" href="/thu-vien?loai=${k}"><span class="col-st" aria-hidden="true">${top.map((p) => cover(p)).join("")}</span><span class="col-b"><b>Tuyển tập ${esc(KIND[k][1].replace(/^Đề kiểm tra /, "đề ").replace(/^Đề /, "đề "))}</b><small>${esc(COLL_DESC[k])}</small><span class="col-f"><em>${fmt(byK[k].length)} đề · Toán ${[...new Set(byK[k].map((p) => p.g))].sort((a, b) => a - b).join(", ")}</em><span class="col-go">Khám phá ${I.arrow}</span></span></span></a></li>`; }).join("")}</ul></section>` : "";
  const fresh = all.length ? `<section class="sec w">${secHead("Tài liệu mới cập nhật", "Những đề vừa được thêm hoặc chỉnh sửa gần đây.", ["/thu-vien?sx=moi", "Xem tất cả"])}${bookGrid(newest(all, 10), "row5")}</section>` : "";
  const teacher = `<section class="tc" id="giao-vien"><div class="w tc-in">
  <div class="tc-t"><p class="hx-k">Góc giáo viên</p><h2>Công cụ dạy và kiểm tra cho thầy cô</h2><p>Tài khoản giáo viên dùng chung kho đề này để giao bài cho lớp, chấm điểm và theo dõi từng học sinh.</p>
  <div class="hx-a"><a class="b-gold bl" href="/giaovien.html">Giáo viên đăng nhập</a><a class="b-ol-l bl" href="tel:${BRAND.phone}">Xin tài khoản giáo viên</a></div></div>
  <ul class="tc-l">
    <li><b>Đề kiểm tra &amp; giao bài</b><span>Chọn đề trong kho hoặc soạn từ ngân hàng câu hỏi, giao cho cả lớp kèm hạn nộp.</span></li>
    <li><b>Chấm phiếu tô trắc nghiệm</b><span>Chụp phiếu trả lời, hệ thống đọc và chấm điểm, ghi vào sổ điểm.</span></li>
    <li><b>Chấm bài tự luận</b><span>Học sinh nộp ảnh bài làm, máy gợi ý điểm, thầy cô duyệt và nhận xét.</span></li>
    <li><b>Ngân hàng câu hỏi theo bài</b><span>Câu hỏi phân theo bài và mức độ nhận biết, thông hiểu, vận dụng, vận dụng cao.</span></li>
    <li><b>Bảng phụ trực tuyến</b><span>Mở bảng viết tay, học sinh xem và cùng làm ngay trên điện thoại.</span></li>
    <li><b>Theo dõi tiến độ</b><span>Biết em nào chưa làm bài, yếu chủ đề nào để giao bài luyện đúng chỗ.</span></li>
  </ul>
</div></section>`;
  return hero + cats + coll + fresh + teacher;
}
