# Kiến Học Toán – hướng dẫn cho trợ lý lập trình (Antigravity, Claude…)

Web học Toán 6–12 của thầy Lê Văn Hùng: https://kienhoctoan.vn
Trả lời và viết chữ trên giao diện bằng **tiếng Việt**, giọng thân thiện với học sinh.

## Quy tắc bắt buộc
- **Chỉ đưa lên (commit + push `main`) khi thầy nói "deploy".** Mỗi lần push là Cloudflare tự dựng và đưa lên web thật, và số lượt dựng có hạn. Trước đó chỉ sửa trên máy và cho thầy xem.
- **Không bao giờ** đưa khoá `service_role`, mật khẩu hay khoá API vào mã nguồn. `assets/config.js` chỉ chứa khoá publishable (công khai được).
- **Đáp án và lời giải chỉ nằm ở máy chủ.** Trang công khai chỉ hiện câu hỏi. Đừng viết RPC hay mã nào trả đáp án cho khách chưa đăng nhập.
- Cơ sở dữ liệu chỉ là dự án Supabase `zzsmzgapalhlnynkxidk`. Không đụng tới dự án hay tài khoản "kien-edu".
- **Không đưa file SQL vào kho mã này** (repo công khai). Các file SQL để riêng trên máy thầy. Thầy tự chạy SQL trong Supabase SQL Editor.
- Đừng sửa `assets/config.js` để trỏ về máy thử (`localhost`) rồi commit.

## Cấu trúc
- Trang tĩnh, không có bước build: `index.html` (học sinh), `giaovien.html` (giáo viên), `bangphu.html` (bảng phụ).
- `assets/`:
  - `core.js`: gọi Supabase (`KT.api`), modal, `KT.typeset` cho KaTeX và các macro TeX riêng.
  - `student.js`: ứng dụng học sinh. Khung đăng nhập nổi gồm `authOpen`, `renderLogin`, `renderRegister`.
  - `teacher.js`, `shop.js`: trang giáo viên, ví điểm và nạp điểm.
  - `essay.js`: tự luận. `omr*.js`: phiếu tô.
  - `style.css`: giao diện ứng dụng. `pub.css` + `pub.js`: phần công khai (nhà sách).
- `functions/` (Cloudflare Pages Functions, ES module):
  - `_lib.js`: hằng số, `rpc()`, `paperInfo()` để tách tên trường và năm học từ tiêu đề, `allPapers()` có bộ nhớ đệm 10 phút, `isJunk()`, `oldHost()` để chuyển `pages.dev`/`www` về `kienhoctoan.vn`, `VER`/`bust()` để gắn `?v=` vào css/js.
  - `_ui.js`: đầu trang, chân trang, bìa sách `cover()`, `bookCard()`, `library()` gồm bộ lọc, sắp xếp và phân trang, `page()`, macro KaTeX.
  - `index.js`: trang chủ "/". Lấy `index.html` rồi thay `<!--PORTAL_HEAD-->`, `<!--PORTAL_MAIN-->` và `<!--PORTAL_FOOT-->`.
  - `thu-vien.js`: thư viện. `de/[slug].js`: `/de/lop-N` và trang đề `/de/<tên>-<mã 12 kí tự>`. `api/goi-y.js`: gợi ý tìm kiếm. `sitemap.xml.js`, `robots.txt.js`.
- RPC công khai (khoá anon) gồm `pub_papers`, `pub_paper`, `pub_paper_stats`. Các RPC khác cần đăng nhập.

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
Khoảng 1 phút sau, mở https://kienhoctoan.vn để kiểm tra. Trình duyệt luôn lấy bản mới vì css/js có `?v=<commit>`. Riêng `giaovien.html` chưa có cơ chế này.
