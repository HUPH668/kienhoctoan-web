// /tien-ich : danh mục tiện ích dạng thẻ biểu tượng; chọn tiện ích nào mở trang tiện ích đó
import { siteOrigin, oldHost, html, breadcrumbLd, BRAND } from "./_lib.js";
import { page, I } from "./_ui.js";

const IC_CALC = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect x="9" y="5" width="30" height="38" rx="6" fill="#4527a0"/>
  <rect x="14" y="10" width="20" height="9" rx="2.5" fill="#d5dec8"/>
  <path d="M17 15.5h5M28 13.5v4M26 15.5h4" stroke="#2f1a73" stroke-width="1.6" stroke-linecap="round"/>
  <rect x="14" y="23" width="5" height="4" rx="1.2" fill="#ebe6fb"/>
  <rect x="21.5" y="23" width="5" height="4" rx="1.2" fill="#ebe6fb"/>
  <rect x="29" y="23" width="5" height="4" rx="1.2" fill="#ffd23f"/>
  <rect x="14" y="29.5" width="5" height="4" rx="1.2" fill="#ebe6fb"/>
  <rect x="21.5" y="29.5" width="5" height="4" rx="1.2" fill="#ebe6fb"/>
  <rect x="29" y="29.5" width="5" height="10.5" rx="1.2" fill="#6a4be0"/>
  <rect x="14" y="36" width="12.5" height="4" rx="1.2" fill="#ebe6fb"/>
</svg>`;

const IC_BOARD = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect x="5" y="8" width="38" height="28" rx="5" fill="#4527a0"/>
  <rect x="8.5" y="11.5" width="31" height="21" rx="2.5" fill="#FFFFFF"/>
  <path d="M14 28L23 15.5L31.5 28Z" fill="#ebe6fb" stroke="#5b3fd0" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="31.5" cy="19.5" r="4.5" fill="none" stroke="#f4bd00" stroke-width="2.2"/>
  <circle cx="23" cy="15.5" r="2" fill="#2f1a73"/>
  <circle cx="14" cy="28" r="2" fill="#2f1a73"/>
  <circle cx="31.5" cy="28" r="2" fill="#2f1a73"/>
  <path d="M18 39h12M24 36v3" stroke="#4527a0" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;

const IC_MORE = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect x="8" y="8" width="13" height="13" rx="3.5" fill="#ebe6fb" stroke="#5b3fd0" stroke-width="1.8"/>
  <rect x="27" y="8" width="13" height="13" rx="3.5" fill="#fff5cc" stroke="#f4bd00" stroke-width="1.8"/>
  <rect x="8" y="27" width="13" height="13" rx="3.5" fill="#fff5cc" stroke="#f4bd00" stroke-width="1.8"/>
  <rect x="27" y="27" width="13" height="13" rx="3.5" fill="none" stroke="#8d87aa" stroke-width="1.8" stroke-dasharray="3 2.5"/>
  <path d="M33.5 30.5v6M30.5 33.5h6" stroke="#8d87aa" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

const IC_BACK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function hubView() {
  return `<section class="lh"><div class="w">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><span aria-current="page">Tiện ích</span></nav>
  <h1>Tiện ích học Toán</h1>
  <p>Chọn công cụ em cần dùng trực tiếp trên trình duyệt — hoàn toàn miễn phí, không cần cài đặt.</p>
