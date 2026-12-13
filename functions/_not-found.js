// File của repo (cấu hình, công cụ, tài liệu) không phục vụ lên web: trả 404 thay cho file tĩnh.
// Thêm file mới ở gốc repo thì tạo một function cùng tên trỏ về đây; scripts/check.sh sẽ nhắc nếu quên.
export const onRequest = () => new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
