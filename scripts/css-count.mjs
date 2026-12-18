// Đếm màu hex và bo góc px viết thẳng trong assets/*.css, so với scripts/css-baseline.json.
// Chạy từ scripts/check.sh (bước 11). Không tự chạy tay trừ khi cần ghi lại baseline:
//   node scripts/css-count.mjs           kiểm: báo lỗi nếu số đếm của file nào TĂNG so với baseline
//   node scripts/css-count.mjs --write   ghi baseline = số đếm hiện tại (chỉ dùng khi số đếm GIẢM;
//                                        tăng baseline phải có thầy đồng ý, xem AGENTS.md)
//   node scripts/css-count.mjs --list assets/style.css   in từng chỗ bị đếm của một file
// Không tính: khai báo biến (--ten: …), chú thích /* … */, mask-image, bo góc 0 / % / var(--…).
import fs from "node:fs";

const BASE = "scripts/css-baseline.json";
const files = fs.readdirSync("assets").filter((f) => f.endsWith(".css")).sort().map((f) => "assets/" + f);

const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const RADIUS = /\bborder(?:-(?:top|bottom|start|end)-(?:left|right|start|end))?-radius\s*:\s*([^;}]+)/g;
const PX = /(?:^|[\s(,])(\d*\.?\d+)px\b/g;

// Thay phần không tính bằng khoảng trắng cùng độ dài để giữ đúng số dòng khi --list.
const blank = (m) => m.replace(/[^\n]/g, " ");
function clean(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/--[A-Za-z0-9_-]+\s*:[^;}]*/g, blank)
    // mask-image chỉ dùng độ trong của màu (#000 = hiện, transparent = ẩn), không phải màu hiển thị
    .replace(/(?:-webkit-)?mask(?:-image)?\s*:[^;}]*/g, blank);
}

function count(file) {
  const s = clean(fs.readFileSync(file, "utf8"));
  const hits = [];
  const line = (i) => s.slice(0, i).split("\n").length;
  for (const m of s.matchAll(HEX)) hits.push({ kind: "hex", line: line(m.index), text: m[0] });
  for (const m of s.matchAll(RADIUS)) {
    const raw = [...m[1].matchAll(PX)].some((p) => Number(p[1]) !== 0);
    if (raw) hits.push({ kind: "radius", line: line(m.index), text: m[0].trim() });
  }
  return { hex: hits.filter((h) => h.kind === "hex").length, radius: hits.filter((h) => h.kind === "radius").length, hits };
}

const args = process.argv.slice(2);

if (args[0] === "--list") {
  for (const h of count(args[1]).hits) console.log(`${args[1]}:${h.line}  ${h.kind}  ${h.text}`);
  process.exit(0);
}

const now = {};
for (const f of files) { const c = count(f); now[f] = { hex: c.hex, radius: c.radius }; }

if (args[0] === "--write") {
  fs.writeFileSync(BASE, JSON.stringify(now, null, 2) + "\n");
  console.log("  Đã ghi " + BASE);
  process.exit(0);
}

let base = {};
try { base = JSON.parse(fs.readFileSync(BASE, "utf8")); } catch {
  console.log("  ✗ Không đọc được " + BASE + " (tạo bằng: node scripts/css-count.mjs --write)");
  process.exit(1);
}

let bad = 0;
const lower = [];
for (const f of files) {
  const b = base[f] || { hex: 0, radius: 0 };
  for (const k of ["hex", "radius"]) {
    if (now[f][k] > b[k]) {
      bad = 1;
      const what = k === "hex" ? "màu hex viết thẳng" : "bo góc px viết thẳng";
      const fix = k === "hex" ? "dùng biến màu (var(--brand), var(--ink-2)…; sắc nhạt dùng color-mix())" : "dùng var(--r-xs|sm|md|lg|xl|pill) hoặc 50%";
      console.log(`  ✗ ${f}: ${what} tăng từ ${b[k]} lên ${now[f][k]}. Sửa: ${fix}. Xem chỗ: node scripts/css-count.mjs --list ${f}`);
    } else if (now[f][k] < b[k]) lower.push(`${f} ${k} ${b[k]}→${now[f][k]}`);
  }
}
if (lower.length) console.log("  ℹ Số đếm đã giảm (" + lower.join(", ") + "). Hạ baseline: node scripts/css-count.mjs --write");
process.exit(bad);
