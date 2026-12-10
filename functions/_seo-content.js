// Nội dung hướng dẫn học tập chuẩn SEO + Schema FAQPage cho các trang danh mục (Lớp, Mùa thi, Tuyển sinh 6, Tỉnh/TP)
import { esc, gradeLevel, KIND } from "./_lib.js";

const GRADE_TOPICS = {
  1: "đếm số đến 100, phép cộng trừ không nhớ trong phạm vi 100, nhận biết hình phẳng – hình khối và giải toán có lời văn cơ bản",
  2: "phép cộng trừ có nhớ trong phạm vi 1000, bảng nhân chia 2 và 5, đo độ dài – thời gian và bài toán nhiều hơn, ít hơn",
  3: "nhân chia số có nhiều chữ số, diện tích – chu vi hình vuông, hình chữ nhật, biểu thức số và bài toán rút về đơn vị",
  4: "số tự nhiên lớp triệu, phân số và 4 phép tính với phân số, trung bình cộng, tìm hai số khi biết tổng – hiệu và hình bình hành, hình thoi",
  5: "số thập phân, tỉ số phần trăm, chuyển động đều (vận tốc – quãng đường – thời gian), diện tích – thể tích hình học và chuyên đề ôn thi vào lớp 6",
  6: "tập hợp số tự nhiên – số nguyên, tính chia hết, phân số – số thập phân, các hình phẳng cơ bản (tam giác đều, hình vuông, lục giác đều) và thống kê, xác suất thực nghiệm",
  7: "số hữu tỉ – số thực, tỉ lệ thức và đại lượng tỉ lệ, biểu thức đại số – đa thức một biến, tam giác bằng nhau, đường thẳng song song và hình lăng trụ đứng",
  8: "đa thức nhiều biến, hằng đẳng thức đáng nhớ, phân thức đại số, tứ giác (hình thang cân, hình bình hành, hình chữ nhật, hình thoi, hình vuông), định lí Thalès và hàm số bậc nhất",
  9: "hệ phương trình bậc nhất hai ẩn, căn bậc hai – căn bậc ba, phương trình bậc hai và định lí Viète, hệ thức lượng trong tam giác vuông, đường tròn và chuyên đề ôn thi tuyển sinh lớp 10",
  10: "mệnh đề – tập hợp, bất phương trình bậc nhất hai ẩn, hàm số bậc hai, hệ thức lượng trong tam giác, vectơ trong mặt phẳng toạ độ Oxy và đại số tổ hợp",
  11: "hàm số lượng giác và phương trình lượng giác, dãy số – cấp số cộng – cấp số nhân, giới hạn – hàm số liên tục, hàm số mũ – lôgarit, quan hệ song song – vuông góc trong không gian và đạo hàm",
  12: "ứng dụng đạo hàm khảo sát và vẽ đồ thị hàm số, nguyên hàm – tích phân, phương pháp toạ độ trong không gian Oxyz, thống kê mẫu số liệu ghép nhóm và xác suất có điều kiện theo cấu trúc thi tốt nghiệp THPT mới",
};