</div></section>
<section class="w ut-wrap">
  <ul class="ut-hub">
    <li><a class="ut-tile" href="/tien-ich?cong-cu=may-tinh">
      <span class="ut-ic">${IC_CALC}</span>
      <span class="ut-tb">
        <span class="ut-head"><b>Máy tính khoa học</b><span class="ut-tag">Đang dùng</span></span>
        <small>Giả lập fx-580VN X hiển thị tự nhiên: phân số, căn thức, giải phương trình, hệ phương trình, tích phân, bảng giá trị và thống kê.</small>
        <span class="ut-go">Mở máy tính ${I.arrow}</span>
      </span>
    </a></li>
    <li><a class="ut-tile" href="/tien-ich?cong-cu=bang-phu">
      <span class="ut-ic">${IC_BOARD}</span>
      <span class="ut-tb">
        <span class="ut-head"><b>Bảng phụ vẽ hình</b><span class="ut-tag">Chỉ vẽ hình</span></span>
        <small>Vẽ hình học phẳng 2D, hình học không gian 3D, đồ thị hàm số và viết tay trực tiếp — chạy độc lập trên máy, không kết nối lớp học.</small>
        <span class="ut-go">Mở bảng phụ ${I.arrow}</span>
      </span>
    </a></li>
    <li><div class="ut-tile ut-soon">
      <span class="ut-ic soon">${IC_MORE}</span>
      <span class="ut-tb">
        <span class="ut-head"><b>Các tiện ích khác</b><span class="ut-tag soon">Sắp bổ sung</span></span>
        <small>Kiến Học Toán sẽ tiếp tục bổ sung thêm nhiều công cụ hỗ trợ học và luyện Toán 6–12 tại đây trong thời gian tới.</small>
      </span>
    </div></li>
  </ul>
</section>`;
}

function calcView() {
  return `<section class="lh"><div class="w">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/tien-ich">Tiện ích</a><span aria-hidden="true">/</span><span aria-current="page">Máy tính khoa học</span></nav>
  <div class="ut-top">
    <div>
      <h1>Máy tính khoa học</h1>
      <p>Giả lập máy tính cầm tay kiểu fx-580VN X hiển thị tự nhiên, hỗ trợ 6 chế độ tính cho Toán 6–12.</p>
    </div>
    <div class="ut-bact"><a class="b-gh sm" href="/tien-ich">${IC_BACK}<span>Tất cả tiện ích</span></a></div>
  </div>
</div></section>
<section class="w ut-wrap">
  <div class="ut-grid">
    <div class="ut-calc">
      <div id="khcMount" class="ut-mount" aria-live="polite"><p class="ut-loading">Đang tải máy tính khoa học…</p></div>
      <noscript><p class="ut-loading">Em hãy bật JavaScript để dùng máy tính khoa học trực tuyến nhé.</p></noscript>
    </div>
    <div class="ut-side">
      <div class="ut-card">
        <div class="ut-head"><h2>Hướng dẫn nhanh</h2><span class="ut-tag">6 chế độ</span></div>
        <p>Bấm phím <b>MENU</b> trên máy tính để chuyển giữa 6 chế độ:</p>
        <ul class="ut-list" style="margin-top:10px">
          <li><b>1. Tính toán:</b> phân số, căn, lượng giác, logarit, đạo hàm, tích phân, tổ hợp, <code>CALC</code> / <code>SOLVE</code>, đổi dạng <code>S⇔D</code>.</li>
          <li><b>2. Hệ phương trình:</b> giải hệ phương trình bậc nhất 2, 3, 4 ẩn.</li>
          <li><b>3. Phương trình bậc cao:</b> giải phương trình đa thức bậc 2, 3, 4.</li>
          <li><b>4. Bất phương trình:</b> giải bất phương trình đa thức bậc 2, 3, 4.</li>
          <li><b>5. Bảng giá trị:</b> lập bảng giá trị hàm số <code>f(x)</code>.</li>
          <li><b>6. Thống kê:</b> thống kê 1 biến và 2 biến (hồi quy tuyến tính).</li>
        </ul>
        <p class="ut-tip"><b>Mẹo trên máy tính:</b> Bấm vào thân máy tính rồi gõ trực tiếp số <code>0–9</code>, phép tính <code>+ - * / ^ ( )</code>, phím <code>Enter</code> để tính, <code>Backspace</code> để xoá và mũi tên để di chuyển con trỏ.</p>
      </div>
    </div>
  </div>
