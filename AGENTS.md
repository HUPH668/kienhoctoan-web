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
- **`functions/_ui-base.js`** chứa `LOGO`, `I`, `KIND_SHORT`, `shortTitle` dùng chung cho `_ui.js` và `_home.js`; `_ui.js` export lại nên các trang khác vẫn import từ `_ui.js` như cũ. **`_ui-base.js` không được import `_ui.js` hay `_home.js`, và `_home.js` không import `_ui.js`**: làm vậy sẽ tạo lại vòng import (`_ui.js` đã import `_home.js`). Khi có vòng, dùng tên của file kia ở cấp ngoài cùng (ví dụ `const HDR = chromeHeader("home");`) sẽ lỗi `ReferenceError` lúc nạp và mọi trang công khai cùng hỏng; ESLint và `node --check` không bắt được. Kiểm tra bằng `graphify update . && graphify cycles` (`cycles` đọc graph đã dựng sẵn, nên phải dựng lại trước).
- Đề có tiêu đề bắt đầu bằng `LocCauHoiID` là file rác do công cụ tự sinh, đã bị lọc qua `isJunk()`.
- Không dựng số liệu giả như lượt xem hay lượt tải, và không làm nút bấm không có chức năng.
- **CSP (Content-Security-Policy):** **chặn thật** (từ 2026-12-16): thứ gì không có trong policy sẽ không chạy / không hiện, và trình duyệt báo về `/api/csp-report`. Policy nằm ở `CSP` trong `functions/_lib.js` và dòng `Content-Security-Policy` trong `_headers`, **hai chỗ phải giống hệt** (`scripts/check.sh` bước 9 kiểm tra). Dùng host mới (ảnh, video, API, script…) thì thêm host vào đúng directive ở cả hai chỗ. Riêng `/bangphu` có thêm `'unsafe-eval'` (`CSP_BANGPHU`, gắn trong `_static-page.js`). Xem báo cáo: `npx wrangler pages deployment tail --project-name kienhoctoan` (dòng bắt đầu bằng `csp `).
- **Phiên đăng nhập học sinh** (bảng `student_sessions`, token UUID lưu ở `localStorage["kt_stu"]`, kiểm bằng `_sess()` trên Supabase): phiên mới sống 7 ngày; mỗi lần mở app, `student_home` gọi `_sess_touch()` gia hạn thêm 7 ngày nếu hạn còn dưới 5 ngày; tối đa 30 ngày kể từ lúc đăng nhập; mỗi em tối đa 4 phiên (trigger xoá phiên cũ nhất). `_sess` và nhiều RPC gọi nó là STABLE (chạy chỉ đọc), nên **đừng** đặt việc ghi DB vào `_sess`. Không có refresh token: hết hạn thì RPC báo `SESSION_EXPIRED` và trang tự đăng xuất.
- **Đăng nhập học sinh sai PIN:** sai từ 3 lần (hoặc IP sai nhiều) thì RPC `student_login` trả `need_captcha`; form hiện Turnstile và gửi qua `/api/dang-nhap`. Chỉ lần thử đã qua Turnstile mới có thể khoá tài khoản.
- **Không viết script thẳng trong HTML** (kể cả `onclick="…"` trong chuỗi `innerHTML`): `scripts/check.sh` sẽ chặn. Xem mục 7 của "Kiểm tra trước khi commit".
- Kiểm tra giao diện ở các khổ 1440, 768, 390 và 360 px: không được tràn ngang.

## Spacing (khuyến nghị)
Chuẩn khoảng cách lấy từ popup đăng nhập/đăng ký (`.auth-dlg` trong `assets/pub.css`). Chỗ cũ lệch thang vẫn được giữ; `scripts/check.sh` chỉ chặn thêm chỗ lệch mới. App đang được chuyển dần sang chuẩn này theo từng màn; nhiều chỗ cũ vẫn dùng 6, 10, 14, 18px.

