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

## Cấu trúc
- Trang tĩnh, không có bước build: `index.html` (trang chủ công khai và ứng dụng học sinh), `giaovien.html` (giáo viên), `bangphu.html` (bảng phụ).
- `assets/`:
  - `core.js`: gọi Supabase (`KT.api`), modal, `KT.typeset` cho KaTeX và các macro TeX riêng.
  - `student.js`: ứng dụng học sinh. Khung đăng nhập nổi gồm `authOpen`, `renderLogin`, `renderRegister`.
  - `teacher.js`, `shop.js`: trang giáo viên, ví điểm và nạp điểm.
  - `essay.js`: tự luận. `omr*.js`: phiếu tô. `exam-pdf.js`, `tex-import.js`: xuất PDF và nhập đề TeX.
  - `courses.js`, `curriculum.js`: khoá học và chương trình. `game*.js`: trò chơi (`gamedata.js` sinh từ công cụ ngoài repo).
  - `geolab-*.js`, `geolab.css`: AI-GeoLab. `calc.js`, `luyen-chu.js`, `bangphu.*`: các tiện ích.
  - `style.css`: giao diện ứng dụng. `pub.css` + `pub.js`: phần công khai (nhà sách).
- `functions/` (Cloudflare Pages Functions, ES module). File bắt đầu bằng `_` là module dùng chung, không phải đường dẫn:
  - `_lib.js`: hằng số, `rpc()`, `paperInfo()` để tách tên trường và năm học từ tiêu đề, `allPapers()` có bộ nhớ đệm 10 phút, `isJunk()`, `oldHost()` để chuyển `pages.dev`/`www` về `kienhoctoan.vn`, `VER`/`bust()` để gắn `?v=` vào css/js, `SEC_HEADERS`.
  - `_ui.js`: đầu trang, chân trang, bìa sách `cover()`, `bookCard()`, `library()` gồm bộ lọc, sắp xếp và phân trang, `page()`, macro KaTeX.
  - `_seo-content.js`, `_tinh.js`, `_tien-ich.js`: nội dung SEO cho trang danh mục, trang tỉnh/thành và trang tiện ích. `_geolab-auth.js`: đăng nhập AI-GeoLab bằng cookie ký HMAC.
  - `index.js`: trang chủ "/". Lấy `index.html` rồi thay `<!--PORTAL_HEAD-->`, `<!--PORTAL_MAIN-->` và `<!--PORTAL_FOOT-->`.
  - `thu-vien.js`: thư viện. `de/[slug].js`: `/de/lop-N` và trang đề `/de/<tên>-<mã 12 kí tự>`. `de/[slug]/[kind].js`: lớp × loại đề. `tinh/`: trang theo tỉnh/thành. `bo-de/[slug].js`: bộ đề. `tien-ich.js`, `tien-ich/[tool].js`: tiện ích. `gioi-thieu.js`: giới thiệu. `ai-geolab.js`: cổng AI-GeoLab.
  - `api/`: `goi-y.js` (gợi ý tìm kiếm), `dang-ky.js` (đăng ký học sinh, có Turnstile), `luot-xem.js` (đếm lượt xem), `geolab-data.js`, `geolab-ai.js`, `indexnow.js`.
  - `sitemap.xml.js` là sitemap index trỏ tới `sitemap-pages.xml.js`, `sitemap-categories.xml.js`, `sitemap-papers.xml.js`. `robots.txt.js` chặn `/giaovien` và `/bangphu`.
  - `README.md.js`, `AGENTS.md.js`, `system-catalogue.yml.js`: trả 404 để các file tài liệu ở gốc repo không hiện lên web. Thêm file tài liệu mới ở gốc thì chặn theo cùng cách.
- RPC công khai mà Functions gọi bằng khoá publishable: `pub_papers`, `pub_paper`, `pub_banners`, `pub_collections`, `pub_track_view`. Các RPC khác cần đăng nhập.
- Biến môi trường (chỉ ghi tên, đặt trong Cloudflare Pages; chạy thử trên máy thì chép `.dev.vars.example` thành `.dev.vars`): `AI_*`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `GEOLAB_*`, `REG_DB_KEY`, `TURNSTILE_SECRET`, `INDEXNOW_SECRET`, và các biến tuỳ chọn `SUPABASE_URL`, `SUPABASE_KEY`, `SITE_ORIGIN`. Ý nghĩa từng biến ghi trong `.dev.vars.example`. Thêm biến mới thì ghi tên vào file đó (không ghi giá trị).

## Lưu ý khi sửa
- **Trùng tên class:** `style.css` đã dùng nhiều tên ngắn như `.dd`, `.hero`, `.bg`, `.gl`, `.fg`, `.big`, `.lg`. Class mới cho phần công khai phải có tiền tố riêng (`hd-`, `hx-`, `bk-`, `cv-`, `nv-`…). Trước khi thêm, grep `style.css` để kiểm tra.
- Kiểm tra cú pháp Functions bằng chế độ module: `node --input-type=module --check < functions/_ui.js`. Lệnh `node --check` thường có thể báo sai.
- Phần công khai luôn dùng giao diện sáng. Các biến màu nằm trong `body.pub, body:not(.in)` trong `pub.css`.
- **Macro TeX** như `\heva`, `\hoac`, `\vv`, `\R` được khai báo ở **hai nơi**: `assets/core.js` (MACROS) và `functions/_ui.js` (KATEX_MACROS). Thêm macro mới thì sửa cả hai.
- Tiêu đề đề thi có nhiều kiểu đặt tên, ví dụ "ĐỀ KIỂM TRA … TRƯỜNG X (2025 - 2026)", "CHK1 T11 THPT X", "ĐỀ THI GHK1 TOÁN 10 X 2025". Sửa `paperInfo()` thì đổi `slug`. Đường dẫn cũ vẫn tự chuyển (301) theo mã đề.
- Đề có tiêu đề bắt đầu bằng `LocCauHoiID` là file rác do công cụ tự sinh, đã bị lọc qua `isJunk()`.
- Không dựng số liệu giả như lượt xem hay lượt tải, và không làm nút bấm không có chức năng.
- Kiểm tra giao diện ở các khổ 1440, 768, 390 và 360 px: không được tràn ngang.

## Chạy thử trên máy
```
npx wrangler pages dev . --port 8788
```
Wrangler chạy cả trang tĩnh lẫn `functions/` và dùng Supabase thật qua khoá publishable trong `functions/_lib.js` và `assets/config.js`. Khi thử, cẩn thận với các thao tác ghi dữ liệu như đăng ký hay nộp bài, vì đó là dữ liệu thật.

## Đưa lên (chỉ khi thầy nói "deploy")
```
git pull --rebase
git add <các file đã sửa>
git commit -m "<mô tả tiếng Việt>"
git push origin main
```
Khoảng 1 phút sau, mở https://kienhoctoan.vn để kiểm tra. Với các trang do Functions tạo (kể cả "/"), trình duyệt luôn lấy bản mới vì css/js được gắn `?v=<commit>`. Riêng `giaovien.html` và `bangphu.html` ghi tay `?v=YYYYMMDDx`: sửa css/js dùng ở hai trang này thì phải tăng số đó.
