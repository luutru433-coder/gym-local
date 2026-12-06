import { compose, gear, mistake, type Family } from "./compose";
import { t } from "./movements/shared";
import { nsca } from "./references";

const hinge: Family["motion"] = { position: "stand", joint: "spine", start: [-91, -89], end: [-61, -105], error: [-38, -118], legs: [[-91, -89], [-61, -105]], trunk: [90, 34], lowerFirst: true };

export const hingeGuides = compose({
  deadlift: {
    references: [nsca("§2.4 Deadlift")], motion: { ...hinge, legs: [[-55, -106], [-91, -89]], trunk: [39, 90], lowerFirst: false },
    setup: t("Đặt tải gần giữa bàn chân; gập hông, nắm chắc và gồng thân.", "Set the load close to midfoot, hinge, grip securely and brace."),
    effort: t("Đạp sàn và duỗi hông với tải sát thân, đứng thẳng không ngửa lưng.", "Push the floor away and extend the hips with the load close, finishing tall without leaning back."),
    control: t("Gập hông trước, rồi gập gối khi tải qua gối để đặt xuống.", "Hinge back first, then bend your knees after the load clears them."),
    mistakes: [mistake("Tải trôi xa chân", "Load drifting away", "Giữ tải gần mà không quệt vào gối.", "Keep the load close without dragging it into the knees."), mistake("Giật người khỏi sàn", "Jerking the floor start", "Căng người trước khi kéo và bắt đầu êm.", "Establish tension before lifting and start smoothly.")],
    gear: {
      dumbbell: gear(t("Đặt tạ hai bên bàn chân và dùng kê cao nếu không với được lưng ổn định.", "Set bells beside the feet and elevate them if you can't reach with a steady back."), t("Đẩy sàn, giữ tạ cạnh cẳng chân rồi đặt xuống có kiểm soát.", "Push through the floor, keep the bells near the shins and set them down under control.")),
      smith: gear(t("Hạ thanh đến chốt phù hợp, đứng để rail không ép tải ra trước.", "Set the bar to suitable stops and stand so the rails don't force the load forward."), t("Đẩy lên theo ray, dừng mỗi rep có kiểm soát trước khi kéo lại.", "Drive up along the rail and settle under control before the next rep.")),
      trap_bar: gear(t("Đứng giữa khung, chọn tay cầm cao nếu khó với xuống, nắm giữa tay cầm.", "Stand centered inside the frame; use high handles if more accessible and grip their centers."), t("Nâng cả hai bên khung cùng lúc và đặt xuống cân.", "Raise both sides of the frame together and set it down level."))
    }
  },
  romanian_deadlift: {
    references: [nsca("§2.3 Romanian Deadlift; §5.3 Single-Leg Kettlebell Romanian Deadlift")], motion: hinge,
    setup: t("Bắt đầu đứng cao, mở khóa nhẹ đầu gối và giữ tải sát đùi.", "Start tall with soft knees and the load close to the thighs."),
    effort: t("Đẩy hông ra sau đến khi căng gân kheo mà lưng còn vững, rồi duỗi hông.", "Reach hips back until the hamstrings are loaded without losing back position; then extend the hips."),
    control: t("Hạ bằng hông, không cố chạm sàn hoặc ngồi xổm xuống.", "Guide the descent with the hips; don't chase the floor or squat down."),
    mistakes: [mistake("Gập gối nhiều dần", "Turning the hinge into a squat", "Giữ độ gập gối nhẹ tương đối ổn định.", "Keep a small, fairly steady bend in the knees."), mistake("Với quá sâu rồi gập lưng", "Rounding to reach lower", "Dừng tại tầm căng gân kheo còn giữ được thân.", "Stop at the hamstring stretch you can control.")],
    gear: {
      smith: gear(t("Đặt chốt và đứng cách thanh sao cho ray giữ tạ sát đùi.", "Set the stops and stand where the track keeps the bar close to the thighs."), t("Đẩy hông ra sau trong khi thanh chạy theo ray, không cố xuống sâu hơn.", "Sit the hips back as the bar travels; don't force a deeper range.")),
      cable: gear(t("Đối diện ròng rọc thấp, dùng thanh ngắn và lùi đủ lực căng.", "Face a low pulley with a straight handle and step back to take up slack."), t("Giữ tay dài và hông ra sau, không để cáp kéo ngực về trước.", "Keep arms long and send hips back; don't let the cable pull your chest forward."), undefined, "low"),
      resistance_band: gear(t("Đứng giữa dây, nắm hai đầu sát đùi và thử lực nhẹ.", "Stand on the center, grip both ends close to the thighs and start with light tension."), t("Duỗi hông khi dây căng dần; đưa hông ra sau từ từ khi hạ.", "Extend the hips against rising tension and hinge back gently on return."), undefined, "foot")
    }
  },
  hip_thrust: {
    references: [nsca("§2.10 Barbell Hip Thrust; §2.11 Single-Leg Dumbbell Hip Thrust")], motion: { position: "hipThrust", joint: "hip", start: [-37, -100], end: [-5, -89], error: [14, -84], trunk: [148, 180], errors: [{ torso: 187, round: -13 }, { head: -32, round: -13 }] },
    setup: t("Tựa lưng trên chắc, đặt cả bàn chân xuống và giữ cằm nhẹ cúi.", "Set a stable upper-back support, plant both feet and tuck the chin slightly."),
    effort: t("Đẩy hông lên bằng mông, dừng khi vai, hông và gối gần thẳng hàng.", "Extend through the hips using the glutes; stop close to a shoulder–hip–knee line."),
    control: t("Hạ hông chậm, giữ tải và ghế không xê dịch.", "Lower slowly while keeping the load and bench stable."),
    mistakes: [mistake("Đẩy hông quá cao", "Overextending at the top", "Dừng ở hông duỗi thay vì ưỡn lưng.", "Stop at hip extension instead of arching the back."), mistake("Ngửa cổ và sườn", "Throwing the head and ribs back", "Nhìn về trước, giữ cằm và sườn ổn định.", "Look ahead and steady the chin and ribs.")],
    gear: {
      dumbbell: gear(t("Kê tạ ngang nếp hông, giữ chắc hai tay và dùng đệm nếu cần.", "Set a bell across the hip crease, holding it securely with both hands and padding as needed."), t("Đẩy qua cả bàn chân; không để tạ lăn sang bên.", "Drive through both feet without letting the dumbbell roll sideways.")),
      smith: gear(t("Cố định ghế dưới ray; dùng đệm thanh và đặt chốt an toàn.", "Secure the bench under the track, pad the bar and set stops."), t("Đặt thanh ở nếp hông và duỗi theo ray, không để ghế trượt.", "Keep the bar at the hip crease and follow the rail without moving the bench.")),
      machine: gear(t("Chỉnh đệm lưng, bàn chân và đai chịu lực trên nếp hông.", "Adjust the back pad, foot platform and restraint across the hip crease."), t("Đẩy hông lên theo cung máy, giảm tốc trước khi đệm chạm điểm dừng.", "Extend along the machine arc and slow down before the stop.")),
      resistance_band: gear(t("Buộc hai đầu dây thấp hai bên ghế và đặt phần giữa qua hông.", "Secure both ends low on either side of the bench and run the band across the hips."), t("Giữ dây thấp ở nếp hông khi nhấc, kiểm soát lực kéo khi hạ.", "Keep the band low across the hips and control its pull down."), undefined, "behindLow")
    }
  },
  good_morning: {
    references: [nsca("§2.15 Good Morning")], motion: hinge,
    setup: t("Giữ tải trên lưng trên hoặc dùng tay hỗ trợ, gồng nhẹ trước khi gập hông.", "Support the load on the upper back or use the arms for balance; brace before hinging."),
    effort: t("Đẩy hông ra sau rồi dùng mông và gân kheo để đứng.", "Reach the hips back, then extend with glutes and hamstrings."),
    control: t("Giữ gối hơi gập; hạ đến tầm lưng không phải tròn thêm.", "Keep the knees soft and hinge only as far as your back stays controlled."),
    mistakes: [mistake("Gập gối thành squat", "Squatting instead of hinging", "Đẩy hông về sau với gối mềm, không hạ gối tới trước.", "Send the hips back with soft knees rather than driving the knees forward."), mistake("Gập lưng dưới tải", "Rounding under the load", "Giảm tầm hoặc tải và giữ cổ theo lưng.", "Shorten range or reduce load and keep your neck aligned.")],
    gear: {
      barbell: gear(t("Đặt thanh trên cơ lưng trên từ giá, không đặt lên đốt cổ.", "Unrack onto the upper-back muscles, not the neck."), t("Giữ thanh chắc trên lưng, không cố hạ thân song song sàn.", "Keep the bar pinned to your back and don't force the torso to parallel.")),
      smith: gear(t("Đặt thanh trên lưng trên, canh vị trí chân và đặt chốt chặn.", "Support the bar on the upper back, position the feet and set the stops."), t("Thử vài rep nhẹ trước; nếu ray ép lưng gập, giảm tầm.", "Test light reps first; shorten the range if the track forces rounding.")),
      resistance_band: { ...gear(t("Đứng trên dây dài, vòng dây ngang lưng trên và giữ khỏi cổ.", "Stand on a long loop, place it across the upper back and keep it off your neck."), t("Đứng lên êm khi dây căng; kiểm soát khi hông lùi.", "Rise smoothly as tension increases and control the hinge back."), undefined, "foot"), attachment: "shoulder" },
      bodyweight: gear(t("Bắt chéo tay trước ngực hoặc đặt tay lên hông, chân rộng thoải mái.", "Cross the arms or put hands on hips and stand at a comfortable width."), t("Lùi hông như chạm tường phía sau; siết mông để đứng.", "Reach your hips toward an imaginary wall behind you and squeeze glutes to stand."))
    }
  },
  nordic_curl: {
    references: [nsca("§2.13 Nordic Hamstring Curl")], motion: { position: "kneel", joint: "hip", start: [-90, 180], end: [-146, 180], error: [-109, 180], trunk: [90, 34] },
    setup: t("Đệm gối và cố định cổ chân; giữ đầu, hông và gối cùng đường.", "Pad the knees and secure the ankles; line up the head, hips and knees."),
    effort: t("Hạ người từ gối chậm, đỡ bằng tay khi cần rồi trở về.", "Lower from the knees slowly; use your hands as needed to catch and return."),
    control: t("Chỉ hạ đến tầm còn hãm được; bắt đầu với tầm ngắn.", "Lower only as far as you can brake; start with a short range."),
    mistakes: [mistake("Gập mạnh ở hông", "Breaking sharply at the hips", "Giữ mông hơi căng và tập tầm ngắn hơn.", "Keep light glute tension and use a shorter range."), mistake("Rơi tự do về sàn", "Falling toward the floor", "Dùng tay đỡ hoặc tăng trợ lực trước khi mất kiểm soát.", "Catch with your hands or add assistance before losing control.")],
    gear: {
      bodyweight: gear(t("Dùng đệm và nhờ bạn giữ cổ chân chắc, hoặc dùng điểm neo được thiết kế cho bài này.", "Pad the knees and use a partner or an anchor designed for the exercise."), t("Đặt tay sẵn để đỡ thân, đừng cố giữ thêm khi đã mất lực.", "Have the hands ready to catch; don't fight through loss of control.")),
      machine: gear(t("Chỉnh đệm gối và chặn gót máy Nordic cho vừa trước khi quỳ.", "Set the Nordic station's knee pad and heel restraint before kneeling."), t("Kiểm tra gót không nhấc, dùng điểm tựa nếu cần đứng dậy.", "Check that the heels stay secure and use support to return if needed.")),
      resistance_band: { ...gear(t("Neo dây trên cao phía sau và vòng qua ngực, tránh cổ; vẫn cố định cổ chân.", "Anchor the band high behind you and across the chest, away from the neck; secure the ankles too."), t("Để dây hỗ trợ ở vùng khó rồi tăng biên độ dần.", "Let the band assist through the difficult range and progress depth gradually."), undefined, "behindHigh"), attachment: "spine" }
    }
  }
});