- **Thang:** chỉ dùng 4, 8, 12, 16, 24, 32px cho `gap`, `padding`, `margin`; khoảng cách lớn (hero, giữa các khu) được dùng thêm 40, 48, 64px. `scripts/check.sh` bước 11 (loại `space`) chặn thêm giá trị lệch thang.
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

- **Ngoài phạm vi chuẩn:** cỡ icon và các chỉnh lệch 1–2px để thẳng hàng. Viền, bo góc, cỡ chữ, shadow, z-index có chuẩn riêng ở mục "Design tokens" và "Chuẩn thành phần" bên dưới.
- **Khi sửa một màn:**
  - Phần CSS mới hoặc phần đang sửa thì theo thang này.
  - Không đổi spacing ở phần không liên quan tới việc đang làm, để tránh vỡ giao diện chỗ không ai kiểm tra.
  - Chuyển cả một màn sang chuẩn thì ghi rõ trong commit ("spacing theo thang 4px") và kiểm tra ở đủ bốn khổ 1440, 768, 390, 360px.
- **Thứ tự chuyển:**
  1. Trang đăng nhập toàn màn hình của `/giaovien` (các quy tắc `body.page-auth` trong `assets/style.css`): đã chuyển.
  2. Dashboard học sinh (`#home`: `.lms`, `.tg-*` quả cầu nhiệm vụ, `.crs-*`, `.cl-hero`, `.sec-h`): đã chuyển. Màn làm bài (`.exam-*`, `.one-*`, `.q`, `.opt`, `.tf`, `.sa`, `.navbox`, `.navgrid`, `.confrow`): đã chuyển. Màn kết quả / xem lại bài (`.res-top`, `.score`, `.xpgain`, `.remcard`, `.hbars`, `.bars`, `.sw-list`, `.confgrid`, `.recs`, `.filters`, `.verdict`, `.keyline`, `.sol`…): đã chuyển. Luyện đề / Bài thầy giao (`.toolbar`, `.chips`, `.cr-bar`, `.tcard` ngoài `.crs-sec`), khối buổi học trực tiếp (`.lv-*`) và `.grow-note`: đã chuyển.
  3. Thành phần dùng chung toàn app (`.btn`, `.tag`, `.pill`, `.panel`, `.section-t`, `.kpi`, `.review-t`, `.foot`, `.card`, `.tcard`, các ô chọn, lề `.wrap`): đã chuyển.
  4. Trang giáo viên (`.adm-*`, `.bd-*`, `.cls-*`, `.fee-*`, `.omr-*`, `.or-*`, `.pm-*`, `.hc-*`, `.tc-*`, `.tg-*` bảng theo dõi lớp, `.lv-t*`, phần chấm tự luận `.es-g*`/`.es-ai*`, `.shop*` của giáo viên, `style:` viết thẳng trong `teacher.js`, khoảng cách giữa các `.panel`): đã chuyển. Các khối dùng chung với app học sinh (`.chips`, `.empty`, `.note`, `.cpk-*`, `.es-*`, `.omr-res-*`, `.tp-*`, `.cr-*`, `.fee-badge`, `.gate-*`): đã chuyển.
  5. Tiện ích (`.ut-*`, `.lw-*`, `.sheet` trong `pub.css`) và GeoLab (`geolab.css`): đã chuyển bằng quy đổi tự động (2026-12-19; cách đều thì ≤14px lấy bậc lớn, >14px lấy bậc nhỏ), chưa soát bằng mắt từng màn. Còn lại ngoài thang: `geolab.css` 2 chỗ 76px.

## Design tokens (khuyến nghị)
Bo góc và màu khai báo một lần trong `:root` của `assets/style.css`; CSS khác chỉ dùng tên biến. `scripts/check.sh` bước 11 chặn thêm màu hex hoặc bo góc px viết thẳng (xem bước 11). Màu và bo góc của mọi file `assets/*.css` đã chuyển sang token (2026-12-18); chỉ còn các ngoại lệ ghi ở cuối mục này.

