// Nội dung & schema SEO dùng chung cho /tien-ich và các trang công cụ /tien-ich/<tool>
import { html, breadcrumbLd, BRAND, esc } from "./_lib.js";
import { page, shareBar, I } from "./_ui.js";

export const TOOL_SLUGS = ["may-tinh-khoa-hoc", "bang-phu-ve-hinh", "tao-phieu-ren-chu"];
export const OLD_TOOL_REDIRECT = {
  "may-tinh": "/tien-ich/may-tinh-khoa-hoc",
  "bang-phu": "/tien-ich/bang-phu-ve-hinh",
  "luyen-chu": "/tien-ich/tao-phieu-ren-chu",
};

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

const IC_WRITE = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect x="8" y="6" width="28" height="36" rx="4.5" fill="#ffffff" stroke="#4527a0" stroke-width="2.2"/>
  <path d="M12 14h20M12 20h20M12 26h20M12 32h20" stroke="#d9cff9" stroke-width="1.2"/>
  <path d="M16 10v28M22 10v28M28 10v28" stroke="#ebe6fb" stroke-width="1"/>
  <path d="M16.5 29.5L21 16.5l4.2 13M18 25.5h5.8" fill="none" stroke="#2f1a73" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M31 24l8.5-8.5 3 3L34 27l-4.2 1.2L31 24z" fill="#ffd23f" stroke="#2f1a73" stroke-width="1.6" stroke-linejoin="round"/>
</svg>`;

const IC_GEOLAB = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect x="6" y="6" width="36" height="36" rx="8" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
  <polygon points="15,32 21,15 35,15 29,32" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M15 32L35 15M21 15L29 32" stroke="#7c3aed" stroke-width="1.5" stroke-dasharray="2.5 2"/>
  <circle cx="25" cy="23.5" r="2.3" fill="#f59e0b"/>
  <circle cx="15" cy="32" r="2.2" fill="#1d4ed8"/>
  <circle cx="21" cy="15" r="2.2" fill="#1d4ed8"/>
  <circle cx="35" cy="15" r="2.2" fill="#1d4ed8"/>
  <circle cx="29" cy="32" r="2.2" fill="#1d4ed8"/>
</svg>`;

const IC_MORE = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <rect x="8" y="8" width="13" height="13" rx="3.5" fill="#ebe6fb" stroke="#5b3fd0" stroke-width="1.8"/>
  <rect x="27" y="8" width="13" height="13" rx="3.5" fill="#fff5cc" stroke="#f4bd00" stroke-width="1.8"/>
  <rect x="8" y="27" width="13" height="13" rx="3.5" fill="#fff5cc" stroke="#f4bd00" stroke-width="1.8"/>
  <rect x="27" y="27" width="13" height="13" rx="3.5" fill="none" stroke="#8d87aa" stroke-width="1.8" stroke-dasharray="3 2.5"/>
  <path d="M33.5 30.5v6M30.5 33.5h6" stroke="#8d87aa" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

