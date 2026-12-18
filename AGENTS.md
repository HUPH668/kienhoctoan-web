# Kiến Học Toán – hướng dẫn cho trợ lý lập trình (Antigravity, Claude…)

Web học Toán lớp 1–12 của thầy Lê Văn Hùng: https://kienhoctoan.vn (Cloudflare Pages).
Trả lời và viết chữ trên giao diện bằng **tiếng Việt**, giọng thân thiện với học sinh.

## Quy tắc bắt buộc
- **Chỉ đưa lên (commit + push `main`) khi thầy nói "deploy".** Mỗi lần push là Cloudflare tự dựng và đưa lên web thật, và số lượt dựng có hạn. Trước đó chỉ sửa trên máy và cho thầy xem.
- **Không bao giờ** đưa khoá `service_role`, mật khẩu hay khoá API vào mã nguồn. `assets/config.js` chỉ chứa khoá publishable (công khai được).
- **Đáp án và lời giải chỉ nằm ở máy chủ.** Trang công khai chỉ hiện câu hỏi. Đừng viết RPC hay mã nào trả đáp án cho khách chưa đăng nhập.
- Cơ sở dữ liệu chỉ là dự án Supabase `zzsmzgapalhlnynkxidk`. Không đụng tới dự án hay tài khoản "kien-edu".
- **Không đưa file SQL vào kho mã này** (repo công khai). Các file SQL để riêng trên máy thầy. Thầy tự chạy SQL trong Supabase SQL Editor.
- Đừng sửa `assets/config.js` để trỏ về máy thử (`localhost`) rồi commit.
- **Chưa có thư mục `node_modules` thì chạy `npm ci` trước khi sửa code.** Lệnh này cài ESLint và tự bật hook kiểm tra trước mỗi commit.
- **Chạy `sh scripts/check.sh` trước mỗi commit** và sửa hết lỗi nó báo. **Không bao giờ** dùng `git commit --no-verify` hay tắt rule ESLint (`// eslint-disable…`, sửa `eslint.config.mjs`) để cho qua. Không sửa được thì dừng lại và hỏi thầy.

## Cấu trúc
- Trang tĩnh, không có bước build: `index.html` (trang chủ công khai và ứng dụng học sinh), `giaovien.html` (giáo viên), `bangphu.html` (bảng phụ).
- `assets/`:
  - `core.js`: gọi Supabase (`KT.api`), modal, `KT.typeset` cho KaTeX và các macro TeX riêng.
  - `student.js`: ứng dụng học sinh. Khung đăng nhập nổi gồm `authOpen`, `renderLogin`, `renderRegister`.
  - `teacher.js`, `shop.js`: trang giáo viên, ví điểm và nạp điểm.
  - Mã QR (thẻ đăng nhập học sinh) tạo ngay trong trình duyệt bằng `assets/vendor/qrcode-generator-2.0.4.js` (MIT), tải khi cần qua `loadQr()` trong `student.js`. Không dùng dịch vụ tạo QR bên ngoài (lộ SBD, bị CSP chặn).
  - `essay.js`: tự luận. `omr*.js`: phiếu tô. `exam-pdf.js`, `tex-import.js`: xuất PDF và nhập đề TeX.
  - `courses.js`, `curriculum.js`: khoá học và chương trình. `game*.js`: trò chơi (`gamedata.js` sinh từ công cụ ngoài repo).
  - `geolab-*.js`, `geolab.css`: AI-GeoLab. `calc.js`, `luyen-chu.js`, `bangphu.*`: các tiện ích.
  - `style.css`: giao diện ứng dụng. `pub.css` + `pub.js`: phần công khai (nhà sách).
