// Phần giao diện dùng chung cho _ui.js và _home.js: logo, bộ icon, tên ngắn loại đề, tên ngắn của đề.
// KHÔNG import _ui.js hay _home.js ở đây: sẽ tạo lại vòng import (xem AGENTS.md, mục "Lưu ý khi sửa").
import { paperInfo } from "./_lib.js";

/* ---------------- biểu tượng ---------------- */
export const LOGO = `<svg viewBox="0 0 100 100" aria-hidden="true" class="kht-logo"><image href="/assets/logo-mark.webp" width="100" height="100"/></svg>`;
export const I = {
  search: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  user: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20.5c1.6-3.6 4.5-5.2 8-5.2s6.4 1.6 8 5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  down: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  filter: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  x: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  dl: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M4.5 19h15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5h2.6l1.5 4.3-2 1.4a11 11 0 0 0 6.1 6.1l1.4-2 4.3 1.5v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
};

export const KIND_SHORT = {
  GHK1: "Giữa kì 1", CHK1: "Cuối kì 1", GHK2: "Giữa kì 2", CHK2: "Cuối kì 2",
  TS6: "Tuyển sinh 6", TS10: "Tuyển sinh 10", TNTHPT: "Thi thử TN THPT",
  DGNL: "Đánh giá năng lực", HSG: "Học sinh giỏi", CASIO: "Giải toán Casio", BAI: "Theo bài", KHAC: "Đề kiểm tra",
};
// tên ngắn để in lên bìa / thẻ: trường, hoặc tên bài (bỏ "Đề số …", "Toán 11 (Kết nối tri thức)")
export function shortTitle(p) {
  const i = paperInfo(p);
  if (i.school) return i.school;
  return i.orig.replace(/^Đề số\s*\d+\s*[-–]\s*/i, "").replace(/\s*[-–]\s*Toán\s*\d+\s*(\(.*\))?\s*$/i, "").replace(/\s*[-–]\s*Năm học\s*20\d\d.*$/i, "").trim() || i.orig;
}
