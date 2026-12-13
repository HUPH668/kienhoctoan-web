/* Trang công khai: menu điện thoại, menu "Đề thi", gợi ý tìm kiếm, bộ lọc thư viện. Không phụ thuộc thư viện ngoài. */
(function () {
  "use strict";
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* ---- menu điện thoại ---- */
  const mb = $(".hd-mb");
  if (mb) mb.addEventListener("click", function () {
    const on = !document.body.classList.contains("nav-open");
    document.body.classList.toggle("nav-open", on); mb.setAttribute("aria-expanded", String(on));
  });

  /* ---- thanh đầu trang đổ bóng khi cuộn + hiện dần thẻ mượt ---- */
  const hd = $(".hd");
  if (hd) {
    const onScroll = function () { hd.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && "IntersectionObserver" in window) {
    const targets = $$(".bk, .ut-tile, .bn-wrap, .hc-card");
    if (targets.length) {
      const io = new IntersectionObserver(function (entries) {
        let idx = 0;
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.style.setProperty("--rv-d", Math.min(idx++ * 45, 240) + "ms");
          en.target.classList.add("pub-rv-in");
          io.unobserve(en.target);
        });
      }, { rootMargin: "0px 0px -24px 0px", threshold: 0.04 });
      targets.forEach(function (el) { el.classList.add("pub-rv"); io.observe(el); });
    }
  }

  /* ---- menu thả xuống "Đề thi" ---- */
  $$(".nv").forEach(function (dd) {
    const b = $(".nv-b", dd);
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      const on = b.getAttribute("aria-expanded") !== "true";
      $$(".nv-b").forEach(function (x) { x.setAttribute("aria-expanded", "false"); });
      b.setAttribute("aria-expanded", String(on));
    });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".nv")) $$(".nv-b").forEach(function (x) { x.setAttribute("aria-expanded", "false"); }); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    $$(".nv-b[aria-expanded=true]").forEach(function (x) { x.setAttribute("aria-expanded", "false"); x.focus(); });
    closeFilter();
  });

  /* ---- gợi ý tìm kiếm (gõ không dấu được) ---- */
  $$("form[data-suggest]").forEach(function (form) {
    const inp = $("input[type=search]", form); if (!inp) return;
    const box = document.createElement("div");
    box.className = "sg"; box.id = inp.id + "-sg"; box.setAttribute("role", "listbox"); box.hidden = true;
    form.appendChild(box); inp.setAttribute("aria-controls", box.id);
    let t = 0, seq = 0, idx = -1, items = [];
    function show(on) { box.hidden = !on; inp.setAttribute("aria-expanded", String(on)); if (!on) idx = -1; }
    function mark() { $$(".sg-i", box).forEach(function (el, i) { el.classList.toggle("on", i === idx); el.setAttribute("aria-selected", String(i === idx)); }); }
    function render(d) {
      items = d.items || [];
      if (!items.length) { box.innerHTML = '<p class="sg-e">Chưa có gợi ý cho “' + esc(d.q) + '”. Nhấn Enter để tìm trong toàn thư viện.</p>'; show(true); return; }
      box.innerHTML = items.map(function (x, i) {
        return '<a class="sg-i" role="option" id="' + box.id + "-" + i + '" href="' + esc(x.u) + '"><span class="sg-g">' + x.g + '</span><span><b>' + esc(x.t) + "</b><small>" + esc(x.s) + "</small></span></a>";
      }).join("") + (d.total > items.length ? '<button type="submit" class="sg-all">Xem tất cả ' + d.total + " kết quả</button>" : "");
      show(true); idx = -1; mark();
    }
    inp.addEventListener("input", function () {
      clearTimeout(t);
      const q = inp.value.trim();
      if (q.length < 2) { show(false); return; }
      box.innerHTML = '<p class="sg-e sg-l"><span class="spin" aria-hidden="true"></span>Đang tìm…</p>'; show(true);
      const my = ++seq;
      t = setTimeout(function () {
        fetch("/api/goi-y?q=" + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (d) { if (my === seq) render(d); })
          .catch(function () { if (my === seq) show(false); });
      }, 200);
    });
    inp.addEventListener("keydown", function (e) {
      if (box.hidden || !items.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const n = items.length;
        idx = e.key === "ArrowDown" ? (idx + 1 >= n ? -1 : idx + 1) : (idx - 1 < -1 ? n - 1 : idx - 1);
        mark();
        inp.setAttribute("aria-activedescendant", idx >= 0 ? box.id + "-" + idx : "");
      } else if (e.key === "Enter" && idx >= 0) { e.preventDefault(); location.href = items[idx].u; }
      else if (e.key === "Escape") { show(false); }
    });
    document.addEventListener("click", function (e) { if (!form.contains(e.target)) show(false); });
    inp.addEventListener("focus", function () { if (box.innerHTML && inp.value.trim().length >= 2) show(true); });
  });

  /* ---- bộ lọc thư viện ---- */
  const flt = $("#flt"), scrim = $(".scrim");
  function openFilter() { document.body.classList.add("flt-open"); if (scrim) scrim.hidden = false; const f = $(".lib-f input,.lib-f a"); if (f) f.focus(); }
  function closeFilter() { if (!document.body.classList.contains("flt-open")) return; document.body.classList.remove("flt-open"); if (scrim) scrim.hidden = true; const b = $("[data-open-filter]"); if (b) b.focus(); }
  $$("[data-open-filter]").forEach(function (b) { b.addEventListener("click", openFilter); });
  $$("[data-close]").forEach(function (b) { b.addEventListener("click", function () { if (b.type !== "submit") closeFilter(); }); });
  if (flt) {
    // máy tính: đổi lựa chọn là lọc ngay; điện thoại (ngăn kéo đang mở): bấm "Xem … đề" mới lọc
    flt.addEventListener("change", function () {
      if (document.body.classList.contains("flt-open")) return;
      document.body.classList.add("loading"); flt.submit();
    });
  }
  $$("select[data-auto-submit]").forEach(function (s) { s.addEventListener("change", function () { document.body.classList.add("loading"); s.form.submit(); }); });

  /* ---- trình chiếu banner quảng cáo trang chủ (khi có từ 2 ảnh trở lên) ---- */
  $$("[data-bn]").forEach(function (wrap) {
    const track = $(".bn-track", wrap), dots = $$("[data-bn-dot]", wrap);
    const n = dots.length; if (!track || n < 2) return;
    let i = 0, tm = 0;
    function go(k) {
      i = ((k % n) + n) % n;
      track.style.transform = "translateX(-" + (i * 100) + "%)";
      dots.forEach(function (d, j) { d.classList.toggle("on", j === i); d.setAttribute("aria-selected", String(j === i)); });
    }
    const prev = $("[data-bn-prev]", wrap), next = $("[data-bn-next]", wrap);
    if (prev) prev.addEventListener("click", function () { go(i - 1); reset(); });
    if (next) next.addEventListener("click", function () { go(i + 1); reset(); });
    dots.forEach(function (d, j) { d.addEventListener("click", function () { go(j); reset(); }); });
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function stop() { clearInterval(tm); tm = 0; }
    function reset() { stop(); if (!reduce) tm = setInterval(function () { go(i + 1); }, 5500); }
    wrap.addEventListener("mouseenter", stop);
    wrap.addEventListener("mouseleave", reset);
    wrap.addEventListener("focusin", stop);
    wrap.addEventListener("focusout", reset);
    reset();
  });

  /* ---- thanh cuộn ngang danh sách Chủ đề hot & Đề mới (trang chủ) ---- */
  $$("[data-rail]").forEach(function (wrap) {
    const track = $("[data-rail-track]", wrap);
    const prev = $("[data-rail-prev]", wrap), next = $("[data-rail-next]", wrap);
    if (!track || (!prev && !next)) return;
    function sync() {
      const max = track.scrollWidth - track.clientWidth - 4;
      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = track.scrollLeft >= max;
    }
    const step = function () { return Math.max(260, Math.round(track.clientWidth * 0.78)); };
    if (prev) prev.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
    if (next) next.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: "smooth" }); });
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync, { passive: true });
    sync();
  });

  /* ---- chia sẻ nhanh & sao chép liên kết ---- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }
  function fallbackCopy(text) {
    return new Promise(function (resolve) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      } catch (e) { }
      resolve();
    });
  }
  $$("[data-copy-url]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const url = btn.getAttribute("data-copy-url") || location.href;
      const title = btn.getAttribute("data-share-title") || document.title;
      const okText = btn.getAttribute("data-copy-ok") || "Đã sao chép ✓";
      const labelEl = $("span", btn);
      const origText = btn.getAttribute("data-orig-label") || (labelEl ? labelEl.textContent : btn.textContent);
      btn.setAttribute("data-orig-label", origText);

      if (btn.hasAttribute("data-share-native") && navigator.share && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) {
        navigator.share({ title: title, url: url }).catch(function () { });
        return;
      }
      copyText(url).then(function () {
        btn.classList.add("is-ok");
        if (labelEl) labelEl.textContent = okText;
        clearTimeout(btn._cpTm);
        btn._cpTm = setTimeout(function () {
          btn.classList.remove("is-ok");
          if (labelEl) labelEl.textContent = origText;
        }, 2200);
      });
    });
  });

  /* ---- ghi nhận lượt xem web thật (bỏ qua localhost và bot) ---- */
  (function () {
    try {
      const h = location.hostname;
      if (h === "localhost" || h === "127.0.0.1" || navigator.webdriver) return;
      let path = location.pathname + (location.pathname === "/tien-ich" && location.search ? location.search : "");
      if (path.length > 160) path = location.pathname.slice(0, 160);
      const key = "kt_pv_" + path, now = Date.now(), last = +sessionStorage.getItem(key) || 0;
      if (now - last < 15000) return;
      sessionStorage.setItem(key, String(now));
      let vid = localStorage.getItem("kt_vid");
      if (!vid || vid.length < 8) {
        vid = "v" + Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem("kt_vid", vid);
      }
      const label = (document.title || "").split(/[–|]/)[0].trim().slice(0, 120);
      const payload = JSON.stringify({ path: path, label: label, vid: vid });
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/luot-xem", new Blob([payload], { type: "application/json" }));
      } else {
        fetch("/api/luot-xem", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true }).catch(function () { });
      }
    } catch (e) { }
  })();
  // Máy tính khoa học (/tien-ich/may-tinh-khoa-hoc) và công thức trong trang đề (#de).
  // Trước đây là script viết thẳng trong HTML (functions/_ui.js); chuyển ra đây để CSP không cần 'unsafe-inline'.
  // pub.js nạp "defer" trước calc.js / katex nên chờ DOMContentLoaded (lúc đó mọi script defer đã chạy xong).
  addEventListener("DOMContentLoaded", function () {
    const m = document.getElementById("khcMount");
    if (m && window.KHCalc) window.KHCalc.mount(m);
    const de = document.getElementById("de"), mx = document.getElementById("kxMacros");
    if (!de || !mx) return;
    let macros = {};
    try { macros = JSON.parse(mx.textContent); } catch { /* giữ rỗng */ }
    let t = 0;
    const i = setInterval(function () {
      if (!window.renderMathInElement && ++t <= 50) return;
      clearInterval(i);
      if (window.renderMathInElement) window.renderMathInElement(de, {
        delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\[", right: "\\]", display: true },
          { left: "$", right: "$", display: false }, { left: "\\(", right: "\\)", display: false }],
        macros: macros, throwOnError: false, strict: "ignore",
      });
    }, 60);
  });
  // Bảng phụ trong trang tiện ích: nút "Toàn màn hình" (trước đây là script trong functions/_tien-ich.js).
  (function () {
    const box = document.getElementById("utBoardBox"), fsBtn = document.getElementById("utFsBtn");
    if (!fsBtn || !box) return;
    fsBtn.addEventListener("click", function () {
      const fe = document.fullscreenElement || document.webkitFullscreenElement;
      if (fe) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      const rq = box.requestFullscreen || box.webkitRequestFullscreen;
      if (rq) try { rq.call(box); } catch { /* trình duyệt không cho: bỏ qua */ }
    });
    document.addEventListener("fullscreenchange", function () {
      fsBtn.textContent = (document.fullscreenElement === box) ? "Thoát toàn màn hình" : "Toàn màn hình";
    });
  })();
  // Phiếu rèn chữ: form chỉ để nhóm ô nhập, không gửi đi (trước đây là onsubmit="return false").
  document.addEventListener("submit", function (e) { if (e.target && e.target.id === "lwForm") e.preventDefault(); });
})();