- `functions/` (Cloudflare Pages Functions, ES module). File bắt đầu bằng `_` là module dùng chung, không phải đường dẫn:
  - `_lib.js`: hằng số, `rpc()`, `paperInfo()` để tách tên trường và năm học từ tiêu đề, `allPapers()` có bộ nhớ đệm 10 phút, `isJunk()`, `oldHost()` để chuyển `pages.dev`/`www` về `kienhoctoan.vn`, `VER`/`bust()` để gắn `?v=` vào css/js, `SEC_HEADERS`.
  - `_turnstile.js`: `turnstileOk()` kiểm Cloudflare Turnstile ở máy chủ, `readJson()` đọc thân request tối đa 4 KB, `res()`; dùng cho `/api/dang-ky`, `/api/dang-nhap`, `/api/quen-pin` và form đăng nhập `/ai-geolab` (mỗi lần nhập khoá phải qua Turnstile, chống dò khoá; `turnstileSiteKey()` trả site key, trên localhost dùng khoá thử).
  - `_ui.js`: đầu trang, chân trang, bìa sách `cover()`, `bookCard()`, `library()` gồm bộ lọc, sắp xếp và phân trang, `page()`, macro KaTeX.
  - `_seo-content.js`, `_tinh.js`, `_tien-ich.js`: nội dung SEO cho trang danh mục, trang tỉnh/thành và trang tiện ích. `_geolab-auth.js`: đăng nhập AI-GeoLab bằng cookie ký HMAC.
  - `index.js`: trang chủ "/". Lấy `index.html` rồi thay `<!--PORTAL_HEAD-->`, `<!--PORTAL_MAIN-->` và `<!--PORTAL_FOOT-->`.
  - `thu-vien.js`: thư viện. `de/[slug].js`: `/de/lop-N` và trang đề `/de/<tên>-<mã 12 kí tự>`. `de/[slug]/[kind].js`: lớp × loại đề. `tinh/`: trang theo tỉnh/thành. `bo-de/[slug].js`: bộ đề. `tien-ich.js`, `tien-ich/[tool].js`: tiện ích. `gioi-thieu.js`: giới thiệu. `ai-geolab.js`: cổng AI-GeoLab.
  - `api/`: `goi-y.js` (gợi ý tìm kiếm), `dang-ky.js` (đăng ký học sinh cả online và ở trung tâm, có Turnstile; trình duyệt không gọi thẳng RPC đăng ký), `dang-nhap.js` (đăng nhập học sinh có Turnstile, chỉ dùng khi RPC `student_login` trả `need_captcha`; chỉ lần thử đã xác minh mới khoá được tài khoản), `quen-pin.js` (quên SBD / mã PIN, có Turnstile; gọi RPC `student_request_pin_reset` kèm `p_ip` + `REG_DB_KEY`, RPC không trả họ tên và chỉ trả SBD khi tra đúng SĐT; trình duyệt không gọi thẳng RPC này), `luot-xem.js` (đếm lượt xem), `geolab-data.js`, `geolab-ai.js`, `indexnow.js`.
  - `sitemap.xml.js` là sitemap index trỏ tới `sitemap-pages.xml.js`, `sitemap-categories.xml.js`, `sitemap-papers.xml.js`. `robots.txt.js` chặn `/giaovien` và `/bangphu`.
  - Chặn file của repo khỏi web (trả 404): `README.md.js`, `AGENTS.md.js`, `system-catalogue.yml.js`, `package.json.js`, `package-lock.json.js`, `eslint.config.mjs.js`, `.dev.vars.example.js`, `.gitignore.js`, `scripts/[[path]].js`, `.githooks/[[path]].js` (đều dùng `_not-found.js`). **Mọi file mới ở gốc repo đều bị phục vụ công khai**, trừ khi có function chặn: thêm `functions/<tên file>.js` với `export { onRequest } from "./_not-found.js";` (thư mục mới thì `functions/<thư mục>/[[path]].js`). `scripts/check.sh` báo lỗi nếu quên.
  - `giaovien.js`, `bangphu.js` (dùng `_static-page.js`): phục vụ `giaovien.html`, `bangphu.html` qua `bust()` để css/js tự có `?v=<commit>`.
- RPC công khai mà Functions gọi bằng khoá publishable: `pub_papers`, `pub_paper`, `pub_banners`, `pub_collections`, `pub_track_view`. Các RPC khác cần đăng nhập.
- Biến môi trường (chỉ ghi tên, đặt trong Cloudflare Pages; chạy thử trên máy thì chép `.dev.vars.example` thành `.dev.vars`): `AI_*`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `GEOLAB_*`, `REG_DB_KEY`, `TURNSTILE_SECRET`, `INDEXNOW_SECRET`, và các biến tuỳ chọn `SUPABASE_URL`, `SUPABASE_KEY`, `SITE_ORIGIN`. Ý nghĩa từng biến ghi trong `.dev.vars.example`. Thêm biến mới thì ghi tên vào file đó (không ghi giá trị).

