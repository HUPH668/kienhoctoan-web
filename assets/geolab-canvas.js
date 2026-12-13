/* MODULE 1: GEOMETRY LAB — Động cơ Hình học động có ràng buộc toán học (Constrained Dynamic Geometry)
   Hỗ trợ đầy đủ 7 cấu hình tứ giác có ràng buộc bất biến khi kéo thả:
   Tứ giác, Hình thang, Hình thang cân, Hình bình hành, Hình chữ nhật, Hình thoi, Hình vuông,
   cùng công cụ dựng điểm/đoạn/đường thẳng, đo cạnh/góc/đường chéo/giao điểm, ký hiệu bằng nhau / song song / vuông góc,
   lưu/khôi phục trạng thái và chụp sản phẩm PNG. */
(function (global) {
  "use strict";

  var PRESETS = {
    quad: { name: "Tứ giác lồi", desc: "Kéo thả tự do 4 đỉnh A, B, C, D" },
    trapezoid: { name: "Hình thang (AB // CD)", desc: "Luôn duy trì AB // CD khi kéo thả" },
    iso_trapezoid: { name: "Hình thang cân", desc: "Luôn duy trì AB // CD, AD = BC, ∠C = ∠D, AC = BD" },
    parallelogram: { name: "Hình bình hành", desc: "Luôn duy trì AB // CD, AD // BC, OA = OC, OB = OD" },
    rectangle: { name: "Hình chữ nhật", desc: "Luôn duy trì 4 góc 90°, AC = BD, OA = OB = OC = OD" },
    rhombus: { name: "Hình thoi", desc: "Luôn duy trì AB = BC = CD = DA và AC ⊥ BD tại O" },
    square: { name: "Hình vuông", desc: "Luôn duy trì 4 cạnh bằng nhau, 4 góc 90°, AC = BD, AC ⊥ BD" },
  };

  var PX_PER_UNIT = 45; // 45px = 1.0 đơn vị (cm)

  function dist(p, q) { return Math.hypot(p.x - q.x, p.y - q.y); }
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function mul(v, k) { return { x: v.x * k, y: v.y * k }; }
  function dot(a, b) { return a.x * b.x + a.y * b.y; }
  function cross(a, b) { return a.x * b.y - a.y * b.x; }
  function unit(v) { var l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; }
  function perp(u) { return { x: -u.y, y: u.x }; }
  function round1(x) { return Math.round(x * 10) / 10; }
  function round2(x) { return Math.round(x * 100) / 100; }

  function angleDeg(prev, v, next) {
    var u1 = sub(prev, v), u2 = sub(next, v);
    var m = Math.hypot(u1.x, u1.y) * Math.hypot(u2.x, u2.y);
    if (m < 1e-6) return 0;
    var c = Math.max(-1, Math.min(1, dot(u1, u2) / m));
    return (Math.acos(c) * 180) / Math.PI;
  }

  function intersectLines(p1, p2, p3, p4) {
    var d1 = sub(p2, p1), d2 = sub(p4, p3);
    var det = cross(d1, d2);
    if (Math.abs(det) < 1e-6) return null;
    var t = cross(sub(p3, p1), d2) / det;
    return { x: p1.x + t * d1.x, y: p1.y + t * d1.y, t: t };
  }

  function isConvexQuad(pts) {
    var signs = [];
    for (var i = 0; i < 4; i++) {
      var a = pts[i], b = pts[(i + 1) % 4], c = pts[(i + 2) % 4];
      var cr = cross(sub(b, a), sub(c, b));
      if (Math.abs(cr) > 1e-3) signs.push(cr > 0 ? 1 : -1);
    }
    return signs.length === 4 && signs.every(function (s) { return s === signs[0]; });
  }

  function defaultStateFor(preset) {
    if (preset === "quad") {
      return { preset: "quad", pts: [{ x: -2.4, y: -1.7 }, { x: 2.1, y: -1.4 }, { x: 2.9, y: 1.8 }, { x: -2.9, y: 1.5 }] };
    }
    if (preset === "trapezoid") {
      return { preset: "trapezoid", trap: { c: { x: 2.8, y: 1.6 }, d: { x: -2.8, y: 1.6 }, h: 3.1, sA: 0.18, sB: 0.72 } };
    }
    if (preset === "iso_trapezoid") {
      return { preset: "iso_trapezoid", iso: { cx: 0, cy: 0.1, angle: 0, bTop: 3.0, bBot: 5.4, h: 3.0 } };
    }
    if (preset === "parallelogram") {
      return { preset: "parallelogram", para: { a: { x: -1.9, y: -1.5 }, b: { x: 2.8, y: -1.5 }, d: { x: -3.0, y: 1.5 } } };
    }
    if (preset === "rectangle") {
      return { preset: "rectangle", rect: { cx: 0, cy: 0, angle: 0, w: 5.0, h: 3.0 } };
    }
    if (preset === "rhombus") {
      return { preset: "rhombus", rhom: { cx: 0, cy: 0, angle: 0, ha: 3.2, hb: 1.9 } };
    }
    // square
    return { preset: "square", sq: { cx: 0, cy: 0, angle: 0, half: 1.85 } };
  }

  function computeVertices(st) {
    if (st.preset === "quad") {
      return st.pts.map(function (p) { return { x: p.x, y: p.y }; });
    }
    if (st.preset === "trapezoid") {
      var t = st.trap;
      var dir = unit(sub(t.c, t.d));
      var len = Math.max(1.2, dist(t.c, t.d));
      var nrm = { x: dir.y, y: -dir.x }; // hướng lên (y giảm)
      var a = add(add(t.d, mul(dir, t.sA * len)), mul(nrm, t.h));
      var b = add(add(t.d, mul(dir, t.sB * len)), mul(nrm, t.h));
      return [a, b, { x: t.c.x, y: t.c.y }, { x: t.d.x, y: t.d.y }];
    }
    if (st.preset === "iso_trapezoid") {
      var o = st.iso;
      var u = { x: Math.cos(o.angle), y: Math.sin(o.angle) };
      var v = { x: -Math.sin(o.angle), y: Math.cos(o.angle) }; // hướng xuống
      var ctr = { x: o.cx, y: o.cy };
      var halfH = o.h / 2;
      var a2 = add(add(ctr, mul(u, -o.bTop / 2)), mul(v, -halfH));
      var b2 = add(add(ctr, mul(u, o.bTop / 2)), mul(v, -halfH));
      var c2 = add(add(ctr, mul(u, o.bBot / 2)), mul(v, halfH));
      var d2 = add(add(ctr, mul(u, -o.bBot / 2)), mul(v, halfH));
      return [a2, b2, c2, d2];
    }
    if (st.preset === "parallelogram") {
      var p = st.para;
      var c3 = { x: p.b.x + (p.d.x - p.a.x), y: p.b.y + (p.d.y - p.a.y) };
      return [{ x: p.a.x, y: p.a.y }, { x: p.b.x, y: p.b.y }, c3, { x: p.d.x, y: p.d.y }];
    }
    if (st.preset === "rectangle") {
      var r = st.rect;
      var ur = { x: Math.cos(r.angle), y: Math.sin(r.angle) };
      var vr = { x: -Math.sin(r.angle), y: Math.cos(r.angle) };
      var cr = { x: r.cx, y: r.cy };
      var hw = r.w / 2, hh = r.h / 2;
      return [
        add(add(cr, mul(ur, -hw)), mul(vr, -hh)),
        add(add(cr, mul(ur, hw)), mul(vr, -hh)),
        add(add(cr, mul(ur, hw)), mul(vr, hh)),
        add(add(cr, mul(ur, -hw)), mul(vr, hh)),
      ];
    }
    if (st.preset === "rhombus") {
      var rh = st.rhom;
      var u0 = { x: Math.cos(rh.angle), y: Math.sin(rh.angle) };
      var v0 = { x: -Math.sin(rh.angle), y: Math.cos(rh.angle) };
      var c0 = { x: rh.cx, y: rh.cy };
      // A (trái), B (trên), C (phải), D (dưới) -> AC = 2*ha, BD = 2*hb
      return [
        add(c0, mul(u0, -rh.ha)),
        add(c0, mul(v0, -rh.hb)),
        add(c0, mul(u0, rh.ha)),
        add(c0, mul(v0, rh.hb)),
      ];
    }
    // square
    var sq = st.sq;
    var us = { x: Math.cos(sq.angle), y: Math.sin(sq.angle) };
    var vs = { x: -Math.sin(sq.angle), y: Math.cos(sq.angle) };
    var cs = { x: sq.cx, y: sq.cy };
    var hs = sq.half;
    return [
      add(add(cs, mul(us, -hs)), mul(vs, -hs)),
      add(add(cs, mul(us, hs)), mul(vs, -hs)),
      add(add(cs, mul(us, hs)), mul(vs, hs)),
      add(add(cs, mul(us, -hs)), mul(vs, hs)),
    ];
  }

  function createEngine(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d");
    var state = defaultStateFor(opts.preset || "parallelogram");
    var show = Object.assign({
      grid: true, lengths: true, angles: true, diag: true, center: true, ticks: true, rels: true, extra: true
    }, opts.show || {});
    var tool = "move"; // move | point | segment | line
    var extras = { points: [], segs: [], lines: [] }; // đối tượng học sinh tự dựng
    var pendingPt = null;
    var drag = null; // { kind: "vertex"|"extra", idx }
    var lastEventAt = 0;

    function viewSize() {
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(320, Math.round(rect.width || 640));
      var h = Math.max(280, Math.round(rect.height || 400));
      return { w: w, h: h };
    }
    function toScreen(p) {
      var sz = viewSize();
      return { x: sz.w / 2 + p.x * PX_PER_UNIT, y: sz.h / 2 + p.y * PX_PER_UNIT };
    }
    function toWorld(sx, sy) {
      var sz = viewSize();
      return { x: (sx - sz.w / 2) / PX_PER_UNIT, y: (sy - sz.h / 2) / PX_PER_UNIT };
    }
    function clampWorld(w) {
      var sz = viewSize();
      var mx = (sz.w / 2 - 28) / PX_PER_UNIT;
      var my = (sz.h / 2 - 28) / PX_PER_UNIT;
      return { x: Math.max(-mx, Math.min(mx, w.x)), y: Math.max(-my, Math.min(my, w.y)) };
    }

    function applyVertexDrag(idx, wRaw) {
      var w = clampWorld(wRaw);
      if (state.preset === "quad") {
        state.pts[idx] = w;
      } else if (state.preset === "trapezoid") {
        var t = state.trap;
        if (idx === 2) {
          if (dist(w, t.d) >= 1.2) t.c = w;
        } else if (idx === 3) {
          if (dist(w, t.c) >= 1.2) t.d = w;
        } else {
          var dir = unit(sub(t.c, t.d));
          var len = Math.max(1.2, dist(t.c, t.d));
          var nrm = { x: dir.y, y: -dir.x };
          var rel = sub(w, t.d);
          var newH = Math.max(1.0, Math.min(4.2, dot(rel, nrm)));
          var s = dot(rel, dir) / len;
          t.h = newH;
          if (idx === 0) t.sA = Math.max(-0.35, Math.min(t.sB - 0.18, s));
          else t.sB = Math.min(1.35, Math.max(t.sA + 0.18, s));
        }
      } else if (state.preset === "iso_trapezoid") {
        var o = state.iso;
        var u = { x: Math.cos(o.angle), y: Math.sin(o.angle) };
        var v = { x: -Math.sin(o.angle), y: Math.cos(o.angle) };
        var rel2 = sub(w, { x: o.cx, y: o.cy });
        var lx = dot(rel2, u), ly = dot(rel2, v);
        o.h = Math.max(1.2, Math.min(4.4, Math.abs(ly) * 2));
        if (idx === 0 || idx === 1) o.bTop = Math.max(1.0, Math.min(6.4, Math.abs(lx) * 2));
        else o.bBot = Math.max(1.4, Math.min(7.2, Math.abs(lx) * 2));
      } else if (state.preset === "parallelogram") {
        var p = state.para;
        if (idx === 0) p.a = w;
        else if (idx === 1) p.b = w;
        else if (idx === 3) p.d = w;
        else if (idx === 2) {
          // Kéo C giữ nguyên A và B -> cập nhật D = A + (C - B)
          p.d = clampWorld({ x: p.a.x + (w.x - p.b.x), y: p.a.y + (w.y - p.b.y) });
        }
      } else if (state.preset === "rectangle") {
        var r = state.rect;
        var ur = { x: Math.cos(r.angle), y: Math.sin(r.angle) };
        var vr = { x: -Math.sin(r.angle), y: Math.cos(r.angle) };
        var relR = sub(w, { x: r.cx, y: r.cy });
        r.w = Math.max(1.4, Math.min(7.2, Math.abs(dot(relR, ur)) * 2));
        r.h = Math.max(1.2, Math.min(4.6, Math.abs(dot(relR, vr)) * 2));
      } else if (state.preset === "rhombus") {
        var rh = state.rhom;
        var u0 = { x: Math.cos(rh.angle), y: Math.sin(rh.angle) };
        var v0 = { x: -Math.sin(rh.angle), y: Math.cos(rh.angle) };
        var relRh = sub(w, { x: rh.cx, y: rh.cy });
        if (idx === 0 || idx === 2) rh.ha = Math.max(0.8, Math.min(3.8, Math.abs(dot(relRh, u0))));
        else rh.hb = Math.max(0.8, Math.min(2.6, Math.abs(dot(relRh, v0))));
      } else if (state.preset === "square") {
        var sq = state.sq;
        var relS = sub(w, { x: sq.cx, y: sq.cy });
        var rad = Math.hypot(relS.x, relS.y);
        sq.half = Math.max(0.9, Math.min(2.4, rad / Math.SQRT2));
        // Cho phép xoay hình vuông mượt theo góc kéo đỉnh
        var baseAng = [(-3 * Math.PI) / 4, -Math.PI / 4, Math.PI / 4, (3 * Math.PI) / 4][idx];
        sq.angle = Math.atan2(relS.y, relS.x) - baseAng;
      }
    }

    function getMeasurements() {
      var v = computeVertices(state);
      var ab = round2(dist(v[0], v[1]));
      var bc = round2(dist(v[1], v[2]));
      var cd = round2(dist(v[2], v[3]));
      var da = round2(dist(v[3], v[0]));
      var angA = round1(angleDeg(v[3], v[0], v[1]));
      var angB = round1(angleDeg(v[0], v[1], v[2]));
      var angC = round1(angleDeg(v[1], v[2], v[3]));
      var angD = round1(angleDeg(v[2], v[3], v[0]));
      var sum = round1(angA + angB + angC + angD);
      var ac = round2(dist(v[0], v[2]));
      var bd = round2(dist(v[1], v[3]));
      var inter = intersectLines(v[0], v[2], v[1], v[3]);
      var diag = { AC: ac, BD: bd, OA: null, OC: null, OB: null, OD: null, angleO: null };
      if (inter) {
        diag.OA = round2(dist(inter, v[0]));
        diag.OC = round2(dist(inter, v[2]));
        diag.OB = round2(dist(inter, v[1]));
        diag.OD = round2(dist(inter, v[3]));
        diag.angleO = round1(angleDeg(v[0], inter, v[1]));
      }
      var abDir = unit(sub(v[1], v[0])), dcDir = unit(sub(v[2], v[3]));
      var adDir = unit(sub(v[3], v[0])), bcDir = unit(sub(v[2], v[1]));
      var abParCd = Math.abs(cross(abDir, dcDir)) < 0.02;
      var adParBc = Math.abs(cross(adDir, bcDir)) < 0.02;
      var diagPerp = diag.angleO != null && Math.abs(diag.angleO - 90) < 0.6;
      return {
        preset: state.preset,
        presetName: PRESETS[state.preset].name,
        convex: isConvexQuad(v),
        sides: { AB: ab, BC: bc, CD: cd, DA: da },
        angles: { A: angA, B: angB, C: angC, D: angD, sum: sum },
        diagonals: diag,
        relations: { abParCd: abParCd, adParBc: adParBc, diagPerp: diagPerp },
      };
    }

    function drawTick(p1, p2, count, color) {
      var mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      var u = unit(sub(p2, p1));
      var n = perp(u);
      ctx.save();
      ctx.strokeStyle = color || "#dc2626";
      ctx.lineWidth = 2;
      var gap = 5, half = 6;
      for (var i = 0; i < count; i++) {
        var off = (i - (count - 1) / 2) * gap;
        var c = add(mid, mul(u, off));
        ctx.beginPath();
        ctx.moveTo(c.x - n.x * half, c.y - n.y * half);
        ctx.lineTo(c.x + n.x * half, c.y + n.y * half);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawArrowMark(p1, p2, count, color) {
      var u = unit(sub(p2, p1));
      var n = perp(u);
      var base = add(p1, mul(sub(p2, p1), 0.32));
      ctx.save();
      ctx.strokeStyle = color || "#0284c7";
      ctx.lineWidth = 2;
      for (var i = 0; i < count; i++) {
        var tip = add(base, mul(u, i * 6));
        ctx.beginPath();
        ctx.moveTo(tip.x - u.x * 6 + n.x * 4.5, tip.y - u.y * 6 + n.y * 4.5);
        ctx.lineTo(tip.x, tip.y);
        ctx.lineTo(tip.x - u.x * 6 - n.x * 4.5, tip.y - u.y * 6 - n.y * 4.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawRightAngle(v, p1, p2, size) {
      var u1 = unit(sub(p1, v)), u2 = unit(sub(p2, v));
      var q1 = add(v, mul(u1, size));
      var q2 = add(v, mul(u2, size));
      var q3 = add(q1, mul(u2, size));
      ctx.save();
      ctx.strokeStyle = "#d97706";
      ctx.fillStyle = "rgba(245, 158, 11, 0.14)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(v.x, v.y); ctx.lineTo(q1.x, q1.y); ctx.lineTo(q3.x, q3.y); ctx.lineTo(q2.x, q2.y); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    function draw() {
      var sz = viewSize();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(sz.w * dpr) || canvas.height !== Math.round(sz.h * dpr)) {
        canvas.width = Math.round(sz.w * dpr);
        canvas.height = Math.round(sz.h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, sz.w, sz.h);

      // Lưới toạ độ nhẹ
      if (show.grid) {
        ctx.save();
        ctx.strokeStyle = "#eef2f8";
        ctx.lineWidth = 1;
        var ox = sz.w / 2, oy = sz.h / 2;
        for (var x = ox % PX_PER_UNIT; x < sz.w; x += PX_PER_UNIT) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, sz.h); ctx.stroke();
        }
        for (var y = oy % PX_PER_UNIT; y < sz.h; y += PX_PER_UNIT) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(sz.w, y); ctx.stroke();
        }
        ctx.restore();
      }

      var wv = computeVertices(state);
      var sv = wv.map(toScreen);
      var meas = getMeasurements();
      var names = ["A", "B", "C", "D"];

      // Tô nền tứ giác
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sv[0].x, sv[0].y);
      for (var i = 1; i < 4; i++) ctx.lineTo(sv[i].x, sv[i].y);
      ctx.closePath();
      ctx.fillStyle = meas.convex ? "rgba(37, 99, 235, 0.08)" : "rgba(220, 38, 38, 0.08)";
      ctx.fill();
      ctx.strokeStyle = meas.convex ? "#1d4ed8" : "#dc2626";
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.restore();

      // Ký hiệu góc vuông tại đỉnh (nếu = 90°)
      if (show.rels) {
        var angArr = [meas.angles.A, meas.angles.B, meas.angles.C, meas.angles.D];
        for (var k = 0; k < 4; k++) {
          if (Math.abs(angArr[k] - 90) < 0.6) {
            drawRightAngle(sv[k], sv[(k + 3) % 4], sv[(k + 1) % 4], 13);
          }
        }
        if (meas.relations.abParCd) {
          drawArrowMark(sv[0], sv[1], 1, "#0284c7");
          drawArrowMark(sv[3], sv[2], 1, "#0284c7");
        }
        if (meas.relations.adParBc) {
          drawArrowMark(sv[0], sv[3], 2, "#0d9488");
          drawArrowMark(sv[1], sv[2], 2, "#0d9488");
        }
      }

      // Ký hiệu cạnh bằng nhau (tick marks nhóm theo độ dài bằng nhau trong sai số 0.05)
      if (show.ticks) {
        var sideLens = [meas.sides.AB, meas.sides.BC, meas.sides.CD, meas.sides.DA];
        var groups = [];
        for (var si = 0; si < 4; si++) {
          var foundG = -1;
          for (var gi = 0; gi < groups.length; gi++) {
            if (Math.abs(groups[gi].val - sideLens[si]) < 0.05) { foundG = gi; break; }
          }
          if (foundG < 0) groups.push({ val: sideLens[si], idxs: [si] });
          else groups[foundG].idxs.push(si);
        }
        var tickNo = 1;
        groups.forEach(function (g) {
          if (g.idxs.length >= 2) {
            g.idxs.forEach(function (idx) { drawTick(sv[idx], sv[(idx + 1) % 4], tickNo, tickNo === 1 ? "#dc2626" : "#7c3aed"); });
            tickNo++;
          }
        });
      }

      // Đường chéo & giao điểm O
      var interW = intersectLines(wv[0], wv[2], wv[1], wv[3]);
      var interS = interW ? toScreen(interW) : null;
      if (show.diag) {
        ctx.save();
        ctx.setLineDash([7, 5]);
        ctx.strokeStyle = "#7c3aed";
        ctx.lineWidth = 1.9;
        ctx.beginPath(); ctx.moveTo(sv[0].x, sv[0].y); ctx.lineTo(sv[2].x, sv[2].y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sv[1].x, sv[1].y); ctx.lineTo(sv[3].x, sv[3].y); ctx.stroke();
        ctx.restore();
        if (interS && show.rels && meas.relations.diagPerp) {
          drawRightAngle(interS, sv[0], sv[1], 11);
        }
      }

      // Đối tượng học sinh tự dựng (điểm, đoạn, đường thẳng)
      if (show.extra) {
        ctx.save();
        ctx.strokeStyle = "#059669";
        ctx.lineWidth = 1.8;
        extras.segs.forEach(function (s) {
          var a = toScreen(s[0]), b = toScreen(s[1]);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        });
        ctx.setLineDash([4, 4]);
        extras.lines.forEach(function (s) {
          var a = toScreen(s[0]), b = toScreen(s[1]);
          var d = unit(sub(b, a));
          ctx.beginPath();
          ctx.moveTo(a.x - d.x * 1200, a.y - d.y * 1200);
          ctx.lineTo(a.x + d.x * 1200, a.y + d.y * 1200);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        extras.points.forEach(function (pt, idx) {
          var sp = toScreen(pt);
          ctx.fillStyle = "#059669";
          ctx.beginPath(); ctx.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.font = "700 12px 'Be Vietnam Pro', system-ui, sans-serif";
          ctx.fillText(pt.label || ("P" + (idx + 1)), sp.x + 8, sp.y - 6);
        });
        if (pendingPt) {
          var pp = toScreen(pendingPt);
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(pp.x, pp.y, 8, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }

      // Nhãn độ dài cạnh
      if (show.lengths) {
        var sVals = [meas.sides.AB, meas.sides.BC, meas.sides.CD, meas.sides.DA];
        ctx.save();
        ctx.font = "600 12px 'Be Vietnam Pro', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        var cenS = { x: (sv[0].x + sv[1].x + sv[2].x + sv[3].x) / 4, y: (sv[0].y + sv[1].y + sv[2].y + sv[3].y) / 4 };
        for (var j = 0; j < 4; j++) {
          var pA = sv[j], pB = sv[(j + 1) % 4];
          var mid = { x: (pA.x + pB.x) / 2, y: (pA.y + pB.y) / 2 };
          var outDir = unit(sub(mid, cenS));
          var pos = add(mid, mul(outDir, 18));
          var txt = sVals[j].toFixed(2);
          var tw = ctx.measureText(txt).width + 10;
          ctx.fillStyle = "rgba(255,255,255,0.92)";
          ctx.fillRect(pos.x - tw / 2, pos.y - 9, tw, 18);
          ctx.fillStyle = "#1e3a8a";
          ctx.fillText(txt, pos.x, pos.y);
        }
        ctx.restore();
      }

      // Nhãn số đo góc
      if (show.angles) {
        var aVals = [meas.angles.A, meas.angles.B, meas.angles.C, meas.angles.D];
        ctx.save();
        ctx.font = "700 11.5px 'Be Vietnam Pro', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (var ai = 0; ai < 4; ai++) {
          var u1 = unit(sub(sv[(ai + 3) % 4], sv[ai]));
          var u2 = unit(sub(sv[(ai + 1) % 4], sv[ai]));
          var bis = unit(add(u1, u2));
          var ap = add(sv[ai], mul(bis, 28));
          ctx.fillStyle = "#7c3aed";
          ctx.fillText(aVals[ai].toFixed(1) + "°", ap.x, ap.y);
        }
        ctx.restore();
      }

      // Giao điểm O
      if (show.center && show.diag && interS) {
        ctx.save();
        ctx.fillStyle = "#7c3aed";
        ctx.beginPath(); ctx.arc(interS.x, interS.y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.font = "800 13px 'Be Vietnam Pro', system-ui, sans-serif";
        ctx.fillStyle = "#5b21b6";
        ctx.fillText("O" + (show.angles && meas.diagonals.angleO != null ? " (" + meas.diagonals.angleO.toFixed(1) + "°)" : ""), interS.x + 10, interS.y - 8);
        ctx.restore();
      }

      // 4 Đỉnh A, B, C, D (kéo thả trực quan)
      var cenAll = { x: (sv[0].x + sv[1].x + sv[2].x + sv[3].x) / 4, y: (sv[0].y + sv[1].y + sv[2].y + sv[3].y) / 4 };
      for (var vi = 0; vi < 4; vi++) {
        var pt = sv[vi];
        var active = drag && drag.kind === "vertex" && drag.idx === vi;
        ctx.save();
        ctx.fillStyle = active ? "#f59e0b" : "#2563eb";
        ctx.beginPath(); ctx.arc(pt.x, pt.y, active ? 8.5 : 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4; ctx.stroke();
        var ldir = unit(sub(pt, cenAll));
        var lp = add(pt, mul(ldir, 18));
        ctx.font = "800 14px 'Be Vietnam Pro', system-ui, sans-serif";
        ctx.fillStyle = "#0f172a";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(names[vi], lp.x, lp.y);
        ctx.restore();
      }

      // Cảnh báo nhỏ nếu tứ giác tự do bị kéo lõm/tự cắt
      if (!meas.convex) {
        ctx.save();
        ctx.fillStyle = "rgba(220,38,38,0.92)";
        ctx.fillRect(12, 12, 268, 28);
        ctx.fillStyle = "#fff";
        ctx.font = "600 12px 'Be Vietnam Pro', system-ui, sans-serif";
        ctx.fillText("Lưu ý: Tứ giác đang không lồi — kéo đỉnh lại nhé!", 22, 30);
        ctx.restore();
      }

      if (opts.onChange) opts.onChange(meas);
    }

    function pointerPos(e) {
      var rect = canvas.getBoundingClientRect();
      var cx = (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX);
      var cy = (e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY);
      return { x: cx - rect.left, y: cy - rect.top };
    }

    function hitPoint(sp) {
      var sv = computeVertices(state).map(toScreen);
      for (var i = 0; i < 4; i++) {
        if (Math.hypot(sp.x - sv[i].x, sp.y - sv[i].y) <= 18) return { kind: "vertex", idx: i, world: computeVertices(state)[i] };
      }
      for (var j = 0; j < extras.points.length; j++) {
        var ep = toScreen(extras.points[j]);
        if (Math.hypot(sp.x - ep.x, sp.y - ep.y) <= 14) return { kind: "extra", idx: j, world: extras.points[j] };
      }
      return null;
    }

    function onDown(e) {
      var sp = pointerPos(e);
      var hit = hitPoint(sp);
      if (tool === "move") {
        if (hit) {
          e.preventDefault();
          drag = { kind: hit.kind, idx: hit.idx };
          draw();
        }
        return;
      }
      e.preventDefault();
      var wPt = hit ? { x: hit.world.x, y: hit.world.y } : clampWorld(toWorld(sp.x, sp.y));
      if (tool === "point") {
        var lbl = String.fromCharCode(69 + (extras.points.length % 18)); // E, F, G...
        extras.points.push({ x: wPt.x, y: wPt.y, label: lbl });
        if (opts.onEvent) opts.onEvent("construct", { tool: "point", label: lbl });
        draw();
      } else if (tool === "segment" || tool === "line") {
        if (!pendingPt) {
          pendingPt = wPt;
          draw();
        } else {
          if (tool === "segment") extras.segs.push([pendingPt, wPt]);
          else extras.lines.push([pendingPt, wPt]);
          pendingPt = null;
          if (opts.onEvent) opts.onEvent("construct", { tool: tool });
          draw();
        }
      }
    }

    function onMove(e) {
      if (!drag) return;
      e.preventDefault();
      var sp = pointerPos(e);
      var w = toWorld(sp.x, sp.y);
      if (drag.kind === "vertex") applyVertexDrag(drag.idx, w);
      else if (drag.kind === "extra" && extras.points[drag.idx]) {
        var cw = clampWorld(w);
        extras.points[drag.idx].x = cw.x;
        extras.points[drag.idx].y = cw.y;
      }
      draw();
    }

    function onUp() {
      if (!drag) return;
      // Ghi lại MỖI lần thả chuột kèm tóm tắt hình dạng lúc thả (phục vụ phân tích chiến lược khám phá).
      lastEventAt = Date.now();
      if (opts.onEvent) {
        var mm = getMeasurements();
        opts.onEvent("drag", {
          preset: state.preset, target: drag.kind + "_" + drag.idx, convex: !!mm.convex,
          sides: mm.sides, angles: mm.angles,
          diag: { AC: mm.diagonals.AC, BD: mm.diagonals.BD, angleO: mm.diagonals.angleO },
        });
      }
      drag = null;
      draw();
    }

    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("resize", draw);

    draw();

    return {
      PRESETS: PRESETS,
      draw: draw,
      setPreset: function (p, showOverrides) {
        state = defaultStateFor(PRESETS[p] ? p : "parallelogram");
        extras = { points: [], segs: [], lines: [] };
        pendingPt = null;
        if (showOverrides) Object.assign(show, showOverrides);
        draw();
      },
      reset: function () {
        state = defaultStateFor(state.preset);
        extras = { points: [], segs: [], lines: [] };
        pendingPt = null;
        if (opts.onEvent) opts.onEvent("reset", { preset: state.preset });
        draw();
      },
      setTool: function (t) { tool = t; pendingPt = null; draw(); },
      setShow: function (k, v) { show[k] = !!v; draw(); },
      getShow: function () { return Object.assign({}, show); },
      getMeasurements: getMeasurements,
      exportState: function () { return JSON.parse(JSON.stringify({ state: state, show: show, extras: extras })); },
      importState: function (saved) {
        if (!saved || !saved.state || !PRESETS[saved.state.preset]) return false;
        state = JSON.parse(JSON.stringify(saved.state));
        if (saved.show) Object.assign(show, saved.show);
        if (saved.extras) extras = JSON.parse(JSON.stringify(saved.extras));
        draw();
        return true;
      },
      snapshotPng: function () {
        draw();
        return canvas.toDataURL("image/png");
      },
      destroy: function () {
        canvas.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("resize", draw);
      },
    };
  }

  global.KHGeoLabEngine = {
    PRESETS: PRESETS,
    create: createEngine,
  };
})(window);