- **Bo góc:** thang bội số của 4, cùng dãy với thang spacing. Chỉ dùng các bậc sau, không thêm 20, 28…

  | Biến | Giá trị | Dùng cho |
  |---|---|---|
  | `--r-xs` | 4px | tag nhỏ, badge, thanh tiến độ |
  | `--r-sm` | 8px | chip vuông, ô số trong bảng câu hỏi, tooltip, nút trong nhóm nút |
  | `--r-md` | 12px | nút `.btn`, ô nhập, select |
  | `--r-lg` | 16px | card, panel, bảng |
  | `--r-xl` | 24px | popup, modal, hero, khung game |
  | `--r-pill` | 999px | chip dạng viên thuốc, nút dài bo tròn, toggle |
  | `50%` | | avatar, nút icon tròn, chấm trạng thái |

  - `--r` (= `--r-lg`), `--r-s` (= `--r-md`) trong `style.css` và `--rm`, `--rs` trong `pub.css` là tên cũ, vẫn dùng được.
  - Lồng hộp: bo trong = bo ngoài − padding (khung 12px, padding 4px → nút bên trong 8px). Ví dụ đúng: `.auth-dlg .roles` trong `pub.css`.
  - Toàn bộ `style.css`, `pub.css`, `home.css`, `game.css`, `geolab.css`, `bangphu.css` đã chuyển sang token (2026-12-18), trừ `.khc-pad` (`52px/44px`, hình bầu dục cố ý). `bangphu.css` khai báo lại cùng thang `--r-*` ở `:root` đầu file vì không nạp `style.css`; đổi thang thì sửa cả hai chỗ. CSS viết trong chuỗi của `bangphu.js` (thanh công cụ, hộp dán…) cũng dùng các biến này. Quy đổi đã dùng: 2–5px → `--r-xs`; 6–9px → `--r-sm`; 10–13px → `--r-md`; 14–15px → `--r-md` (khối cỡ card, kpi, panel thì `--r-lg`); 18–22px → `--r-lg` (popup, modal, hero, sân khấu thì `--r-xl`); 25–30px → `--r-xl`; 99px, 999px → `--r-pill`. CSS mới viết thẳng token, không dùng px.