## Lưu ý khi sửa
- **Trùng tên class:** `style.css` đã dùng nhiều tên ngắn như `.dd`, `.hero`, `.bg`, `.gl`, `.fg`, `.big`, `.lg`. Class mới cho phần công khai phải có tiền tố riêng (`hd-`, `hx-`, `bk-`, `cv-`, `nv-`…). Trước khi thêm, grep `style.css` để kiểm tra.
- Kiểm tra cú pháp và lỗi: `sh scripts/check.sh` (xem mục "Kiểm tra trước khi commit"). Kiểm tra riêng một file Functions thì dùng chế độ module: `node --input-type=module --check < functions/_ui.js`. Lệnh `node --check` thường có thể báo sai.
- Viết JS mới: dùng `const` (hoặc `let` nếu cần gán lại), không dùng `var`. So sánh bằng `===` / `!==` (chỉ `== null` được phép).
- Phần công khai luôn dùng giao diện sáng. Các biến màu nằm trong `body.pub, body:not(.in)` trong `pub.css`.
- **Macro TeX** như `\heva`, `\hoac`, `\vv`, `\R` được khai báo ở **hai nơi**: `assets/core.js` (MACROS) và `functions/_ui.js` (KATEX_MACROS). Thêm macro mới thì sửa cả hai.
- Tiêu đề đề thi có nhiều kiểu đặt tên, ví dụ "ĐỀ KIỂM TRA … TRƯỜNG X (2025 - 2026)", "CHK1 T11 THPT X", "ĐỀ THI GHK1 TOÁN 10 X 2025". Sửa `paperInfo()` thì đổi `slug`. Đường dẫn cũ vẫn tự chuyển (301) theo mã đề.
- Đề có tiêu đề bắt đầu bằng `LocCauHoiID` là file rác do công cụ tự sinh, đã bị lọc qua `isJunk()`.
- Không dựng số liệu giả như lượt xem hay lượt tải, và không làm nút bấm không có chức năng.
- **CSP (Content-Security-Policy):** **chặn thật** (từ 2026-12-16): thứ gì không có trong policy sẽ không chạy / không hiện, và trình duyệt báo về `/api/csp-report`. Policy nằm ở `CSP` trong `functions/_lib.js` và dòng `Content-Security-Policy` trong `_headers`, **hai chỗ phải giống hệt** (`scripts/check.sh` bước 9 kiểm tra). Dùng host mới (ảnh, video, API, script…) thì thêm host vào đúng directive ở cả hai chỗ. Riêng `/bangphu` có thêm `'unsafe-eval'` (`CSP_BANGPHU`, gắn trong `_static-page.js`). Xem báo cáo: `npx wrangler pages deployment tail --project-name kienhoctoan` (dòng bắt đầu bằng `csp `).
- **Phiên đăng nhập học sinh** (bảng `student_sessions`, token UUID lưu ở `localStorage["kt_stu"]`, kiểm bằng `_sess()` trên Supabase): phiên mới sống 7 ngày; mỗi lần mở app, `student_home` gọi `_sess_touch()` gia hạn thêm 7 ngày nếu hạn còn dưới 5 ngày; tối đa 30 ngày kể từ lúc đăng nhập; mỗi em tối đa 4 phiên (trigger xoá phiên cũ nhất). `_sess` và nhiều RPC gọi nó là STABLE (chạy chỉ đọc), nên **đừng** đặt việc ghi DB vào `_sess`. Không có refresh token: hết hạn thì RPC báo `SESSION_EXPIRED` và trang tự đăng xuất.
- **Đăng nhập học sinh sai PIN:** sai từ 3 lần (hoặc IP sai nhiều) thì RPC `student_login` trả `need_captcha`; form hiện Turnstile và gửi qua `/api/dang-nhap`. Chỉ lần thử đã qua Turnstile mới có thể khoá tài khoản.
- **Không viết script thẳng trong HTML** (kể cả `onclick="…"` trong chuỗi `innerHTML`): `scripts/check.sh` sẽ chặn. Xem mục 7 của "Kiểm tra trước khi commit".
- Kiểm tra giao diện ở các khổ 1440, 768, 390 và 360 px: không được tràn ngang.

## Spacing (khuyến nghị)
Chuẩn khoảng cách lấy từ popup đăng nhập/đăng ký (`.auth-dlg` trong `assets/pub.css`). Đây là khuyến nghị, không bắt buộc, và `scripts/check.sh` không kiểm tra. App đang được chuyển dần sang chuẩn này theo từng màn; nhiều chỗ cũ vẫn dùng 6, 10, 14, 18px.

