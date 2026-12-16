// POST /api/geolab-ai : Bộ điều phối sư phạm (Pedagogical Orchestrator) + Lớp AI Provider độc lập cho AI-GeoLab.
// - Không gắn cứng API key ở frontend; cấu hình qua biến môi trường Cloudflare Pages:
//   AI_PROVIDER ("gemini" | "openai" | "anthropic"), AI_API_KEY, AI_MODEL (tuỳ chọn), AI_BASE_URL (tuỳ chọn).
// - Không nhận hoặc gửi thông tin cá nhân học sinh (PII) tới mô hình AI.
// - Tên mô hình mặc định có thể đã cũ: hãy đặt AI_MODEL trong .env và GHI RÕ tên + phiên bản mô hình trong bài báo.
// - Có bộ điều phối sư phạm độc lập + kho tri thức Chương Tứ giác Toán 8 (GDPT 2018 KNTT) + fallback sư phạm đầy đủ khi chưa gắn API key.

import { getGeolabSession } from "../_geolab-auth.js";

const JSON_HDR = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const MODES = {
  1: { code: "guide", name: "Gợi mở định hướng", desc: "Đặt câu hỏi định hướng, không tiết lộ đáp án." },
  2: { code: "observe", name: "Hướng dẫn quan sát", desc: "Đề nghị đo đạc, so sánh và kéo thả đối tượng." },
  3: { code: "discover", name: "Gợi ý phát hiện", desc: "Gợi ý mối quan hệ hình học cần chú ý." },
  4: { code: "reason", name: "Hỗ trợ lập luận", desc: "Gợi ý cách giải thích, kiểm chứng và phân biệt dự đoán với chứng minh." },
  5: { code: "synthesize", name: "Hệ thống hóa kiến thức", desc: "Giúp hoàn thiện phát biểu định lí/tính chất sau khi học sinh đã tự khám phá." },
};

const STAGE_NAMES = {
  situation: "Tình huống", predict: "Dự đoán", explore: "Khám phá", hypothesis: "Giả thuyết", verify: "Kiểm chứng",
  compare: "Đối chiếu & Giải thích", lecture: "Học kiến thức mới", practice: "Thực hành", generalize: "Khái quát hóa", apply: "Vận dụng",
};
const STEP_PHASE = {
  situation: "explore", predict: "explore", explore: "explore", hypothesis: "explore", verify: "explore",
  compare: "consolidate", lecture: "consolidate", practice: "consolidate", generalize: "consolidate", apply: "consolidate",
};
// Mức hỗ trợ tối đa: Pha 1 (tự khám phá) không vượt Mức 2 để AI không "giải cứu" học sinh quá sớm (thất bại có ích).
const PHASE_CAP = { explore: 2, consolidate: 5 };
// Đọc giống functions/ai-geolab.js: không phân biệt hoa thường, bỏ khoảng trắng; giá trị lạ = "limited"
function aiModeOf(env) { const m = String((env && env.GEOLAB_AI_MODE) || "limited").toLowerCase().trim(); return ["off", "limited", "full"].includes(m) ? m : "limited"; }

// Dấu hiệu "lộ đáp án" theo từng bài (so trên chữ đã bỏ dấu). Ở Pha 1, câu trả lời của mô hình AI khớp mẫu này sẽ bị CHẶN
// và thay bằng gợi mở soạn sẵn. Giáo viên có thể bổ sung mẫu.
const ANSWER_LEAK = {
  t1: /360/,
  t2: /180|bu nhau/,
  t3: /duong cheo[^.]{0,40}bang nhau|ac\s*=\s*bd|canh ben[^.]{0,30}bang nhau|ad\s*=\s*bc/,
  t4: /trung diem[^.]{0,25}(moi|cua)|oa\s*=\s*oc|ob\s*=\s*od|canh doi[^.]{0,20}bang nhau|goc doi[^.]{0,20}bang nhau/,
  t5: /duong cheo[^.]{0,40}bang nhau|ac\s*=\s*bd|oa\s*=\s*ob/,
  t6: /vuong goc|phan giac|90/,
  t7: /vuong goc|phan giac|45|duong cheo[^.]{0,40}bang nhau/,
  t8: /khong phai (la )?hinh thoi|phan vi du la|cai dieu|canh dieu|ban binh (noi )?(sai|dung)/,
  t9: /duong cheo[^.]{0,40}bang nhau|ac\s*=\s*bd/,
};