- **Màu:** chỉ dùng biến ngữ nghĩa: nền `--bg`, `--surface`, `--surface-2`; chữ `--ink`, `--ink-2`, `--ink-3`; viền `--line`, `--line-2`; thương hiệu `--brand`, `--brand-2`, `--brand-soft`, `--brand-deep`, `--on-brand`; điểm nhấn `--accent`, `--accent-2`, `--accent-soft`, `--on-accent`; trạng thái `--ok`, `--bad`, `--warn` và bản `-soft`.
  - Màu cố định theo vai trò (không đổi theo theme, khai báo ở `:root` đầu `style.css`): `--on-strong` (`#fff`: chữ, icon, viền focus trên nền đậm cố định như gradient, ảnh, video, hero, toast); `--on-gold` (chữ trên nền vàng/gradient vàng); `--img-bg` (`#fff`: nền sau ảnh, hình vẽ đề, mã QR, luôn trắng kể cả giao diện tối); `--gold-hi` (`#ffe170`, điểm đầu gradient vàng của vạch tab, tiêu đề khu vực, đi với `--accent-2`); `--notif` (đỏ của chấm đếm thông báo, chữ `--on-strong`); `--on-night` (chữ sáng trên nền tím đêm cố định); `--omr-blue`, `--omr-orange` (trùng màu vẽ canvas trong `omr-ui.js`). Màu biểu đồ quản trị: `--chart-*` (`teal`, `blue`, `orange`, `line` đổi theo theme; `red`, `amber`, `green`, `gold`, `violet` cố định). Camera chấm phiếu có bảng màu riêng `--omr-*` khai báo trên `.omr-cam`.
  - Phần công khai (`pub.css`, `home.css`): trang công khai là `.homex`, đổi màu theo 5 khung giờ (tối ở `evening`, `night`). Nền, chữ, viền dùng biến (`--surface`, `--ink`, `--line`…) để theo khung giờ; không viết `#fff` cho nền khối. Màu cố định của phần công khai (viền rê chuột `--blue-bd*`, giấy `--paper*`, nhãn loại đề `--k-*-bg`, Zalo/Facebook `--br-*`, chữ vàng `--hl-yellow*`) khai báo ở `:root` trong `pub.css`; nếu cần khác ở khung giờ tối thì đổi trong khối `evening`/`night` của `home.css`. Khối "giấy" (đề thi, bảng vẽ, phiếu rèn chữ, nhãn) giữ nền sáng ở mọi khung giờ. Chân trang nền tím đêm dùng `--night-ink`, `--night-ink-2`, `--night-link`, `--night-sub` (`style.css`).
  - Tiện ích trong app (lớp học live, danh hiệu, sổ tay, bài bắt buộc, trang vở, phím TeX) có bảng màu cố định riêng ở `:root` của `style.css` (`--lv-*`, `--tier-*`, `--medal-*`, `--ds-*`, `--nb-*`, `--must-*`, `--key-*`); máy tính cầm tay khai báo `--kc-*` trên `.khc`. Ô trắng cố định có chữ màu thương hiệu dùng `--brand-on-light`, `--ink-on-light` (không dùng `--brand`, `--ink` vì sáng lên ở giao diện tối). Nền khung video `--video-bg`. Gradient dùng nhiều chỗ: `--grad-acc` (nút vàng), `--grad-gold`, `--grad-gold-deep` (huy hiệu, avatar cấp cao), `--grad-stage-night`. Chữ trắng trên nền đổi theo theme (ví dụ nền `--brand`, `--ok`) thì dùng `--on-brand`, không dùng `--on-strong`.
  - Chữ tô bằng màu riêng của khoá học / ghim nhiệm vụ / bộ đề (`--ac` từ lớp `.ac-*` trong `style.css`, `--pin` từ `GC` trong `student.js`, `--hcc` từ `.hc-c-*` trong `pub.css` và `style.css`, trùng bảng `COLORS` trong `teacher.js`) viết `color:color-mix(in srgb,var(--ac,var(--brand-2)) var(--ac-text-mix),var(--ink))`. `--ac-text-mix` là 80% ở sáng và trang công khai ban ngày, 60% ở tối và khung giờ `evening`/`night`. Màu cố định khác (`--hello-*`, `--teacher-mark`, Zalo/Messenger) dùng `--accent-text-mix` (100% sáng, 60% tối). Màu khoá học hay ghim mới phải đạt 4.5:1 cho chữ trắng trên nền màu đó (tab khoá đang chọn) và cho chữ pha 80% trên nền nhạt 16%; bậc 700 của Tailwind (`#0369a1`, `#b45309`, `#0f766e`…) thường đạt, bậc 500–600 thì không. Fallback của `--ac` là biến (`var(--brand-2)`), không viết hex.
  - Sắc nhạt, hover, nền mờ: `color-mix(in srgb,var(--brand) 12%,transparent)`, không đặt mã hex mới. Như vậy giao diện tối tự đúng.
  - Cần màu mới thật sự: thêm biến vào cả ba khối `:root` (sáng, `prefers-color-scheme: dark`, `[data-theme="dark"]`) của `style.css`; nếu phần công khai dùng thì thêm vào `body.pub, body:not(.in)` của `pub.css`.
  - Chữ thường phải đạt tương phản 4.5:1 với nền, chữ lớn và viền/icon của control 3:1, ở cả hai giao diện. Không dùng màu làm dấu hiệu duy nhất (đúng/sai phải có icon hoặc chữ).
