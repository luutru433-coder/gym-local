import { compose, gear, mistake, type Family } from "./compose";
import { t } from "./movements/shared";
import { ace, exrx, nsca } from "./references";

const press: Family["motion"] = { position: "stand", joint: "elbow", start: [-63, 19], end: [4, 4], error: [37, -18] };
const up: Family["motion"] = { ...press, start: [-30, 90], end: [83, 88], error: [46, 35] };
const chestSetup = t("Giữ cổ tay thẳng, khuỷu hơi khép và vai không nhô về trước khi bắt đầu.", "Start with straight wrists, elbows slightly tucked and shoulders not rolling forward.");
const chestEffort = t("Đẩy theo hướng của tay cầm; không giật người để vượt qua điểm khó.", "Press along the handle path without jerking to get through the hard part.");
const chestControl = t("Gập khuỷu để trở về trong biên độ vai chịu được.", "Bend the elbows to return within a comfortable shoulder range.");
const pressMistakes: Family["mistakes"] = [
  mistake("Khuỷu xòe cao", "Elbows flaring high", "Hạ khuỷu nhẹ về phía sườn, giữ cổ tay thẳng.", "Let the elbows track slightly closer to your ribs and keep wrists straight."),
  mistake("Ưỡn lưng để đẩy", "Arching to finish the press", "Giữ sườn trên hông hoặc thân tựa vào đệm; giảm tải.", "Keep ribs over hips or stay supported against the pad; reduce resistance.")
];
const pressMachine = gear(t("Chỉnh ghế để tay cầm ngang giữa ngực và lưng tựa đệm.", "Set the seat so the handles line up with mid-chest and your back rests on the pad."), t("Đẩy hai tay cầm ra trước, rồi đưa về chậm trước khi chồng tạ chạm.", "Press both handles forward; slow the return before the stack touches."), "sit");
const pressSmith = gear(t("Canh ghế dưới ray sao cho thanh xuống ngang ngực; đặt chốt an toàn trước.", "Center the bench so the rails lower the bar to the chest; set the safeties first."), t("Xoay mở móc rồi đẩy theo ray, không ép thanh lệch khỏi đường cố định.", "Unhook the bar and press along the rails without fighting the fixed path."), "bench", undefined, { start: [-22, 89], end: [88, 90], error: [-5, 132] });

