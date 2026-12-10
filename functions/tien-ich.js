// /tien-ich : danh mục tiện ích + chuyển hướng 301 các đường dẫn ?cong-cu=... cũ sang URL sạch chuẩn SEO
import { siteOrigin, oldHost, html, breadcrumbLd, BRAND } from "./_lib.js";
import { page } from "./_ui.js";
import { OLD_TOOL_REDIRECT, hubView } from "./_tien-ich.js";

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const url = new URL(context.request.url);
  const oldTool = url.searchParams.get("cong-cu") || "";
  if (OLD_TOOL_REDIRECT[oldTool]) {
    return Response.redirect(origin + OLD_TOOL_REDIRECT[oldTool], 301);
  }
  return html(page({
    title: `Tiện ích học tập online miễn phí – Máy tính fx-580VN X, Bảng phụ, Phiếu rèn chữ | ${BRAND.name}`,
    desc: `Danh mục tiện ích học tập miễn phí của ${BRAND.name}: máy tính khoa học fx-580VN X online, bảng phụ vẽ hình 2D/3D và công cụ tạo phiếu rèn chữ 4 ô ly Tiểu học xuất PDF.`,
    path: "/tien-ich", origin, image: "/assets/about-ecosystem.jpg", body: hubView(), active: "tools",
    jsonld: [breadcrumbLd(origin, [["Trang chủ", "/"], ["Tiện ích", "/tien-ich"]])],
  }), 200, 600);
}