- **Nút:** dùng `.btn` (nút chính), `.btn.ghost` (phụ), `.btn.acc` (điểm nhấn vàng), `.btn.danger` (xoá, huỷ); cỡ `.btn.sm`, `.btn.lg` (padding xem mục Spacing). Không tạo lớp nút mới.
  - Đủ trạng thái: hover, active, `:focus-visible`, `[disabled]`.
  - Focus bàn phím: `.btn:focus-visible` là vòng `--brand-2` dày 2.5px, cách nút 3px, theo bo góc của nút. Nút đặt trên nền tối thì đổi `outline-color` sang `var(--accent)` (ví dụ `.mission .btn:focus-visible`). Quy tắc `:focus-visible` chung (bo 6px) không áp cho `.btn`. Trang công khai có vòng riêng, không theo quy tắc này: trong `.homex` (mọi trang công khai) là vòng `--primary` 2px của `home.css`; ngoài `.homex` là vòng `--gold` 3px của `.pub` / `.portal` trong `pub.css`.
  - Vùng bấm trên điện thoại tối thiểu 44×44px.
  - Mỗi màn hình chỉ một nút chính `.btn`; các nút khác dùng `ghost`.
  - Chuyển trang thì dùng `<a class="btn">`, thao tác trên trang thì dùng `<button>`.
- **Bảng màu riêng:** `game.css` (`--gm-*`), `geolab.css` (`--gl-*`), `bangphu.css` (`--bp-*` cùng các biến cũ `--pri`, `--ink`…) khai báo bảng màu ở `:root` đầu file, tên theo sắc độ (ví dụ `--gl-blue-530`), giá trị cố định, không đổi theo theme. Màu mới cho các phần này thêm vào bảng đó, không viết hex trong quy tắc.
- **Ngoại lệ được giữ** (baseline của bước 11 đúng bằng số này; thêm ngoại lệ mới phải được thầy đồng ý):

  | File | Chỗ | Lý do |
  |---|---|---|
  | `style.css` | `.cards-print div` (`#999`, `#000`, `#fff`), `@media print` `body{background:#fff}` | bản in luôn đen trắng, không theo theme |
  | `style.css` | `.dh-cen select option{color:#1b1934}` | `<option>` vẽ bằng nền hệ điều hành (trắng), không theo biến |
  | `style.css` | bo góc `.khc-pad` `52px/44px` | hình bầu dục cố ý của máy tính cầm tay |
  | `pub.css` | `@media print` (`#fff`, `#111`) | bản in |
  | `home.css` | 5 nền `html:has(> body.homex…)` | `html` nằm ngoài `.homex` nên không đọc được biến khung giờ |

  Tổng: `style.css` 5 hex + 1 bo góc, `pub.css` 2, `home.css` 5, file khác 0. Ngoài các chỗ này, màu mới luôn thêm vào biến hoặc bảng màu, không viết hex trong quy tắc.
- **`bangphu.html`** chỉ nạp `assets/bangphu.css` (không có `style.css`), nên không có các biến màu lõi ở trên; thang bo góc `--r-*` được khai báo lại trong file.

## Chuẩn thành phần (chữ, ô nhập, card, shadow, z-index, breakpoint, viền)
Token khai báo ở `:root` của `assets/style.css` (trang công khai cũng nạp file này). `scripts/check.sh` bước 11 chặn thêm giá trị viết thẳng (xem bảng loại đếm ở mục "Kiểm tra trước khi commit"). `game.css`, `geolab.css`, `bangphu.css` chưa chuyển cỡ chữ, shadow, z-index sang token (bảng riêng, ưu tiên thấp); `bangphu.css` không nạp `style.css` nên không có các token này.

Lưu ý khi thêm token: biến khai báo ở `:root` mà trỏ tới biến màu (ví dụ `--x:var(--surface-2)`) được tính một lần ở `:root`, nên **không đổi theo** `body.pub`, `.homex` (khung giờ) hay vùng nào khai báo lại màu. Token chỉ chứa giá trị cố định (px, rem, url, màu cố định); màu theo theme thì viết thẳng `var(--surface-2)`, `var(--line-2)`… trong quy tắc.

