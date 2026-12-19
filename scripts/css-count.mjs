// Đếm giá trị viết thẳng (không qua token) trong assets/*.css, so với scripts/css-baseline.json.
// Chạy từ scripts/check.sh (bước 11). Chỗ cũ được giữ; chỉ báo lỗi khi số đếm của một file TĂNG.
//   node scripts/css-count.mjs                         kiểm
//   node scripts/css-count.mjs --write                 ghi baseline = số hiện tại (chỉ dùng khi số GIẢM;
//                                                      tăng baseline phải có thầy đồng ý, xem AGENTS.md)
//   node scripts/css-count.mjs --list assets/style.css [loại]   in từng chỗ bị đếm (loại: hex, radius, fs, fw, space, shadow, z, mq)
// Không tính: khai báo biến (--ten: …), chú thích /* … */, mask-image, khối @font-face.
// Các loại:
//   hex     màu #rgb… viết thẳng                       → var(--brand), var(--ink-2)…, color-mix()
//   radius  bo góc px khác 0                            → var(--r-xs|sm|md|lg|xl|pill) hoặc 50%
//   fs      font-size bằng px/rem                       → var(--fs-2xs … --fs-3xl, --fs-display-*); em, %, cqw không tính
//   fw      font-weight ngoài 400/500/600/700/800       → một trong 5 mức đó (hoặc var(--fw-*))
//   space   padding/margin/gap lệch thang               → 0, 4, 8, 12, 16, 24, 32, 40, 48, 64px (1–2px không tính)
//   shadow  box-shadow viết thẳng                       → var(--sh-1|2|3), var(--ring), var(--sh-*) khác
//   z       z-index lớn hơn 10 (hoặc nhỏ hơn -1)         → var(--z-*); 0…10 trong nội bộ một khối thì được
//   mq      @media với mốc khác 380/640/900/1100        → max-width:380|640|900|1100px, min-width:381|641|901|1101px
import fs from "node:fs";

const BASE = "scripts/css-baseline.json";
const files = fs.readdirSync("assets").filter((f) => f.endsWith(".css")).sort().map((f) => "assets/" + f);

const KINDS = ["hex", "radius", "fs", "fw", "space", "shadow", "z", "mq"];
const LABEL = {
  hex: ["màu hex viết thẳng", "dùng biến màu (var(--brand), var(--ink-2)…; sắc nhạt dùng color-mix())"],
  radius: ["bo góc px viết thẳng", "dùng var(--r-xs|sm|md|lg|xl|pill) hoặc 50%"],
  fs: ["cỡ chữ px/rem viết thẳng", "dùng var(--fs-2xs|xs|sm|md|base|lg|xl|2xl|3xl) hoặc var(--fs-display-*)"],
  fw: ["độ đậm ngoài 400/500/600/700/800", "dùng 400, 500, 600, 700 hoặc 800"],
  space: ["padding/margin/gap lệch thang 4px", "dùng 0, 4, 8, 12, 16, 24, 32, 40, 48, 64px"],
  shadow: ["box-shadow viết thẳng", "dùng var(--sh-1|2|3) hoặc var(--ring)"],
  z: ["z-index viết thẳng lớn hơn 10", "dùng var(--z-*) (xem :root trong style.css)"],
  mq: ["mốc @media ngoài chuẩn", "dùng max-width 380/640/900/1100px (min-width 381/641/901/1101px)"],
};