// Kho tri thức hình học Chương III Tứ giác (Toán 8 GDPT 2018 – Kết nối tri thức) đã kiểm duyệt
const KB = {
  t1: {
    name: "Tứ giác",
    vanHiele: 1,
    scope: "Định nghĩa tứ giác lồi, đỉnh, cạnh, cạnh đối, góc đối, đường chéo; định lí tổng các góc của một tứ giác bằng 360°.",
    invariants: "Tổng bốn góc trong của mọi tứ giác lồi luôn bằng 360° (không phụ thuộc hình dạng khi kéo thả đỉnh).",
    proofHint: "Kẻ 1 đường chéo (ví dụ AC) chia tứ giác ABCD thành hai tam giác ABC và ADC, rồi dùng định lí tổng ba góc trong một tam giác bằng 180°.",
    socratic: {
      1: "Em hãy thử kéo lần lượt từng đỉnh A, B, C, D của tứ giác. Trong khi độ dài các cạnh và từng góc đều thay đổi, có đại lượng tổng hợp nào dường như vẫn đứng yên không?",
      2: "Em hãy bật hiển thị số đo 4 góc A, B, C, D, ghi lại 3 vị trí kéo thả khác nhau vào bảng số đo, rồi tính tổng $\\widehat{A}+\\widehat{B}+\\widehat{C}+\\widehat{D}$ ở mỗi vị trí nhé.",
      3: "Khi nối hai đỉnh đối nhau A và C, tứ giác ABCD được chia thành mấy hình quen thuộc mà em đã học ở lớp 7? Tổng các góc của mỗi hình đó bằng bao nhiêu?",
      4: "Kết quả đo $360^\\circ$ mới chỉ là dự đoán thực nghiệm. Để chứng minh chặt chẽ cho MỌI tứ giác lồi, em hãy cộng tổng ba góc của $\\triangle ABC$ và $\\triangle ADC$ lại xem các góc ghép thành gì nhé.",
      5: "Rất tốt! Em hãy tự phát biểu lại định lí bằng lời của mình: Tổng các góc của một tứ giác bằng bao nhiêu? Điều kiện để tứ giác là tứ giác lồi là gì?",
    },
  },
  t2: {
    name: "Hình thang",
    vanHiele: 1,
    scope: "Định nghĩa hình thang (tứ giác có hai cạnh đối song song), hai đáy, hai cạnh bên, đường cao; tính chất hai góc kề một cạnh bên bù nhau (tổng 180°); hình thang vuông.",
    invariants: "AB // CD luôn được giữ nguyên khi kéo thả; $\\widehat{A}+\\widehat{D}=180^\\circ$ và $\\widehat{B}+\\widehat{C}=180^\\circ$.",
    proofHint: "Vì AB // CD nên hai góc A và D là hai góc trong cùng phía tạo bởi đường thẳng AD cắt hai đường thẳng song song AB, CD.",
    socratic: {
      1: "Quan sát hình thang ABCD khi em kéo thả các đỉnh: cặp cạnh nào luôn giữ nguyên phương song song với nhau, còn cặp cạnh kia thì sao?",
      2: "Em hãy đo cả 4 góc A, B, C, D và thử cộng từng cặp góc kề cùng một cạnh bên ($\\widehat{A}+\\widehat{D}$ và $\\widehat{B}+\\widehat{C}$) ở ít nhất 3 vị trí kéo thả khác nhau.",
      3: "Hai góc kề cạnh bên AD đang ở vị trí nào so với hai đường thẳng song song AB và CD (so le trong, đồng vị hay trong cùng phía)?",
      4: "Đừng chỉ dừng ở việc thấy máy đo tổng bằng $180^\\circ$. Em hãy nhớ lại tính chất hai đường thẳng song song lớp 7 để giải thích vì sao $\\widehat{A}+\\widehat{D}$ luôn bằng $180^\\circ$.",
      5: "Tuyệt vời! Em hãy hệ thống lại: (1) Định nghĩa hình thang; (2) Tính chất hai góc kề một cạnh bên; (3) Khi nào hình thang trở thành hình thang vuông?",
    },
  },
  t3: {
    name: "Hình thang cân",
    vanHiele: 2,
    scope: "Định nghĩa hình thang cân (hình thang có hai góc kề một đáy bằng nhau); tính chất hai cạnh bên bằng nhau, hai đường chéo bằng nhau; dấu hiệu nhận biết (hình thang có hai góc kề một đáy bằng nhau hoặc có hai đường chéo bằng nhau).",
    invariants: "AB // CD, $\\widehat{C}=\\widehat{D}$, $\\widehat{A}=\\widehat{B}$, $AD=BC$, $AC=BD$.",
    proofHint: "Chứng minh $\\triangle ADC = \\triangle BCD$ (c.g.c) hoặc kẻ hai đường cao từ A, B xuống CD để chứng minh $AD=BC$ và $AC=BD$. Lưu ý phản ví dụ: hình thang có hai cạnh bên bằng nhau có thể là hình bình hành chứ CHƯA CHẮC là hình thang cân!",
    socratic: {
      1: "Trong hình thang cân ABCD (AB // CD), em thử kéo đỉnh để thay đổi chiều cao và độ dài đáy: ngoài hai góc kề đáy bằng nhau, em còn thấy cặp đoạn thẳng nào luôn bằng nhau?",
      2: "Em hãy bật đường chéo AC, BD và so sánh độ dài hai cạnh bên AD, BC cũng như độ dài hai đường chéo AC, BD qua 3 vị trí kéo thả khác nhau.",
      3: "Hãy chú ý tới hai tam giác $\\triangle ADC$ và $\\triangle BCD$: chúng có chung cạnh nào và có những yếu tố góc/cạnh nào bằng nhau?",
      4: "Để kiểm tra tư duy chặt chẽ: nếu chỉ biết 'hình thang có hai cạnh bên bằng nhau' thì đã đủ kết luận là hình thang cân chưa? Em hãy nghĩ thử trường hợp hai cạnh bên đó cũng song song với nhau xem sao!",
      5: "Xuất sắc! Em hãy tóm tắt đủ 3 phần: Định nghĩa hình thang cân, 2 tính chất đặc trưng (cạnh bên, đường chéo) và 2 dấu hiệu nhận biết hợp lệ.",
    },
  },
  t4: {
    name: "Hình bình hành",
    vanHiele: 2,
    scope: "Định nghĩa hình bình hành (tứ giác có các cạnh đối song song); tính chất cạnh đối bằng nhau, góc đối bằng nhau, hai đường chéo cắt nhau tại trung điểm mỗi đường; 5 dấu hiệu nhận biết hình bình hành.",
    invariants: "AB // CD, AD // BC, $AB=CD$, $AD=BC$, $\\widehat{A}=\\widehat{C}$, $\\widehat{B}=\\widehat{D}$, $OA=OC$, $OB=OD$.",
    proofHint: "Kẻ đường chéo AC, chứng minh $\\triangle ABC = \\triangle CDA$ (g.c.g) nhờ các cặp góc so le trong; với đường chéo, xét $\\triangle OAB = \\triangle OCD$ (g.c.g).",
    socratic: {
      1: "Khi em kéo thả đỉnh A, B hoặc D của hình bình hành ABCD, hãy quan sát xem những cặp cạnh, cặp góc hay đoạn thẳng nào luôn duy trì sự bằng nhau?",
      2: "Em hãy dựng hai đường chéo AC, BD, xác định giao điểm O rồi so sánh các cặp số đo: $AB$ với $CD$, $AD$ với $BC$, $\\widehat{A}$ với $\\widehat{C}$, $OA$ với $OC$, $OB$ với $OD$.",
      3: "Quan sát hai đường chéo AC và BD: chúng có luôn bằng nhau hay vuông góc không, hay chỉ có chung một tính chất đặc biệt tại giao điểm O?",
      4: "Vì sao từ định nghĩa AB // CD và AD // BC ta lại suy ra được $AB=CD$ và $OA=OC$? Gợi ý: xét hai tam giác $\\triangle ABC$ và $\\triangle CDA$ theo trường hợp bằng nhau nào?",
      5: "Rất chắc chắn! Em hãy hệ thống lại 3 tính chất của hình bình hành (về cạnh, góc, đường chéo) và liệt kê các dấu hiệu nhận biết mà em đã kiểm chứng.",
    },
  },
  t5: {
    name: "Hình chữ nhật",
    vanHiele: 2,
    scope: "Định nghĩa hình chữ nhật (tứ giác có 4 góc vuông); mang đủ tính chất hình bình hành và hình thang cân; hai đường chéo bằng nhau và cắt nhau tại trung điểm mỗi đường; dấu hiệu nhận biết và ứng dụng đường trung tuyến ứng với cạnh huyền tam giác vuông.",
    invariants: "$\\widehat{A}=\\widehat{B}=\\widehat{C}=\\widehat{D}=90^\\circ$, $AB=CD$, $AD=BC$, $AC=BD$, $OA=OB=OC=OD$.",
    proofHint: "Hình chữ nhật là hình bình hành có 1 góc vuông (và cũng là hình thang cân), nên hai đường chéo bằng nhau và cắt nhau tại trung điểm mỗi đường; xét $\\triangle ABC = \\triangle BAD$ (c.g.c).",
    socratic: {
      1: "So với hình bình hành tổng quát, khi ép các góc trở thành $90^\\circ$ để tạo thành hình chữ nhật, hai đường chéo AC và BD có thêm tính chất mới nào?",
      2: "Em hãy kéo thay đổi chiều dài và chiều rộng hình chữ nhật, đồng thời so sánh 4 đoạn $OA, OB, OC, OD$ và góc $\\widehat{AOB}$ tại tâm O.",
      3: "Trong $\\triangle ABC$ vuông tại B, điểm O là trung điểm của cạnh huyền AC. So sánh độ dài đoạn $OB$ với cạnh huyền $AC$ — em phát hiện hệ quả gì cho tam giác vuông?",
      4: "Số đo trên hình chỉ gợi ý rằng $AC=BD$. Em hãy chọn hai tam giác vuông chứa $AC$ và $BD$ (ví dụ $\\triangle ABC$ và $\\triangle BAD$) để chứng minh chúng bằng nhau.",
      5: "Tuyệt vời! Em hãy khái quát: hình chữ nhật kế thừa tính chất nào từ hình bình hành, thêm tính chất nào về đường chéo, và những dấu hiệu nào giúp nhận biết một hình bình hành là hình chữ nhật?",
    },
  },
  t6: {
    name: "Hình thoi",
    vanHiele: 2,
    scope: "Định nghĩa hình thoi (tứ giác có 4 cạnh bằng nhau); là hình bình hành đặc biệt; hai đường chéo vuông góc với nhau và là các đường phân giác của các góc hình thoi; dấu hiệu nhận biết hình thoi.",
    invariants: "$AB=BC=CD=DA$, $AC \\perp BD$ tại trung điểm O, AC là phân giác $\\widehat{A}, \\widehat{C}$, BD là phân giác $\\widehat{B}, \\widehat{D}$.",
    proofHint: "Vì $AB=AD$ nên $\\triangle ABD$ cân tại A; lại có O là trung điểm BD nên AO vừa là trung tuyến, vừa là đường cao ($AC \\perp BD$), vừa là đường phân giác.",
    socratic: {
      1: "Khi em kéo thả hình thoi ABCD (4 cạnh luôn bằng nhau), hãy chú ý vị trí hai đường chéo AC và BD tại giao điểm O xem có góc nào luôn không đổi không?",
      2: "Em hãy đo góc giao nhau $\\widehat{AOB}$ của hai đường chéo và so sánh hai nửa góc $\\widehat{BAC}$ với $\\widehat{DAC}$ khi em thay đổi độ nhọn của hình thoi.",
      3: "Xét $\\triangle ABD$: hai cạnh $AB$ và $AD$ có quan hệ gì? Vậy $\\triangle ABD$ là tam giác gì, và đường trung tuyến $AO$ trong tam giác đó có thêm vai trò gì?",
      4: "Thử phản biện: hai đường chéo hình thoi có luôn BẰNG NHAU không? Em hãy kéo hình thoi dẹt lại để tìm trường hợp chứng tỏ $AC \\neq BD$, rồi trình bày chứng minh cho tính chất luôn đúng ($AC \\perp BD$).",
      5: "Chuẩn xác! Em hãy tổng hợp đủ tính chất đặc trưng của hình thoi về cạnh, góc, hai đường chéo và các dấu hiệu nhận biết hình thoi từ hình bình hành.",
    },
  },
  t7: {
    name: "Hình vuông",
    vanHiele: 2,
    scope: "Định nghĩa hình vuông (tứ giác có 4 góc vuông và 4 cạnh bằng nhau); vừa là hình chữ nhật vừa là hình thoi; hai đường chéo bằng nhau, vuông góc và cắt nhau tại trung điểm mỗi đường, là phân giác các góc (tạo góc 45°); dấu hiệu nhận biết.",
    invariants: "$AB=BC=CD=DA$, 4 góc $90^\\circ$, $AC=BD$, $AC \\perp BD$, $OA=OB=OC=OD$, $\\widehat{BAC}=45^\\circ$.",
    proofHint: "Hình vuông vừa là hình chữ nhật (có 4 góc vuông) vừa là hình thoi (có 4 cạnh bằng nhau), nên hội tụ trọn vẹn mọi tính chất của hai hình đó.",
    socratic: {
      1: "Hình vuông vừa mang đặc điểm của hình chữ nhật, vừa mang đặc điểm của hình thoi. Em dự đoán hai đường chéo của hình vuông sẽ cùng lúc có bao nhiêu tính chất?",
      2: "Em hãy phóng to, thu nhỏ và xoay hình vuông ABCD rồi kiểm tra đồng thời: 4 cạnh, 4 góc, độ dài hai đường chéo $AC, BD$, góc tại O và góc $\\widehat{BAC}$.",
      3: "Muốn biến một hình chữ nhật thành hình vuông ta cần thêm tối thiểu điều kiện gì? Tương tự, muốn biến một hình thoi thành hình vuông cần thêm điều kiện gì?",
      4: "Em hãy giải thích vì sao không cần chứng minh lại từ đầu mọi tính chất của hình vuông mà có thể suy trực tiếp từ quan hệ giữa hình vuông với hình chữ nhật và hình thoi.",
      5: "Xuất sắc! Em hãy tóm lược bảng dấu hiệu nhận biết hình vuông theo 2 nhánh: từ hình chữ nhật đi lên và từ hình thoi đi lên.",
    },
  },
  t8: {
    name: "Mối quan hệ giữa các loại tứ giác",
    vanHiele: 3,
    scope: "Suy luận không hình thức (Van Hiele mức 3): quan hệ bao hàm (tập hợp con) giữa Tứ giác → Hình thang → Hình thang cân / Hình bình hành → Hình chữ nhật & Hình thoi → Hình vuông; phân biệt chiều đúng và chiều đảo sai.",
    invariants: "Mọi hình vuông đều là hình chữ nhật và là hình thoi; mọi hình chữ nhật, hình thoi đều là hình bình hành; mọi hình chữ nhật là hình thang cân; chiều ngược lại không đúng nói chung.",
    proofHint: "Kiểm tra mệnh đề 'Mọi hình X đều là hình Y' bằng cách đối chiếu định nghĩa của Y với các tính chất đã biết của X; bác bỏ mệnh đề sai bằng 1 phản ví dụ cụ thể trên Geometry Lab.",
    socratic: {
      1: "Em thử tự hỏi: 'Mọi hình vuông có phải là hình chữ nhật không?' và ngược lại 'Mọi hình chữ nhật có phải là hình vuông không?'. Dựa vào định nghĩa chứ không chỉ cảm giác nhé!",
      2: "Hãy chuyển đổi giữa các mẫu Hình bình hành, Hình chữ nhật, Hình thoi, Hình vuông trên Geometry Lab và đánh dấu xem tính chất nào xuất hiện ở hình này rồi vẫn giữ nguyên ở hình con.",
      3: "Hình vuông nằm ở giao điểm của hai nhánh nào trong sơ đồ phân loại tứ giác? Còn hình chữ nhật có phải là một trường hợp đặc biệt của hình thang cân không?",
      4: "Với một mệnh đề dạng 'Nếu ... thì ...', muốn chứng minh đúng ta dựa vào định nghĩa/tính chất, còn muốn chứng minh SAI ta chỉ cần chỉ ra một phản ví dụ. Em hãy thử dựng 1 phản ví dụ cho câu 'Tứ giác có hai đường chéo bằng nhau là hình chữ nhật'.",
      5: "Rất sắc sảo! Em hãy hoàn thiện sơ đồ phân cấp bao hàm từ Tứ giác tổng quát xuống tới Hình vuông và ghi rõ điều kiện bổ sung trên mỗi mũi tên.",
    },
  },
  t9: {
    name: "Luyện tập tổng hợp và vận dụng",
    vanHiele: 3,
    scope: "Vận dụng tổng hợp các dấu hiệu nhận biết và tính chất đường chéo/cạnh/góc của tứ giác vào bài toán chứng minh nhiều bước và bài toán thực tế (đo đạc, thiết kế khung cửa, sân bãi, kiểm tra vuông góc của thợ mộc).",
    invariants: "Các bài toán thực tế như thợ mộc đo hai đường chéo khung cửa bằng nhau (khi đã có các cạnh đối bằng nhau → hình bình hành có 2 đường chéo bằng nhau → hình chữ nhật) hay kiểm tra góc vuông.",
    proofHint: "Phân tích giả thiết thực tế sang ngôn ngữ hình học (cạnh đối bằng nhau, đường chéo bằng nhau/vuông góc), chọn đúng dấu hiệu nhận biết ngắn gọn nhất để kết luận.",
    socratic: {
      1: "Trong tình huống thực tế (ví dụ bác thợ mộc kiểm tra khung cửa hình chữ nhật chỉ bằng thước dây), bác ấy cần đo những đoạn thẳng nào để chắc chắn 4 góc đều vuông?",
      2: "Em hãy mô phỏng khung cửa bằng mẫu Hình bình hành trên Geometry Lab, rồi kéo đỉnh cho tới khi $AC = BD$ và quan sát các góc $\\widehat{A}, \\widehat{B}, \\widehat{C}, \\widehat{D}$ thay đổi ra sao.",
      3: "Nếu bác thợ mộc CHỈ đo thấy $AC = BD$ mà quên kiểm tra xem các cạnh đối có bằng nhau không, khung cửa có chắc chắn là hình chữ nhật không? Hãy thử tìm trường hợp phản ví dụ!",
      4: "Hãy viết chuỗi suy luận 2 bước rõ ràng: Bước 1 từ cạnh đối bằng nhau suy ra tứ giác là hình gì? Bước 2 thêm điều kiện $AC = BD$ áp dụng dấu hiệu nào để kết luận hình chữ nhật?",
      5: "Tuyệt vời! Em đã kết nối được lý thuyết hình học với thực tiễn. Hãy tự hệ thống chiến lược chọn dấu hiệu nhận biết nhanh cho từng loại tứ giác khi giải bài tập tổng hợp.",
    },
  },
};

