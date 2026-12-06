import { compose, gear, mistake, type Family } from "./compose";
import { t } from "./movements/shared";
import { ace, nsca } from "./references";

const pull: Family["motion"] = { position: "stand", joint: "elbow", start: [4, 12], end: [-103, 7], error: [31, -15] };
const pulldown: Family["motion"] = { ...pull, position: "sit", start: [74, 89], end: [-48, 124], error: [-96, 153] };
const rowSetup = t("Giữ thân ổn định, bắt đầu với tay vươn thoải mái và không nhún vai.", "Set a steady torso with a comfortable reach and shoulders away from your ears.");
const rowEffort = t("Dẫn khuỷu về phía sườn; dừng trước khi vai hoặc thân phải bù.", "Drive the elbows toward the ribs; stop before the shoulders or torso compensate.");
const rowReturn = t("Duỗi tay chậm, để bả vai trượt tự nhiên mà không gập lưng.", "Let the shoulder blades glide as the arms extend without rounding the back.");
const rowMistakes: Family["mistakes"] = [mistake("Kéo bằng tay và nhún vai", "Curling and shrugging", "Dẫn khuỷu về sau, giữ vai không nhô lên.", "Lead with the elbows and don't hitch the shoulders."), mistake("Giật lưng để kéo", "Jerking the torso", "Giữ thân yên và giảm tải đến khi kéo mượt.", "Hold your torso steady and reduce the load until reps are smooth.")];
const verticalSetup = t("Bắt đầu với tay vươn trên đầu và thân vẫn ổn định.", "Start with your arms overhead and the trunk steady.");
const verticalEffort = t("Kéo khuỷu xuống về hai bên người, không ngửa cổ để tìm tay cầm.", "Pull your elbows down toward your sides; don't crane your neck toward the handle.");
const verticalReturn = t("Duỗi tay từ từ, không để vai bị giật lên.", "Extend the arms gradually instead of letting the resistance yank the shoulders up.");
const verticalMistakes: Family["mistakes"] = [mistake("Kéo không đủ tầm", "Cutting the pull short", "Dùng tầm không đau; giảm tải hoặc tăng trợ lực để giữ kiểm soát.", "Use a comfortable range; reduce load or add assistance to keep control."), mistake("Lấy đà bằng thân", "Using torso swing", "Giữ thân ổn định và tránh giật ngay lúc đổi hướng.", "Steady the trunk and avoid jerking when reversing direction.")];

