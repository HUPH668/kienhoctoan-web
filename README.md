# Kiến Học Toán – web

Web học Toán lớp 1–12 của thầy Lê Văn Hùng: thư viện đề thi công khai, ứng dụng học sinh, trang giáo viên, bảng phụ và AI-GeoLab.
Web thật: https://kienhoctoan.vn

> README này dành cho người phát triển. Quy tắc chi tiết cho trợ lý lập trình (Antigravity, Claude…) nằm trong [AGENTS.md](AGENTS.md).

## Mục lục
- [Tính năng chính](#tính-năng-chính)
- [Công nghệ và kiến trúc](#công-nghệ-và-kiến-trúc)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Yêu cầu cài đặt](#yêu-cầu-cài-đặt)
- [Chạy thử trên máy](#chạy-thử-trên-máy)
- [Biến môi trường](#biến-môi-trường)
- [Kiểm tra code](#kiểm-tra-code)
- [Deploy](#deploy)
- [Quy tắc quan trọng](#quy-tắc-quan-trọng)
- [Đóng góp](#đóng-góp)
- [Liên hệ](#liên-hệ)

## Tính năng chính

| Phần | Đường dẫn | Dành cho |
|---|---|---|
| Thư viện đề thi công khai (nhà sách, trang đề, trang theo lớp / loại đề / tỉnh, bộ đề) | `/`, `/thu-vien`, `/de/…`, `/tinh/…`, `/bo-de/…` | Mọi người, không cần đăng nhập |
| Tiện ích: máy tính khoa học, bảng phụ vẽ hình, tạo phiếu rèn chữ | `/tien-ich`, `/tien-ich/<tên>` | Mọi người |
| Ứng dụng học sinh: làm đề, luyện chương / bài, tự luận, phiếu tô, khoá học, trò chơi | `/` (sau khi đăng nhập) | Học sinh |
| Trang giáo viên: quản lý đề, học sinh, ví điểm | `/giaovien` | Giáo viên |
| Bảng phụ | `/bangphu` | Giáo viên |
| AI-GeoLab: phòng thí nghiệm hình học có trợ lý AI (nghiên cứu lớp 8) | `/ai-geolab` | Học sinh trong nhóm nghiên cứu, giáo viên |

## Công nghệ và kiến trúc

```
Trình duyệt
   │
   ▼
Cloudflare Pages ── trang tĩnh (index.html, giaovien.html, bangphu.html, assets/)
   │                └─ functions/ (Pages Functions): trang công khai, SEO, sitemap, /api/*
   ▼
Supabase (Postgres + RPC, Auth, Edge Function chấm tự luận)
```

- **Không có bước build.** Cloudflare phục vụ nguyên thư mục gốc của repo và tự biên dịch `functions/`.
- Giao diện: HTML, CSS, JavaScript thuần; KaTeX để hiển thị công thức.
- Máy chủ: Cloudflare Pages Functions (ES module).
- Dữ liệu: Supabase. Trình duyệt và Functions chỉ dùng khoá publishable. **Mã SQL không nằm trong repo này** (repo công khai).

## Cấu trúc thư mục

```
.
├── index.html            Trang chủ công khai + ứng dụng học sinh
├── giaovien.html         Trang giáo viên
├── bangphu.html          Bảng phụ
├── 404.html              Trang không tìm thấy
├── _headers              Header cache và bảo mật của Cloudflare
├── assets/               CSS, JS, phông chữ, KaTeX, hình ảnh
│   ├── core.js           Gọi Supabase, modal, KaTeX + macro TeX
│   ├── student.js        Ứng dụng học sinh
│   ├── teacher.js        Trang giáo viên
│   ├── pub.js, pub.css   Phần công khai (nhà sách)
│   ├── geolab-*.js       AI-GeoLab
│   ├── head.js           Chạy sớm trong <head>: chuyển địa chỉ cũ, tránh nháy trang
│   ├── vendor/           Thư viện ngoài chép vào repo (SheetJS xuất Excel)
│   └── …                 Tự luận, phiếu tô, khoá học, trò chơi, tiện ích
├── functions/            Cloudflare Pages Functions (file bắt đầu bằng _ là module dùng chung)
│   ├── _lib.js, _ui.js   Hàm dùng chung, khung trang công khai
│   ├── de/, tinh/, bo-de/, tien-ich/   Trang công khai theo đường dẫn
│   ├── api/              /api/goi-y, /api/dang-ky, /api/dang-nhap, /api/luot-xem, /api/geolab-*, /api/indexnow
│   └── sitemap*.xml.js, robots.txt.js
├── scripts/check.sh      Kiểm tra trước khi commit
├── .githooks/pre-commit  Hook gọi scripts/check.sh
├── eslint.config.mjs     Rule ESLint
├── .dev.vars.example     Mẫu biến môi trường (chỉ tên, không có giá trị)
├── system-catalogue.yml  Mô tả hệ thống (định dạng Backstage)
└── AGENTS.md             Hướng dẫn cho trợ lý lập trình
```

Chi tiết từng file: xem mục "Cấu trúc" trong [AGENTS.md](AGENTS.md).

## Yêu cầu cài đặt
- **Git**.
- **Node.js** (có sẵn npm). Dùng npm, không dùng yarn / pnpm.
- **Wrangler** (CLI của Cloudflare): chạy qua `npx`, không cần cài riêng.
- Để deploy: quyền push nhánh `main` của repo trên GitHub.
- Để đặt biến môi trường thật: quyền vào dự án Cloudflare Pages `kienhoctoan`.

## Chạy thử trên máy
```
npm ci                           # lần đầu: cài ESLint và bật hook kiểm tra trước mỗi commit
cp .dev.vars.example .dev.vars   # lần đầu, rồi điền giá trị (không commit file này)
npx wrangler pages dev . --port 8788
```
Mở http://localhost:8788. Wrangler chạy cả trang tĩnh lẫn `functions/`.

> **Cẩn thận:** bản chạy thử dùng **Supabase thật**. Đăng ký, nộp bài và các thao tác ghi khác đều tạo dữ liệu thật.

## Biến môi trường
- Bản thật đặt trong Cloudflare Pages → `kienhoctoan` → Settings → Variables and Secrets.
- Chạy thử trên máy: chép `.dev.vars.example` thành `.dev.vars` rồi điền giá trị.
- Tên và ý nghĩa từng biến ghi trong [.dev.vars.example](.dev.vars.example):

| Nhóm | Biến | Thiếu thì sao |
|---|---|---|
| Đăng ký học sinh online | `TURNSTILE_SECRET`, `REG_DB_KEY` | Đăng ký online báo "đang bảo trì" |
| IndexNow | `INDEXNOW_SECRET` | `POST /api/indexnow` trả 503 |
| AI-GeoLab | `GEOLAB_PASSCODE`, `GEOLAB_TEACHER_PASSCODE`, `GEOLAB_SESSION_SECRET`, `GEOLAB_DB_KEY`, `GEOLAB_DB_TEACHER_KEY`, `TURNSTILE_SECRET` | `/ai-geolab` từ chối đăng nhập |
| AI-GeoLab (tuỳ chọn) | `GEOLAB_AI_MODE`, `GEOLAB_IPS_CLASSES` | Dùng mặc định |
| Trợ lý AI (tuỳ chọn) | `AI_PROVIDER`, `AI_API_KEY` (hoặc `GEMINI_API_KEY` / `OPENAI_API_KEY`), `AI_MODEL`, `AI_BASE_URL` | Dùng bộ trả lời có sẵn |
| Chung (tuỳ chọn) | `SUPABASE_URL`, `SUPABASE_KEY`, `SITE_ORIGIN` | Dùng giá trị trong `functions/_lib.js` / địa chỉ đang mở |

Thêm biến mới thì ghi **tên** vào `.dev.vars.example`. Không bao giờ ghi giá trị thật vào repo.

## Kiểm tra code
```
npm run check    # = sh scripts/check.sh: kiểm tra đầy đủ
npm run lint     # chỉ chạy ESLint
```
- Sau `npm ci`, mỗi lần `git commit` sẽ tự chạy `scripts/check.sh`. Có lỗi thì commit bị chặn.
- Script kiểm tra: cú pháp JS, không có file `.sql` / `.dev.vars` / `.env`, không có khoá bí mật, `assets/config.js` không trỏ về `localhost`, macro TeX khớp ở hai nơi, file mới ở gốc repo đã được chặn khỏi web, không có script viết thẳng trong trang (`<script>` không có `src`, `onclick=`…), CSP giống nhau ở `functions/_lib.js` và `_headers`, và ESLint.
- Cảnh báo ESLint không chặn commit, lỗi thì chặn. Không dùng `git commit --no-verify` hay tắt rule để cho qua.
- Chưa có test tự động và chưa có CI. Sau khi sửa giao diện, kiểm tra tay ở các khổ 1440, 768, 390 và 360 px.

## Deploy
Mỗi lần push nhánh `main`, Cloudflare Pages tự đưa bản mới lên https://kienhoctoan.vn sau khoảng 1 phút. **Push `main` là lên web thật ngay**; không có bản staging.

```
git pull --rebase
sh scripts/check.sh
git add <các file đã sửa>
git commit -m "<mô tả bằng tiếng Việt>"
git push origin main
```

- Sau khi push: mở https://kienhoctoan.vn kiểm tra, và xem Cloudflare Pages → Deployments để chắc bản dựng thành công (bản dựng lỗi thì web vẫn chạy bản cũ).
- css/js trong `assets/` được tự gắn `?v=<commit>`, nên trình duyệt luôn lấy bản mới. Không ghi `?v=` bằng tay.
- **Quay lại bản trước:** `git revert <commit>` rồi push, hoặc Cloudflare Pages → Deployments → chọn bản cũ → Rollback.

## Quy tắc quan trọng
- **Không đưa bí mật vào repo** (repo công khai): không khoá `service_role`, mật khẩu, khoá API. `assets/config.js` chỉ chứa khoá publishable.
- **Không đưa file SQL vào repo.** SQL để riêng và chạy trong Supabase SQL Editor.
- **Đáp án và lời giải chỉ nằm ở máy chủ.** Trang công khai chỉ hiện câu hỏi.
- **File mới ở gốc repo sẽ bị phục vụ công khai** trừ khi có function chặn (`scripts/check.sh` báo file cần tạo).
- Macro TeX khai báo ở hai nơi (`assets/core.js` và `functions/_ui.js`): thêm macro thì sửa cả hai.
- Không dựng số liệu giả (lượt xem, lượt tải), không làm nút bấm không có chức năng.
- Không viết script thẳng trong HTML (`<script>…</script>`, `onclick="…"`): đặt code trong `assets/*.js`. Thư viện ngoài để trong `assets/vendor/`.
- **CSP** (chặn thật): dùng host ngoài mới (ảnh, video, API…) thì thêm vào `CSP` trong `functions/_lib.js` **và** dòng `Content-Security-Policy` trong `_headers` (phải giống hệt), nếu không nội dung đó sẽ bị chặn.

Đầy đủ: [AGENTS.md](AGENTS.md).

## Đóng góp
- Làm việc trực tiếp trên nhánh `main`, không dùng pull request.
- Chỉ push khi thầy Hùng đồng ý đưa lên.
- Viết commit message bằng tiếng Việt, mô tả thay đổi.
- Chữ trên giao diện viết bằng tiếng Việt, giọng thân thiện với học sinh.

## Liên hệ
- Chủ sở hữu: thầy Lê Văn Hùng (GitHub `huph668`) · 0938829686
- Đồng quản lý: GitHub `dinhthi147`
