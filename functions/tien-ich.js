// /tien-ich : trang tiện ích học Toán (máy tính khoa học và các tiện ích sẽ bổ sung sau)
import { siteOrigin, oldHost, html, breadcrumbLd, BRAND } from "./_lib.js";
import { page } from "./_ui.js";

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const body = `<section class="lh"><div class="w">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><span aria-current="page">Tiện ích</span></nav>
  <h1>Tiện ích học Toán</h1>
  <p>Các công cụ hỗ trợ học tập và tính toán cho học sinh Toán 6–12, dùng trực tiếp trên trình duyệt không cần cài đặt.</p>
</div></section>
<section class="w ut-wrap">
  <div class="ut-grid">
    <div class="ut-calc">
      <div id="khcMount" class="ut-mount" aria-live="polite"><p class="ut-loading">Đang tải máy tính khoa học…</p></div>
      <noscript><p class="ut-loading">Em hãy bật JavaScript để dùng máy tính khoa học trực tuyến nhé.</p></noscript>
    </div>
    <div class="ut-side">
      <div class="ut-card">
        <div class="ut-head"><h2>Máy tính khoa học</h2><span class="ut-tag">Đang dùng</span></div>
        <p>Giả lập máy tính cầm tay kiểu fx-580VN X với màn hình hiển thị tự nhiên (phân số, căn thức, tích phân) và trả kết quả chính xác.</p>
        <h3>6 chế độ tính (bấm phím <b>MENU</b>)</h3>
        <ul class="ut-list">
          <li><b>1. Tính toán:</b> phân số, căn, lượng giác, logarit, đạo hàm, tích phân, tổ hợp, <code>CALC</code> / <code>SOLVE</code>, đổi dạng <code>S⇔D</code>.</li>
          <li><b>2. Hệ phương trình:</b> giải hệ phương trình bậc nhất 2, 3, 4 ẩn.</li>
          <li><b>3. Phương trình bậc cao:</b> giải phương trình đa thức bậc 2, 3, 4.</li>
          <li><b>4. Bất phương trình:</b> giải bất phương trình đa thức bậc 2, 3, 4.</li>
          <li><b>5. Bảng giá trị:</b> lập bảng giá trị hàm số <code>f(x)</code>.</li>
          <li><b>6. Thống kê:</b> thống kê 1 biến và 2 biến (hồi quy tuyến tính).</li>
        </ul>
        <p class="ut-tip"><b>Mẹo trên máy tính:</b> Bấm vào thân máy tính rồi gõ trực tiếp số <code>0–9</code>, phép tính <code>+ - * / ^ ( )</code>, phím <code>Enter</code> để tính, <code>Backspace</code> để xoá và mũi tên để di chuyển con trỏ.</p>
      </div>
      <div class="ut-card ut-soon">
        <div class="ut-head"><h2>Các tiện ích khác</h2><span class="ut-tag soon">Sắp bổ sung</span></div>
        <p>Kiến Học Toán sẽ tiếp tục bổ sung thêm nhiều tiện ích học Toán mới tại trang này trong thời gian tới để hỗ trợ các em học và ôn thi thuận tiện hơn.</p>
      </div>
    </div>
  </div>
</section>`;
  const title = `Tiện ích học Toán – Máy tính khoa học trực tuyến | ${BRAND.name}`;
  const desc = `Trang tiện ích học Toán 6–12 của ${BRAND.name}: máy tính khoa học trực tuyến kiểu fx-580VN X và các công cụ hỗ trợ học tập sẽ tiếp tục được bổ sung.`;
  return html(page({
    title, desc, path: "/tien-ich", origin, body, active: "tools", calc: true,
    jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"]])],
  }), 200, 600);
}