const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const RADIUS = /\bborder(?:-(?:top|bottom|start|end)-(?:left|right|start|end))?-radius\s*:\s*([^;}]+)/g;
const PX = /(?:^|[\s(,/-])(\d*\.?\d+)px\b/g;
const FS = /(?<![-\w])font-size\s*:\s*([^;}]+)/g;
const FW = /(?<![-\w])font-weight\s*:\s*([^;}]+)/g;
const SPACE = /(?<![-\w])(?:padding|margin)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?\s*:\s*([^;}]+)|(?<![-\w])(?:gap|row-gap|column-gap)\s*:\s*([^;}]+)/g;
const SHADOW = /(?<![-\w])box-shadow\s*:\s*([^;}]+)/g;
const Z = /(?<![-\w])z-index\s*:\s*([^;}]+)/g;
const MQ = /@media[^{]*/g;

const SCALE = new Set([0, 4, 8, 12, 16, 24, 32, 40, 48, 64]);
const FW_OK = new Set(["400", "500", "600", "700", "800", "normal", "bold", "inherit", "initial", "unset"]);
const MQ_OK = new Set(["max:380", "max:640", "max:900", "max:1100", "min:381", "min:641", "min:901", "min:1101"]);

// Thay phần không tính bằng khoảng trắng cùng độ dài để giữ đúng số dòng khi --list.
const blank = (m) => m.replace(/[^\n]/g, " ");
function clean(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    // @font-face khai báo file font (dải font-weight 700 750…), không phải quy tắc hiển thị
    .replace(/@font-face\s*\{[^}]*\}/g, blank)
    .replace(/--[A-Za-z0-9_-]+\s*:[^;}]*/g, blank)
    // mask-image chỉ dùng độ trong của màu (#000 = hiện, transparent = ẩn), không phải màu hiển thị
    .replace(/(?:-webkit-)?mask(?:-image)?\s*:[^;}]*/g, blank);
}
// Bỏ phần var(...) (kể cả fallback) trước khi tìm số
const noVar = (v) => { let s = v, p; do { p = s; s = s.replace(/var\([^()]*\)/g, ""); } while (s !== p); return s; };

function count(file) {
  const s = clean(fs.readFileSync(file, "utf8"));
  const hits = [];
  const line = (i) => s.slice(0, i).split("\n").length;
  const add = (kind, m) => hits.push({ kind, line: line(m.index), text: m[0].trim().replace(/\s+/g, " ") });
  for (const m of s.matchAll(HEX)) add("hex", m);
  for (const m of s.matchAll(RADIUS)) if ([...m[1].matchAll(PX)].some((p) => Number(p[1]) !== 0)) add("radius", m);
  for (const m of s.matchAll(FS)) if (/\d(px|rem)\b/.test(noVar(m[1]))) add("fs", m);
  for (const m of s.matchAll(FW)) {
    const v = m[1].replace(/!important/, "").trim();
    if (!v.startsWith("var(") && !v.split(/\s+/).every((x) => FW_OK.has(x))) add("fw", m);
  }
  for (const m of s.matchAll(SPACE)) {
    const v = noVar(m[1] || m[2]);
    if ([...v.matchAll(PX)].some((p) => { const n = Math.abs(Number(p[1])); return n > 2 && !SCALE.has(n); })) add("space", m);
  }
  for (const m of s.matchAll(SHADOW)) {
    const v = m[1].replace(/!important/, "").trim();
    if (!/^(none|inherit|initial|unset)$/.test(v) && noVar(v).replace(/[\s,]/g, "") !== "") add("shadow", m);
  }
  for (const m of s.matchAll(Z)) { const n = Number(m[1].replace(/!important/, "").trim()); if (Number.isFinite(n) && (n > 10 || n < -1)) add("z", m); }
  for (const m of s.matchAll(MQ)) {
    for (const w of m[0].matchAll(/(max|min)-width\s*:\s*(\d+)px/g)) if (!MQ_OK.has(w[1] + ":" + w[2])) { add("mq", m); break; }
  }
  const out = { hits };
  for (const k of KINDS) out[k] = hits.filter((h) => h.kind === k).length;
  return out;
}

const args = process.argv.slice(2);

if (args[0] === "--list") {
  if (!args[1]) { console.log("Cách dùng: node scripts/css-count.mjs --list assets/<file>.css [loại]"); process.exit(1); }
  for (const h of count(args[1]).hits) if (!args[2] || h.kind === args[2]) console.log(`${args[1]}:${h.line}  ${h.kind}  ${h.text}`);
  process.exit(0);
}

const now = {};
for (const f of files) { const c = count(f); now[f] = Object.fromEntries(KINDS.map((k) => [k, c[k]])); }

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
  const b = base[f] || {};
  for (const k of KINDS) {
    const was = b[k] ?? 0;
    if (now[f][k] > was) {
      bad = 1;
      console.log(`  ✗ ${f}: ${LABEL[k][0]} tăng từ ${was} lên ${now[f][k]}. Sửa: ${LABEL[k][1]}. Xem chỗ: node scripts/css-count.mjs --list ${f} ${k}`);
    } else if (now[f][k] < was) lower.push(`${f} ${k} ${was}→${now[f][k]}`);
  }
}
if (lower.length) console.log("  ℹ Số đếm đã giảm (" + lower.join(", ") + "). Hạ baseline: node scripts/css-count.mjs --write");
process.exit(bad);