export const pressGuides = compose({
  chest_press: {
    references: [nsca("§3.1 Flat Barbell Bench Press; §3.4 Flat Dumbbell Bench Press; §3.7 Vertical Chest Press")],
    motion: press, setup: chestSetup, effort: chestEffort, control: chestControl, mistakes: pressMistakes,
    gear: {
      smith: pressSmith, machine: pressMachine,
      cable: gear(t("Đặt hai ròng rọc ngang ngực, quay lưng về máy và đứng chân trước chân sau.", "Set the pulleys at chest height, face away from the station and stagger your feet."), t("Đẩy ngang ra trước, đừng để cáp kéo giật vai ra sau khi thu tay.", "Press straight forward; don't let the pulleys tug the shoulders back on the return."), "split", "behind"),
      resistance_band: gear(t("Nằm ghế phẳng, cố định dây dưới ghế đúng hướng dẫn và giữ tay cầm cạnh ngực.", "Lie on a flat bench with the band secured under the bench as directed and the handles by your chest."), t("Đẩy lên, giữ hai bên căng đều và trả tay chậm khi dây co.", "Press up with equal band tension and slow the handles as the band recoils."), "bench", "foot", pressSmith.motion)
    }
  },
  incline_chest_press: {
    references: [nsca("§3.2 Incline Barbell Bench Press; §3.5 Incline Dumbbell Bench Press; §3.7 Vertical Chest Press")],
    motion: { ...up, position: "incline", start: [-39, 90] }, setup: chestSetup, effort: chestEffort, control: chestControl, mistakes: pressMistakes,
    gear: {
      smith: gear(t("Đặt ghế dốc vừa dưới ray, không để thanh hạ ngang cổ. Cài chốt an toàn.", "Use a modest incline and align the rail away from the neck. Set the safeties."), t("Hạ về ngực trên rồi đẩy theo ray; xoay móc khi kết thúc.", "Lower toward the upper chest, press along the rails and rehook the bar when done.")),
      machine: gear(t("Chỉnh ghế để tay cầm ngay dưới vai và lưng áp đệm.", "Adjust the seat so the handles start just below shoulder level with the back supported."), t("Đẩy tay cầm lên và ra trước theo cung máy, không nhún vai.", "Drive the handles up and forward along the machine arc without shrugging."), "sit", undefined, { start: [-45, 34], end: [42, 45] }),
      cable: gear(t("Đặt ghế dốc giữa hai ròng rọc thấp, đưa tay cầm cạnh ngực trên.", "Center an incline bench between low pulleys; bring the handles beside the upper chest."), t("Đẩy chéo lên qua ngực trên, rồi tách hai tay trở về cùng tốc độ.", "Press diagonally up over the upper chest and return both handles at the same speed."), "incline", "low", { start: [-39, 77], end: [58, 63] })
    }
  },
  chest_fly: {
    references: [nsca("§3.8 Pec Deck; §3.9 Flat Dumbbell Fly; §3.12 Cable Crossover")],
    motion: { position: "front", joint: "shoulder", start: [3, 10], end: [35, 144], error: [-50, 76] },
    setup: t("Giữ khuỷu cong nhẹ và thoải mái; bắt đầu trong tầm vai không bị kéo căng quá mức.", "Begin with soft elbows and only as much stretch as your shoulders tolerate."),
    effort: t("Khép hai cánh tay theo cung như ôm một vật lớn, không biến thành động tác đẩy.", "Sweep the arms together as if hugging a large object; don't turn the fly into a press."),
    control: t("Mở tay từ từ đến khi vẫn kiểm soát được vai.", "Reopen the arms slowly while keeping shoulder control."),
    mistakes: [mistake("Gập khuỷu thành động tác đẩy", "Bending into a press", "Giữ độ cong khuỷu tương đối ổn định.", "Keep roughly the same soft elbow bend."), mistake("Ưỡn sườn khi khép tay", "Flaring the ribs", "Giữ lồng ngực ổn định và giảm lực kéo.", "Keep the rib cage quiet and reduce resistance.")],
    gear: {
      cable: gear(t("Đặt ròng rọc gần ngang vai; đứng giữa hai dây, một chân hơi trước.", "Set pulleys near shoulder height; step between them with one foot slightly forward."), t("Khép tay cầm trước ngực, rồi chống lực kéo của cáp khi mở.", "Meet the handles in front of the chest and resist the cable as you reopen."), undefined, "behind"),
      machine: gear(t("Chỉnh ghế để tay cầm hoặc đệm ngang ngực; lưng tựa ghế.", "Set the seat so the handles or pads line up at chest height; rest against the back pad."), t("Khép hai cần bằng cánh tay, không nhấc lưng khỏi đệm.", "Bring the machine arms together without coming off the pad."), "sit"),
      resistance_band: gear(t("Kiểm tra neo dây phía sau ngang ngực và bước ra đủ căng.", "Check a secure anchor behind you at chest height and step forward to take up slack."), t("Khép theo cung ngang, chống dây giật ngược khi mở.", "Sweep inward at chest height and control the band's recoil."), undefined, "behind")
    }
  },
  push_up: {
    references: [ace("Push-ups", "41/push-up")],
    motion: { position: "floor", joint: "elbow", start: [-64, -83], end: [-114, -49], error: [-10, -90], lowerFirst: true },
    setup: t("Giữ vai, hông và chân thành một đường; đặt tay hơi rộng hơn vai.", "Keep shoulders, hips and legs aligned; set your hands just outside shoulder width."),
    effort: t("Đẩy mặt tựa ra xa, di chuyển ngực và hông cùng nhau.", "Push the support away so the chest and hips move together."),
    control: t("Gập khuỷu chéo về sau và hạ ngực về điểm tựa trong tầm kiểm soát.", "Bend the elbows diagonally back and lower the chest toward the support under control."),
    mistakes: [mistake("Khuỷu xòe ngang", "Flaring the elbows", "Hướng khuỷu chéo về sau.", "Let the elbows travel diagonally back."), mistake("Hông võng", "Sinking at the hips", "Siết mông và dùng vị trí tay cao hơn nếu cần.", "Squeeze the glutes and elevate your hands if needed.")],
    gear: {
      resistance_band: gear(t("Vắt dây qua lưng trên, ghim hai đầu dưới lòng bàn tay.", "Loop the band across the upper back and trap both ends under your palms."), t("Đẩy sàn ra xa và giữ dây ở lưng trên, không để trượt lên cổ.", "Push the floor away and keep the band from sliding toward the neck.")),
      smith: gear(t("Khóa thanh Smith ở độ cao phù hợp và thử thanh trước khi tựa.", "Lock the Smith bar at a suitable height and test it before leaning on it."), t("Hạ ngực về thanh rồi đẩy ra; nâng thanh lên nếu không giữ được thân thẳng.", "Lower toward the bar and push away; raise it if you can't stay aligned."), "split", undefined, { start: [0, 4], end: [-51, 47] })
    }
  },
  dip: {
    references: [exrx("Chest Dip", "PectoralSternal/BWChestDip")],
    motion: { position: "hang", joint: "elbow", start: [-87, -89], end: [-132, -38], error: [-175, -22], lowerFirst: true },
    setup: t("Nắm trọn tay cầm, giữ vai cách tai và bắt đầu ở độ cao có thể kiểm soát.", "Wrap your hands around the handles, keep shoulders away from ears and start at a controllable height."),
    effort: t("Ấn tay cầm xuống, duỗi khuỷu nhưng không bật khóa.", "Press down through the handles without snapping the elbows straight."),
    control: t("Gập khuỷu chậm trong tầm vai thấy thoải mái.", "Bend the elbows slowly within a comfortable shoulder range."),
    mistakes: [mistake("Hạ quá sâu", "Dropping too deep", "Dừng trước khi vai bị kéo ra trước hoặc thấy đau.", "Stop before your shoulders roll forward or feel painful."), mistake("Vung thân", "Swinging the torso", "Giữ thân yên và dùng mức trợ lực dễ kiểm soát.", "Keep the trunk quiet and use manageable assistance.")],
    gear: {
      machine: gear(t("Chỉnh ghế để nắm được hai tay cầm cạnh hông mà không phải nhún vai; đặt chân chắc trên sàn hoặc bàn đạp.", "Adjust the seat so you can reach the handles beside your hips without shrugging; plant your feet on the floor or footrests."), t("Ấn tay cầm xuống, giữ hông trên ghế; cho tay cầm trở lên chậm mà không nhấc vai.", "Press the handles down with your hips on the seat; let the handles rise slowly without shrugging."), "sit", undefined, { start: [-105, 15], end: [-69, -68], error: [-125, 34], lowerFirst: false }),
      resistance_band: gear(t("Gắn dây hỗ trợ đúng hướng dẫn vào xà kép, kiểm tra hai bên cân trước khi lên.", "Secure an assistance band to the dip bars as directed and check both sides before mounting."), t("Giữ lực tì đều lên dây và xuống chậm, tránh bật ra khỏi đáy.", "Keep even pressure on the band and lower without bouncing out of the bottom."), "kneel", "behind")
    }
  }
});
