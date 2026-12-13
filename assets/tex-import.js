/* Bộ phân tích file đề thi LaTeX (chuẩn ex_test: \begin{ex}...\end{ex}) chạy trực tiếp trên trình duyệt
   cho mục Quản lí đề thi trong trang Quản trị. Hỗ trợ MC (\choice), TF (\choiceTF), SA (\shortans),
   lời giải (\loigiai) và tự nhận diện khối lớp, loại đề, chủ đề hot (ĐGNL, Tuyển sinh 6/10, Cấu trúc Sở/Tỉnh…). */
(function (global) {
  "use strict";

  const PROVINCES = [
    "TP. Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "Hải Phòng", "Cần Thơ", "Huế",
    "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Đắk Lắk", "Điện Biên",
    "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Tĩnh", "Hưng Yên", "Khánh Hoà",
    "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình",
    "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh",
    "Thái Nguyên", "Thanh Hoá", "Tuyên Quang", "Vĩnh Long"
  ];

  const SCOPE_OPTIONS = [
    ["", "Đề thường / cấp trường"],
    ["PROVINCE", "Đề chung Sở GD&ĐT"],
    ["STRUCT", "Cấu trúc / Tham khảo Sở GD"]
  ];

  const PROVINCE_RULES = [
    ["TP. Hồ Chí Minh", /tp\.?\s*hcm|\btphcm\b|\bhcm\b|ho chi minh|sai gon|binh duong|ba ria|vung tau/],
    ["Hà Nội", /ha noi|\bhn\b(?=\s*[-–_.]|\s*20\d\d)/],
    ["Đà Nẵng", /da nang|quang nam/],
    ["Hải Phòng", /hai phong|hai duong/],
    ["Cần Thơ", /can tho|hau giang|soc trang/],
    ["Huế", /thua thien hue|\bhue\b/],
    ["An Giang", /an giang|kien giang/],
    ["Bắc Ninh", /bac ninh|bac giang/],
    ["Cà Mau", /ca mau|bac lieu/],
    ["Cao Bằng", /cao bang/],
    ["Đắk Lắk", /dak\s*lak|dac\s*lac|phu yen/],
    ["Điện Biên", /dien bien/],
    ["Đồng Nai", /dong nai|binh phuoc/],
    ["Đồng Tháp", /dong thap|tien giang/],
    ["Gia Lai", /gia lai|binh dinh/],
    ["Hà Tĩnh", /ha tinh/],
    ["Hưng Yên", /hung yen|thai binh/],
    ["Khánh Hoà", /khanh hoa|ninh thuan/],
    ["Lai Châu", /lai chau/],
    ["Lâm Đồng", /lam dong|dak\s*nong|binh thuan/],
    ["Lạng Sơn", /lang son/],
    ["Lào Cai", /lao cai|yen bai/],
    ["Nghệ An", /nghe an/],
    ["Ninh Bình", /ninh binh|ha nam|nam dinh/],
    ["Phú Thọ", /phu tho|vinh phuc|hoa binh/],
    ["Quảng Ngãi", /quang ngai|kon tum/],
    ["Quảng Ninh", /quang ninh/],
    ["Quảng Trị", /quang tri|quang binh/],
    ["Sơn La", /son la/],
    ["Tây Ninh", /tay ninh|long an/],
    ["Thái Nguyên", /thai nguyen|bac kan/],
    ["Thanh Hoá", /thanh hoa/],
    ["Tuyên Quang", /tuyen quang|ha giang/],
    ["Vĩnh Long", /vinh long|ben tre|tra vinh/]
  ];

  function detectProvinceAndScope(hayRaw) {
    const hay = fold(hayRaw);
    let province = "";
    for (let i = 0; i < PROVINCE_RULES.length; i++) {
      if (PROVINCE_RULES[i][1].test(hay)) {
        province = PROVINCE_RULES[i][0];
        break;
      }
    }
    let scope = "";
    const isSo = /so\s*gd|so\s*giao\s*duc|sogd/.test(hay);
    const isStruct = /cau\s*truc|tham\s*khao|minh\s*hoa|de\s*mau/.test(hay);
    if (isStruct && (province || isSo)) scope = "STRUCT";
    else if (isSo || /de\s*chung\s*(?:so|tinh|thanh pho)/.test(hay)) scope = "PROVINCE";
    return { province: province, scope: scope };
  }

  const HOT_PRESETS = [
    "Cấu trúc TP.HCM",
    "Cấu trúc Hà Nội",
    "Đề Sở GD",
    "Tuyển sinh lớp 6",
    "Trần Đại Nghĩa",
    "Hà Nội - Amsterdam",
    "Chất lượng cao",
    "Tuyển sinh lớp 10",
    "Chuyên Toán",
    "ĐGNL ĐHQG TP.HCM",
    "ĐGNL ĐHQG Hà Nội",
    "ĐGTD Bách Khoa",
    "Giải toán Casio",
    "Casio",
    "Đề minh hoạ 2026"
  ];

  /* Băm hex 12 kí tự ổn định để tránh trùng mã khi tải lại cùng 1 đề */
  function hashHex12(str) {
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
    }
    return (h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0")).slice(0, 12);
  }

  function fold(s) {
    return String(s || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d")
      .toLowerCase();
  }

  /* Đọc nhóm {...} cân bằng dấu ngoặc, bỏ qua \{ và \} */
  function readBrace(s, start) {
    let i = start;
    while (i < s.length && /\s/.test(s[i])) i++;
    if (s[i] !== "{") return null;
    let depth = 0; const from = i + 1;
    for (; i < s.length; i++) {
      if (s[i] === "\\" && i + 1 < s.length) { i++; continue; }
      if (s[i] === "{") depth++;
      else if (s[i] === "}") {
        depth--;
        if (depth === 0) return { val: s.slice(from, i), end: i + 1 };
      }
    }
    return null;
  }

  /* Bỏ tuỳ chọn [...] đứng ngay sau lệnh (VD: \choice[2], \shortans[oly]) */
  function skipOpt(s, start) {
    let i = start;
    while (i < s.length && /\s/.test(s[i])) i++;
    if (s[i] !== "[") return start;
    let depth = 0;
    for (; i < s.length; i++) {
      if (s[i] === "\\" && i + 1 < s.length) { i++; continue; }
      if (s[i] === "[") depth++;
      else if (s[i] === "]") { depth--; if (depth === 0) return i + 1; }
    }
    return start;
  }

  /* Bỏ chú thích % ở từng dòng (trừ \%), giữ riêng mã ID ex_test %[2D1H1-1] */
  function stripComments(tex) {
    return tex.split(/\r?\n/).map(function (line) {
      if (/^\s*%\[[0-9A-Za-z-]+\]/.test(line)) return line;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === "\\" && i + 1 < line.length) { i++; continue; }
        if (line[i] === "%") return line.slice(0, i);
      }
      return line;
    }).join("\n");
  }

  const CASIO_KEYS = {
    casioon: "ON", casioac: "AC", casiomode: "MODE", casiodel: "DEL", casiophay: ",",
    casioshift: "SHIFT", casioalpha: "ALPHA",
    casiolen: "▲", casioxuong: "▼", casiotrai: "◀", casiotraib: "◀", casiophai: "▶",
    casiobay: "7", casiogiaithua: "x!", casiosokhoahoc: "×10ˣ", casiotuanhoan: "■",
    casiophanso: "a/b", casiohonso: "d/c", casiophansohonso: "a b/c", casiosd: "S⇔D",
    casionghichdao: "x⁻¹", casiophantram: "%", casiophantramb: "%",
    casiotru: "−", casiotrub: "−", casionhan: "×", casiochia: "÷",
    casiochiar: "÷R", casiochiarb: "÷R",
    casiobinh: "x²", casiolap: "x³", casiomuoimu: "10ˣ", casiomuoimub: "10ˣ",
    casiomu: "x■", casioemu: "eˣ", casiocanhai: "√", casiocanba: "∛", casiocan: "ˣ√",
    casiolog: "log", casioln: "ln", casiologa: "log■",
    casiohamtong: "Σ", casiohamtich: "Π", casiodaoham: "d/dx", casiotichphan: "∫",
    casioi: "i", casiogoc: "∠", casiosin: "sin", casiocos: "cos", casiotan: "tan",
    casiocosb: "cos⁻¹", casiosinb: "sin⁻¹", casiotanb: "tan⁻¹",
    casiodophutgiay: "° ′ ″", casiodrg: "DRG",
    casiox: "X", casioy: "Y", casioans: "Ans", casiorcl: "RCL",
    casioabs: "Abs", casiocalc: "CALC", casioconv: "CONV", casioeff: "EFF",
    casioeng: "ENG", casioexe: "EXE", casiohyp: "hyp", casiopi: "π", casiorep: "Rép"
  };

  function replaceCasioMacros(s, inMath) {
    s = s.replace(/\\(casio[a-z]+)\b/g, function (m, k) {
      const lbl = CASIO_KEYS[k];
      if (!lbl) return m;
      return inMath ? "\\mathrm{[" + lbl + "]}" : '<kbd class="ckey">' + lbl + "</kbd>";
    });
    s = s.replace(/\\casio\{([^{}]*)\}/g, inMath ? "\\mathrm{[$1]}" : '<kbd class="ckey">$1</kbd>');
    return s;
  }

  /* Chuyển đổi cơ bản văn bản LaTeX sang HTML + KaTeX tương thích kho đề */
  function texToHtml(raw) {
    let s = String(raw || "").trim();
    if (!s) return "";

    // Nếu dùng \immini{nội dung}{hình} -> giữ lại nội dung chính, gắn ghi chú nếu có tikz
    s = s.replace(/\\immini(?:\s*\[[^\]]*\])?/g, function () { return "__IMMINI__"; });
    while (s.indexOf("__IMMINI__") !== -1) {
      const idx = s.indexOf("__IMMINI__");
      const b1 = readBrace(s, idx + 10);
      if (!b1) { s = s.replace("__IMMINI__", ""); break; }
      const b2 = readBrace(s, b1.end);
      const tail = b2 ? b2.end : b1.end;
      const figNote = (b2 && /\\begin\{tikzpicture\}|\\includegraphics/i.test(b2.val))
        ? "\n<p class=\"muted\"><i>[Hình vẽ TikZ/ảnh trong file .tex — cần biên dịch bằng tool máy nếu muốn hiện hình]</i></p>"
        : "";
      s = s.slice(0, idx) + b1.val + figNote + s.slice(tail);
    }

    // Thay khối tikzpicture / includegraphics còn lại bằng thông báo rõ
    s = s.replace(/\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g,
      "<p class=\"muted\"><i>[Hình vẽ TikZ trong file .tex]</i></p>");
    s = s.replace(/\\includegraphics(?:\[[^\]]*\])?\{[^}]*\}/g,
      "<p class=\"muted\"><i>[Ảnh đính kèm trong file .tex]</i></p>");

    // Gỡ một số môi trường căn lề phổ biến
    s = s.replace(/\\begin\{center\}/g, '<div style="text-align:center">').replace(/\\end\{center\}/g, "</div>");
    s = s.replace(/\\begin\{note\}/g, '<div class="note-box">').replace(/\\end\{note\}/g, "</div>");
    s = s.replace(/\\begin\{listEX\}(?:\[[^\]]*\])?/g, '<ol type="a">').replace(/\\end\{listEX\}/g, "</ol>");
    s = s.replace(/\\begin\{(?:itemize|enumerate)\}(?:\[[^\]]*\])?/g, "<ul>").replace(/\\end\{(?:itemize|enumerate)\}/g, "</ul>");
    s = s.replace(/\\item(?:\[[^\]]*\])?\b/g, "<li>");

    // Định dạng chữ thường gặp ngoài toán học
    const fmtCmd = function (cmd, tag) {
      const re = new RegExp("\\\\" + cmd + "\\s*\\{", "g");
      let m;
      while ((m = re.exec(s)) !== null) {
        const b = readBrace(s, m.index + cmd.length + 1);
        if (!b) break;
        const inner = cmd === "texttt" ? b.val.replace(/\\\^\{\}/g, "^") : b.val;
        s = s.slice(0, m.index) + "<" + tag + ">" + inner + "</" + tag + ">" + s.slice(b.end);
        re.lastIndex = m.index + tag.length + 2;
      }
    };
    fmtCmd("textbf", "b");
    fmtCmd("textit", "i");
    fmtCmd("emph", "i");
    fmtCmd("underline", "u");
    fmtCmd("texttt", "code");

    // Xoá lệnh khoảng cách thừa của LaTeX
    s = s.replace(/\\(?:noindent|vspace\*?\{[^}]*\}|hspace\*?\{[^}]*\}|hfill|newline)\b/g, " ");
    // Đổi \\ (xuống dòng ngoài khối \begin{...}...\end{...}) thành <br>
    const parts = s.split(/(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[^$]+\$|\\\([\s\S]*?\\\))/g);
    for (let i = 0; i < parts.length; i++) {
      if (i % 2 === 0) {
        parts[i] = replaceCasioMacros(parts[i], false)
          .replace(/\\\\(?:\[[^\]]*\])?/g, "<br>")
          .replace(/\n{2,}/g, "<br>")
          .replace(/[ \t]+/g, " ");
      } else {
        parts[i] = replaceCasioMacros(parts[i], true);
      }
    }
    return parts.join("").trim();
  }

  /* Tách lệnh \choice / \choiceTF / \shortans / \loigiai bên trong 1 khối \begin{ex}...\end{ex} */
  function parseOneEx(body, idx) {
    const hasFig = /\\begin\{tikzpicture\}|\\includegraphics/i.test(body);

    // Đọc Multi-ID chuẩn KHT-ID v4.0 %[05B59-VDC, TS6-CD02-VDC, SRC-...] (tương thích ngược v3 & ex_test cũ)
    let tag = null; const tagsArr = []; let lv = "TH", gFromTag = null, lFromTag = 1;
    const lvMap = { "1": "NB", "2": "TH", "3": "VD", "4": "VDC", CB: "TH", NC: "VDC", NB: "NB", TH: "TH", VD: "VD", VDC: "VDC" };
    const tagM = body.match(/%\[([^\]]+)\]/);
    if (tagM) {
      const parts = tagM[1].split(",");
      for (let pi = 0; pi < parts.length; pi++) {
        let s = parts[pi].trim().replace(/^\[+|\]+$/g, "").trim().toUpperCase().replace(/\s*-\s*/g, "-");
        if (!s) continue;
        const v4M = s.match(/^0?([1-9]|1[0-2])B0?(\d{1,2})(?:-(NB|TH|VD|VDC|CB|NC|[1-4]))?$/);
        const tsM = s.match(/^(TS6|TS10|DGNL|CASIO)-([A-Z0-9-]+?)-(NB|TH|VD|VDC|CB|NC|[1-4])$/);
        const chM = s.match(/^(0[DBSHT][1-9][1-9A-Z])-([1-3])$/);
        if (v4M) {
          const gn = parseInt(v4M[1], 10), ln = parseInt(v4M[2], 10);
          const lvc = v4M[3] ? (lvMap[v4M[3]] || "TH") : "TH";
          s = (gn < 10 ? "0" : "") + gn + "B" + (ln < 10 ? "0" : "") + ln + (v4M[3] ? "-" + lvc : "");
          if (gFromTag == null) gFromTag = gn;
          lFromTag = Math.max(1, ln || 1);
          lv = lvc;
        } else if (tsM) {
          const lvc2 = lvMap[tsM[3]] || "TH";
          s = tsM[1] + "-" + tsM[2] + "-" + lvc2;
          if (gFromTag == null) gFromTag = tsM[1] === "TS6" ? 5 : ((tsM[1] === "TS10" || tsM[1] === "CASIO") ? 9 : 12);
          if (!tagsArr.length) lv = lvc2;
        } else if (chM) {
          s = chM[1] + "-" + chM[2];
          if (gFromTag == null) gFromTag = 9;
          if (!tagsArr.length) lv = chM[2] === "1" ? "VD" : "VDC";
        } else if (!tagsArr.length) {
          const gChar = s[0];
          if (gChar === "6" || gChar === "7" || gChar === "8" || gChar === "9") gFromTag = +gChar;
          else if (gChar === "0") gFromTag = 10;
          else if (gChar === "1") gFromTag = 11;
          else if (gChar === "2") gFromTag = 12;
          const lvM = s.match(/^[0-9][A-Z][0-9]([NHVC])/);
          if (lvM) {
            const c = lvM[1];
            lv = c === "N" ? "NB" : (c === "H" ? "TH" : (c === "V" ? "VD" : "VDC"));
          }
          const lM = s.match(/^[0-9][A-Z]([0-9]+)/);
          if (lM) lFromTag = Math.max(1, parseInt(lM[1], 10) || 1);
        }
        s = s.slice(0, 60);
        if (tagsArr.indexOf(s) < 0) tagsArr.push(s);
      }
      if (tagsArr.length) tag = tagsArr[0];
    }

    let clean = stripComments(body).replace(/%\[[^\]]*\](?:\[[^\]]*\])?/g, "").trim();

    // Tách \loigiai{...}
    let sol = "";
    const lgIdx = clean.search(/\\loigiai\b/);
    if (lgIdx >= 0) {
      const lgB = readBrace(clean, lgIdx + 8);
      if (lgB) {
        sol = texToHtml(lgB.val);
        clean = (clean.slice(0, lgIdx) + " " + clean.slice(lgB.end)).trim();
      }
    }

    // 1) Kiểm tra \choiceTF (Trắc nghiệm Đúng / Sai)
    const tfM = clean.match(/\\choiceTF[a-zA-Z]*/);
    if (tfM) {
      let pos = skipOpt(clean, tfM.index + tfM[0].length);
      const opts = [], keys = [];
      for (let k = 0; k < 4; k++) {
        const b = readBrace(clean, pos);
        if (!b) break;
        pos = b.end;
        const isT = /\\True\b/.test(b.val);
        keys.push(isT);
        opts.push(texToHtml(b.val.replace(/\\True\b|\\False\b/g, "")));
      }
      const qStem = texToHtml((clean.slice(0, tfM.index) + " " + clean.slice(pos)).trim());
      if (opts.length >= 2) {
        return { t: "TF", q: qStem, o: opts, k: keys, s: sol, lv: lv, tag: tag, tags: tagsArr, gHint: gFromTag, lHint: lFromTag, hasFig: hasFig, pos: idx };
      }
    }

    // 2) Kiểm tra \choice (Trắc nghiệm nhiều phương án)
    const mcM = clean.match(/\\choice(?![a-zA-Z])!?/);
    if (mcM) {
      let pos2 = skipOpt(clean, mcM.index + mcM[0].length);
      const opts2 = []; let ansIdx = 0, foundTrue = false;
      for (let j = 0; j < 4; j++) {
        const b2 = readBrace(clean, pos2);
        if (!b2) break;
        pos2 = b2.end;
        if (/\\True\b/.test(b2.val)) { ansIdx = j; foundTrue = true; }
        opts2.push(texToHtml(b2.val.replace(/\\True\b|\\False\b/g, "")));
      }
      const qStem2 = texToHtml((clean.slice(0, mcM.index) + " " + clean.slice(pos2)).trim());
      if (opts2.length >= 2) {
        return { t: "MC", q: qStem2, o: opts2, k: ansIdx, s: sol, lv: lv, tag: tag, tags: tagsArr, gHint: gFromTag, lHint: lFromTag, hasFig: hasFig, noKey: !foundTrue, pos: idx };
      }
    }

    // 3) Kiểm tra \shortans (Trả lời ngắn)
    const saM = clean.match(/\\shortans[a-zA-Z]*/);
    if (saM) {
      const pos3 = skipOpt(clean, saM.index + saM[0].length);
      const b3 = readBrace(clean, pos3);
      if (b3) {
        const qStem3 = texToHtml((clean.slice(0, saM.index) + " " + clean.slice(b3.end)).trim());
        const ansStr = b3.val.replace(/^\$+|\$+$/g, "").replace(/\\,/g, "").replace(/\{,\}/g, ",").trim();
        return { t: "SA", q: qStem3, o: [], k: ansStr, s: sol, lv: lv, tag: tag, tags: tagsArr, gHint: gFromTag, lHint: lFromTag, hasFig: hasFig, noKey: !ansStr, pos: idx };
      }
    }

    // 4) Không có \choice / \choiceTF / \shortans -> Tự luận (TL)
    const qEssay = texToHtml(clean);
    if (qEssay) {
      return { t: "TL", q: qEssay, o: [], k: "", s: sol, lv: lv, tag: tag, tags: tagsArr, gHint: gFromTag, lHint: lFromTag, hasFig: hasFig, noKey: false, pos: idx };
    }

    return null;
  }

  /* Tự nhận diện Tiêu đề, Khối lớp, Loại đề và Chủ đề hot từ tên file & nội dung */
  function detectMeta(filename, tex, questions) {
    const base = String(filename || "de-thi.tex").replace(/\.tex$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
    let secHead = "";
    const sm = String(tex || "").slice(0, 800).match(/\\section\*?\s*\{/);
    if (sm) {
      const sb = readBrace(tex, sm.index + sm[0].length - 1);
      if (sb) secHead = sb.val;
    }
    const hay = fold(base + " " + secHead);

    // Nhận diện loại đề (ưu tiên các chủ đề hot trước)
    let kind = "KHAC";
    if (/danh gia nang luc|dgnl|dgtd|tu duy|hsa|v-?act/.test(hay)) kind = "DGNL";
    else if (/tuyen sinh.*10|vao.*10|\bts10\b|thi vao lop 10/.test(hay)) kind = "TS10";
    else if (/tuyen sinh.*6|vao.*6|\bts0?6\b|thi vao lop 6|tran dai nghia|\btdn\b/.test(hay)) kind = "TS6";
    else if (/tot nghiep|tnthpt|tn thpt|thi thu thpt/.test(hay)) kind = "TNTHPT";
    else if (/hoc sinh gioi|\bhsg\b|casio|\bmtct\b|may tinh cam tay|may tinh bo tui/.test(hay)) kind = "HSG";
    else if (/giua.*ki.*1|ghk\s*1|gk\s*1/.test(hay)) kind = "GHK1";
    else if (/cuoi.*ki.*1|chk\s*1|ck\s*1|hk\s*1/.test(hay)) kind = "CHK1";
    else if (/giua.*ki.*2|ghk\s*2|gk\s*2/.test(hay)) kind = "GHK2";
    else if (/cuoi.*ki.*2|chk\s*2|ck\s*2|hk\s*2/.test(hay)) kind = "CHK2";
    else if (/theo bai|luyen tap bai|chuong/.test(hay)) kind = "BAI";

    // Nhận diện khối lớp (1..12); với TS6 luôn ưu tiên Toán 5, TS10 ưu tiên Toán 9 (tránh bắt nhầm cụm "vào lớp 6/10")
    let g = null;
    if (kind === "TS6") g = 5;
    else if (kind === "TS10") g = 9;
    else if (kind === "DGNL" || kind === "TNTHPT") g = 12;
    if (!g) {
      const gm = hay.match(/(?:toan|lop|t)\s*(1[012]|[1-9])(?!\d)/);
      if (gm) g = +gm[1];
    }
    if (!g && questions.length) {
      const counts = {};
      questions.forEach(function (q) { if (q.gHint) counts[q.gHint] = (counts[q.gHint] || 0) + 1; });
      const best = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
      if (best) g = +best;
    }
    if (!g || g < 1 || g > 12) g = 12;

    // Nhận diện chủ đề hot tự động
    const tags = [];
    const addT = function (t) { if (tags.indexOf(t) < 0) tags.push(t); };
    if (/tp\.?\s*hcm|ho chi minh|sai gon/.test(hay)) addT("Cấu trúc TP.HCM");
    if (/ha noi/.test(hay)) addT("Cấu trúc Hà Nội");
    if (/so gd|so giao duc/.test(hay)) addT("Đề Sở GD");
    if (kind === "DGNL") {
      if (/hcm|ho chi minh|v-?act/.test(hay)) addT("ĐGNL ĐHQG TP.HCM");
      else if (/ha noi|hsa/.test(hay)) addT("ĐGNL ĐHQG Hà Nội");
      else if (/bach khoa|dgtd|tsa/.test(hay)) addT("ĐGTD Bách Khoa");
    }
    if (kind === "TS10") addT("Tuyển sinh lớp 10");
    if (kind === "TS6") addT("Tuyển sinh lớp 6");
    if (/tran dai nghia|\btdn\b/.test(hay)) addT("Trần Đại Nghĩa");
    if (/amsterdam|\bams\b/.test(hay)) addT("Hà Nội - Amsterdam");
    if (/\bclc\b|chat luong cao/.test(hay)) addT("Chất lượng cao");
    if (/casio|\bmtct\b|may tinh cam tay|may tinh bo tui/.test(hay)) { addT("Casio"); addT("MTCT"); addT("Giải toán Casio"); }
    if (/chuyen toan|truong chuyen/.test(hay)) addT("Chuyên Toán");
    if (/minh hoa.*202[56]/.test(hay)) addT("Đề minh hoạ 2026");

    const ps = detectProvinceAndScope(base + " " + secHead);
    const minutes = kind === "DGNL" ? 150
      : (kind === "TS10" ? 120
      : (kind === "TS6" ? (tags.indexOf("Trần Đại Nghĩa") >= 0 || ps.province === "TP. Hồ Chí Minh" ? 90 : 60)
      : (g <= 5 ? 40 : 90)));

    return { title: base, g: g, kind: kind, minutes: minutes, tags: tags, province: ps.province, scope: ps.scope };
  }

  /* Phân tích toàn bộ 1 file .tex thành đối tượng đề + danh sách câu hỏi chuẩn Supabase (hỗ trợ cả \begin{ex} và \begin{bt} tự luận) */
  function parseTexFile(filename, texText) {
    const tex = String(texText || "");
    const exRe = /\\begin\{(ex|bt)\}([\s\S]*?)\\end\{\1\}/g;
    const parsed = []; let skipped = 0, figCount = 0, noKeyCount = 0;
    let m, idx = 0;

    while ((m = exRe.exec(tex)) !== null) {
      idx++;
      const q = parseOneEx(m[2], idx);
      if (!q) { skipped++; continue; }
      if (q.hasFig) figCount++;
      if (q.noKey) noKeyCount++;
      parsed.push(q);
    }

    const meta = detectMeta(filename, tex, parsed);
    const secM = tex.slice(0, 800).match(/\\section\*?\s*\{/);
    if (secM) {
      const sb = readBrace(tex, secM.index + secM[0].length - 1);
      if (sb && sb.val.trim()) {
        const cleanSec = sb.val.replace(/\\[a-zA-Z]+\s*\{([^}]*)\}/g, "$1").replace(/\s*--\s*/g, " – ").replace(/\s+/g, " ").trim();
        if (cleanSec.length >= 6 && cleanSec.length <= 200) meta.title = cleanSec;
      }
    }
    const paperId = hashHex12("webtex|" + fold(filename) + "|" + parsed.length);
    const items = parsed.map(function (q, i) {
      const qid = hashHex12(paperId + "|q" + i + "|" + q.q.slice(0, 80));
      return {
        id: qid,
        g: meta.g,
        l: q.lHint || 1,
        lv: q.lv || "TH",
        lg: !!q.s,
        t: q.t,
        q: q.q,
        o: q.o,
        s: q.s || "",
        src: "web/" + filename,
        tag: q.tag || null,
        tags: q.tags || [],
        exam: paperId,
        sec: null,
        grp: null,
        ord: i,
        k: q.k,
        hasFig: q.hasFig,
        noKey: !!q.noKey
      };
    });

    const counts = { MC: 0, TF: 0, SA: 0, TL: 0 };
    items.forEach(function (it) { counts[it.t] = (counts[it.t] || 0) + 1; });

    return {
      id: paperId,
      filename: filename,
      title: meta.title,
      g: meta.g,
      kind: meta.kind,
      minutes: meta.minutes,
      price: null,
      tags: meta.tags,
      province: meta.province || "",
      scope: meta.scope || "",
      src: "web/" + filename,
      n_src: idx,
      items: items,
      counts: counts,
      skipped: skipped,
      figCount: figCount,
      noKeyCount: noKeyCount
    };
  }

  global.KHTexImport = {
    PROVINCES: PROVINCES,
    SCOPE_OPTIONS: SCOPE_OPTIONS,
    HOT_PRESETS: HOT_PRESETS,
    detectProvinceAndScope: detectProvinceAndScope,
    parseTexFile: parseTexFile,
    hashHex12: hashHex12
  };
})(window);
