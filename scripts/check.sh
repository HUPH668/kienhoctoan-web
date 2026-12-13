#!/bin/sh
# Kiểm tra trước khi commit / deploy. Chạy: sh scripts/check.sh  (hoặc npm run check)
# Chạy ở 3 nơi: agent tự chạy, git pre-commit hook (.githooks/pre-commit), Build command của Cloudflare Pages.
# Có lỗi thì thoát với mã 1: commit bị chặn, Cloudflare không đưa bản đó lên web.
set -u
cd "$(dirname "$0")/.." || exit 1

FAIL=0
fail() { printf '  ✗ %s\n' "$1"; FAIL=1; }
step() { printf '\n▸ %s\n' "$1"; }

# Danh sách file trong repo (gồm cả file vừa git add). Không có git thì tìm trực tiếp.
list_files() {
  if git rev-parse --git-dir >/dev/null 2>&1; then
    git ls-files
  else
    find . -type f -not -path './.git/*' -not -path './node_modules/*' -not -path './.wrangler/*' | sed 's|^\./||'
  fi
}
FILES=$(list_files)

step "1. Cú pháp functions/ (ES module)"
for f in $(printf '%s\n' "$FILES" | grep -E '^functions/.*\.js$'); do
  [ -f "$f" ] || continue
  node --input-type=module --check < "$f" >/dev/null 2>&1 || fail "Lỗi cú pháp: $f (xem: node --input-type=module --check < $f)"
done

step "2. Cú pháp assets/*.js (script thường)"
for f in $(printf '%s\n' "$FILES" | grep -E '^assets/[^/]+\.js$'); do
  [ -f "$f" ] || continue
  node --check "$f" >/dev/null 2>&1 || fail "Lỗi cú pháp: $f (xem: node --check $f)"
done

step "3. Không có file .sql hay .dev.vars trong repo (repo công khai)"
printf '%s\n' "$FILES" | grep -E '\.sql$' | while read -r f; do echo "  ✗ File SQL không được commit: $f"; done
printf '%s\n' "$FILES" | grep -qE '\.sql$' && FAIL=1
printf '%s\n' "$FILES" | grep -qxE '\.dev\.vars|\.env' && fail "Không được commit .dev.vars hay .env (chứa khoá bí mật)"

step "4. Không có khoá bí mật trong code"
# Chỉ bắt mẫu khoá thật, không bắt chữ "service_role" (có trong hướng dẫn). Khoá sb_publishable_ thì được phép.
SECRET_RE='sb_secret_[A-Za-z0-9_-]{8,}|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----'
HITS=$(printf '%s\n' "$FILES" | grep -vxE 'scripts/check\.sh|package-lock\.json' | while read -r f; do
  [ -f "$f" ] && grep -nIE "$SECRET_RE" "$f" 2>/dev/null | cut -d: -f1 | sed "s|^|$f:|"
done)
if [ -n "$HITS" ]; then
  printf '%s\n' "$HITS" | while read -r h; do echo "  ✗ Nghi là khoá bí mật ở ${h} (không in nội dung để tránh lộ khoá)"; done
  FAIL=1
fi

step "5. assets/config.js không trỏ về máy thử"
grep -nE 'localhost|127\.0\.0\.1' assets/config.js >/dev/null 2>&1 && fail "assets/config.js đang chứa localhost/127.0.0.1"

step "6. Macro TeX giống nhau ở assets/core.js và functions/_ui.js"
node -e '
const fs = require("fs");
const keys = (file, start) => {
  const s = fs.readFileSync(file, "utf8"); const i = s.indexOf(start);
  if (i < 0) { console.log("  ✗ Không tìm thấy " + start + " trong " + file); process.exit(1); }
  const rest = s.slice(i); const end = rest.search(/\n\s*\}\)?[;.]/);
  const body = rest.slice(0, end < 0 ? rest.length : end);
  return [...body.matchAll(/"\\\\([A-Za-z]+)"\s*:/g)].map((m) => m[1]).sort();
};
const a = keys("assets/core.js", "const MACROS = {"), b = keys("functions/_ui.js", "const KATEX_MACROS = JSON.stringify({");
const onlyA = a.filter((k) => !b.includes(k)), onlyB = b.filter((k) => !a.includes(k));
if (!a.length) { console.log("  ✗ Không đọc được macro nào"); process.exit(1); }
if (onlyA.length || onlyB.length) {
  if (onlyA.length) console.log("  ✗ Chỉ có trong core.js: \\" + onlyA.join(", \\"));
  if (onlyB.length) console.log("  ✗ Chỉ có trong _ui.js: \\" + onlyB.join(", \\"));
  process.exit(1);
}' || FAIL=1

step "7. File ở gốc repo không bị phục vụ lên web"
# Được phép công khai: các trang và file xác minh IndexNow. _headers do Cloudflare đọc, không phục vụ.
PUBLIC_ROOT='index.html 404.html giaovien.html bangphu.html _headers'
for f in $(printf '%s\n' "$FILES" | grep -v / ); do
  case " $PUBLIC_ROOT " in *" $f "*) continue ;; esac
  case "$f" in kht-indexnow-*.txt) continue ;; esac
  [ -f "functions/$f.js" ] || fail "/$f sẽ bị lộ lên web: thêm functions/$f.js (export { onRequest } from \"./_not-found.js\";)"
done
for d in $(printf '%s\n' "$FILES" | grep / | cut -d/ -f1 | sort -u); do
  case "$d" in assets|functions) continue ;; esac
  [ -f "functions/$d/[[path]].js" ] || fail "/$d/ sẽ bị lộ lên web: thêm functions/$d/[[path]].js (export { onRequest } from \"../_not-found.js\";)"
done

step "8. ESLint (rule trong eslint.config.mjs; cảnh báo không chặn)"
if [ ! -x node_modules/.bin/eslint ] && [ "${CF_PAGES:-}" = "1" ]; then
  npm ci --no-audit --no-fund >/dev/null 2>&1
fi
if [ -x node_modules/.bin/eslint ]; then
  node_modules/.bin/eslint functions assets || FAIL=1
else
  fail "Chưa cài ESLint. Chạy: npm ci"
fi

# Trên Cloudflare Pages: xoá node_modules để không bị đưa lên web cùng trang tĩnh
if [ "${CF_PAGES:-}" = "1" ]; then rm -rf node_modules; fi

if [ "$FAIL" -ne 0 ]; then
  printf '\n✗ Kiểm tra KHÔNG đạt. Sửa các lỗi ở trên rồi chạy lại: sh scripts/check.sh\n'
  exit 1
fi
printf '\n✓ Kiểm tra đạt.\n'