// Phát hiện sai lầm điển hình (misconceptions) ở học sinh THCS về Tứ giác
const MISCONCEPTIONS = [
  {
    id: "hbh_cheo_bang_nhau",
    label: "Nhầm hình bình hành luôn có 2 đường chéo bằng nhau",
    test: (t) => /hinh binh hanh|hbh/.test(t) && /duong cheo.*bang nhau|ac\s*=\s*bd/.test(t) && !/khong|chua chac|khac/.test(t),
    nudge: "Khoan đã nhé! Em thử kéo nghiêng một góc của **hình bình hành** trên Geometry Lab (chẳng hạn $\\widehat{A} \\approx 55^\\circ$) rồi nhìn lại độ dài $AC$ và $BD$ xem chúng có còn bằng nhau không? Tại giao điểm $O$, thực sự chỉ có những đoạn nào bằng nhau?",
  },
  {
    id: "hthoi_goc_vuong",
    label: "Nhầm hình thoi có 4 góc vuông hoặc 2 đường chéo bằng nhau",
    test: (t) => /hinh thoi/.test(t) && (/4 goc vuong|bon goc vuong|goc vuong o dinh|duong cheo bang nhau/.test(t)) && !/khong|chua chac|vuong goc/.test(t),
    nudge: "Thú vị đấy, nhưng em hãy kiểm chứng ngay trên Geometry Lab: kéo hình thoi dẹt lại để góc $\\widehat{A}$ nhỏ đi — các góc đỉnh của hình thoi có bắt buộc bằng $90^\\circ$ không, và hai đường chéo có bằng nhau không? Góc $90^\\circ$ thực ra xuất hiện ở vị trí nào của hình thoi?",
  },
  {
    id: "hthang_canh_ben_bang_nhau",
    label: "Nhầm hình thang có 2 cạnh bên bằng nhau chắc chắn là hình thang cân",
    test: (t) => /hinh thang/.test(t) && /hai canh ben bang nhau|2 canh ben bang nhau/.test(t) && /la hinh thang can|suy ra.*thang can/.test(t) && !/khong|chua du|ngoai le|hinh binh hanh/.test(t),
    nudge: "Một bẫy kinh điển của hình học lớp 8! Hãy thử nghĩ xem: một **hình bình hành** (không phải hình chữ nhật) có phải là hình thang có hai cạnh bên bằng nhau không? Nhưng hai góc kề một đáy của nó có bằng nhau không? Vậy điều kiện 'hai cạnh bên bằng nhau' đã đủ chưa?",
  },
  {
    id: "do_la_chung_minh",
    label: "Đồng nhất việc đo đạc trực quan với chứng minh toán học",
    test: (t) => /vi do thay|nhin hinh thay|do duoc nen|do tren hinh.*suy ra/.test(t),
    nudge: "Kết quả đo trên Geometry Lab rất có ích để em **dự đoán** và **kiểm chứng thực nghiệm**, nhưng trong Toán học phép đo chỉ có độ chính xác gần đúng trên hữu hạn trường hợp. Để khẳng định tính chất đúng cho **mọi** hình, em hãy dùng các định nghĩa/định lí đã biết (như hai tam giác bằng nhau, góc so le trong) để lập luận nhé!",
  },
  {
    id: "bao_ham_nguoc",
    label: "Nhầm chiều quan hệ bao hàm giữa hình vuông, hình chữ nhật, hình bình hành",
    test: (t) => /(moi hinh chu nhat la hinh vuong|hinh chu nhat la hinh vuong|hinh binh hanh la hinh chu nhat|hinh thoi la hinh vuong)/.test(t) && !/khong phai|chua chac|can them/.test(t),
    nudge: "Em hãy kiểm tra lại chiều suy luận bằng một phản ví dụ nhé: một hình chữ nhật kích thước $6\\text{ cm} \\times 3\\text{ cm}$ có phải là hình vuông không? Hình nào mang **nhiều điều kiện ràng buộc hơn** thì là tập con của hình nào?",
  },
];