</section>`;
}

function boardView() {
  return `<section class="lh"><div class="w">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/tien-ich">Tiện ích</a><span aria-hidden="true">/</span><span aria-current="page">Bảng phụ vẽ hình</span></nav>
  <div class="ut-top">
    <div>
      <h1>Bảng phụ vẽ hình</h1>
      <p>Vẽ hình học phẳng 2D, hình học không gian 3D, đồ thị hàm số và viết tay — chạy độc lập trên máy, không có tính năng học sinh cùng vẽ.</p>
    </div>
    <div class="ut-bact">
      <a class="b-gh sm" href="/tien-ich">${IC_BACK}<span>Tất cả tiện ích</span></a>
      <button type="button" class="b-gh sm" id="utFsBtn">Toàn màn hình</button>
      <a class="b-pr sm" href="/bangphu.html?solo=1" target="_blank" rel="noopener">Mở tab mới</a>
    </div>
  </div>
</div></section>
<section class="w ut-wrap ut-wrap-wide">
  <div class="ut-board" id="utBoardBox">
    <iframe id="utBoardFrame" title="Bảng phụ vẽ hình" src="/bangphu.html?solo=1" allow="fullscreen; clipboard-read; clipboard-write" allowfullscreen></iframe>
  </div>
</section>
<script>
(function(){
  var box=document.getElementById("utBoardBox"), fsBtn=document.getElementById("utFsBtn");
  if(!fsBtn||!box) return;
  fsBtn.addEventListener("click",function(){
    var fe=document.fullscreenElement||document.webkitFullscreenElement;
    if(fe){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return;}
    var rq=box.requestFullscreen||box.webkitRequestFullscreen;
    if(rq) try{rq.call(box);}catch(e){}
  });
  document.addEventListener("fullscreenchange",function(){
    fsBtn.textContent=(document.fullscreenElement===box)?"Thoát toàn màn hình":"Toàn màn hình";
  });
})();
</script>`;
}

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const url = new URL(context.request.url);
  const tool = url.searchParams.get("cong-cu") || "";
  if (tool === "may-tinh") {
    return html(page({
      title: `Máy tính khoa học trực tuyến – Tiện ích | ${BRAND.name}`,
      desc: `Máy tính khoa học trực tuyến kiểu fx-580VN X trên ${BRAND.name}: hiển thị phân số, căn thức, giải phương trình, tích phân, bảng giá trị và thống kê.`,
      path: "/tien-ich?cong-cu=may-tinh", origin, body: calcView(), active: "tools", calc: true,
      jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"], ["Máy tính khoa học", "/tien-ich?cong-cu=may-tinh"]])],
    }), 200, 600);
  }
  if (tool === "bang-phu") {
    return html(page({
      title: `Bảng phụ vẽ hình trực tuyến (2D & 3D) – Tiện ích | ${BRAND.name}`,
      desc: `Bảng phụ vẽ hình học 2D, 3D, đồ thị hàm số và viết tay trực tuyến trên ${BRAND.name}, chạy độc lập trên trình duyệt.`,
      path: "/tien-ich?cong-cu=bang-phu", origin, body: boardView(), active: "tools", calc: false,
      jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"], ["Bảng phụ vẽ hình", "/tien-ich?cong-cu=bang-phu"]])],
    }), 200, 600);
  }
  return html(page({
    title: `Tiện ích học Toán – Máy tính khoa học & Bảng phụ vẽ hình | ${BRAND.name}`,
    desc: `Danh mục tiện ích học Toán 6–12 miễn phí của ${BRAND.name}: máy tính khoa học trực tuyến kiểu fx-580VN X và bảng phụ vẽ hình 2D, 3D độc lập.`,
    path: "/tien-ich", origin, body: hubView(), active: "tools", calc: false,
    jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"]])],
  }), 200, 600);
}
