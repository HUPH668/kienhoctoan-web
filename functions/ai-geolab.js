// /ai-geolab : AI-GeoLab – Phòng thí nghiệm khám phá hình học thông minh (Chương III Tứ giác – Toán 8)
// Cổng truy cập 2 vai trò:
//  - Học sinh: Nhập Họ tên + (Lớp) + khoá học sinh (GEOLAB_PASSCODE) -> vào trực tiếp phòng khám phá, tự động lưu mọi hoạt động về báo cáo Giáo viên.
//  - Giáo viên: Nhập khoá giáo viên (GEOLAB_TEACHER_PASSCODE) -> vào trực tiếp trang Quản lí & Báo cáo Nghiên cứu (phục vụ viết bài báo / luận án).
import { siteOrigin, oldHost, breadcrumbLd, BRAND, esc, env, SEC_HEADERS } from "./_lib.js";
import { page } from "./_ui.js";
import { getGeolabSession, verifyPasscode, buildSessionCookie, getDbKey, geolabConfigProblems } from "./_geolab-auth.js";

const IC_BACK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const IC_LOCK = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16" r="1.4" fill="currentColor"/></svg>`;
const IC_STU = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4L2 9l10 5 10-5-10-5zM6 11.5v4.5c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const IC_TEA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19h16M7 15v-4M12 15V7M17 15v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

function privateHtml(s, status = 200, extraHeaders = {}) {
  return new Response(s, {
    status,
    headers: Object.assign({}, SEC_HEADERS, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
    }, extraHeaders),
  });
}

async function joinParticipant(context, fullName, className) {
  const { url, key } = env(context);
  const r = await fetch(`${url}/rest/v1/rpc/geolab_r_join`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      p_key: getDbKey(context, "student"),
      p_name: fullName,
      p_class: className || "Lớp thực nghiệm",
    }),
  });
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    throw new Error("Không tạo được hồ sơ học sinh: " + t.slice(0, 120));
  }
  return r.json();
}

