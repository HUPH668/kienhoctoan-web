// ESLint: chỉ bật rule bắt lỗi thật và vài rule đã thống nhất (no-var, prefer-const, eqeqeq smart).
// Không bật các rule về kiểu viết (curly, no-nested-ternary…). Lý do từng rule: xem AGENTS.md mục "Kiểm tra trước khi commit".
import globals from "globals";

const rules = {
  // Lỗi chắc chắn
  "no-undef": "error",
  "no-dupe-keys": "error",
  "no-dupe-args": "error",
  "no-duplicate-case": "error",
  "no-dupe-else-if": "error",
  "no-dupe-class-members": "error",
  "no-func-assign": "error",
  "no-const-assign": "error",
  "no-import-assign": "error",
  "no-unreachable": "error",
  "no-unsafe-finally": "error",
  "no-unsafe-negation": "error",
  "no-unsafe-optional-chaining": "error",
  "no-self-assign": "error",
  "no-self-compare": "error",
  "use-isnan": "error",
  "valid-typeof": "error",
  "no-cond-assign": "error",
  "getter-return": "error",
  "no-setter-return": "error",
  "no-sparse-arrays": "error",
  "no-unexpected-multiline": "error",
  "for-direction": "error",
  "no-async-promise-executor": "error",
  "no-invalid-regexp": "error",
  "no-empty-character-class": "error",
  "no-loss-of-precision": "error",
  "no-obj-calls": "error",
  "no-shadow-restricted-names": "error",
  "no-this-before-super": "error",
  "no-constant-binary-expression": "error",
  "no-compare-neg-zero": "error",
  "no-control-regex": "error",
  "no-debugger": "error",
  "no-fallthrough": "error",
  "no-case-declarations": "error",
  "no-prototype-builtins": "error",
  "no-useless-catch": "error",
  "no-template-curly-in-string": "error",
  "array-callback-return": "error",
  "no-irregular-whitespace": "error",
  "no-misleading-character-class": "error",
  "radix": "error",
  // Chặn code nguy hiểm / làm hỏng biến có sẵn
  "no-eval": "error",
  "no-implied-eval": "error",
  "no-script-url": "error",
  "no-global-assign": "error",
  "no-extend-native": "error",
  "no-new-wrappers": "error",
  "no-implicit-globals": "error",
  // Đã thống nhất
  "no-var": "error",
  "prefer-const": "error",
  "eqeqeq": ["error", "smart"],
  "no-empty": ["error", { allowEmptyCatch: true }],
  // Code thừa: chỉ cảnh báo, không chặn
  "no-unused-vars": ["warn", { vars: "local", args: "none", caughtErrors: "none" }],
};

export default [
  // katex: thư viện; gamedata.js: sinh từ công cụ ngoài repo
  { ignores: ["assets/katex/**", "assets/vendor/**", "assets/gamedata.js", ".wrangler/**", "node_modules/**"] },
  {
    files: ["functions/**/*.js"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: { ...globals.serviceworker } },
    rules,
  },
  {
    // assets/*.js là script thường (không phải module), dùng chung vài biến toàn cục
    files: ["assets/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: { ...globals.browser, KT: "writable", OMR: "writable", KT_CONFIG: "readonly", module: "readonly" },
    },
    rules,
  },
  // Hằng số tính tích phân (Gauss–Kronrod) ghi đủ chữ số, cố ý
  { files: ["assets/calc.js"], rules: { "no-loss-of-precision": "off" } },
];
