import { compose, gear, mistake, t, type Family } from "./compose";
import { ace, exrx, nsca } from "./references";

const press: Family["motion"] = { position: "stand", joint: "elbow", start: [-63, 19], end: [4, 4], error: [37, -18] };
const up: Family["motion"] = { ...press, start: [-30, 90], end: [83, 88], error: [46, 35] };
const chestSetup = t("Giữ cổ tay thẳng, khuỷu hơi khép và vai không nhô về trước khi bắt đầu.");
const chestEffort = t("Đẩy theo hướng của tay cầm; không giật người để vượt qua điểm khó.");
const chestControl = t("Gập khuỷu để trở về trong biên độ vai chịu được.");
const pressMistakes: Family["mistakes"] = [
  mistake("Khuỷu xòe cao", "Hạ khuỷu nhẹ về phía sườn, giữ cổ tay thẳng."),
  mistake("Ưỡn lưng để đẩy", "Giữ sườn trên hông hoặc thân tựa vào đệm; giảm tải.")
];
const pressMachine = gear(t("Chỉnh ghế để tay cầm ngang giữa ngực và lưng tựa đệm."), t("Đẩy hai tay cầm ra trước, rồi đưa về chậm trước khi chồng tạ chạm."), "sit");
const pressSmith = gear(t("Canh ghế dưới ray sao cho thanh xuống ngang ngực; đặt chốt an toàn trước."), t("Xoay mở móc rồi đẩy theo ray, không ép thanh lệch khỏi đường cố định."), "bench", undefined, { start: [-22, 89], end: [88, 90], error: [-5, 132] });