function renderGatePage(origin, opt = {}) {
  const path = "/ai-geolab";
  const errMsg = opt.errMsg || "";
  const activeRole = opt.role === "teacher" ? "teacher" : "student";
  const prevName = opt.name || "";
  const prevClass = opt.className || "";
  const title = `AI-GeoLab – Đăng nhập thực nghiệm (Học sinh / Giáo viên) | ${BRAND.name}`;
  const desc = `Phòng thí nghiệm khám phá hình học thông minh AI-GeoLab (Chương Tứ giác – Toán 8) phục vụ thực nghiệm nghiên cứu khoa học giáo dục.`;

  const body = `<section class="lh"><div class="w">
  <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/tien-ich">Tiện ích</a><span aria-hidden="true">/</span><span aria-current="page">AI-GeoLab</span></nav>
  <div class="ut-top">
    <div>
      <h1>AI-GeoLab · Phòng thí nghiệm khám phá Tứ giác (Toán 8)</h1>
      <p>Chọn vai trò <b>Học sinh</b> hoặc <b>Giáo viên</b> và nhập khoá truy cập để bắt đầu.</p>
    </div>
    <div class="ut-bact">
      <a class="b-gh sm" href="/tien-ich">${IC_BACK}<span>Tất cả tiện ích</span></a>
    </div>
  </div>
</div></section>
<section class="w" style="padding:28px 16px 64px">
  <div style="max-width:500px;margin:0 auto;background:#fff;border:1px solid #e4e7f5;border-radius:20px;padding:24px 24px 26px;box-shadow:0 18px 44px -22px rgba(30,27,75,.22)">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:5px;background:#f1f4fb;border-radius:14px;margin-bottom:20px" role="tablist" aria-label="Chọn vai trò truy cập">
      <button type="button" id="glRoleBtnStu" role="tab" aria-selected="${activeRole === "student"}"
        style="display:flex;align-items:center;justify-content:center;gap:7px;padding:11px 12px;border:0;border-radius:10px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;transition:all .15s;${activeRole === "student" ? "background:#4527a0;color:#fff;box-shadow:0 6px 14px -6px rgba(69,39,160,.65)" : "background:transparent;color:#475569"}">
        <span style="width:18px;height:18px;display:inline-flex">${IC_STU}</span><span>Học sinh</span>
      </button>
      <button type="button" id="glRoleBtnTea" role="tab" aria-selected="${activeRole === "teacher"}"
        style="display:flex;align-items:center;justify-content:center;gap:7px;padding:11px 12px;border:0;border-radius:10px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;transition:all .15s;${activeRole === "teacher" ? "background:#4527a0;color:#fff;box-shadow:0 6px 14px -6px rgba(69,39,160,.65)" : "background:transparent;color:#475569"}">
        <span style="width:18px;height:18px;display:inline-flex">${IC_TEA}</span><span>Giáo viên</span>
      </button>
    </div>

    ${errMsg ? `<div role="alert" style="margin:0 0 16px;padding:10px 13px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;font-size:13.5px;font-weight:600">${esc(errMsg)}</div>` : ""}

    <form method="post" action="/ai-geolab" id="glGateForm" autocomplete="off">
      <input type="hidden" name="role" id="glRoleField" value="${activeRole}">

      <div id="glStuBlock"${activeRole === "teacher" ? " hidden" : ""}>
        <div style="margin-bottom:14px;padding:11px 13px;border-radius:12px;background:#f5f3ff;border:1px solid #ddd6fe;font-size:13px;color:#3b0764;line-height:1.5">
          <b>Dành cho Học sinh:</b> Nhập đúng họ tên và khoá lớp để vào phòng thí nghiệm. Toàn bộ bài khám phá, số đo và kết quả của em sẽ tự động lưu gửi về trang báo cáo của thầy/cô.
        </div>
        <div style="margin-bottom:12px">
          <label for="glStuName" style="display:block;font-size:13px;font-weight:700;color:#1e293b;margin-bottom:5px">Họ và tên học sinh <span style="color:#dc2626">*</span></label>
          <input id="glStuName" name="student_name" type="text" value="${esc(prevName)}" maxlength="80" placeholder="VD: Nguyễn Minh Anh" ${activeRole === "student" ? "required autofocus" : ""}
            style="width:100%;box-sizing:border-box;padding:11px 13px;border:1.5px solid #cbd5e1;border-radius:10px;font:inherit;font-size:15px;color:#0f172a;background:#f8fafc">
        </div>
        <div style="margin-bottom:12px">
          <label for="glStuClass" style="display:block;font-size:13px;font-weight:700;color:#1e293b;margin-bottom:5px">Lớp <span style="font-weight:500;color:#64748b">(không bắt buộc, giúp thầy thống kê theo lớp)</span></label>
          <input id="glStuClass" name="class_name" type="text" value="${esc(prevClass)}" maxlength="30" placeholder="VD: 8A1"
            style="width:100%;box-sizing:border-box;padding:10px 13px;border:1.5px solid #cbd5e1;border-radius:10px;font:inherit;font-size:14.5px;color:#0f172a;background:#f8fafc">
        </div>
      </div>

      <div id="glTeaBlock"${activeRole === "student" ? " hidden" : ""}>
        <div style="margin-bottom:14px;padding:11px 13px;border-radius:12px;background:#eff6ff;border:1px solid #bfdbfe;font-size:13px;color:#1e3a8a;line-height:1.5">
          <b>Dành cho Giáo viên / Nghiên cứu sinh:</b> Chỉ cần nhập khoá truy cập để mở ngay bảng tổng hợp kết quả học sinh, thống kê APA/SPSS (Pre–Post, Cohen's d, Rubric 8 tiêu chí) và xuất CSV/PDF viết bài báo.
        </div>
      </div>

      <div style="margin-bottom:16px">
        <label for="glPassInput" style="display:block;font-size:13px;font-weight:700;color:#1e293b;margin-bottom:5px">Khoá truy cập <span style="color:#dc2626">*</span></label>
        <div style="display:flex;gap:8px">
          <input id="glPassInput" name="passcode" type="password" required placeholder="Nhập khoá truy cập…" ${activeRole === "teacher" ? "autofocus" : ""}
            style="flex:1;min-width:0;padding:11px 13px;border:1.5px solid #cbd5e1;border-radius:10px;font:inherit;font-size:15px;color:#0f172a;background:#f8fafc">
          <button type="button" id="glTogglePass" aria-label="Hiện hoặc ẩn khoá"
            style="padding:0 13px;border:1.5px solid #cbd5e1;border-radius:10px;background:#fff;color:#475569;font:inherit;font-size:13px;font-weight:700;cursor:pointer">Hiện</button>
        </div>
      </div>

      <button type="submit" id="glGateSubmit" class="b-pr" style="width:100%;justify-content:center;padding:12px 16px;font-size:15px">
        ${activeRole === "teacher" ? "Vào trang Quản lí &amp; Nghiên cứu Giáo viên" : "Vào phòng thí nghiệm AI-GeoLab"}
      </button>
    </form>
  </div>
</section>
<script>
(function(){
  var bStu=document.getElementById("glRoleBtnStu"), bTea=document.getElementById("glRoleBtnTea");
  var stuBox=document.getElementById("glStuBlock"), teaBox=document.getElementById("glTeaBlock");
  var roleIn=document.getElementById("glRoleField"), nameIn=document.getElementById("glStuName");
  var passIn=document.getElementById("glPassInput"), subBtn=document.getElementById("glGateSubmit");
  var tog=document.getElementById("glTogglePass");
  function setRole(r){
    var isT = r === "teacher";
    roleIn.value = r;
    stuBox.hidden = isT;
    teaBox.hidden = !isT;
    nameIn.required = !isT;
    bStu.setAttribute("aria-selected", String(!isT));
    bTea.setAttribute("aria-selected", String(isT));
    bStu.style.background = !isT ? "#4527a0" : "transparent";
    bStu.style.color = !isT ? "#fff" : "#475569";
    bStu.style.boxShadow = !isT ? "0 6px 14px -6px rgba(69,39,160,.65)" : "none";
    bTea.style.background = isT ? "#4527a0" : "transparent";
    bTea.style.color = isT ? "#fff" : "#475569";
    bTea.style.boxShadow = isT ? "0 6px 14px -6px rgba(69,39,160,.65)" : "none";
    subBtn.textContent = isT ? "Vào trang Quản lí & Nghiên cứu Giáo viên" : "Vào phòng thí nghiệm AI-GeoLab";
    (isT ? passIn : nameIn).focus();
  }
  bStu.addEventListener("click", function(){ setRole("student"); });
  bTea.addEventListener("click", function(){ setRole("teacher"); });
  tog.addEventListener("click", function(){
    var s = passIn.type === "password";
    passIn.type = s ? "text" : "password";
    tog.textContent = s ? "Ẩn" : "Hiện";
    passIn.focus();
  });
})();
</script>`;

  return privateHtml(page({
    title, desc, path, origin, body, noindex: true, active: "tools",
    jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"], ["AI-GeoLab", path]])],
  }), errMsg ? 401 : 200);
}

