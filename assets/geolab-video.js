/* AI-GeoLab Animated Intro Video Player (KHGeoLabVideo)
   Video hoạt hình toán học 16:9 (60fps HiDPI Canvas) với phụ đề tiếng Việt đồng bộ,
   thanh tua thời gian, Phát/Tạm dừng/Xem lại, bật/tắt phụ đề (CC) và tuỳ chọn giọng đọc thuyết minh tiếng Việt
   cho trọn bộ 9 tình huống mở đầu chương III Tứ giác (Toán 8). */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function fmtSec(s) {
    s = Math.max(0, Math.floor(s));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  // Kịch bản 4 cảnh × ~5 giây (tổng 20 giây) có phụ đề đồng bộ cho từng bài t1..t9
  const SCRIPTS = {
    t1: {
      title: "Tình huống Bài 1 · Tứ giác",
      duration: 20,
      scenes: [
        { t0: 0, t1: 5, label: "Cảnh 1 · Ghép hình", sub: "Ghép hai miếng bìa hình tam giác có chung một cạnh AC để tạo thành một tứ giác ABCD." },
        { t0: 5, t1: 10, label: "Cảnh 2 · Chia góc", sub: "Mỗi tam giác đều có tổng ba góc trong bằng 180°. Ghép lại ta có tổng 180° + 180° = 360°." },
        { t0: 10, t1: 15, label: "Cảnh 3 · Biến đổi động", sub: "Khi kéo thay đổi hình dạng tứ giác lồi, từng góc thay đổi liên tục nhưng tổng bốn góc vẫn giữ nguyên 360°!" },
        { t0: 15, t1: 20, label: "Cảnh 4 · Câu hỏi khám phá", sub: "Hãy sang Bước 2 kéo thả trực tiếp các đỉnh A, B, C, D để tự kiểm chứng quy luật này nhé!" },
      ],
    },
    t2: {
      title: "Tình huống Bài 2 · Hình thang",
      duration: 20,
      scenes: [
        { t0: 0, t1: 5, label: "Cảnh 1 · Thực tế", sub: "Mặt cắt con đê, mái nhà và chiếc thang xếp quen thuộc đều có mặt trên và mặt đáy song song với nhau." },
        { t0: 5, t1: 10, label: "Cảnh 2 · Mô hình hoá", sub: "Tứ giác ABCD có hai cạnh đối song song (AB ∥ CD) được gọi là hình thang với hai đáy AB và CD." },
        { t0: 10, t1: 15, label: "Cảnh 3 · Quan sát góc", sub: "Khi thay đổi độ nghiêng cạnh bên, cặp góc kề một cạnh bên (∠A và ∠D) là hai góc trong cùng phía." },
        { t0: 15, t1: 20, label: "Cảnh 4 · Câu hỏi khám phá", sub: "Liệu tổng ∠A + ∠D và ∠B + ∠C của hình thang có luôn bằng 180°? Cùng đo thử trên hình động!" },
      ],
    },
    t3: {
      title: "Tình huống Bài 3 · Hình thang cân",
      duration: 20,
      scenes: [
        { t0: 0, t1: 5, label: "Cảnh 1 · Nhịp cầu cân đối", sub: "Các nhịp cầu thép và chân bàn học thường được thiết kế cân xứng hai bên qua trục đối xứng thẳng đứng." },
        { t0: 5, t1: 10, label: "Cảnh 2 · Hai góc kề đáy", sub: "Hình thang ABCD có hai góc kề một đáy bằng nhau (∠C = ∠D) được gọi là hình thang cân." },
        { t0: 10, t1: 15, label: "Cảnh 3 · Cạnh bên & Đường chéo", sub: "Quan sát hai thanh giằng chéo AC và BD cùng hai cạnh bên AD, BC khi cầu thay đổi độ rộng." },
        { t0: 15, t1: 20, label: "Cảnh 4 · Câu hỏi khám phá", sub: "Hai cạnh bên và hai đường chéo của hình thang cân có luôn bằng nhau không? Hãy tự kiểm chứng!" },
      ],
    },
    t4: {
      title: "Tình huống Bài 4 · Hình bình hành",
      duration: 20,
      scenes: [
        { t0: 0, t1: 5, label: "Cảnh 1 · Cửa xếp & Cần gạt nước", sub: "Cửa xếp sắt và thanh gạt nước ô tô chuyển động nghiêng qua lại nhưng các thanh đối diện luôn song song!" },
        { t0: 5, t1: 10, label: "Cảnh 2 · Ràng buộc song song", sub: "Mỗi ô khung là một hình bình hành ABCD có AB ∥ CD và AD ∥ BC — các cạnh đối luôn giữ đều nhau." },
        { t0: 10, t1: 15, label: "Cảnh 3 · Giao điểm O", sub: "Nối hai đường chéo AC và BD cắt nhau tại O: dù khung cửa nghiêng thế nào, O vẫn chia đôi mỗi đường chéo!" },
        { t0: 15, t1: 20, label: "Cảnh 4 · Câu hỏi khám phá", sub: "Cạnh đối, góc đối và hai đường chéo hình bình hành có tính chất gì bất biến? Bắt đầu khám phá ngay!" },
      ],
    },
    t5: {
      title: "Tình huống Bài 5 · Hình chữ nhật",
      duration: 20,
      scenes: [
        { t0: 0, t1: 5, label: "Cảnh 1 · Khung cửa thợ mộc", sub: "Bác thợ mộc đóng khung cửa gỗ hình bình hành, rồi căn chỉnh cho đến khi bốn góc đều vuông 90°." },
        { t0: 5, t1: 10, label: "Cảnh 2 · Mẹo đo thước dây", sub: "Để kiểm tra khung cửa đã thật sự vuông vức chưa, bác thợ mộc chỉ cần kéo thước dây đo hai đường chéo AC và BD!" },
        { t0: 10, t1: 15, label: "Cảnh 3 · Đường chéo bằng nhau", sub: "Khi khung cửa là hình chữ nhật, hai đường chéo AC = BD và cắt nhau tại trung điểm O cách đều 4 đỉnh." },
        { t0: 15, t1: 20, label: "Cảnh 4 · Câu hỏi khám phá", sub: "Vì sao hình bình hành chỉ cần hai đường chéo bằng nhau là trở thành hình chữ nhật? Cùng thí nghiệm nhé!" },
      ],
    },
    t6: {
      title: "Tình huống Bài 6 · Hình thoi",
      duration: 20,
      scenes: [
        { t0: 0, t1: 5, label: "Cảnh 1 · Kích nâng ô tô & Con diều", sub: "Khung kích nâng ô tô và khung con diều gồm bốn thanh kim loại bằng nhau (AB = BC = CD = DA)." },
        { t0: 5, t1: 10, label: "Cảnh 2 · Co giãn linh hoạt", sub: "Khi quay trục vít, khung hình thoi nâng lên hạ xuống liên tục nhưng bốn cạnh vẫn luôn bằng nhau." },
        { t0: 10, t1: 15, label: "Cảnh 3 · Hai đường chéo vuông góc", sub: "Chú ý góc tại giao điểm O của hai đường chéo: AC và BD luôn tạo thành góc vuông 90° và chia đôi các góc đỉnh!" },
        { t0: 15, t1: 20, label: "Cảnh 4 · Câu hỏi khám phá", sub: "Những tính chất đặc biệt nào của đường chéo chỉ xuất hiện ở hình thoi? Hãy kéo thử trên Geometry Lab!" },
      ],
    },
    t7: {
      title: "Tình huống Bài 7 · Hình vuông",
      duration: 20,
      scenes: [
        { t0: 0, t1: 5, label: "Cảnh 1 · Bàn cờ & Gạch lát nền", sub: "Mỗi ô bàn cờ vua hay viên gạch lát nền chuẩn xác đều có bốn cạnh bằng nhau và bốn góc vuông 90°." },
        { t0: 5, t1: 10, label: "Cảnh 2 · Hội tụ hai họ hình", sub: "Hình vuông vừa là một hình chữ nhật đặc biệt, lại vừa là một hình thoi đặc biệt!" },
        { t0: 10, t1: 15, label: "Cảnh 3 · Đường chéo hoàn hảo", sub: "Hai đường chéo hình vuông vừa bằng nhau (AC = BD), vừa vuông góc (AC ⊥ BD), vừa tạo góc 45° với các cạnh." },
        { t0: 15, t1: 20, label: "Cảnh 4 · Câu hỏi khám phá", sub: "Cần thêm điều kiện tối thiểu nào để hình chữ nhật hoặc hình thoi trở thành hình vuông? Cùng khám phá!" },
      ],
    },
    t8: {
      title: "Tình huống Bài 8 · Mối quan hệ các tứ giác",
      duration: 20,
      scenes: [
        { t0: 0, t1: 5, label: "Cảnh 1 · Từ tứ giác đến hình bình hành", sub: "Thêm 1 cặp cạnh song song ta có Hình thang; thêm 2 cặp cạnh song song ta có Hình bình hành." },
        { t0: 5, t1: 10, label: "Cảnh 2 · Hai nhánh đặc biệt", sub: "Từ hình bình hành: thêm góc vuông tạo ra Hình chữ nhật; làm 2 cạnh kề bằng nhau tạo ra Hình thoi." },
        { t0: 10, t1: 15, label: "Cảnh 3 · Điểm giao hội: Hình vuông", sub: "Khi hội tụ cả tính chất Hình chữ nhật và Hình thoi, ta nhận được Hình vuông nằm ở vùng giao nhau!" },
        { t0: 15, t1: 20, label: "Cảnh 4 · Câu hỏi khám phá", sub: "Mọi hình vuông đều là hình chữ nhật — chiều ngược lại có đúng không? Hãy kiểm chứng bằng sơ đồ bao hàm!" },
      ],
    },
    t9: {
      title: "Tình huống Bài 9 · Luyện tập tổng hợp",
      duration: 20,
      scenes: [
        { t0: 0, t1: 5, label: "Cảnh 1 · Bản vẽ sân chơi trường học", sub: "Một bản thiết kế sân chơi gồm 4 khu vực: sân khấu hình thang, lối đi bình hành, vườn hoa thoi và sân chữ nhật." },
        { t0: 5, t1: 10, label: "Cảnh 2 · Đọc dấu hiệu hình học", sub: "Người kĩ sư dùng các dấu hiệu về cạnh song song, góc vuông và đường chéo để phân loại chính xác từng khu." },
        { t0: 10, t1: 15, label: "Cảnh 3 · Kiểm tra bằng đo đạc & lập luận", sub: "Kết hợp số đo thực nghiệm trên hình động với chứng minh định lí giúp thiết kế đạt độ chính xác tuyệt đối." },
        { t0: 15, t1: 20, label: "Cảnh 4 · Thử thách cuối chương", sub: "Em đã sẵn sàng vận dụng toàn bộ kiến thức chương Tứ giác để giải quyết bài toán tổng hợp chưa?" },
      ],
    },
  };

  function drawGrid(ctx, w, h) {
    ctx.save();
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 30, w * 0.5, h * 0.5, w * 0.65);
    grad.addColorStop(0, "#1e2952");
    grad.addColorStop(1, "#0b1124");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(148,163,184,0.10)";
    ctx.lineWidth = 1;
    const step = 36;
    for (let x = step; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = step; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.restore();
  }

  function drawPoly(ctx, pts, fill, stroke, lw) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 3; ctx.lineJoin = "round"; ctx.stroke(); }
    ctx.restore();
  }

  function drawLine(ctx, p1, p2, color, lw, dash) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.5;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    ctx.restore();
  }

  function drawPts(ctx, pts, labels, color) {
    ctx.save();
    pts.forEach(function (p, i) {
      ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2);
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.strokeStyle = color || "#60a5fa"; ctx.lineWidth = 2.6; ctx.stroke();
      if (labels && labels[i]) {
        ctx.font = "800 15px 'Be Vietnam Pro',system-ui,sans-serif";
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        const offY = p[1] < 190 ? -15 : 22;
        ctx.fillText(labels[i], p[0], p[1] + offY);
      }
    });
    ctx.restore();
  }

  function drawBadge(ctx, x, y, text, bg, fg) {
    ctx.save();
    ctx.font = "700 13.5px 'Be Vietnam Pro',system-ui,sans-serif";
    const tw = ctx.measureText(text).width + 20;
    ctx.fillStyle = bg || "rgba(15,23,42,0.82)";
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.2;
    const rx = x - tw / 2, ry = y - 14, rw = tw, rh = 28, r = 9;
    ctx.beginPath();
    ctx.moveTo(rx + r, ry); ctx.lineTo(rx + rw - r, ry); ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
    ctx.lineTo(rx + rw, ry + rh - r); ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh);
    ctx.lineTo(rx + r, ry + rh); ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r);
    ctx.lineTo(rx, ry + r); ctx.quadraticCurveTo(rx, ry, rx + r, ry); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = fg || "#ffd23f";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawRightSquare(ctx, vx, vy, ux, uy, wx, wy, size, color) {
    const d1 = Math.hypot(ux - vx, uy - vy) || 1, d2 = Math.hypot(wx - vx, wy - vy) || 1;
    const a1 = [(ux - vx) / d1 * size, (uy - vy) / d1 * size];
    const a2 = [(wx - vx) / d2 * size, (wy - vy) / d2 * size];
    ctx.save();
    ctx.strokeStyle = color || "#34d399";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(vx + a1[0], vy + a1[1]);
    ctx.lineTo(vx + a1[0] + a2[0], vy + a1[1] + a2[1]);
    ctx.lineTo(vx + a2[0], vy + a2[1]);
    ctx.stroke();
    ctx.restore();
  }

  function renderFrame(ctx, w, h, topicId, t) {
    drawGrid(ctx, w, h);
    const cx = w / 2, cy = h * 0.44;
    const sIdx = Math.min(3, Math.floor(t / 5));
    const st = clamp((t - sIdx * 5) / 5, 0, 1);
    const e = ease(st);

    if (topicId === "t1") {
      // Ghép 2 tam giác -> biến đổi đỉnh -> tổng góc 360°
      const sep = sIdx === 0 ? lerp(58, 0, e) : 0;
      const dx = sIdx >= 2 ? Math.sin((t - 10) * 1.4) * 34 : 0;
      const dy = sIdx >= 2 ? Math.cos((t - 10) * 1.1) * 20 : 0;
      const A = [cx - 140, cy - 25], C = [cx + 130, cy + 15];
      const B = [cx - 25 + dx, cy - 115 + dy], D = [cx + 15 - dx * 0.6, cy + 105 - dy * 0.5];
      const tri1 = [[A[0], A[1] - sep * 0.5], [B[0], B[1] - sep * 0.5], [C[0], C[1] - sep * 0.5]];
      const tri2 = [[A[0], A[1] + sep * 0.5], [C[0], C[1] + sep * 0.5], [D[0], D[1] + sep * 0.5]];
      drawPoly(ctx, tri1, "rgba(99,102,241,0.28)", "#818cf8", 2.8);
      drawPoly(ctx, tri2, "rgba(14,165,233,0.26)", "#38bdf8", 2.8);
      if (sIdx >= 1) drawLine(ctx, A, C, "#ffd23f", 2.4, [6, 5]);
      drawPts(ctx, [A, B, C, D], ["A", "B", "C", "D"], "#a5b4fc");
      if (sIdx === 1) {
        drawBadge(ctx, cx - 20, cy - 52, "△ABC = 180°", "rgba(79,70,229,0.88)", "#fff");
        drawBadge(ctx, cx + 10, cy + 56, "△ADC = 180°", "rgba(2,132,199,0.88)", "#fff");
      } else if (sIdx >= 2) {
        drawBadge(ctx, cx, cy - 142, "∠A + ∠B + ∠C + ∠D = 360° (Bất biến!)", "rgba(5,150,105,0.9)", "#fff");
      }

    } else if (topicId === "t2") {
      // Hình thang (mặt cắt con đê)
      const shift = sIdx >= 2 ? Math.sin((t - 10) * 1.5) * 38 : 0;
      const A = [cx - 95 + shift * 0.5, cy - 75], B = [cx + 85 + shift * 0.5, cy - 75];
      const C = [cx + 165, cy + 78], D = [cx - 165, cy + 78];
      if (sIdx === 0) {
        drawLine(ctx, [40, cy + 78], [w - 40, cy + 78], "rgba(52,211,153,0.45)", 4);
      }
      drawPoly(ctx, [A, B, C, D], "rgba(56,189,248,0.22)", "#38bdf8", 3.2);
      if (sIdx >= 1) {
        drawLine(ctx, A, B, "#ffd23f", 4.5);
        drawLine(ctx, D, C, "#ffd23f", 4.5);
        drawBadge(ctx, cx, cy - 106, "Đáy trên AB ∥ Đáy dưới CD", "rgba(217,119,6,0.9)", "#fff");
      }
      if (sIdx >= 2) {
        drawBadge(ctx, cx - 175, cy, "∠A + ∠D = 180°", "rgba(79,70,229,0.92)", "#fff");
        drawBadge(ctx, cx + 185, cy, "∠B + ∠C = 180°", "rgba(79,70,229,0.92)", "#fff");
      }
      drawPts(ctx, [A, B, C, D], ["A", "B", "C", "D"], "#38bdf8");

    } else if (topicId === "t3") {
      // Hình thang cân (nhịp cầu thép đối xứng)
      const spread = sIdx >= 2 ? Math.sin((t - 10) * 1.3) * 26 : 0;
      const A = [cx - 95 - spread * 0.4, cy - 75], B = [cx + 95 + spread * 0.4, cy - 75];
      const C = [cx + 165 + spread * 0.4, cy + 78], D = [cx - 165 - spread * 0.4, cy + 78];
      drawLine(ctx, [cx, cy - 125], [cx, cy + 110], "rgba(255,210,63,0.45)", 2, [6, 5]);
      drawPoly(ctx, [A, B, C, D], "rgba(139,92,246,0.24)", "#a78bfa", 3.2);
      if (sIdx >= 1) {
        drawLine(ctx, A, D, "#34d399", 4);
        drawLine(ctx, B, C, "#34d399", 4);
        drawBadge(ctx, cx, cy + 106, "Hai góc đáy ∠D = ∠C · Hai cạnh bên AD = BC", "rgba(109,40,217,0.9)", "#fff");
      }
      if (sIdx >= 2) {
        drawLine(ctx, A, C, "#ffd23f", 3, [8, 4]);
        drawLine(ctx, B, D, "#ffd23f", 3, [8, 4]);
        drawBadge(ctx, cx, cy - 110, "Hai đường chéo AC = BD", "rgba(5,150,105,0.92)", "#fff");
      }
      drawPts(ctx, [A, B, C, D], ["A", "B", "C", "D"], "#c4b5fd");

    } else if (topicId === "t4") {
      // Hình bình hành (cửa xếp / cần gạt nước nghiêng liên tục)
      const skew = Math.sin(t * 1.35) * 62;
      const A = [cx - 125 + skew, cy - 75], B = [cx + 105 + skew, cy - 75];
      const C = [cx + 105 - skew * 0.4, cy + 75], D = [cx - 125 - skew * 0.4, cy + 75];
      // Thanh cửa xếp phụ khi ở cảnh 1
      if (sIdx === 0) {
        for (let k = -1; k <= 1; k += 2) {
          const ox = k * 115;
          drawPoly(ctx, [[A[0] + ox, A[1]], [B[0] + ox, B[1]], [C[0] + ox, C[1]], [D[0] + ox, D[1]]], "rgba(96,165,250,0.08)", "rgba(148,163,184,0.35)", 2);
        }
      }
      drawPoly(ctx, [A, B, C, D], "rgba(59,130,246,0.24)", "#60a5fa", 3.4);
      if (sIdx >= 1) {
        drawLine(ctx, A, B, "#38bdf8", 4.2); drawLine(ctx, D, C, "#38bdf8", 4.2);
        drawLine(ctx, A, D, "#f472b6", 4.2); drawLine(ctx, B, C, "#f472b6", 4.2);
        drawBadge(ctx, cx, cy - 115, "AB ∥ CD, AB = CD  ·  AD ∥ BC, AD = BC", "rgba(37,99,235,0.92)", "#fff");
      }
      if (sIdx >= 2) {
        const O = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
        drawLine(ctx, A, C, "#ffd23f", 2.6, [7, 4]);
        drawLine(ctx, B, D, "#ffd23f", 2.6, [7, 4]);
        drawPts(ctx, [O], ["O"], "#f59e0b");
        drawBadge(ctx, cx, cy + 112, "Giao điểm O: OA = OC và OB = OD", "rgba(217,119,6,0.92)", "#fff");
      }
      drawPts(ctx, [A, B, C, D], ["A", "B", "C", "D"], "#60a5fa");

    } else if (topicId === "t5") {
      // Hình chữ nhật (khung cửa thẳng góc + thước dây đo 2 đường chéo)
      const skew5 = sIdx === 0 ? lerp(52, 0, e) : 0;
      const rw = sIdx >= 2 ? 135 + Math.sin((t - 10) * 1.4) * 28 : 135;
      const rh = 78;
      const A = [cx - rw + skew5, cy - rh], B = [cx + rw + skew5, cy - rh];
      const C = [cx + rw - skew5, cy + rh], D = [cx - rw - skew5, cy + rh];
      drawPoly(ctx, [A, B, C, D], "rgba(16,185,129,0.22)", "#34d399", 3.5);
      if (Math.abs(skew5) < 4) {
        drawRightSquare(ctx, A[0], A[1], B[0], B[1], D[0], D[1], 16, "#ffd23f");
        drawRightSquare(ctx, B[0], B[1], A[0], A[1], C[0], C[1], 16, "#ffd23f");
        drawRightSquare(ctx, C[0], C[1], B[0], B[1], D[0], D[1], 16, "#ffd23f");
        drawRightSquare(ctx, D[0], D[1], A[0], A[1], C[0], C[1], 16, "#ffd23f");
      }
      if (sIdx >= 1) {
        const prog = sIdx === 1 ? e : 1;
        const ACend = [lerp(A[0], C[0], prog), lerp(A[1], C[1], prog)];
        const BDend = [lerp(B[0], D[0], prog), lerp(B[1], D[1], prog)];
        drawLine(ctx, A, ACend, "#ffd23f", 3.4);
        drawLine(ctx, B, BDend, "#f472b6", 3.4);
        drawBadge(ctx, cx, cy - 115, "Đo thước dây: AC = BD (4 góc = 90°)", "rgba(5,150,105,0.92)", "#fff");
      }
      if (sIdx >= 2) {
        const O5 = [cx, cy], rad = Math.hypot(rw, rh);
        ctx.save(); ctx.strokeStyle = "rgba(255,210,63,0.35)"; ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(O5[0], O5[1], rad, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        drawPts(ctx, [O5], ["O"], "#ffd23f");
      }
      drawPts(ctx, [A, B, C, D], ["A", "B", "C", "D"], "#34d399");

    } else if (topicId === "t6") {
      // Hình thoi (kích nâng ô tô co giãn giữ 4 cạnh bằng nhau & đường chéo vuông góc)
      const ang = 0.62 + Math.sin(t * 1.45) * 0.25;
      const side = 132;
      const rx = side * Math.cos(ang), ry = side * Math.sin(ang);
      const A = [cx, cy - ry], B = [cx + rx, cy], C = [cx, cy + ry], D = [cx - rx, cy];
      drawPoly(ctx, [A, B, C, D], "rgba(245,158,11,0.22)", "#fbbf24", 3.5);
      if (sIdx >= 1) {
        drawLine(ctx, A, C, "#38bdf8", 2.8, [7, 4]);
        drawLine(ctx, B, D, "#38bdf8", 2.8, [7, 4]);
        drawBadge(ctx, cx, cy - 128, "4 cạnh bằng nhau: AB = BC = CD = DA", "rgba(217,119,6,0.92)", "#fff");
      }
      if (sIdx >= 2) {
        drawRightSquare(ctx, cx, cy, B[0], B[1], A[0], A[1], 16, "#34d399");
        drawPts(ctx, [[cx, cy]], ["O"], "#34d399");
        drawBadge(ctx, cx, cy + 122, "AC ⊥ BD tại O (∠O = 90°) & phân giác các góc", "rgba(5,150,105,0.92)", "#fff");
      }
      drawPts(ctx, [A, B, C, D], ["A", "B", "C", "D"], "#fbbf24");

    } else if (topicId === "t7") {
      // Hình vuông (hội tụ chữ nhật + thoi)
      const sz = sIdx >= 2 ? 90 + Math.sin((t - 10) * 1.4) * 18 : 94;
      const rot = sIdx >= 2 ? Math.sin((t - 10) * 0.7) * 0.22 : 0;
      const corners = [[-sz, -sz], [sz, -sz], [sz, sz], [-sz, sz]].map(function (c) {
        return [cx + c[0] * Math.cos(rot) - c[1] * Math.sin(rot), cy + c[0] * Math.sin(rot) + c[1] * Math.cos(rot)];
      });
      drawPoly(ctx, corners, "rgba(236,72,153,0.22)", "#f472b6", 3.6);
      drawRightSquare(ctx, corners[0][0], corners[0][1], corners[1][0], corners[1][1], corners[3][0], corners[3][1], 16, "#ffd23f");
      if (sIdx >= 1) {
        drawLine(ctx, corners[0], corners[2], "#38bdf8", 2.8, [6, 4]);
        drawLine(ctx, corners[1], corners[3], "#38bdf8", 2.8, [6, 4]);
        drawRightSquare(ctx, cx, cy, corners[1][0], corners[1][1], corners[0][0], corners[0][1], 15, "#34d399");
        drawPts(ctx, [[cx, cy]], ["O"], "#34d399");
      }
      drawBadge(ctx, cx, cy - 134, sIdx === 0 ? "4 cạnh bằng nhau · 4 góc 90°" : "Hình vuông = Hình chữ nhật + Hình thoi (AC = BD, AC ⊥ BD)", "rgba(190,24,93,0.92)", "#fff");
      drawPts(ctx, corners, ["A", "B", "C", "D"], "#f472b6");

    } else if (topicId === "t8") {
      // Sơ đồ bao hàm Venn động
      ctx.save();
      // Vòng Tứ giác / Hình bình hành
      ctx.strokeStyle = "#818cf8"; ctx.fillStyle = "rgba(99,102,241,0.14)"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(cx, cy, 245, 122, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = "800 13px 'Be Vietnam Pro',system-ui,sans-serif"; ctx.fillStyle = "#c7d2fe"; ctx.textAlign = "center";
      ctx.fillText("HÌNH BÌNH HÀNH", cx, cy - 95);

      if (sIdx >= 1) {
        const rScale = sIdx === 1 ? e : 1;
        ctx.fillStyle = "rgba(16,185,129,0.22)"; ctx.strokeStyle = "#34d399"; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(cx - 62, cy + 8, 118 * rScale, 74 * rScale, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(245,158,11,0.22)"; ctx.strokeStyle = "#fbbf24";
        ctx.beginPath(); ctx.ellipse(cx + 62, cy + 8, 118 * rScale, 74 * rScale, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#a7f3d0"; ctx.fillText("HÌNH CHỮ NHẬT", cx - 96, cy + 8);
        ctx.fillStyle = "#fde68a"; ctx.fillText("HÌNH THOI", cx + 96, cy + 8);
      }
      if (sIdx >= 2) {
        const pulse = 1 + Math.sin(t * 4) * 0.06;
        ctx.fillStyle = "rgba(236,72,153,0.45)"; ctx.strokeStyle = "#f472b6"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(cx, cy + 8, 44 * pulse, 52 * pulse, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "800 13px 'Be Vietnam Pro',system-ui,sans-serif";
        ctx.fillText("HÌNH", cx, cy + 2); ctx.fillText("VUÔNG", cx, cy + 18);
      }
      ctx.restore();

    } else {
      // Bài 9: Bản vẽ sân chơi 4 khu tứ giác
      const zones = [
        { name: "Hình thang", pts: [[cx - 230, cy - 15], [cx - 195, cy - 95], [cx - 85, cy - 95], [cx - 50, cy - 15]], col: "#38bdf8" },
        { name: "Hình bình hành", pts: [[cx + 35, cy - 15], [cx + 75, cy - 95], [cx + 225, cy - 95], [cx + 185, cy - 15]], col: "#818cf8" },
        { name: "Hình thoi", pts: [[cx - 140, cy + 12], [cx - 55, cy + 56], [cx - 140, cy + 100], [cx - 225, cy + 56]], col: "#fbbf24" },
        { name: "Hình chữ nhật", pts: [[cx + 45, cy + 16], [cx + 215, cy + 16], [cx + 215, cy + 98], [cx + 45, cy + 98]], col: "#34d399" },
      ];
      const activeZ = Math.floor(t * 0.8) % 4;
      zones.forEach(function (z, idx) {
        const on = idx === activeZ;
        drawPoly(ctx, z.pts, on ? "rgba(255,210,63,0.24)" : "rgba(148,163,184,0.12)", on ? "#ffd23f" : z.col, on ? 3.6 : 2.2);
        const mx = z.pts.reduce(function (s, p) { return s + p[0]; }, 0) / 4;
        const my = z.pts.reduce(function (s, p) { return s + p[1]; }, 0) / 4;
        ctx.save(); ctx.font = "700 13px 'Be Vietnam Pro',system-ui,sans-serif"; ctx.fillStyle = on ? "#ffd23f" : "#e2e8f0";
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(z.name, mx, my); ctx.restore();
      });
      drawBadge(ctx, cx, cy - 128, "Nhận diện nhanh 4 khu vực bằng dấu hiệu cạnh – góc – đường chéo", "rgba(69,39,160,0.92)", "#fff");
    }
  }

  function createPlayer(hostEl, topicId, opts) {
    opts = opts || {};
    const script = SCRIPTS[topicId] || SCRIPTS.t4;
    let playing = true;
    let showCc = true;
    let voiceOn = false;
    let curTime = 0;
    let lastTs = null;
    let rafId = null;
    let lastSceneIdx = -1;
    let finishedReported = false;

    hostEl.innerHTML = '<div class="gl-vid-card">'
      + '<div class="gl-vid-stage">'
      + '<canvas class="gl-vid-canvas" width="768" height="390" aria-label="' + script.title + '"></canvas>'
      + '<div class="gl-vid-top">'
      + '<span class="gl-vid-pill">🎬 ' + script.title + '</span>'
      + '<span class="gl-vid-scene" id="glVidScene">Cảnh 1/4</span>'
      + '</div>'
      + '<div class="gl-vid-sub-wrap" id="glVidSubWrap"><div class="gl-vid-sub" id="glVidSub"></div></div>'
      + '</div>'
      + '<div class="gl-vid-ctrl">'
      + '<button type="button" class="gl-vid-btn pr" id="glVidPlay">⏸ Tạm dừng</button>'
      + '<button type="button" class="gl-vid-btn" id="glVidReplay">↺ Xem lại</button>'
      + '<div class="gl-vid-track-wrap">'
      + '<div class="gl-vid-track" id="glVidTrack" role="slider" aria-label="Tiến độ video" tabindex="0"><div class="gl-vid-fill" id="glVidFill"></div></div>'
      + '<span class="gl-vid-time" id="glVidTime">0:00 / ' + fmtSec(script.duration) + '</span>'
      + '</div>'
      + '<button type="button" class="gl-vid-btn on" id="glVidCc" title="Bật hoặc tắt phụ đề">CC Phụ đề</button>'
      + '<button type="button" class="gl-vid-btn" id="glVidVoice" title="Bật giọng đọc thuyết minh tiếng Việt">🔇 Thuyết minh</button>'
      + '</div></div>';

    const canvas = hostEl.querySelector(".gl-vid-canvas");
    const ctx = canvas.getContext("2d");
    const sceneEl = hostEl.querySelector("#glVidScene");
    const subWrap = hostEl.querySelector("#glVidSubWrap");
    const subEl = hostEl.querySelector("#glVidSub");
    const playBtn = hostEl.querySelector("#glVidPlay");
    const replayBtn = hostEl.querySelector("#glVidReplay");
    const trackEl = hostEl.querySelector("#glVidTrack");
    const fillEl = hostEl.querySelector("#glVidFill");
    const timeEl = hostEl.querySelector("#glVidTime");
    const ccBtn = hostEl.querySelector("#glVidCc");
    const voiceBtn = hostEl.querySelector("#glVidVoice");

    function speakText(txt) {
      if (!voiceOn || !global.speechSynthesis) return;
      try {
        global.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(txt);
        u.lang = "vi-VN";
        u.rate = 1.02;
        global.speechSynthesis.speak(u);
      } catch (e) { }
    }

    function stopSpeech() {
      if (global.speechSynthesis) { try { global.speechSynthesis.cancel(); } catch (e) { } }
    }

    function syncSize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const w = Math.max(320, Math.round(rect.width || 768));
      const h = Math.max(190, Math.round(rect.height || 390));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: w, h: h };
    }

    function updateUi() {
      let sIdx = 0;
      for (let i = 0; i < script.scenes.length; i++) {
        if (curTime >= script.scenes[i].t0) sIdx = i;
      }
      const sc = script.scenes[sIdx];
      if (sIdx !== lastSceneIdx) {
        lastSceneIdx = sIdx;
        sceneEl.textContent = sc.label + " (" + (sIdx + 1) + "/" + script.scenes.length + ")";
        subEl.textContent = sc.sub;
        if (playing) speakText(sc.sub);
      }
      subWrap.hidden = !showCc;
      fillEl.style.width = ((curTime / script.duration) * 100).toFixed(1) + "%";
      timeEl.textContent = fmtSec(curTime) + " / " + fmtSec(script.duration);
      playBtn.textContent = playing ? "⏸ Tạm dừng" : (curTime >= script.duration ? "▶ Xem lại" : "▶ Tiếp tục");
    }

    function tick(ts) {
      if (lastTs == null) lastTs = ts;
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;
      if (playing) {
        curTime += dt;
        if (curTime >= script.duration) {
          curTime = script.duration;
          playing = false;
          if (!finishedReported) {
            finishedReported = true;
            if (opts.onComplete) opts.onComplete();
          }
        }
      }
      const sz = syncSize();
      renderFrame(ctx, sz.w, sz.h, topicId, curTime);
      updateUi();
      rafId = global.requestAnimationFrame(tick);
    }

    playBtn.onclick = function () {
      if (curTime >= script.duration) { curTime = 0; lastSceneIdx = -1; }
      playing = !playing;
      if (!playing) stopSpeech();
      else {
        const sc = script.scenes[Math.max(0, lastSceneIdx)];
        if (sc) speakText(sc.sub);
      }
      lastTs = null;
      updateUi();
    };
    replayBtn.onclick = function () {
      curTime = 0; lastSceneIdx = -1; playing = true; lastTs = null;
      updateUi();
    };
    ccBtn.onclick = function () {
      showCc = !showCc;
      ccBtn.classList.toggle("on", showCc);
      subWrap.hidden = !showCc;
    };
    voiceBtn.onclick = function () {
      voiceOn = !voiceOn;
      voiceBtn.classList.toggle("on", voiceOn);
      voiceBtn.textContent = voiceOn ? "🔊 Đang thuyết minh" : "🔇 Thuyết minh";
      if (!voiceOn) stopSpeech();
      else if (lastSceneIdx >= 0 && script.scenes[lastSceneIdx]) speakText(script.scenes[lastSceneIdx].sub);
    };
    trackEl.onclick = function (e) {
      const rect = trackEl.getBoundingClientRect();
      const ratio = clamp((e.clientX - rect.left) / (rect.width || 1), 0, 1);
      curTime = ratio * script.duration;
      lastSceneIdx = -1;
      updateUi();
    };

    rafId = global.requestAnimationFrame(tick);

    return {
      destroy: function () {
        if (rafId) global.cancelAnimationFrame(rafId);
        stopSpeech();
      },
    };
  }

  global.KHGeoLabVideo = {
    SCRIPTS: SCRIPTS,
    create: createPlayer,
  };
})(window);
