/* Xuất đề thi trên trang /de/<slug> thành file PDF A4 tải trực tiếp về máy.
   Chỉ xuất phần đề (#de: tiêu đề, các phần, đoạn dẫn, câu hỏi và hình vẽ SVG);
   KHÔNG xuất đáp án / lời giải. Không phụ thuộc thư viện ngoài. */
(function () {
  "use strict";

  const PAGE_W = 794;      // A4 rộng 210mm ở 96 DPI
  const PAGE_H = 1123;     // A4 cao 297mm ở 96 DPI
  const PAD_X = 46;
  const PAD_TOP = 38;
  const PAD_BOT = 54;      // chừa chỗ cho chân trang "Trang X / N"
  const BODY_W = PAGE_W - PAD_X * 2;
  const BODY_H = PAGE_H - PAD_TOP - PAD_BOT;
  const SCALE = 2;         // 1588x2246 (~192 DPI) sắc nét khi in & phóng to
  const JPEG_Q = 0.92;
  const PDF_W = 595.28;    // A4 rộng (pt)
  const PDF_H = 841.89;    // A4 cao (pt)

  let busy = false;
  let cachedStyleCss = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function escXml(s) {
    return String(s || "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function bytesToBase64(bytes) {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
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
      const hasMath = /\$\$?|\\\(|\\\[/.test(sheet.textContent || "");
      let tries = 0;
      (function check() {
        const rendered = !!$(".katex", sheet);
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

    const loadedKatex = Object.create(null);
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

    const bvFonts = [
      { w: 400, url: "/assets/fonts/bevietnampro-400.woff" },
      { w: 600, url: "/assets/fonts/bevietnampro-600.woff" },
      { w: 700, url: "/assets/fonts/bevietnampro-700.woff" },
      { w: 800, url: "/assets/fonts/bevietnampro-800.woff" }
    ];

    const bvPromise = Promise.all(bvFonts.map(function (f) {
      return fetchBase64(f.url).then(function (b64) {
        return "@font-face{font-family:'Be Vietnam Pro';font-style:normal;font-weight:" + f.w + ";src:url('data:font/woff;base64," + b64 + "') format('woff');}";
      }).catch(function () { return ""; });
    })).then(function (list) { return list.join("\n"); });

    const katexCssPromise = fetch("/assets/katex/katex.min.css", { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (css) {
        if (!css) return "";
        const jobs = [];
        let idx = 0;
        let replaced = css.replace(/@font-face\s*\{[^}]*\}/g, function (block) {
          const famM = block.match(/font-family\s*:\s*["']?([^;"'}]+)["']?/i);
          const woffM = block.match(/url\((["']?)(fonts\/[^)"']+\.woff2)\1\)/i);
          if (!famM || !woffM) return "";
          const fam = famM[1].trim();
          if (!loadedKatex[fam]) return "";
          const token = "/*__KF_" + (idx++) + "__*/";
          const fontUrl = "/assets/katex/" + woffM[2];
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
  const PDF_CSS = [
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
  let svgUid = 0;
  function cleanClone(node) {
    const cl = node.cloneNode(true);
    // Bỏ MathML ẩn để nhẹ file và tránh lỗi namespace XML
    $$(".katex-mathml", cl).forEach(function (el) { el.remove(); });
    // Đảm bảo mỗi SVG có id riêng và khai báo xmlns chuẩn
    $$("svg", cl).forEach(function (svg) {
      svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      svg.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
      const prefix = "kf" + (++svgUid) + "_";
      const idMap = Object.create(null);
      $$("[id]", svg).forEach(function (el) {
        const oldId = el.getAttribute("id");
        if (!oldId) return;
        const newId = prefix + oldId;
        idMap[oldId] = newId;
        el.setAttribute("id", newId);
      });
      const hasIds = Object.keys(idMap).length > 0;
      if (hasIds) {
        const all = [svg].concat($$("*", svg));
        all.forEach(function (el) {
          for (let i = 0; i < el.attributes.length; i++) {
            const a = el.attributes[i];
            const v = a.value;
            if (!v) continue;
            if ((a.name === "href" || a.name === "xlink:href") && v.charAt(0) === "#") {
              const key = v.slice(1);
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
    const blocks = [];
    const sheetHead = $(".sheet-h", sheet);
    const headTitle = sheetHead && $("b", sheetHead) ? $("b", sheetHead).textContent.trim() : document.title;
    const headSub = sheetHead && $("span", sheetHead) ? $("span", sheetHead).textContent.trim() : "";

    const topWrap = document.createElement("div");
    topWrap.className = "kpdf-blk";
    topWrap.innerHTML =
      '<div class="kpdf-top"><span class="kpdf-brand">Kiến Học Toán</span><span>kienhoctoan.vn</span></div>' +
      '<div class="kpdf-head"><b>' + escXml(headTitle) + '</b>' +
      (headSub ? '<span>' + escXml(headSub) + '</span>' : '') + '</div>';
    blocks.push({ el: topWrap, heading: true });

    const kids = Array.prototype.slice.call(sheet.children);
    kids.forEach(function (child) {
      if (child.classList.contains("sheet-h") || child.classList.contains("sheet-bar") || child.classList.contains("lock")) return;
      if (child.classList.contains("dq-part")) {
        blocks.push({ el: cleanClone(child), heading: true });
      } else if (child.classList.contains("dq-list")) {
        Array.prototype.slice.call(child.children).forEach(function (li) {
          const div = document.createElement("div");
          div.className = li.className;
          const cl = cleanClone(li);
          while (cl.firstChild) div.appendChild(cl.firstChild);
          blocks.push({ el: div, heading: li.classList.contains("dq-pg") });
        });
      }
    });

    const endEl = document.createElement("div");
    endEl.className = "kpdf-end";
    endEl.innerHTML = '<b>— HẾT —</b><span>Thi thử trực tuyến, chấm điểm ngay và xem đáp án, lời giải chi tiết tại kienhoctoan.vn</span>';
    blocks.push({ el: endEl, heading: false });

    return { blocks: blocks, title: headTitle };
  }

  /* Đo chiều cao thực của từng khối ở đúng bề rộng A4 và chia trang thông minh */
  function paginateBlocks(blocks) {
    const styleEl = document.createElement("style");
    styleEl.textContent = PDF_CSS;
    const stage = document.createElement("div");
    stage.className = "kpdf-stage";
    stage.style.cssText = "position:fixed;left:-99999px;top:0;width:" + BODY_W + "px;visibility:hidden;pointer-events:none;z-index:-1;";

    blocks.forEach(function (b) { stage.appendChild(b.el); });
    document.head.appendChild(styleEl);
    document.body.appendChild(stage);

    const heights = blocks.map(function (b) {
      const rect = b.el.getBoundingClientRect();
      const cs = getComputedStyle(b.el);
      const mt = parseFloat(cs.marginTop) || 0;
      const mb = parseFloat(cs.marginBottom) || 0;
      return Math.ceil(rect.height + mt + mb);
    });

    stage.remove();
    styleEl.remove();

    const pages = [];
    let cur = [];
    let curH = 0;

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const h = heights[i];

      // Nếu 1 khối đơn lẻ cao hơn cả 1 trang A4 -> cắt lát an toàn để không mất chữ
      if (h > BODY_H) {
        if (cur.length) { pages.push(cur); cur = []; curH = 0; }
        const slices = Math.ceil(h / BODY_H);
        for (let s = 0; s < slices; s++) {
          const sliceH = Math.min(BODY_H, h - s * BODY_H);
          const wrap = document.createElement("div");
          wrap.className = "kpdf-slice";
          wrap.style.height = sliceH + "px";
          const inner = b.el.cloneNode(true);
          inner.style.marginTop = (-s * BODY_H) + "px";
          wrap.appendChild(inner);
          pages.push([wrap]);
        }
        continue;
      }

      // Tránh để tiêu đề Phần I/II/III hoặc đoạn dẫn nằm mồ côi ở cuối trang
      const lookAhead = (b.heading && i + 1 < blocks.length) ? Math.min(heights[i + 1], 240) : 0;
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
    const ser = new XMLSerializer();
    const bodyHtml = pageEls.map(function (el) { return ser.serializeToString(el); }).join("");
    const shortT = title.length > 56 ? title.slice(0, 55) + "…" : title;
    const safeCss = embeddedCss.replace(/\]\]>/g, "]]]]><![CDATA[>");

    const pageXml =
      '<div xmlns="http://www.w3.org/1999/xhtml" class="kpdf-root kpdf-page">' +
        '<div class="kpdf-body">' + bodyHtml + '</div>' +
        '<div class="kpdf-foot"><span><b>kienhoctoan.vn</b> · Kiến Học Toán · ' + escXml(shortT) + '</span><span>Trang ' + pageNum + ' / ' + totalPages + '</span></div>' +
      '</div>';

    const svgXml =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + PAGE_W + '" height="' + PAGE_H + '" viewBox="0 0 ' + PAGE_W + ' ' + PAGE_H + '">' +
        '<style><![CDATA[' + safeCss + ']]></style>' +
        '<foreignObject x="0" y="0" width="' + PAGE_W + '" height="' + PAGE_H + '">' + pageXml + '</foreignObject>' +
      '</svg>';

    const dataUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgXml);

    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () {
        const draw = function () {
          try {
            const cv = document.createElement("canvas");
            cv.width = PAGE_W * SCALE;
            cv.height = PAGE_H * SCALE;
            const ctx = cv.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, cv.width, cv.height);
            ctx.scale(SCALE, SCALE);
            ctx.drawImage(img, 0, 0, PAGE_W, PAGE_H);
            const jpegUrl = cv.toDataURL("image/jpeg", JPEG_Q);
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
    const enc = new TextEncoder();
    const parts = [];
    let byteLen = 0;
    const offsets = [0]; // object 0

    function pushStr(s) {
      const u8 = enc.encode(s);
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
    const asciiTitle = String(metaTitle || "De thi Toan - Kien Hoc Toan")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d")
      .replace(/[^\x20-\x7e]/g, " ").replace(/[()\\]/g, "").trim().slice(0, 120);

    const n = jpegPages.length;
    const wPx = PAGE_W * SCALE;
    const hPx = PAGE_H * SCALE;

    // Header PDF-1.4 + bình luận nhị phân chuẩn
    pushStr("%PDF-1.4\n");
    pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

    // 1: Catalog, 2: Pages, 3: Info
    // Với mỗi trang i (0..n-1): Page = 4 + i*3, Content = 5 + i*3, Image = 6 + i*3
    startObj(1);
    pushStr("<< /Type /Catalog /Pages 2 0 R >>");
    endObj();

    const kids = [];
    for (let i = 0; i < n; i++) kids.push((4 + i * 3) + " 0 R");
    startObj(2);
    pushStr("<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + n + " >>");
    endObj();

    startObj(3);
    pushStr("<< /Title (" + asciiTitle + ") /Creator (Kien Hoc Toan - kienhoctoan.vn) /Producer (Kien Hoc Toan PDF) >>");
    endObj();

    const contentCmd = "q\n" + PDF_W.toFixed(2) + " 0 0 " + PDF_H.toFixed(2) + " 0 0 cm\n/Im0 Do\nQ\n";

    for (let p = 0; p < n; p++) {
      const pageId = 4 + p * 3;
      const contId = 5 + p * 3;
      const imgId = 6 + p * 3;
      const jpg = jpegPages[p];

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

    const totalObjs = 4 + n * 3;
    const xrefPos = byteLen;
    pushStr("xref\n0 " + totalObjs + "\n0000000000 65535 f \n");
    for (let id = 1; id < totalObjs; id++) {
      const off = String(offsets[id]).padStart(10, "0");
      pushStr(off + " 00000 n \n");
    }
    pushStr("trailer\n<< /Size " + totalObjs + " /Root 1 0 R /Info 3 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n");

    return new Blob(parts, { type: "application/pdf" });
  }

  function setBtnsState(btns, text, loading) {
    btns.forEach(function (b) {
      b.disabled = !!loading;
      b.classList.toggle("is-busy", !!loading);
      const sp = $("span", b);
      if (sp) sp.textContent = text;
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }

  function runExport(triggerBtn) {
    if (busy) return;
    const sheet = $("#de");
    if (!sheet) return;
    const btns = $$("[data-pdf-btn]");
    const defaultLabel = (triggerBtn && triggerBtn.getAttribute("data-pdf-label")) || "Tải đề PDF";
    const rawName = ((triggerBtn && triggerBtn.getAttribute("data-pdf-name")) || "de-thi-toan").replace(/\.pdf$/i, "");
    const filename = (rawName.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 90) || "de-thi-toan") + ".pdf";

    busy = true;
    setBtnsState(btns, "Đang tạo PDF…", true);

    waitKatex(sheet)
      .then(function () { return buildEmbeddedCss(); })
      .then(function (embeddedCss) {
        const extracted = extractBlocks(sheet);
        const pages = paginateBlocks(extracted.blocks);
        const jpegs = [];
        let chain = Promise.resolve();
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
        const blob = buildPdfBlob(res.jpegs, res.title);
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
    const btn = e.target && e.target.closest ? e.target.closest("[data-pdf-btn]") : null;
    if (!btn) return;
    e.preventDefault();
    runExport(btn);
  });
})();
