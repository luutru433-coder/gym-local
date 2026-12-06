import { compose, gear, mistake, type Family } from "./compose";
import { t } from "./movements/shared";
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
    setup: t("Ổn định đùi và hông, bắt đầu với gối gần duỗi nhưng không khóa.", "Keep thigh and pelvis steady and begin near knee extension without locking."),
    effort: t("Gập gối đưa gót về phía mông, không nâng cả đùi.", "Bend the knee to bring the heel toward the glutes without lifting the thigh."),
    control: t("Duỗi gối chậm, giữ hông yên và tránh gập lưng.", "Slowly extend the knee while holding the hips steady and avoiding back movement."),
    mistakes: [mistake("Đùi nhấc theo gót", "Lifting the thigh with the heel", "Ổn định đùi rồi chỉ gập gối.", "Steady the thigh and move only at the knee."), mistake("Ưỡn lưng để cuốn cao", "Arching to curl farther", "Rút ngắn tầm hoặc giảm tải.", "Shorten the range or lighten the resistance.")],
    gear: {
      cable: gear(t("Gắn vòng cổ chân vào ròng rọc thấp, quay mặt về máy và bám nhẹ.", "Attach an ankle cuff at a low pulley, face the machine and hold it lightly."), t("Gập gối mà đùi không đung đưa, trả chân chậm về neo.", "Curl without swinging the thigh and ease the foot back toward the anchor."), "stand", "low", { start: [-89, -90], end: [-89, 168], error: [-53, 170], pose: standingOnOtherLeg }),
      resistance_band: gear(t("Nằm sấp, neo dây thấp về phía bàn chân và gắn vòng cổ chân chắc.", "Lie prone, secure a low anchor toward your feet and fasten the ankle cuff."), t("Giữ hông áp mặt tựa và hãm dây khi duỗi.", "Keep hips pressed into the support and control recoil as the knee extends."), undefined, "behindLow"),
      dumbbell: gear(t("Chỉ dùng tạ nhẹ giữ chắc giữa hai bàn chân khi nằm sấp; đổi dụng cụ nếu không kẹp vững.", "Use only a light bell securely held between the feet while prone; switch equipment if you cannot hold it securely."), t("Gập cả hai gối đều; dừng trước khi tạ có thể trượt hoặc mất lực kẹp.", "Curl both knees evenly and stop before the bell can slip or your grip weakens."))
    }
  },
  leg_extension: {
    references: [nsca("§2.16 Leg Extension")], motion: { position: "sit", joint: "knee", start: [-5, -91], end: [-5, -6], error: [24, 26] },
    setup: t("Ngồi vững, giữ đùi có điểm tựa và sườn ổn định.", "Sit securely with the thighs supported and trunk steady."),
    effort: t("Duỗi gối trong tầm dễ chịu mà không nhấc đùi.", "Extend the knee through a comfortable range without lifting the thigh."),
    control: t("Gập gối chậm về dưới, không giật khi bắt đầu rep sau.", "Return slowly and avoid bouncing into the next rep."),
    mistakes: [mistake("Nhấc đùi ở đỉnh", "Lifting the thigh at the top", "Giữ đùi trên ghế và giảm tải.", "Keep the thigh supported and reduce the resistance."), mistake("Ngả người theo tải", "Leaning back against the load", "Tựa thân vững, dùng biên độ ngắn hơn nếu cần.", "Support your trunk and shorten the range if needed.")],
    gear: {
      resistance_band: gear(t("Ngồi ghế chắc, neo dây thấp phía sau rồi gắn vòng cổ chân.", "Sit on a stable bench with the band secured low behind you and attach an ankle loop."), t("Duỗi chống lực dây, không để dây kéo bàn chân giật về dưới ghế.", "Extend against the band and don't let it snap the foot under the bench."), undefined, "behindLow"),
      cable: gear(t("Cố định ghế trước ròng rọc thấp phía sau; gắn vòng trên cổ chân.", "Secure a bench in front of a low pulley behind you and fasten the ankle cuff."), t("Duỗi gối bằng đùi, hãm chồng tạ khi trở về.", "Straighten from the knee and control the stack on the way back."), undefined, "behindLow")
    }
  },
  glute_kickback: {
    references: [ace("Glute Press (selectorized machine)", "293/glute-press")], motion: { position: "stand", joint: "hip", start: [-89, -90], end: [-142, -149], error: [-165, -163], pose: standingOnOtherLeg },
    setup: t("Giữ hai bên hông hướng xuống hoặc ra trước và gồng nhẹ bụng.", "Keep the pelvis square and lightly brace the abdomen."),
    effort: t("Duỗi hông đưa đùi ra sau; dừng trước khi lưng phải ưỡn.", "Extend the hip to move the thigh back; stop before the low back arches."),
    control: t("Thu chân về chậm, giữ hông không xoay.", "Bring the leg back slowly without turning the pelvis."),
    mistakes: [mistake("Đá chân quá cao", "Kicking the leg too high", "Dừng tại tầm có thể siết mông mà lưng còn ổn định.", "Stop where you can contract the glute without moving the back."), mistake("Xoay hông mở", "Opening the hip to compensate", "Giữ xương chậu hướng thẳng; giảm tải.", "Keep the pelvis square and lighten the resistance.")],
    gear: {
      cable: gear(t("Đối diện ròng rọc thấp, đeo vòng cổ chân và chống tay.", "Face a low pulley with an ankle cuff and hold the frame for support."), t("Đẩy gót về sau mà không giật cáp vào khung.", "Drive the heel back without jerking the cable."), undefined, "low"),
      machine: gear(t("Chỉnh đệm hoặc bàn đạp sao cho đầu gối không bị ép; tì thân vào đệm.", "Adjust the pad or pedal so the knee isn't forced, and support the torso on the pad."), t("Đạp ra sau theo cung máy mà không nhấc thân.", "Press back along the lever arc without lifting the torso.")),
      resistance_band: gear(t("Neo dây thấp phía trước và đeo vòng quanh cổ chân làm việc.", "Secure a low anchor in front and loop around the working ankle."), t("Duỗi hông qua lực dây tăng, đưa chân về chậm.", "Extend against rising band tension and ease the foot back in."), undefined, "low"),
      bodyweight: gear(t("Chống tay và gối, tay dưới vai, gối dưới hông.", "Start on hands and knees with hands under shoulders and knees under hips."), t("Nâng một đùi ra sau với gối còn gập; không đổ trọng lượng sang bên.", "Raise one thigh behind you with the knee bent and avoid shifting sideways."), "kneel", undefined, { start: [-90, 180], end: [178, 90], error: [151, 91], trunk: [0, 0], pose: { pin: ["knee2", 82, 147], leg2: [-90, 180], arm: [-90, -90], scale: { upper: 0.77, fore: 0.77 } } })
    }
  },
  hip_abduction: {
    references: [exrx("Cable Hip Abduction", "HipAbductor/CBHipAbduction")], motion: { position: "side", joint: "hip", start: [-89, -91], end: [-45, -48], error: [5, -17] },
    setup: t("Gồng nhẹ bụng, giữ xương chậu thăng bằng và mũi chân hướng trước.", "Brace lightly and keep hips level and toes forward."),
    effort: t("Đưa đùi ra bên từ khớp hông, không nhấc hông.", "Move the thigh outward from the hip without hiking the pelvis."),
    control: t("Khép về chậm, tránh để lực cản kéo bật chân.", "Return slowly rather than letting resistance snap the leg inward."),
    mistakes: [mistake("Nâng chân quá tầm", "Raising the leg too far", "Dừng trước khi hông nhô lên hoặc mũi chân xoay.", "Stop before the pelvis hikes or toes turn."), mistake("Nghiêng thân để lấy tầm", "Leaning to gain range", "Giữ thân ổn định hoặc dùng tay tựa.", "Keep your trunk stable or take hand support.")],
    gear: {
      machine: gear(t("Ngồi áp lưng đệm; đặt đùi ở phía trong hai đệm ngoài.", "Sit against the back support with the thighs inside the outer pads."), t("Mở gối theo cung máy, giữ hông không rời ghế.", "Open the knees along the machine path without lifting the hips."), "sit"),
      cable: gear(t("Đứng nghiêng bên cạnh ròng rọc thấp, gắn vòng vào chân xa máy.", "Stand side-on to a low pulley and attach the cuff to the far ankle."), t("Đưa chân xa ra bên trong khi chân trụ giữ vững.", "Take the far leg outward while the standing leg stays steady."), undefined, "low"),
      resistance_band: gear(t("Neo dây ở bên hông ngang cổ chân, gắn đầu còn lại vào chân xa.", "Secure the band to the side at ankle height and attach the other end to the far leg."), t("Mở chân không nghiêng người theo lực dây.", "Move the leg out without leaning away from the band."), undefined, "low"),
      bodyweight: gear(t("Đứng cạnh điểm tựa, dồn trọng lượng lên chân trụ, thả chân kia tự do.", "Stand beside a support, weight on one leg and the other free."), t("Nâng chân tự do ra ngang, không xoay mũi chân lên.", "Lift the free leg to the side without turning the toes upward."))
    }
  },
  hip_adduction: {
    references: [exrx("Cable Hip Adduction", "HipAdductors/CBHipAdduction")], motion: { position: "side", joint: "hip", start: [-51, -53], end: [-103, -107], error: [-142, -150] },
    setup: t("Giữ hông cân và bắt đầu trong tầm háng thấy thoải mái.", "Keep pelvis level and begin within a comfortable groin range."),
    effort: t("Đưa đùi về đường giữa, không dùng quán tính để vung chân.", "Draw the thigh toward the midline without swinging it."),
    control: t("Mở về chậm đến độ căng nhẹ, không kéo ép tầm.", "Open slowly to a mild stretch without forcing range."),
    mistakes: [mistake("Bắt chéo quá xa", "Crossing too far", "Dừng trước khi phải xoay hông.", "Stop before the pelvis rotates."), mistake("Nghiêng người theo chân", "Leaning with the leg", "Giữ vai trên hông và giảm tải.", "Keep shoulders over hips and use less resistance.")],
    gear: {
      machine: gear(t("Tựa lưng, đặt đùi ở ngoài hai đệm trong; chọn góc bắt đầu vừa tầm.", "Support your back, place thighs outside the inner pads and choose a comfortable start width."), t("Khép đệm đều hai bên; mở chậm không để tạ chạm mạnh.", "Draw both pads inward evenly and ease them back without slamming the stack."), "sit"),
      cable: gear(t("Đứng nghiêng cạnh ròng rọc thấp và gắn vòng vào chân gần máy.", "Stand side-on to a low pulley and attach the cuff to the near leg."), t("Kéo chân gần về đường giữa khi chân trụ vẫn yên.", "Draw the near leg toward your midline while the supporting foot stays still."), undefined, "low"),
      resistance_band: gear(t("Neo dây thấp cạnh người và gắn vòng vào cổ chân gần neo.", "Secure the band low to your side and attach to the nearer ankle."), t("Khép chân từ từ và hãm dây khi trở ra.", "Draw inward smoothly and control the band on the way back."), undefined, "low"),
      bodyweight: gear(t("Đứng cạnh tay vịn, đưa chân tự do hơi ra bên.", "Stand by a rail with the free leg slightly out to the side."), t("Đưa chân về giữa có kiểm soát; đặt chân xuống để lấy lại thăng bằng.", "Draw the leg inward under control; set it down to regain balance."))
    }
  },
  standing_calf_raise: {
    references: [nsca("§2.20 Standing Calf Raise"), exrx("Standing Calf Raise", "Gastrocnemius/BWStandingCalfRaise")], motion: calf,
    setup: t("Tì phần trước bàn chân chắc chắn và giữ gối gần thẳng.", "Plant the balls of the feet securely and keep the knees nearly straight."),
    effort: t("Nâng gót bằng cổ chân, lực phân bố đều qua phần trước bàn chân.", "Raise your heels through the ankles with even pressure across the forefoot."),
    control: t("Hạ gót trong tầm kiểm soát; không nảy ở vị trí căng.", "Lower the heels under control rather than bouncing out of the stretch."),
    mistakes: [mistake("Gập gối để nhún", "Dipping the knees to bounce", "Giữ gối mềm nhưng ổn định.", "Keep the knees soft but steady."), mistake("Nghiêng thân để nâng", "Tilting the torso", "Đứng cao và giảm tải nếu cần.", "Stand tall and lighten the load as needed.")],
    gear: {
      dumbbell: gear(t("Cầm tạ hai bên, dùng sàn hoặc bục thấp chắc chắn.", "Hold bells at your sides and use the floor or a stable low step."), t("Nâng gót cùng lúc, không đung đưa hai tạ.", "Raise both heels together without swinging the bells.")),
      barbell: gear(t("Dùng giá với chốt an toàn, đặt thanh ở lưng trên, chọn sàn phẳng.", "Use a rack and safeties, set the bar on the upper back and choose level footing."), t("Nâng gót lên thẳng dưới thanh; giảm tải nếu mất thăng bằng.", "Rise under the bar and shorten the load if balance is unreliable.")),
      smith: gear(t("Đặt thanh trên lưng trên; chọn chốt và điểm tựa chân chắc.", "Pad the upper back with the bar, set stops and use secure footing."), t("Nâng và hạ gót dưới ray, giữ thanh cân.", "Raise and lower your heels beneath the rails.")),
      machine: gear(t("Căn đệm vai và đứng phần trước bàn chân lên mép bàn đạp.", "Adjust shoulder pads and place the balls of the feet on the platform edge."), t("Duỗi cổ chân để nâng đệm, hạ trước khi gót kéo căng quá mức.", "Lift the pads through the ankles and stop the descent before overstretching."))
    }
  },
  seated_calf_raise: {
    references: [nsca("§2.19 Seated Calf Raise")], motion: {
      ...calf, position: "sit", start: [-4, -88], end: [-4, -88],
      pose: { pin: ["toe", 137, 152], scale: { shin: 1 } }, errors: [{ leg: [16, -68], foot: 0 }, { torso: 67 }]
    },
    setup: t("Giữ gối gập, đặt phần trước bàn chân lên mặt tựa chắc.", "Keep the knees bent with the forefeet on a firm surface."),
    effort: t("Nâng gót trong khi đùi và gối giữ ổn định.", "Raise the heels while keeping thighs and knees steady."),
    control: t("Hạ gót chậm tới tầm bắp chân thấy thoải mái.", "Lower the heels slowly through a comfortable range."),
    mistakes: [mistake("Nâng đùi thay vì nâng gót", "Lifting the thighs instead of the heels", "Di chuyển tại cổ chân, giữ đùi ổn định.", "Move at the ankles while keeping the thighs steady."), mistake("Nhún thân theo tạ", "Bouncing the torso with the load", "Ngồi chắc và hãm ở hai đầu tầm.", "Stay seated and control both ends of the range.")],
    gear: {
      machine: gear(t("Đặt đệm trên đùi dưới gần gối nhưng không lên xương bánh chè.", "Set the pad over the lower thighs, not the kneecaps."), t("Nâng gót để mở chốt máy; đóng chốt rồi mới rời ghế.", "Lift the heels to release the catch; re-engage it before leaving.")),
      dumbbell: gear(t("Ngồi ghế vững, giữ tạ trên mỗi đùi gần gối và lót đệm nếu cần.", "Use a stable bench and hold a bell on each thigh near the knee; pad if needed."), t("Giữ tạ không lăn khi gót lên xuống.", "Prevent the bells from rolling while your heels rise and lower.")),
      barbell: gear(t("Đặt thanh nhẹ có đệm ngang hai đùi; chuẩn bị giá để cất thanh an toàn.", "Set a light padded bar across both thighs and prepare a safe place to rack it."), t("Giữ hai đầu thanh cân trong khi nâng gót.", "Keep both ends level while raising the heels.")),
      smith: gear(t("Canh ghế và đặt chốt để thanh có đệm nằm trên đùi, tránh xương bánh chè.", "Line up the bench and stops so the padded bar rests on the thighs, away from the kneecaps."), t("Nâng bằng cổ chân theo ray và gài lại móc trước khi đứng.", "Raise through the ankles along the track and rehook the bar before standing."))
    }
  }
});