export const pullGuides = compose({
  lat_pulldown: {
    references: [nsca("§3.13 Lat Pulldown")], motion: pulldown, setup: verticalSetup, effort: verticalEffort, control: verticalReturn, mistakes: verticalMistakes,
    gear: {
      machine: gear(t("Chỉnh đệm đùi để hông không nhấc; chọn tay cầm đủ rộng mà không gượng vai.", "Set the thigh restraint to keep the hips down and choose a comfortable grip."), t("Kéo tay cầm máy về trước ngực, không kéo sau gáy.", "Bring the machine handles toward the front of the chest, not behind the neck.")),
      resistance_band: gear(t("Neo dây chắc phía trên, quỳ hoặc ngồi đủ xa để dây hơi căng khi vươn tay.", "Secure the band overhead; kneel or sit where the band is lightly taut at full reach."), t("Kéo xuống hai bên ngực và kiểm soát dây khi duỗi.", "Pull down beside the chest and control the band as your arms extend."), "kneel", "high")
    }
  },
  pull_up: {
    references: [ace("Pull-ups", "191/pull-ups")], motion: { ...pulldown, position: "hang", start: [90, 90], end: [-100, 91] }, setup: verticalSetup, effort: verticalEffort, control: verticalReturn, mistakes: verticalMistakes,
    gear: {
      machine: gear(t("Chọn lực trợ phù hợp; bước lên bậc rồi đặt gối lên đệm.", "Select suitable assistance, use the steps and place your knees on the pad."), t("Kéo thân lên giữa tay cầm và giữ đệm không bật khi hạ.", "Draw yourself up between the handles and keep the moving pad from bouncing."), "hang"),
      resistance_band: gear(t("Kiểm tra vòng dây neo trên xà, dùng bậc để đặt gối hoặc bàn chân vào vòng.", "Check that the loop is secure on the bar and use a step to place a knee or foot in it."), t("Kéo không vung chân; bước lên bậc trước khi tháo chân khỏi dây.", "Pull without kicking; return to the step before taking your leg out of the band."), "hang")
    }
  },
  horizontal_row: {
    references: [nsca("§3.14 Bent-Over Row; §3.16 Low-Pulley Seated Row; §3.17 Seated Row")], motion: pull, setup: rowSetup, effort: rowEffort, control: rowReturn, mistakes: rowMistakes,
    gear: {
      cable: gear(t("Ngồi đối diện ròng rọc thấp, chân tì bàn đạp, gối hơi gập.", "Sit facing the low pulley, feet braced and knees softly bent."), t("Kéo tay cầm về thân dưới, không ngả người để thắng cáp.", "Pull toward the lower torso without leaning away from the cable."), "sit", "low"),
      machine: gear(t("Chỉnh ghế để tay cầm ngang sườn; nếu có đệm ngực, đặt ngực lên đệm.", "Align the handles at rib height and use the chest support if the machine has one."), t("Đưa khuỷu ra sau, giữ ngực trên đệm đến hết rep.", "Move elbows back without peeling away from the pad."), "sit"),
      resistance_band: gear(t("Neo dây phía trước ngang sườn; đứng đủ xa để không có đoạn dây chùng.", "Secure the band in front at rib height; step back until there is no slack."), t("Kéo ngang về sườn; hãm khi dây co về neo.", "Pull horizontally toward the ribs; slow the band as it recoils."), undefined, "mid"),
      smith: gear(t("Đặt điểm dừng dưới tầm với và gập hông trước khi mở móc thanh.", "Set the stops below your reach and hinge before unhooking the bar."), t("Canh thân để kéo thanh theo ray về thân dưới, không nhấc ngực để kéo.", "Position yourself so the rails guide the bar toward the lower torso without raising your chest."), "hinge", undefined, { start: [-89, -90], end: [-152, -85] })
    }
  },
  one_arm_row: {
    references: [nsca("§3.15 One-Arm Dumbbell Row; §3.16 Low-Pulley Seated Row")], motion: pull, setup: rowSetup, effort: rowEffort, control: rowReturn,
    mistakes: [rowMistakes[0], mistake("Xoay người theo tay kéo", "Twisting toward the working side", "Giữ hông và sườn hướng trước, dùng tay kia làm điểm tựa.", "Keep hips and ribs facing forward; use your free hand for support.")],
    gear: {
      cable: gear(t("Cầm một tay cầm ròng rọc phía trước; đứng so le và chống tay kia nếu cần.", "Use a single pulley handle in front; stagger your feet and brace with the free hand if needed."), t("Kéo về hông bên làm việc mà không xoay thân.", "Draw the handle toward the working-side hip without turning your trunk."), "split", "mid"),
      machine: gear(t("Chỉnh ghế để chạm đệm ngực và cầm một tay cầm độc lập.", "Set the seat to contact the chest pad and take one independent handle."), t("Giữ cả hai vai cùng hướng khi kéo một bên.", "Keep both shoulders facing forward while pulling on one side."), "sit"),
      resistance_band: gear(t("Neo dây ngang sườn, đứng chân so le đối diện neo, một tay giữ dây.", "Secure the band at rib height and face it in a staggered stance with a one-hand grip."), t("Kéo khuỷu về cạnh sườn và từ từ nhường dây, không xoay hông.", "Drive the elbow toward the ribs and ease it forward without turning the hips."), "split", "mid")
    }
  },
  pullover: {
    references: [nsca("§3.20 Dumbbell Pull-Over; §3.21 Straight-Arm Lat Pulldown")], motion: { ...pull, joint: "shoulder", start: [69, 72], end: [-78, -73], error: [-103, 28] },
    setup: t("Giữ khuỷu hơi gập và sườn ổn định khi đưa tay lên.", "Set a soft elbow bend and keep the ribs steady as you reach."),
    effort: t("Quét cánh tay theo cung từ vai thay vì gập khuỷu để kéo.", "Sweep the upper arms in an arc from the shoulders instead of curling the elbows."),
    control: t("Trở về từ từ, dừng trước khi vai hoặc lưng phải bù.", "Reverse slowly; stop before the shoulders or back compensate."),
    mistakes: [mistake("Biến thành gập duỗi khuỷu", "Turning the arc into an elbow exercise", "Giữ khuỷu hơi gập gần như không đổi.", "Maintain nearly the same soft elbow bend."), mistake("Ưỡn lưng khi với", "Overarching at the reach", "Giảm tầm tay và giữ sườn không bật lên.", "Shorten the reach and keep the ribs from flaring.")],
    gear: {
      cable: gear(t("Đứng đối diện ròng rọc cao, lùi một bước và gập nhẹ hông.", "Face a high pulley, step back and hinge slightly."), t("Quét tay cầm xuống ngang đùi, rồi theo cáp trở lên chậm.", "Sweep the handle down toward the thighs and guide it back up."), "hinge", "high"),
      dumbbell: gear(t("Nằm dọc ghế, giữ chắc một tạ ở trên ngực.", "Lie along the bench and hold one dumbbell securely over the chest."), t("Đưa tạ qua đầu trong tầm kiểm soát rồi kéo cung về trên ngực.", "Reach the bell overhead within your controlled range and arc it back over the chest."), "bench", undefined, { start: [164, 149], end: [90, 86], error: [153, 46] }),
      machine: gear(t("Chỉnh ghế để vai gần trục xoay; đặt tay hoặc khuỷu lên đệm theo thiết kế.", "Align the shoulders near the pivot and place hands or elbows on the pads as designed."), t("Kéo cần máy theo cung về sườn; không bật khỏi lưng ghế.", "Sweep the machine arm toward the ribs without lifting away from the seat back."), "sit"),
      resistance_band: gear(t("Neo dây cao trước mặt, đứng lùi để dây còn hơi căng khi tay vươn.", "Anchor the band high in front and step back until lightly taut at the reach."), t("Kéo dây về đùi bằng cung vai, kiểm soát khi dây co.", "Arc the band down to the thighs and resist its recoil."), "hinge", "high")
    }
  },
  face_pull: {
    references: [nsca("§3.18 Face Pull")], motion: { ...pull, start: [12, 19], end: [106, 22], error: [-42, 35] }, setup: rowSetup,
    effort: t("Kéo hai tay về hai bên mặt với khuỷu mở thoải mái.", "Draw the hands to either side of the face with elbows comfortably out."),
    control: t("Đưa tay ra trước có kiểm soát, không đổ người theo.", "Let the arms reach forward under control without moving the trunk."), mistakes: rowMistakes,
    gear: {
      resistance_band: gear(t("Neo chắc dây ngang mặt, đứng đối diện và cầm hai đầu.", "Secure the band near face height, face it and hold both ends."), t("Tách hai đầu dây về ngang tai; hạ lực nếu phải ngả lưng.", "Separate the ends toward ear height; use less tension if you have to lean."), "split", "mid")
    }
  },
  back_extension: {
    references: [nsca("§4.11 Roman Chair Back Extension")], motion: { position: "hinge", joint: "spine", start: [-86, -75], end: [-86, -75], error: [-30, -72], trunk: [-16, 37] },
    setup: t("Cố định phần dưới cơ thể; bắt đầu với cổ thẳng theo lưng.", "Secure your lower body and line your neck up with your back."),
    effort: t("Duỗi hông hoặc thân theo điểm tựa; dừng khi người thẳng hàng, không ưỡn thêm.", "Extend at the hips or trunk according to the support; stop at alignment without overextending."),
    control: t("Hạ chậm đến tầm có thể giữ kiểm soát, không thả rơi người.", "Lower only as far as you can control without dropping."),
    mistakes: [mistake("Vung tay để lấy đà", "Swinging the arms for leverage", "Giữ tay yên và chậm lại ở điểm đổi hướng.", "Keep the arms still and slow down as you reverse."), mistake("Gập lưng mất kiểm soát", "Rounding without control", "Rút ngắn biên độ và giữ cổ theo thân.", "Shorten the range and keep the neck in line with the trunk.")],
    gear: {
      bodyweight: gear(t("Dùng ghế Roman, đặt đệm ngay dưới nếp hông và cố định gót.", "Use a Roman chair with the pad below the hip crease and heels secure."), t("Khoanh tay, gập ở hông rồi siết mông để trở về ngang chân.", "Cross your arms, hinge at the hips and use the glutes to return to line.")),
      machine: gear(t("Chỉnh đệm lưng, vị trí ghế và đai theo hướng dẫn trên máy.", "Adjust the back pad, seat and restraint according to the machine instructions."), t("Ấn lưng vào đệm, theo cung máy và tránh cố ngửa ra sau.", "Press into the pad, follow the lever arc and stop short of forcing extension."), "sit", undefined, { trunk: [68, 91] }),
      barbell: gear(t("Cố định chân trên ghế Roman và chỉ dùng thanh nhẹ khi đã vững với trọng lượng cơ thể.", "Secure the feet on a Roman chair and use a light bar only after controlling unweighted reps."), t("Giữ thanh sát thân và nâng bằng hông, không hất thanh.", "Keep the bar close and extend smoothly from the hips, without swinging it."))
    }
  }
});
