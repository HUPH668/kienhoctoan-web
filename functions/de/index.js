// /de -> kho đề thi theo lớp
import { siteOrigin, oldHost, rpc, page, html, esc, breadcrumbLd, KIND, KIND_ORDER, GRADES, BRAND } from "../_lib.js";

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  let st = [];
  try { st = await rpc(context, "pub_paper_stats", {}); } catch (e) { st = []; }
  const tot = st.reduce((s, x) => s + x.n, 0);
  const card = (g) => {
    const rows = st.filter((x) => x.g === g), n = rows.reduce((s, x) => s + x.n, 0);
    const kinds = KIND_ORDER.map((k) => rows.find((x) => x.kind === k)).filter(Boolean);
    return `<li class="gcard${n ? "" : " empty"}"><a href="/de/lop-${g}"><span class="gn">${g}</span><b>Đề thi Toán ${g}</b>
      <span class="gm">${n ? n + " đề" : "Đang cập nhật"}</span>
      ${kinds.length ? `<span class="gk">${kinds.map((x) => esc(KIND[x.kind][0]) + " " + x.n).join(" · ")}</span>` : ""}</a></li>`;
  };
  const body = `
<section class="pub-hero sm"><div class="pub-wrap">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span>›</span><span aria-current="page">Kho đề thi</span></nav>
  <h1>Kho đề thi Toán 6–12 có đáp án</h1>
  <p class="lead">${tot ? tot + " đề" : "Các đề"} kiểm tra giữa kì, cuối kì, thi thử tốt nghiệp THPT của nhiều trường. Xem đề miễn phí, thi thử trực tuyến và chấm điểm ngay.</p>
</div></section>
<section class="pub-wrap"><ul class="gcards">${GRADES.map(card).join("")}</ul></section>
<section class="pub-wrap pub-how"><h2>Cách ôn với kho đề</h2><ol class="steps">
  <li><b>Chọn đề</b><span>Theo lớp, theo kì, theo trường em muốn luyện.</span></li>
  <li><b>Thi thử có giờ</b><span>Làm như thi thật, nộp bài là có điểm ngay.</span></li>
  <li><b>Xem lời giải</b><span>Biết câu sai, xem lời giải chi tiết từng câu.</span></li>
  <li><b>Luyện phần yếu</b><span>Hệ thống gợi ý bài luyện thêm đúng chỗ em hổng.</span></li></ol></section>`;
  const desc = `Kho đề thi Toán lớp 6, 7, 8, 9, 10, 11, 12 có đáp án và lời giải: đề giữa kì, cuối kì, thi thử tốt nghiệp THPT. Thi thử trực tuyến miễn phí tại ${BRAND.name}.`;
  return html(page({ title: `Kho đề thi Toán 6–12 có đáp án, lời giải | ${BRAND.name}`, desc, path: "/de", origin, body,
    jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Kho đề thi", "/de"]])] }));
}