function foldVi(s) {
  return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase();
}

function summarizeMeasurements(m, hideDerived) {
  if (!m || typeof m !== "object") return "";
  const bits = [];
  if (m.sides) {
    const s = m.sides;
    bits.push(`Cạnh: $AB=${s.AB},\\; BC=${s.BC},\\; CD=${s.CD},\\; DA=${s.DA}$`);
  }
  if (m.angles) {
    const a = m.angles;
    bits.push(`Góc: $\\widehat{A}=${a.A}^\\circ,\\; \\widehat{B}=${a.B}^\\circ,\\; \\widehat{C}=${a.C}^\\circ,\\; \\widehat{D}=${a.D}^\\circ$` + (hideDerived ? "" : ` (Tổng $${a.sum}^\\circ$)`));
  }
  if (m.diagonals && (m.diagonals.AC || m.diagonals.BD)) {
    const d = m.diagonals;
    bits.push(`Đường chéo: $AC=${d.AC},\\; BD=${d.BD}$${d.angleO != null ? `, $\\widehat{AOB}=${d.angleO}^\\circ$` : ""}${d.OA != null ? `, $OA=${d.OA},\\; OC=${d.OC},\\; OB=${d.OB},\\; OD=${d.OD}$` : ""}`);
  }
  return bits.join(" · ");
}