- **Chữ:** cỡ `--fs-2xs` 11px (chỉ số trong badge, chấm đếm, nhãn trục biểu đồ; không dùng cho câu), `--fs-xs` 12px (tag, `.pill`, chú thích), `--fs-sm` 13px (meta, nhãn form, chip, bảng dày), `--fs-md` 14px (chữ trong card, danh sách, bảng), `--fs-base` 16px (chữ thân, nút, ô nhập), `--fs-lg` 18px (tiêu đề card, câu hỏi và đáp án đề thi), `--fs-xl` 20px (tiêu đề mục), `--fs-2xl` 24px (tiêu đề màn, popup), `--fs-3xl` 30px (điểm, KPI), `--fs-4xl` 36, `--fs-5xl` 48, `--fs-6xl` 72px (số rất lớn, icon chữ). Tiêu đề hero co giãn: `--fs-display-sm` (22→28px), `--fs-display-md` (24→36px), `--fs-display-lg` (28→44px).
  - Token viết bằng rem (1rem = cỡ chữ trình duyệt, mặc định 16px): người đặt chữ trình duyệt to hơn thì chữ to theo. Không đặt `font-size` cho `html`.
  - Độ đậm chỉ 400, 500, 600, 700, 800 (đúng 5 file Be Vietnam Pro đang nạp; 650/750/850/900 không có file riêng). Vai trò: 400 đoạn văn; 500 chữ thân cần nổi nhẹ; 600 nhãn form, tab, menu; 700 nút, tiêu đề card; 800 tiêu đề màn, số lớn. Có biến `--fw-*` nếu muốn đặt tên.
  - Line-height: `--lh-none` 1 (chỉ số, icon, một dòng không dấu), `--lh-tight` 1.25 (tiêu đề ≥20px), `--lh-snug` 1.4 (chữ UI 12–14px), `--lh-body` 1.6 (đoạn văn, đề thi). Ô nhập và nút dùng px (24px / 20px). Tiếng Việt có dấu chồng: line-height dưới 1.2 đi cùng `overflow:hidden` sẽ cắt dấu.
  - `em`, `%`, `cqw` (cỡ theo khung) không bị đếm. Ngoại lệ giữ px: phím máy tính cầm tay (`.khc*`, `.kt`, `.kr-l`, `.kl-sm`).
- **Ô nhập (input, select, textarea):** token `--ctl-bw` (viền 1.5px), `--ctl-r` (= `--r-md`), `--ctl-pad` (10px 12px), `--ctl-pad-sm` (8px 12px), `--ctl-lh` (24px), `--ctl-lh-sm` (20px). Nền `var(--surface-2)` (đặt trên nền `--surface-2` thì dùng `var(--surface)`), viền `var(--line-2)`, chữ 16px với ô thường (dưới 16px iPhone tự phóng to).
  - Focus: viền `var(--brand)` + `box-shadow:var(--ring)`; trang công khai và màn đăng nhập `/giaovien` dùng viền `var(--blue-2)`.
  - Select trong app có mũi tên chung `var(--sel-arrow)` (đổi theo theme tối và khung giờ tối của trang công khai), `appearance:none`, `padding-right:40px` (cỡ nhỏ 36px). Thêm select mới thì thêm selector vào khối "Ô nhập dùng chung" của `style.css`.
  - Chữ gợi ý của select bắt buộc: `<option value="" disabled selected>` + `required` → chữ `--ink-3` (`select:required:invalid`).
  - Lỗi: JS đặt `aria-invalid="true"` lên ô sai và focus vào ô đó (xem `bad(msg, ô)` trong form đăng ký ở `student.js`); CSS tô viền `--bad` và vòng `var(--ring-bad)`. Khoá: `:disabled` mờ 60%.
  - Ngoại lệ được giữ: `.omr-row input`, `.dh-cen select` (bảng dày, nền tối), `.lv-send input` (ô chat bo pill), `.es-score input` (ô điểm chữ lớn), `.sa input` (ô trả lời chữ 18px).
