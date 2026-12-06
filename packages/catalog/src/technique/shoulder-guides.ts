import { compose, gear, mistake } from "./compose";
import { t } from "./movements/shared";
import { nsca, exrx } from "./references";

export const shoulderGuides = compose({
  overhead_press: {
    references: [nsca("§3.22 Shoulder Press; §§3.23–3.24 Seated Barbell and Dumbbell Shoulder Press")], motion: { position: "stand", joint: "elbow", start: [-20, 88], end: [83, 90], error: [45, 40] },
    setup: t("Giữ cổ tay trên khuỷu và sườn trên hông.", "Stack wrists over elbows and ribs over hips."),
    effort: t("Đẩy lên qua vai mà không nhún gối hay ưỡn lưng.", "Press overhead without dipping the knees or arching the back."),
    control: t("Hạ về ngang vai cùng tốc độ hai bên.", "Lower toward shoulder height evenly."),
    mistakes: [
      mistake("Tạ trôi ra trước", "Weight drifting forward", "Đưa tay về trên vai trong tầm kiểm soát.", "Finish over the shoulders within a controlled range."),
      mistake("Sườn bật lên", "Ribs flaring", "Gồng nhẹ bụng và giảm tải.", "Brace the abdomen lightly and reduce resistance.")
    ],
    gear: {
      smith: gear(t("Chỉnh ghế dưới ray, canh thanh qua trước mặt và đặt chốt.", "Align the seat so the bar passes in front of the face; set the stops."), t("Đẩy theo ray, không trượt hông ra trước.", "Press along the tracks without sliding your hips forward."), "sit"),
      machine: gear(t("Chỉnh ghế để tay cầm ngay trên vai khi bắt đầu.", "Set the seat so the handles start just above the shoulders."), t("Ấn lưng vào đệm, đẩy hai cần cùng lúc.", "Stay against the pad and press both arms evenly."), "sit"),
      cable: gear(t("Đứng giữa hai ròng rọc thấp; đưa tay cầm lên vai.", "Stand between low pulleys and bring both handles to shoulder height."), t("Đẩy lên, không để cáp kéo khuỷu xuống quá tầm.", "Press overhead; don't let the cables pull the elbows below your range."), "split", "low"),
      resistance_band: gear(t("Đạp giữa dây dưới cả hai chân; cầm hai đầu ngang vai.", "Pin the center of the band under both feet and hold the ends at shoulder height."), t("Đẩy lên với lực căng đều; hạ tay để dây không giật.", "Press against even tension; lower without a snap."), "stand", "foot")
    }
  },
  lateral_raise: {
    references: [nsca("§3.26 Lateral Shoulder Raise")], motion: { position: "front", joint: "shoulder", start: [-82, -88], end: [-3, 5], error: [34, 72] },
    setup: t("Giữ ngực và hông hướng trước, khuỷu mềm.", "Face forward through the chest and hips with soft elbows."),
    effort: t("Dẫn khuỷu ra bên và hơi ra trước trong tầm thoải mái.", "Lead out and slightly forward with your elbows in a comfortable range."),
    control: t("Hạ tay từ từ, không thả rơi qua đoạn cuối.", "Lower slowly through the last part rather than dropping the arms."),
    mistakes: [
      mistake("Nâng bằng cách nhún vai", "Shrugging to raise the arms", "Dừng thấp hơn và giữ cổ thoải mái.", "Stop a little lower and keep the neck relaxed."),
      mistake("Vung thân", "Swinging the torso", "Dùng mức tải không cần nghiêng người để nâng.", "Use a resistance you can raise without leaning.")
    ],
    gear: {
      cable: gear(t("Đứng cạnh ròng rọc thấp, cầm bằng tay xa máy.", "Stand beside a low pulley and grip with the outside hand."), t("Kéo ra bên mà không xoay ngực theo cáp.", "Raise to the side without turning toward the cable."), undefined, "low"),
      machine: gear(t("Chỉnh ghế để trục máy ngang vai và khuỷu tựa đệm.", "Adjust the seat to align the shoulder pivot and place elbows on the pads."), t("Đẩy bằng khuỷu cho hai đệm đi lên đều.", "Drive through the elbows so the two pads rise evenly."), "sit", undefined, { start: [-82, 20], end: [0, 40], error: [35, 70] }),
      resistance_band: gear(t("Giẫm lên giữa dây và giữ hai đầu ở ngang đùi.", "Pin the band's center under your feet and hold both ends beside your thighs."), t("Đẩy ra xa khi dây căng nhất, không rướn lên cuối rep.", "Reach out against rising tension without hitching at the top."), undefined, "foot")
    }
  },
  rear_delt_fly: {
    references: [nsca("§3.27 Bent-Over Lateral Raise"), exrx("Cable Isolateral Reverse Fly", "DeltoidPosterior/CBStandingReverseFly")], motion: { position: "front", joint: "shoulder", start: [-65, -85], end: [9, 13], error: [-63, 50] },
    setup: t("Giữ khuỷu hơi cong và cổ dài, không nhún vai.", "Keep a soft elbow bend and a long neck without shrugging."),
    effort: t("Mở cánh tay sang hai bên đến khi vai vẫn thoải mái.", "Open the upper arms out to the sides only as far as comfortable."),
    control: t("Khép tay chậm và để bả vai chuyển động tự nhiên.", "Let the shoulder blades move naturally as you return slowly."),
    mistakes: [
      mistake("Kéo bằng khuỷu gập nhiều", "Turning the fly into a row", "Duy trì độ gập khuỷu ổn định.", "Keep the same soft elbow bend."),
      mistake("Hất ngực để mở tay", "Throwing the chest up", "Giữ thân ổn định; giảm tải.", "Hold the torso steady and lighten the resistance.")
    ],
    gear: {
      cable: gear(t("Đứng giữa hai ròng rọc ngang vai và cầm chéo tay.", "Stand between shoulder-height pulleys and take the opposite handles."), t("Mở hai tay từ trước ngực ra bên, không kéo cáp bằng xoay thân.", "Sweep both handles out without using torso rotation."), undefined, "mid"),
      machine: gear(t("Quay mặt về đệm ngực, chỉnh tay cầm ngang vai.", "Face the chest pad and align the handles with the shoulders."), t("Giữ ngực trên đệm khi mở và khép cần máy.", "Stay against the chest pad throughout the arc."), "sit"),
      resistance_band: gear(t("Neo dây ngang vai phía trước và lùi để có lực căng nhẹ.", "Fix the band in front at shoulder height and step back until lightly taut."), t("Tách hai đầu dây, đừng thả để dây kéo hai tay chạm nhau.", "Separate both ends; resist the band as it draws the hands together."), undefined, "mid")
    }
  },
  front_raise: {
    references: [nsca("§3.28 Front Shoulder Raise")], motion: { position: "stand", joint: "shoulder", start: [-80, -86], end: [6, 8], error: [62, 69] },
    setup: t("Giữ gối mềm và tay hơi cong, cổ tay theo cẳng tay.", "Soften the knees and elbows and align wrists with forearms."),
    effort: t("Nâng tay về trước bằng vai, tới khoảng ngang vai hoặc thấp hơn nếu cần.", "Lift from the shoulders to about shoulder height or a little below."),
    control: t("Hạ thành cung chậm, không bật lại từ đùi.", "Lower in a slow arc instead of bouncing off the thighs."),
    mistakes: [
      mistake("Nâng quá tầm dễ chịu", "Lifting past a comfortable range", "Dừng khi vai bắt đầu nhô hoặc thân nghiêng.", "Stop before the shoulders hitch or the torso leans."),
      mistake("Ngả lưng lấy đà", "Leaning back for leverage", "Siết bụng nhẹ, chọn tải thấp hơn.", "Lightly brace the trunk and use less resistance.")
    ],
    gear: {
      dumbbell: gear(t("Bắt đầu với tạ trước đùi; có thể làm từng tay.", "Start with the bells in front of the thighs; work one arm at a time if needed."), t("Giữ vai và hông cân khi nâng từng bên.", "Keep shoulders and hips square if alternating.")),
      cable: gear(t("Đứng quay lưng về ròng rọc thấp và cầm tay cầm cạnh đùi.", "Face away from a low pulley and hold the handle near your thigh."), t("Nâng tay về trước, hạ trước khi dây kéo tay ra sau quá xa.", "Raise forward and stop the return before the cable draws your arm far behind you."), undefined, "behindLow"),
      barbell: gear(t("Nắm thanh ngang vai trước đùi.", "Hold the bar in front of your thighs with a shoulder-width grip."), t("Nâng hai đầu thanh cùng độ cao, không bẻ cổ tay.", "Raise both ends evenly without bending the wrists.")),
      resistance_band: gear(t("Neo giữa dây dưới chân và giữ hai đầu trước đùi.", "Pin the band under your feet and hold the ends in front of the thighs."), t("Hạ chậm qua điểm dây bắt đầu chùng.", "Ease down through the point where the band begins to go slack."), undefined, "foot")
    }
  },
  upright_row: {
    references: [nsca("§3.25 Upright Row")], motion: { position: "front", joint: "elbow", start: [-75, -104], end: [9, -133], error: [50, -105] },
    setup: t("Giữ tải gần người, chọn độ rộng tay không gượng vai.", "Keep the load close and pick a grip that feels comfortable at the shoulders."),
    effort: t("Dẫn khuỷu lên và ra ngoài; dừng trước điểm vai bị kẹt hoặc đau.", "Lead the elbows up and out; stop before any shoulder pinching or pain."),
    control: t("Hạ theo cùng đường, cổ tay không gập mạnh.", "Lower along the same path without sharply bending the wrists."),
    mistakes: [
      mistake("Kéo khuỷu quá cao", "Pulling elbows too high", "Giảm tầm, không ép nâng vượt mức thoải mái.", "Shorten the range instead of forcing height."),
      mistake("Lấy đà bằng gối", "Bouncing through the knees", "Giữ gối mềm và tải nhẹ hơn.", "Keep the knees soft and choose less resistance.")
    ],
    gear: {
      barbell: gear(t("Nắm thanh trên tay, thử tay rộng hơn nếu vai bị gò.", "Take an overhand bar grip; try a wider grip if your shoulders feel crowded."), t("Kéo thanh sát thân đến dưới ngực nếu đó là tầm kiểm soát được.", "Keep the bar close and stop below the chest if that's your controlled range.")),
      cable: gear(t("Đứng gần ròng rọc thấp và dùng tay cầm ngang.", "Stand near a low pulley with a straight handle."), t("Kéo lên sát thân, đừng ngả ra sau để chống cáp.", "Pull close without leaning back against the cable."), undefined, "low"),
      dumbbell: gear(t("Cầm tạ trước mỗi đùi, tay có thể tự chỉnh độ rộng.", "Hold a bell in front of each thigh, letting your hands find their width."), t("Đưa hai tạ ra hơi xa nhau khi khuỷu đi lên nếu thoải mái hơn.", "Allow the bells to separate slightly as the elbows rise if that feels better.")),
      smith: gear(t("Canh vị trí đứng để thanh chạy sát người, đặt chốt dưới điểm đầu.", "Stand where the rails keep the bar close; set stops below your start height."), t("Theo ray, không nhích thân vào thanh khi kéo.", "Follow the track without shifting the torso into the bar.")),
      resistance_band: gear(t("Đứng giữa dây và chọn lực căng còn nhẹ lúc tay thấp.", "Stand on the center and choose light tension with hands down."), t("Dẫn khuỷu lên êm, không giật để qua đoạn dây căng.", "Lead with the elbows rather than jerking through peak band tension."), undefined, "foot")
    }
  },
  shrug: {
    references: [exrx("Dumbbell Shrug (shoulder elevation)", "TrapeziusUpper/DBShrug")], motion: { position: "stand", joint: "shoulder", start: [-87, -89], end: [-88, -90], error: [-56, 0], trunk: [88, 90] },
    setup: t("Đứng vững và để cánh tay dài, đầu giữ trung tính.", "Stand steadily with long arms and a neutral head."),
    effort: t("Nâng vai về phía tai bằng bả vai; không cuộn vai thành vòng.", "Elevate the shoulder blades toward the ears; don't roll the shoulders in circles."),
    control: t("Hạ hết lực nâng có kiểm soát mà không buông tải.", "Lower the shoulders gradually without dropping the load."),
    mistakes: [
      mistake("Gập khuỷu kéo tạ", "Curling the load", "Giữ khuỷu gần duỗi và dùng bả vai.", "Keep elbows nearly straight and move from the shoulder blades."),
      mistake("Rướn đầu ra trước", "Poking the head forward", "Giữ gáy dài và giảm tải nếu cần.", "Keep the neck long and reduce load if needed.")
    ],
    gear: {
      dumbbell: gear(t("Cầm hai tạ sát hai bên hông.", "Hold a dumbbell close to each side."), t("Nâng hai vai cùng lúc, không quệt tạ vào thân.", "Raise both shoulders together without brushing the torso.")),
      barbell: gear(t("Cầm thanh ngay trước đùi, tay đủ rộng tránh ma sát.", "Hold the bar in front of the thighs, wide enough to avoid dragging."), t("Đưa vai lên thẳng, thanh chỉ đi một đoạn ngắn.", "Lift the shoulders straight up; the bar travels only a short distance.")),
      smith: gear(t("Đặt thanh ở độ cao dễ mở móc, cài chốt.", "Set the bar at an easy unracking height and engage the stops."), t("Giữ thanh chạy theo ray mà không gập gối.", "Let it ride the rails without dipping the knees.")),
      machine: gear(t("Chỉnh bàn đứng hoặc ghế để nắm tay cầm mà không khom lưng.", "Adjust the platform or seat so you can reach the handles without rounding over."), t("Nâng bằng vai và hạ trước khi chồng tạ chạm mạnh.", "Move through the shoulders and lower without slamming the stack.")),
      cable: gear(t("Đứng gần ròng rọc thấp và nắm tay cầm bằng hai tay.", "Stand near the low pulley with both hands on the handle."), t("Nâng vai lên thay vì ngả người ra sau theo lực cáp.", "Lift the shoulders rather than leaning away from the cable."), undefined, "low")
    }
  }
});
