/* Công cụ tạo phiếu rèn chữ 4 ô ly chuẩn Tiểu học Việt Nam (chữ cái, chữ số, cụm từ, nhiều dòng)
   và xuất trực tiếp file PDF A4 độ phân giải cao (200 DPI). Không phụ thuộc thư viện ngoài. */
(function () {
  "use strict";

  const W = 1654;           // A4 rộng ở 200 DPI (210mm)
  const H = 2339;           // A4 cao ở 200 DPI (297mm)
  const PDF_W = 595.28;     // A4 rộng (pt)
  const PDF_H = 841.89;     // A4 cao (pt)
  const FONT_EVEN = '"TieuHocNetDeu", "Playwrite VN", serif';
  const FONT_CAL  = '"TieuHocThanhDam", "TieuHocNetDeu", serif';
  const FONT_DOT  = '"TieuHocTapDo", "TieuHocNetDeu", serif';
  const FONT_FAM  = FONT_CAL;

  const GRID_COLS_U = 40;   // 10 ô ly lớn (4x4 ly nhỏ) theo chiều ngang
  const GRID_ROWS_U = 60;   // 15 ô ly lớn theo chiều dọc
  const U = 31.5;           // kích thước 1 ly nhỏ (px ở 200 DPI)
  const GRID_W = GRID_COLS_U * U;  // 1260px
  const GRID_H = GRID_ROWS_U * U;  // 1890px
  const GRID_X = Math.round((W - GRID_W) / 2); // 197px
  const GRID_Y = 342;       // vừa khít dưới tiêu đề và trên viền ngôi sao dưới

  let metricsCache = {};  // cache đo chiều cao x-height / baseline thực tế theo từng họ font Tiểu học

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function slugFile(s) {
    const base = String(s || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
    return "phieu-luyen-chu" + (base ? "-" + base : "") + ".pdf";
  }

  /* Đợi tải đủ 3 bộ font chữ Tiểu học chuẩn (Nét đều, Thanh đậm, Tập đồ chấm đứt) */
  function ensureFont() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('400 48px "TieuHocNetDeu"', "Phiếu Luyện Chữ AăâđêôơưMNBP"),
      document.fonts.load('400 48px "TieuHocThanhDam"', "Phiếu Luyện Chữ AăâđêôơưMNBP"),
      document.fonts.load('400 48px "TieuHocTapDo"', "Phiếu Luyện Chữ AăâđêôơưMNBP")
    ]).then(function () { return document.fonts.ready; }, function () { });
  }

  function pickFontFamily(fontStyle, isSample, traceStyle) {
    if (!isSample && traceStyle === "dotted") return FONT_DOT;
    const isCalli = fontStyle === "stand-cal" || fontStyle === "slant-cal";
    return isCalli ? FONT_CAL : FONT_EVEN;
  }

  /* Đo chính xác chiều cao thân chữ thường ('o') và độ lệch đường cơ sở của từng font Tiểu học
     để chữ đặt khít tuyệt đối lên đường kẻ ngang đậm của vở 4 ô ly */
  function measureFontMetrics(fam) {
    fam = fam || FONT_CAL;
    if (metricsCache[fam]) return metricsCache[fam];
    const size = 120;
    const baseY = 180;
    const cv = document.createElement("canvas");
    cv.width = 280;
    cv.height = 280;
    const ctx = cv.getContext("2d");

    function bounds(ch) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = "#000000";
      ctx.font = "400 " + size + "px " + fam;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(ch, 50, baseY);
      const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let top = cv.height, bot = 0;
      for (let y = 0; y < cv.height; y++) {
        const row = y * cv.width * 4;
        for (let x = 0; x < cv.width; x++) {
          if (data[row + x * 4 + 3] > 28) {
            if (y < top) top = y;
            if (y > bot) bot = y;
          }
        }
      }
      return top <= bot ? { top: top, bot: bot, h: bot - top } : null;
    }

    const bo = bounds("o") || { top: baseY - 36, bot: baseY, h: 36 };
    const bA = bounds("A") || { top: baseY - 90, bot: baseY, h: 90 };

    metricsCache[fam] = {
      xRatio: Math.max(0.12, bo.h / size),
      capRatio: Math.max(0.35, bA.h / size),
      baseShift: (bo.bot - baseY) / size
    };
    return metricsCache[fam];
  }

  /* Vẽ 1 ngôi sao 5 cánh đều */
  function drawStar(ctx, cx, cy, rOuter, rInner) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = (i % 2 === 0) ? rOuter : rInner;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  /* Vẽ viền trang trí quanh khổ A4 */
  function drawBorder(ctx, style) {
    if (style === "none") return;
    const m = 54;
    const x0 = m, y0 = m, x1 = W - m, y1 = H - m;

    if (style === "double") {
      ctx.save();
      ctx.strokeStyle = "#2b2d38";
      ctx.lineWidth = 3.2;
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x0 + 10, y0 + 10, x1 - x0 - 20, y1 - y0 - 20);
      ctx.restore();
      return;
    }

    // Mặc định: viền ngôi sao ★ giống mẫu
    ctx.save();
    ctx.fillStyle = "#181a22";
    const rO = 8.4, rI = 3.7;
    const step = 22.8;
    const nx = Math.max(10, Math.round((x1 - x0) / step));
    const ny = Math.max(14, Math.round((y1 - y0) / step));
    const dx = (x1 - x0) / nx;
    const dy = (y1 - y0) / ny;

    for (let i = 0; i <= nx; i++) {
      drawStar(ctx, x0 + i * dx, y0, rO, rI);
      drawStar(ctx, x0 + i * dx, y1, rO, rI);
    }
    for (let j = 1; j < ny; j++) {
      drawStar(ctx, x0, y0 + j * dy, rO, rI);
      drawStar(ctx, x1, y0 + j * dy, rO, rI);
    }
    ctx.restore();
  }

  /* Vẽ phần đầu phiếu: Họ tên, Lớp, Tiêu đề */
  function drawHeader(ctx, cfg, pageIdx, totalPages) {
    ctx.save();
    ctx.fillStyle = "#1b1d27";
    ctx.textBaseline = "alphabetic";

    let titleY = 278;
    if (cfg.showStudent) {
      const infoY = 166;
      const leftX = GRID_X + 76;
      const rightX = GRID_X + GRID_W - 60;
      ctx.font = "400 68px " + FONT_CAL;
      ctx.textAlign = "left";
      ctx.fillText("Họ tên:", leftX, infoY);
      const wName = ctx.measureText("Họ tên:").width;

      const clsLabel = "Lớp:";
      const wCls = ctx.measureText(clsLabel).width;
      const clsX = rightX - 140 - wCls;
      ctx.fillText(clsLabel, clsX, infoY);

      // Đường chấm gọn gàng cho phần Họ tên & Lớp
      ctx.save();
      ctx.strokeStyle = "#3c4050";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([2.2, 4.2]);
      ctx.beginPath();
      ctx.moveTo(leftX + wName + 14, infoY + 3);
      ctx.lineTo(clsX - 18, infoY + 3);
      ctx.moveTo(clsX + wCls + 12, infoY + 3);
      ctx.lineTo(rightX, infoY + 3);
      ctx.stroke();
      ctx.restore();
    } else {
      titleY = 236;
    }

    const title = (cfg.title || "").trim();
    if (title) {
      ctx.font = "400 108px " + FONT_CAL;
      ctx.textAlign = "center";
      ctx.fillText(title, W / 2, titleY);
    }

    // Dòng chân trang tinh tế ghi nguồn kienhoctoan.vn (hiển thị trên mọi trang PDF in ra)
    ctx.font = '600 18px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = "#7a7f90";
    ctx.textAlign = "left";
    ctx.fillText("Tạo phiếu rèn chữ chuẩn Tiểu học miễn phí tại kienhoctoan.vn", GRID_X, GRID_Y + GRID_H + 34);

    if (totalPages > 1) {
      ctx.font = '600 19px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillStyle = "#7a7f90";
      ctx.textAlign = "right";
      ctx.fillText("Trang " + (pageIdx + 1) + " / " + totalPages, GRID_X + GRID_W, GRID_Y + GRID_H + 34);
    }
    ctx.restore();
  }

  /* Vẽ lưới vở 4 ô ly chuẩn tiểu học */
  function drawGrid(ctx, gridColor) {
    const minor = gridColor === "blue" ? "#b6d4f0" : "#cbcfd8";
    const major = gridColor === "blue" ? "#6ea6dc" : "#9aa0ae";

    ctx.save();
    // Vẽ đường kẻ mảnh trước
    ctx.beginPath();
    for (let c = 0; c <= GRID_COLS_U; c++) {
      if (c % 4 === 0) continue;
      const x = Math.round(GRID_X + c * U) + 0.5;
      ctx.moveTo(x, GRID_Y);
      ctx.lineTo(x, GRID_Y + GRID_H);
    }
    for (let r = 0; r <= GRID_ROWS_U; r++) {
      if (r % 4 === 0) continue;
      const y = Math.round(GRID_Y + r * U) + 0.5;
      ctx.moveTo(GRID_X, y);
      ctx.lineTo(GRID_X + GRID_W, y);
    }
    ctx.strokeStyle = minor;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Vẽ đường kẻ đậm mỗi 4 ô ly nhỏ (1 ô ly lớn)
    ctx.beginPath();
    for (let c2 = 0; c2 <= GRID_COLS_U; c2 += 4) {
      const x2 = Math.round(GRID_X + c2 * U) + 0.5;
      ctx.moveTo(x2, GRID_Y);
      ctx.lineTo(x2, GRID_Y + GRID_H);
    }
    for (let r2 = 0; r2 <= GRID_ROWS_U; r2 += 4) {
      const y2 = Math.round(GRID_Y + r2 * U) + 0.5;
      ctx.moveTo(GRID_X, y2);
      ctx.lineTo(GRID_X + GRID_W, y2);
    }
    ctx.strokeStyle = major;
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.restore();
  }

  /* Vẽ 1 chuỗi chữ với bộ font Tiểu học chuẩn Bộ GD&ĐT (Nét đều / Thanh đậm / Tập đồ chấm đứt)
     và tuỳ chọn chữ đứng hoặc chữ nghiêng 15° đặt khít đường cơ sở 4 ô ly */
  const SLANT_SKEW = -0.26795; // nghiêng phải chuẩn 15° (-tan 15°)

  function drawGlyphText(ctx, text, x, baselineY, targetXHeight, isSample, traceStyle, maxWidth, fontStyle) {
    if (!text) return;
    const isSlant = fontStyle === "slant-even" || fontStyle === "slant-cal";
    const fam = pickFontFamily(fontStyle, isSample, traceStyle);
    const m = measureFontMetrics(fam);
    let fs = targetXHeight / m.xRatio;

    ctx.save();
    ctx.font = "400 " + fs.toFixed(1) + "px " + fam;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    // Nếu cụm từ dài hơn bề rộng cho phép -> thu nhẹ cỡ chữ để không tràn lưới
    const extraRight = isSlant ? fs * 0.35 : 0;
    const measured = ctx.measureText(text).width + extraRight;
    if (maxWidth && measured > maxWidth) {
      fs = Math.max(20, fs * (maxWidth / measured));
      ctx.font = "400 " + fs.toFixed(1) + "px " + fam;
    }

    const drawY = baselineY - m.baseShift * fs;
    const color = isSample ? "#141720" : (traceStyle === "dotted" ? "#5f6676" : "#a3a9b6");

    ctx.fillStyle = color;
    ctx.translate(x, drawY);
    if (isSlant) ctx.transform(1, 0, SLANT_SKEW, 1, 0, 0);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  /* Tính danh sách các dòng sẽ vẽ theo chế độ 1 chữ cái hoặc cụm từ / nhiều dòng */
  function buildPagesPlan(cfg) {
    const baseFam = pickFontFamily(cfg.fontStyle, true, cfg.traceStyle);
    const m = measureFontMetrics(baseFam);
    const isSmall = cfg.size === "small";
    const targetXHeight = (isSmall ? 1.0 : 2.0) * U;
    const fontSize = targetXHeight / m.xRatio;

    // Cỡ vừa (Lớp 1): mỗi dòng cách 2 ô ly lớn (8 ly nhỏ) -> 7 dòng/trang (đường đậm 2,4,6,8,10,12,14)
    // Cỡ nhỏ (Lớp 2-5): mỗi dòng cách 1 ô ly lớn (4 ly nhỏ) -> 13 dòng/trang (đường đậm 2..14)
    const stepU = isSmall ? 4 : 8;
    const rowsPerPage = isSmall ? 13 : 7;
    let firstBaselineU = 8; // đường kẻ đậm số 2 (đủ 8 ly trên đầu cho chữ hoa 5 ly & dấu)
    if (isSmall) firstBaselineU = 8; // vẫn chừa 2 ô lớn phía trên cho thoáng, rồi mỗi 4 ly

    // Dùng canvas tạm đo chiều rộng văn bản
    const probe = document.createElement("canvas").getContext("2d");
    probe.font = "400 " + fontSize.toFixed(1) + "px " + baseFam;

    const blankRows = Math.max(0, Math.min(rowsPerPage - 1, parseInt(cfg.blankRows, 10) || 0));
    const usableRows = Math.max(1, rowsPerPage - blankRows);

    const allRows = [];

    if (cfg.mode === "char") {
      const token = (cfg.charText || "A").trim().slice(0, 8) || "A";
      const cols = Math.max(2, Math.min(8, parseInt(cfg.cols, 10) || 5));
      for (let r = 0; r < usableRows; r++) {
        allRows.push({ type: "repeat", text: token, cols: cols, sampleFirstCol: cfg.sampleFirst });
      }
      for (let b = 0; b < blankRows; b++) allRows.push({ type: "blank" });
    } else {
      let rawLines = String(cfg.phraseText || "Em yêu trường em")
        .split(/\r?\n/)
        .map(function (s) { return s.trim(); })
        .filter(Boolean);
      if (!rawLines.length) rawLines = ["Em yêu trường em"];

      const repeatMode = cfg.phraseLayout || "fill"; // "fill" | "pair" | "once"

      if (rawLines.length === 1 && repeatMode === "fill") {
        // 1 cụm từ: lấp đầy trang — nếu ngắn thì lặp ngang nhiều cột, nếu dài thì 1 lần/dòng (dòng 1 đậm, các dòng sau mờ)
        const phrase = rawLines[0];
        const tw = probe.measureText(phrase).width;
        const maxFit = Math.floor((GRID_W - 3 * U) / (tw + 3 * U));
        const perRow = (cfg.phraseCols && cfg.phraseCols !== "auto")
          ? Math.max(1, Math.min(4, parseInt(cfg.phraseCols, 10) || 1))
          : Math.max(1, Math.min(3, maxFit));

        for (let r2 = 0; r2 < usableRows; r2++) {
          if (perRow > 1) {
            allRows.push({ type: "repeat", text: phrase, cols: perRow, sampleFirstCol: cfg.sampleFirst });
          } else {
            allRows.push({ type: "line", text: phrase, isSample: cfg.sampleFirst && r2 === 0 });
          }
        }
        for (let b2 = 0; b2 < blankRows; b2++) allRows.push({ type: "blank" });
      } else {
        // Nhiều dòng (hoặc người dùng chọn chế độ cặp mẫu + tô / mỗi từ 1 dòng)
        rawLines.forEach(function (line) {
          const tw2 = probe.measureText(line).width;
          const fit2 = Math.floor((GRID_W - 3 * U) / (tw2 + 3 * U));
          if (repeatMode === "once") {
            if (fit2 >= 2 && cfg.phraseCols !== "1") {
              const c2 = (cfg.phraseCols && cfg.phraseCols !== "auto") ? Math.max(1, Math.min(4, +cfg.phraseCols)) : Math.min(3, fit2);
              allRows.push({ type: "repeat", text: line, cols: c2, sampleFirstCol: cfg.sampleFirst });
            } else {
              allRows.push({ type: "line", text: line, isSample: cfg.sampleFirst });
            }
          } else {
            // Mặc định cho nhiều dòng: mỗi dòng gồm 1 dòng mẫu + 1 dòng tô mờ (nếu dài), hoặc lặp ngang 2-3 cột (nếu ngắn)
            if (fit2 >= 2 && cfg.phraseCols !== "1") {
              const c3 = (cfg.phraseCols && cfg.phraseCols !== "auto") ? Math.max(1, Math.min(4, +cfg.phraseCols)) : Math.min(3, fit2);
              allRows.push({ type: "repeat", text: line, cols: c3, sampleFirstCol: cfg.sampleFirst });
              if (repeatMode === "pair") {
                allRows.push({ type: "repeat", text: line, cols: c3, sampleFirstCol: false });
              }
            } else {
              allRows.push({ type: "line", text: line, isSample: cfg.sampleFirst });
              allRows.push({ type: "line", text: line, isSample: false });
            }
          }
        });
        // Thêm dòng trống cuối trang nếu có
        for (let b3 = 0; b3 < blankRows; b3++) allRows.push({ type: "blank" });
      }
    }

    // Chia thành từng trang A4 (mỗi trang tối đa rowsPerPage dòng)
    const pages = [];
    for (let i = 0; i < allRows.length; i += rowsPerPage) {
      pages.push(allRows.slice(i, i + rowsPerPage));
    }
    if (!pages.length) pages.push([]);

    return {
      pages: pages,
      fontSize: fontSize,
      targetXHeight: targetXHeight,
      baseFam: baseFam,
      stepU: stepU,
      firstBaselineU: firstBaselineU
    };
  }

  /* Vẽ hoàn chỉnh 1 trang A4 lên canvas (1654x2339) */
  function renderPageCanvas(plan, pageIdx, cfg) {
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    drawBorder(ctx, cfg.border);
    drawHeader(ctx, cfg, pageIdx, plan.pages.length);
    drawGrid(ctx, cfg.gridColor);

    const rows = plan.pages[pageIdx] || [];
    const fs = plan.fontSize;
    const targetXH = plan.targetXHeight;

    // Đo sẵn bề rộng chữ
    ctx.save();
    ctx.font = "400 " + fs.toFixed(1) + "px " + (plan.baseFam || FONT_CAL);

    rows.forEach(function (row, idx) {
      if (row.type === "blank") return;
      const baselineY = GRID_Y + (plan.firstBaselineU + idx * plan.stepU) * U;

      if (row.type === "repeat") {
        const cols = row.cols;
        const slotW = GRID_W / cols;
        const tw = ctx.measureText(row.text).width;
        const maxW = Math.max(U * 2, slotW - U * 1.4);

        for (let c = 0; c < cols; c++) {
          const isSample = row.sampleFirstCol && c === 0;
          let x;
          if (cols === 5 && tw <= 4.6 * U) {
            // Căn thẳng theo đúng đường kẻ dọc 4 ô ly giống mẫu (2 ly, 10 ly, 18 ly, 26 ly, 34 ly)
            x = GRID_X + (2 + c * 8) * U;
          } else if (cols === 4 && tw <= 6 * U) {
            x = GRID_X + (2 + c * 10) * U;
          } else {
            // Căn đều gọn gàng trong từng cột
            const drawW = Math.min(tw, maxW);
            x = GRID_X + c * slotW + Math.max(U * 0.7, (slotW - drawW) / 2);
          }
          drawGlyphText(ctx, row.text, x, baselineY, targetXH, isSample, cfg.traceStyle, maxW, cfg.fontStyle);
        }
      } else if (row.type === "line") {
        const xLine = GRID_X + 2 * U;
        const maxLineW = GRID_W - 3.5 * U;
        drawGlyphText(ctx, row.text, xLine, baselineY, targetXH, row.isSample, cfg.traceStyle, maxLineW, cfg.fontStyle);
      }
    });

    ctx.restore();
    return cv;
  }

  /* Đóng gói mảng JPEG các trang A4 thành file nhị phân PDF-1.4 chuẩn */
  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function buildPdfBlob(jpegPages, metaTitle) {
    const enc = new TextEncoder();
    const parts = [];
    let byteLen = 0;
    const offsets = [0];

    function pushStr(s) { const u8 = enc.encode(s); parts.push(u8); byteLen += u8.length; }
    function pushBytes(u8) { parts.push(u8); byteLen += u8.length; }
    function startObj(id) { offsets[id] = byteLen; pushStr(id + " 0 obj\n"); }
    function endObj() { pushStr("\nendobj\n"); }

    const asciiTitle = String(metaTitle || "Phieu Luyen Chu - Kien Hoc Toan")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d")
      .replace(/[^\x20-\x7e]/g, " ").replace(/[()\\]/g, "").trim().slice(0, 120);

    const n = jpegPages.length;
    pushStr("%PDF-1.4\n");
    pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

    startObj(1); pushStr("<< /Type /Catalog /Pages 2 0 R >>"); endObj();

    const kids = [];
    for (let i = 0; i < n; i++) kids.push((4 + i * 3) + " 0 R");
    startObj(2); pushStr("<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + n + " >>"); endObj();

    startObj(3); pushStr("<< /Title (" + asciiTitle + ") /Creator (Kien Hoc Toan - kienhoctoan.vn) /Producer (Kien Hoc Toan Luyen Chu PDF) >>"); endObj();

    const cmd = "q\n" + PDF_W.toFixed(2) + " 0 0 " + PDF_H.toFixed(2) + " 0 0 cm\n/Im0 Do\nQ\n";
    for (let p = 0; p < n; p++) {
      const pid = 4 + p * 3, cid = 5 + p * 3, iid = 6 + p * 3;
      const jpg = jpegPages[p];
      startObj(pid);
      pushStr("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PDF_W.toFixed(2) + " " + PDF_H.toFixed(2) + "] /Resources << /XObject << /Im0 " + iid + " 0 R >> >> /Contents " + cid + " 0 R >>");
      endObj();
      startObj(cid);
      pushStr("<< /Length " + cmd.length + " >>\nstream\n" + cmd + "endstream");
      endObj();
      startObj(iid);
      pushStr("<< /Type /XObject /Subtype /Image /Width " + W + " /Height " + H + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpg.length + " >>\nstream\n");
      pushBytes(jpg);
      pushStr("\nendstream");
      endObj();
    }

    const totalObjs = 4 + n * 3;
    const xrefPos = byteLen;
    pushStr("xref\n0 " + totalObjs + "\n0000000000 65535 f \n");
    for (let id = 1; id < totalObjs; id++) {
      pushStr(String(offsets[id]).padStart(10, "0") + " 00000 n \n");
    }
    pushStr("trailer\n<< /Size " + totalObjs + " /Root 1 0 R /Info 3 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n");
    return new Blob(parts, { type: "application/pdf" });
  }

  /* Khởi tạo giao diện tương tác trên /tien-ich?cong-cu=luyen-chu */
  function init() {
    const root = $("#lwApp");
    if (!root) return;

    const previewCv = $("#lwCanvas", root);
    const pageInfo = $("#lwPageInfo", root);
    const summaryEl = $("#lwSummary", root);
    const prevPageBtn = $("#lwPrevPage", root);
    const nextPageBtn = $("#lwNextPage", root);
    const dlBtns = $$("[data-lw-dl]");
    const printBtns = $$("[data-lw-print]");

    const state = {
      mode: "char",
      charText: "A",
      phraseText: "Em yêu trường em",
      title: "Phiếu Luyện Chữ",
      showStudent: true,
      fontStyle: "stand-cal",
      size: "medium",
      traceStyle: "solid",
      cols: "5",
      phraseCols: "auto",
      phraseLayout: "fill",
      sampleFirst: true,
      blankRows: "0",
      border: "stars",
      gridColor: "gray",
      pageIdx: 0
    };

    let currentPlan = null;
    let timer = 0;

    function syncVisibility() {
      $$("[data-lw-mode]", root).forEach(function (b) {
        const on = b.getAttribute("data-lw-mode") === state.mode;
        b.classList.toggle("on", on);
        b.setAttribute("aria-selected", String(on));
      });
      const charBox = $("#lwCharBox", root);
      const phraseBox = $("#lwPhraseBox", root);
      const colsGrp = $("#lwColsGrp", root);
      if (charBox) charBox.hidden = state.mode !== "char";
      if (phraseBox) phraseBox.hidden = state.mode !== "phrase";
      if (colsGrp) colsGrp.hidden = state.mode !== "char";
    }

    function syncActiveChips() {
      const cur = (state.charText || "").trim();
      $$("[data-lw-char]", root).forEach(function (b) {
        b.classList.toggle("on", b.getAttribute("data-lw-char") === cur);
      });
    }

    function syncSetButtons() {
      $$("[data-lw-set]", root).forEach(function (b) {
        const k = b.getAttribute("data-lw-set");
        const v = b.getAttribute("data-lw-val");
        const on = String(state[k]) === String(v);
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      });
    }

    function readInputs() {
      const v = function (id, def) { const el = $("#" + id, root); return el ? el.value : def; };
      const chk = function (id, def) { const el = $("#" + id, root); return el ? !!el.checked : def; };
      state.charText = v("lwCharInput", state.charText);
      state.phraseText = v("lwPhraseInput", state.phraseText);
      state.title = v("lwTitle", state.title);
      state.showStudent = chk("lwShowStudent", true);
      state.sampleFirst = chk("lwSampleFirst", true);
    }

    const STYLE_LABEL = {
      "stand-even": "Chữ đứng nét đều",
      "slant-even": "Chữ nghiêng nét đều",
      "stand-cal": "Chữ đứng nét thanh đậm",
      "slant-cal": "Chữ nghiêng nét thanh đậm"
    };

    function updateSummary(totalPages) {
      if (!summaryEl) return;
      const parts = [];
      parts.push(totalPages > 1 ? totalPages + " trang" : "1 trang");
      parts.push(STYLE_LABEL[state.fontStyle] || "Chữ đứng nét đều");
      parts.push(state.size === "small" ? "Cỡ nhỏ (Lớp 2–5)" : "Cỡ vừa (Lớp 1)");
      if (state.mode === "char") parts.push(state.cols + " chữ/dòng");
      if (state.traceStyle === "dotted") parts.push("Nét chấm đứt");
      summaryEl.textContent = parts.join(" · ");
      const bigIn = $("#lwCharInput", root);
      if (bigIn) {
        bigIn.classList.toggle("is-slant", state.fontStyle === "slant-even" || state.fontStyle === "slant-cal");
        bigIn.classList.toggle("is-cal", state.fontStyle === "stand-cal" || state.fontStyle === "slant-cal");
      }
    }

    function drawPreview() {
      readInputs();
      syncActiveChips();
      currentPlan = buildPagesPlan(state);
      const total = currentPlan.pages.length;
      if (state.pageIdx >= total) state.pageIdx = total - 1;
      if (state.pageIdx < 0) state.pageIdx = 0;

      const rendered = renderPageCanvas(currentPlan, state.pageIdx, state);
      if (previewCv) {
        previewCv.width = W;
        previewCv.height = H;
        previewCv.getContext("2d").drawImage(rendered, 0, 0);
      }

      updateSummary(total);
      if (pageInfo) pageInfo.textContent = "Trang " + (state.pageIdx + 1) + " / " + total;
      if (prevPageBtn) prevPageBtn.disabled = state.pageIdx <= 0;
      if (nextPageBtn) nextPageBtn.disabled = state.pageIdx >= total - 1;
      const pager = $("#lwPager", root);
      if (pager) pager.hidden = total <= 1;
    }

    function scheduleDraw() {
      clearTimeout(timer);
      timer = setTimeout(drawPreview, 40);
    }

    // Chuyển chế độ 1 chữ cái / Cụm từ
    $$("[data-lw-mode]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        state.mode = b.getAttribute("data-lw-mode");
        state.pageIdx = 0;
        syncVisibility();
        drawPreview();
      });
    });

    // Chuyển nhóm bảng chữ cái (Hoa / Thường / Số)
    $$("[data-lw-group]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        const g = b.getAttribute("data-lw-group");
        $$("[data-lw-group]", root).forEach(function (x) { x.classList.toggle("on", x === b); });
        $$("[data-lw-bank]", root).forEach(function (bank) {
          bank.hidden = bank.getAttribute("data-lw-bank") !== g;
        });
      });
    });

    // Nút chọn trực tiếp các tuỳ chọn dạng thẻ/pill
    $$("[data-lw-set]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        const k = b.getAttribute("data-lw-set");
        const v = b.getAttribute("data-lw-val");
        state[k] = v;
        state.pageIdx = 0;
        syncSetButtons();
        drawPreview();
      });
    });

    // Nút chọn nhanh chữ cái
    $$("[data-lw-char]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        const inp = $("#lwCharInput", root);
        if (inp) inp.value = b.getAttribute("data-lw-char");
        state.mode = "char";
        state.pageIdx = 0;
        syncVisibility();
        drawPreview();
      });
    });

    // Nút chọn nhanh cụm từ mẫu tiểu học
    $$("[data-lw-phrase]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        const inp = $("#lwPhraseInput", root);
        if (inp) inp.value = b.getAttribute("data-lw-phrase").replace(/\\n/g, "\n");
        state.mode = "phrase";
        state.pageIdx = 0;
        syncVisibility();
        drawPreview();
      });
    });

    // Lắng nghe gõ chữ & tick checkbox trong khung tuỳ chỉnh
    root.addEventListener("input", function (e) {
      if (e.target && e.target.closest("#lwForm")) scheduleDraw();
    });
    root.addEventListener("change", function (e) {
      if (e.target && e.target.closest("#lwForm")) drawPreview();
    });

    if (prevPageBtn) prevPageBtn.addEventListener("click", function () { state.pageIdx--; drawPreview(); });
    if (nextPageBtn) nextPageBtn.addEventListener("click", function () { state.pageIdx++; drawPreview(); });

    // Tải file PDF A4 trực tiếp (đồng bộ cả nút trên thanh đầu và dưới bảng tuỳ chỉnh)
    function doDownload() {
      const origLabels = dlBtns.map(function (b) { const sp = $("span", b); return sp ? sp.textContent : "Tải file PDF"; });
      dlBtns.forEach(function (b) {
        b.disabled = true;
        const sp = $("span", b);
        if (sp) sp.textContent = "Đang tạo PDF…";
      });

      ensureFont().then(function () {
        readInputs();
        const plan = buildPagesPlan(state);
        const jpegs = [];
        for (let i = 0; i < plan.pages.length; i++) {
          const cv = renderPageCanvas(plan, i, state);
          const url = cv.toDataURL("image/jpeg", 0.93);
          jpegs.push(base64ToBytes(url.slice("data:image/jpeg;base64,".length)));
        }
        const sampleText = state.mode === "char" ? state.charText : state.phraseText.split(/\r?\n/)[0];
        const blob = buildPdfBlob(jpegs, (state.title || "Phieu Luyen Chu") + " - " + sampleText);
        const dlUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = dlUrl;
        a.download = slugFile(sampleText);
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(dlUrl); }, 30000);

        dlBtns.forEach(function (b) { const sp = $("span", b); if (sp) sp.textContent = "Đã tải PDF!"; });
        setTimeout(function () {
          dlBtns.forEach(function (b, idx) {
            const sp = $("span", b);
            if (sp) sp.textContent = origLabels[idx];
            b.disabled = false;
          });
        }, 1600);
      }).catch(function () {
        dlBtns.forEach(function (b, idx) {
          const sp = $("span", b);
          if (sp) sp.textContent = origLabels[idx];
          b.disabled = false;
        });
      });
    }

    function doPrint() {
      ensureFont().then(function () {
        readInputs();
        const plan = buildPagesPlan(state);
        const imgs = [];
        for (let i = 0; i < plan.pages.length; i++) {
          const cv = renderPageCanvas(plan, i, state);
          imgs.push('<img src="' + cv.toDataURL("image/png") + '" alt="Phiếu luyện chữ trang ' + (i + 1) + '">');
        }
        const fr = document.createElement("iframe");
        fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
        document.body.appendChild(fr);
        const doc = fr.contentWindow.document;
        doc.open();
        doc.write(
          '<!doctype html><html><head><meta charset="utf-8"><title>Phiếu Luyện Chữ</title>' +
          '<style>@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0;background:#fff}img{display:block;width:210mm;height:297mm;page-break-after:always}img:last-child{page-break-after:auto}</style>' +
          '</head><body>' + imgs.join("") + '</body></html>'
        );
        doc.close();
        setTimeout(function () {
          fr.contentWindow.focus();
          fr.contentWindow.print();
          setTimeout(function () { fr.remove(); }, 2000);
        }, 250);
      });
    }

    dlBtns.forEach(function (b) { b.addEventListener("click", doDownload); });
    printBtns.forEach(function (b) { b.addEventListener("click", doPrint); });

    syncVisibility();
    syncSetButtons();
    ensureFont().then(function () {
      metricsCache = {}; // đo lại sau khi font thật đã tải xong
      drawPreview();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
