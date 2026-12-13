# Kiến Học Toán – web
Thầy Lê Văn Hùng · 0938829686

Web học Toán lớp 1–12: thư viện đề thi công khai, ứng dụng học sinh, trang giáo viên và AI-GeoLab.

## Web thật
- https://kienhoctoan.vn chạy trên **Cloudflare Pages**. Mỗi lần push nhánh `main`, Cloudflare tự dựng và đưa bản mới lên sau khoảng 1 phút.
- Trang tĩnh, không có bước build. Phần chạy ở máy chủ nằm trong `functions/` (Cloudflare Pages Functions).

## Chạy thử trên máy
```
cp .dev.vars.example .dev.vars   # lần đầu, rồi điền giá trị (không commit file này)
npm ci                           # lần đầu: cài ESLint và bật hook tự chạy scripts/check.sh trước mỗi commit
npx wrangler pages dev . --port 8788
```
Bản chạy thử dùng Supabase thật, nên cẩn thận với các thao tác ghi dữ liệu.

## Hướng dẫn chi tiết
Xem [AGENTS.md](AGENTS.md): cấu trúc mã, quy tắc bắt buộc, lưu ý khi sửa và cách deploy.

<!-- NETLIFY: bắt đầu. Bỏ Netlify thì xoá từ dòng này tới dòng "NETLIFY: kết thúc", rồi xoá file netlify.toml và dòng .netlify/ trong .gitignore. -->
## Trang thử trên Netlify (chưa rõ còn dùng)
- Trước đây, mỗi lần cập nhật `main`, Netlify tự đăng bản mới lên https://kienhoctoan-edu-test.netlify.app (cấu hình trong `netlify.toml`).
- Netlify không chạy `functions/` (định dạng Cloudflare), nên ở đó chỉ có phần trang tĩnh.
- **Đang chờ thầy Hùng xác nhận** có còn dùng trang này không.
<!-- NETLIFY: kết thúc -->