// Bộ điều phối sư phạm (Pedagogical Orchestrator)
function orchestrate(body, env) {
  const topicId = KB[body.topicId] ? body.topicId : "t1";
  const kb = KB[topicId];
  const stepNo = Math.min(10, Math.max(1, parseInt(body.stepNo, 10) || 1));
  const stepKey = STAGE_NAMES[body.stepKey] ? body.stepKey : "explore";
  const phase = STEP_PHASE[stepKey] || "explore";
  const aiMode = aiModeOf(env);
  const maxLevel = aiMode === "limited" ? 2 : PHASE_CAP[phase];
  const requested = Math.min(5, Math.max(1, parseInt(body.requestedLevel, 10) || 1));
  const studentPrompt = String(body.studentPrompt || "").trim().slice(0, 1200);
  const hypothesis = String(body.hypothesis || "").trim().slice(0, 1200);
  const observations = String(body.observations || "").trim().slice(0, 1200);
  const explanation = String(body.explanation || "").trim().slice(0, 1200);
  const measurements = body.measurements || null;
  const hintCount = Math.max(0, parseInt(body.hintCount, 10) || 0);
  const ef = body.effort || {};
  const flags = [];

  // 1) Kiểm tra sai lầm điển hình
  const combinedFold = foldVi(studentPrompt + " " + hypothesis + " " + explanation);
  let misconception = null;
  for (const mc of MISCONCEPTIONS) {
    if (mc.test(combinedFold)) { misconception = mc; break; }
  }

  // 2) Điều tiết mức hỗ trợ (giàn giáo giảm dần). "Đã tự nỗ lực" dựa trên HÀNH ĐỘNG, không dựa vào độ dài chữ.
  const hasEffort = !!(ef.predictionDone || (Number(ef.hypothesisVersions) || 0) >= 1 || ((Number(ef.measurementCount) || 0) >= 3 && ef.observationWritten));
  let level = Math.min(requested, maxLevel);
  if (requested > maxLevel) flags.push(phase === "explore" ? "capped_by_phase1" : "capped_by_ai_mode");
  if (level >= 3 && !hasEffort) { level = 2; flags.push("capped_no_effort"); }

  // 3) Chặn yêu cầu xin đáp án / lời giải
  const askingFullAnswer = /(dap an|giai ho|giai giup|viet loi giai|noi luon|lam ho|cho em biet ket qua|ket qua la bao nhieu|tra loi giup)/.test(foldVi(studentPrompt));
  if (askingFullAnswer && (phase === "explore" || !hasEffort)) {
    level = Math.min(level, phase === "explore" ? 1 : 2);
    flags.push("blocked_direct_answer_request");
  }

  const mode = MODES[level] || MODES[1];
  return { topicId, kb, stepNo, stepKey, phase, aiMode, maxLevel, requested, level, mode, misconception, flags, hasEffort, studentPrompt, hypothesis, observations, explanation, measurements, hintCount };
}

