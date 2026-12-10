// /ai-geolab : AI-GeoLab – Phòng thí nghiệm khám phá hình học thông minh (Chương III Tứ giác – Toán 8)
// Được bảo vệ bằng mật khẩu truy cập phục vụ nghiên cứu luận án nghiên cứu sinh (mặc định 123456 hoặc env.GEOLAB_PASSCODE).
import { siteOrigin, oldHost, breadcrumbLd, BRAND, esc } from "./_lib.js";
import { page } from "./_ui.js";
import { isGeolabUnlocked, verifyPasscode, buildAuthCookie } from "./_geolab-auth.js";

const IC_BACK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const IC_LOCK = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16" r="1.4" fill="currentColor"/></svg>`;

function privateHtml(s, status = 200, extraHeaders = {}) {
  return new Response(s, {
    status,
    headers: Object.assign({
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
    }, extraHeaders),
  });
}

function renderGatePage(origin, errMsg = "") {
  const path = "/ai-geolab";
  const title = `AI-GeoLab – Xác thực truy cập nghiên cứu | ${BRAND.name}`;
  const desc = `Phòng thí nghiệm khám phá hình học thông minh AI-GeoLab (Chương Tứ giác – Toán 8) phục vụ thực nghiệm nghiên cứu khoa học giáo dục.`;

  const body = `<section class="lh"><div class="w">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/tien-ich">Tiện ích</a><span aria-hidden="true">/</span><span aria-current="page">AI-GeoLab</span></nav>
  <div class="ut-top">
    <div>
      <h1>AI-GeoLab – Phòng thí nghiệm khám phá hình học thông minh</h1>
      <p>Môi trường dạy học khám phá chương Tứ giác (Toán 8) phục vụ nghiên cứu luận án nghiên cứu sinh.</p>
    </div>
    <div class="ut-bact">
      <a class="b-gh sm" href="/tien-ich">${IC_BACK}<span>Tất cả tiện ích</span></a>
    </div>
  </div>
</div></section>
<section class="w" style="padding:36px 16px 64px">
  <div style="max-width:460px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:28px 26px;box-shadow:0 16px 40px -18px rgba(30,41,59,.18)">
    <div style="width:52px;height:52px;border-radius:14px;background:linear-gradient(135deg,#eff6ff,#ede9fe);border:1px solid #c7d2fe;color:#1d4ed8;display:flex;align-items:center;justify-content:center;margin:0 auto 14px">
      <span style="width:26px;height:26px;display:inline-flex">${IC_LOCK}</span>
    </div>
    <h2 style="margin:0 0 8px;text-align:center;font-size:20px;font-weight:800;color:#0f172a">Khu vực thực nghiệm nghiên cứu</h2>
    <p style="margin:0 0 18px;text-align:center;font-size:14px;color:#475569;line-height:1.55">
      Tiện ích <b>AI-GeoLab</b> hiện được giới hạn phục vụ thực nghiệm luận án nghiên cứu sinh. Vui lòng nhập mật khẩu truy cập do giáo viên / nghiên cứu sinh cung cấp.
    </p>
    ${errMsg ? `<div role="alert" style="margin:0 0 14px;padding:10px 12px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;font-size:13.5px;font-weight:600">${esc(errMsg)}</div>` : ""}
    <form method="post" action="/ai-geolab" autocomplete="off">
      <label for="glPassInput" style="display:block;font-size:13px;font-weight:700;color:#1e293b;margin-bottom:6px">Mật khẩu truy cập</label>
      <div style="display:flex;gap:8px;margin-bottom:14px">
        <input id="glPassInput" name="passcode" type="password" required autofocus placeholder="Nhập mật khẩu…"
          style="flex:1;min-width:0;padding:11px 13px;border:1.5px solid #cbd5e1;border-radius:10px;font:inherit;font-size:15px;color:#0f172a;background:#f8fafc;outline:none">
        <button type="button" id="glTogglePass" aria-label="Hiện hoặc ẩn mật khẩu"
          style="padding:0 12px;border:1.5px solid #cbd5e1;border-radius:10px;background:#fff;color:#475569;font:inherit;font-size:13px;font-weight:700;cursor:pointer">Hiện</button>
      </div>
      <button type="submit" class="b-pr" style="width:100%;justify-content:center;padding:11px 16px;font-size:14.5px">Mở khoá vào AI-GeoLab</button>
    </form>
    <p style="margin:14px 0 0;text-align:center;font-size:12.5px;color:#64748b">
      Sau khi mở khoá, phiên truy cập sẽ được duy trì trong 12 giờ trên trình duyệt này.
    </p>
  </div>
</section>
<script>
(function(){
  var inp=document.getElementById("glPassInput"), btn=document.getElementById("glTogglePass");
  if(!inp||!btn) return;
  btn.addEventListener("click",function(){
    var show = inp.type === "password";
    inp.type = show ? "text" : "password";
    btn.textContent = show ? "Ẩn" : "Hiện";
    inp.focus();
  });
})();
</script>`;

  return privateHtml(page({
    title, desc, path, origin, body, noindex: true, active: "tools",
    jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"], ["AI-GeoLab", path]])],
  }), errMsg ? 401 : 200);
}