function renderWorkspacePage(origin, sess, cfEnv = {}) {
  const path = "/ai-geolab";
  const isTeacher = sess.role === "teacher";
  const title = (isTeacher ? "AI-GeoLab – Trang Quản lí & Nghiên cứu Giáo viên" : "AI-GeoLab – Phòng thí nghiệm khám phá Tứ giác (Toán 8)") + ` | ${BRAND.name}`;
  const desc = `Phòng thí nghiệm khám phá hình học thông minh AI-GeoLab (Chương III: Tứ giác – Toán 8).`;

  const rawAiMode = String(cfEnv.GEOLAB_AI_MODE || "limited").toLowerCase().trim();
  const aiMode = (rawAiMode === "off" || rawAiMode === "full") ? rawAiMode : "limited";
  const ipsClasses = String(cfEnv.GEOLAB_IPS_CLASSES || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  // Mã điều kiện phải trùng khoá DATA.CONDITIONS trong assets/geolab-data.js (chữ thường: "i-ps" | "ps-i")
  const condition = ipsClasses.includes(String(sess.className || "").trim().toLowerCase()) ? "i-ps" : "ps-i";

  const clientSession = {
    role: sess.role,
    name: sess.name || "",
    className: sess.className || "",
    anonCode: sess.anonCode || "",
    condition,
    aiMode,
  };

  const body = `<section class="gl-hero">
  <div class="w gl-hero-in">
    <div class="gl-hero-l">
      <nav class="crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/tien-ich">Tiện ích</a><span aria-hidden="true">/</span><span aria-current="page">AI-GeoLab</span></nav>
      <h1>${isTeacher ? "AI-GeoLab · Quản lí kết quả &amp; Báo cáo Nghiên cứu" : "AI-GeoLab · Phòng thí nghiệm khám phá Tứ giác (Toán 8)"}</h1>
      <p>${isTeacher
        ? "Theo dõi hoạt động học sinh, phân tích thống kê APA/SPSS (Pre–Post, Cohen's d, Rubric 8 tiêu chí) và xuất dữ liệu viết bài báo"
        : `Xin chào <b>${esc(sess.name)}</b> (${esc(sess.className)} · Mã NC: <code>${esc(sess.anonCode)}</code>) — Kết quả khám phá của em được tự động lưu gửi về giáo viên`}</p>
    </div>
    <div class="gl-top-bar">
      <a class="b-gh sm" href="/tien-ich">${IC_BACK}<span>Tiện ích</span></a>
      <form method="post" action="/ai-geolab" style="margin:0;display:inline">
        <input type="hidden" name="action" value="lock">
        <button type="submit" class="b-gh sm" title="Đăng xuất / Đổi vai trò">${IC_LOCK}<span>Đổi vai trò / Khoá lại</span></button>
      </form>
    </div>
  </div>
</section>
<script>window.KHT_GEOLAB_SESSION = ${JSON.stringify(clientSession).replace(/</g, "\\u003c")};</script>
<section class="gl-shell">
  <div id="glAppRoot" aria-live="polite">
    <div class="gl-card" style="text-align:center;padding:36px 20px;color:#475569">
      <b>Đang tải AI-GeoLab…</b>
      <p style="margin:6px 0 0;font-size:13.5px">Vui lòng đợi giây lát để đồng bộ dữ liệu phiên làm việc.</p>
    </div>
  </div>
  <noscript><div class="gl-card">Vui lòng bật JavaScript để sử dụng AI-GeoLab.</div></noscript>
</section>`;

  return privateHtml(page({
    title, desc, path, origin, body, noindex: true, katex: true, geolab: true, active: "tools",
  }), 200);
}

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const sess = await getGeolabSession(context);
  if (!sess) return renderGatePage(origin);
  return renderWorkspacePage(origin, sess, context.env || {});
}

