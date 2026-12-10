/* Xuất đề thi trên trang /de/<slug> thành file PDF A4 tải trực tiếp về máy.
   Chỉ xuất phần đề (#de: tiêu đề, các phần, đoạn dẫn, câu hỏi và hình vẽ SVG);
   KHÔNG xuất đáp án / lời giải. Không phụ thuộc thư viện ngoài. */
(function () {
  "use strict";

  var PAGE_W = 794;      // A4 rộng 210mm ở 96 DPI
  var PAGE_H = 1123;     // A4 cao 297mm ở 96 DPI
  var PAD_X = 46;
  var PAD_TOP = 38;
  var PAD_BOT = 54;      // chừa chỗ cho chân trang "Trang X / N"
  var BODY_W = PAGE_W - PAD_X * 2;
  var BODY_H = PAGE_H - PAD_TOP - PAD_BOT;
  var SCALE = 2;         // 1588x2246 (~192 DPI) sắc nét khi in & phóng to
  var JPEG_Q = 0.92;
  var PDF_W = 595.28;    // A4 rộng (pt)
  var PDF_H = 841.89;    // A4 cao (pt)

  var busy = false;
  var cachedStyleCss = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function escXml(s) {
    return String(s || "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function bytesToBase64(bytes) {
    var bin = "";
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function fetchBase64(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " " + url);
      return r.arrayBuffer();
    }).then(function (buf) {
      return bytesToBase64(new Uint8Array(buf));
    });
  }

  /* Đợi KaTeX render xong trên #de (tối đa 3.5 giây nếu người dùng bấm quá sớm) */
  function waitKatex(sheet) {
    return new Promise(function (resolve) {
      var hasMath = /\$\$?|\\\(|\\\[/.test(sheet.textContent || "");
      var tries = 0;
      (function check() {
        var rendered = !!$(".katex", sheet);
        if (!hasMath || rendered || ++tries > 55) {
          if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(resolve, resolve);
          } else {
            resolve();
          }
          return;
        }
        setTimeout(check, 60);
      })();
    });
  }

  /* Thu thập CSS KaTeX + nhúng font local (Be Vietnam Pro + các font KaTeX đang dùng) dạng data URI */
  function buildEmbeddedCss() {
    if (cachedStyleCss) return Promise.resolve(cachedStyleCss);

    var loadedKatex = Object.create(null);
    if (document.fonts) {
      try {
        document.fonts.forEach(function (f) {
          if (f.status === "loaded" && /^["']?KaTeX_/i.test(f.family || "")) {
            loadedKatex[f.family.replace(/["']/g, "")] = true;
          }
        });
      } catch (e) { }
    }
    // Luôn đảm bảo nhóm font Toán cơ bản
    ["KaTeX_Main", "KaTeX_Math", "KaTeX_AMS", "KaTeX_Size1", "KaTeX_Size2"].forEach(function (k) {
      loadedKatex[k] = true;
    });

    var bvFonts = [
      { w: 400, url: "/assets/fonts/bevietnampro-400.woff" },
      { w: 600, url: "/assets/fonts/bevietnampro-600.woff" },
      { w: 700, url: "/assets/fonts/bevietnampro-700.woff" },
      { w: 800, url: "/assets/fonts/bevietnampro-800.woff" }
    ];

    var bvPromise = Promise.all(bvFonts.map(function (f) {
      return fetchBase64(f.url).then(function (b64) {
        return "@font-face{font-family:'Be Vietnam Pro';font-style:normal;font-weight:" + f.w + ";src:url('data:font/woff;base64," + b64 + "') format('woff');}";
      }).catch(function () { return ""; });
    })).then(function (list) { return list.join("\n"); });

    var katexCssPromise = fetch("/assets/katex/katex.min.css", { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (css) {
        if (!css) return "";
        var jobs = [];
        var idx = 0;
        var replaced = css.replace(/@font-face\s*\{[^}]*\}/g, function (block) {
          var famM = block.match(/font-family\s*:\s*["']?([^;"'}]+)["']?/i);
          var woffM = block.match(/url\((["']?)(fonts\/[^)"']+\.woff2)\1\)/i);
          if (!famM || !woffM) return "";
          var fam = famM[1].trim();
          if (!loadedKatex[fam]) return "";
          var token = "/*__KF_" + (idx++) + "__*/";
          var fontUrl = "/assets/katex/" + woffM[2];
          jobs.push(fetchBase64(fontUrl).then(function (b64) {
            return {
              token: token,
              rule: block.replace(/src\s*:[^;}]+/i, "src:url('data:font/woff2;base64," + b64 + "') format('woff2')")
            };
          }).catch(function () {
            return { token: token, rule: "" };
          }));
          return token;
        });
        return Promise.all(jobs).then(function (items) {
          items.forEach(function (it) { replaced = replaced.replace(it.token, it.rule); });
          return replaced;
        });
      }).catch(function () { return ""; });

    return Promise.all([bvPromise, katexCssPromise]).then(function (res) {
      cachedStyleCss = res[0] + "\n" + res[1] + "\n" + PDF_CSS;
      return cachedStyleCss;
    });
  }

  /* Kiểu trình bày bản in A4 rõ ràng, đồng nhất giữa bước đo chiều cao và bước xuất trang */
  var PDF_CSS = [
    ".kpdf-root,.kpdf-stage{font-family:'Be Vietnam Pro',system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#181826;font-size:13.8px;line-height:1.58;box-sizing:border-box;-webkit-font-smoothing:antialiased;}",
    ".kpdf-root *,.kpdf-stage *{box-sizing:border-box;}",
    ".kpdf-page{width:" + PAGE_W + "px;height:" + PAGE_H + "px;background:#ffffff;position:relative;overflow:hidden;padding:" + PAD_TOP + "px " + PAD_X + "px " + PAD_BOT + "px;}",
    ".kpdf-page::before{content:'';position:absolute;left:0;right:0;top:0;height:4px;background:linear-gradient(90deg,#4527a0 0 72%,#ffd23f 72%);}",
    ".kpdf-body{width:" + BODY_W + "px;position:relative;}",
    ".kpdf-foot{position:absolute;left:" + PAD_X + "px;right:" + PAD_X + "px;bottom:18px;padding-top:8px;border-top:1px solid #e4e0f0;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#6c6684;}",
    ".kpdf-foot b{color:#4527a0;font-weight:700;}",
    ".kpdf-top{display:flex;justify-content:space-between;align-items:center;padding-bottom:8px;margin-bottom:10px;border-bottom:1px solid #e4e0f0;font-size:11.5px;color:#5a5473;}",
    ".kpdf-brand{font-weight:800;color:#4527a0;letter-spacing:.02em;text-transform:uppercase;}",
    ".kpdf-head{text-align:center;padding-bottom:12px;margin-bottom:14px;border-bottom:1.5px solid #23125e;}",
    ".kpdf-head b{display:block;font-size:16.5px;font-weight:800;color:#1d1934;line-height:1.32;margin-bottom:4px;}",
    ".kpdf-head span{display:block;font-size:13px;color:#4a4566;font-weight:600;}",
    ".kpdf-blk{margin:0;padding:0;}",
    ".dq-part{font-size:14px;font-weight:800;margin:12px 0 6px;padding:6px 11px;background:#f2effc;color:#2f1a73;border-left:3.5px solid #4527a0;border-radius:0 5px 5px 0;line-height:1.35;}",
    ".dq{padding:8px 0;border-bottom:1px dashed #e2deee;display:grid;grid-template-columns:auto 1fr;column-gap:9px;font-size:13.8px;line-height:1.58;list-style:none;margin:0;}",
    ".dq-h{font-weight:800;color:#2f1a73;white-space:nowrap;}",
    ".dq-q,.dq-o{grid-column:2;min-width:0;}",
    ".dq-q p{margin:0 0 5px;}.dq-q p:last-child{margin-bottom:0;}",
    ".dq-o{list-style:none;padding:0;margin:5px 0 0;display:grid;gap:4px 16px;}",
    ".dq-o.mc{grid-template-columns:repeat(2,minmax(0,1fr));}",
    ".dq-o.tf{grid-template-columns:1fr;}",
    ".dq-o li{min-width:0;}",
    ".dq-o b{color:#4527a0;font-weight:700;}",
    ".dq-sa{grid-column:2;margin:6px 0 0;color:#4a4566;font-size:13.2px;}",
    ".dq-sa span{display:inline-block;width:130px;border-bottom:1.2px dotted #77728f;}",
    ".dq-pg{background:#f7f5fc;border:1px solid #e6e1f4;border-radius:6px;padding:9px 12px;margin:8px 0;font-size:13.5px;list-style:none;}",
    ".fig{display:block;margin:6px 0;text-align:center;max-width:100%;}",
    ".fig svg{max-width:100%;height:auto;display:inline-block;vertical-align:middle;}",
    ".kpdf-end{margin-top:16px;padding-top:12px;border-top:1px solid #e4e0f0;text-align:center;}",
    ".kpdf-end b{display:block;font-size:13px;letter-spacing:.08em;color:#2f1a73;margin-bottom:4px;}",
    ".kpdf-end span{display:block;font-size:11.5px;color:#6c6684;}",
    ".kpdf-slice{overflow:hidden;position:relative;}",
    ".katex-mathml{display:none!important;}",
    ".katex{font-size:1.06em;}"
  ].join("\n");

  /* Đổi tên id nội bộ trong từng hình SVG để nhiều hình trên cùng 1 trang không đè glyph/clipPath */
  var svgUid = 0;
  function cleanClone(node) {
    var cl = node.cloneNode(true);
    // Bỏ MathML ẩn để nhẹ file và tránh lỗi namespace XML
    $$(".katex-mathml", cl).forEach(function (el) { el.remove(); });
    // Đảm bảo mỗi SVG có id riêng và khai báo xmlns chuẩn
    $$("svg", cl).forEach(function (svg) {
      svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      svg.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
      var prefix = "kf" + (++svgUid) + "_";
      var idMap = Object.create(null);
      $$("[id]", svg).forEach(function (el) {
        var oldId = el.getAttribute("id");
        if (!oldId) return;
        var newId = prefix + oldId;
        idMap[oldId] = newId;
        el.setAttribute("id", newId);
      });
      var hasIds = Object.keys(idMap).length > 0;
      if (hasIds) {
        var all = [svg].concat($$("*", svg));
        all.forEach(function (el) {
          for (var i = 0; i < el.attributes.length; i++) {
            var a = el.attributes[i];
            var v = a.value;
            if (!v) continue;
            if ((a.name === "href" || a.name === "xlink:href") && v.charAt(0) === "#") {
              var key = v.slice(1);
              if (idMap[key]) el.setAttribute(a.name, "#" + idMap[key]);
            } else if (v.indexOf("url(#") !== -1) {
              el.setAttribute(a.name, v.replace(/url\(#([^)]+)\)/g, function (m, k) {
                return idMap[k] ? "url(#" + idMap[k] + ")" : m;
              }));
            }
          }
        });
      }
    });
    return cl;
  }

  /* Gom toàn bộ khối nội dung đề từ #de (tuyệt đối bỏ qua .lock) */
  function extractBlocks(sheet) {
    var blocks = [];
    var sheetHead = $(".sheet-h", sheet);
    var headTitle = sheetHead && $("b", sheetHead) ? $("b", sheetHead).textContent.trim() : document.title;
    var headSub = sheetHead && $("span", sheetHead) ? $("span", sheetHead).textContent.trim() : "";

    var topWrap = document.createElement("div");
    topWrap.className = "kpdf-blk";
    topWrap.innerHTML =
      '<div class="kpdf-top"><span class="kpdf-brand">Kiến Học Toán</span><span>kienhoctoan.vn</span></div>' +
      '<div class="kpdf-head"><b>' + escXml(headTitle) + '</b>' +
      (headSub ? '<span>' + escXml(headSub) + '</span>' : '') + '</div>';
    blocks.push({ el: topWrap, heading: true });

    var kids = Array.prototype.slice.call(sheet.children);
    kids.forEach(function (child) {
      if (child.classList.contains("sheet-h") || child.classList.contains("sheet-bar") || child.classList.contains("lock")) return;
      if (child.classList.contains("dq-part")) {
        blocks.push({ el: cleanClone(child), heading: true });
      } else if (child.classList.contains("dq-list")) {
        Array.prototype.slice.call(child.children).forEach(function (li) {
          var div = document.createElement("div");
          div.className = li.className;
          var cl = cleanClone(li);
          while (cl.firstChild) div.appendChild(cl.firstChild);
          blocks.push({ el: div, heading: li.classList.contains("dq-pg") });
        });
      }
    });

    var endEl = document.createElement("div");
    endEl.className = "kpdf-end";
    endEl.innerHTML = '<b>— HẾT —</b><span>Thi thử trực tuyến, chấm điểm ngay và xem đáp án, lời giải chi tiết tại kienhoctoan.vn</span>';
    blocks.push({ el: endEl, heading: false });

    return { blocks: blocks, title: headTitle };
  }

  /* Đo chiều cao thực của từng khối ở đúng bề rộng A4 và chia trang thông minh */
  function paginateBlocks(blocks) {
    var styleEl = document.createElement("style");
    styleEl.textContent = PDF_CSS;
    var stage = document.createElement("div");
    stage.className = "kpdf-stage";
    stage.style.cssText = "position:fixed;left:-99999px;top:0;width:" + BODY_W + "px;visibility:hidden;pointer-events:none;z-index:-1;";

    blocks.forEach(function (b) { stage.appendChild(b.el); });
    document.head.appendChild(styleEl);
    document.body.appendChild(stage);

    var heights = blocks.map(function (b) {
      var rect = b.el.getBoundingClientRect();
      var cs = getComputedStyle(b.el);
      var mt = parseFloat(cs.marginTop) || 0;
      var mb = parseFloat(cs.marginBottom) || 0;
      return Math.ceil(rect.height + mt + mb);
    });

    stage.remove();
    styleEl.remove();

    var pages = [];
    var cur = [];
    var curH = 0;

    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      var h = heights[i];

      // Nếu 1 khối đơn lẻ cao hơn cả 1 trang A4 -> cắt lát an toàn để không mất chữ
      if (h > BODY_H) {
        if (cur.length) { pages.push(cur); cur = []; curH = 0; }
        var slices = Math.ceil(h / BODY_H);
        for (var s = 0; s < slices; s++) {
          var sliceH = Math.min(BODY_H, h - s * BODY_H);
          var wrap = document.createElement("div");
          wrap.className = "kpdf-slice";
          wrap.style.height = sliceH + "px";
          var inner = b.el.cloneNode(true);
          inner.style.marginTop = (-s * BODY_H) + "px";
          wrap.appendChild(inner);
          pages.push([wrap]);
        }
        continue;
      }

      // Tránh để tiêu đề Phần I/II/III hoặc đoạn dẫn nằm mồ côi ở cuối trang
      var lookAhead = (b.heading && i + 1 < blocks.length) ? Math.min(heights[i + 1], 240) : 0;
      if (cur.length && (curH + h + lookAhead > BODY_H)) {
        pages.push(cur);
        cur = [];
        curH = 0;
      }

      cur.push(b.el);
      curH += h;
    }
    if (cur.length) pages.push(cur);
    return pages;
  }

  /* Chuyển 1 trang HTML (đã chia sẵn vừa A4) thành mảng byte JPEG độ phân giải cao */
  function renderPageToJpeg(pageEls, pageNum, totalPages, title, embeddedCss) {
    var ser = new XMLSerializer();
    var bodyHtml = pageEls.map(function (el) { return ser.serializeToString(el); }).join("");
    var shortT = title.length > 56 ? title.slice(0, 55) + "…" : title;
    var safeCss = embeddedCss.replace(/\]\]>/g, "]]]]><![CDATA[>");

    var pageXml =
      '<div xmlns="http://www.w3.org/1999/xhtml" class="kpdf-root kpdf-page">' +
        '<div class="kpdf-body">' + bodyHtml + '</div>' +
        '<div class="kpdf-foot"><span><b>kienhoctoan.vn</b> · Kiến Học Toán · ' + escXml(shortT) + '</span><span>Trang ' + pageNum + ' / ' + totalPages + '</span></div>' +
      '</div>';

    var svgXml =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + PAGE_W + '" height="' + PAGE_H + '" viewBox="0 0 ' + PAGE_W + ' ' + PAGE_H + '">' +
        '<style><![CDATA[' + safeCss + ']]></style>' +
        '<foreignObject x="0" y="0" width="' + PAGE_W + '" height="' + PAGE_H + '">' + pageXml + '</foreignObject>' +
      '</svg>';

    var dataUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgXml);

    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var draw = function () {
          try {
            var cv = document.createElement("canvas");
            cv.width = PAGE_W * SCALE;
            cv.height = PAGE_H * SCALE;
            var ctx = cv.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, cv.width, cv.height);
            ctx.scale(SCALE, SCALE);
            ctx.drawImage(img, 0, 0, PAGE_W, PAGE_H);
            var jpegUrl = cv.toDataURL("image/jpeg", JPEG_Q);
            if (!jpegUrl || jpegUrl.indexOf("data:image/jpeg;base64,") !== 0) {
              throw new Error("JPEG export failed");
            }
            resolve(base64ToBytes(jpegUrl.slice("data:image/jpeg;base64,".length)));
          } catch (err) {
            reject(err);
          }
        };
        if (img.decode) {
          img.decode().then(draw, draw);
        } else {
          draw();
        }
      };
      img.onerror = function () { reject(new Error("SVG render failed")); };
      img.src = dataUrl;
    });
  }

  /* Đóng gói mảng JPEG các trang A4 thành file nhị phân PDF-1.4 hợp lệ */
  function buildPdfBlob(jpegPages, metaTitle) {
    var enc = new TextEncoder();
    var parts = [];
    var byteLen = 0;
    var offsets = [0]; // object 0

    function pushStr(s) {
      var u8 = enc.encode(s);
      parts.push(u8);
      byteLen += u8.length;
    }
    function pushBytes(u8) {
      parts.push(u8);
      byteLen += u8.length;
    }
    function startObj(id) {
      offsets[id] = byteLen;
      pushStr(id + " 0 obj\n");
    }
    function endObj() {
      pushStr("\nendobj\n");
    }

    // Tiêu đề ASCII an toàn cho trường /Title của PDF
    var asciiTitle = String(metaTitle || "De thi Toan - Kien Hoc Toan")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d")
      .replace(/[^\x20-\x7e]/g, " ").replace(/[()\\]/g, "").trim().slice(0, 120);

    var n = jpegPages.length;
    var wPx = PAGE_W * SCALE;
    var hPx = PAGE_H * SCALE;

    // Header PDF-1.4 + bình luận nhị phân chuẩn
    pushStr("%PDF-1.4\n");
    pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

    // 1: Catalog, 2: Pages, 3: Info
    // Với mỗi trang i (0..n-1): Page = 4 + i*3, Content = 5 + i*3, Image = 6 + i*3
    startObj(1);
    pushStr("<< /Type /Catalog /Pages 2 0 R >>");
    endObj();

    var kids = [];
    for (var i = 0; i < n; i++) kids.push((4 + i * 3) + " 0 R");
    startObj(2);
    pushStr("<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + n + " >>");
    endObj();

    startObj(3);
    pushStr("<< /Title (" + asciiTitle + ") /Creator (Kien Hoc Toan - kienhoctoan.vn) /Producer (Kien Hoc Toan PDF) >>");
    endObj();

    var contentCmd = "q\n" + PDF_W.toFixed(2) + " 0 0 " + PDF_H.toFixed(2) + " 0 0 cm\n/Im0 Do\nQ\n";

    for (var p = 0; p < n; p++) {
      var pageId = 4 + p * 3;
      var contId = 5 + p * 3;
      var imgId = 6 + p * 3;
      var jpg = jpegPages[p];

      startObj(pageId);
      pushStr("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PDF_W.toFixed(2) + " " + PDF_H.toFixed(2) + "] /Resources << /XObject << /Im0 " + imgId + " 0 R >> >> /Contents " + contId + " 0 R >>");
      endObj();

      startObj(contId);
      pushStr("<< /Length " + contentCmd.length + " >>\nstream\n" + contentCmd + "endstream");
      endObj();

      startObj(imgId);
      pushStr("<< /Type /XObject /Subtype /Image /Width " + wPx + " /Height " + hPx + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpg.length + " >>\nstream\n");
      pushBytes(jpg);
      pushStr("\nendstream");
      endObj();
    }

    var totalObjs = 4 + n * 3;
    var xrefPos = byteLen;
    pushStr("xref\n0 " + totalObjs + "\n0000000000 65535 f \n");
    for (var id = 1; id < totalObjs; id++) {
      var off = String(offsets[id]).padStart(10, "0");
      pushStr(off + " 00000 n \n");
    }
    pushStr("trailer\n<< /Size " + totalObjs + " /Root 1 0 R /Info 3 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n");

    return new Blob(parts, { type: "application/pdf" });
  }

  function setBtnsState(btns, text, loading) {
    btns.forEach(function (b) {
      b.disabled = !!loading;
      b.classList.toggle("is-busy", !!loading);
      var sp = $("span", b);
      if (sp) sp.textContent = text;
    });
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }

  function runExport(triggerBtn) {
    if (busy) return;
    var sheet = $("#de");
    if (!sheet) return;
    var btns = $$("[data-pdf-btn]");
    var defaultLabel = (triggerBtn && triggerBtn.getAttribute("data-pdf-label")) || "Tải đề PDF";
    var rawName = ((triggerBtn && triggerBtn.getAttribute("data-pdf-name")) || "de-thi-toan").replace(/\.pdf$/i, "");
    var filename = (rawName.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 90) || "de-thi-toan") + ".pdf";

    busy = true;
    setBtnsState(btns, "Đang tạo PDF…", true);

    waitKatex(sheet)
      .then(function () { return buildEmbeddedCss(); })
      .then(function (embeddedCss) {
        var extracted = extractBlocks(sheet);
        var pages = paginateBlocks(extracted.blocks);
        var jpegs = [];
        var chain = Promise.resolve();
        pages.forEach(function (pageEls, idx) {
          chain = chain.then(function () {
            setBtnsState(btns, "Đang tạo PDF (" + (idx + 1) + "/" + pages.length + ")…", true);
            return renderPageToJpeg(pageEls, idx + 1, pages.length, extracted.title, embeddedCss);
          }).then(function (jpgBytes) {
            jpegs.push(jpgBytes);
          });
        });
        return chain.then(function () {
          return { jpegs: jpegs, title: extracted.title };
        });
      })
      .then(function (res) {
        var blob = buildPdfBlob(res.jpegs, res.title);
        downloadBlob(blob, filename);
        setBtnsState(btns, "Đã tải PDF!", false);
        setTimeout(function () {
          setBtnsState(btns, defaultLabel, false);
          busy = false;
        }, 1800);
      })
      .catch(function (err) {
        console.warn("PDF export fallback to print:", err);
        setBtnsState(btns, defaultLabel, false);
        busy = false;
        // Dự phòng: mở hộp thoại In / Lưu dạng PDF chuẩn của trình duyệt
        window.print();
      });
  }

  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-pdf-btn]") : null;
    if (!btn) return;
    e.preventDefault();
    runExport(btn);
  });
})();
