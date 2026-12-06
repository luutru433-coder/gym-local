import { compose, gear, mistake, t, type Family } from "./compose";
import { ace, nsca } from "./references";

const pull: Family["motion"] = { position: "stand", joint: "elbow", start: [4, 12], end: [-103, 7], error: [31, -15] };
const pulldown: Family["motion"] = { ...pull, position: "sit", start: [74, 89], end: [-48, 124], error: [-96, 153] };
const rowSetup = t("Giữ thân ổn định, bắt đầu với tay vươn thoải mái và không nhún vai.");
const rowEffort = t("Dẫn khuỷu về phía sườn; dừng trước khi vai hoặc thân phải bù.");
const rowReturn = t("Duỗi tay chậm, để bả vai trượt tự nhiên mà không gập lưng.");
const rowMistakes: Family["mistakes"] = [mistake("Kéo bằng tay và nhún vai", "Dẫn khuỷu về sau, giữ vai không nhô lên."), mistake("Giật lưng để kéo", "Giữ thân yên và giảm tải đến khi kéo mượt.")];
const verticalSetup = t("Bắt đầu với tay vươn trên đầu và thân vẫn ổn định.");
const verticalEffort = t("Kéo khuỷu xuống về hai bên người, không ngửa cổ để tìm tay cầm.");
const verticalReturn = t("Duỗi tay từ từ, không để vai bị giật lên.");
const verticalMistakes: Family["mistakes"] = [mistake("Kéo không đủ tầm", "Dùng tầm không đau; giảm tải hoặc tăng trợ lực để giữ kiểm soát."), mistake("Lấy đà bằng thân", "Giữ thân ổn định và tránh giật ngay lúc đổi hướng.")];