// Phản hồi sư phạm dự phòng (chạy hoàn toàn độc lập, dựa trên kho tri thức + số đo trực tiếp từ Geometry Lab)
function buildFallbackReply(ctx) {
  const { kb, stepKey, phase, level, mode, misconception, flags, studentPrompt, hypothesis, measurements } = ctx;
  const parts = [];
  const measTxt = summarizeMeasurements(measurements, phase === "explore");

  if (flags.includes("blocked_direct_answer_request")) {
    parts.push("Thầy/AI sẽ không đưa ngay đáp án hay lời giải trọn vẹn để giữ trọn cơ hội khám phá của em nhé — nhưng mình sẽ đi từng bước cùng nhau!");
  }
  if (flags.includes("capped_by_phase1")) {
    parts.push(`Em đang ở bước **${STAGE_NAMES[stepKey]}** của pha tự khám phá, nên AI chỉ gợi mở ở **Mức ${level} (${mode.name})** — phần phát hiện là của em!`);
  } else if (flags.includes("capped_no_effort")) {
    parts.push(`Em hãy tự thử trước (dự đoán, đo ít nhất 3 lần, viết điều em quan sát), sau đó AI sẽ gợi ý sâu hơn. Bây giờ AI gợi mở ở **Mức ${level}**.`);
  }
  if (misconception && phase === "explore") {
    parts.push("Em thử tìm xem có hình nào làm cho câu em vừa nói bị SAI không — kéo hình thật lệch, thật dẹt hoặc đổi sang loại hình khác rồi kiểm tra lại số đo nhé.");
  } else if (misconception) {
    parts.push(misconception.nudge);
  } else {
    parts.push(kb.socratic[level] || kb.socratic[1]);
  }

  if (measTxt) {
    parts.push(`**Số đo hiện tại trên hình:** ${measTxt}. Em thử kéo 1 đỉnh sang vị trí khác rồi so sánh lại nhé.`);
  }
  if (hypothesis && level >= 3 && !misconception) {
    parts.push(`Giả thuyết em vừa nêu (*“${hypothesis.slice(0, 140)}${hypothesis.length > 140 ? "…" : ""}”*) là một điểm xuất phát tốt — em hãy thử kiểm chứng ở ít nhất 2 cấu hình kéo thả khác nhau rồi giải thích vì sao bằng lập luận toán học (không chỉ dựa vào số đo gần đúng).`);
  }
  if (studentPrompt && /tai sao|vi sao|chung minh|giai thich/.test(foldVi(studentPrompt)) && level >= 4) {
    parts.push(`**Gợi ý hướng lập luận:** ${kb.proofHint}`);
  }
  if (flags.includes("faded_for_autonomy")) {
    parts.push("*(Em đang phân tích rất tốt và chủ động, nên AI giảm nhẹ mức gợi ý để em tự chốt bước tiếp theo!)*");
  }
  return parts.join("\n\n");
}

// Hậu kiểm đầu ra LLM (guardrails sư phạm)
function sanitizeAiReply(text, ctx) {
  let out = String(text || "").trim();
  if (!out) return { text: buildFallbackReply(ctx), flags: [...ctx.flags, "empty_llm_fallback"] };
  const f = [...ctx.flags];
  // Pha 1: chặn câu trả lời làm lộ kiến thức cần khám phá
  const leak = ANSWER_LEAK[ctx.topicId];
  if (ctx.phase === "explore" && leak && leak.test(foldVi(out))) {
    return { text: buildFallbackReply(ctx), flags: [...f, "blocked_answer_leak"], blocked: true };
  }
  // Không cho phép khẳng định bằng đo đạc đơn thuần
  if (/vi so do.*nen suy ra.*dinh li|chi can do.*la chung minh duoc/.test(foldVi(out))) {
    out += "\n\n*Lưu ý toán học:* Kết quả đo trên hình chỉ giúp dự đoán và kiểm chứng thực nghiệm; để khẳng định định lí ta vẫn cần lập luận chứng minh chặt chẽ.";
    f.push("added_proof_distinction");
  }
  return { text: out.slice(0, 2200), flags: f };
}

// Lớp AI Provider độc lập (Gemini / OpenAI / Anthropic qua env)
async function callExternalProvider(env, systemPrompt, userPrompt) {
  const apiKey = String(env.AI_API_KEY || env.GEMINI_API_KEY || env.OPENAI_API_KEY || "").trim();
  if (!apiKey) return null;
  const provider = String(env.AI_PROVIDER || (env.GEMINI_API_KEY ? "gemini" : (env.OPENAI_API_KEY ? "openai" : "gemini"))).toLowerCase();
  const signal = AbortSignal.timeout(12000);

  if (provider === "gemini") {
    const model = env.AI_MODEL || "gemini-2.5-flash";
    const base = (env.AI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta").replace(/\/+$/, "");
    const res = await fetch(`${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 360 },
      }),
    });
    if (!res.ok) throw new Error(`gemini ${res.status}`);
    const data = await res.json();
    const txt = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    return { provider: `gemini:${model}`, text: txt };
  }

  if (provider === "anthropic") {
    const model = env.AI_MODEL || "claude-haiku-4-5";
    const base = (env.AI_BASE_URL || "https://api.anthropic.com/v1").replace(/\/+$/, "");
    const res = await fetch(`${base}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      signal,
      body: JSON.stringify({ model, max_tokens: 360, temperature: 0.35, system: systemPrompt, messages: [{ role: "user", content: userPrompt }] }),
    });
    if (!res.ok) throw new Error(`anthropic ${res.status}`);
    const data = await res.json();
    const txt = (data?.content || []).map((c) => c.text || "").join("");
    return { provider: `anthropic:${model}`, text: txt };
  }

  // Default: OpenAI-compatible (OpenAI, DeepSeek, Groq, vLLM...)
  const model = env.AI_MODEL || "gpt-4.1-mini";
  const base = (env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    signal,
    body: JSON.stringify({
      model, temperature: 0.35, max_tokens: 360,
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
    }),
  });
  if (!res.ok) throw new Error(`openai ${res.status}`);
  const data = await res.json();
  const txt = data?.choices?.[0]?.message?.content || "";
  return { provider: `openai:${model}`, text: txt };
}

