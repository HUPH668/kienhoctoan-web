// /tinh/<province-slug>/toan-<6..12> : trang đích SEO đề thi theo Tỉnh/TP × Khối lớp
import { siteOrigin, oldHost, GRADES } from "../../_lib.js";
import { notFound } from "../../_ui.js";
import { renderProvincePage } from "../../_tinh.js";

export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const slug = String((context.params && context.params.slug) || "").trim().toLowerCase();
  const gradeSeg = String((context.params && context.params.grade) || "").trim().toLowerCase();
  const m = gradeSeg.match(/^(?:toan|lop)-(\d{1,2})$/);
  const g = m ? +m[1] : 0;
  if (!g || !GRADES.includes(g)) return notFound(origin);
  if (gradeSeg.startsWith("lop-")) {
    const u = new URL(context.request.url);
    return Response.redirect(`${origin}/tinh/${slug}/toan-${g}${u.search}`, 301);
  }
  return renderProvincePage(context, slug, g);
}