const IC_BACK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function faqSection(title, items) {
  return `<section class="w seo-faq" aria-label="${esc(title)}">
  <h2>${esc(title)}</h2>
  <div class="seo-faq-g">${items.map(([q, a]) => `<details class="seo-qa"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
</section>`;
}

function appLd(origin, path, name, desc, faqs) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name,
      description: desc,
      url: origin + path,
      applicationCategory: "EducationalApplication",
      operatingSystem: "All",
      inLanguage: "vi",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "VND" },
      provider: { "@type": "EducationalOrganization", name: BRAND.name, url: origin + "/" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map(([q, a]) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ];
}

export function hubView() {
  return `<section class="lh"><div class="w">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><span aria-current="page">Tiện ích</span></nav>
  <h1>Tiện ích học tập trực tuyến</h1>
  <p>Chọn công cụ em cần dùng trực tiếp trên trình duyệt — hoàn toàn miễn phí, không cần cài đặt.</p>
</div></section>
<section class="w ut-wrap">
  <ul class="ut-hub">
    <li><a class="ut-tile" href="/ai-geolab">
      <span class="ut-ic">${IC_GEOLAB}</span>
      <span class="ut-tb">
        <span class="ut-head"><b>AI-GeoLab – Khám phá Tứ giác</b><span class="ut-tag">Nghiên cứu · Có mật khẩu</span></span>
        <small>Phòng thí nghiệm hình học động có ràng buộc, Trợ lý AI gợi mở theo 5 mức Vygotsky, Nhật kí khám phá LaTeX, Rubric 8 tiêu chí và Dashboard nghiên cứu giáo dục.</small>
        <span class="ut-go">Vào phòng thí nghiệm ${I.arrow}</span>
      </span>
    </a></li>
    <li><a class="ut-tile" href="/tien-ich/may-tinh-khoa-hoc">
      <span class="ut-ic">${IC_CALC}</span>
      <span class="ut-tb">
        <span class="ut-head"><b>Máy tính khoa học</b><span class="ut-tag">Đang dùng</span></span>
        <small>Giả lập fx-580VN X hiển thị tự nhiên: phân số, căn thức, giải phương trình, hệ phương trình, tích phân, bảng giá trị và thống kê.</small>
        <span class="ut-go">Mở máy tính ${I.arrow}</span>
      </span>
    </a></li>
    <li><a class="ut-tile" href="/tien-ich/bang-phu-ve-hinh">
      <span class="ut-ic">${IC_BOARD}</span>
      <span class="ut-tb">
        <span class="ut-head"><b>Bảng phụ vẽ hình</b><span class="ut-tag">Chỉ vẽ hình</span></span>
        <small>Vẽ hình học phẳng 2D, hình học không gian 3D, đồ thị hàm số và viết tay trực tiếp — chạy độc lập trên máy, không kết nối lớp học.</small>
        <span class="ut-go">Mở bảng phụ ${I.arrow}</span>
      </span>
    </a></li>
    <li><a class="ut-tile" href="/tien-ich/tao-phieu-ren-chu">
      <span class="ut-ic">${IC_WRITE}</span>
      <span class="ut-tb">
        <span class="ut-head"><b>Tạo phiếu rèn chữ</b><span class="ut-tag">Tiểu học · PDF</span></span>
        <small>Tạo phiếu luyện chữ 4 ô ly chuẩn tiểu học cho 1 chữ cái, chữ số, cụm từ hoặc nhiều dòng với 4 kiểu chữ đứng/nghiêng, nét đều/thanh đậm — tải file PDF in ngay.</small>
        <span class="ut-go">Tạo phiếu ngay ${I.arrow}</span>
      </span>
    </a></li>
    <li><div class="ut-tile ut-soon">
      <span class="ut-ic soon">${IC_MORE}</span>
      <span class="ut-tb">
        <span class="ut-head"><b>Các tiện ích khác</b><span class="ut-tag soon">Sắp bổ sung</span></span>
        <small>Kiến Học Toán sẽ tiếp tục bổ sung thêm nhiều công cụ hỗ trợ học tập miễn phí tại đây trong thời gian tới.</small>
      </span>
    </div></li>
  </ul>
</section>`;
}

function calcView(faqs, fullUrl, title) {
  return `<section class="lh"><div class="w">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/tien-ich">Tiện ích</a><span aria-hidden="true">/</span><span aria-current="page">Máy tính khoa học</span></nav>
  <div class="ut-top">
    <div>
      <h1>Máy tính khoa học fx-580VN X online</h1>
      <p>Giả lập máy tính cầm tay kiểu fx-580VN X hiển thị tự nhiên, hỗ trợ 6 chế độ tính cho Toán 6–12 ngay trên trình duyệt.</p>
      ${shareBar(fullUrl, title, "Chia sẻ công cụ:")}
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
</section>${faqSection("Câu hỏi thường gặp về máy tính khoa học online", faqs)}`;
}

function boardView(faqs, fullUrl, title) {
  return `<section class="lh"><div class="w">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/tien-ich">Tiện ích</a><span aria-hidden="true">/</span><span aria-current="page">Bảng phụ vẽ hình</span></nav>
  <div class="ut-top">
    <div>
      <h1>Bảng phụ vẽ hình học 2D &amp; 3D online</h1>
      <p>Vẽ hình học phẳng 2D, hình học không gian 3D, đồ thị hàm số và viết tay trực tiếp — chạy độc lập trên máy, hoàn toàn miễn phí.</p>
      ${shareBar(fullUrl, title, "Chia sẻ công cụ:")}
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
</section>${faqSection("Câu hỏi thường gặp về bảng phụ vẽ hình học", faqs)}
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

function writeView(faqs, fullUrl, title) {
  const UPPER = ["A","Ă","Â","B","C","D","Đ","E","Ê","G","H","I","K","L","M","N","O","Ô","Ơ","P","Q","R","S","T","U","Ư","V","X","Y"];
  const LOWER = ["a","ă","â","b","c","d","đ","e","ê","g","h","i","k","l","m","n","o","ô","ơ","p","q","r","s","t","u","ư","v","x","y"];
  const DIGITS = ["0","1","2","3","4","5","6","7","8","9"];
  const quickPhrases = [
    ["Bảng chữ hoa chuẩn", "A M N B P R\\nD Đ C G L S\\nE I K H V T"],
    ["Em yêu trường em", "Em yêu trường em"],
    ["Chăm ngoan học giỏi", "Chăm ngoan học giỏi"],
    ["Con mèo nhỏ", "con mèo nhỏ"],
    ["Bộ 7 từ lớp 1", "con cá\\nquả cam\\nđi học\\nbông hoa\\nngôi sao\\nquyển vở\\nbàn học"]
  ];
  const icPrint = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V4h12v5M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v6H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `<section class="lw-top"><div class="w lw-top-in">
  <div class="lw-top-l">
    <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/tien-ich">Tiện ích</a><span aria-hidden="true">/</span><span aria-current="page">Tạo phiếu rèn chữ</span></nav>
    <h1>Tạo phiếu rèn chữ Tiểu học 4 ô ly (tải PDF)</h1>
  </div>
  <div class="lw-top-r">
    <a class="b-gh sm" href="/tien-ich">${IC_BACK}<span>Tất cả tiện ích</span></a>
    <button type="button" class="b-gh sm" data-lw-print>${icPrint}<span>In phiếu</span></button>
    <button type="button" class="b-gold sm" data-lw-dl>${I.dl}<span>Tải file PDF</span></button>
  </div>
</div></section>
<section class="w lw-shell">
  <div class="lw-grid" id="lwApp">
    <form class="lw-panel" id="lwForm" onsubmit="return false">

      <div class="lw-card">
        <div class="lw-step"><span class="lw-num">1</span><div><b>Chọn nội dung rèn viết</b><small>Rèn 1 chữ cái/số hoặc cả cụm từ, câu ngắn</small></div></div>
        <div class="lw-tabs" role="tablist" aria-label="Chế độ luyện chữ">
          <button type="button" class="lw-tab on" role="tab" aria-selected="true" data-lw-mode="char">1 chữ cái / số</button>
          <button type="button" class="lw-tab" role="tab" aria-selected="false" data-lw-mode="phrase">Cụm từ / nhiều dòng</button>
        </div>

        <div class="lw-sec" id="lwCharBox">
          <div class="lw-input-row">
            <input class="lw-in lw-in-big" id="lwCharInput" type="text" value="A" maxlength="8" aria-label="Nhập chữ cái, chữ số hoặc vần cần rèn" placeholder="A" autocomplete="off">
            <div class="lw-input-hint">Gõ bất kỳ chữ cái, chữ số hoặc vần ghép (VD: <b>A</b>, <b>ă</b>, <b>ch</b>, <b>tr</b>, <b>5</b>) hoặc bấm chọn nhanh bên dưới.</div>
          </div>
          <div class="lw-alpha-tabs" role="tablist" aria-label="Nhóm chữ mẫu">
            <button type="button" class="lw-atab on" data-lw-group="upper">Chữ hoa (A–Y)</button>
            <button type="button" class="lw-atab" data-lw-group="lower">Chữ thường (a–y)</button>
            <button type="button" class="lw-atab" data-lw-group="digits">Chữ số (0–9)</button>
          </div>
          <div class="lw-chips" data-lw-bank="upper">${UPPER.map((ch) => `<button type="button" class="lw-chip${ch === "A" ? " on" : ""}" data-lw-char="${ch}">${ch}</button>`).join("")}</div>
          <div class="lw-chips" data-lw-bank="lower" hidden>${LOWER.map((ch) => `<button type="button" class="lw-chip" data-lw-char="${ch}">${ch}</button>`).join("")}</div>
          <div class="lw-chips" data-lw-bank="digits" hidden>${DIGITS.map((ch) => `<button type="button" class="lw-chip" data-lw-char="${ch}">${ch}</button>`).join("")}</div>
        </div>

        <div class="lw-sec" id="lwPhraseBox" hidden>
          <textarea class="lw-ta" id="lwPhraseInput" rows="3" aria-label="Nhập cụm từ hoặc nhiều dòng" placeholder="Nhập cụm từ cần rèn, nhấn Enter nếu muốn viết nhiều dòng…">Em yêu trường em</textarea>
          <div class="lw-sub-lb">Mẫu gợi ý nhanh:</div>
          <div class="lw-chips">
            ${quickPhrases.map(([label, val]) => `<button type="button" class="lw-chip lw-chip-t" data-lw-phrase="${val}">${label}</button>`).join("")}
          </div>
          <div class="lw-sub-lb" style="margin-top:12px">Cách sắp xếp dòng:</div>
          <div class="lw-seg lw-seg-3" role="group" aria-label="Cách sắp xếp dòng">
            <button type="button" class="lw-sg on" data-lw-set="phraseLayout" data-lw-val="fill">Lặp kín phiếu</button>
            <button type="button" class="lw-sg" data-lw-set="phraseLayout" data-lw-val="pair">1 mẫu + 1 tô</button>
            <button type="button" class="lw-sg" data-lw-set="phraseLayout" data-lw-val="once">Mỗi dòng 1 từ</button>
          </div>
        </div>
      </div>

      <div class="lw-card">
        <div class="lw-step"><span class="lw-num">2</span><div><b>Tuỳ chỉnh kiểu phiếu 4 ô ly</b><small>Bấm chọn trực tiếp — phiếu cập nhật tức thì</small></div></div>

        <div class="lw-grp">
          <span class="lw-lb">Kiểu chữ luyện viết</span>
          <div class="lw-seg lw-seg-2">
            <button type="button" class="lw-sg lw-st-btn on" data-lw-set="fontStyle" data-lw-val="stand-cal"><span class="lw-st-ex lw-st-sc">A</span><span><b>Chữ đứng</b><small>Nét thanh đậm (chuẩn)</small></span></button>
            <button type="button" class="lw-sg lw-st-btn" data-lw-set="fontStyle" data-lw-val="slant-cal"><span class="lw-st-ex lw-st-lc">A</span><span><b>Chữ nghiêng</b><small>Nét thanh đậm (15°)</small></span></button>
            <button type="button" class="lw-sg lw-st-btn" data-lw-set="fontStyle" data-lw-val="stand-even"><span class="lw-st-ex lw-st-se">A</span><span><b>Chữ đứng</b><small>Nét đều</small></span></button>
            <button type="button" class="lw-sg lw-st-btn" data-lw-set="fontStyle" data-lw-val="slant-even"><span class="lw-st-ex lw-st-le">A</span><span><b>Chữ nghiêng</b><small>Nét đều (15°)</small></span></button>
          </div>
        </div>

        <div class="lw-grp">
          <span class="lw-lb">Cỡ chữ ô ly</span>
          <div class="lw-seg lw-seg-2">
            <button type="button" class="lw-sg on" data-lw-set="size" data-lw-val="medium"><b>Cỡ vừa · Lớp 1</b><small>Chữ thường 2 ly, hoa 5 ly</small></button>
            <button type="button" class="lw-sg" data-lw-set="size" data-lw-val="small"><b>Cỡ nhỏ · Lớp 2–5</b><small>Chữ thường 1 ly, hoa 2,5 ly</small></button>
          </div>
        </div>

        <div class="lw-grp">
          <span class="lw-lb">Kiểu nét tô mờ</span>
          <div class="lw-seg lw-seg-2">
            <button type="button" class="lw-sg on" data-lw-set="traceStyle" data-lw-val="solid"><span class="lw-ex lw-ex-solid">A</span><span>Nét liền mờ</span></button>
            <button type="button" class="lw-sg" data-lw-set="traceStyle" data-lw-val="dotted"><span class="lw-ex lw-ex-dot">A</span><span>Nét chấm đứt</span></button>
          </div>
        </div>

        <div class="lw-grp" id="lwColsGrp">
          <span class="lw-lb">Số chữ trên mỗi dòng</span>
          <div class="lw-seg lw-seg-3">
            <button type="button" class="lw-sg" data-lw-set="cols" data-lw-val="4">4 chữ / dòng</button>
            <button type="button" class="lw-sg on" data-lw-set="cols" data-lw-val="5">5 chữ (chuẩn)</button>
            <button type="button" class="lw-sg" data-lw-set="cols" data-lw-val="6">6 chữ / dòng</button>
          </div>
        </div>

        <div class="lw-grp">
          <span class="lw-lb">Màu ô ly &amp; viền trang trí</span>
          <div class="lw-split">
            <div class="lw-seg lw-seg-2">
              <button type="button" class="lw-sg on" data-lw-set="gridColor" data-lw-val="gray"><i class="lw-dot lw-dot-g"></i><span>Ô ly xám</span></button>
              <button type="button" class="lw-sg" data-lw-set="gridColor" data-lw-val="blue"><i class="lw-dot lw-dot-b"></i><span>Ô ly xanh</span></button>
            </div>
            <div class="lw-seg lw-seg-3">
              <button type="button" class="lw-sg on" data-lw-set="border" data-lw-val="stars">★ Sao</button>
              <button type="button" class="lw-sg" data-lw-set="border" data-lw-val="double">▣ Khung</button>
              <button type="button" class="lw-sg" data-lw-set="border" data-lw-val="none">Không</button>
            </div>
          </div>
        </div>

        <details class="lw-adv">
          <summary>Tuỳ chỉnh thêm (tiêu đề, dòng trống tự viết…)</summary>
          <div class="lw-adv-b">
            <div class="lw-grp">
              <label class="lw-lb" for="lwTitle">Tiêu đề đầu phiếu</label>
              <input class="lw-in" id="lwTitle" type="text" value="Phiếu Luyện Chữ" maxlength="60" placeholder="Phiếu Luyện Chữ">
            </div>
            <div class="lw-grp">
              <span class="lw-lb">Số dòng ô ly trống cuối phiếu để bé tự viết</span>
              <div class="lw-seg lw-seg-4">
                <button type="button" class="lw-sg on" data-lw-set="blankRows" data-lw-val="0">0 dòng</button>
                <button type="button" class="lw-sg" data-lw-set="blankRows" data-lw-val="1">1 dòng</button>
                <button type="button" class="lw-sg" data-lw-set="blankRows" data-lw-val="2">2 dòng</button>
                <button type="button" class="lw-sg" data-lw-set="blankRows" data-lw-val="3">3 dòng</button>
              </div>
            </div>
            <div class="lw-checks">
              <label class="lw-chk"><input type="checkbox" id="lwShowStudent" checked><span>Hiện dòng Họ tên &amp; Lớp đầu phiếu</span></label>
              <label class="lw-chk"><input type="checkbox" id="lwSampleFirst" checked><span>Chữ / dòng đầu in đậm mẫu, phần sau tô mờ</span></label>
            </div>
          </div>
        </details>
      </div>

      <div class="lw-cta-card">
        <button type="button" class="b-gold bl lw-dl-btn" data-lw-dl>${I.dl}<span>Tải file PDF khổ A4</span></button>
        <button type="button" class="b-gh bl" data-lw-print>${icPrint}<span>In ngay</span></button>
      </div>
    </form>

    <div class="lw-stage">
      <div class="lw-bar">
        <div class="lw-bar-meta">
          <span class="lw-badge">A4 · 200 DPI</span>
          <span class="lw-bar-t" id="lwSummary">1 trang · Chữ đứng nét thanh đậm · Cỡ vừa (Lớp 1) · 5 chữ/dòng</span>
        </div>
        <div class="lw-pager" id="lwPager" hidden>
          <button type="button" class="b-gh sm" id="lwPrevPage" aria-label="Trang trước">‹</button>
          <span id="lwPageInfo">Trang 1 / 1</span>
          <button type="button" class="b-gh sm" id="lwNextPage" aria-label="Trang sau">›</button>
        </div>
      </div>
      <div class="lw-paper-wrap">
        <canvas id="lwCanvas" class="lw-canvas" width="1654" height="2339" aria-label="Bản xem trước phiếu luyện chữ A4"></canvas>
      </div>
      ${shareBar(fullUrl, title, "Chia sẻ công cụ tạo phiếu rèn chữ:")}
    </div>
  </div>
</section>${faqSection("Hướng dẫn & Câu hỏi thường gặp khi tạo phiếu luyện chữ", faqs)}`;
}

export function renderToolPage(slug, origin) {
  if (slug === "may-tinh-khoa-hoc") {
    const path = "/tien-ich/may-tinh-khoa-hoc";
    const title = `Máy tính khoa học fx-580VN X online miễn phí – Giải phương trình, tích phân | ${BRAND.name}`;
    const desc = `Máy tính khoa học trực tuyến kiểu fx-580VN X miễn phí trên ${BRAND.name}: hiển thị tự nhiên phân số, căn thức, giải phương trình, hệ phương trình, bất phương trình, đạo hàm, tích phân và thống kê cho Toán 6–12.`;
    const faqs = [
      ["Máy tính khoa học online này có miễn phí và cần cài đặt không?", "Hoàn toàn miễn phí và chạy trực tiếp trên trình duyệt máy tính hoặc điện thoại, không cần tải ứng dụng hay đăng nhập."],
      ["Máy tính hỗ trợ những chế độ tính Toán nào?", "Hỗ trợ đầy đủ 6 chế độ: Tính toán tự nhiên (phân số, căn, lượng giác, logarit, tích phân, đạo hàm, CALC/SOLVE), giải hệ phương trình 2–4 ẩn, phương trình bậc 2–4, bất phương trình, bảng giá trị f(x) và thống kê."],
      ["Có thể bấm bằng bàn phím máy tính không?", "Có. Em bấm vào thân máy tính rồi gõ trực tiếp số 0–9, dấu phép tính (+ - * / ^), phím Enter để xem kết quả và Backspace để xoá."]
    ];
    return html(page({
      title, desc, path, origin, image: "/assets/about-ecosystem.jpg", body: calcView(faqs, origin + path, title), active: "tools", calc: true,
      jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"], ["Máy tính khoa học", path]]), ...appLd(origin, path, "Máy tính khoa học fx-580VN X online", desc, faqs)],
    }), 200, 600);
  }
  if (slug === "bang-phu-ve-hinh") {
    const path = "/tien-ich/bang-phu-ve-hinh";
    const title = `Bảng phụ vẽ hình học 2D, 3D và đồ thị hàm số online miễn phí | ${BRAND.name}`;
    const desc = `Bảng phụ vẽ hình học phẳng 2D, hình không gian 3D, đồ thị hàm số và viết tay trực tuyến miễn phí trên ${BRAND.name}. Chạy độc lập ngay trên trình duyệt, phù hợp dạy học và tự học Toán.`;
    const faqs = [
      ["Bảng phụ vẽ hình này vẽ được những loại hình nào?", "Hỗ trợ vẽ nhanh tam giác, đường tròn, tứ giác, hệ trục toạ độ, đồ thị hàm số, khối chóp, lăng trụ 3D và viết tay chú thích trực tiếp bằng chuột hoặc bút cảm ứng."],
      ["Bảng phụ có dùng được ở chế độ toàn màn hình để giảng dạy không?", "Có. Thầy cô bấm nút Toàn màn hình hoặc Mở tab mới ở góc trên bên phải để phóng to toàn màn hình khi chiếu lên lớp hoặc dạy trực tuyến."],
      ["Dữ liệu vẽ trên bảng phụ có bị chia sẻ ra ngoài không?", "Không. Bảng phụ trong mục Tiện ích chạy độc lập trên trình duyệt của người dùng, không kết nối phòng học chung."]
    ];
    return html(page({
      title, desc, path, origin, image: "/assets/about-ecosystem.jpg", body: boardView(faqs, origin + path, title), active: "tools",
      jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"], ["Bảng phụ vẽ hình", path]]), ...appLd(origin, path, "Bảng phụ vẽ hình học 2D & 3D online", desc, faqs)],
    }), 200, 600);
  }
  if (slug === "tao-phieu-ren-chu") {
    const path = "/tien-ich/tao-phieu-ren-chu";
    const title = `Tạo phiếu rèn chữ Tiểu học 4 ô ly online miễn phí (tải PDF) | ${BRAND.name}`;
    const desc = `Công cụ tạo phiếu luyện chữ đẹp 4 ô ly chuẩn tiểu học miễn phí trên ${BRAND.name}: rèn 1 chữ cái, chữ số hoặc cụm từ nhiều dòng, đủ 4 kiểu chữ đứng/nghiêng, nét đều/nét thanh đậm, nét chấm đứt, tải file PDF khổ A4 in ngay.`;
    const faqs = [
      ["Phiếu rèn chữ có đúng tỉ lệ 4 ô ly chuẩn Tiểu học không?", "Có. Lưới 4 ô ly được căn chuẩn theo mẫu chữ Tiểu học Việt Nam: cỡ vừa (Lớp 1) có thân chữ thường cao 2 ly, chữ hoa cao 5 ly, nét khuyết dưới 3 ly; cỡ nhỏ (Lớp 2–5) có chữ thường 1 ly, chữ hoa 2,5 ly."],
      ["Có những kiểu chữ luyện viết nào?", "Công cụ hỗ trợ đủ 4 kiểu chữ phổ biến: Chữ đứng nét đều, Chữ nghiêng nét đều (15°), Chữ đứng nét thanh đậm và Chữ nghiêng nét thanh đậm; kèm tuỳ chọn nét liền xám mờ hoặc nét chấm đứt để bé tô."],
      ["Tôi có thể rèn cả cụm từ hoặc nhiều từ khác nhau trên cùng 1 phiếu không?", "Được. Thầy cô và phụ huynh chỉ cần chuyển sang tab Cụm từ / nhiều dòng, nhập câu ngắn hoặc danh sách nhiều từ (mỗi dòng 1 từ), hệ thống tự căn ô ly và chia nhiều trang A4 khi cần để tải 1 file PDF duy nhất."]
    ];
    return html(page({
      title, desc, path, origin, image: "/assets/about-ecosystem.jpg", body: writeView(faqs, origin + path, title), active: "tools", luyenChu: true,
      jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"], ["Tạo phiếu rèn chữ", path]]), ...appLd(origin, path, "Tạo phiếu rèn chữ Tiểu học 4 ô ly PDF", desc, faqs)],
    }), 200, 600);
  }
  return null;
}