export function faqLd(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

export function seoSection(title, paragraphs, faqs, faqTitle) {
  const guideHtml = `<section class="w seo-guide" aria-label="${esc(title)}">
  <div class="seo-guide-card">
    <h2>${esc(title)}</h2>
    ${paragraphs.map((p) => `<p>${p}</p>`).join("")}
  </div>
</section>`;
  const faqHtml = faqs && faqs.length
    ? `<section class="w seo-faq" aria-label="${esc(faqTitle || "Câu hỏi thường gặp")}">
  <h2>${esc(faqTitle || "Câu hỏi thường gặp")}</h2>
  <div class="seo-faq-g">${faqs.map(([q, a]) => `<details class="seo-qa"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
</section>`
    : "";
  return guideHtml + faqHtml;
}

export function gradeSeo(g, count) {
  const lvl = gradeLevel(g);
  const topics = GRADE_TOPICS[g] || "các chuyên đề trọng tâm theo Chương trình GDPT 2018";
  const countStr = count > 0 ? `hiện có <b>${count} đề</b>` : "được cập nhật thường xuyên";
  const formatNote = g >= 10
    ? "cấu trúc mới gồm trắc nghiệm nhiều phương án lựa chọn, trắc nghiệm đúng/sai, trả lời ngắn và tự luận"
    : (g >= 6 ? "kết hợp trắc nghiệm khách quan (nhiều phương án, đúng/sai, trả lời ngắn) và tự luận trình bày" : "gồm cả trắc nghiệm trực quan và tự luận phù hợp lứa tuổi Tiểu học");

  const title = `Hướng dẫn ôn tập & cấu trúc đề thi Toán ${g} (${lvl})`;
  const paragraphs = [
    `Chuyên mục <b>Đề thi Toán ${g}</b> trên Kiến Học Toán ${countStr}, tổng hợp từ đề kiểm tra chính thức của các trường ${lvl} và đề chung các Sở GD&ĐT theo Chương trình GDPT 2018 (bám sát SGK Kết nối tri thức). Nội dung bao phủ đầy đủ các mạch kiến thức trọng tâm gồm: ${topics}.`,
    `Đề thi Toán ${g} được biên soạn theo ${formatNote}. Học sinh và phụ huynh có thể xem trực tiếp toàn bộ nội dung đề, tải file <b>PDF khổ A4</b> sắc nét hoàn toàn miễn phí để in ra giấy tự luyện, hoặc đăng ký tài khoản học sinh để làm bài trực tuyến có bấm giờ, chấm điểm tức thì và xem lời giải chi tiết từng câu.`,
  ];

  const faqs = [
    [
      `Đề thi Toán ${g} trên Kiến Học Toán có tải được file PDF và xem đáp án không?`,
      `Có. Tất cả đề thi Toán ${g} đều cho phép xem đầy đủ câu hỏi và tải file PDF khổ A4 miễn phí chỉ với một nút bấm. Để xem đáp án và lời giải chi tiết từng câu (hoặc làm bài bấm giờ chấm điểm ngay), học sinh chỉ cần đăng nhập tài khoản miễn phí.`,
    ],
    [
      `Kho đề Toán ${g} có bám sát Chương trình GDPT 2018 và cấu trúc thi mới không?`,
      `Có. Toàn bộ đề được phân loại rõ theo kì thi (Giữa kì 1, Cuối kì 1, Giữa kì 2, Cuối kì 2${g === 9 ? ", Tuyển sinh vào lớp 10" : g === 12 ? ", Thi thử tốt nghiệp THPT, Đánh giá năng lực" : g === 5 ? ", Tuyển sinh vào lớp 6" : ""}), năm học, tỉnh/thành phố và dạng câu hỏi theo đúng định hướng Chương trình GDPT 2018.`,
    ],
    [
      `Học sinh nên luyện đề Toán ${g} như thế nào để đạt điểm cao?`,
      `Các em nên bắt đầu bằng việc lọc đúng kì thi sắp tới, bấm giờ làm trọn vẹn một đề như thi thật (45–90 phút), sau đó đối chiếu lời giải chi tiết để ghi lại những dạng bài còn sai và làm thêm 2–3 đề cùng kì từ các trường hoặc Sở GD&ĐT khác.`,
    ],
  ];

  return {
    html: seoSection(title, paragraphs, faqs, `Câu hỏi thường gặp về đề thi Toán ${g}`),
    ld: faqLd(faqs),
  };
}

export function ts6Seo(count) {
  const title = "Kinh nghiệm ôn thi & cấu trúc đề tuyển sinh vào lớp 6 môn Toán";
  const paragraphs = [
    `Chuyên mục <b>Đề thi tuyển sinh vào lớp 6 môn Toán</b> ${count > 0 ? `(hiện có <b>${count} đề</b>) ` : ""}tổng hợp các đề khảo sát đánh giá năng lực của các trường chất lượng cao hàng đầu như THCS & THPT Trần Đại Nghĩa (TP.HCM), Hà Nội – Amsterdam, Cầu Giấy, Nguyễn Tất Thành, Lương Thế Vinh cùng bộ đề luyện tổng hợp phân mức từ cơ bản đến vận dụng cao.`,
    `Đề thi vào lớp 6 thường đòi hỏi học sinh nắm vững kiến thức Toán 5 (phân số, số thập phân, tỉ số phần trăm, chuyển động đều, diện tích – thể tích) kết hợp kỹ năng đọc hiểu bài toán thực tế và tư duy logic. Phụ huynh có thể tải file PDF miễn phí để in cho con tự làm tại nhà, hoặc cho con thi thử trực tuyến trên Kiến Học Toán để làm quen áp lực thời gian.`,
  ];
  const faqs = [
    [
      "Học sinh lớp 5 cần chuẩn bị kiến thức gì để thi tuyển sinh vào lớp 6 chất lượng cao?",
      "Các em cần thành thạo các chuyên đề trọng tâm Toán 5 như tính nhanh phân số – số thập phân, tỉ số phần trăm, bài toán chuyển động đều, hình học cắt ghép diện tích và các dạng toán tư duy logic – quy luật số.",
    ],
    [
      "Phụ huynh có thể tải đề thi vào lớp 6 dạng PDF về in cho con làm không?",
      "Hoàn toàn được. Mỗi trang đề trên Kiến Học Toán đều có nút Tải đề PDF khổ A4 trình bày rõ ràng, miễn phí và không cần cài phần mềm.",
    ],
    [
      "Nên bắt đầu luyện đề tuyển sinh lớp 6 từ thời điểm nào?",
      "Thời điểm hiệu quả nhất là từ đầu học kì 2 lớp 5 (khoảng tháng 1–2), luyện đều 1–2 đề mỗi tuần kết hợp ôn lại các chuyên đề hay nhầm lẫn để đạt phong độ tốt nhất trước kì thi tháng 5–6.",
    ],
  ];
  return {
    html: seoSection(title, paragraphs, faqs, "Câu hỏi thường gặp về đề thi tuyển sinh lớp 6"),
    ld: faqLd(faqs),
  };
}

export function kindSeo(g, kind, count) {
  const fullKind = KIND[kind] ? KIND[kind][1] : "Đề kiểm tra";
  const shortKind = KIND[kind] ? KIND[kind][0] : "Đề kiểm tra";
  const topics = GRADE_TOPICS[g] || "các chuyên đề trọng tâm trong năm học";
  const title = `Tổng quan ${fullKind} Toán ${g} (${gradeLevel(g)})`;
  const paragraphs = [
    `Bộ sưu tập <b>${count} ${esc(fullKind.toLowerCase())} Toán ${g}</b> được chọn lọc từ các trường ${gradeLevel(g)} uy tín và các Sở GD&ĐT trên toàn quốc. Đề kiểm tra bám sát ma trận đặc tả Chương trình GDPT 2018, bao quát các mạch nội dung Toán ${g}: ${topics}.`,
    `Mỗi đề đều hỗ trợ xem trực tiếp công thức Toán sắc nét trên điện thoại/máy tính, tải nhanh file <b>PDF khổ A4</b> miễn phí để in và luyện thi trực tuyến có đáp án, lời giải chi tiết ngay sau khi nộp bài. Học sinh có thể dùng bộ lọc bên trái theo Tỉnh/TP, năm học hoặc dạng câu hỏi để tìm đúng mẫu đề mình cần.`,
  ];
  const faqs = [
    [
      `Trong mục ${shortKind} Toán ${g} có những dạng câu hỏi nào?`,
      `Kho đề gồm đầy đủ các cấu trúc phổ biến: trắc nghiệm nhiều phương án lựa chọn, trắc nghiệm đúng/sai, trả lời ngắn và tự luận — thầy cô và học sinh có thể lọc nhanh theo từng dạng câu ở cột bộ lọc.`,
    ],
    [
      `Làm sao để tải ${fullKind.toLowerCase()} Toán ${g} về máy dạng PDF?`,
      `Em bấm vào bất kì đề nào trong danh sách, sau đó nhấn nút "Tải đề PDF" màu vàng ở đầu trang hoặc phía trên tờ đề. File PDF khổ A4 sẽ được tạo và tải về máy ngay lập tức.`,
    ],
    [
      `Xem đáp án và lời giải chi tiết đề ${shortKind} Toán ${g} bằng cách nào?`,
      `Học sinh bấm "Thi thử đề này" (với đề trắc nghiệm) hoặc "Xem lời giải chi tiết" (với đề tự luận) và đăng nhập tài khoản học sinh miễn phí để chấm điểm tự động và xem hướng dẫn giải từng câu.`,
    ],
  ];
  return {
    html: seoSection(title, paragraphs, faqs, `Câu hỏi thường gặp về ${shortKind} Toán ${g}`),
    ld: faqLd(faqs),
  };
}

export function provinceSeo(provName, g, count, provScopeCount) {
  const target = g ? `Toán ${g} tại ${provName}` : `Toán 1–12 tại ${provName}`;
  const title = g
    ? `Đặc điểm đề thi Toán ${g} Sở GD&ĐT ${provName}`
    : `Tổng hợp đề thi chung Sở GD&ĐT & các trường tại ${provName}`;
  const paragraphs = [
    `Trang tổng hợp kho <b>${count} đề thi ${esc(target)}</b>${provScopeCount ? `, trong đó có <b>${provScopeCount} đề chung cấp Sở GD&ĐT</b>` : ""} cùng đề kiểm tra chính thức, đề tham khảo của các trường tiêu biểu trên địa bàn ${esc(provName)}. Tất cả đề được phân loại khoa học theo khối lớp, kì thi (Giữa kì, Cuối kì, Tuyển sinh, Thi thử) và năm học.`,
    `Theo định hướng ra đề chung toàn tỉnh/thành phố của các Sở GD&ĐT từ năm học 2025–2026, việc luyện trước các đề chính thức và đề cấu trúc của <b>${esc(provName)}</b> giúp học sinh nắm chắc mức độ phân hoá, ma trận kiến thức và quen tay với cấu trúc câu hỏi mới. Toàn bộ đề đều cho phép xem trực tuyến, tải file PDF khổ A4 miễn phí và thi thử chấm điểm ngay.`,
  ];
  const faqs = [
    [
      `Kho đề ${provName} trên Kiến Học Toán có đề chung của Sở GD&ĐT không?`,
      `Có. Các đề chung toàn tỉnh/thành phố và đề cấu trúc tham khảo do Sở GD&ĐT ${provName} ban hành đều được gắn nhãn nổi bật và có thể lọc riêng bằng mục "Phạm vi ra đề" ngay trên trang.`,
    ],
    [
      `Học sinh có thể tải đề thi Toán ${provName} dạng PDF miễn phí không?`,
      `Hoàn toàn miễn phí. Mở bất kì đề nào và nhấn "Tải đề PDF" để tải ngay bản in A4 rõ nét không bị lỗi công thức Toán.`,
    ],
    [
      `Có thể xem đề thi của các tỉnh, thành phố khác để mở rộng luyện tập không?`,
      `Có. Ngay phía trên danh sách đề có thanh chuyển nhanh sang các tỉnh/thành phố khác như TP. Hồ Chí Minh, Hà Nội, Đà Nẵng, Hải Phòng, Nghệ An… để học sinh tham khảo thêm nhiều dạng câu hỏi vận dụng.`,
    ],
  ];
  return {
    html: seoSection(title, paragraphs, faqs, `Câu hỏi thường gặp về đề thi Toán ${provName}`),
    ld: faqLd(faqs),
  };
}
