// /gioi-thieu : Trang giới thiệu Kiến Học Toán – Nhà sách Toán học trực tuyến (có hình minh hoạ & số liệu thật)
import { siteOrigin, oldHost, allPapers, html, breadcrumbLd, BRAND, esc } from "./_lib.js";
import { page, I } from "./_ui.js";

const IC_BOOK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 7h8M8 11h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const IC_CHECK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3L20 6M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const IC_TOOL = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="4" width="7" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="4" y="13" width="7" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="13" width="7" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
const IC_SPARK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2 5.4L19.5 10.5 14 12.6 12 18l-2-5.4-5.5-2.1L10 8.4 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
const IC_PHONE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const ILLUS_TEACHER = `<svg viewBox="0 0 260 190" aria-hidden="true">
  <defs>
    <linearGradient id="abBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3efff"/><stop offset="100%" stop-color="#e8e2fb"/></linearGradient>
    <linearGradient id="abBd" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4527a0"/><stop offset="100%" stop-color="#2f1a73"/></linearGradient>
  </defs>
  <rect width="260" height="190" rx="18" fill="url(#abBg)"/>
  <circle cx="222" cy="34" r="22" fill="#ffd23f" opacity=".28"/>
  <circle cx="34" cy="156" r="26" fill="#5b3fd0" opacity=".12"/>
  <rect x="26" y="24" width="166" height="104" rx="12" fill="url(#abBd)"/>
  <rect x="34" y="32" width="150" height="88" rx="7" fill="#1e1548"/>
  <path d="M46 96H172M96 42V112" stroke="rgba(255,255,255,.22)" stroke-width="1.4"/>
  <path d="M56 102Q96 28 148 92" fill="none" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>
  <polygon points="122,74 136,48 166,48 152,74" fill="rgba(96,165,250,.28)" stroke="#60a5fa" stroke-width="2.2" stroke-linejoin="round"/>
  <line x1="122" y1="74" x2="166" y2="48" stroke="#ffd23f" stroke-width="1.3" stroke-dasharray="3 2"/>
  <circle cx="96" cy="96" r="3" fill="#ffd23f"/>
  <rect x="64" y="138" width="90" height="8" rx="4" fill="#c7bce8"/>
  <rect x="198" y="66" width="44" height="58" rx="10" fill="#fff" stroke="#d4cbf3" stroke-width="1.8"/>
  <circle cx="220" cy="88" r="11" fill="#ebe6fb" stroke="#4527a0" stroke-width="2"/>
  <path d="M206 114c3-8 8-12 14-12s11 4 14 12" fill="none" stroke="#4527a0" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M180 156l8 8 16-18" fill="none" stroke="#059669" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="34" y="152" width="128" height="14" rx="7" fill="#fff" stroke="#dcd4f5"/>
  <rect x="42" y="156" width="68" height="6" rx="3" fill="#4527a0" opacity=".75"/>
</svg>`;

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const path = "/gioi-thieu";
  const phFmt = BRAND.phone.replace(/(\d{4})(\d{3})(\d{3})/, "$1 $2 $3");

  let papers = [];
  try { papers = await allPapers(context); } catch (e) { papers = []; }
  const totalPapers = papers.length;
  const provCount = new Set(papers.map((p) => p.province).filter(Boolean)).size;
  const gradeCount = new Set(papers.map((p) => p.g).filter(Boolean)).size;
  const fmtNum = (n) => Number(n || 0).toLocaleString("vi-VN");

  const title = `Giới thiệu ${BRAND.name} – Thư viện đề thi & tiện ích học Toán 1–12 | ${BRAND.teacher}`;
  const desc = `Giới thiệu ${BRAND.name} do ${BRAND.teacher} xây dựng: thư viện đề thi Toán 1–12 chuẩn Chương trình GDPT 2018 có đáp án, lời giải và tải PDF miễn phí, kết hợp luyện thi trực tuyến và bộ tiện ích học tập thông minh.`;

  const jsonld = [
    breadcrumbLd(origin, [["Trang chủ", "/"], ["Giới thiệu", path]]),
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: title,
      description: desc,
      url: origin + path,
      inLanguage: "vi",
      mainEntity: {
        "@type": "EducationalOrganization",
        name: BRAND.name,
        url: origin + "/",
        telephone: "+84" + BRAND.phone.replace(/^0/, ""),
        founder: { "@id": origin + "/gioi-thieu#thay-hung" },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": origin + "/gioi-thieu#thay-hung",
      name: "Lê Văn Hùng",
      jobTitle: "Giáo viên Toán",
      description: "Giáo viên Toán, người sáng lập và phụ trách chuyên môn Kiến Học Toán: biên tập đề thi, đề kiểm tra Toán 1–12 và lời giải.",
      url: origin + "/gioi-thieu#thay-hung",
      telephone: "+84" + BRAND.phone.replace(/^0/, ""),
      knowsAbout: ["Toán THCS", "Toán THPT", "Ôn thi tuyển sinh lớp 10", "Ôn thi tốt nghiệp THPT", "Máy tính cầm tay Casio"],
      worksFor: { "@type": "EducationalOrganization", name: BRAND.name, url: origin + "/" },
      sameAs: [BRAND.messenger],
    },
  ];

  const body = `
<section class="ab-hero">
  <div class="w ab-hero-in">
    <div class="ab-hero-copy">
      <nav class="crumb ab-crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><span aria-current="page">Giới thiệu</span></nav>
      <span class="ab-eyebrow">Nhà sách Toán học trực tuyến · Toán 1–12</span>
      <h1>Kiến Học Toán – Đồng hành cùng học sinh Việt Nam chinh phục môn Toán</h1>
      <p>Được sáng lập và biên soạn bởi <b>${esc(BRAND.teacher)}</b>, Kiến Học Toán là nền tảng học tập trực tuyến kết nối kho đề thi chuẩn hoá từ lớp 1 đến lớp 12 với hệ thống luyện thi chấm điểm ngay và bộ tiện ích Toán học thông minh — hoàn toàn miễn phí xem và tải đề.</p>
      <div class="ab-acts">
        <a class="b-gold b-lg" href="/thu-vien">Khám phá thư viện đề thi ${I.arrow}</a>
        <a class="b-ol-l b-lg" href="/tien-ich">Mở bộ tiện ích học tập</a>
      </div>
    </div>
    <div class="ab-hero-media">
      <figure class="ab-visual-card">
        <img src="/assets/about-hero.jpg" width="1200" height="675" alt="Học sinh Việt Nam học Toán trực tuyến cùng đồ thị và hình học động trên Kiến Học Toán" loading="eager" decoding="async">
        <figcaption class="ab-stats ab-stats-4" aria-label="Thống kê thực tế Kiến Học Toán">
          <div class="ab-stat"><b>${totalPapers ? fmtNum(totalPapers) : "2.000+"}</b><span>Đề thi</span></div>
          <div class="ab-stat"><b>${gradeCount >= 10 ? gradeCount : 12} khối</b><span>Lớp 1–12</span></div>
          <div class="ab-stat"><b>${provCount || 34}</b><span>Tỉnh / TP</span></div>
          <div class="ab-stat"><b>4</b><span>Tiện ích</span></div>
        </figcaption>
      </figure>
    </div>
  </div>
</section>

<section class="w ab-sec">
  <div class="ab-showcase">
    <figure class="ab-show-img">
      <img src="/assets/about-ecosystem.jpg" width="1200" height="675" alt="Minh hoạ hệ sinh thái Kiến Học Toán gồm kho đề thi PDF, máy tính fx-580VN X, hình học động và phiếu rèn chữ" loading="lazy" decoding="async">
    </figure>
    <div class="ab-show-copy">
      <span class="ab-tag">Hệ sinh thái học tập toàn diện</span>
      <h2>Mọi công cụ học Toán đều hội tụ gọn gàng trên một nền tảng</h2>
      <p>Không chỉ là thư viện lưu trữ đề thi, Kiến Học Toán kết hợp chặt chẽ giữa <b>tài liệu luyện tập chuẩn GDPT 2018</b>, <b>phòng thi trực tuyến chấm điểm tức thì</b> và <b>4 công cụ trực quan chạy ngay trên trình duyệt</b> — giúp học sinh tự học nhẹ nhàng, hiệu quả mỗi ngày.</p>
      <ul class="ab-bullets">
        <li>Xem đề miễn phí và tải file <b>PDF khổ A4</b> sắc nét chỉ bằng một cú bấm.</li>
        <li>Phân loại theo <b>575 bài học SGK Kết nối tri thức</b> và 4 mức độ nhận thức.</li>
        <li>Tích hợp máy tính khoa học, bảng vẽ hình 2D/3D, tạo phiếu rèn chữ và phòng thí nghiệm <b>AI-GeoLab</b>.</li>
      </ul>
    </div>
  </div>

  <div class="ab-grid">
    <article class="ab-card">
      <span class="ab-ic">${IC_BOOK}</span>
      <h3>Kho đề thi Toán 1–12 chuẩn hoá &amp; tải PDF</h3>
      <p>Tổng hợp đầy đủ đề Giữa kì, Cuối kì (bao gồm đề chung Sở GD các tỉnh/thành phố), Tuyển sinh lớp 6, Tuyển sinh lớp 10, Thi thử TN THPT, Đánh giá năng lực và Học sinh giỏi — xem miễn phí và tải file PDF in ngay.</p>
      <a class="ab-link" href="/thu-vien">Vào thư viện đề thi ${I.arrow}</a>
    </article>
    <article class="ab-card">
      <span class="ab-ic">${IC_CHECK}</span>
      <h3>Thi thử trực tuyến, chấm điểm ngay &amp; lời giải</h3>
      <p>Học sinh đăng ký tài khoản để luyện đề có bấm giờ như thi thật, chấm điểm tức thì, xem lời giải chi tiết hiển thị công thức toán học sắc nét và nhận diện nhanh phần kiến thức còn yếu.</p>
      <a class="ab-link" href="/?dk=1" data-auth="dk">Tạo tài khoản học sinh ${I.arrow}</a>
    </article>
    <article class="ab-card">
      <span class="ab-ic">${IC_TOOL}</span>
      <h3>Bộ tiện ích học tập miễn phí trên trình duyệt</h3>
      <p>Tích hợp <b>Máy tính khoa học fx-580VN X</b> 6 chế độ, <b>Bảng phụ vẽ hình 2D &amp; 3D</b>, công cụ <b>Tạo phiếu rèn chữ 4 ô ly Tiểu học xuất PDF</b> và phòng thí nghiệm khám phá hình học <b>AI-GeoLab</b>.</p>
      <a class="ab-link" href="/tien-ich">Khám phá trang Tiện ích ${I.arrow}</a>
    </article>
    <article class="ab-card">
      <span class="ab-ic">${IC_SPARK}</span>
      <h3>Phân loại khoa học theo SGK Kết nối tri thức</h3>
      <p>Toàn bộ kho câu hỏi và đề thi được tổ chức theo hệ thống mã hoá <b>KHT-ID v4.0</b> bám sát Chương trình GDPT 2018 (575 bài học lớp 1–12, 4 mức nhận thức NB – TH – VD – VDC), giúp tra cứu cực nhanh.</p>
      <a class="ab-link" href="/de/lop-9/tuyen-sinh-lop-10">Xem chuyên mục nổi bật ${I.arrow}</a>
    </article>
  </div>
</section>

<section class="ab-band">
  <div class="w ab-band-in">
    <div class="ab-sh">
      <h2>Sứ mệnh &amp; Giá trị cốt lõi</h2>
      <p>Kiến Học Toán hướng đến một môi trường tự học nghiêm túc, dễ hiểu và truyền cảm hứng yêu thích môn Toán.</p>
    </div>
    <div class="ab-pillars">
      <div class="ab-pil">
        <span class="ab-num">01</span>
        <h3>Miễn phí &amp; Bình đẳng tiếp cận</h3>
        <p>Học sinh ở mọi vùng miền đều có thể xem đề, tải PDF và sử dụng tiện ích học tập trực tuyến trên máy tính, máy tính bảng hay điện thoại.</p>
      </div>
      <div class="ab-pil">
        <span class="ab-num">02</span>
        <h3>Chuẩn mực sư phạm &amp; Chính xác</h3>
        <p>Đề thi, hình vẽ và lời giải được biên soạn cẩn trọng, đúng chuẩn kiến thức Chương trình GDPT 2018, hỗ trợ cả tự luận lẫn trắc nghiệm 3 phần mới.</p>
      </div>
      <div class="ab-pil">
        <span class="ab-num">03</span>
        <h3>Ứng dụng công nghệ &amp; AI giáo dục</h3>
        <p>Tiên phong phát triển mô hình dạy học khám phá có hướng dẫn tích hợp hình học động và trợ lý AI sư phạm, giúp học sinh tự xây dựng tri thức bền vững.</p>
      </div>
    </div>
  </div>
</section>

<section class="w ab-sec" id="thay-hung">
  <div class="ab-founder ab-founder-3">
    <div class="ab-founder-art">${ILLUS_TEACHER}</div>
    <div class="ab-founder-l">
      <span class="ab-tag">Người sáng lập &amp; Phụ trách chuyên môn</span>
      <h2>${esc(BRAND.teacher)}</h2>
      <p>Giáo viên giảng dạy bộ môn Toán và người xây dựng hệ thống <b>Kiến Học Toán</b>. Với mong muốn tạo nên một "nhà sách Toán học trực tuyến" gọn gàng, tin cậy cho học sinh từ Tiểu học đến THPT, thầy luôn chào đón sự đóng góp đề hay từ quý thầy cô và phản hồi từ phụ huynh, học sinh trên cả nước.</p>
    </div>
    <div class="ab-founder-r">
      <a class="ab-ct" href="tel:${BRAND.phone}">${IC_PHONE}<span><small>Điện thoại / Chia sẻ tài liệu</small><b>${phFmt}</b></span></a>
      <a class="ab-ct zalo" href="https://zalo.me/${BRAND.phone}" target="_blank" rel="noopener"><span><small>Nhắn trực tiếp qua Zalo</small><b>Zalo · ${phFmt}</b></span>${I.arrow}</a>
      <a class="ab-ct msg" href="${esc(BRAND.messenger)}" target="_blank" rel="noopener"><span><small>Kết nối Facebook Messenger</small><b>Nhắn tin cho thầy Hùng</b></span>${I.arrow}</a>
    </div>
  </div>
</section>`;

  return html(page({
    title, desc, path, origin, image: "/assets/about-hero.jpg", body, jsonld, active: "about",
  }), 200, 600);
}
