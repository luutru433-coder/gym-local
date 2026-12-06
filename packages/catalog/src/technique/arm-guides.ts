import { compose, gear, mistake, type Family } from "./compose";
import { t } from "./movements/shared";
import { nsca, exrx } from "./references";

const curl = { position: "stand", joint: "elbow", start: [-87, -84], end: [-89, 62], error: [-27, 76] } satisfies Family["motion"];
const pushdown = { ...curl, start: [-83, 42], end: [-87, -89], error: [-31, -71] } satisfies Family["motion"];

export const armGuides = compose({
  biceps_curl: {
    references: [nsca("§3.30 Barbell Biceps Curl; §3.33 Dumbbell Alternating Curl")], motion: curl,
    setup: t("Giữ khuỷu yên cạnh thân và cổ tay thẳng.", "Keep the elbows by your sides and wrists neutral."),
    effort: t("Gập khuỷu để đưa tay về vai; không đẩy khuỷu ra trước.", "Bend the elbows toward the shoulders without driving the upper arms forward."),
    control: t("Hạ đến gần duỗi trong tầm kiểm soát, không nảy ở dưới.", "Lower to comfortable extension without bouncing."),
    mistakes: [
      mistake("Đưa khuỷu tới trước", "Driving elbows forward", "Giữ phần cánh tay trên yên.", "Keep the upper arms still."),
      mistake("Vung lưng", "Swinging the back", "Giảm tải để thân đứng yên.", "Lighten the load until your trunk stays still.")
    ],
    gear: {
      cable: gear(t("Đứng trước ròng rọc thấp, nắm tay cầm ngửa.", "Face a low pulley with an underhand grip."), t("Cuốn lên không để lực kéo cáp làm vai nhô.", "Curl without letting the cable tug the shoulders forward."), undefined, "low"),
      machine: gear(t("Chỉnh ghế để khuỷu ngang trục máy, cánh tay tì đệm.", "Set the seat so elbows line up with the machine pivot and upper arms rest on the pad."), t("Giữ cánh tay trên áp đệm đến hết rep.", "Keep the upper arms on the pad for the full rep."), "sit"),
      resistance_band: gear(t("Đạp giữa dây, cầm ngửa hai đầu bên hông.", "Pin the band underfoot and hold both ends palms up."), t("Hạ qua đoạn dây chùng từ từ, không giật khi bắt đầu rep mới.", "Ease through slack rather than snapping into the next rep."), undefined, "foot")
    }
  },
  hammer_curl: {
    references: [nsca("§3.32 Hammer Curl")], motion: curl,
    setup: t("Giữ lòng bàn tay hướng vào nhau và cổ tay theo cẳng tay.", "Keep palms facing in and wrists in line with the forearms."),
    effort: t("Cuốn tay lên mà không xoay cẳng tay sang nắm ngửa.", "Curl without turning the forearms into an underhand grip."),
    control: t("Hạ chậm và đặt vai lại trước rep tiếp.", "Lower slowly and reset your shoulders before the next rep."),
    mistakes: [
      mistake("Bẻ cổ tay", "Bending at the wrist", "Giữ ngón cái hướng lên khi cuốn.", "Keep the thumbs pointing up as you curl."),
      mistake("Rướn thân", "Rocking the torso", "Giữ khuỷu gần sườn và giảm lực cản.", "Keep elbows close and reduce resistance.")
    ],
    gear: {
      cable: gear(t("Gắn dây thừng ở ròng rọc thấp và nắm hai đầu.", "Attach a rope to the low pulley and hold both ends."), t("Giữ hai đầu dây ngang nhau, ngón cái dẫn lên.", "Raise both rope ends evenly with thumbs leading."), undefined, "low"),
      resistance_band: gear(t("Đạp giữa dây, nắm hai đầu kiểu bắt tay.", "Stand on the center and take a handshake grip on the ends."), t("Giữ cổ tay thẳng khi dây căng nhất.", "Avoid bending the wrists as band tension peaks."), undefined, "foot")
    }
  },
  preacher_curl: {
    references: [exrx("Barbell Preacher Curl", "Brachialis/BBPreacherCurl"), exrx("Cable Preacher Curl", "Brachialis/CBPreacherCurl")], motion: { ...curl, position: "sit", start: [-48, -49], end: [-48, 93], error: [-5, 94] },
    setup: t("Căn đệm dưới nách để cánh tay trên được đỡ.", "Fit the pad below the armpits so it supports the upper arms."),
    effort: t("Gập khuỷu lên mà không nhấc vai hoặc tách cánh tay khỏi đệm.", "Flex the elbows without lifting the shoulders or upper arms off the pad."),
    control: t("Hạ chậm, tránh thả vào vị trí duỗi mạnh dưới tải.", "Lower slowly, avoiding a hard weighted lockout."),
    mistakes: [
      mistake("Vai nhấc khỏi đệm", "Lifting the upper arm off the pad", "Giảm tải để giữ nguyên vị trí cánh tay.", "Reduce the resistance and keep the upper arm supported."),
      mistake("Dồn thân vào tay cầm", "Rocking into the handle", "Ổn định ngực và ngồi chắc trên ghế.", "Hold your chest steady and sit firmly on the seat.")
    ],
    gear: {
      barbell: gear(t("Đặt thanh trên giá của ghế preacher, dùng tay ngửa vừa tầm.", "Rack the bar on the preacher bench and take a comfortable underhand grip."), t("Cuốn hai đầu thanh lên đều, đặt lại vào giá sau set.", "Curl both sides together and rerack after the set.")),
      dumbbell: gear(t("Tì một cánh tay lên đệm và dùng tay kia ổn định ghế.", "Place one arm on the pad and steady the bench with your free hand."), t("Cuốn từng bên mà không xoay ngực theo tạ.", "Curl one side without rotating your chest.")),
      cable: gear(t("Kê ghế trước ròng rọc thấp, thử đường cáp không vướng đệm.", "Place the bench in front of the low pulley and verify the cable clears the pad."), t("Chống lực kéo liên tục lúc hạ, không rời đệm.", "Resist the cable as you lower without breaking pad contact."), undefined, "low"),
      machine: gear(t("Chỉnh ghế để tâm khuỷu gần trục quay của cần.", "Set the seat so the elbow lines up with the lever pivot."), t("Gập cần trong biên độ vừa, tránh để chồng tạ bật.", "Curl the lever within a controlled range without bouncing the stack."))
    }
  },
  reverse_curl: {
    references: [nsca("§3.39 Reverse Curl")], motion: curl,
    setup: t("Nắm sấp, để cổ tay thẳng và khuỷu cạnh thân.", "Use an overhand grip with straight wrists and elbows at your sides."),
    effort: t("Gập khuỷu, giữ mu bàn tay theo đường cẳng tay.", "Flex the elbows without letting the backs of your hands tip."),
    control: t("Hạ chậm đến khi tay gần duỗi.", "Lower smoothly until the arms are nearly straight."),
    mistakes: [
      mistake("Cổ tay gập xuống", "Letting the wrists droop", "Giảm tải để cổ tay tiếp tục thẳng.", "Use less load to keep the wrists neutral."),
      mistake("Hất tạ lên", "Heaving the load", "Giữ sườn và hông ổn định.", "Keep ribs and hips still.")
    ],
    gear: {
      barbell: gear(t("Nắm thanh sấp ngang vai, hoặc EZ nếu cổ tay dễ chịu hơn.", "Grip a straight bar shoulder width or choose an EZ bar if more comfortable."), t("Nâng thanh đều, không xoay tay khi lên.", "Raise both ends evenly without turning the hands.")),
      dumbbell: gear(t("Cầm tạ sấp trước đùi, hai tay có thể tách nhau.", "Hold dumbbells palms down in front of the thighs, with independent hands."), t("Giữ cả hai mu bàn tay hướng lên qua đoạn giữa.", "Keep both knuckles facing up through the middle.")),
      cable: gear(t("Dùng thanh ngang ở ròng rọc thấp, nắm trên tay.", "Use a straight handle at the low pulley with an overhand grip."), t("Giữ khuỷu yên khi cáp kéo tay về dưới.", "Keep elbows still as the cable draws the hands down."), undefined, "low"),
      resistance_band: gear(t("Đạp giữa dây và nắm sấp hai đầu.", "Pin the center underfoot and take an overhand grip on the ends."), t("Chọn dây đủ nhẹ để cổ tay không gập ở đỉnh.", "Choose a band light enough that wrists stay straight at the top."), undefined, "foot")
    }
  },
  triceps_pushdown: {
    references: [nsca("§3.35 Triceps Pushdown")], motion: pushdown,
    setup: t("Giữ khuỷu gần sườn và vai thấp thoải mái.", "Set elbows near the ribs with relaxed shoulders."),
    effort: t("Chỉ duỗi khuỷu khi ấn tay xuống.", "Press down by straightening the elbows."),
    control: t("Cho cẳng tay đi lên chậm, giữ phần trên cánh tay yên.", "Let forearms come up slowly without moving the upper arms."),
    mistakes: [
      mistake("Khuỷu rời sườn", "Elbows drifting", "Giữ khuỷu gần thân và bớt tải nếu cần.", "Keep elbows close and lighten the load if needed."),
      mistake("Đổ thân lên tải", "Leaning bodyweight into the load", "Đứng vững và để khuỷu làm việc.", "Stand steady and let the elbows do the work.")
    ],
    gear: {
      resistance_band: gear(t("Neo dây cao, đứng đối diện và nắm hai đầu ở ngang sườn.", "Anchor overhead and take both ends at rib height."), t("Ấn về cạnh đùi, hãm dây khi tay trở lên.", "Press by the thighs and control the band's recoil."), undefined, "high"),
      machine: gear(t("Chỉnh điểm bắt đầu để khuỷu không bị kéo ra sau thân.", "Set the start so the elbows aren't forced behind your torso."), t("Đẩy tay cầm theo cung máy, không nhấc hông hay dồn ngực.", "Follow the lever without hiking the hips or leaning onto it."))
    }
  },
  overhead_triceps_extension: {
    references: [nsca("§3.36 Overhead Triceps Extension")], motion: { ...curl, start: [80, 190], end: [81, 88], error: [9, 98] },
    setup: t("Đưa cánh tay lên trong tầm vai thoải mái, giữ sườn trên hông.", "Reach overhead within comfortable shoulder range, with ribs over hips."),
    effort: t("Duỗi khuỷu khi tay ở trên đầu, giữ phần trên cánh tay tương đối yên.", "Extend the elbows overhead with the upper arms relatively still."),
    control: t("Gập khuỷu để đưa tay ra sau đầu đến tầm không đau.", "Bend the elbows to lower behind the head within a comfortable range."),
    mistakes: [
      mistake("Khuỷu xòe hoặc trôi", "Elbows splaying or drifting", "Giảm tải và giữ khuỷu hướng trước tự nhiên.", "Reduce resistance and let elbows point naturally forward."),
      mistake("Ưỡn lưng khi nâng", "Arching as you extend", "Giữ sườn hạ hoặc dùng ghế tựa.", "Keep the ribs down or use a supported seat.")
    ],
    gear: {
      cable: gear(t("Quay lưng về ròng rọc thấp, dây thừng qua sau đầu, chân so le.", "Face away from a low pulley with a rope behind your head and a staggered stance."), t("Duỗi hai đầu dây lên trước, giữ cân bằng khi dây kéo về sau.", "Extend both ends up and forward and stay balanced against the pull."), "split", "behindLow"),
      barbell: gear(t("Dùng thanh nhẹ hoặc EZ với tay nắm chắc; đưa thanh lên an toàn.", "Use a light straight or EZ bar with a secure grip and get it overhead safely."), t("Hạ thanh qua sau đầu có kiểm soát; không để tải chạm cổ.", "Lower behind the head slowly without resting weight on the neck.")),
      resistance_band: gear(t("Đạp đầu dây sau người và đưa tay lên qua đầu; kiểm tra dây trước.", "Pin one end behind you underfoot, inspect the band and bring hands overhead."), t("Duỗi mà không để dây cọ cổ rồi trở về chậm.", "Extend without rubbing the neck; resist the return."), undefined, "foot"),
      machine: gear(t("Chỉnh ghế/đệm để khuỷu gần trục xoay và vai thoải mái.", "Align elbow and pivot by adjusting the seat or pad, keeping shoulders comfortable."), t("Theo cung cần máy, không nhấc lưng khỏi đệm.", "Follow the lever while staying against the back pad."), "sit")
    }
  },
  triceps_press: {
    references: [exrx("Barbell Close Grip Bench Press", "Triceps/BBCloseGripBenchPress"), exrx("Close Grip Push-up", "Triceps/BWCloseGripPushup")], motion: { position: "bench", joint: "elbow", start: [-20, 88], end: [88, 90], error: [-8, 127] },
    setup: t("Giữ tay khoảng ngang vai và cổ tay trên khuỷu.", "Set hands about shoulder width with wrists over elbows."),
    effort: t("Đẩy với khuỷu gần thân, không ép hai tay sát nhau.", "Press with elbows near your sides; hands need not touch."),
    control: t("Hạ đến tầm kiểm soát mà vai không bị kéo căng.", "Return within control without overstretching the shoulder."),
    mistakes: [
      mistake("Cổ tay gập mạnh", "Wrists cranking back", "Giữ cổ tay theo cẳng tay, mở tay thêm nếu cần.", "Stack wrists over forearms; widen the grip if needed."),
      mistake("Thân mất điểm tựa", "Losing body support", "Giữ ngực và hông ổn định ngay khi đổi hướng.", "Keep chest and hips steady at the reversal.")
    ],
    gear: {
      dumbbell: gear(t("Nằm ghế, giữ hai tạ cạnh ngực với lòng bàn tay hướng vào nhau.", "Lie on the bench with the bells beside the chest and palms facing in."), t("Đẩy hai tạ lên đều; không ép chúng phải chạm.", "Press the bells up evenly without forcing them together.")),
      smith: gear(t("Căn ghế để thanh xuống về ngực dưới và cài chốt.", "Align the bench so the bar meets the lower chest and set the stops."), t("Đẩy theo ray và khóa móc trước khi rời ghế.", "Press along the rails and latch the bar before leaving the bench.")),
      machine: gear(t("Dùng cặp tay cầm hẹp, chỉnh ghế để chúng gần giữa ngực.", "Choose the narrow handles and set their start around mid-chest."), t("Đẩy ra trước với khuỷu sát sườn, giữ lưng trên đệm.", "Press forward with elbows close and back on the pad."), "sit", undefined, { start: [-63, 15], end: [0, 8], error: [37, -18] }),
      bodyweight: gear(t("Đặt tay hơi hẹp hơn chống đẩy thường, giữ thân như tấm ván.", "Place hands a bit narrower than a regular push-up and hold a plank line."), t("Đẩy sàn bằng tay sau; kê tay cao nếu hông võng.", "Press the floor away; elevate the hands if the hips sag."), "floor", undefined, { start: [-33, -88], end: [-106, -81], error: [-24, 3] })
    }
  },
  triceps_kickback: {
    references: [exrx("Dumbbell Kickback", "Triceps/DBKickback")], motion: { position: "hinge", joint: "elbow", start: [180, -90], end: [175, 170], error: [118, 22] },
    setup: t("Gập hông và giữ cánh tay trên sát thân, khuỷu gập.", "Hinge at the hips with your upper arm close to the body and elbow bent."),
    effort: t("Duỗi khuỷu ra sau, không nhấc cả vai hoặc cánh tay.", "Straighten the elbow behind you without lifting the shoulder or upper arm."),
    control: t("Gập khuỷu chậm về vị trí đầu.", "Bend the elbow slowly back to the start."),
    mistakes: [
      mistake("Vung cả cánh tay", "Swinging the upper arm", "Giữ khuỷu cố định ngang thân.", "Keep the elbow still beside the trunk."),
      mistake("Xoay người để duỗi", "Twisting to finish", "Quay hông và ngực về sàn; dùng tay kia chống.", "Face the chest and hips toward the floor; brace with the free hand.")
    ],
    gear: {
      dumbbell: gear(t("Chống tay rảnh trên ghế, tay kia giữ tạ lòng bàn tay hướng vào.", "Brace the free hand on a bench; hold the bell palm-in."), t("Duỗi đến gần thẳng, không thả cẳng tay rơi xuống.", "Extend nearly straight without letting the forearm drop.")),
      cable: gear(t("Quay mặt về ròng rọc thấp; cầm tay cầm một bên và lùi đủ tầm.", "Face the low pulley, use a single handle and step back to clear the range."), t("Duỗi tay ra sau lực cáp rồi trả chậm.", "Extend back against the cable and guide it forward slowly."), undefined, "low"),
      resistance_band: gear(t("Ghim dây dưới chân trước, cầm đầu dây cùng bên tay tập.", "Pin the band under the front foot and grip an end on the working side."), t("Giữ khuỷu yên khi dây căng ở cuối rồi từ từ nhả.", "Keep the elbow still at peak tension, then ease back."), undefined, "foot")
    }
  }
});
