import { compose, gear, mistake, t, type Family } from "./compose";
import { nsca, exrx } from "./references";

const curl = { position: "stand", joint: "elbow", start: [-87, -84], end: [-89, 62], error: [-27, 76] } satisfies Family["motion"];
const pushdown = { ...curl, start: [-83, 42], end: [-87, -89], error: [-31, -71] } satisfies Family["motion"];

export const armGuides = compose({
  biceps_curl: {
    references: [nsca("§3.30 Barbell Biceps Curl; §3.33 Dumbbell Alternating Curl")], motion: curl,
    setup: t("Giữ khuỷu yên cạnh thân và cổ tay thẳng."),
    effort: t("Gập khuỷu để đưa tay về vai; không đẩy khuỷu ra trước."),
    control: t("Hạ đến gần duỗi trong tầm kiểm soát, không nảy ở dưới."),
    mistakes: [
      mistake("Đưa khuỷu tới trước", "Giữ phần cánh tay trên yên."),
      mistake("Vung lưng", "Giảm tải để thân đứng yên.")
    ],
    gear: {
      cable: gear(t("Đứng trước ròng rọc thấp, nắm tay cầm ngửa."), t("Cuốn lên không để lực kéo cáp làm vai nhô."), undefined, "low"),
      machine: gear(t("Chỉnh ghế để khuỷu ngang trục máy, cánh tay tì đệm."), t("Giữ cánh tay trên áp đệm đến hết rep."), "sit"),
      resistance_band: gear(t("Đạp giữa dây, cầm ngửa hai đầu bên hông."), t("Hạ qua đoạn dây chùng từ từ, không giật khi bắt đầu rep mới."), undefined, "foot")
    }
  },
  hammer_curl: {
    references: [nsca("§3.32 Hammer Curl")], motion: curl,
    setup: t("Giữ lòng bàn tay hướng vào nhau và cổ tay theo cẳng tay."),
    effort: t("Cuốn tay lên mà không xoay cẳng tay sang nắm ngửa."),
    control: t("Hạ chậm và đặt vai lại trước rep tiếp."),
    mistakes: [
      mistake("Bẻ cổ tay", "Giữ ngón cái hướng lên khi cuốn."),
      mistake("Rướn thân", "Giữ khuỷu gần sườn và giảm lực cản.")
    ],
    gear: {
      cable: gear(t("Gắn dây thừng ở ròng rọc thấp và nắm hai đầu."), t("Giữ hai đầu dây ngang nhau, ngón cái dẫn lên."), undefined, "low"),
      resistance_band: gear(t("Đạp giữa dây, nắm hai đầu kiểu bắt tay."), t("Giữ cổ tay thẳng khi dây căng nhất."), undefined, "foot")
    }
  },
  preacher_curl: {
    references: [exrx("Barbell Preacher Curl", "Brachialis/BBPreacherCurl"), exrx("Cable Preacher Curl", "Brachialis/CBPreacherCurl")], motion: { ...curl, position: "sit", start: [-48, -49], end: [-48, 93], error: [-5, 94] },
    setup: t("Căn đệm dưới nách để cánh tay trên được đỡ."),
    effort: t("Gập khuỷu lên mà không nhấc vai hoặc tách cánh tay khỏi đệm."),
    control: t("Hạ chậm, tránh thả vào vị trí duỗi mạnh dưới tải."),
    mistakes: [
      mistake("Vai nhấc khỏi đệm", "Giảm tải để giữ nguyên vị trí cánh tay."),
      mistake("Dồn thân vào tay cầm", "Ổn định ngực và ngồi chắc trên ghế.")
    ],
    gear: {
      barbell: gear(t("Đặt thanh trên giá của ghế preacher, dùng tay ngửa vừa tầm."), t("Cuốn hai đầu thanh lên đều, đặt lại vào giá sau set.")),
      dumbbell: gear(t("Tì một cánh tay lên đệm và dùng tay kia ổn định ghế."), t("Cuốn từng bên mà không xoay ngực theo tạ.")),
      cable: gear(t("Kê ghế trước ròng rọc thấp, thử đường cáp không vướng đệm."), t("Chống lực kéo liên tục lúc hạ, không rời đệm."), undefined, "low"),
      machine: gear(t("Chỉnh ghế để tâm khuỷu gần trục quay của cần."), t("Gập cần trong biên độ vừa, tránh để chồng tạ bật."))
    }
  },
  reverse_curl: {
    references: [nsca("§3.39 Reverse Curl")], motion: curl,
    setup: t("Nắm sấp, để cổ tay thẳng và khuỷu cạnh thân."),
    effort: t("Gập khuỷu, giữ mu bàn tay theo đường cẳng tay."),
    control: t("Hạ chậm đến khi tay gần duỗi."),
    mistakes: [
      mistake("Cổ tay gập xuống", "Giảm tải để cổ tay tiếp tục thẳng."),
      mistake("Hất tạ lên", "Giữ sườn và hông ổn định.")
    ],
    gear: {
      barbell: gear(t("Nắm thanh sấp ngang vai, hoặc EZ nếu cổ tay dễ chịu hơn."), t("Nâng thanh đều, không xoay tay khi lên.")),
      dumbbell: gear(t("Cầm tạ sấp trước đùi, hai tay có thể tách nhau."), t("Giữ cả hai mu bàn tay hướng lên qua đoạn giữa.")),
      cable: gear(t("Dùng thanh ngang ở ròng rọc thấp, nắm trên tay."), t("Giữ khuỷu yên khi cáp kéo tay về dưới."), undefined, "low"),
      resistance_band: gear(t("Đạp giữa dây và nắm sấp hai đầu."), t("Chọn dây đủ nhẹ để cổ tay không gập ở đỉnh."), undefined, "foot")
    }
  },
  triceps_pushdown: {
    references: [nsca("§3.35 Triceps Pushdown")], motion: pushdown,
    setup: t("Giữ khuỷu gần sườn và vai thấp thoải mái."),
    effort: t("Chỉ duỗi khuỷu khi ấn tay xuống."),
    control: t("Cho cẳng tay đi lên chậm, giữ phần trên cánh tay yên."),
    mistakes: [
      mistake("Khuỷu rời sườn", "Giữ khuỷu gần thân và bớt tải nếu cần."),
      mistake("Đổ thân lên tải", "Đứng vững và để khuỷu làm việc.")
    ],
    gear: {
      resistance_band: gear(t("Neo dây cao, đứng đối diện và nắm hai đầu ở ngang sườn."), t("Ấn về cạnh đùi, hãm dây khi tay trở lên."), undefined, "high"),
      machine: gear(t("Chỉnh điểm bắt đầu để khuỷu không bị kéo ra sau thân."), t("Đẩy tay cầm theo cung máy, không nhấc hông hay dồn ngực."))
    }
  },
  overhead_triceps_extension: {
    references: [nsca("§3.36 Overhead Triceps Extension")], motion: { ...curl, start: [80, 190], end: [81, 88], error: [9, 98] },
    setup: t("Đưa cánh tay lên trong tầm vai thoải mái, giữ sườn trên hông."),
    effort: t("Duỗi khuỷu khi tay ở trên đầu, giữ phần trên cánh tay tương đối yên."),
    control: t("Gập khuỷu để đưa tay ra sau đầu đến tầm không đau."),
    mistakes: [
      mistake("Khuỷu xòe hoặc trôi", "Giảm tải và giữ khuỷu hướng trước tự nhiên."),
      mistake("Ưỡn lưng khi nâng", "Giữ sườn hạ hoặc dùng ghế tựa.")
    ],
    gear: {
      cable: gear(t("Quay lưng về ròng rọc thấp, dây thừng qua sau đầu, chân so le."), t("Duỗi hai đầu dây lên trước, giữ cân bằng khi dây kéo về sau."), "split", "behindLow"),
      barbell: gear(t("Dùng thanh nhẹ hoặc EZ với tay nắm chắc; đưa thanh lên an toàn."), t("Hạ thanh qua sau đầu có kiểm soát; không để tải chạm cổ.")),
      resistance_band: gear(t("Đạp đầu dây sau người và đưa tay lên qua đầu; kiểm tra dây trước."), t("Duỗi mà không để dây cọ cổ rồi trở về chậm."), undefined, "foot"),
      machine: gear(t("Chỉnh ghế/đệm để khuỷu gần trục xoay và vai thoải mái."), t("Theo cung cần máy, không nhấc lưng khỏi đệm."), "sit")
    }
  },
  triceps_press: {
    references: [exrx("Barbell Close Grip Bench Press", "Triceps/BBCloseGripBenchPress"), exrx("Close Grip Push-up", "Triceps/BWCloseGripPushup")], motion: { position: "bench", joint: "elbow", start: [-20, 88], end: [88, 90], error: [-8, 127] },
    setup: t("Giữ tay khoảng ngang vai và cổ tay trên khuỷu."),
    effort: t("Đẩy với khuỷu gần thân, không ép hai tay sát nhau."),
    control: t("Hạ đến tầm kiểm soát mà vai không bị kéo căng."),
    mistakes: [
      mistake("Cổ tay gập mạnh", "Giữ cổ tay theo cẳng tay, mở tay thêm nếu cần."),
      mistake("Thân mất điểm tựa", "Giữ ngực và hông ổn định ngay khi đổi hướng.")
    ],
    gear: {
      dumbbell: gear(t("Nằm ghế, giữ hai tạ cạnh ngực với lòng bàn tay hướng vào nhau."), t("Đẩy hai tạ lên đều; không ép chúng phải chạm.")),
      smith: gear(t("Căn ghế để thanh xuống về ngực dưới và cài chốt."), t("Đẩy theo ray và khóa móc trước khi rời ghế.")),
      machine: gear(t("Dùng cặp tay cầm hẹp, chỉnh ghế để chúng gần giữa ngực."), t("Đẩy ra trước với khuỷu sát sườn, giữ lưng trên đệm."), "sit", undefined, { start: [-63, 15], end: [0, 8], error: [37, -18] }),
      bodyweight: gear(t("Đặt tay hơi hẹp hơn chống đẩy thường, giữ thân như tấm ván."), t("Đẩy sàn bằng tay sau; kê tay cao nếu hông võng."), "floor", undefined, { start: [-33, -88], end: [-106, -81], error: [-24, 3] })
    }
  },
  triceps_kickback: {
    references: [exrx("Dumbbell Kickback", "Triceps/DBKickback")], motion: { position: "hinge", joint: "elbow", start: [180, -90], end: [175, 170], error: [118, 22] },
    setup: t("Gập hông và giữ cánh tay trên sát thân, khuỷu gập."),
    effort: t("Duỗi khuỷu ra sau, không nhấc cả vai hoặc cánh tay."),
    control: t("Gập khuỷu chậm về vị trí đầu."),
    mistakes: [
      mistake("Vung cả cánh tay", "Giữ khuỷu cố định ngang thân."),
      mistake("Xoay người để duỗi", "Quay hông và ngực về sàn; dùng tay kia chống.")
    ],
    gear: {
      dumbbell: gear(t("Chống tay rảnh trên ghế, tay kia giữ tạ lòng bàn tay hướng vào."), t("Duỗi đến gần thẳng, không thả cẳng tay rơi xuống.")),
      cable: gear(t("Quay mặt về ròng rọc thấp; cầm tay cầm một bên và lùi đủ tầm."), t("Duỗi tay ra sau lực cáp rồi trả chậm."), undefined, "low"),
      resistance_band: gear(t("Ghim dây dưới chân trước, cầm đầu dây cùng bên tay tập."), t("Giữ khuỷu yên khi dây căng ở cuối rồi từ từ nhả."), undefined, "foot")
    }
  }
});
