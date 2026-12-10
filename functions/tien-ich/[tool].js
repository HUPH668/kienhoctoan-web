// /tien-ich/<tool> : URL sạch chuẩn SEO cho từng công cụ tiện ích
import { siteOrigin, oldHost } from "../_lib.js";
import { notFound } from "../_ui.js";
import { renderToolPage } from "../_tien-ich.js";

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const slug = String((context.params && context.params.tool) || "");
  if (slug === "ai-geolab") return Response.redirect(origin + "/ai-geolab", 301);
  const res = renderToolPage(slug, origin);
  return res || notFound(origin);
}
