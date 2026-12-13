// README.md là tài liệu cho repo, không phục vụ lên web: trả 404 thay cho file tĩnh.
export const onRequest = () => new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
