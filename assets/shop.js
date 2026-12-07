/* Ví điểm làm bài: nạp điểm bằng chuyển khoản (mã QR VietQR, thầy xác nhận rồi mới cộng), đề đặc biệt, học sinh tự học online.
   Web không giữ tiền, không kết nối ngân hàng: học sinh chuyển thẳng vào tài khoản của thầy, thầy kiểm tra rồi bấm xác nhận. */
(() => {
  "use strict";
  const KT = window.KT, h = KT.h;
  const vnd = (n) => KT.num(n) + "đ";
  // mã BIN ngân hàng theo chuẩn VietQR
  const BANKS = [["970436", "Vietcombank"], ["970415", "VietinBank"], ["970418", "BIDV"], ["970405", "Agribank"], ["970422", "MB Bank"],
    ["970407", "Techcombank"], ["970416", "ACB"], ["970432", "VPBank"], ["970423", "TPBank"], ["970403", "Sacombank"], ["970441", "VIB"],
    ["970443", "SHB"], ["970437", "HDBank"], ["970448", "OCB"], ["970426", "MSB"], ["970440", "SeABank"], ["970431", "Eximbank"], ["970449", "LPBank"], ["970428", "Nam A Bank"]];
  const qrUrl = (b, amount, ref) => "https://img.vietqr.io/image/" + encodeURIComponent(b.bin) + "-" + encodeURIComponent(b.acct) + "-compact2.png?amount=" + amount
    + "&addInfo=" + encodeURIComponent(ref) + "&accountName=" + encodeURIComponent(b.name || "");
  const copyBtn = (text, label) => h("button", { type: "button", class: "btn ghost sm", onclick: async () => {
    try { await navigator.clipboard.writeText(text); KT.toast("Đã chép " + label, "ok"); } catch (e) { KT.toast("Không chép được, em chép tay nhé.", "bad"); }
  } }, "Chép");

  /* ================================================================ HỌC SINH: nạp điểm */
  async function topup(ctx) {
    let info; try { info = await ctx.rpc("topup_info"); } catch (e) { ctx.fail(e); return; }
    let close;
    const body = h("div", { class: "tp" });
    const earn = h("div", { class: "tp-earn" }, h("b", {}, "Cách có thêm điểm miễn phí"),
      h("ul", {}, info.daily ? h("li", {}, "Mỗi ngày nộp ít nhất 1 bài: +" + info.daily + " điểm") : null,
        h("li", {}, "Bài thầy cô giao, Ôn câu sai, Nhiệm vụ hôm nay không tốn điểm")));
    const pend = (info.mine || []).filter((t) => t.status === "pending");
    const list = pend.length ? h("div", { class: "tp-pend" }, h("b", {}, "Đang chờ thầy xác nhận"),
      h("ul", {}, pend.map((t) => h("li", {}, h("span", {}, t.credits + " điểm · " + vnd(t.amount) + " · mã ", h("b", { class: "mono" }, t.ref)),
        h("span", {}, h("button", { class: "btn ghost sm", onclick: () => { close(); showQr(info, t, ctx); } }, "Xem mã QR"),
          h("button", { class: "btn ghost sm", onclick: async () => { await ctx.rpc("topup_cancel", { p_id: t.id }); close(); KT.toast("Đã huỷ lần nạp.", "ok"); } }, "Huỷ")))))) : null;
    if (!info.ready) {
      body.append(h("h3", {}, "Nạp thêm điểm làm bài"), h("p", {}, "Thầy cô chưa mở nạp điểm bằng chuyển khoản." + (info.phone ? " Em liên hệ " + KT.phoneFmt(info.phone) + " để được cấp điểm." : "")), earn);
    } else {
      body.append(h("h3", {}, "Nạp thêm điểm làm bài"),
        h("p", { class: "sub" }, "Chọn gói, chuyển khoản theo mã QR. Thầy kiểm tra tài khoản rồi cộng điểm cho em (thường trong ngày)."),
        h("div", { class: "tp-packs" }, (info.packs || []).map((p, i) => {
          const per = Math.round(p.vnd / p.c);
          return h("button", { type: "button", class: "tp-pack", onclick: async () => {
            try { const t = await ctx.rpc("topup_create", { p_pack: i }); if (t.error) throw new Error(t.error); close(); showQr(info, t, ctx); } catch (e) { ctx.fail(e); }
          } }, h("b", {}, p.c + " điểm"), h("span", { class: "tp-vnd" }, vnd(p.vnd)), h("small", {}, "≈ " + vnd(per) + "/điểm"));
        })), list || "", earn);
    }
    close = KT.modal([body, h("div", { class: "acts" }, h("button", { class: "btn ghost", onclick: () => close() }, "Đóng"))]);
  }
  function showQr(info, t, ctx) {
    const b = info.bank; let close;
    close = KT.modal([h("div", { class: "tp-qr" },
      h("h3", {}, "Chuyển khoản " + vnd(t.amount) + " để nhận " + t.credits + " điểm"),
      h("img", { src: qrUrl(b, t.amount, t.ref), alt: "Mã QR chuyển khoản " + vnd(t.amount) + " nội dung " + t.ref, width: 300, height: 340, loading: "eager" }),
      h("dl", {},
        h("dt", {}, "Ngân hàng"), h("dd", {}, b.bank_name || (BANKS.find((x) => x[0] === b.bin) || [])[1] || b.bin),
        h("dt", {}, "Số tài khoản"), h("dd", {}, h("b", { class: "mono" }, b.acct), copyBtn(b.acct, "số tài khoản")),
        h("dt", {}, "Chủ tài khoản"), h("dd", {}, b.name || ""),
        h("dt", {}, "Số tiền"), h("dd", {}, h("b", {}, vnd(t.amount))),
        h("dt", {}, "Nội dung"), h("dd", {}, h("b", { class: "mono tp-ref" }, t.ref), copyBtn(t.ref, "nội dung"))),
      h("p", { class: "note info" }, "Ghi đúng nội dung ", h("b", {}, t.ref), " để thầy biết là của em. Điểm được cộng sau khi thầy kiểm tra tài khoản.")),
      h("div", { class: "acts" }, h("button", { class: "btn", onclick: () => { close(); KT.toast("Em đợi thầy xác nhận nhé. Điểm sẽ tự cộng vào ví.", "ok"); ctx.onChange && ctx.onChange(); } }, "Em đã chuyển khoản"))]);
  }

  /* ================================================================ GIÁO VIÊN */
  function teacher(ctx) {
    const { T, fail } = ctx;
    const box = h("div", { class: "shop" }, h("p", { class: "sub" }, "Đang tải…"));
    load();
    async function load() {
      let st, pend, online, papers;
      try { [st, pend, online, papers] = await Promise.all([T("t_shop_get"), T("t_topups", { p_status: "pending" }), T("t_online_students"), T("t_papers")]); }
      catch (e) { box.innerHTML = ""; box.append(h("div", { class: "note bad" }, "Chưa tải được phần ví điểm: " + e.message)); return; }
      box.innerHTML = "";
      box.append(pendBox(pend), settings(st), specials(papers), onlineBox(online));
    }
    function pendBox(rows) {
      const p = h("div", { class: "panel shop-p" }, h("h3", {}, "Nạp điểm chờ xác nhận" + (rows.length ? " (" + rows.length + ")" : "")),
        h("p", { class: "sub" }, "Mở ứng dụng ngân hàng, thấy khoản tiền có đúng nội dung và số tiền thì bấm Xác nhận để cộng điểm cho em. Không thấy tiền thì bấm Từ chối."));
      if (!rows.length) { p.append(h("p", { class: "muted" }, "Không có lần nạp nào đang chờ.")); return p; }
      const tb = h("tbody");
      rows.forEach((r) => tb.append(h("tr", {},
        h("td", {}, h("b", { class: "mono" }, r.ref)), h("td", {}, h("b", {}, r.student), h("br"), h("small", { class: "muted" }, r.code + (r.class ? " · " + r.class : r.online ? " · tự học online" : ""))),
        h("td", { class: "num" }, vnd(r.amount)), h("td", { class: "num" }, "+" + r.credits), h("td", {}, KT.dt(r.at)),
        h("td", { class: "shop-act" }, h("button", { class: "btn sm", onclick: () => KT.confirm("Xác nhận đã nhận " + vnd(r.amount) + "?", "Cộng <b>" + r.credits + " điểm</b> cho " + KT.esc(r.student) + " (nội dung " + r.ref + ").", "Xác nhận", () => set(r.id, true)) }, "Xác nhận"),
          h("button", { class: "btn ghost sm", onclick: () => KT.confirm("Từ chối lần nạp " + r.ref + "?", "Học sinh không được cộng điểm.", "Từ chối", () => set(r.id, false)) }, "Từ chối")))));
      p.append(h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Nội dung CK", "Học sinh", "Số tiền", "Điểm", "Lúc", ""].map((x) => h("th", {}, x)))), tb)));
      return p;
    }
    async function set(id, paid) {
      try { const r = await T("t_topup_set", { p_id: id, p_paid: paid }); if (r.error) throw new Error(r.error); KT.toast(paid ? "Đã cộng điểm." : "Đã từ chối.", "ok"); load(); } catch (e) { fail(e); }
    }
    function settings(st) {
      const b = st.bank || {};
      const bin = h("select", { id: "spBin" }, h("option", { value: "" }, "— Chọn ngân hàng —"), BANKS.map(([v, n]) => h("option", { value: v, selected: b.bin === v }, n)));
      const acct = h("input", { id: "spAcct", value: b.acct || "", inputmode: "numeric", placeholder: "Số tài khoản nhận tiền" });
      const name = h("input", { id: "spName", value: b.name || "", placeholder: "VD: LE VAN HUNG", style: "text-transform:uppercase" });
      const packs = (st.packs || []).concat([{}, {}, {}]).slice(0, Math.max(3, (st.packs || []).length));
      const rows = packs.map((p) => ({ c: h("input", { type: "number", min: 1, value: p.c || "", "aria-label": "Số điểm" }), v: h("input", { type: "number", min: 1000, step: 1000, value: p.vnd || "", "aria-label": "Số tiền" }) }));
      const daily = h("input", { id: "spDaily", type: "number", min: 0, max: 10, value: st.daily, style: "width:80px" });
      const on = h("input", { id: "spOn", type: "checkbox", checked: st.online_open });
      const gift = h("input", { id: "spGift", type: "number", min: 0, max: 100, value: st.online_credits, style: "width:80px" });
      const save = async () => {
        const pk = rows.map((r) => ({ c: +r.c.value, vnd: +r.v.value })).filter((x) => x.c > 0 && x.vnd > 0);
        try {
          const r = await T("t_shop_set", { p_packs: pk, p_bank: acct.value.trim() ? { bin: bin.value, acct: acct.value, name: name.value, bank_name: (BANKS.find((x) => x[0] === bin.value) || [])[1] || "" } : null,
            p_daily: +daily.value, p_online_open: on.checked, p_online_credits: +gift.value });
          if (r.error) throw new Error(r.error); KT.toast("Đã lưu cài đặt.", "ok"); load();
        } catch (e) { fail(e); }
      };
      return h("div", { class: "panel shop-p" }, h("h3", {}, "Cài đặt ví điểm"),
        h("div", { class: "shop-grid" },
          h("fieldset", {}, h("legend", {}, "Tài khoản nhận tiền"),
            h("label", { for: "spBin" }, "Ngân hàng"), bin, h("label", { for: "spAcct" }, "Số tài khoản"), acct, h("label", { for: "spName" }, "Tên chủ tài khoản (không dấu)"), name,
            h("p", { class: "sub" }, "Để trống số tài khoản = tắt nạp điểm.")),
          h("fieldset", {}, h("legend", {}, "Gói nạp"),
            h("div", { class: "shop-packs" }, h("span", { class: "sub" }, "Số điểm"), h("span", { class: "sub" }, "Số tiền (đ)"), ...rows.flatMap((r) => [r.c, r.v]))),
          h("fieldset", {}, h("legend", {}, "Điểm miễn phí"),
            h("label", { for: "spDaily" }, "Học mỗi ngày (bài đầu tiên nộp trong ngày)"), daily,
            h("label", { class: "chk" }, on, " Cho học sinh tự đăng ký tự học online (dùng ngay, không cần duyệt)"),
            h("label", { for: "spGift" }, "Điểm tặng khi đăng ký online"), gift)),
        h("div", { class: "acts" }, h("button", { class: "btn", onclick: save }, "Lưu cài đặt")));
    }
    function specials(list) {
      let g = (list[0] && list[0].g) || 12;
      const box = h("div", { class: "panel shop-p" });
      const grades = [...new Set(list.map((p) => p.g))].sort((a, b) => a - b);
      const draw = () => {
        box.innerHTML = "";
        const tb = h("tbody");
        list.filter((p) => p.g === g).forEach((p) => {
          const inp = h("input", { type: "number", min: 2, max: 500, value: p.price || "", placeholder: "thường", style: "width:90px", "aria-label": "Giá đề " + p.title });
          tb.append(h("tr", { class: p.price ? "shop-sp" : "" }, h("td", {}, p.title), h("td", { class: "num" }, p.n + " câu"), h("td", { class: "num" }, String(p.tries || 0)),
            h("td", {}, inp, " ", h("button", { class: "btn ghost sm", onclick: async () => {
              try { const r = await T("t_paper_price", { p_ids: [p.id], p_price: inp.value ? +inp.value : null }); if (r.error) throw new Error(r.error); p.price = inp.value ? +inp.value : null; KT.toast(p.price ? "Đề đặc biệt: " + p.price + " điểm" : "Đã chuyển về đề thường", "ok"); draw(); } catch (e) { fail(e); }
            } }, "Lưu"))));
        });
        box.append(h("h3", {}, "Đề đặc biệt"),
          h("p", { class: "sub" }, "Đề thường: mỗi lần làm 1 điểm. Đề đặc biệt: lần đầu làm tốn số điểm thầy đặt (từ 2 đến 500), làm lại 1 điểm. Ai cũng xem được đề trên trang công khai; muốn thi thử, xem đáp án và lời giải thì cần điểm."),
          h("div", { class: "chips" }, grades.map((x) => h("button", { class: "chip" + (x === g ? " on" : ""), onclick: () => { g = x; draw(); } }, "Toán " + x))),
          list.length ? h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Đề", "Số câu", "Lượt làm", "Giá (điểm)"].map((x) => h("th", {}, x)))), tb)) : h("p", { class: "muted" }, "Chưa có đề nào."));
      };
      draw();
      return box;
    }
    function onlineBox(rows) {
      const tb = h("tbody");
      rows.forEach((r) => tb.append(h("tr", {}, h("td", { class: "mono" }, r.code), h("td", {}, h("b", {}, r.name)), h("td", {}, "Lớp " + (r.grade || "?")),
        h("td", {}, r.phone ? h("a", { href: "tel:" + r.phone }, r.phone) : "–"), h("td", { class: "num" }, String(r.credits)), h("td", { class: "num" }, String(r.n_done)),
        h("td", {}, r.last ? KT.dt(r.last) : "–"), h("td", {}, KT.dt(r.created_at)))));
      return h("div", { class: "panel shop-p" }, h("h3", {}, "Học sinh tự học online (" + rows.length + ")"),
        h("p", { class: "sub" }, "Các em tự đăng ký trên web, chưa thuộc lớp nào. Muốn xếp em vào lớp, dùng mục Lớp & học sinh."),
        rows.length ? h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", {}, h("tr", {}, ["Mã", "Học sinh", "Lớp", "Điện thoại", "Điểm còn", "Bài đã làm", "Học gần nhất", "Đăng ký"].map((x) => h("th", {}, x)))), tb))
          : h("p", { class: "muted" }, "Chưa có em nào."));
    }
    return box;
  }

  KT.shop = { topup, teacher, BANKS };
})();