// Giới hạn số lượt hỏi theo từng lần đăng nhập (chặn gọi AI hàng loạt gây tốn tiền API).
// Không giới hạn theo IP vì cả lớp thường dùng chung một IP. Đăng nhập lại để có lượt mới thì phải qua Turnstile.
// Đếm bằng Cache API của Cloudflare (theo từng trung tâm dữ liệu) + bộ nhớ của isolate, lấy số lớn hơn.
// Không tuyệt đối chính xác (hai request cùng lúc có thể cùng đọc một số), đủ để chặn lạm dụng.
const RL_PER_MIN = 6;        // tối đa 6 lượt / phút
const RL_PER_SESSION = 120;  // tối đa 120 lượt / lần đăng nhập (phiên sống 12 giờ)
const MAX_BODY = 65536;      // thân request tối đa 64 KB
const rlMem = new Map();
async function bump(key, ttlSec) {
  const now = Date.now();
  if (rlMem.size > 5000) for (const [k, v] of rlMem) if (v.exp < now) rlMem.delete(k);
  const m = rlMem.get(key);
  const memN = (m && m.exp > now ? m.n : 0) + 1;
  rlMem.set(key, { n: memN, exp: now + ttlSec * 1000 });
  let cacheN = 0;
  const cache = globalThis.caches && globalThis.caches.default;
  if (cache) {
    const req = new Request("https://cache.kienhoctoan.vn/rl/geolab-ai/" + encodeURIComponent(key));
    try { const hit = await cache.match(req); if (hit) cacheN = Number(await hit.text()) || 0; } catch { /* bỏ qua */ }
    cacheN++;
    try { await cache.put(req, new Response(String(Math.max(cacheN, memN)), { headers: { "Cache-Control": `max-age=${ttlSec}` } })); } catch { /* bỏ qua */ }
  }
  return Math.max(memN, cacheN);
}
async function rateLimited(sess) {
  const id = sess.sid || String(sess.pid || "x");
  const perMin = await bump(`${id}:m:${Math.floor(Date.now() / 60000)}`, 120);
  if (perMin > RL_PER_MIN) return { msg: "Em hỏi hơi nhanh rồi. Em thử tự quan sát thêm, khoảng 1 phút nữa hỏi lại nhé.", retry: 60 };
  // lượt bị chặn vì hỏi nhanh không bị trừ vào tổng lượt của phiên
  const perSess = await bump(`${id}:s`, 43200);
  if (perSess > RL_PER_SESSION) return { msg: "Em đã dùng hết lượt hỏi Trợ lý AI cho lần đăng nhập này. Em tự khám phá tiếp nhé, hoặc báo thầy/cô nếu cần thêm lượt.", retry: 3600 };
  return null;
}

// Đánh giá sơ bộ Rubric 8 tiêu chí (có giải thích minh bạch, giáo viên có quyền điều chỉnh)
function evaluatePreliminaryRubric(body) {
  const j = body.journal || {};
  const mCount = Math.max(0, parseInt(body.measurementCount, 10) || 0);
  const aiLvl = Math.min(5, Math.max(0, parseInt(body.maxAiLevel, 10) || 0));
  const applyScore = body.applyScore != null ? Number(body.applyScore) : null;
  const len = (s) => String(s || "").trim().length;
  const hasMath = (s) => /(=|\/\/|⊥|\\perp|\\widehat|90|180|360|tam giac|song song|vuong goc|trung diem|bang nhau|phan giac)/i.test(foldVi(s));

  const scoreText = (s, needMath = false) => {
    const n = len(s);
    if (n < 10) return 1;
    if (n < 35) return 2;
    if (n < 85 || (needMath && !hasMath(s))) return 3;
    return 4;
  };

  const c1 = scoreText(j.observations, true);
  const c2 = Math.min(4, Math.max(1, (mCount >= 3 ? 2 : mCount >= 1 ? 1 : 0) + (len(j.observations) >= 25 && hasMath(j.observations) ? 2 : len(j.observations) >= 12 ? 1 : 0)));
  const c3 = scoreText(j.hypothesis, true);
  const c4 = Math.min(4, Math.max(1, (mCount >= 2 ? 1 : 0) + scoreText((j.verification_method || "") + " " + (j.survey_results || ""), false) - (mCount === 0 ? 1 : 0)));
  const c5 = scoreText(j.conclusion, true);
  const c6 = scoreText(j.explanation, true);
  const c7 = applyScore == null ? 1 : (applyScore >= 9 ? 4 : applyScore >= 7 ? 3 : applyScore >= 4 ? 2 : 1);
  const c8 = aiLvl === 0 ? 4 : (aiLvl <= 2 ? 3 : aiLvl === 3 ? 2 : 1);

  return {
    preliminary: true,
    disclaimer: "Đánh giá sơ bộ dựa trên bằng chứng Nhật kí khám phá, số đo và mức hỗ trợ AI. Giáo viên có toàn quyền kiểm tra và điều chỉnh mức Rubric chính thức.",
    scores: { c1, c2, c3, c4, c5, c6, c7, c8 },
    notes: {
      c1: c1 >= 3 ? "Đã nhận diện được các yếu tố hình học cơ bản trong quan sát." : "Cần mô tả rõ hơn các yếu tố cạnh, góc, đường chéo quan sát được.",
      c2: mCount >= 2 ? `Đã thu thập ${mCount} lần đo đạc và đối chiếu mối quan hệ.` : "Nên kéo thả và ghi nhận ít nhất 2–3 lần đo để phát hiện bất biến.",
      c3: c3 >= 3 ? "Giả thuyết nêu rõ đối tượng và quan hệ dự đoán." : "Giả thuyết còn ngắn hoặc chưa chỉ rõ quan hệ hình học.",
      c4: c4 >= 3 ? "Có mô tả cách kiểm chứng trên nhiều cấu hình kéo thả." : "Cần nêu rõ cách thay đổi hình để kiểm chứng giả thuyết.",
      c5: c5 >= 3 ? "Đã khái quát hóa thành phát biểu tính chất/định lí." : "Cần phát biểu kết luận khái quát, ngắn gọn và đúng thuật ngữ.",
      c6: c6 >= 3 ? "Đã trình bày lập luận dựa trên kiến thức đã học." : "Cần bổ sung lập luận chứng minh thay vì chỉ nêu kết quả đo.",
      c7: applyScore == null ? "Chưa hoàn thành bài tập vận dụng của chủ đề." : `Đạt ${applyScore}/10 ở phần bài tập vận dụng.`,
      c8: `Mức giàn giáo AI cao nhất đã dùng: Mức ${aiLvl}/5.`,
    },
  };
}

