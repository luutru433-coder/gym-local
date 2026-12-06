import { compose, gear, mistake } from "./compose";
import { t } from "./movements/shared";
import { nsca, ace, exrx } from "./references";

export const coreGuides = compose({
  plank: {
    references: [nsca("§4.3 Front Plank")], motion: { position: "floor", joint: "spine", start: [-93, 10], end: [-93, 10], error: [-63, 25], hold: true, trunk: [11, 11], pose: { arm: [-90, 2] }, errors: [{ round: 12 }, { torso: 22, round: -14 }] },
    setup: t("Đặt khuỷu dưới vai, duỗi thân từ đầu đến gót.", "Put elbows under shoulders and extend from head to heels."),
    effort: t("Siết nhẹ mông và bụng, giữ lưng không võng trong khi thở đều.", "Engage the glutes and abs lightly, hold alignment and breathe steadily."),
    control: t("Hạ gối khi không giữ được đường thân hoặc không thở đều.", "Lower the knees when you lose alignment or cannot breathe steadily."),
    mistakes: [mistake("Vai sụp xuống", "Shoulders sinking", "Đẩy cẳng tay xuống sàn và giữ cổ dài.", "Press through the forearms and keep the neck long."), mistake("Hông võng", "Hips sagging", "Siết mông và rút ngắn thời gian giữ.", "Squeeze the glutes and use a shorter hold.")],
    gear: {
      resistance_band: gear(t("Vòng dây dài qua lưng trên, giữ hai đầu dưới cẳng tay để dây không tuột.", "Loop a long band across the upper back and pin both ends securely under the forearms."), t("Đẩy sàn ra xa, thở đều trong khi giữ chống lực dây.", "Push the floor away and breathe steadily against the band."))
    }
  },
  crunch: {
    references: [nsca("§4.2 Abdominal Crunch; §4.7 Abdominal Crunch (Machine)")], motion: { position: "kneel", joint: "elbow", start: [52, 160], end: [-14, 92], error: [20, 156], trunk: [83, 40], errors: [{ head: -40 }, { torso: 26, round: -10 }] },
    setup: t("Giữ hông tương đối yên và để cổ nối dài với thân.", "Hold the pelvis relatively still and keep the neck in line with the trunk."),
    effort: t("Đưa sườn về xương chậu bằng cách cuộn phần thân trên.", "Curl the upper trunk to draw your ribs toward the pelvis."),
    control: t("Mở thân trở về chậm mà không kéo cổ hoặc ưỡn mạnh.", "Uncurl slowly without pulling the neck or forcing extension."),
    mistakes: [mistake("Kéo đầu bằng tay", "Tugging on the head", "Giữ tay yên; để thân tạo chuyển động.", "Keep the hands still and let the trunk create the motion."), mistake("Gập hông thay vì cuộn bụng", "Hinging instead of curling", "Ổn định hông và thử biên độ ngắn.", "Keep the hips steady and use a smaller range.")],
    gear: {
      cable: gear(t("Quỳ đối diện ròng rọc cao, giữ dây thừng cạnh hai bên đầu.", "Kneel facing a high pulley with the rope held beside the head."), t("Cuộn sườn xuống trong khi tay giữ dây yên; tránh kéo bằng tay.", "Curl the ribs down with hands steady instead of pulling the rope with the arms."), undefined, "high"),
      machine: gear(t("Chỉnh ghế để đệm hoặc tay cầm ngang ngực theo sơ đồ máy.", "Set the seat so the pad or handles meet the chest as the machine shows."), t("Cuộn người vào đệm, không vung tay hoặc nhấc hông khỏi ghế.", "Curl into the pad without swinging the arms or lifting the hips."), "sit"),
      resistance_band: gear(t("Kiểm tra điểm neo cao chắc chắn; quỳ và giữ hai đầu cạnh vai.", "Check the high anchor, kneel and hold the ends beside your shoulders."), t("Cuộn sườn xuống và hãm dây khi duỗi thân trở lại.", "Curl your ribs down and slow the band's recoil as you uncurl."), undefined, "high")
    }
  },
  leg_raise: {
    references: [ace("Reverse Crunch (pelvic control)", "76/reverse-crunch")], motion: { position: "supine", joint: "hip", start: [-168, -178], end: [97, 91], error: [131, 88], trunk: [3, 3] },
    setup: t("Ổn định sườn và xương chậu; có thể gập gối để giảm đòn bẩy.", "Set the rib cage and pelvis; bend the knees to shorten the lever as needed."),
    effort: t("Nâng chân với bụng căng nhẹ; không vung chân để lấy đà.", "Lift the legs with light abdominal tension rather than swinging them."),
    control: t("Hạ chậm tới điểm ngay trước khi lưng mất kiểm soát.", "Descend only as far as you can control your low back."),
    mistakes: [mistake("Vung chân quá đầu", "Throwing the legs overhead", "Nâng chậm, dùng tầm ngắn hơn hoặc gập gối.", "Lift slowly; shorten the range or bend your knees."), mistake("Lưng võng khi hạ", "Arching the back on the way down", "Dừng hạ sớm hơn và giữ sườn ổn định.", "Stop the descent earlier and steady the ribs.")],
    gear: {
      bodyweight: gear(t("Nằm ngửa trên thảm, tay bên thân; bắt đầu với gối hơi gập.", "Lie on a mat with hands by your sides and knees slightly bent."), t("Nâng hai chân không lấy đà; gập gối thêm nếu lưng võng.", "Lift both legs smoothly; bend the knees more if your back arches.")),
      cable: gear(t("Nằm quay chân về ròng rọc thấp, dùng vòng cổ chân chắc.", "Lie with feet toward a low pulley using secure ankle attachments."), t("Giữ xương chậu yên khi cáp kéo chân về dưới.", "Keep the pelvis steady as the cable draws the legs down."), undefined, "behindLow"),
      machine: gear(t("Tựa lưng và cẳng tay vào ghế nâng gối; giữ vai không sụp.", "Support your back and forearms on the knee raise station and keep shoulders from sinking."), t("Đưa gối lên rồi hạ chậm đến yên, không đu người.", "Raise your knees and lower to stillness instead of swinging."), "kneeStation", undefined, { start: [-89, -90], end: [1, -82], error: [36, -76], trunk: [90, 90] })
    }
  },
  rotation: {
    references: [nsca("§4.13 Woodchop; §4.14 Russian Twist"), ace("Standing Wood Chop", "108/standing-wood-chop")], motion: { position: "front", joint: "wrist", start: [36, 21], end: [168, 159], error: [-47, 22], trunk: [88, 93] },
    setup: t("Căn hông và sườn thoải mái, giữ tải trước thân.", "Set your pelvis and rib cage comfortably and hold the resistance in front."),
    effort: t("Xoay có kiểm soát từ thân; để bàn chân xoay theo nếu thực hiện đứng.", "Turn from the torso under control; let the feet pivot when standing."),
    control: t("Trở về từ từ; không ép lưng dưới xoắn đến cuối tầm.", "Unwind slowly without forcing the low back into end-range rotation."),
    mistakes: [mistake("Vung bằng tay", "Swinging the arms", "Giữ tay theo ngực và hạ tải.", "Move the hands with the chest and lighten the load."), mistake("Vặn mạnh với hông bị khóa", "Forcing rotation against a fixed pelvis", "Cho chân xoay khi đứng hoặc giảm tầm khi ngồi có đệm.", "Let the feet pivot when standing or shorten range in a supported seat.")],
    gear: {
      cable: gear(t("Đứng nghiêng với ròng rọc ngang ngực và cầm một tay cầm bằng hai tay.", "Stand side-on to a chest-height pulley and hold one handle with both hands."), t("Xoay ra xa neo, cho chân quay theo trước khi trở về.", "Turn away from the pulley and pivot through the feet before returning."), undefined, "mid"),
      resistance_band: gear(t("Neo dây chắc ngang sườn, đứng ngang và lùi đến khi hơi căng.", "Secure the band at rib height, stand sideways and step out until lightly taut."), t("Xoay chậm khi dây căng lên, không để dây kéo giật chiều ngược.", "Turn smoothly into rising tension and resist a snap back."), undefined, "mid"),
      machine: gear(t("Chỉnh đệm và điểm bắt đầu ở tầm xoay nhỏ, ổn định hông theo hướng dẫn.", "Adjust pads and start position to a small range and secure hips as instructed."), t("Xoay nhẹ trong cung máy, không ép quá chốt hoặc tầm thoải mái.", "Turn gently along the lever arc without forcing the stops or your range."), "sit"),
      dumbbell: gear(t("Ngồi chắc, gối gập và giữ một tạ nhẹ trước sườn.", "Sit securely with knees bent and hold a light bell in front of the ribs."), t("Xoay ngực nhẹ mỗi bên; chọn tầm nhỏ thay vì lắc tạ từ bên này sang bên kia.", "Turn your chest slightly each way instead of swinging the bell side to side."), "sit")
    }
  },
  anti_rotation: {
    references: [nsca("§4.12 Pallof Press")], motion: { position: "stand", joint: "elbow", start: [-62, 64], end: [3, 9], error: [38, 25] },
    setup: t("Đứng ngang lực kéo, xếp sườn trên hông và giữ đầu gối mềm.", "Stand side-on to the pull with ribs over hips and knees soft."),
    effort: t("Đưa tay thẳng ra trước, giữ thân hướng nguyên về trước.", "Press hands straight out without letting the trunk turn."),
    control: t("Kéo tay về ngực từ từ, vẫn chống xoay.", "Draw hands back to the chest slowly without giving up the brace."),
    mistakes: [mistake("Tay lệch về neo", "Hands drifting toward the anchor", "Đưa tay ra giữa ngực và giảm lực kéo.", "Keep the hands centered and use less resistance."), mistake("Hông xoay theo lực kéo", "Pelvis turning toward the pull", "Ổn định cả hai chân và rút ngắn tầm tay.", "Plant both feet and shorten the reach.")],
    gear: {
      cable: gear(t("Đặt ròng rọc ngang ngực và nắm tay cầm bằng hai tay, đứng ngang máy.", "Set the pulley at chest height and hold the handle with both hands, side-on to the station."), t("Giữ đường đẩy thẳng trước ngực, không để cáp kéo vai xoay.", "Keep the press straight ahead instead of letting the cable turn your shoulders."), undefined, "mid"),
      resistance_band: gear(t("Neo dây ngang ngực, bước sang bên đến khi dây vừa căng.", "Secure the band at chest height and step sideways to take up slack."), t("Nhấn tay ra trong khi chống lực tăng; đưa về êm, không giật.", "Press into rising tension and return smoothly without a snap."), undefined, "mid")
    }
  },
  side_bend: {
    references: [exrx("Cable Side Bend", "Obliques/CBSideBend")], motion: { position: "side", joint: "spine", start: [-89, -89], end: [-89, -89], error: [-6, -12], trunk: [90, 71] },
    setup: t("Đứng hoặc ngồi cao, hông hướng thẳng và giữ tải sát.", "Stand or sit tall, keep hips square and hold the resistance close."),
    effort: t("Nghiêng sườn sang một bên trong tầm nhỏ mà không xoay ngực.", "Tilt the rib cage sideways in a small range without rotating the chest."),
    control: t("Trở lại vị trí cao có kiểm soát, không giật qua bên đối diện.", "Return upright under control without jerking past center."),
    mistakes: [mistake("Kéo bằng tay và nhún vai", "Pulling with the arm and shrugging", "Để tay yên và chuyển động qua thân.", "Keep the arm quiet and move from the trunk."), mistake("Xoay thân kèm nghiêng", "Twisting as you bend", "Giữ ngực hướng trước, thu nhỏ tầm.", "Face the chest forward and shorten the range.")],
    gear: {
      dumbbell: gear(t("Cầm một tạ bên hông và đặt chân vững.", "Hold one bell at your side and plant both feet."), t("Để tạ trượt cạnh đùi khi nghiêng rồi đứng lại, không kéo vai lên.", "Let the bell slide beside the thigh and stand tall again without shrugging.")),
      cable: gear(t("Đứng cạnh ròng rọc thấp, cầm tay cầm ở bên gần máy.", "Stand beside a low pulley and grip the handle on the near side."), t("Nghiêng ra xa trong tầm ngắn và từ từ nhường lực cáp khi trở về.", "Bend away in a short range and ease back against the cable."), undefined, "low"),
      machine: gear(t("Chỉ dùng máy có chuyển động nghiêng bên; chỉnh đệm và chốt theo sơ đồ trên máy.", "Use a machine designed for side bending; set the pads and stops using its diagram."), t("Theo cung bên của máy, giữ hông trên ghế và không xoay.", "Follow its lateral arc with hips on the seat and no twisting."), "sit", undefined, { trunk: [90, 70] })
    }
  },
  farmer_carry: {
    references: [ace("Farmer’s Carry", "359/farmer-s-carry")], motion: { position: "split", joint: "wrist", start: [-91, -91], end: [-89, -89], error: [-50, -48], legs: [[-74, -109], [-103, -69]], trunk: [90, 89], hold: true, errors: [{ arm: [-50, -48] }, { torso: 69 }] },
    setup: t("Dọn đường đi, nhấc tải bằng hông và gối, đứng cao trước khi bước.", "Clear a path, pick up the load using hips and knees, and stand tall before walking."),
    effort: t("Bước ngắn đều, giữ tải sát thân và thở đều khi đi.", "Take even, short steps with the load close and breathe steadily as you walk."),
    control: t("Dừng hẳn trước khi đặt tải xuống với hông và gối gập.", "Come to a stop before setting down by bending hips and knees."),
    mistakes: [mistake("Vung tay làm tải lắc", "Letting the load swing", "Bước chậm, giữ tay dài và tải cạnh hông.", "Walk slower with long arms and the load near the hips."), mistake("Nghiêng người về một bên", "Leaning sideways", "Giảm tải hoặc quãng đường để giữ sườn cân trên hông.", "Use less load or distance to keep the ribs centered over the pelvis.")],
    gear: {
      dumbbell: gear(t("Đặt hai tạ cạnh chân và nhấc cân hai bên.", "Start with a bell by each foot and lift them evenly."), t("Giữ tạ khỏi chạm đùi; đặt xuống nếu tay nắm yếu.", "Keep the bells clear of the thighs and set them down if grip fades.")),
      kettlebell: gear(t("Nắm giữa quai hai tạ ấm, bắt đầu từ sàn hoặc bục chắc.", "Grip each kettlebell handle at the center and start from floor or stable blocks."), t("Giữ tạ ấm yên cạnh hông, không để quai xoay trong tay.", "Keep the bells still beside your hips without letting the handles rotate.")),
      trap_bar: gear(t("Đứng giữa khung, dùng hai tay cầm cùng độ cao và chừa chỗ khi quay.", "Stand centered in the frame, use equal-height handles and leave room for turns."), t("Giữ khung cân và quay bằng nhiều bước nhỏ.", "Keep the frame level and take several small steps to turn.")),
      barbell: gear(t("Chỉ dùng cặp thanh tay xách cân nhau; dọn lối rộng theo chiều dài thanh.", "Use a matched pair of carry bars and clear a path wide enough for their length."), t("Giữ hai thanh ngang, tránh xoay gấp và đặt cả hai xuống cùng lúc.", "Keep both bars level, avoid sharp turns and set both down together."))
    }
  }
});
