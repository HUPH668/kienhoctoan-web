// /de -> đã gộp vào /thu-vien (giữ bộ lọc nếu có)
export async function onRequestGet(context) {
  const u = new URL(context.request.url);
  return Response.redirect(u.origin + "/thu-vien" + u.search, 301);
}