- **Card:** `.card` nền `--surface`, viền 1px `--line`, bo `--r-lg`, padding 16px, `box-shadow:var(--sh-1)`, hover nhấc 3px với `--sh-3` (khối `.card,.lv-card` cuối `style.css`). Tiêu đề `--fs-lg` 700, mô tả `--fs-md` `--ink-2`, meta `--fs-sm` `--ink-3`. `.panel` padding 24px (điện thoại 16px). Card mới không tự đặt bóng hay hover riêng.
- **Shadow:** nổi `--sh-1` (card, panel), `--sh-2`, `--sh-3` (hover, popup); vòng focus `--ring`, `--ring-bad`; bóng màu thương hiệu dưới nút gradient, chip, nhãn nổi `--sh-brand-sm|brand|brand-lg|brand-xl`, vàng `--sh-gold`; nút `.btn` `--sh-btn`, `--sh-btn-hover`, `.btn.acc` `--sh-btn-acc`, `--sh-btn-acc-hover`. Trang công khai có thang riêng `--s1`, `--s2`, `--s3` (`pub.css`, đổi theo khung giờ trong `home.css`). Bóng trang trí (hero, sân khấu, máy tính cầm tay, bìa sách) còn viết thẳng; thêm mới thì đặt biến.
- **z-index:** 0…10 trong nội bộ một khối thì viết thẳng. Lớp toàn trang dùng biến: `--z-sticky` 20 (thanh trên, đầu bài thi), `--z-nav` 30 (thanh dưới điện thoại), `--z-header` 40 (header công khai, nút nổi, menu thả), `--z-drawer` 50 (menu trượt, nền mờ modal), `--z-pop` 60 (mega menu, thanh lọc nổi), `--z-toast` 80, `--z-overlay` 100 (popup đăng nhập, tooltip), `--z-room` 150 (bảng phụ), `--z-fullscreen` 200 (camera chấm phiếu, lớp phủ bảng phụ), `--z-top` 300 (phóng ảnh bài tự luận), `--z-gate` 2000 (màn chờ video). Cần nằm sát trên/dưới một lớp thì viết `calc(var(--z-header) + 1)`, không đặt số mới.
- **Breakpoint:** mốc chuẩn `max-width` 1100 (máy tính nhỏ), 900 (tablet), 640 (điện thoại, trùng popup), 380px (điện thoại nhỏ); `min-width` dùng 1101 / 901 / 641 / 381. CSS không dùng được biến trong `@media`, nên chuẩn này chỉ ghi ở đây và đếm bằng loại `mq`. Mốc cũ (600, 760, 820, 560…) giữ nguyên; chỉ chuyển khi sửa cả màn đó và kiểm đủ bốn khổ 1440, 768, 390, 360px.
- **Viền:** 1px cho khung, card, đường kẻ bảng; `--ctl-bw` (1.5px) cho ô nhập, `.opt`, chip chọn; 2px cho trạng thái chọn / nhấn mạnh; dày hơn chỉ dùng trang trí (vạch tab, gáy sách). Vòng focus `.btn` 2.5px (mục "Nút").
- **CSS viết trong chuỗi JS** (`style:` trong `teacher.js`, `student.js`, `bangphu.js`, `geolab-*.js`): `scripts/css-count.mjs` không đọc. Khi sửa màn nào thì chuyển `style:` của màn đó sang lớp CSS dùng token. `exam-pdf.js` (bản in PDF) giữ px.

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
10. (Bước 11 trong script) CSS không thêm giá trị viết thẳng: `scripts/css-count.mjs` đếm từng file `assets/*.css` (bỏ khai báo biến, chú thích, `mask-image`, khối `@font-face`) và so với `scripts/css-baseline.json`. Tám loại đếm:

    | Loại | Bị đếm | Cách đúng |
    |---|---|---|
    | `hex` | màu `#…` | biến màu, `color-mix()` (mục "Design tokens") |
    | `radius` | bo góc px khác 0 | `var(--r-*)`, `50%` |
    | `fs` | `font-size` bằng px/rem | `var(--fs-*)`; `em`, `%`, `cqw` không bị đếm |
    | `fw` | `font-weight` ngoài 400/500/600/700/800 | một trong 5 mức đó |
    | `space` | `padding`/`margin`/`gap` lệch thang (1–2px không tính) | 0, 4, 8, 12, 16, 24, 32, 40, 48, 64px |
    | `shadow` | `box-shadow` viết thẳng | `var(--sh-*)`, `var(--ring)` |
    | `z` | `z-index` > 5 hoặc < −1 | `var(--z-*)` |
    | `mq` | `@media` mốc khác 380/640/900/1100 (min 381/641/901/1101) | mốc chuẩn (mục "Breakpoint") |

    Số đếm tăng thì báo lỗi kèm cách sửa; xem chỗ bị đếm bằng `node scripts/css-count.mjs --list assets/<file>.css [loại]`. Số đếm giảm thì chạy `node scripts/css-count.mjs --write` để hạ baseline. **Không tăng baseline** để cho qua, trừ khi thầy đồng ý. Script không đọc CSS viết trong chuỗi JS và thuộc tính gộp `font:`.