export async function onRequestPost(context) {
  const sess = await getGeolabSession(context);
  if (!sess) {
    return new Response(JSON.stringify({ error: "Cần nhập mật khẩu truy cập tại /ai-geolab để sử dụng Trợ lý AI-GeoLab." }), { status: 401, headers: JSON_HDR });
  }
  const limited = await rateLimited(sess);
  if (limited) {
    return new Response(JSON.stringify({ error: limited.msg }), { status: 429, headers: { ...JSON_HDR, "Retry-After": String(limited.retry) } });
  }
  if (Number(context.request.headers.get("content-length") || 0) > MAX_BODY) {
    return new Response(JSON.stringify({ error: "Dữ liệu gửi lên quá lớn." }), { status: 413, headers: JSON_HDR });
  }
  let body = {};
  try {
    const raw = await context.request.text();
    if (raw.length > MAX_BODY) return new Response(JSON.stringify({ error: "Dữ liệu gửi lên quá lớn." }), { status: 413, headers: JSON_HDR });
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("not object");
  } catch (e) {
    return new Response(JSON.stringify({ error: "Dữ liệu gửi lên không hợp lệ." }), { status: 400, headers: JSON_HDR });
  }

  if (aiModeOf(context.env) === "off" && body.action !== "preliminary_rubric") {
    return new Response(JSON.stringify({ error: "Trợ lí AI đang tắt trong đợt thực nghiệm này." }), { status: 403, headers: JSON_HDR });
  }
  // Rubric "sơ bộ" chấm theo độ dài chữ – CHỈ để tham khảo, không dùng làm dữ liệu nghiên cứu (giao diện học sinh không còn gọi).
  if (body.action === "preliminary_rubric") {
    return new Response(JSON.stringify(evaluatePreliminaryRubric(body)), { status: 200, headers: JSON_HDR });
  }

  const ctx = orchestrate(body, context.env || {});
  const measTxt = summarizeMeasurements(ctx.measurements, ctx.phase === "explore");
  const systemPrompt = [
    "Bạn là Trợ lý khám phá hình học AI-GeoLab cho học sinh Toán 8 Việt Nam (GDPT 2018 – SGK Kết nối tri thức). Bạn hỗ trợ theo nguyên tắc giàn giáo giảm dần và để học sinh tự khám phá trước (thất bại có ích).",
    `Chủ đề hiện tại: ${ctx.kb.name} (Van Hiele mức ${ctx.kb.vanHiele}). Phạm vi kiến thức cho phép: ${ctx.kb.scope}. Không vượt quá chương trình Toán 8.`,
    `Bước hiện tại: ${STAGE_NAMES[ctx.stepKey]} – ${ctx.phase === "explore" ? "PHA 1 (học sinh đang TỰ KHÁM PHÁ, chưa được biết kiến thức chuẩn)" : "PHA 2 (củng cố, học sinh đã/đang đối chiếu với kiến thức chuẩn)"}.`,
    `Mức hỗ trợ ĐƯỢC PHÉP dùng lúc này: Mức ${ctx.level}/5 – ${ctx.mode.name} (${ctx.mode.desc}).`,
    ctx.phase === "explore" ? "- TUYỆT ĐỐI KHÔNG nêu tính chất, số đo, định lí hay quan hệ mà học sinh cần tự phát hiện (kể cả gián tiếp). Chỉ hỏi gợi mở và hướng dẫn cách quan sát, cách so sánh, cách tìm phản ví dụ." : "",
    "QUY TẮC SƯ PHẠM BẮT BUỘC:",
    "- KHÔNG tiết lộ ngay kết luận hay viết lời giải chứng minh hoàn chỉnh thay học sinh.",
    "- Phân biệt rõ giữa dự đoán thực nghiệm (đo đạc trên hình) và chứng minh toán học chặt chẽ.",
    "- Nếu học sinh có sai lầm, đặt câu hỏi phản ví dụ giúp học sinh tự phát hiện mâu thuẫn.",
    "- Trả lời bằng tiếng Việt trong sáng, ngắn gọn (tối đa 120 từ), xưng 'thầy/AI' và gọi học sinh là 'em', dùng LaTeX $...$ khi cần.",
  ].filter(Boolean).join("\n");

  const userPrompt = [
    `Câu hỏi/trao đổi của học sinh: ${ctx.studentPrompt || "(Học sinh yêu cầu gợi ý cho bước hiện tại)"}`,
    ctx.observations ? `Quan sát học sinh đã ghi: ${ctx.observations}` : "",
    ctx.hypothesis ? `Giả thuyết học sinh nêu: ${ctx.hypothesis}` : "",
    ctx.explanation ? `Lập luận học sinh viết: ${ctx.explanation}` : "",
    measTxt ? `Số đo hiện tại từ Geometry Lab: ${measTxt}` : "",
    ctx.misconception ? `CẢNH BÁO SAI LẦM PHÁT HIỆN: ${ctx.misconception.label}. Hãy đặt câu hỏi giúp học sinh tự kiểm chứng và phát hiện mâu thuẫn${ctx.phase === "explore" ? " (không nói ra đáp án đúng)" : ""}.` : "",
  ].filter(Boolean).join("\n");

  let reply = "";
  let provider = "pedagogical-orchestrator";
  let finalFlags = [...ctx.flags];

  try {
    const ext = await callExternalProvider(context.env || {}, systemPrompt, userPrompt);
    if (ext && ext.text) {
      const checked = sanitizeAiReply(ext.text, ctx);
      reply = checked.text;
      finalFlags = checked.flags;
      provider = ext.provider;
    } else {
      reply = buildFallbackReply(ctx);
      finalFlags.push("local_pedagogical_engine");
    }
  } catch (err) {
    reply = buildFallbackReply(ctx);
    finalFlags.push("external_api_fallback");
  }

  return new Response(JSON.stringify({
    topicId: ctx.topicId,
    stepNo: ctx.stepNo,
    stepKey: ctx.stepKey,
    phase: ctx.phase,
    stageName: STAGE_NAMES[ctx.stepKey],
    requestedLevel: ctx.requested,
    maxLevel: ctx.maxLevel,
    scaffoldingLevel: ctx.level,
    mode: ctx.mode,
    reply,
    provider,
    misconception: ctx.misconception ? ctx.misconception.label : "",
    guardrailFlags: finalFlags,
  }), { status: 200, headers: JSON_HDR });
}