export const pullGuides = compose({
  lat_pulldown: {
    references: [nsca("§3.13 Lat Pulldown")], motion: pulldown, setup: verticalSetup, effort: verticalEffort, control: verticalReturn, mistakes: verticalMistakes,
    gear: {
      machine: gear(t("Chỉnh đệm đùi để hông không nhấc; chọn tay cầm đủ rộng mà không gượng vai."), t("Kéo tay cầm máy về trước ngực, không kéo sau gáy.")),
      resistance_band: gear(t("Neo dây chắc phía trên, quỳ hoặc ngồi đủ xa để dây hơi căng khi vươn tay."), t("Kéo xuống hai bên ngực và kiểm soát dây khi duỗi."), "kneel", "high")
    }
  },
  pull_up: {
    references: [ace("Pull-ups", "191/pull-ups")], motion: { ...pulldown, position: "hang", start: [90, 90], end: [-100, 91] }, setup: verticalSetup, effort: verticalEffort, control: verticalReturn, mistakes: verticalMistakes,
    gear: {
      machine: gear(t("Chọn lực trợ phù hợp; bước lên bậc rồi đặt gối lên đệm."), t("Kéo thân lên giữa tay cầm và giữ đệm không bật khi hạ."), "hang"),
      resistance_band: gear(t("Kiểm tra vòng dây neo trên xà, dùng bậc để đặt gối hoặc bàn chân vào vòng."), t("Kéo không vung chân; bước lên bậc trước khi tháo chân khỏi dây."), "hang")
    }
  },
  horizontal_row: {
    references: [nsca("§3.14 Bent-Over Row; §3.16 Low-Pulley Seated Row; §3.17 Seated Row")], motion: pull, setup: rowSetup, effort: rowEffort, control: rowReturn, mistakes: rowMistakes,
    gear: {
      cable: gear(t("Ngồi đối diện ròng rọc thấp, chân tì bàn đạp, gối hơi gập."), t("Kéo tay cầm về thân dưới, không ngả người để thắng cáp."), "sit", "low"),
      machine: gear(t("Chỉnh ghế để tay cầm ngang sườn; nếu có đệm ngực, đặt ngực lên đệm."), t("Đưa khuỷu ra sau, giữ ngực trên đệm đến hết rep."), "sit"),
      resistance_band: gear(t("Neo dây phía trước ngang sườn; đứng đủ xa để không có đoạn dây chùng."), t("Kéo ngang về sườn; hãm khi dây co về neo."), undefined, "mid"),
      smith: gear(t("Đặt điểm dừng dưới tầm với và gập hông trước khi mở móc thanh."), t("Canh thân để kéo thanh theo ray về thân dưới, không nhấc ngực để kéo."), "hinge", undefined, { start: [-89, -90], end: [-152, -85] })
    }
  },
  one_arm_row: {
    references: [nsca("§3.15 One-Arm Dumbbell Row; §3.16 Low-Pulley Seated Row")], motion: pull, setup: rowSetup, effort: rowEffort, control: rowReturn,
    mistakes: [rowMistakes[0], mistake("Xoay người theo tay kéo", "Giữ hông và sườn hướng trước, dùng tay kia làm điểm tựa.")],
    gear: {
      cable: gear(t("Cầm một tay cầm ròng rọc phía trước; đứng so le và chống tay kia nếu cần."), t("Kéo về hông bên làm việc mà không xoay thân."), "split", "mid"),
      machine: gear(t("Chỉnh ghế để chạm đệm ngực và cầm một tay cầm độc lập."), t("Giữ cả hai vai cùng hướng khi kéo một bên."), "sit"),
      resistance_band: gear(t("Neo dây ngang sườn, đứng chân so le đối diện neo, một tay giữ dây."), t("Kéo khuỷu về cạnh sườn và từ từ nhường dây, không xoay hông."), "split", "mid")
    }
  },
  pullover: {
    references: [nsca("§3.20 Dumbbell Pull-Over; §3.21 Straight-Arm Lat Pulldown")], motion: { ...pull, joint: "shoulder", start: [69, 72], end: [-78, -73], error: [-103, 28] },
    setup: t("Giữ khuỷu hơi gập và sườn ổn định khi đưa tay lên."),
    effort: t("Quét cánh tay theo cung từ vai thay vì gập khuỷu để kéo."),
    control: t("Trở về từ từ, dừng trước khi vai hoặc lưng phải bù."),
    mistakes: [mistake("Biến thành gập duỗi khuỷu", "Giữ khuỷu hơi gập gần như không đổi."), mistake("Ưỡn lưng khi với", "Giảm tầm tay và giữ sườn không bật lên.")],
    gear: {
      cable: gear(t("Đứng đối diện ròng rọc cao, lùi một bước và gập nhẹ hông."), t("Quét tay cầm xuống ngang đùi, rồi theo cáp trở lên chậm."), "hinge", "high"),
      dumbbell: gear(t("Nằm dọc ghế, giữ chắc một tạ ở trên ngực."), t("Đưa tạ qua đầu trong tầm kiểm soát rồi kéo cung về trên ngực."), "bench", undefined, { start: [164, 149], end: [90, 86], error: [153, 46] }),
      machine: gear(t("Chỉnh ghế để vai gần trục xoay; đặt tay hoặc khuỷu lên đệm theo thiết kế."), t("Kéo cần máy theo cung về sườn; không bật khỏi lưng ghế."), "sit"),
      resistance_band: gear(t("Neo dây cao trước mặt, đứng lùi để dây còn hơi căng khi tay vươn."), t("Kéo dây về đùi bằng cung vai, kiểm soát khi dây co."), "hinge", "high")
    }
  },
  face_pull: {
    references: [nsca("§3.18 Face Pull")], motion: { ...pull, start: [12, 19], end: [106, 22], error: [-42, 35] }, setup: rowSetup,
    effort: t("Kéo hai tay về hai bên mặt với khuỷu mở thoải mái."),
    control: t("Đưa tay ra trước có kiểm soát, không đổ người theo."), mistakes: rowMistakes,
    gear: {
      resistance_band: gear(t("Neo chắc dây ngang mặt, đứng đối diện và cầm hai đầu."), t("Tách hai đầu dây về ngang tai; hạ lực nếu phải ngả lưng."), "split", "mid")
    }
  },
  back_extension: {
    references: [nsca("§4.11 Roman Chair Back Extension")], motion: { position: "hinge", joint: "spine", start: [-86, -75], end: [-86, -75], error: [-30, -72], trunk: [-16, 37] },
    setup: t("Cố định phần dưới cơ thể; bắt đầu với cổ thẳng theo lưng."),
    effort: t("Duỗi hông hoặc thân theo điểm tựa; dừng khi người thẳng hàng, không ưỡn thêm."),
    control: t("Hạ chậm đến tầm có thể giữ kiểm soát, không thả rơi người."),
    mistakes: [mistake("Vung tay để lấy đà", "Giữ tay yên và chậm lại ở điểm đổi hướng."), mistake("Gập lưng mất kiểm soát", "Rút ngắn biên độ và giữ cổ theo thân.")],
    gear: {
      bodyweight: gear(t("Dùng ghế Roman, đặt đệm ngay dưới nếp hông và cố định gót."), t("Khoanh tay, gập ở hông rồi siết mông để trở về ngang chân.")),
      machine: gear(t("Chỉnh đệm lưng, vị trí ghế và đai theo hướng dẫn trên máy."), t("Ấn lưng vào đệm, theo cung máy và tránh cố ngửa ra sau."), "sit", undefined, { trunk: [68, 91] }),
      barbell: gear(t("Cố định chân trên ghế Roman và chỉ dùng thanh nhẹ khi đã vững với trọng lượng cơ thể."), t("Giữ thanh sát thân và nâng bằng hông, không hất thanh."))
    }
  }
});