export async function onRequestPost(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  let form;
  try { form = await context.request.formData(); } catch (e) { form = new FormData(); }

  const action = String(form.get("action") || "");
  if (action === "lock") {
    const clearCookie = await buildSessionCookie(context, null, true);
    return new Response(null, {
      status: 303,
      headers: { "Location": origin + "/ai-geolab", "Set-Cookie": clearCookie, "Cache-Control": "private, no-store" },
    });
  }

  const role = String(form.get("role") || "student") === "teacher" ? "teacher" : "student";
  const passcode = String(form.get("passcode") || "");
  const name = String(form.get("student_name") || "").replace(/\s+/g, " ").trim();
  const className = String(form.get("class_name") || "").replace(/\s+/g, " ").trim();

  const problems = geolabConfigProblems(context);
  if (problems.length) {
    console.error("AI-GeoLab chưa cấu hình đủ: " + problems.join("; "));
    return renderGatePage(origin, {
      role, name, className,
      errMsg: "AI-GeoLab đang tạm khoá vì máy chủ chưa được cấu hình. Em vui lòng báo thầy/cô phụ trách.",
    });
  }

  if (!(await verifyPasscode(context, passcode, role))) {
    return renderGatePage(origin, {
      role, name, className,
      errMsg: "Khoá truy cập không đúng. Vui lòng nhập lại khoá do giáo viên cung cấp.",
    });
  }

  if (role === "teacher") {
    const cookie = await buildSessionCookie(context, { role: "teacher" }, false);
    return new Response(null, {
      status: 303,
      headers: { "Location": origin + "/ai-geolab", "Set-Cookie": cookie, "Cache-Control": "private, no-store" },
    });
  }

  // Học sinh: bắt buộc nhập họ tên
  if (name.length < 2) {
    return renderGatePage(origin, {
      role: "student", name, className,
      errMsg: "Em vui lòng nhập đầy đủ họ và tên (ít nhất 2 ký tự) trước khi vào phòng thí nghiệm.",
    });
  }

  try {
    const p = await joinParticipant(context, name, className || "Lớp thực nghiệm");
    const cookie = await buildSessionCookie(context, {
      role: "student",
      pid: p.id,
      name: p.full_name,
      className: p.class_name,
      anonCode: p.anon_code,
    }, false);
    return new Response(null, {
      status: 303,
      headers: { "Location": origin + "/ai-geolab", "Set-Cookie": cookie, "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    return renderGatePage(origin, {
      role: "student", name, className,
      errMsg: "Không thể khởi tạo phiên học sinh lúc này: " + String((err && err.message) || err),
    });
  }
}
