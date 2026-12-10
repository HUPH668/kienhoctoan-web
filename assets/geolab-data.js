/* Học liệu chuẩn sư phạm Chương III – Tứ giác (Toán 8 GDPT 2018 – SGK Kết nối tri thức)
   Dựa trên 4 nền tảng: Lí thuyết kiến tạo, Bruner (8 bước), Vygotsky ZPD (6 mức 0–5), Van Hiele (3 mức). */
(function (global) {
  "use strict";

  var BRUNER_STEPS = [
    { no: 1, key: "A", name: "Khởi động", short: "Tình huống", desc: "Đọc tình huống thực tế / hình học có vấn đề và xác định câu hỏi cần khám phá." },
    { no: 2, key: "B", name: "Khám phá", short: "Thao tác", desc: "Kéo thả đỉnh, đo cạnh, đo góc, dựng đường chéo và ghi số đo trên Geometry Lab." },
    { no: 3, key: "C", name: "Phát hiện", short: "Quy luật", desc: "So sánh số đo qua nhiều cấu hình kéo thả để phát hiện yếu tố bất biến và mối quan hệ." },
    { no: 4, key: "D", name: "Dự đoán", short: "Giả thuyết", desc: "Tự viết giả thuyết ban đầu của em vào Nhật kí khám phá (AI không viết thay)." },
    { no: 5, key: "E", name: "Kiểm chứng", short: "Kiểm tra", desc: "Thay đổi hình về nhiều trường hợp đặc biệt/biên để kiểm chứng hoặc phản biện giả thuyết." },
    { no: 6, key: "F", name: "Giải thích", short: "Lập luận", desc: "Phân biệt dự đoán thực nghiệm với chứng minh toán học; trình bày lập luận giải thích." },
    { no: 7, key: "G", name: "Khái quát hóa", short: "Kết luận", desc: "Phát biểu tính chất, định lí hoặc dấu hiệu nhận biết bằng ngôn ngữ toán học chính xác." },
    { no: 8, key: "H", name: "Vận dụng", short: "Bài tập", desc: "Giải bài toán mới và tự đánh giá năng lực theo Rubric." },
  ];

  var VAN_HIELE = {
    1: { level: 1, name: "Mức 1 – Nhận biết trực quan", short: "VH1 · Nhận biết", color: "#0284c7", desc: "Nhận dạng, phân biệt hình qua hình dạng tổng thể và yếu tố cơ bản." },
    2: { level: 2, name: "Mức 2 – Phân tích", short: "VH2 · Phân tích", color: "#4f46e5", desc: "Phân tích đặc điểm, bất biến về cạnh, góc, đường chéo và dấu hiệu nhận biết." },
    3: { level: 3, name: "Mức 3 – Suy luận không hình thức", short: "VH3 · Suy luận", color: "#7c3aed", desc: "Thiết lập quan hệ bao hàm giữa các tứ giác, lập luận suy diễn và bác bỏ mệnh đề sai bằng phản ví dụ." },
  };

  var SCAFFOLD_MODES = [
    { level: 0, code: "independent", name: "Mức 0 · Tự thực hiện", desc: "Học sinh tự khám phá độc lập, chưa cần AI hỗ trợ." },
    { level: 1, code: "guide", name: "Mức 1 · Gợi mở", desc: "Đặt câu hỏi định hướng, không tiết lộ đáp án." },
    { level: 2, code: "observe", name: "Mức 2 · Quan sát", desc: "Hướng dẫn đo đạc, kéo thả và so sánh yếu tố hình học." },
    { level: 3, code: "discover", name: "Mức 3 · Phát hiện", desc: "Gợi ý mối quan hệ hình học trọng tâm cần chú ý." },
    { level: 4, code: "reason", name: "Mức 4 · Lập luận", desc: "Gợi ý hướng giải thích, kiểm chứng và chứng minh toán học." },
    { level: 5, code: "synthesize", name: "Mức 5 · Hệ thống hóa", desc: "Hỗ trợ hoàn thiện phát biểu sau khi đã tự khám phá." },
  ];

  // Rubric 8 tiêu chí × 4 mức có mô tả hành vi cụ thể (Module 5)
  var RUBRIC = [
    {
      id: "c1", name: "Nhận biết & phân tích đặc điểm hình học",
      levels: [
        "Chưa gọi đúng tên hoặc nhầm lẫn các yếu tố cơ bản (cạnh đối, góc đối, đường chéo).",
        "Nhận dạng được hình nhưng mô tả đặc điểm còn thiếu hoặc dựa vào trực giác bề ngoài.",
        "Xác định đúng, đủ các yếu tố cạnh, góc, đường chéo và đặc trưng chính của hình.",
        "Phân tích chính xác, phân biệt rõ đặc điểm bất biến với yếu tố thay đổi khi kéo thả.",
      ],
    },
    {
      id: "c2", name: "Quan sát & phát hiện mối quan hệ",
      levels: [
        "Thao tác rời rạc trên hình động, chưa ghi nhận được số đo hoặc mối quan hệ.",
        "Ghi được số đo nhưng chưa biết đối chiếu để rút ra quy luật chung.",
        "Biết thay đổi cấu hình, ghi ≥ 2 lần đo và phát hiện đúng mối quan hệ hình học chính.",
        "Khảo sát có hệ thống qua nhiều cấu hình, phát hiện cả quan hệ chính lẫn hệ quả phụ.",
      ],
    },
    {
      id: "c3", name: "Đưa ra giả thuyết",
      levels: [
        "Chưa đưa ra được giả thuyết hoặc chép lại đề bài.",
        "Nêu giả thuyết còn mơ hồ, thiếu điều kiện hoặc mắc sai lầm khái niệm.",
        "Phát biểu giả thuyết rõ ràng, chỉ ra đúng mối quan hệ giữa các yếu tố hình học.",
        "Phát biểu giả thuyết chuẩn xác, chặt chẽ, biết tự điều chỉnh giả thuyết sau khi kiểm tra.",
      ],
    },
    {
      id: "c4", name: "Kiểm chứng giả thuyết",
      levels: [
        "Không kiểm chứng hoặc chỉ nhìn một hình tĩnh duy nhất rồi kết luận.",
        "Có kéo thả kiểm tra nhưng chỉ thử 1–2 vị trí tương tự nhau.",
        "Chủ động kéo thả sang nhiều trường hợp khác nhau (nhọn, tù, dẹt…) để kiểm chứng.",
        "Biết tìm cả trường hợp biên và phản ví dụ để kiểm tra điều kiện cần – đủ của giả thuyết.",
      ],
    },
    {
      id: "c5", name: "Khái quát hóa kiến thức",
      levels: [
        "Chưa phát biểu được kết luận chung từ kết quả khảo sát.",
        "Phát biểu kết luận còn gắn với số đo cụ thể hoặc thiếu điều kiện quan trọng.",
        "Khái quát hóa đúng tính chất / định lí / dấu hiệu nhận biết bằng lời của mình.",
        "Phát biểu chuẩn xác, súc tích, kết nối được với hệ thống kiến thức chương Tứ giác.",
      ],
    },
    {
      id: "c6", name: "Lập luận toán học",
      levels: [
        "Chỉ dựa vào số đo trên màn hình để kết luận, chưa có lập luận suy diễn.",
        "Bắt đầu nêu ý tưởng giải thích nhưng còn thiếu bước hoặc chưa chỉ rõ căn cứ.",
        "Trình bày lập luận hợp lí, sử dụng đúng định nghĩa/định lí đã học (tam giác bằng nhau, góc song song…).",
        "Lập luận chặt chẽ, phân biệt rõ dự đoán thực nghiệm với chứng minh, trình bày mạch lạc.",
      ],
    },
    {
      id: "c7", name: "Vận dụng kiến thức",
      levels: [
        "Chưa giải được bài tập vận dụng hoặc làm sai hầu hết các câu.",
        "Giải được câu nhận biết trực tiếp nhưng lúng túng ở bài tính toán/chứng minh nhiều bước.",
        "Vận dụng đúng tính chất, dấu hiệu để giải quyết tốt bài toán mới và tình huống thực tế.",
        "Vận dụng linh hoạt, chọn cách giải ngắn gọn tối ưu và giải thích được tính hợp lí trong thực tiễn.",
      ],
    },
    {
      id: "c8", name: "Thực hiện nhiệm vụ độc lập",
      levels: [
        "Phụ thuộc nhiều vào gợi ý AI mức 4–5 ngay từ đầu, ít tự thử nghiệm.",
        "Cần gợi ý AI mức 3 để phát hiện quan hệ hoặc lập luận.",
        "Hoàn thành tốt nhiệm vụ chỉ với gợi ý định hướng nhẹ (mức 1–2).",
        "Hoàn thành toàn bộ chu trình khám phá hoàn toàn độc lập (mức 0) hoặc biết tự giảm mức hỗ trợ.",
      ],
    },
  ];

  // 9 Chủ đề chương Tứ giác (Toán 8 KNTT)
  var TOPICS = [
    {
      id: "t1", order: 1, title: "Tứ giác",
      vanHiele: 1, preset: "quad", defaultShow: { lengths: false, angles: true, diag: false, center: false, ticks: false, rels: false },
      objectives: [
        "Nhận biết tứ giác, tứ giác lồi, các yếu tố đỉnh, cạnh đối, góc đối, đường chéo.",
        "Khám phá, kiểm chứng và chứng minh định lí tổng các góc của một tứ giác bằng $360^\\circ$.",
        "Tính được số đo một góc chưa biết của tứ giác khi biết các góc còn lại.",
      ],
      prerequisites: "Tổng ba góc của một tam giác bằng $180^\\circ$; khái niệm góc bẹt, góc kề bù (Toán 7).",
      situation: "Một học sinh ghép hai miếng bìa hình tam giác có chung một cạnh để tạo thành một tứ giác $ABCD$. Khi kéo thay đổi hình dạng tứ giác, các góc $\\widehat{A}, \\widehat{B}, \\widehat{C}, \\widehat{D}$ đều thay đổi liên tục. Liệu tổng bốn góc của tứ giác có thay đổi theo không?",
      productReq: "Ghi tối thiểu 3 cấu hình đo góc trong bảng số đo, nêu giả thuyết và giải thích bằng cách chia tứ giác thành 2 tam giác.",
      stepGuides: {
        1: "Đọc tình huống ghép 2 tam giác và quan sát tứ giác $ABCD$ trên phòng thí nghiệm.",
        2: "Kéo thả tự do các đỉnh $A, B, C, D$ sang ít nhất 3 vị trí khác nhau, nhấn **Ghi số đo** sau mỗi lần kéo.",
        3: "So sánh cột $\\widehat{A}, \\widehat{B}, \\widehat{C}, \\widehat{D}$ và tổng 4 góc ở cả 3 lần đo. Đại lượng nào không đổi?",
        4: "Viết giả thuyết của em vào mục **Giả thuyết ban đầu** ở Nhật kí khám phá.",
        5: "Thử kéo một góc rất nhọn ($<30^\\circ$) hoặc rất tù ($>140^\\circ$) để kiểm chứng giả thuyết còn đúng không. (Lưu ý giữ tứ giác lồi.)",
        6: "Bật **Đường chéo** để quan sát đường chéo $AC$ chia $ABCD$ thành $\\triangle ABC$ và $\\triangle ADC$. Viết lập luận giải thích vì sao tổng 4 góc bằng $360^\\circ$.",
        7: "Phát biểu hoàn chỉnh Định lí tổng các góc của một tứ giác vào mục **Kết luận**.",
        8: "Hoàn thành 3 câu vận dụng bên dưới để kiểm tra hiểu bài.",
      },
      quickPrompts: [
        "Em cần quan sát yếu tố nào khi kéo thả tứ giác?",
        "Tổng 4 góc luôn bằng 360° đã đủ để kết luận chưa?",
        "Làm sao giải thích tổng 4 góc bằng 360° từ kiến thức lớp 7?",
      ],
      applyQuiz: [
        { q: "Cho tứ giác $ABCD$ có $\\widehat{A}=70^\\circ$, $\\widehat{B}=110^\\circ$, $\\widehat{C}=85^\\circ$. Số đo góc $\\widehat{D}$ bằng:", o: ["$85^\\circ$", "$95^\\circ$", "$105^\\circ$", "$75^\\circ$"], k: 1, exp: "$\\widehat{D} = 360^\\circ - (70^\\circ + 110^\\circ + 85^\\circ) = 95^\\circ$." },
        { q: "Một tứ giác lồi có thể có nhiều nhất bao nhiêu góc tù?", o: ["1 góc tù", "2 góc tù", "3 góc tù", "4 góc tù"], k: 2, exp: "Nếu có 4 góc tù thì tổng 4 góc lớn hơn $4 \\cdot 90^\\circ = 360^\\circ$ (vô lí). Có thể có 3 góc tù (VD: $100^\\circ, 100^\\circ, 100^\\circ, 60^\\circ$)." },
        { q: "Vì sao phép đo trên Geometry Lab cho tổng $360^\\circ$ chưa được gọi là một chứng minh toán học?", o: ["Vì máy tính tính sai", "Vì phép đo chỉ kiểm tra trên hữu hạn trường hợp với độ chính xác gần đúng", "Vì tứ giác không có đường chéo", "Vì định lí không cần chứng minh"], k: 1, exp: "Đo đạc giúp dự đoán và kiểm chứng thực nghiệm; chứng minh toán học phải dùng suy luận từ định lí đã biết để đúng cho mọi tứ giác." },
      ],
    },
    {
      id: "t2", order: 2, title: "Hình thang",
      vanHiele: 1, preset: "trapezoid", defaultShow: { lengths: true, angles: true, diag: false, center: false, ticks: false, rels: true },
      objectives: [
        "Nhận biết hình thang, hai đáy, hai cạnh bên và hình thang vuông.",
        "Phát hiện và giải thích tính chất hai góc kề một cạnh bên của hình thang bù nhau ($180^\\circ$).",
      ],
      prerequisites: "Tính chất hai đường thẳng song song (hai góc trong cùng phía bù nhau – Toán 7).",
      situation: "Mái nhà, mặt cắt con đê và chiếc thang xếp đều có dạng **hình thang** với hai cạnh đáy luôn song song ($AB \\parallel CD$). Khi kéo thay đổi độ nghiêng hai cạnh bên, hai góc nằm ở hai đầu của cùng một cạnh bên có mối quan hệ gì đặc biệt?",
      productReq: "Ghi 3 lần đo góc hình thang, phát hiện tổng $\\widehat{A}+\\widehat{D}$ và $\\widehat{B}+\\widehat{C}$, giải thích bằng tính chất đường thẳng song song.",
      stepGuides: {
        1: "Quan sát ký hiệu song song $AB \\parallel CD$ trên hình thang $ABCD$.",
        2: "Kéo thả đỉnh $A, B, C, D$ (ràng buộc $AB \\parallel CD$ luôn giữ nguyên) và ghi lại 3 lần số đo 4 góc.",
        3: "Tính $\\widehat{A}+\\widehat{D}$ và $\\widehat{B}+\\widehat{C}$ ở mỗi lần đo; so sánh với cặp $\\widehat{A}+\\widehat{B}$.",
        4: "Đưa ra giả thuyết về mối quan hệ giữa hai góc kề cùng một cạnh bên của hình thang.",
        5: "Thử kéo cạnh bên $AD$ gần như thẳng đứng ($\\widehat{D} \\approx 90^\\circ$). Khi đó $\\widehat{A}$ bằng bao nhiêu? Hình tạo thành gọi là gì?",
        6: "Giải thích chặt chẽ vì sao $\\widehat{A}+\\widehat{D}=180^\\circ$ dựa vào quan hệ song song $AB \\parallel CD$.",
        7: "Khái quát hóa định nghĩa hình thang, tính chất góc kề cạnh bên và hình thang vuông.",
        8: "Hoàn thành 3 câu vận dụng bên dưới.",
      },
      quickPrompts: [
        "Cặp góc nào của hình thang luôn có tổng bằng 180°?",
        "Vì sao góc A và góc D luôn bù nhau khi AB // CD?",
        "Khi nào hình thang trở thành hình thang vuông?",
      ],
      applyQuiz: [
        { q: "Hình thang $ABCD$ ($AB \\parallel CD$) có $\\widehat{A}=125^\\circ$, $\\widehat{C}=65^\\circ$. Số đo $\\widehat{D}$ và $\\widehat{B}$ lần lượt là:", o: ["$55^\\circ$ và $115^\\circ$", "$65^\\circ$ và $125^\\circ$", "$115^\\circ$ và $55^\\circ$", "$55^\\circ$ và $125^\\circ$"], k: 0, exp: "Vì $AB \\parallel CD$ nên $\\widehat{A}+\\widehat{D}=180^\\circ \\Rightarrow \\widehat{D}=55^\\circ$ và $\\widehat{B}+\\widehat{C}=180^\\circ \\Rightarrow \\widehat{B}=115^\\circ$." },
        { q: "Một hình thang vuông có một góc bằng $90^\\circ$ thì chắc chắn có ít nhất mấy góc vuông?", o: ["1 góc vuông", "2 góc vuông", "3 góc vuông", "4 góc vuông"], k: 1, exp: "Hai góc kề cùng cạnh bên vuông góc với hai đáy đều bằng $90^\\circ$ (vì bù nhau), nên hình thang vuông có ít nhất 2 góc vuông." },
        { q: "Trong hình thang $ABCD$ ($AB \\parallel CD$), nhận xét nào sau đây luôn đúng?", o: ["$AD = BC$", "$\\widehat{A} = \\widehat{B}$", "$\\widehat{A} + \\widehat{D} = 180^\\circ$", "$AC = BD$"], k: 2, exp: "Với hình thang tổng quát chỉ luôn có hai góc kề mỗi cạnh bên bù nhau." },
      ],
    },
    {
      id: "t3", order: 3, title: "Hình thang cân",
      vanHiele: 2, preset: "iso_trapezoid", defaultShow: { lengths: true, angles: true, diag: true, center: false, ticks: true, rels: true },
      objectives: [
        "Phát hiện và chứng minh tính chất hình thang cân: hai cạnh bên bằng nhau, hai đường chéo bằng nhau.",
        "Nắm vững 2 dấu hiệu nhận biết hình thang cân và tránh sai lầm phổ biến 'hai cạnh bên bằng nhau'.",
      ],
      prerequisites: "Định nghĩa hình thang; các trường hợp bằng nhau của hai tam giác (Toán 7).",
      situation: "Nhịp cầu thép và chân bàn học thường thiết kế cân đối dạng **hình thang cân** ($AB \\parallel CD$, $\\widehat{C} = \\widehat{D}$). Ngoài hai góc kề đáy bằng nhau, hai cạnh bên và hai đường chéo của hình thang cân có gì đặc biệt?",
      productReq: "Đo cạnh bên $AD, BC$ và đường chéo $AC, BD$ qua 3 cấu hình; phân tích phản ví dụ bác bỏ mệnh đề 'hình thang có 2 cạnh bên bằng nhau là hình thang cân'.",
      stepGuides: {
        1: "Quan sát hình thang cân $ABCD$ ($AB \\parallel CD$, $\\widehat{C}=\\widehat{D}$).",
        2: "Kéo thả đỉnh để thay đổi chiều cao, độ dài 2 đáy; bật **Đường chéo** và ghi 3 cấu hình vào bảng số đo.",
        3: "So sánh cặp cạnh bên $AD, BC$ và cặp đường chéo $AC, BD$ trong cả 3 lần đo.",
        4: "Viết giả thuyết về hai cạnh bên và hai đường chéo của hình thang cân.",
        5: "Kiểm chứng thêm câu hỏi phản biện: thử chuyển tạm mẫu sang **Hình bình hành** — đó có phải hình thang có hai cạnh bên bằng nhau không? Có phải hình thang cân không?",
        6: "Trình bày cách chứng minh $AC=BD$ bằng cách xét hai tam giác $\\triangle ADC$ và $\\triangle BCD$.",
        7: "Khái quát hóa 2 tính chất và 2 dấu hiệu nhận biết hợp lệ của hình thang cân.",
        8: "Hoàn thành bài tập vận dụng bên dưới.",
      },
      quickPrompts: [
        "Hai đường chéo AC và BD của hình thang cân có quan hệ gì?",
        "Hình thang có hai cạnh bên bằng nhau có chắc chắn là hình thang cân không?",
        "Chứng minh AC = BD bằng hai tam giác nào?",
      ],
      applyQuiz: [
        { q: "Trong hình thang cân $ABCD$ ($AB \\parallel CD$), khẳng định nào sau đây SAI?", o: ["$AD = BC$", "$AC = BD$", "$\\widehat{A} = \\widehat{B}$", "$AC \\perp BD$"], k: 3, exp: "Hình thang cân nói chung không có hai đường chéo vuông góc." },
        { q: "Khẳng định nào sau đây là dấu hiệu nhận biết ĐÚNG của hình thang cân?", o: ["Hình thang có hai cạnh bên bằng nhau", "Hình thang có hai đường chéo bằng nhau", "Tứ giác có hai cạnh đối bằng nhau", "Hình thang có hai góc đối bằng nhau"], k: 1, exp: "Hình thang có hai đường chéo bằng nhau là hình thang cân. (Hình thang có 2 cạnh bên bằng nhau có thể là hình bình hành!)" },
        { q: "Hình thang cân $ABCD$ ($AB \\parallel CD$) có $\\widehat{C}=70^\\circ$. Số đo góc $\\widehat{A}$ là:", o: ["$70^\\circ$", "$110^\\circ$", "$100^\\circ$", "$90^\\circ$"], k: 1, exp: "$\\widehat{D}=\\widehat{C}=70^\\circ$, lại có $\\widehat{A}+\\widehat{D}=180^\\circ \\Rightarrow \\widehat{A}=110^\\circ$." },
      ],
    },
    {
      id: "t4", order: 4, title: "Hình bình hành",
      vanHiele: 2, preset: "parallelogram", defaultShow: { lengths: true, angles: true, diag: true, center: true, ticks: true, rels: true },
      objectives: [
        "Khám phá và chứng minh 3 tính chất hình bình hành (cạnh đối bằng nhau, góc đối bằng nhau, hai đường chéo cắt nhau tại trung điểm mỗi đường).",
        "Khám phá và vận dụng 5 dấu hiệu nhận biết hình bình hành.",
      ],
      prerequisites: "Góc so le trong; trường hợp bằng nhau g.c.g và c.g.c của hai tam giác.",
      situation: "Cửa xếp sắt và thanh gạt nước ô tô chuyển động theo cơ cấu **hình bình hành** ($AB \\parallel CD$ và $AD \\parallel BC$): khi kéo lệch góc, khung luôn giữ được các thanh đối song song. Các cạnh đối, góc đối và giao điểm hai đường chéo có tính chất bất biến gì?",
      productReq: "Đo 4 cạnh, 4 góc và 4 đoạn $OA, OC, OB, OD$ qua 3 lần kéo thả; bác bỏ hiểu nhầm '$AC = BD$'; giải thích bằng tam giác bằng nhau.",
      stepGuides: {
        1: "Quan sát hình bình hành $ABCD$ có $AB \\parallel CD$ và $AD \\parallel BC$.",
        2: "Kéo thả đỉnh $A, B, D$ qua ít nhất 3 hình dạng (góc nhọn $50^\\circ$, góc gần $90^\\circ$, góc tù $125^\\circ$) và ghi số đo.",
        3: "Đối chiếu các cặp: $(AB, CD)$, $(AD, BC)$, $(\\widehat{A}, \\widehat{C})$, $(\\widehat{B}, \\widehat{D})$, $(OA, OC)$, $(OB, OD)$ và $(AC, BD)$.",
        4: "Đưa ra giả thuyết về 3 tính chất bất biến của hình bình hành.",
        5: "Kiểm chứng kỹ: $AC$ và $BD$ có luôn bằng nhau không? Góc tại $O$ có luôn bằng $90^\\circ$ không?",
        6: "Nối đường chéo $AC$, chứng minh $\\triangle ABC = \\triangle CDA$ để giải thích $AB=CD, AD=BC$ và xét $\\triangle OAB = \\triangle OCD$ để giải thích $OA=OC, OB=OD$.",
        7: "Khái quát 3 tính chất và 5 dấu hiệu nhận biết hình bình hành.",
        8: "Hoàn thành 3 câu vận dụng bên dưới.",
      },
      quickPrompts: [
        "Tại giao điểm O của hai đường chéo hình bình hành có điều gì bất biến?",
        "Hai đường chéo hình bình hành có bằng nhau không?",
        "Gợi ý cách chứng minh AB = CD và OA = OC?",
      ],
      applyQuiz: [
        { q: "Trong hình bình hành $ABCD$ có hai đường chéo cắt nhau tại $O$. Tính chất nào sau đây LUÔN ĐÚNG?", o: ["$AC = BD$", "$AC \\perp BD$", "$OA = OC$ và $OB = OD$", "$\\widehat{A} = \\widehat{B}$"], k: 2, exp: "Hai đường chéo hình bình hành luôn cắt nhau tại trung điểm của mỗi đường: $OA=OC, OB=OD$." },
        { q: "Dấu hiệu nào sau đây KHÔNG ĐỦ để kết luận tứ giác $ABCD$ là hình bình hành?", o: ["$AB \\parallel CD$ và $AB = CD$", "$AB = CD$ và $AD = BC$", "$AB \\parallel CD$ và $AD = BC$", "$OA = OC$ và $OB = OD$"], k: 2, exp: "$AB \\parallel CD$ và $AD = BC$ có thể chỉ là hình thang cân, không nhất thiết là hình bình hành." },
        { q: "Hình bình hành $ABCD$ có $\\widehat{A} = 65^\\circ$. Số đo $\\widehat{B}$ và $\\widehat{C}$ lần lượt là:", o: ["$115^\\circ$ và $65^\\circ$", "$65^\\circ$ và $115^\\circ$", "$115^\\circ$ và $115^\\circ$", "$65^\\circ$ và $65^\\circ$"], k: 0, exp: "Góc đối bằng nhau $\\widehat{C}=\\widehat{A}=65^\\circ$; hai góc kề bù nhau $\\widehat{B}=180^\\circ-65^\\circ=115^\\circ$." },
      ],
    },
    {
      id: "t5", order: 5, title: "Hình chữ nhật",
      vanHiele: 2, preset: "rectangle", defaultShow: { lengths: true, angles: true, diag: true, center: true, ticks: true, rels: true },
      objectives: [
        "Phát hiện và chứng minh tính chất đường chéo hình chữ nhật: bằng nhau và cắt nhau tại trung điểm mỗi đường.",
        "Phát hiện hệ quả về đường trung tuyến ứng với cạnh huyền của tam giác vuông.",
        "Vận dụng 4 dấu hiệu nhận biết hình chữ nhật.",
      ],
      prerequisites: "Tính chất hình bình hành, hình thang cân; tam giác vuông.",
      situation: "Khi điều chỉnh một khung hình bình hành sao cho các góc đều bằng $90^\\circ$, ta được **hình chữ nhật**. Ngoài các tính chất sẵn có của hình bình hành, hai đường chéo của hình chữ nhật có thêm đặc điểm nổi bật nào?",
      productReq: "Đo 4 đoạn $OA, OB, OC, OD$ và $AC, BD$ qua 3 tỉ lệ dài/rộng; chứng minh $AC=BD$ và nêu ứng dụng cho tam giác vuông.",
      stepGuides: {
        1: "Quan sát hình chữ nhật $ABCD$ có 4 góc vuông và hai đường chéo cắt nhau tại $O$.",
        2: "Kéo đỉnh để thay đổi tỉ lệ chiều dài/chiều rộng (dài hẹp, gần vuông…) và ghi 3 lần đo.",
        3: "So sánh $AC$ với $BD$, so sánh bốn đoạn $OA, OB, OC, OD$, và kiểm tra góc $\\widehat{AOB}$ (có luôn bằng $90^\\circ$ không?).",
        4: "Đưa ra giả thuyết về hai đường chéo hình chữ nhật và đường trung tuyến $OB$ của tam giác vuông $\\triangle ABC$.",
        5: "Kéo hình chữ nhật thật dẹt ($AB \\gg BC$) để kiểm chứng: $AC=BD$ vẫn đúng, nhưng $AC \\perp BD$ có đúng không?",
        6: "Chứng minh $AC=BD$ bằng cách xét hai tam giác vuông $\\triangle ABC$ và $\\triangle BAD$ (c.g.c).",
        7: "Khái quát hóa tính chất và các dấu hiệu nhận biết hình chữ nhật (từ tứ giác, hình thang cân, hình bình hành).",
        8: "Hoàn thành bài tập vận dụng bên dưới.",
      },
      quickPrompts: [
        "Bốn đoạn OA, OB, OC, OD trong hình chữ nhật có quan hệ gì?",
        "Từ hình chữ nhật ta rút ra tính chất gì cho tam giác vuông?",
        "Hình bình hành cần thêm điều kiện gì để trở thành hình chữ nhật?",
      ],
      applyQuiz: [
        { q: "Tam giác $ABC$ vuông tại $A$ có cạnh huyền $BC = 10\\text{ cm}$. Độ dài đường trung tuyến $AM$ ứng với cạnh huyền là:", o: ["$4\\text{ cm}$", "$5\\text{ cm}$", "$10\\text{ cm}$", "$2{,}5\\text{ cm}$"], k: 1, exp: "Trong tam giác vuông, đường trung tuyến ứng với cạnh huyền bằng nửa cạnh huyền: $AM = \\frac{10}{2} = 5\\text{ cm}$." },
        { q: "Hình bình hành $ABCD$ trở thành hình chữ nhật nếu có thêm điều kiện nào sau đây?", o: ["$AB = BC$", "$AC \\perp BD$", "$AC = BD$", "$\\widehat{A} = \\widehat{C}$"], k: 2, exp: "Hình bình hành có hai đường chéo bằng nhau (hoặc có 1 góc vuông) là hình chữ nhật." },
        { q: "Trong hình chữ nhật $ABCD$ (không phải hình vuông), hai đường chéo có tính chất:", o: ["Bằng nhau và vuông góc", "Bằng nhau và cắt nhau tại trung điểm mỗi đường", "Vuông góc và là phân giác các góc", "Chỉ cắt nhau tại trung điểm"], k: 1, exp: "Hình chữ nhật nói chung có 2 đường chéo bằng nhau và cắt nhau tại trung điểm mỗi đường (chưa chắc vuông góc)." },
      ],
    },
    {
      id: "t6", order: 6, title: "Hình thoi",
      vanHiele: 2, preset: "rhombus", defaultShow: { lengths: true, angles: true, diag: true, center: true, ticks: true, rels: true },
      objectives: [
        "Phát hiện và chứng minh hai đường chéo hình thoi vuông góc với nhau và là các đường phân giác của các góc.",
        "Phân biệt rõ tính chất đường chéo hình thoi với hình chữ nhật; nắm vững các dấu hiệu nhận biết hình thoi.",
      ],
      prerequisites: "Tính chất hình bình hành; tính chất tam giác cân (trung tuyến đồng thời là đường cao, phân giác).",
      situation: "Hoạ tiết gạch bông, cánh diều và chiếc kích nâng ô tô có dạng **hình thoi** (4 cạnh bằng nhau). Khi ta kéo giãn hoặc ép dẹt chiếc kích ô tô hình thoi, hai trục chéo $AC$ và $BD$ luôn tạo với nhau một góc đặc biệt nào?",
      productReq: "Ghi 3 cấu hình hình thoi (dẹt, vừa, gần vuông); kiểm tra góc tại $O$ và tính phân giác; chứng minh bằng tam giác cân $\\triangle ABD$.",
      stepGuides: {
        1: "Quan sát hình thoi $ABCD$ với 4 cạnh luôn bằng nhau.",
        2: "Kéo thả đỉnh để thay đổi độ nhọn của hình thoi (từ dẹt đến mở rộng) và ghi 3 lần đo.",
        3: "Chú ý góc $\\widehat{AOB}$ tại giao điểm hai đường chéo và so sánh $AC$ với $BD$.",
        4: "Đưa ra giả thuyết về hai đường chéo của hình thoi (quan hệ góc và vai trò chia đôi góc đỉnh).",
        5: "Kiểm chứng phản biện: hai đường chéo hình thoi có luôn bằng nhau không? 4 góc đỉnh có luôn bằng $90^\\circ$ không?",
        6: "Xét $\\triangle ABD$ cân tại $A$ (vì $AB=AD$) có $O$ là trung điểm $BD$: lập luận để suy ra $AO \\perp BD$ và $AO$ là phân giác $\\widehat{BAD}$.",
        7: "Khái quát hóa tính chất và 4 dấu hiệu nhận biết hình thoi.",
        8: "Hoàn thành 3 câu vận dụng bên dưới.",
      },
      quickPrompts: [
        "Góc giữa hai đường chéo hình thoi luôn bằng bao nhiêu độ?",
        "Vì sao đường chéo AC vuông góc với BD trong hình thoi?",
        "Hình bình hành cần thêm điều kiện nào để là hình thoi?",
      ],
      applyQuiz: [
        { q: "Trong hình thoi $ABCD$ có hai đường chéo cắt nhau tại $O$, khẳng định nào sau đây LUÔN ĐÚNG?", o: ["$AC = BD$", "$\\widehat{A} = 90^\\circ$", "$AC \\perp BD$ và $AC$ là phân giác $\\widehat{A}$", "$OA = OB$"], k: 2, exp: "Hai đường chéo của hình thoi vuông góc với nhau và là các đường phân giác của các góc của hình thoi." },
        { q: "Hình thoi $ABCD$ có hai đường chéo $AC = 6\\text{ cm}$, $BD = 8\\text{ cm}$. Độ dài cạnh hình thoi bằng:", o: ["$5\\text{ cm}$", "$7\\text{ cm}$", "$10\\text{ cm}$", "$4\\text{ cm}$"], k: 0, exp: "Vì $AC \\perp BD$ tại trung điểm $O$ nên $OA=3, OB=4$. Theo định lí Pythagore: $AB = \\sqrt{3^2+4^2} = 5\\text{ cm}$." },
        { q: "Hình bình hành $ABCD$ là hình thoi khi có thêm điều kiện:", o: ["$AC = BD$", "$\\widehat{A} = 90^\\circ$", "$AC \\perp BD$", "$\\widehat{A} + \\widehat{B} = 180^\\circ$"], k: 2, exp: "Hình bình hành có hai đường chéo vuông góc (hoặc hai cạnh kề bằng nhau, hoặc một đường chéo là phân giác một góc) là hình thoi." },
      ],
    },
    {
      id: "t7", order: 7, title: "Hình vuông",
      vanHiele: 2, preset: "square", defaultShow: { lengths: true, angles: true, diag: true, center: true, ticks: true, rels: true },
      objectives: [
        "Khám phá hình vuông vừa là hình chữ nhật vừa là hình thoi, hội tụ đầy đủ mọi tính chất về cạnh, góc, đường chéo.",
        "Hệ thống hóa 5 dấu hiệu nhận biết hình vuông từ hình chữ nhật và từ hình thoi.",
      ],
      prerequisites: "Tính chất và dấu hiệu nhận biết hình chữ nhật, hình thoi.",
      situation: "Viên gạch lát sàn chuẩn là một **hình vuông**: vừa có 4 góc vuông như hình chữ nhật, vừa có 4 cạnh bằng nhau như hình thoi. Nhờ sự kết hợp hoàn hảo này, hai đường chéo của hình vuông mang trọn vẹn những tính chất nào?",
      productReq: "Đo cạnh, góc, đường chéo hình vuông ở 3 kích thước/góc xoay; hệ thống 2 nhánh dấu hiệu nhận biết (từ hình chữ nhật và từ hình thoi).",
      stepGuides: {
        1: "Quan sát hình vuông $ABCD$ và liên hệ với hình chữ nhật + hình thoi em vừa khám phá.",
        2: "Kéo một đỉnh bất kỳ để phóng to, thu nhỏ và xoay hình vuông; ghi lại 3 cấu hình số đo.",
        3: "Kiểm tra cùng lúc: 4 cạnh, 4 góc, $AC$ với $BD$, $OA, OB, OC, OD$, góc tại $O$.",
        4: "Dự đoán đầy đủ các tính chất của hai đường chéo hình vuông và góc tạo bởi đường chéo với cạnh.",
        5: "Kiểm chứng khi xoay hình vuông nghiêng $45^\\circ$: các tính chất đó có phụ thuộc hướng đặt hình không?",
        6: "Giải thích vì sao không cần chứng minh dài dòng mà có thể suy trực tiếp tính chất hình vuông từ hình chữ nhật và hình thoi.",
        7: "Khái quát hóa bảng 5 dấu hiệu nhận biết hình vuông theo 2 nhánh (từ hình chữ nhật; từ hình thoi).",
        8: "Hoàn thành bài tập vận dụng bên dưới.",
      },
      quickPrompts: [
        "Hình vuông kế thừa những tính chất nào từ hình chữ nhật và hình thoi?",
        "Cần thêm điều kiện tối thiểu nào để một hình chữ nhật trở thành hình vuông?",
        "Cần thêm điều kiện tối thiểu nào để một hình thoi trở thành hình vuông?",
      ],
      applyQuiz: [
        { q: "Hình chữ nhật $ABCD$ trở thành hình vuông nếu có thêm điều kiện nào sau đây?", o: ["$AC = BD$", "$OA = OC$", "$AC \\perp BD$", "$\\widehat{A} = 90^\\circ$"], k: 2, exp: "Hình chữ nhật đã có $AC=BD$ và 4 góc vuông; chỉ cần thêm tính chất của hình thoi ($AC \\perp BD$ hoặc $AB=BC$ hoặc $AC$ là phân giác $\\widehat{A}$) sẽ thành hình vuông." },
        { q: "Hình thoi $ABCD$ trở thành hình vuông nếu có thêm điều kiện:", o: ["$AC \\perp BD$", "$AB = BC$", "$AC = BD$", "$OA = OC$"], k: 2, exp: "Hình thoi có hai đường chéo bằng nhau (hoặc có 1 góc vuông) là hình vuông." },
        { q: "Góc tạo bởi một cạnh và một đường chéo của hình vuông luôn bằng:", o: ["$30^\\circ$", "$45^\\circ$", "$60^\\circ$", "$90^\\circ$"], k: 1, exp: "Đường chéo hình vuông là tia phân giác của góc vuông $90^\\circ$, nên tạo với cạnh góc $45^\\circ$." },
      ],
    },
    {
      id: "t8", order: 8, title: "Mối quan hệ giữa các loại tứ giác",
      vanHiele: 3, preset: "parallelogram", defaultShow: { lengths: true, angles: true, diag: true, center: true, ticks: true, rels: true },
      objectives: [
        "Đạt tư duy Van Hiele mức 3: hiểu quan hệ bao hàm (tập hợp con) giữa Tứ giác → Hình thang → Hình thang cân / Hình bình hành → Hình chữ nhật & Hình thoi → Hình vuông.",
        "Phân biệt mệnh đề đúng với mệnh đề đảo sai; biết dùng Geometry Lab tạo phản ví dụ để bác bỏ mệnh đề sai.",
      ],
      prerequisites: "Định nghĩa và tính chất đầy đủ của 7 loại tứ giác (Chủ đề 1–7).",
      situation: "Trong lớp tranh luận 2 câu nói:\n• Bạn An nói: *“Mọi hình vuông đều là hình chữ nhật, và mọi hình chữ nhật đều là hình thang cân.”*\n• Bạn Bình nói: *“Hình thoi có hai đường chéo vuông góc, nên mọi tứ giác có hai đường chéo vuông góc đều là hình thoi.”*\nAi đúng, ai sai? Hãy dùng Geometry Lab để kiểm chứng và lập luận!",
      productReq: "Chuyển đổi giữa các mẫu hình trên Geometry Lab, chỉ ra phản ví dụ bác bỏ mệnh đề sai và lập sơ đồ bao hàm đầy đủ các loại tứ giác.",
      stepGuides: {
        1: "Đọc kỹ hai phát biểu của bạn An và bạn Bình trong tình huống khởi động.",
        2: "Chuyển đổi liên tiếp giữa các mẫu (Tứ giác → Hình thang → Hình thang cân → Hình bình hành → Hình chữ nhật → Hình thoi → Hình vuông) trên Geometry Lab.",
        3: "Ghi nhận: tính chất nào của hình cha luôn được bảo toàn ở hình con?",
        4: "Đưa ra giả thuyết của em: bạn An đúng hay sai? Bạn Bình đúng hay sai?",
        5: "Kiểm chứng câu của bạn Bình: dùng mẫu **Tứ giác** tự do, kéo sao cho $AC \\perp BD$ nhưng $AB \\neq BC$ — em vừa tạo ra một **phản ví dụ** bác bỏ câu của Bình!",
        6: "Giải thích chặt chẽ bằng định nghĩa vì sao mọi hình vuông là hình chữ nhật, mọi hình chữ nhật là hình thang cân, nhưng chiều ngược lại sai.",
        7: "Viết sơ đồ phân cấp bao hàm từ Tứ giác tổng quát đến Hình vuông kèm điều kiện bổ sung ở mỗi bước.",
        8: "Hoàn thành 3 câu suy luận Van Hiele mức 3 bên dưới.",
      },
      quickPrompts: [
        "Mọi hình chữ nhật có phải là hình thang cân không? Vì sao?",
        "Làm sao dùng phản ví dụ để bác bỏ một mệnh đề hình học sai?",
        "Sơ đồ bao hàm từ Tứ giác đến Hình vuông đi theo những nhánh nào?",
      ],
      applyQuiz: [
        { q: "Khẳng định nào sau đây ĐÚNG về quan hệ bao hàm?", o: ["Mọi hình bình hành đều là hình thang cân", "Mọi hình chữ nhật đều là hình thang cân", "Mọi hình thoi đều là hình chữ nhật", "Mọi hình thang đều là hình bình hành"], k: 1, exp: "Hình chữ nhật có hai cạnh đối song song (là hình thang) và hai góc kề một đáy đều bằng $90^\\circ$ (bằng nhau), nên mọi hình chữ nhật đều là hình thang cân!" },
        { q: "Để bác bỏ mệnh đề *“Tứ giác có hai đường chéo bằng nhau là hình chữ nhật”*, ta có thể lấy phản ví dụ nào?", o: ["Hình vuông", "Hình thang cân (không có góc vuông)", "Hình bình hành có góc $60^\\circ$", "Hình thoi có góc $60^\\circ$"], k: 1, exp: "Hình thang cân (không vuông) có hai đường chéo bằng nhau nhưng không phải hình chữ nhật." },
        { q: "Tập hợp các **hình vuông** chính là phần giao của hai tập hợp nào sau đây?", o: ["Hình thang và Hình bình hành", "Hình thang cân và Hình bình hành", "Hình chữ nhật và Hình thoi", "Hình thang vuông và Hình bình hành"], k: 2, exp: "Hình vuông vừa là hình chữ nhật (4 góc vuông) vừa là hình thoi (4 cạnh bằng nhau)." },
      ],
    },
    {
      id: "t9", order: 9, title: "Luyện tập tổng hợp và vận dụng",
      vanHiele: 3, preset: "parallelogram", defaultShow: { lengths: true, angles: true, diag: true, center: true, ticks: true, rels: true },
      objectives: [
        "Vận dụng linh hoạt các tính chất và dấu hiệu nhận biết tứ giác để giải bài toán thực tế và bài toán chứng minh nhiều bước.",
        "Biết chuyển đổi bài toán thực tế thành mô hình hình học và kiểm tra tính đủ của giả thiết.",
      ],
      prerequisites: "Toàn bộ kiến thức Chương III – Tứ giác (Toán 8).",
      situation: "Một bác thợ mộc đóng xong khung cửa gỗ $ABCD$ đã đo kiểm tra thấy hai cạnh đối bằng nhau ($AB=CD$, $AD=BC$). Chỉ bằng một chiếc thước dây (không có thước đo góc hay ê-ke), làm sao bác chắc chắn 4 góc của khung cửa đều vuông $90^\\circ$?",
      productReq: "Mô phỏng khung cửa trên Geometry Lab bằng Hình bình hành, kéo sao cho $AC=BD$, ghi nhận góc, và trình bày lập luận 2 bước giải thích cho bác thợ mộc.",
      stepGuides: {
        1: "Đọc bài toán khung cửa của bác thợ mộc và xác định các dữ kiện thực tế đã có ($AB=CD$, $AD=BC$).",
        2: "Trên mẫu **Hình bình hành** (đã có $AB=CD, AD=BC$), kéo thả đỉnh sao cho độ dài hai đường chéo $AC$ và $BD$ xấp xỉ bằng nhau.",
        3: "Quan sát sự thay đổi của 4 góc $\\widehat{A}, \\widehat{B}, \\widehat{C}, \\widehat{D}$ khi $AC$ tiến dần tới bằng $BD$.",
        4: "Nêu giả thuyết: bác thợ mộc chỉ cần đo thêm điều kiện gì để khẳng định khung cửa là hình chữ nhật?",
        5: "Kiểm chứng câu hỏi nâng cao: nếu bác thợ mộc QUÊN đo $AB=CD, AD=BC$ mà chỉ đo $AC=BD$ thì khung cửa có chắc vuông không? Thử chuyển sang mẫu **Hình thang cân** để thấy!",
        6: "Trình bày chuỗi suy luận 2 bước rõ ràng: (1) $AB=CD, AD=BC \\Rightarrow$ hình bình hành; (2) thêm $AC=BD \\Rightarrow$ hình chữ nhật $\\Rightarrow 4$ góc vuông.",
        7: "Hệ thống hóa chiến lược chọn dấu hiệu nhận biết nhanh khi gặp bài toán chứng minh tứ giác đặc biệt.",
        8: "Hoàn thành 4 câu tổng hợp cuối chương và làm **Bài kiểm tra sau học tập (Post-test)**.",
      },
      quickPrompts: [
        "Vì sao bác thợ mộc cần đo cả cạnh đối bằng nhau lẫn hai đường chéo bằng nhau?",
        "Nếu chỉ đo hai đường chéo bằng nhau thì có thể rơi vào hình nào?",
        "Gợi ý cách trình bày bài toán khung cửa thành 2 bước chứng minh?",
      ],
      applyQuiz: [
        { q: "Bác thợ mộc đã đóng khung $ABCD$ có $AB=CD$ và $AD=BC$. Để chắc chắn khung là hình chữ nhật bằng thước dây, bác cần đo thêm:", o: ["$AB = AD$", "$AC = BD$", "$AB + BC = CD + DA$", "Đo chu vi khung"], k: 1, exp: "$AB=CD, AD=BC \\Rightarrow ABCD$ là hình bình hành; thêm $AC=BD \\Rightarrow$ hình chữ nhật." },
        { q: "Một sân cầu lông hình tứ giác có hai đường chéo bằng nhau và cắt nhau tại trung điểm của mỗi đường. Sân đó chắc chắn có dạng:", o: ["Hình thoi", "Hình chữ nhật", "Hình vuông", "Chỉ là hình thang cân"], k: 1, exp: "Hai đường chéo cắt nhau tại trung điểm mỗi đường $\\Rightarrow$ hình bình hành; thêm hai đường chéo bằng nhau $\\Rightarrow$ hình chữ nhật." },
        { q: "Cho hình bình hành $ABCD$. Gọi $M, N$ là trung điểm $AB, CD$. Tứ giác $AMCN$ luôn là hình gì?", o: ["Hình thang cân", "Hình chữ nhật", "Hình bình hành", "Hình thoi"], k: 2, exp: "$AM \\parallel CN$ và $AM = \\frac{1}{2}AB = \\frac{1}{2}CD = CN \\Rightarrow AMCN$ là hình bình hành." },
        { q: "Khung cửa hình bình hành $ABCD$ có $AB = BC$ và $AC = BD$. Khung cửa đó là:", o: ["Chỉ là hình thoi", "Chỉ là hình chữ nhật", "Hình vuông", "Hình thang vuông"], k: 2, exp: "Hình bình hành có $AB=BC$ là hình thoi; hình thoi có $AC=BD$ là hình vuông." },
      ],
    },
  ];

  // Đề kiểm tra trước (Pre-test) & sau học tập (Post-test) đồng cấu trúc 3 mức Van Hiele (phục vụ nghiên cứu)
  var PRETEST = [
    { id: "p1", vh: 1, q: "Tứ giác $ABCD$ có $\\widehat{A}=80^\\circ, \\widehat{B}=100^\\circ, \\widehat{C}=75^\\circ$. Số đo góc $\\widehat{D}$ là:", o: ["$95^\\circ$", "$105^\\circ$", "$115^\\circ$", "$85^\\circ$"], k: 1 },
    { id: "p2", vh: 1, q: "Hình thang là tứ giác có:", o: ["Hai cạnh đối bằng nhau", "Hai cạnh đối song song", "Bốn góc bằng nhau", "Hai đường chéo vuông góc"], k: 1 },
    { id: "p3", vh: 2, q: "Tính chất nào sau đây LUÔN ĐÚNG với mọi hình bình hành?", o: ["Hai đường chéo bằng nhau", "Hai đường chéo vuông góc", "Hai đường chéo cắt nhau tại trung điểm mỗi đường", "Bốn cạnh bằng nhau"], k: 2 },
    { id: "p4", vh: 2, q: "Trong hình thoi $ABCD$, hai đường chéo $AC$ và $BD$ có quan hệ:", o: ["Bằng nhau", "Vuông góc với nhau tại trung điểm mỗi đường", "Song song với nhau", "Chỉ bằng nhau khi $\\widehat{A}=60^\\circ$"], k: 1 },
    { id: "p5", vh: 2, q: "Khẳng định nào sau đây là dấu hiệu nhận biết ĐÚNG của hình thang cân?", o: ["Hình thang có hai cạnh bên bằng nhau", "Hình thang có hai đường chéo bằng nhau", "Tứ giác có hai cạnh đối bằng nhau", "Tứ giác có hai đường chéo bằng nhau"], k: 1 },
    { id: "p6", vh: 3, q: "Khẳng định nào sau đây ĐÚNG về mối quan hệ giữa các loại tứ giác?", o: ["Mọi hình chữ nhật là hình vuông", "Mọi hình bình hành là hình thoi", "Mọi hình vuông vừa là hình chữ nhật vừa là hình thoi", "Mọi hình thang cân là hình bình hành"], k: 2 },
    { id: "p7", vh: 3, q: "Hình chữ nhật $ABCD$ trở thành hình vuông khi có thêm điều kiện nào?", o: ["$AC = BD$", "$OA = OC$", "$AC \\perp BD$", "$AB \\parallel CD$"], k: 2 },
    { id: "p8", vh: 3, q: "Một tứ giác có hai đường chéo bằng nhau và cắt nhau tại trung điểm mỗi đường là:", o: ["Hình chữ nhật", "Hình thoi", "Hình thang cân không vuông", "Chưa đủ để kết luận"], k: 0 },
  ];

  var POSTTEST = [
    { id: "q1", vh: 1, q: "Tứ giác $MNPQ$ có $\\widehat{M}=65^\\circ, \\widehat{N}=115^\\circ, \\widehat{P}=90^\\circ$. Số đo góc $\\widehat{Q}$ là:", o: ["$80^\\circ$", "$90^\\circ$", "$100^\\circ$", "$110^\\circ$"], k: 1 },
    { id: "q2", vh: 1, q: "Trong hình thang $ABCD$ ($AB \\parallel CD$), hai góc kề một cạnh bên có tổng luôn bằng:", o: ["$90^\\circ$", "$180^\\circ$", "$270^\\circ$", "$360^\\circ$"], k: 1 },
    { id: "q3", vh: 2, q: "Cho hình bình hành $ABCD$ có $\\widehat{A}=70^\\circ$, giao điểm hai đường chéo là $O$. Khẳng định nào ĐÚNG?", o: ["$AC = BD$", "$\\widehat{B} = 70^\\circ$", "$OA = OC$ và $\\widehat{C} = 70^\\circ$", "$AC \\perp BD$"], k: 2 },
    { id: "q4", vh: 2, q: "Hình thoi $ABCD$ có $AC = 12\\text{ cm}, BD = 16\\text{ cm}$. Độ dài cạnh $AB$ bằng:", o: ["$10\\text{ cm}$", "$14\\text{ cm}$", "$20\\text{ cm}$", "$8\\text{ cm}$"], k: 0 },
    { id: "q5", vh: 2, q: "Vì sao mệnh đề *“Hình thang có hai cạnh bên bằng nhau là hình thang cân”* là SAI?", o: ["Vì hình thang cân không có hai cạnh bên bằng nhau", "Vì tồn tại phản ví dụ là hình bình hành (không có góc vuông)", "Vì hình thang không có hai đáy song song", "Vì hai đường chéo không bằng nhau"], k: 1 },
    { id: "q6", vh: 3, q: "Mệnh đề nào sau đây ĐÚNG về quan hệ bao hàm?", o: ["Mọi hình bình hành đều là hình chữ nhật", "Mọi hình chữ nhật đều là hình thang cân", "Mọi tứ giác có 2 đường chéo vuông góc đều là hình thoi", "Mọi hình thoi đều là hình vuông"], k: 1 },
    { id: "q7", vh: 3, q: "Hình thoi $ABCD$ trở thành hình vuông khi có thêm điều kiện tối thiểu nào?", o: ["$AB = CD$", "$AC \\perp BD$", "$AC = BD$", "$OA = OC$"], k: 2 },
    { id: "q8", vh: 3, q: "Bác thợ mộc đã đóng khung $ABCD$ có $AB=CD, AD=BC$. Để chắc chắn khung vuông góc bằng thước dây, bác cần đo thêm:", o: ["$AB = AD$", "$AC = BD$", "$\\widehat{A} + \\widehat{C} = 180^\\circ$", "$AB \\parallel CD$"], k: 1 },
  ];

  global.KHGeoLabData = {
    BRUNER_STEPS: BRUNER_STEPS,
    VAN_HIELE: VAN_HIELE,
    SCAFFOLD_MODES: SCAFFOLD_MODES,
    RUBRIC: RUBRIC,
    TOPICS: TOPICS,
    PRETEST: PRETEST,
    POSTTEST: POSTTEST,
  };
})(window);
