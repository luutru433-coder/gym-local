import { compose, gear, mistake, t } from "./compose";
import { nsca, exrx } from "./references";

export const shoulderGuides = compose({
  overhead_press: {
    references: [nsca("§3.22 Shoulder Press; §§3.23–3.24 Seated Barbell and Dumbbell Shoulder Press")], motion: { position: "stand", joint: "elbow", start: [-20, 88], end: [83, 90], error: [45, 40] },
    setup: t("Giữ cổ tay trên khuỷu và sườn trên hông."),
    effort: t("Đẩy lên qua vai mà không nhún gối hay ưỡn lưng."),
    control: t("Hạ về ngang vai cùng tốc độ hai bên."),
    mistakes: [
      mistake("Tạ trôi ra trước", "Đưa tay về trên vai trong tầm kiểm soát."),
      mistake("Sườn bật lên", "Gồng nhẹ bụng và giảm tải.")
    ],
    gear: {
      smith: gear(t("Chỉnh ghế dưới ray, canh thanh qua trước mặt và đặt chốt."), t("Đẩy theo ray, không trượt hông ra trước."), "sit"),
      machine: gear(t("Chỉnh ghế để tay cầm ngay trên vai khi bắt đầu."), t("Ấn lưng vào đệm, đẩy hai cần cùng lúc."), "sit"),
      cable: gear(t("Đứng giữa hai ròng rọc thấp; đưa tay cầm lên vai."), t("Đẩy lên, không để cáp kéo khuỷu xuống quá tầm."), "split", "low"),
      resistance_band: gear(t("Đạp giữa dây dưới cả hai chân; cầm hai đầu ngang vai."), t("Đẩy lên với lực căng đều; hạ tay để dây không giật."), "stand", "foot")
    }
  },
  lateral_raise: {
    references: [nsca("§3.26 Lateral Shoulder Raise")], motion: { position: "front", joint: "shoulder", start: [-82, -88], end: [-3, 5], error: [34, 72] },
    setup: t("Giữ ngực và hông hướng trước, khuỷu mềm."),
    effort: t("Dẫn khuỷu ra bên và hơi ra trước trong tầm thoải mái."),
    control: t("Hạ tay từ từ, không thả rơi qua đoạn cuối."),
    mistakes: [
      mistake("Nâng bằng cách nhún vai", "Dừng thấp hơn và giữ cổ thoải mái."),
      mistake("Vung thân", "Dùng mức tải không cần nghiêng người để nâng.")
    ],
    gear: {
      cable: gear(t("Đứng cạnh ròng rọc thấp, cầm bằng tay xa máy."), t("Kéo ra bên mà không xoay ngực theo cáp."), undefined, "low"),
      machine: gear(t("Chỉnh ghế để trục máy ngang vai và khuỷu tựa đệm."), t("Đẩy bằng khuỷu cho hai đệm đi lên đều."), "sit", undefined, { start: [-82, 20], end: [0, 40], error: [35, 70] }),
      resistance_band: gear(t("Giẫm lên giữa dây và giữ hai đầu ở ngang đùi."), t("Đẩy ra xa khi dây căng nhất, không rướn lên cuối rep."), undefined, "foot")
    }
  },
  rear_delt_fly: {
    references: [nsca("§3.27 Bent-Over Lateral Raise"), exrx("Cable Isolateral Reverse Fly", "DeltoidPosterior/CBStandingReverseFly")], motion: { position: "front", joint: "shoulder", start: [-65, -85], end: [9, 13], error: [-63, 50] },
    setup: t("Giữ khuỷu hơi cong và cổ dài, không nhún vai."),
    effort: t("Mở cánh tay sang hai bên đến khi vai vẫn thoải mái."),
    control: t("Khép tay chậm và để bả vai chuyển động tự nhiên."),
    mistakes: [
      mistake("Kéo bằng khuỷu gập nhiều", "Duy trì độ gập khuỷu ổn định."),
      mistake("Hất ngực để mở tay", "Giữ thân ổn định; giảm tải.")
    ],
    gear: {
      cable: gear(t("Đứng giữa hai ròng rọc ngang vai và cầm chéo tay."), t("Mở hai tay từ trước ngực ra bên, không kéo cáp bằng xoay thân."), undefined, "mid"),
      machine: gear(t("Quay mặt về đệm ngực, chỉnh tay cầm ngang vai."), t("Giữ ngực trên đệm khi mở và khép cần máy."), "sit"),
      resistance_band: gear(t("Neo dây ngang vai phía trước và lùi để có lực căng nhẹ."), t("Tách hai đầu dây, đừng thả để dây kéo hai tay chạm nhau."), undefined, "mid")
    }
  },
  front_raise: {
    references: [nsca("§3.28 Front Shoulder Raise")], motion: { position: "stand", joint: "shoulder", start: [-80, -86], end: [6, 8], error: [62, 69] },
    setup: t("Giữ gối mềm và tay hơi cong, cổ tay theo cẳng tay."),
    effort: t("Nâng tay về trước bằng vai, tới khoảng ngang vai hoặc thấp hơn nếu cần."),
    control: t("Hạ thành cung chậm, không bật lại từ đùi."),
    mistakes: [
      mistake("Nâng quá tầm dễ chịu", "Dừng khi vai bắt đầu nhô hoặc thân nghiêng."),
      mistake("Ngả lưng lấy đà", "Siết bụng nhẹ, chọn tải thấp hơn.")
    ],
    gear: {
      dumbbell: gear(t("Bắt đầu với tạ trước đùi; có thể làm từng tay."), t("Giữ vai và hông cân khi nâng từng bên.")),
      cable: gear(t("Đứng quay lưng về ròng rọc thấp và cầm tay cầm cạnh đùi."), t("Nâng tay về trước, hạ trước khi dây kéo tay ra sau quá xa."), undefined, "behindLow"),
      barbell: gear(t("Nắm thanh ngang vai trước đùi."), t("Nâng hai đầu thanh cùng độ cao, không bẻ cổ tay.")),
      resistance_band: gear(t("Neo giữa dây dưới chân và giữ hai đầu trước đùi."), t("Hạ chậm qua điểm dây bắt đầu chùng."), undefined, "foot")
    }
  },
  upright_row: {
    references: [nsca("§3.25 Upright Row")], motion: { position: "front", joint: "elbow", start: [-75, -104], end: [9, -133], error: [50, -105] },
    setup: t("Giữ tải gần người, chọn độ rộng tay không gượng vai."),
    effort: t("Dẫn khuỷu lên và ra ngoài; dừng trước điểm vai bị kẹt hoặc đau."),
    control: t("Hạ theo cùng đường, cổ tay không gập mạnh."),
    mistakes: [
      mistake("Kéo khuỷu quá cao", "Giảm tầm, không ép nâng vượt mức thoải mái."),
      mistake("Lấy đà bằng gối", "Giữ gối mềm và tải nhẹ hơn.")
    ],
    gear: {
      barbell: gear(t("Nắm thanh trên tay, thử tay rộng hơn nếu vai bị gò."), t("Kéo thanh sát thân đến dưới ngực nếu đó là tầm kiểm soát được.")),
      cable: gear(t("Đứng gần ròng rọc thấp và dùng tay cầm ngang."), t("Kéo lên sát thân, đừng ngả ra sau để chống cáp."), undefined, "low"),
      dumbbell: gear(t("Cầm tạ trước mỗi đùi, tay có thể tự chỉnh độ rộng."), t("Đưa hai tạ ra hơi xa nhau khi khuỷu đi lên nếu thoải mái hơn.")),
      smith: gear(t("Canh vị trí đứng để thanh chạy sát người, đặt chốt dưới điểm đầu."), t("Theo ray, không nhích thân vào thanh khi kéo.")),
      resistance_band: gear(t("Đứng giữa dây và chọn lực căng còn nhẹ lúc tay thấp."), t("Dẫn khuỷu lên êm, không giật để qua đoạn dây căng."), undefined, "foot")
    }
  },
  shrug: {
    references: [exrx("Dumbbell Shrug (shoulder elevation)", "TrapeziusUpper/DBShrug")], motion: { position: "stand", joint: "shoulder", start: [-87, -89], end: [-88, -90], error: [-56, 0], trunk: [88, 90] },
    setup: t("Đứng vững và để cánh tay dài, đầu giữ trung tính."),
    effort: t("Nâng vai về phía tai bằng bả vai; không cuộn vai thành vòng."),
    control: t("Hạ hết lực nâng có kiểm soát mà không buông tải."),
    mistakes: [
      mistake("Gập khuỷu kéo tạ", "Giữ khuỷu gần duỗi và dùng bả vai."),
      mistake("Rướn đầu ra trước", "Giữ gáy dài và giảm tải nếu cần.")
    ],
    gear: {
      dumbbell: gear(t("Cầm hai tạ sát hai bên hông."), t("Nâng hai vai cùng lúc, không quệt tạ vào thân.")),
      barbell: gear(t("Cầm thanh ngay trước đùi, tay đủ rộng tránh ma sát."), t("Đưa vai lên thẳng, thanh chỉ đi một đoạn ngắn.")),
      smith: gear(t("Đặt thanh ở độ cao dễ mở móc, cài chốt."), t("Giữ thanh chạy theo ray mà không gập gối.")),
      machine: gear(t("Chỉnh bàn đứng hoặc ghế để nắm tay cầm mà không khom lưng."), t("Nâng bằng vai và hạ trước khi chồng tạ chạm mạnh.")),
      cable: gear(t("Đứng gần ròng rọc thấp và nắm tay cầm bằng hai tay."), t("Nâng vai lên thay vì ngả người ra sau theo lực cáp."), undefined, "low")
    }
  }
});
