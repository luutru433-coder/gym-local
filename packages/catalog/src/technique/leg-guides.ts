import { compose, gear, mistake, t, type Family } from "./compose";
import { nsca, ace, exrx } from "./references";

const calf: Family["motion"] = {
  position: "stand", joint: "ankle", start: [-89, -89], end: [-89, -89], error: [-60, -90],
  foot: [0, -48], pose: { pin: ["toe", 110, 152] },
  errors: [{ leg: [-62, -110], foot: 0 }, { torso: 67 }]
};
const standingOnOtherLeg = { pin: ["ankle2", 97, 148], leg2: [-91, -89], foot2: -18 } satisfies NonNullable<Family["motion"]["pose"]>;

export const legGuides = compose({
  leg_curl: {
    references: [nsca("§2.17 Seated Leg Curl; §2.18 Lying Leg Curl")], motion: { position: "prone", joint: "knee", start: [175, 178], end: [175, 88], error: [136, 88] },
    setup: t("Ổn định đùi và hông, bắt đầu với gối gần duỗi nhưng không khóa."),
    effort: t("Gập gối đưa gót về phía mông, không nâng cả đùi."),
    control: t("Duỗi gối chậm, giữ hông yên và tránh gập lưng."),
    mistakes: [mistake("Đùi nhấc theo gót", "Ổn định đùi rồi chỉ gập gối."), mistake("Ưỡn lưng để cuốn cao", "Rút ngắn tầm hoặc giảm tải.")],
    gear: {
      cable: gear(t("Gắn vòng cổ chân vào ròng rọc thấp, quay mặt về máy và bám nhẹ."), t("Gập gối mà đùi không đung đưa, trả chân chậm về neo."), "stand", "low", { start: [-89, -90], end: [-89, 168], error: [-53, 170], pose: standingOnOtherLeg }),
      resistance_band: gear(t("Nằm sấp, neo dây thấp về phía bàn chân và gắn vòng cổ chân chắc."), t("Giữ hông áp mặt tựa và hãm dây khi duỗi."), undefined, "behindLow"),
      dumbbell: gear(t("Chỉ dùng tạ nhẹ giữ chắc giữa hai bàn chân khi nằm sấp; đổi dụng cụ nếu không kẹp vững."), t("Gập cả hai gối đều; dừng trước khi tạ có thể trượt hoặc mất lực kẹp."))
    }
  },
  leg_extension: {
    references: [nsca("§2.16 Leg Extension")], motion: { position: "sit", joint: "knee", start: [-5, -91], end: [-5, -6], error: [24, 26] },
    setup: t("Ngồi vững, giữ đùi có điểm tựa và sườn ổn định."),
    effort: t("Duỗi gối trong tầm dễ chịu mà không nhấc đùi."),
    control: t("Gập gối chậm về dưới, không giật khi bắt đầu rep sau."),
    mistakes: [mistake("Nhấc đùi ở đỉnh", "Giữ đùi trên ghế và giảm tải."), mistake("Ngả người theo tải", "Tựa thân vững, dùng biên độ ngắn hơn nếu cần.")],
    gear: {
      resistance_band: gear(t("Ngồi ghế chắc, neo dây thấp phía sau rồi gắn vòng cổ chân."), t("Duỗi chống lực dây, không để dây kéo bàn chân giật về dưới ghế."), undefined, "behindLow"),
      cable: gear(t("Cố định ghế trước ròng rọc thấp phía sau; gắn vòng trên cổ chân."), t("Duỗi gối bằng đùi, hãm chồng tạ khi trở về."), undefined, "behindLow")
    }
  },
  glute_kickback: {
    references: [ace("Glute Press (selectorized machine)", "293/glute-press")], motion: { position: "stand", joint: "hip", start: [-89, -90], end: [-142, -149], error: [-165, -163], pose: standingOnOtherLeg },
    setup: t("Giữ hai bên hông hướng xuống hoặc ra trước và gồng nhẹ bụng."),
    effort: t("Duỗi hông đưa đùi ra sau; dừng trước khi lưng phải ưỡn."),
    control: t("Thu chân về chậm, giữ hông không xoay."),
    mistakes: [mistake("Đá chân quá cao", "Dừng tại tầm có thể siết mông mà lưng còn ổn định."), mistake("Xoay hông mở", "Giữ xương chậu hướng thẳng; giảm tải.")],
    gear: {
      cable: gear(t("Đối diện ròng rọc thấp, đeo vòng cổ chân và chống tay."), t("Đẩy gót về sau mà không giật cáp vào khung."), undefined, "low"),
      machine: gear(t("Chỉnh đệm hoặc bàn đạp sao cho đầu gối không bị ép; tì thân vào đệm."), t("Đạp ra sau theo cung máy mà không nhấc thân.")),
      resistance_band: gear(t("Neo dây thấp phía trước và đeo vòng quanh cổ chân làm việc."), t("Duỗi hông qua lực dây tăng, đưa chân về chậm."), undefined, "low"),
      bodyweight: gear(t("Chống tay và gối, tay dưới vai, gối dưới hông."), t("Nâng một đùi ra sau với gối còn gập; không đổ trọng lượng sang bên."), "kneel", undefined, { start: [-90, 180], end: [178, 90], error: [151, 91], trunk: [0, 0], pose: { pin: ["knee2", 82, 147], leg2: [-90, 180], arm: [-90, -90], scale: { upper: 0.77, fore: 0.77 } } })
    }
  },
  hip_abduction: {
    references: [exrx("Cable Hip Abduction", "HipAbductor/CBHipAbduction")], motion: { position: "side", joint: "hip", start: [-89, -91], end: [-45, -48], error: [5, -17] },
    setup: t("Gồng nhẹ bụng, giữ xương chậu thăng bằng và mũi chân hướng trước."),
    effort: t("Đưa đùi ra bên từ khớp hông, không nhấc hông."),
    control: t("Khép về chậm, tránh để lực cản kéo bật chân."),
    mistakes: [mistake("Nâng chân quá tầm", "Dừng trước khi hông nhô lên hoặc mũi chân xoay."), mistake("Nghiêng thân để lấy tầm", "Giữ thân ổn định hoặc dùng tay tựa.")],
    gear: {
      machine: gear(t("Ngồi áp lưng đệm; đặt đùi ở phía trong hai đệm ngoài."), t("Mở gối theo cung máy, giữ hông không rời ghế."), "sit"),
      cable: gear(t("Đứng nghiêng bên cạnh ròng rọc thấp, gắn vòng vào chân xa máy."), t("Đưa chân xa ra bên trong khi chân trụ giữ vững."), undefined, "low"),
      resistance_band: gear(t("Neo dây ở bên hông ngang cổ chân, gắn đầu còn lại vào chân xa."), t("Mở chân không nghiêng người theo lực dây."), undefined, "low"),
      bodyweight: gear(t("Đứng cạnh điểm tựa, dồn trọng lượng lên chân trụ, thả chân kia tự do."), t("Nâng chân tự do ra ngang, không xoay mũi chân lên."))
    }
  },
  hip_adduction: {
    references: [exrx("Cable Hip Adduction", "HipAdductors/CBHipAdduction")], motion: { position: "side", joint: "hip", start: [-51, -53], end: [-103, -107], error: [-142, -150] },
    setup: t("Giữ hông cân và bắt đầu trong tầm háng thấy thoải mái."),
    effort: t("Đưa đùi về đường giữa, không dùng quán tính để vung chân."),
    control: t("Mở về chậm đến độ căng nhẹ, không kéo ép tầm."),
    mistakes: [mistake("Bắt chéo quá xa", "Dừng trước khi phải xoay hông."), mistake("Nghiêng người theo chân", "Giữ vai trên hông và giảm tải.")],
    gear: {
      machine: gear(t("Tựa lưng, đặt đùi ở ngoài hai đệm trong; chọn góc bắt đầu vừa tầm."), t("Khép đệm đều hai bên; mở chậm không để tạ chạm mạnh."), "sit"),
      cable: gear(t("Đứng nghiêng cạnh ròng rọc thấp và gắn vòng vào chân gần máy."), t("Kéo chân gần về đường giữa khi chân trụ vẫn yên."), undefined, "low"),
      resistance_band: gear(t("Neo dây thấp cạnh người và gắn vòng vào cổ chân gần neo."), t("Khép chân từ từ và hãm dây khi trở ra."), undefined, "low"),
      bodyweight: gear(t("Đứng cạnh tay vịn, đưa chân tự do hơi ra bên."), t("Đưa chân về giữa có kiểm soát; đặt chân xuống để lấy lại thăng bằng."))
    }
  },
  standing_calf_raise: {
    references: [nsca("§2.20 Standing Calf Raise"), exrx("Standing Calf Raise", "Gastrocnemius/BWStandingCalfRaise")], motion: calf,
    setup: t("Tì phần trước bàn chân chắc chắn và giữ gối gần thẳng."),
    effort: t("Nâng gót bằng cổ chân, lực phân bố đều qua phần trước bàn chân."),
    control: t("Hạ gót trong tầm kiểm soát; không nảy ở vị trí căng."),
    mistakes: [mistake("Gập gối để nhún", "Giữ gối mềm nhưng ổn định."), mistake("Nghiêng thân để nâng", "Đứng cao và giảm tải nếu cần.")],
    gear: {
      dumbbell: gear(t("Cầm tạ hai bên, dùng sàn hoặc bục thấp chắc chắn."), t("Nâng gót cùng lúc, không đung đưa hai tạ.")),
      barbell: gear(t("Dùng giá với chốt an toàn, đặt thanh ở lưng trên, chọn sàn phẳng."), t("Nâng gót lên thẳng dưới thanh; giảm tải nếu mất thăng bằng.")),
      smith: gear(t("Đặt thanh trên lưng trên; chọn chốt và điểm tựa chân chắc."), t("Nâng và hạ gót dưới ray, giữ thanh cân.")),
      machine: gear(t("Căn đệm vai và đứng phần trước bàn chân lên mép bàn đạp."), t("Duỗi cổ chân để nâng đệm, hạ trước khi gót kéo căng quá mức."))
    }
  },
  seated_calf_raise: {
    references: [nsca("§2.19 Seated Calf Raise")], motion: {
      ...calf, position: "sit", start: [-4, -88], end: [-4, -88],
      pose: { pin: ["toe", 137, 152], scale: { shin: 1 } }, errors: [{ leg: [16, -68], foot: 0 }, { torso: 67 }]
    },
    setup: t("Giữ gối gập, đặt phần trước bàn chân lên mặt tựa chắc."),
    effort: t("Nâng gót trong khi đùi và gối giữ ổn định."),
    control: t("Hạ gót chậm tới tầm bắp chân thấy thoải mái."),
    mistakes: [mistake("Nâng đùi thay vì nâng gót", "Di chuyển tại cổ chân, giữ đùi ổn định."), mistake("Nhún thân theo tạ", "Ngồi chắc và hãm ở hai đầu tầm.")],
    gear: {
      machine: gear(t("Đặt đệm trên đùi dưới gần gối nhưng không lên xương bánh chè."), t("Nâng gót để mở chốt máy; đóng chốt rồi mới rời ghế.")),
      dumbbell: gear(t("Ngồi ghế vững, giữ tạ trên mỗi đùi gần gối và lót đệm nếu cần."), t("Giữ tạ không lăn khi gót lên xuống.")),
      barbell: gear(t("Đặt thanh nhẹ có đệm ngang hai đùi; chuẩn bị giá để cất thanh an toàn."), t("Giữ hai đầu thanh cân trong khi nâng gót.")),
      smith: gear(t("Canh ghế và đặt chốt để thanh có đệm nằm trên đùi, tránh xương bánh chè."), t("Nâng bằng cổ chân theo ray và gài lại móc trước khi đứng."))
    }
  }
});
