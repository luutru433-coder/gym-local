import { compose, gear, mistake, t } from "./compose";
import { nsca, ace, exrx } from "./references";

export const coreGuides = compose({
  plank: {
    references: [nsca("§4.3 Front Plank")], motion: { position: "floor", joint: "spine", start: [-93, 10], end: [-93, 10], error: [-63, 25], hold: true, trunk: [11, 11], pose: { arm: [-90, 2] }, errors: [{ round: 12 }, { torso: 22, round: -14 }] },
    setup: t("Đặt khuỷu dưới vai, duỗi thân từ đầu đến gót."),
    effort: t("Siết nhẹ mông và bụng, giữ lưng không võng trong khi thở đều."),
    control: t("Hạ gối khi không giữ được đường thân hoặc không thở đều."),
    mistakes: [mistake("Vai sụp xuống", "Đẩy cẳng tay xuống sàn và giữ cổ dài."), mistake("Hông võng", "Siết mông và rút ngắn thời gian giữ.")],
    gear: {
      resistance_band: gear(t("Vòng dây dài qua lưng trên, giữ hai đầu dưới cẳng tay để dây không tuột."), t("Đẩy sàn ra xa, thở đều trong khi giữ chống lực dây."))
    }
  },
  crunch: {
    references: [nsca("§4.2 Abdominal Crunch; §4.7 Abdominal Crunch (Machine)")], motion: { position: "kneel", joint: "elbow", start: [52, 160], end: [-14, 92], error: [20, 156], trunk: [83, 40], errors: [{ head: -40 }, { torso: 26, round: -10 }] },
    setup: t("Giữ hông tương đối yên và để cổ nối dài với thân."),
    effort: t("Đưa sườn về xương chậu bằng cách cuộn phần thân trên."),
    control: t("Mở thân trở về chậm mà không kéo cổ hoặc ưỡn mạnh."),
    mistakes: [mistake("Kéo đầu bằng tay", "Giữ tay yên; để thân tạo chuyển động."), mistake("Gập hông thay vì cuộn bụng", "Ổn định hông và thử biên độ ngắn.")],
    gear: {
      cable: gear(t("Quỳ đối diện ròng rọc cao, giữ dây thừng cạnh hai bên đầu."), t("Cuộn sườn xuống trong khi tay giữ dây yên; tránh kéo bằng tay."), undefined, "high"),
      machine: gear(t("Chỉnh ghế để đệm hoặc tay cầm ngang ngực theo sơ đồ máy."), t("Cuộn người vào đệm, không vung tay hoặc nhấc hông khỏi ghế."), "sit"),
      resistance_band: gear(t("Kiểm tra điểm neo cao chắc chắn; quỳ và giữ hai đầu cạnh vai."), t("Cuộn sườn xuống và hãm dây khi duỗi thân trở lại."), undefined, "high")
    }
  },
  leg_raise: {
    references: [ace("Reverse Crunch (pelvic control)", "76/reverse-crunch")], motion: { position: "supine", joint: "hip", start: [-168, -178], end: [97, 91], error: [131, 88], trunk: [3, 3] },
    setup: t("Ổn định sườn và xương chậu; có thể gập gối để giảm đòn bẩy."),
    effort: t("Nâng chân với bụng căng nhẹ; không vung chân để lấy đà."),
    control: t("Hạ chậm tới điểm ngay trước khi lưng mất kiểm soát."),
    mistakes: [mistake("Vung chân quá đầu", "Nâng chậm, dùng tầm ngắn hơn hoặc gập gối."), mistake("Lưng võng khi hạ", "Dừng hạ sớm hơn và giữ sườn ổn định.")],
    gear: {
      bodyweight: gear(t("Nằm ngửa trên thảm, tay bên thân; bắt đầu với gối hơi gập."), t("Nâng hai chân không lấy đà; gập gối thêm nếu lưng võng.")),
      cable: gear(t("Nằm quay chân về ròng rọc thấp, dùng vòng cổ chân chắc."), t("Giữ xương chậu yên khi cáp kéo chân về dưới."), undefined, "behindLow"),
      machine: gear(t("Tựa lưng và cẳng tay vào ghế nâng gối; giữ vai không sụp."), t("Đưa gối lên rồi hạ chậm đến yên, không đu người."), "kneeStation", undefined, { start: [-89, -90], end: [1, -82], error: [36, -76], trunk: [90, 90] })
    }
  },
  rotation: {
    references: [nsca("§4.13 Woodchop; §4.14 Russian Twist"), ace("Standing Wood Chop", "108/standing-wood-chop")], motion: { position: "front", joint: "wrist", start: [36, 21], end: [168, 159], error: [-47, 22], trunk: [88, 93] },
    setup: t("Căn hông và sườn thoải mái, giữ tải trước thân."),
    effort: t("Xoay có kiểm soát từ thân; để bàn chân xoay theo nếu thực hiện đứng."),
    control: t("Trở về từ từ; không ép lưng dưới xoắn đến cuối tầm."),
    mistakes: [mistake("Vung bằng tay", "Giữ tay theo ngực và hạ tải."), mistake("Vặn mạnh với hông bị khóa", "Cho chân xoay khi đứng hoặc giảm tầm khi ngồi có đệm.")],
    gear: {
      cable: gear(t("Đứng nghiêng với ròng rọc ngang ngực và cầm một tay cầm bằng hai tay."), t("Xoay ra xa neo, cho chân quay theo trước khi trở về."), undefined, "mid"),
      resistance_band: gear(t("Neo dây chắc ngang sườn, đứng ngang và lùi đến khi hơi căng."), t("Xoay chậm khi dây căng lên, không để dây kéo giật chiều ngược."), undefined, "mid"),
      machine: gear(t("Chỉnh đệm và điểm bắt đầu ở tầm xoay nhỏ, ổn định hông theo hướng dẫn."), t("Xoay nhẹ trong cung máy, không ép quá chốt hoặc tầm thoải mái."), "sit"),
      dumbbell: gear(t("Ngồi chắc, gối gập và giữ một tạ nhẹ trước sườn."), t("Xoay ngực nhẹ mỗi bên; chọn tầm nhỏ thay vì lắc tạ từ bên này sang bên kia."), "sit")
    }
  },
  anti_rotation: {
    references: [nsca("§4.12 Pallof Press")], motion: { position: "stand", joint: "elbow", start: [-62, 64], end: [3, 9], error: [38, 25] },
    setup: t("Đứng ngang lực kéo, xếp sườn trên hông và giữ đầu gối mềm."),
    effort: t("Đưa tay thẳng ra trước, giữ thân hướng nguyên về trước."),
    control: t("Kéo tay về ngực từ từ, vẫn chống xoay."),
    mistakes: [mistake("Tay lệch về neo", "Đưa tay ra giữa ngực và giảm lực kéo."), mistake("Hông xoay theo lực kéo", "Ổn định cả hai chân và rút ngắn tầm tay.")],
    gear: {
      cable: gear(t("Đặt ròng rọc ngang ngực và nắm tay cầm bằng hai tay, đứng ngang máy."), t("Giữ đường đẩy thẳng trước ngực, không để cáp kéo vai xoay."), undefined, "mid"),
      resistance_band: gear(t("Neo dây ngang ngực, bước sang bên đến khi dây vừa căng."), t("Nhấn tay ra trong khi chống lực tăng; đưa về êm, không giật."), undefined, "mid")
    }
  },
  side_bend: {
    references: [exrx("Cable Side Bend", "Obliques/CBSideBend")], motion: { position: "side", joint: "spine", start: [-89, -89], end: [-89, -89], error: [-6, -12], trunk: [90, 71] },
    setup: t("Đứng hoặc ngồi cao, hông hướng thẳng và giữ tải sát."),
    effort: t("Nghiêng sườn sang một bên trong tầm nhỏ mà không xoay ngực."),
    control: t("Trở lại vị trí cao có kiểm soát, không giật qua bên đối diện."),
    mistakes: [mistake("Kéo bằng tay và nhún vai", "Để tay yên và chuyển động qua thân."), mistake("Xoay thân kèm nghiêng", "Giữ ngực hướng trước, thu nhỏ tầm.")],
    gear: {
      dumbbell: gear(t("Cầm một tạ bên hông và đặt chân vững."), t("Để tạ trượt cạnh đùi khi nghiêng rồi đứng lại, không kéo vai lên.")),
      cable: gear(t("Đứng cạnh ròng rọc thấp, cầm tay cầm ở bên gần máy."), t("Nghiêng ra xa trong tầm ngắn và từ từ nhường lực cáp khi trở về."), undefined, "low"),
      machine: gear(t("Chỉ dùng máy có chuyển động nghiêng bên; chỉnh đệm và chốt theo sơ đồ trên máy."), t("Theo cung bên của máy, giữ hông trên ghế và không xoay."), "sit", undefined, { trunk: [90, 70] })
    }
  },
  farmer_carry: {
    references: [ace("Farmer’s Carry", "359/farmer-s-carry")], motion: { position: "split", joint: "wrist", start: [-91, -91], end: [-89, -89], error: [-50, -48], legs: [[-74, -109], [-103, -69]], trunk: [90, 89], hold: true, errors: [{ arm: [-50, -48] }, { torso: 69 }] },
    setup: t("Dọn đường đi, nhấc tải bằng hông và gối, đứng cao trước khi bước."),
    effort: t("Bước ngắn đều, giữ tải sát thân và thở đều khi đi."),
    control: t("Dừng hẳn trước khi đặt tải xuống với hông và gối gập."),
    mistakes: [mistake("Vung tay làm tải lắc", "Bước chậm, giữ tay dài và tải cạnh hông."), mistake("Nghiêng người về một bên", "Giảm tải hoặc quãng đường để giữ sườn cân trên hông.")],
    gear: {
      dumbbell: gear(t("Đặt hai tạ cạnh chân và nhấc cân hai bên."), t("Giữ tạ khỏi chạm đùi; đặt xuống nếu tay nắm yếu.")),
      kettlebell: gear(t("Nắm giữa quai hai tạ ấm, bắt đầu từ sàn hoặc bục chắc."), t("Giữ tạ ấm yên cạnh hông, không để quai xoay trong tay.")),
      trap_bar: gear(t("Đứng giữa khung, dùng hai tay cầm cùng độ cao và chừa chỗ khi quay."), t("Giữ khung cân và quay bằng nhiều bước nhỏ.")),
      barbell: gear(t("Chỉ dùng cặp thanh tay xách cân nhau; dọn lối rộng theo chiều dài thanh."), t("Giữ hai thanh ngang, tránh xoay gấp và đặt cả hai xuống cùng lúc."))
    }
  }
});