- **Thang:** chỉ dùng 4, 8, 12, 16, 24, 32px cho `gap`, `padding`, `margin`.
- **Lề trong hộp, thẻ, popup:** 24px trên máy tính, 16px trên điện thoại (popup dùng mốc `@media (max-width:640px)`; màn khác dùng mốc điện thoại sẵn có của file đang sửa).
- **Thẻ trong lưới** (`.card`, `.tcard`): padding 16px, các thẻ cách nhau 16px. `.panel`: 24px (điện thoại 16px). Lề ngang trang `.wrap`: 24px (điện thoại 16px).
- **Thẻ dạng dòng trong danh sách** (chương, đề, bài tập trên dashboard): padding 12px 16px, các dòng cách nhau 12px. Tiêu đề mục (`.sec-h`) cách mục trên 32px.
- **Form:**

  | Chỗ | Giá trị |
  |---|---|
  | Tiêu đề → dòng mô tả | 4px |
  | Nhãn → ô nhập | 4px |
  | Ô này → ô kế tiếp | 12px |
  | Hai cột trong một hàng | 12px |
  | Giữa hai nhóm, trước nút chính | 16px |
  | Ô nhập (`input`, `select`) | padding 10px 12px, line-height 24px, chữ 16px (dưới 16px thì iPhone tự phóng to khi bấm vào ô) |
  | Nút chính | padding 12px 16px, line-height 24px |
  | Nút thường `.btn` (ngoài form) | padding 10px 16px, line-height 24px (cao bằng ô nhập); `.btn.sm`: 8px 12px, line-height 20px; `.btn.lg`: 12px 24px |
  | Nhãn nhỏ `.tag`, `.pill` | padding 4px 8px, line-height 16px (`.pill` 14px vì có viền) → cao 24px |
  | Nút đóng (×) | 32×32px, cách góc trên phải đúng bằng lề của hộp |
  | Hộp ghi chú, báo lỗi trong form | padding 8px 12px, cách trên dưới 8px |

- **Ngoài phạm vi chuẩn:** viền (1px, 1.5px), bo góc, cỡ chữ, cỡ icon, và các chỉnh lệch 1–2px để thẳng hàng. Mấy giá trị này giữ như cũ.
- **Khi sửa một màn:**
  - Phần CSS mới hoặc phần đang sửa thì theo thang này.
  - Không đổi spacing ở phần không liên quan tới việc đang làm, để tránh vỡ giao diện chỗ không ai kiểm tra.
  - Chuyển cả một màn sang chuẩn thì ghi rõ trong commit ("spacing theo thang 4px") và kiểm tra ở đủ bốn khổ 1440, 768, 390, 360px.
- **Thứ tự chuyển:**
  1. Trang đăng nhập toàn màn hình của `/giaovien` (các quy tắc `body.page-auth` trong `assets/style.css`): đã chuyển.
  2. Dashboard học sinh (`#home`: `.lms`, `.tg-*` quả cầu nhiệm vụ, `.crs-*`, `.cl-hero`, `.sec-h`): đã chuyển. Màn làm bài (`.exam-*`, `.one-*`, `.q`, `.opt`, `.tf`, `.sa`, `.navbox`, `.navgrid`, `.confrow`): đã chuyển. Màn kết quả / xem lại bài (`.res-top`, `.score`, `.xpgain`, `.remcard`, `.hbars`, `.bars`, `.sw-list`, `.confgrid`, `.recs`, `.filters`, `.verdict`, `.keyline`, `.sol`…): đã chuyển. Còn lại: các phần riêng của Luyện đề / Bài thầy giao (`.toolbar`, `.chips`, `.cr-bar`, `.tcard` ngoài `.crs-sec`), khối buổi học trực tiếp (`.lv-*`) và `.grow-note`.
  3. Thành phần dùng chung toàn app (`.btn`, `.tag`, `.pill`, `.panel`, `.section-t`, `.kpi`, `.review-t`, `.foot`, `.card`, `.tcard`, các ô chọn, lề `.wrap`): đã chuyển.
  4. Trang giáo viên (`.adm-*`, `.bd-*`, `.cls-*`, `.fee-*`, `.omr-*`, `.or-*`, `.pm-*`, `.hc-*`, `.tc-*`, `.tg-*` bảng theo dõi lớp, `.lv-t*`, phần chấm tự luận `.es-g*`/`.es-ai*`, `.shop*` của giáo viên, `style:` viết thẳng trong `teacher.js`, khoảng cách giữa các `.panel`): đã chuyển. Còn lại các khối dùng chung với app học sinh: `.chips`, `.empty`, `.note`, `.cpk-*` (bộ chọn khoá học), `.es-*` phần học sinh, `.omr-res-*`, `.tp-*` (nạp điểm).
  5. Tiện ích, GeoLab.

