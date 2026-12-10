// /tinh/<province-slug> : trang đích SEO tổng hợp đề thi theo Tỉnh / Thành phố
import { renderProvincePage } from "../_tinh.js";

export async function onRequestGet(context) {
  const slug = context.params && context.params.slug;
  return renderProvincePage(context, slug, null);
}