export const pressGuides = compose({
  chest_press: {
    references: [nsca("§3.1 Flat Barbell Bench Press; §3.4 Flat Dumbbell Bench Press; §3.7 Vertical Chest Press")],
    motion: press, setup: chestSetup, effort: chestEffort, control: chestControl, mistakes: pressMistakes,
    gear: {
      smith: pressSmith, machine: pressMachine,
      cable: gear(t("Đặt hai ròng rọc ngang ngực, quay lưng về máy và đứng chân trước chân sau."), t("Đẩy ngang ra trước, đừng để cáp kéo giật vai ra sau khi thu tay."), "split", "behindChest", { start: [-55, 45], end: [-5, -5] }),
      resistance_band: gear(t("Nằm ghế phẳng, cố định dây dưới ghế đúng hướng dẫn và giữ tay cầm cạnh ngực."), t("Đẩy lên, giữ hai bên căng đều và trả tay chậm khi dây co."), "bench", "foot", pressSmith.motion)
    }
  },
  incline_chest_press: {
    references: [nsca("§3.2 Incline Barbell Bench Press; §3.5 Incline Dumbbell Bench Press; §3.7 Vertical Chest Press")],
    motion: { ...up, position: "incline", start: [-39, 90] }, setup: chestSetup, effort: chestEffort, control: chestControl, mistakes: pressMistakes,
    gear: {
      smith: gear(t("Đặt ghế dốc vừa dưới ray, không để thanh hạ ngang cổ. Cài chốt an toàn."), t("Hạ về ngực trên rồi đẩy theo ray; xoay móc khi kết thúc.")),
      machine: gear(t("Chỉnh ghế để tay cầm ngay dưới vai và lưng áp đệm."), t("Đẩy tay cầm lên và ra trước theo cung máy, không nhún vai."), "sit", undefined, { start: [-45, 34], end: [42, 45] }),
      cable: gear(t("Đặt ghế dốc giữa hai ròng rọc thấp, đưa tay cầm cạnh ngực trên."), t("Đẩy chéo lên qua ngực trên, rồi tách hai tay trở về cùng tốc độ."), "incline", "low", { start: [-39, 77], end: [58, 63] })
    }
  },
  chest_fly: {
    references: [nsca("§3.8 Pec Deck; §3.9 Flat Dumbbell Fly; §3.12 Cable Crossover")],
    motion: { position: "front", joint: "shoulder", start: [3, 10], end: [35, 144], error: [-50, 76] },
    setup: t("Giữ khuỷu cong nhẹ và thoải mái; bắt đầu trong tầm vai không bị kéo căng quá mức."),
    effort: t("Khép hai cánh tay theo cung như ôm một vật lớn, không biến thành động tác đẩy."),
    control: t("Mở tay từ từ đến khi vẫn kiểm soát được vai."),
    mistakes: [mistake("Gập khuỷu thành động tác đẩy", "Giữ độ cong khuỷu tương đối ổn định."), mistake("Ưỡn sườn khi khép tay", "Giữ lồng ngực ổn định và giảm lực kéo.")],
    gear: {
      cable: gear(t("Đặt ròng rọc gần ngang vai; đứng giữa hai dây, một chân hơi trước."), t("Khép tay cầm trước ngực, rồi chống lực kéo của cáp khi mở."), undefined, "behind"),
      machine: gear(t("Chỉnh ghế để tay cầm hoặc đệm ngang ngực; lưng tựa ghế."), t("Khép hai cần bằng cánh tay, không nhấc lưng khỏi đệm."), "sit"),
      resistance_band: gear(t("Kiểm tra neo dây phía sau ngang ngực và bước ra đủ căng."), t("Khép theo cung ngang, chống dây giật ngược khi mở."), undefined, "behind")
    }
  },
  push_up: {
    references: [ace("Push-ups", "41/push-up")],
    motion: { position: "floor", joint: "elbow", start: [-64, -83], end: [-114, -49], error: [-10, -90], lowerFirst: true },
    setup: t("Giữ vai, hông và chân thành một đường; đặt tay hơi rộng hơn vai."),
    effort: t("Đẩy mặt tựa ra xa, di chuyển ngực và hông cùng nhau."),
    control: t("Gập khuỷu chéo về sau và hạ ngực về điểm tựa trong tầm kiểm soát."),
    mistakes: [mistake("Khuỷu xòe ngang", "Hướng khuỷu chéo về sau."), mistake("Hông võng", "Siết mông và dùng vị trí tay cao hơn nếu cần.")],
    gear: {
      resistance_band: gear(t("Vắt dây qua lưng trên, ghim hai đầu dưới lòng bàn tay."), t("Đẩy sàn ra xa và giữ dây ở lưng trên, không để trượt lên cổ.")),
      smith: gear(t("Khóa thanh Smith ở độ cao phù hợp và thử thanh trước khi tựa."), t("Hạ ngực về thanh rồi đẩy ra; nâng thanh lên nếu không giữ được thân thẳng."), "split", undefined, { start: [0, 4], end: [-51, 47] })
    }
  },
  dip: {
    references: [exrx("Chest Dip", "PectoralSternal/BWChestDip")],
    motion: { position: "hang", joint: "elbow", start: [-87, -89], end: [-132, -38], error: [-175, -22], lowerFirst: true },
    setup: t("Nắm trọn tay cầm, giữ vai cách tai và bắt đầu ở độ cao có thể kiểm soát."),
    effort: t("Ấn tay cầm xuống, duỗi khuỷu nhưng không bật khóa."),
    control: t("Gập khuỷu chậm trong tầm vai thấy thoải mái."),
    mistakes: [mistake("Hạ quá sâu", "Dừng trước khi vai bị kéo ra trước hoặc thấy đau."), mistake("Vung thân", "Giữ thân yên và dùng mức trợ lực dễ kiểm soát.")],
    gear: {
      machine: gear(t("Chỉnh ghế để nắm được hai tay cầm cạnh hông mà không phải nhún vai; đặt chân chắc trên sàn hoặc bàn đạp."), t("Ấn tay cầm xuống, giữ hông trên ghế; cho tay cầm trở lên chậm mà không nhấc vai."), "sit", undefined, { start: [-105, 15], end: [-69, -68], error: [-125, 34], lowerFirst: false }),
      resistance_band: gear(t("Gắn dây hỗ trợ đúng hướng dẫn vào xà kép, kiểm tra hai bên cân trước khi lên."), t("Giữ lực tì đều lên dây và xuống chậm, tránh bật ra khỏi đáy."), "kneel", "behind")
    }
  }
});
