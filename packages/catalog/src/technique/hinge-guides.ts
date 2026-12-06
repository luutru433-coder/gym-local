import { compose, gear, mistake, t, type Family } from "./compose";
import { nsca } from "./references";

const hinge: Family["motion"] = { position: "stand", joint: "spine", start: [-91, -89], end: [-61, -105], error: [-38, -118], legs: [[-91, -89], [-61, -105]], trunk: [90, 34], lowerFirst: true };

export const hingeGuides = compose({
  deadlift: {
    references: [nsca("§2.4 Deadlift")], motion: { ...hinge, legs: [[-55, -106], [-91, -89]], trunk: [39, 90], lowerFirst: false },
    setup: t("Đặt tải gần giữa bàn chân; gập hông, nắm chắc và gồng thân."),
    effort: t("Đạp sàn và duỗi hông với tải sát thân, đứng thẳng không ngửa lưng."),
    control: t("Gập hông trước, rồi gập gối khi tải qua gối để đặt xuống."),
    mistakes: [mistake("Tải trôi xa chân", "Giữ tải gần mà không quệt vào gối."), mistake("Giật người khỏi sàn", "Căng người trước khi kéo và bắt đầu êm.")],
    gear: {
      dumbbell: gear(t("Đặt tạ hai bên bàn chân và dùng kê cao nếu không với được lưng ổn định."), t("Đẩy sàn, giữ tạ cạnh cẳng chân rồi đặt xuống có kiểm soát.")),
      smith: gear(t("Hạ thanh đến chốt phù hợp, đứng để rail không ép tải ra trước."), t("Đẩy lên theo ray, dừng mỗi rep có kiểm soát trước khi kéo lại.")),
      trap_bar: gear(t("Đứng giữa khung, chọn tay cầm cao nếu khó với xuống, nắm giữa tay cầm."), t("Nâng cả hai bên khung cùng lúc và đặt xuống cân."))
    }
  },
  romanian_deadlift: {
    references: [nsca("§2.3 Romanian Deadlift; §5.3 Single-Leg Kettlebell Romanian Deadlift")], motion: hinge,
    setup: t("Bắt đầu đứng cao, mở khóa nhẹ đầu gối và giữ tải sát đùi."),
    effort: t("Đẩy hông ra sau đến khi căng gân kheo mà lưng còn vững, rồi duỗi hông."),
    control: t("Hạ bằng hông, không cố chạm sàn hoặc ngồi xổm xuống."),
    mistakes: [mistake("Gập gối nhiều dần", "Giữ độ gập gối nhẹ tương đối ổn định."), mistake("Với quá sâu rồi gập lưng", "Dừng tại tầm căng gân kheo còn giữ được thân.")],
    gear: {
      smith: gear(t("Đặt chốt và đứng cách thanh sao cho ray giữ tạ sát đùi."), t("Đẩy hông ra sau trong khi thanh chạy theo ray, không cố xuống sâu hơn.")),
      cable: gear(t("Đối diện ròng rọc thấp, dùng thanh ngắn và lùi đủ lực căng."), t("Giữ tay dài và hông ra sau, không để cáp kéo ngực về trước."), undefined, "low"),
      resistance_band: gear(t("Đứng giữa dây, nắm hai đầu sát đùi và thử lực nhẹ."), t("Duỗi hông khi dây căng dần; đưa hông ra sau từ từ khi hạ."), undefined, "foot")
    }
  },
  hip_thrust: {
    references: [nsca("§2.10 Barbell Hip Thrust; §2.11 Single-Leg Dumbbell Hip Thrust")], motion: { position: "hipThrust", joint: "hip", start: [-37, -100], end: [-5, -89], error: [14, -84], trunk: [148, 180], errors: [{ torso: 187, round: -13 }, { head: -32, round: -13 }] },
    setup: t("Tựa lưng trên chắc, đặt cả bàn chân xuống và giữ cằm nhẹ cúi."),
    effort: t("Đẩy hông lên bằng mông, dừng khi vai, hông và gối gần thẳng hàng."),
    control: t("Hạ hông chậm, giữ tải và ghế không xê dịch."),
    mistakes: [mistake("Đẩy hông quá cao", "Dừng ở hông duỗi thay vì ưỡn lưng."), mistake("Ngửa cổ và sườn", "Nhìn về trước, giữ cằm và sườn ổn định.")],
    gear: {
      dumbbell: gear(t("Kê tạ ngang nếp hông, giữ chắc hai tay và dùng đệm nếu cần."), t("Đẩy qua cả bàn chân; không để tạ lăn sang bên.")),
      smith: gear(t("Cố định ghế dưới ray; dùng đệm thanh và đặt chốt an toàn."), t("Đặt thanh ở nếp hông và duỗi theo ray, không để ghế trượt.")),
      machine: gear(t("Chỉnh đệm lưng, bàn chân và đai chịu lực trên nếp hông."), t("Đẩy hông lên theo cung máy, giảm tốc trước khi đệm chạm điểm dừng.")),
      resistance_band: gear(t("Buộc hai đầu dây thấp hai bên ghế và đặt phần giữa qua hông."), t("Giữ dây thấp ở nếp hông khi nhấc, kiểm soát lực kéo khi hạ."), undefined, "behindLow")
    }
  },
  good_morning: {
    references: [nsca("§2.15 Good Morning")], motion: hinge,
    setup: t("Giữ tải trên lưng trên hoặc dùng tay hỗ trợ, gồng nhẹ trước khi gập hông."),
    effort: t("Đẩy hông ra sau rồi dùng mông và gân kheo để đứng."),
    control: t("Giữ gối hơi gập; hạ đến tầm lưng không phải tròn thêm."),
    mistakes: [mistake("Gập gối thành squat", "Đẩy hông về sau với gối mềm, không hạ gối tới trước."), mistake("Gập lưng dưới tải", "Giảm tầm hoặc tải và giữ cổ theo lưng.")],
    gear: {
      barbell: gear(t("Đặt thanh trên cơ lưng trên từ giá, không đặt lên đốt cổ."), t("Giữ thanh chắc trên lưng, không cố hạ thân song song sàn.")),
      smith: gear(t("Đặt thanh trên lưng trên, canh vị trí chân và đặt chốt chặn."), t("Thử vài rep nhẹ trước; nếu ray ép lưng gập, giảm tầm.")),
      resistance_band: { ...gear(t("Đứng trên dây dài, vòng dây ngang lưng trên và giữ khỏi cổ."), t("Đứng lên êm khi dây căng; kiểm soát khi hông lùi."), undefined, "foot"), attachment: "shoulder" },
      bodyweight: gear(t("Bắt chéo tay trước ngực hoặc đặt tay lên hông, chân rộng thoải mái."), t("Lùi hông như chạm tường phía sau; siết mông để đứng."))
    }
  },
  nordic_curl: {
    references: [nsca("§2.13 Nordic Hamstring Curl")], motion: {
      position: "kneel", joint: "hip", start: [-90, 180], end: [-146, 180], error: [-109, 180], trunk: [90, 34],
      errors: [{ leg: [-109, 180] }, { torso: 14, round: 10, head: -65, arm: [-140, -55] }]
    },
    setup: t("Đệm gối và cố định cổ chân; giữ đầu, hông và gối cùng đường."),
    effort: t("Hạ người từ gối chậm, đỡ bằng tay khi cần rồi trở về."),
    control: t("Chỉ hạ đến tầm còn hãm được; bắt đầu với tầm ngắn."),
    mistakes: [mistake("Gập mạnh ở hông", "Giữ mông hơi căng và tập tầm ngắn hơn."), mistake("Rơi tự do về sàn", "Dùng tay đỡ hoặc tăng trợ lực trước khi mất kiểm soát.")],
    gear: {
      bodyweight: gear(t("Dùng đệm và nhờ bạn giữ cổ chân chắc, hoặc dùng điểm neo được thiết kế cho bài này."), t("Đặt tay sẵn để đỡ thân, đừng cố giữ thêm khi đã mất lực.")),
      machine: gear(t("Chỉnh đệm gối và chặn gót máy Nordic cho vừa trước khi quỳ."), t("Kiểm tra gót không nhấc, dùng điểm tựa nếu cần đứng dậy.")),
      resistance_band: { ...gear(t("Neo dây trên cao phía sau và vòng qua ngực, tránh cổ; vẫn cố định cổ chân."), t("Để dây hỗ trợ ở vùng khó rồi tăng biên độ dần."), undefined, "behindHigh"), attachment: "spine" }
    }
  }
});
