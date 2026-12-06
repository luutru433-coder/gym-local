import { compose, gear, mistake, t, type Family } from "./compose";
import { nsca } from "./references";

const squat: Family["motion"] = { position: "stand", joint: "knee", start: [-87, -89], end: [-16, -108], error: [-55, -69], trunk: [90, 58], lowerFirst: true };

const reverseLunge = {
  effort: t("Đạp qua bàn chân trước đang trụ để đứng lên, rồi thu chân sau về."),
  control: t("Giữ chân trước tại chỗ, bước chân kia lùi và hạ gối sau có kiểm soát.")
};

export const squatGuides = compose({
  squat: {
    references: [nsca("§2.2 Back Squat; §5.7 Kettlebell Front Squat")], motion: squat,
    setup: t("Đặt chân vững với hướng mũi chân tự nhiên, hít vào và gồng thân trước khi hạ."),
    effort: t("Gập hông và gối cùng nhau rồi đạp cả bàn chân để đứng."),
    control: t("Hạ tới tầm còn giữ gót và có thể đứng lên không giật."),
    mistakes: [mistake("Dồn lên mũi chân", "Giữ bàn chân tì đều; giảm độ sâu nếu gót nhấc."), mistake("Hông vọt lên trước vai", "Đứng lên với hông và vai cùng nhịp.")],
    gear: {
      dumbbell: gear(t("Giữ hai tạ cạnh hông hoặc sát trước vai."), t("Giữ tạ yên, không quăng lên khi đứng.")),
      smith: gear(t("Thử đường ray với thanh nhẹ; cài chốt an toàn ngay dưới tầm hạ."), t("Đạp đều qua bàn chân; điều chỉnh vị trí chân nếu ray kéo lệch trọng tâm.")),
      machine: gear(t("Chỉnh đệm vai/lưng và chốt dừng theo hướng dẫn máy squat."), t("Giữ thân tựa đệm, không cố vượt tầm khớp thoải mái.")),
      resistance_band: gear(t("Đạp giữa dây và giữ hai đầu sát vai, tránh để dây sát cổ."), t("Đạp đều hai chân khi lực dây tăng, hạ từ từ lúc dây bớt căng."), undefined, "foot")
    }
  },
  leg_press: {
    references: [nsca("§2.5 Hip Sled; §2.6 Seated Leg Press")], motion: { ...squat, position: "sit" },
    setup: t("Tì toàn bộ bàn chân lên bàn đạp và giữ hông trên đệm."),
    effort: t("Đẩy bàn đạp ra bằng cả bàn chân, không bật khóa gối."),
    control: t("Hạ trước khi lưng dưới cuộn khỏi đệm."),
    mistakes: [mistake("Gót nhấc", "Đặt chân vững và giảm độ sâu."), mistake("Hông cuộn khỏi ghế", "Giảm độ sâu hoặc điều chỉnh ghế.")],
    gear: {

    }
  },
  split_squat: {
    references: [nsca("§2.8 Forward Step Lunge (split-stance pattern); §5.2 Bulgarian Squat")], motion: { ...squat, position: "split", start: [-78, -96], end: [-21, -103] },
    setup: t("Đứng so le trên hai đường rộng bằng hông, gót chân trước đặt chắc."),
    effort: t("Hạ hông giữa hai chân rồi đạp chân trước để đứng lên."),
    control: t("Giữ chân ở nguyên chỗ và hạ trong tầm có thể giữ thăng bằng."),
    mistakes: [mistake("Gót trước nhấc", "Đổi độ dài bước và giữ áp lực trên cả bàn chân trước."), mistake("Đổ ngực về trước", "Giữ thân vững, chỉ nghiêng tự nhiên và giảm tải nếu cần.")],
    gear: {
      barbell: gear(t("Đặt thanh lên phần lưng trên, bước so le trước khi bắt đầu rep."), t("Giữ thanh nằm yên trên lưng và đẩy cả bàn chân trước.")),
      smith: gear(t("Cài chốt; canh chân trước để ray cho phép hạ thoải mái."), t("Theo ray, không để chân trước trượt khỏi vị trí.")),
      resistance_band: gear(t("Đạp dây dưới chân trước và giữ hai đầu sát vai hoặc bên hông."), t("Giữ dây ở giữa chân dưới tải; hạ êm qua lúc lực căng giảm."), undefined, "foot")
    }
  },
  lunge: {
    references: [nsca("§2.8 Forward Step Lunge")], motion: { ...squat, position: "split", start: [-79, -92], end: [-35, -97] },
    setup: t("Đứng thẳng trước khi bước; chừa khoảng cách ngang để giữ thăng bằng."),
    effort: t("Bước tới, hạ giữa hai chân rồi đạp chân trước để trở về."),
    control: t("Tiếp đất êm và hạ gối sau trong tầm bạn kiểm soát."),
    mistakes: [mistake("Bước trên một đường hẹp", "Giữ hai chân trên hai đường song song rộng tự nhiên."), mistake("Đổ thân ở điểm thấp", "Rút ngắn tầm và chậm lại khi tiếp đất.")],
    gear: {
      barbell: gear(t("Đưa thanh lên lưng trên từ giá; dọn chỗ trước khi rời giá."), t("Bước êm, giữ thanh cân khi đẩy lùi về.")),
      smith: { ...gear(t("Đặt chốt và chọn điểm đặt chân giúp thanh đi thẳng theo ray."), t("Đứng lên theo đường ray, không đẩy thanh lệch khỏi ray.")), ...reverseLunge },
      resistance_band: { ...gear(t("Đặt dây an toàn dưới chân trụ, giữ tay cầm ngang vai."), t("Giữ chân trước đè lên dây cả khi đứng lên."), undefined, "foot"), ...reverseLunge }
    }
  },
  step_up: {
    references: [nsca("§2.7 Step-Up")], motion: { ...squat, position: "step", start: [-30, -85], end: [-90, -89], trailingLeg: [[-96, -96], [-110, -130]], trunk: [77, 90], lowerFirst: false },
    setup: t("Dùng bục chắc, đủ thấp để kiểm soát và đặt cả bàn chân lên."),
    effort: t("Đạp chân trên bục để nâng người, tránh bật chân dưới."),
    control: t("Hạ chậm cho đến khi chân dưới chạm sàn nhẹ nhàng."),
    mistakes: [mistake("Bật từ chân dưới", "Dồn lực vào chân trên bục, dùng bục thấp hơn nếu cần."), mistake("Ngã người sang bên", "Giữ hông ngang và nhìn thẳng, giảm tải.")],
    gear: {
      bodyweight: gear(t("Đặt bục chắc trên sàn; dùng điểm tựa nếu chưa vững."), t("Đứng thẳng trên chân trụ trước khi bước xuống.")),
      dumbbell: gear(t("Cầm một tạ mỗi bên hông, chừa lối xuống bục."), t("Giữ hai quả tạ yên khi chuyển trọng lượng.")),
      barbell: gear(t("Dùng thanh nhẹ trên lưng trên và bục không trượt."), t("Giữ thanh cân, bước xuống thay vì nhảy.")),
      resistance_band: gear(t("Ghim dây dưới chân trên bục và giữ hai đầu sát người."), t("Giữ chân trên dây khi hạ; không nhấc chân lúc dây đang căng."), undefined, "boxFoot")
    }
  }
});