function renderLabPage(origin) {
  const path = "/ai-geolab";
  const title = `AI-GeoLab – Phòng thí nghiệm khám phá hình học Tứ giác Toán 8 | ${BRAND.name}`;
  const desc = `Môi trường dạy học khám phá chương Tứ giác (Toán 8 – GDPT 2018) tích hợp hình học động có ràng buộc, Trợ lý AI sư phạm theo vùng phát triển gần (Vygotsky), Nhật kí khám phá LaTeX, Rubric 8 tiêu chí và Dashboard phân tích nghiên cứu giáo dục.`;

  const faqs = [
    [
      "AI-GeoLab khác gì với chatbot giải Toán thông thường?",
      "AI-GeoLab được xây dựng dựa trên Lí thuyết kiến tạo, chu trình khám phá 8 bước của Bruner, mô hình tư duy hình học Van Hiele và giàn giáo hỗ trợ 5 mức của Vygotsky. Trợ lý AI không giải hộ mà đặt câu hỏi gợi mở, hướng dẫn đo đạc và phát hiện sai lầm phổ biến dựa trên số đo trực tiếp từ hình học động."
    ],
    [
      "Hình học động trong AI-GeoLab có giữ nguyên tính chất toán học khi kéo thả không?",
      "Có. Các hình tứ giác đặc biệt (Hình thang, Hình thang cân, Hình bình hành, Hình chữ nhật, Hình thoi, Hình vuông) đều được dựng bằng ràng buộc toán học thực sự. Khi học sinh kéo các đỉnh, các bất biến như hai cặp cạnh đối song song/bằng nhau, góc vuông hay hai đường chéo vuông góc vẫn được bảo toàn."
    ],
    [
      "Giáo viên và nhà nghiên cứu thu thập dữ liệu trên AI-GeoLab như thế nào?",
      "Khi học sinh đăng nhập và đồng ý tham gia nghiên cứu, hệ thống cấp mã định danh ẩn danh (GL-XXXXXX), ghi nhận tiến độ, giả thuyết, lịch sử gợi ý AI và bài kiểm tra Trước/Sau. Trong tab Phân tích Giáo viên, thầy cô có thể chấm/hiệu chỉnh Rubric 8 tiêu chí và xuất dữ liệu CSV ẩn danh (UTF-8) để phân tích thống kê."
    ]
  ];

  const jsonld = [
    breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"], ["AI-GeoLab", path]]),
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "AI-GeoLab – Phòng thí nghiệm khám phá hình học thông minh",
      description: desc,
      url: origin + path,
      applicationCategory: "EducationalApplication",
      operatingSystem: "All",
      inLanguage: "vi",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "VND" },
      provider: { "@type": "EducationalOrganization", name: BRAND.name, url: origin + "/" },
    },
  ];

  const body = `<section class="gl-hero">
  <div class="w gl-hero-in">
    <div>
      <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/tien-ich">Tiện ích</a><span aria-hidden="true">/</span><span aria-current="page">AI-GeoLab</span></nav>
      <h1>AI-GeoLab – Phòng thí nghiệm khám phá hình học thông minh</h1>
      <p>Chương III: Tứ giác (Toán 8 · GDPT 2018 – Kết nối tri thức) · Hình học động có ràng buộc · Giàn giáo AI Vygotsky · Chu trình khám phá Bruner · Van Hiele 1–3</p>
    </div>
    <div class="gl-top-bar">
      <a class="b-gh sm" href="/tien-ich">${IC_BACK}<span>Tất cả tiện ích</span></a>
      <form method="post" action="/ai-geolab" style="margin:0;display:inline">
        <input type="hidden" name="action" value="lock">
        <button type="submit" class="b-gh sm" title="Khoá lại yêu cầu nhập mật khẩu">${IC_LOCK}<span>Khoá lại</span></button>
      </form>
    </div>
  </div>
</section>
<section class="gl-shell">
  <div id="glAppRoot" aria-live="polite">
    <div class="gl-card" style="text-align:center;padding:36px 20px;color:#475569">
      <b>Đang khởi tạo AI-GeoLab…</b>
      <p style="margin:6px 0 0;font-size:13.5px">Vui lòng đợi giây lát trong khi tải Phòng thí nghiệm hình học động và Bộ học liệu chương Tứ giác.</p>
    </div>
  </div>
  <noscript><div class="gl-card">Em hãy bật JavaScript trên trình duyệt để sử dụng phòng thí nghiệm hình học động AI-GeoLab nhé.</div></noscript>
</section>
<section class="w seo-faq" aria-label="Câu hỏi thường gặp về AI-GeoLab">
  <h2>Câu hỏi thường gặp về AI-GeoLab</h2>
  <div class="seo-faq-g">${faqs.map(([q, a]) => `<details class="seo-qa"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
</section>`;

  return privateHtml(page({
    title, desc, path, origin, body, jsonld, noindex: true, katex: true, geolab: true, active: "tools",
  }), 200);
}

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const unlocked = await isGeolabUnlocked(context);
  if (!unlocked) return renderGatePage(origin);
  return renderLabPage(origin);
}

export async function onRequestPost(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  let form;
  try { form = await context.request.formData(); } catch (e) { form = new FormData(); }

  const action = String(form.get("action") || "");
  if (action === "lock") {
    const clearCookie = await buildAuthCookie(context, true);
    return new Response(null, {
      status: 303,
      headers: {
        "Location": origin + "/ai-geolab",
        "Set-Cookie": clearCookie,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const passcode = String(form.get("passcode") || "");
  if (await verifyPasscode(context, passcode)) {
    const authCookie = await buildAuthCookie(context, false);
    return new Response(null, {
      status: 303,
      headers: {
        "Location": origin + "/ai-geolab",
        "Set-Cookie": authCookie,
        "Cache-Control": "private, no-store",
      },
    });
  }

  return renderGatePage(origin, "Mật khẩu truy cập không đúng. Vui lòng kiểm tra lại và thử lại.");
}