## Kiểm tra trước khi commit
Cài một lần trên mỗi máy (cần Node, có sẵn npm):
```
npm ci
```
`npm ci` tự bật hook (script `prepare` trong `package.json` chạy `git config core.hooksPath .githooks`). Sau đó mỗi lần `git commit` sẽ tự chạy `sh scripts/check.sh`. Có lỗi thì commit bị chặn. (Script đã sẵn sàng để chạy trên Cloudflare Pages nếu đặt Build command là `sh scripts/check.sh`, nhưng hiện **chưa đặt**: việc này do thầy quyết định.)

Script kiểm tra:
1. Cú pháp mọi file `functions/**/*.js` và `assets/*.js`.
2. Không có file `.sql`, `.dev.vars`, `.env` trong repo.
3. Không có khoá bí mật (`sb_secret_…`, JWT, `sk-…`, `AIza…`, private key). Khoá `sb_publishable_` thì được.
4. `assets/config.js` không trỏ về `localhost`.
5. Macro TeX trong `assets/core.js` và `functions/_ui.js` giống nhau.
6. File mới ở gốc repo (hoặc thư mục mới ngoài `assets/`, `functions/`) phải được chặn khỏi web bằng một function trỏ về `functions/_not-found.js`; script báo đúng file cần tạo.
7. Không có script viết thẳng trong trang: `<script>` không có `src` (trừ `type="application/ld+json"` / `"application/json"` là dữ liệu), thuộc tính `onclick=` / `onload=`… trong HTML (kể cả HTML viết trong chuỗi JS), `href="javascript:"`. Lý do: để bật CSP không có `'unsafe-inline'`. Cách làm đúng: code để trong file `assets/*.js` và gắn bằng `addEventListener`; dữ liệu cho JS dùng `<script type="application/json" id="…">` rồi `JSON.parse`; cửa sổ in (`window.open("")` / iframe) thì gọi `w.print()` và gắn nút từ trang mẹ. Thư viện ngoài để trong `assets/vendor/` (không tải từ CDN).
8. Header bảo mật giống hệt nhau ở `functions/_lib.js` (`SEC_HEADERS`, gồm cả `CSP`) và khối `/*` của `_headers`. Thêm hay sửa header thì sửa cả hai chỗ.
9. ESLint theo `eslint.config.mjs`: chỉ các rule bắt lỗi thật (biến chưa khai báo, key trùng, code không chạy tới, `eval`…) cộng `no-var`, `prefer-const`, `eqeqeq` (smart), `no-empty` (cho phép `catch {}`). Cảnh báo (`warning`) không chặn commit, lỗi (`error`) thì chặn.

Biến dùng chung giữa các file trong `assets/` (`KT`, `OMR`, `KT_CONFIG`) đã khai báo trong `eslint.config.mjs`. Thêm biến toàn cục dùng chung mới thì khai báo ở đó, đừng tắt `no-undef`.
`package.json` chỉ để cài ESLint (dùng **npm**, không dùng yarn/pnpm, không tạo thêm lockfile khác). Web vẫn không có bước build.

## Chạy thử trên máy
```
npx wrangler pages dev . --port 8788
```
Wrangler chạy cả trang tĩnh lẫn `functions/` và dùng Supabase thật qua khoá publishable trong `functions/_lib.js` và `assets/config.js`. Khi thử, cẩn thận với các thao tác ghi dữ liệu như đăng ký hay nộp bài, vì đó là dữ liệu thật.

## Đưa lên (chỉ khi thầy nói "deploy")
```
git pull --rebase
sh scripts/check.sh
git add <các file đã sửa>
git commit -m "<mô tả tiếng Việt>"
git push origin main
```
Khoảng 1 phút sau, mở https://kienhoctoan.vn để kiểm tra. Mọi trang (kể cả `giaovien.html`, `bangphu.html`) đều được gắn `?v=<commit>` cho css/js trong `assets/`, nên trình duyệt luôn lấy bản mới. **Không ghi `?v=` bằng tay** trong file HTML.
