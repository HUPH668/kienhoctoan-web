/* Dữ liệu hoạt động tương tác sinh động cho 9 bài Chương III: Tứ giác (Toán 8)
   - Bước 3 (obsCards): Thẻ quan sát chạm-chọn (có thẻ đúng & thẻ bẫy để học sinh tự đối chiếu số đo trên hình)
   - Bước 4 (hypBlocks): Mảnh ghép xây dựng giả thuyết bằng 1 chạm
   - Bước 6 (proofSteps): Thẻ sắp xếp thứ tự các bước chứng minh toán học
   - Bước 7 (cloze): Điền từ khoá chốt định lí / tính chất cốt lõi */
(function (global) {
  "use strict";

  const ACTIVITIES = {
    t1: {
      obsCards: [
        { id: "o1", text: "Tổng số đo 4 góc luôn bằng $360^\\circ$", ok: true },
        { id: "o2", text: "Khi kéo đỉnh, số đo từng góc thay đổi nhưng tổng $\\widehat{A}+\\widehat{B}+\\widehat{C}+\\widehat{D}$ không đổi", ok: true },
        { id: "o3", text: "Bốn cạnh của tứ giác bất kì luôn bằng nhau", ok: false, hint: "Em nhìn lại số đo AB, BC, CD, DA trên hình bên trái xem chúng có bằng nhau không nhé!" },
        { id: "o4", text: "Đường chéo $AC$ chia tứ giác lồi thành hai tam giác $\\triangle ABC$ và $\\triangle ADC$", ok: true },
        { id: "o5", text: "Bốn góc của mọi tứ giác đều bằng $90^\\circ$", ok: false, hint: "Thử kéo một đỉnh bất kì — các góc có luôn bằng 90° không em?" },
      ],
      hypBlocks: [
        "Trong mọi tứ giác lồi $ABCD$,",
        "tổng bốn góc trong luôn bằng $360^\\circ$",
        "($\\widehat{A}+\\widehat{B}+\\widehat{C}+\\widehat{D}=360^\\circ$)",
        "không phụ thuộc vào độ dài các cạnh",
        "vì tứ giác được ghép từ hai tam giác.",
      ],
      proofSteps: [
        "Vẽ đường chéo $AC$ chia tứ giác lồi $ABCD$ thành hai tam giác $\\triangle ABC$ và $\\triangle ADC$.",
        "Áp dụng định lí tổng ba góc trong tam giác cho $\\triangle ABC$: $\\widehat{BAC}+\\widehat{B}+\\widehat{BCA}=180^\\circ$.",
        "Tương tự cho $\\triangle ADC$: $\\widehat{DAC}+\\widehat{D}+\\widehat{DCA}=180^\\circ$.",
        "Cộng vế với vế hai đẳng thức, suy ra $\\widehat{A}+\\widehat{B}+\\widehat{C}+\\widehat{D}=360^\\circ$.",
      ],
      cloze: {
        tpl: "Tổng các góc của một tứ giác luôn bằng {0}. Khi nối một đường chéo, tứ giác lồi được chia thành {1} có tổng góc mỗi hình là {2}.",
        answers: ["360°", "hai tam giác", "180°"],
        bank: ["360°", "180°", "hai tam giác", "90°", "bốn tam giác"],
      },
    },
    t2: {
      obsCards: [
        { id: "o1", text: "Hai cạnh đáy luôn song song ($AB \\parallel CD$)", ok: true },
        { id: "o2", text: "Hai góc kề cạnh bên $AD$ luôn có tổng $\\widehat{A} + \\widehat{D} = 180^\\circ$", ok: true },
        { id: "o3", text: "Hai góc kề cạnh bên $BC$ luôn có tổng $\\widehat{B} + \\widehat{C} = 180^\\circ$", ok: true },
        { id: "o4", text: "Hai cạnh bên $AD$ và $BC$ của mọi hình thang luôn bằng nhau", ok: false, hint: "Thử kéo đỉnh A sang trái/phải rồi so sánh độ dài AD và BC trên hình nhé!" },
      ],
      hypBlocks: [
        "Trong hình thang $ABCD$ ($AB \\parallel CD$),",
        "hai góc kề một cạnh bên bù nhau",
        "tức là $\\widehat{A}+\\widehat{D}=180^\\circ$",
        "và $\\widehat{B}+\\widehat{C}=180^\\circ$",
        "do chúng ở vị trí trong cùng phía.",
      ],
      proofSteps: [
        "Theo định nghĩa hình thang, hai đáy song song: $AB \\parallel CD$.",
        "Xét cát tuyến $AD$ cắt hai đường thẳng song song $AB$ và $CD$.",
        "Hai góc $\\widehat{A}$ và $\\widehat{D}$ là hai góc trong cùng phía.",
        "Suy ra $\\widehat{A} + \\widehat{D} = 180^\\circ$ (tương tự $\\widehat{B} + \\widehat{C} = 180^\\circ$).",
      ],
      cloze: {
        tpl: "Hình thang là tứ giác có {0}. Trong hình thang, hai góc kề một cạnh bên có tổng bằng {1} vì là hai góc {2}.",
        answers: ["hai cạnh đối song song", "180°", "trong cùng phía"],
        bank: ["hai cạnh đối song song", "180°", "trong cùng phía", "360°", "đối đỉnh"],
      },
    },
    t3: {
      obsCards: [
        { id: "o1", text: "Hai cạnh bên luôn bằng nhau ($AD = BC$)", ok: true },
        { id: "o2", text: "Hai đường chéo luôn bằng nhau ($AC = BD$)", ok: true },
        { id: "o3", text: "Hai góc kề đáy dưới bằng nhau ($\\widehat{D} = \\widehat{C}$) và hai góc đáy trên bằng nhau ($\\widehat{A} = \\widehat{B}$)", ok: true },
        { id: "o4", text: "Hai đường chéo của mọi hình thang cân luôn vuông góc với nhau", ok: false, hint: "Em nhìn góc ∠O tại giao điểm hai đường chéo xem có luôn bằng 90° không nhé!" },
      ],
      hypBlocks: [
        "Trong hình thang cân $ABCD$ ($AB \\parallel CD$),",
        "hai cạnh bên bằng nhau ($AD = BC$)",
        "và hai đường chéo bằng nhau ($AC = BD$)",
        "cùng hai cặp góc kề mỗi đáy bằng nhau.",
      ],
      proofSteps: [
        "Hình thang cân $ABCD$ ($AB \\parallel CD$) có $\\widehat{D} = \\widehat{C}$ và $AD = BC$.",
        "Xét hai tam giác $\\triangle ADC$ và $\\triangle BCD$.",
        "Ta có $AD = BC$, $\\widehat{ADC} = \\widehat{BCD}$ và cạnh đáy $CD$ chung.",
        "Suy ra $\\triangle ADC = \\triangle BCD$ (c.g.c), do đó hai đường chéo $AC = BD$.",
      ],
      cloze: {
        tpl: "Hình thang cân là hình thang có {0}. Trong hình thang cân, hai cạnh bên {1} và hai đường chéo {2}.",
        answers: ["hai góc kề một đáy bằng nhau", "bằng nhau", "bằng nhau"],
        bank: ["hai góc kề một đáy bằng nhau", "bằng nhau", "vuông góc", "song song"],
      },
    },
    t4: {
      obsCards: [
        { id: "o1", text: "Các cạnh đối luôn bằng nhau ($AB = CD$, $AD = BC$)", ok: true },
        { id: "o2", text: "Các góc đối luôn bằng nhau ($\\widehat{A} = \\widehat{C}$, $\\widehat{B} = \\widehat{D}$)", ok: true },
        { id: "o3", text: "Hai đường chéo cắt nhau tại trung điểm mỗi đường ($OA = OC$, $OB = OD$)", ok: true },
        { id: "o4", text: "Hai đường chéo luôn có độ dài bằng nhau ($AC = BD$)", ok: false, hint: "Khoan đã! Em thử kéo nghiêng hình bình hành rồi so sánh lại AC và BD trên hình bên trái xem!" },
        { id: "o5", text: "Hai đường chéo luôn vuông góc ($\\angle O = 90^\\circ$)", ok: false, hint: "Em nhìn lại số đo ∠O trên hình khi kéo nghiêng nhé — nó có luôn là 90° không?" },
      ],
      hypBlocks: [
        "Trong hình bình hành $ABCD$,",
        "các cạnh đối bằng nhau ($AB = CD, AD = BC$),",
        "các góc đối bằng nhau ($\\widehat{A} = \\widehat{C}, \\widehat{B} = \\widehat{D}$),",
        "và hai đường chéo cắt nhau tại trung điểm của mỗi đường ($OA = OC, OB = OD$).",
      ],
      proofSteps: [
        "Nối đường chéo $BD$, tạo thành hai tam giác $\\triangle ABD$ và $\\triangle CDB$.",
        "Vì $AB \\parallel CD$ nên $\\widehat{ABD} = \\widehat{CDB}$ (hai góc so le trong).",
        "Vì $AD \\parallel BC$ nên $\\widehat{ADB} = \\widehat{CBD}$ (so le trong) và có cạnh $BD$ chung.",
        "Suy ra $\\triangle ABD = \\triangle CDB$ (g.c.g) $\\Rightarrow AB = CD$, $AD = BC$ và $\\widehat{A} = \\widehat{C}$.",
      ],
      cloze: {
        tpl: "Trong hình bình hành: các cạnh đối {0}, các góc đối {1}, và hai đường chéo cắt nhau tại {2} của mỗi đường.",
        answers: ["bằng nhau", "bằng nhau", "trung điểm"],
        bank: ["bằng nhau", "trung điểm", "góc vuông", "đường phân giác"],
      },
    },
    t5: {
      obsCards: [
        { id: "o1", text: "Cả bốn góc đều là góc vuông ($\\widehat{A}=\\widehat{B}=\\widehat{C}=\\widehat{D}=90^\\circ$)", ok: true },
        { id: "o2", text: "Hai đường chéo luôn bằng nhau ($AC = BD$)", ok: true },
        { id: "o3", text: "Tâm $O$ cách đều cả bốn đỉnh ($OA = OB = OC = OD$)", ok: true },
        { id: "o4", text: "Hai đường chéo của mọi hình chữ nhật luôn vuông góc với nhau", ok: false, hint: "Em kéo hình chữ nhật cho dài ra (chiều dài > chiều rộng) rồi xem góc ∠O có còn 90° không nhé!" },
      ],
      hypBlocks: [
        "Trong hình chữ nhật $ABCD$,",
        "bốn góc đều bằng $90^\\circ$,",
        "hai đường chéo bằng nhau ($AC = BD$)",
        "và cắt nhau tại trung điểm mỗi đường ($OA = OB = OC = OD$).",
      ],
      proofSteps: [
        "Hình chữ nhật $ABCD$ cũng là hình bình hành có $\\widehat{A} = \\widehat{D} = 90^\\circ$ và $AB = CD$.",
        "Xét hai tam giác vuông $\\triangle DAB$ và $\\triangle ADC$.",
        "Ta có $AB = DC$, $\\widehat{DAB} = \\widehat{ADC} = 90^\\circ$ và cạnh $AD$ chung.",
        "Suy ra $\\triangle DAB = \\triangle ADC$ (c.g.c) $\\Rightarrow BD = AC$ (hai đường chéo bằng nhau).",
      ],
      cloze: {
        tpl: "Hình chữ nhật là tứ giác có {0}. Hai đường chéo của hình chữ nhật {1} và cắt nhau tại {2} của mỗi đường.",
        answers: ["bốn góc vuông", "bằng nhau", "trung điểm"],
        bank: ["bốn góc vuông", "bằng nhau", "trung điểm", "vuông góc"],
      },
    },
    t6: {
      obsCards: [
        { id: "o1", text: "Bốn cạnh luôn bằng nhau ($AB = BC = CD = DA$)", ok: true },
        { id: "o2", text: "Hai đường chéo luôn vuông góc với nhau ($AC \\perp BD$, $\\angle O = 90^\\circ$)", ok: true },
        { id: "o3", text: "Hai đường chéo cắt nhau tại trung điểm mỗi đường ($OA = OC$, $OB = OD$)", ok: true },
        { id: "o4", text: "Hai đường chéo của mọi hình thoi luôn bằng nhau ($AC = BD$)", ok: false, hint: "Em kéo hình thoi dẹt xuống hoặc cao lên rồi so sánh lại AC và BD trên hình nhé!" },
      ],
      hypBlocks: [
        "Trong hình thoi $ABCD$,",
        "bốn cạnh bằng nhau ($AB = BC = CD = DA$),",
        "hai đường chéo vuông góc với nhau ($AC \\perp BD$)",
        "và mỗi đường chéo là đường phân giác của các góc ở đỉnh.",
      ],
      proofSteps: [
        "Hình thoi $ABCD$ là hình bình hành nên giao điểm $O$ là trung điểm của $BD$ ($OB = OD$).",
        "Xét tam giác $\\triangle ABD$: vì $AB = AD$ nên $\\triangle ABD$ cân tại đỉnh $A$.",
        "Đoạn $AO$ là đường trung tuyến ứng với cạnh đáy $BD$ của tam giác cân $\\triangle ABD$.",
        "Suy ra $AO$ đồng thời là đường cao và đường phân giác $\\Rightarrow AC \\perp BD$ và $AC$ phân giác $\\widehat{A}$.",
      ],
      cloze: {
        tpl: "Hình thoi là tứ giác có {0}. Trong hình thoi, hai đường chéo {1} với nhau và là {2} của các góc của hình thoi.",
        answers: ["bốn cạnh bằng nhau", "vuông góc", "đường phân giác"],
        bank: ["bốn cạnh bằng nhau", "vuông góc", "đường phân giác", "bằng nhau"],
      },
    },
    t7: {
      obsCards: [
        { id: "o1", text: "Bốn cạnh bằng nhau và bốn góc đều vuông $90^\\circ$", ok: true },
        { id: "o2", text: "Hai đường chéo vừa bằng nhau ($AC = BD$) vừa vuông góc ($AC \\perp BD$)", ok: true },
        { id: "o3", text: "Giao điểm $O$ cách đều 4 đỉnh ($OA = OB = OC = OD$)", ok: true },
        { id: "o4", text: "Hình vuông hội tụ đầy đủ tính chất của Hình chữ nhật và Hình thoi", ok: true },
      ],
      hypBlocks: [
        "Hình vuông $ABCD$ vừa là hình chữ nhật vừa là hình thoi,",
        "nên có bốn cạnh bằng nhau, bốn góc vuông $90^\\circ$,",
        "hai đường chéo bằng nhau ($AC = BD$), vuông góc ($AC \\perp BD$)",
        "và tạo với các cạnh góc $45^\\circ$.",
      ],
      proofSteps: [
        "Hình vuông có bốn góc vuông nên trước hết là một Hình chữ nhật ($\\Rightarrow AC = BD$ và $OA=OB=OC=OD$).",
        "Hình vuông có bốn cạnh bằng nhau nên đồng thời là một Hình thoi ($\\Rightarrow AC \\perp BD$ và là phân giác).",
        "Vì $AC$ là đường phân giác góc vuông $\\widehat{A} = 90^\\circ$ nên chia thành hai góc $45^\\circ$.",
        "Vậy hình vuông mang trọn vẹn mọi tính chất của cả hình chữ nhật lẫn hình thoi.",
      ],
      cloze: {
        tpl: "Hình vuông là tứ giác có {0} và {1}. Hai đường chéo hình vuông bằng nhau, {2} và cắt nhau tại trung điểm mỗi đường.",
        answers: ["bốn góc vuông", "bốn cạnh bằng nhau", "vuông góc"],
        bank: ["bốn góc vuông", "bốn cạnh bằng nhau", "vuông góc", "song song"],
      },
    },
    t8: {
      obsCards: [
        { id: "o1", text: "Mọi hình chữ nhật và mọi hình thoi đều là hình bình hành", ok: true },
        { id: "o2", text: "Mọi hình vuông đều vừa là hình chữ nhật, vừa là hình thoi", ok: true },
        { id: "o3", text: "Mọi hình chữ nhật đều là hình vuông", ok: false, hint: "Thử nghĩ đến chiếc bảng đen hoặc tờ giấy A4 — nó là hình chữ nhật nhưng có phải hình vuông không?" },
        { id: "o4", text: "Thêm điều kiện ràng buộc sẽ thu hẹp tập hợp hình thành lớp hình đặc biệt hơn", ok: true },
      ],
      hypBlocks: [
        "Quan hệ bao hàm giữa các tứ giác:",
        "Hình vuông $\\subset$ Hình chữ nhật $\\subset$ Hình bình hành $\\subset$ Hình thang $\\subset$ Tứ giác,",
        "và Hình vuông chính là phần giao của tập Hình chữ nhật và tập Hình thoi.",
      ],
      proofSteps: [
        "Tứ giác thêm 1 cặp cạnh đối song song trở thành Hình thang; thêm 2 cặp song song trở thành Hình bình hành.",
        "Hình bình hành thêm 1 góc vuông trở thành Hình chữ nhật; thêm 2 cạnh kề bằng nhau trở thành Hình thoi.",
        "Hình chữ nhật thêm 2 cạnh kề bằng nhau (hoặc Hình thoi thêm 1 góc vuông) trở thành Hình vuông.",
        "Do đó chiều suy luận 'Hình vuông ⇒ Hình chữ nhật' đúng, còn chiều ngược lại sai.",
      ],
      cloze: {
        tpl: "Hình vuông là giao của tập {0} và tập {1}. Mọi hình bình hành đều là {2}, nhưng không phải hình thang nào cũng là hình bình hành.",
        answers: ["Hình chữ nhật", "Hình thoi", "Hình thang"],
        bank: ["Hình chữ nhật", "Hình thoi", "Hình thang", "Tứ giác lõm"],
      },
    },
    t9: {
      obsCards: [
        { id: "o1", text: "Để nhận diện nhanh một tứ giác đặc biệt, cần kiểm tra cả cạnh, góc và đường chéo", ok: true },
        { id: "o2", text: "Kết quả đo trên hình giúp dự đoán nhanh, còn chứng minh dựa vào dấu hiệu nhận biết mới khẳng định chắc chắn", ok: true },
        { id: "o3", text: "Chỉ cần nhìn hình vẽ thấy giống hình vuông là đủ kết luận ngay không cần kiểm tra điều kiện", ok: false, hint: "Trong toán học, mắt nhìn trực quan có thể bị đánh lừa khi góc là 89°! Ta luôn cần dấu hiệu nhận biết chặt chẽ." },
        { id: "o4", text: "Tứ giác có hai đường chéo cắt nhau tại trung điểm mỗi đường là hình bình hành", ok: true },
      ],
      hypBlocks: [
        "Để chứng minh một tứ giác là hình đặc biệt,",
        "ta đi từ dấu hiệu nhận biết hình bình hành,",
        "rồi bổ sung thêm điều kiện về góc vuông hoặc cạnh/đường chéo",
        "để suy ra hình chữ nhật, hình thoi hoặc hình vuông.",
      ],
      proofSteps: [
        "Bước 1: Đọc kĩ giả thiết về cạnh song song, cạnh bằng nhau, góc vuông hoặc trung điểm đường chéo.",
        "Bước 2: Chứng minh tứ giác là hình bình hành (nếu cần) bằng 1 trong 5 dấu hiệu nhận biết.",
        "Bước 3: Bổ sung thêm 1 điều kiện đặc trưng (1 góc vuông / 2 đường chéo bằng nhau / vuông góc).",
        "Bước 4: Kết luận chính xác loại tứ giác và vận dụng tính chất của nó để tính độ dài hoặc số đo góc.",
      ],
      cloze: {
        tpl: "Để giải bài toán tổng hợp chương Tứ giác, ta kết hợp quan sát thực nghiệm để {0} và dùng {1} để {2} chặt chẽ.",
        answers: ["dự đoán", "dấu hiệu nhận biết", "chứng minh"],
        bank: ["dự đoán", "dấu hiệu nhận biết", "chứng minh", "đoán mò"],
      },
    },
  };

  global.KHGeoLabActivities = ACTIVITIES;
})(window);