Biến dùng chung giữa các file trong `assets/` (`KT`, `OMR`, `KT_CONFIG`) đã khai báo trong `eslint.config.mjs`. Thêm biến toàn cục dùng chung mới thì khai báo ở đó, đừng tắt `no-undef`.
`package.json` chỉ để cài ESLint (dùng **npm**, không dùng yarn/pnpm, không tạo thêm lockfile khác). Web vẫn không có bước build.

## Tra cứu code bằng graphify (nếu máy có)
Có thư mục `graphify-out/` (không commit, mỗi máy tự dựng) thì tra graph trước khi đọc mò từng file. Máy chưa cài graphify thì bỏ qua mục này.
- Đọc `graphify-out/GRAPH_REPORT.md` để biết các cụm chức năng và hàm trung tâm.
- Tìm nhanh: `graphify def <hàm>`, `graphify callers <hàm>`, `graphify outline <file>`, `graphify explain "<hàm>()"`, `graphify chain <từ> <đến>` (đường gọi từ hàm này tới hàm kia, kèm dòng code).
- Trước khi sửa hàm dùng chung (nhất là trong `student.js`, `teacher.js`, `functions/_lib.js`): `graphify affected "<hàm>()"` để xem chỗ nào bị ảnh hưởng. Hàm được gọi từ hàm trung tâm (`render`, `fail`, `renderLogin`…) thì thêm `--depth 1`, vì mặc định 2 tầng sẽ kéo ra gần cả trang. Rồi chạy `graphify callers <hàm>` để có số dòng và đối chiếu bằng ripgrep (`affected` không đối chiếu).
- Graph chỉ thấy lời gọi hàm, không thấy chuỗi ghép tay. Sửa hàm tạo URL hay tên khoá (ví dụ `paperPath()` tạo `/de/...`) thì `rg` thêm chính chuỗi đó (`rg -n '"/de/"' assets functions`): `student.js`, `teacher.js` tự ghép `"/de/" + id`.
- **Graph không thấy hàm gắn vào `KT`** (`KT.toast = …`, `KT.omrTab = async function …`, khoảng 60 hàm trong `core.js`, `ui.js`, `omr-ui.js`…). Các file trong `assets/` gọi nhau chủ yếu qua `KT.*`, nên sửa hàm loại này thì dùng `rg -n 'KT\.toast\(' assets`, đừng tin `graphify callers` (sẽ báo "not found").
- Cạnh `INFERRED` (`indirect_call`) giữa hai file khác nhau thường sai: graph nối theo tên trùng (`grade`, `view`, `el`). Mục "Surprising Connections" trong `GRAPH_REPORT.md` phần lớn là loại này. Cạnh `INFERRED` trong cùng một file (truyền hàm làm callback, `onclick: hàm`) thì đúng.
- Graph chỉ là bản đồ. Vẫn đọc code thật trước khi sửa.
- Sau khi sửa code mà chưa commit: `graphify update .` (không tốn phí). Graph chỉ tự cập nhật sau commit khi máy đã chạy `graphify hook install`.
- Thư viện bên thứ ba (`assets/vendor/`, `assets/katex/`, `*.min.js`) bị loại trong `.graphifyignore`. Thêm thư viện mới thì đặt vào `assets/vendor/`.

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
