import { compose, gear, mistake, type Family } from "./compose";
import { t } from "./movements/shared";
import { nsca } from "./references";

const squat: Family["motion"] = { position: "stand", joint: "knee", start: [-87, -89], end: [-16, -108], error: [-55, -69], trunk: [90, 58], lowerFirst: true };

const reverseLunge = {
  effort: t("Đạp qua bàn chân trước đang trụ để đứng lên, rồi thu chân sau về.", "Drive through the planted front foot to stand, then bring the rear foot back in."),
  control: t("Giữ chân trước tại chỗ, bước chân kia lùi và hạ gối sau có kiểm soát.", "Keep the front foot planted, step back with the other foot and lower the rear knee under control.")
};

export const squatGuides = compose({
  squat: {
    references: [nsca("§2.2 Back Squat; §5.7 Kettlebell Front Squat")], motion: squat,
    setup: t("Đặt chân vững với hướng mũi chân tự nhiên, hít vào và gồng thân trước khi hạ.", "Set stable feet at a natural toe angle; inhale and brace before descending."),
    effort: t("Gập hông và gối cùng nhau rồi đạp cả bàn chân để đứng.", "Bend hips and knees together, then drive through the whole foot to stand."),
    control: t("Hạ tới tầm còn giữ gót và có thể đứng lên không giật.", "Descend only as far as you can keep the heels down and stand without jerking."),
    mistakes: [mistake("Dồn lên mũi chân", "Shifting onto the toes", "Giữ bàn chân tì đều; giảm độ sâu nếu gót nhấc.", "Keep pressure across the whole foot; shorten depth if your heels rise."), mistake("Hông vọt lên trước vai", "Hips rising ahead of the chest", "Đứng lên với hông và vai cùng nhịp.", "Let hips and shoulders rise together.")],
    gear: {
      dumbbell: gear(t("Giữ hai tạ cạnh hông hoặc sát trước vai.", "Hold the bells at your sides or close to the front of your shoulders."), t("Giữ tạ yên, không quăng lên khi đứng.", "Keep the bells still instead of swinging them up.")),
      smith: gear(t("Thử đường ray với thanh nhẹ; cài chốt an toàn ngay dưới tầm hạ.", "Test the track with light weight and set the stops just below your depth."), t("Đạp đều qua bàn chân; điều chỉnh vị trí chân nếu ray kéo lệch trọng tâm.", "Drive evenly through the feet; reposition them if the track pulls you off balance.")),
      machine: gear(t("Chỉnh đệm vai/lưng và chốt dừng theo hướng dẫn máy squat.", "Adjust the shoulder or back pads and safety stops as directed on the squat machine."), t("Giữ thân tựa đệm, không cố vượt tầm khớp thoải mái.", "Stay supported and don't force depth beyond your comfortable range.")),
      resistance_band: gear(t("Đạp giữa dây và giữ hai đầu sát vai, tránh để dây sát cổ.", "Stand on the band midpoint and hold the ends at the shoulders, away from the neck."), t("Đạp đều hai chân khi lực dây tăng, hạ từ từ lúc dây bớt căng.", "Press evenly against the rising tension and descend slowly as it eases."), undefined, "foot")
    }
  },
  leg_press: {
    references: [nsca("§2.5 Hip Sled; §2.6 Seated Leg Press")], motion: { ...squat, position: "sit" },
    setup: t("Tì toàn bộ bàn chân lên bàn đạp và giữ hông trên đệm.", "Plant the whole foot on the platform and keep hips against the pad."),
    effort: t("Đẩy bàn đạp ra bằng cả bàn chân, không bật khóa gối.", "Push the platform away through both whole feet without snapping the knees locked."),
    control: t("Hạ trước khi lưng dưới cuộn khỏi đệm.", "Return only as far as the pelvis stays on the pad."),
    mistakes: [mistake("Gót nhấc", "Heels lifting", "Đặt chân vững và giảm độ sâu.", "Set your feet securely and shorten the range."), mistake("Hông cuộn khỏi ghế", "Pelvis lifting off the pad", "Giảm độ sâu hoặc điều chỉnh ghế.", "Use less depth or adjust the seat.")],
    gear: {

    }
  },
  split_squat: {
    references: [nsca("§2.8 Forward Step Lunge (split-stance pattern); §5.2 Bulgarian Squat")], motion: { ...squat, position: "split", start: [-78, -96], end: [-21, -103] },
    setup: t("Đứng so le trên hai đường rộng bằng hông, gót chân trước đặt chắc.", "Set a staggered stance on hip-width tracks and plant the front heel."),
    effort: t("Hạ hông giữa hai chân rồi đạp chân trước để đứng lên.", "Lower between your feet; drive through the lead foot to rise."),
    control: t("Giữ chân ở nguyên chỗ và hạ trong tầm có thể giữ thăng bằng.", "Keep both feet in place and descend only as far as you can balance."),
    mistakes: [mistake("Gót trước nhấc", "Lead heel lifting", "Đổi độ dài bước và giữ áp lực trên cả bàn chân trước.", "Adjust stance length and keep pressure over the whole lead foot."), mistake("Đổ ngực về trước", "Chest collapsing forward", "Giữ thân vững, chỉ nghiêng tự nhiên và giảm tải nếu cần.", "Keep the torso steady with a natural lean; reduce load if needed.")],
    gear: {
      barbell: gear(t("Đặt thanh lên phần lưng trên, bước so le trước khi bắt đầu rep.", "Set the bar across the upper back and stagger the feet before the first rep."), t("Giữ thanh nằm yên trên lưng và đẩy cả bàn chân trước.", "Keep the bar stable on the back and push through the whole lead foot.")),
      smith: gear(t("Cài chốt; canh chân trước để ray cho phép hạ thoải mái.", "Set the stops; line up the lead foot so the track allows a comfortable descent."), t("Theo ray, không để chân trước trượt khỏi vị trí.", "Follow the rail without sliding the lead foot.")),
      resistance_band: gear(t("Đạp dây dưới chân trước và giữ hai đầu sát vai hoặc bên hông.", "Pin the band under the lead foot and hold the ends by shoulders or hips."), t("Giữ dây ở giữa chân dưới tải; hạ êm qua lúc lực căng giảm.", "Keep the band centered underfoot; lower smoothly through decreasing tension."), undefined, "foot")
    }
  },
  lunge: {
    references: [nsca("§2.8 Forward Step Lunge")], motion: { ...squat, position: "split", start: [-79, -92], end: [-35, -97] },
    setup: t("Đứng thẳng trước khi bước; chừa khoảng cách ngang để giữ thăng bằng.", "Stand tall before stepping and leave lateral room to balance."),
    effort: t("Bước tới, hạ giữa hai chân rồi đạp chân trước để trở về.", "Step forward, lower between your feet and push through the lead foot to return."),
    control: t("Tiếp đất êm và hạ gối sau trong tầm bạn kiểm soát.", "Land softly and lower the rear knee only as far as you can control."),
    mistakes: [mistake("Bước trên một đường hẹp", "Stepping onto a tightrope", "Giữ hai chân trên hai đường song song rộng tự nhiên.", "Keep the feet on natural-width parallel tracks."), mistake("Đổ thân ở điểm thấp", "Collapsing at the bottom", "Rút ngắn tầm và chậm lại khi tiếp đất.", "Shorten the range and slow down as you land.")],
    gear: {
      barbell: gear(t("Đưa thanh lên lưng trên từ giá; dọn chỗ trước khi rời giá.", "Take the bar onto your upper back from a rack and clear the stepping area."), t("Bước êm, giữ thanh cân khi đẩy lùi về.", "Step softly and keep the bar level as you push back.")),
      smith: { ...gear(t("Đặt chốt và chọn điểm đặt chân giúp thanh đi thẳng theo ray.", "Set the safeties and choose foot placement that keeps the bar on its vertical path."), t("Đứng lên theo đường ray, không đẩy thanh lệch khỏi ray.", "Stand along the track without pressing the bar away from it.")), ...reverseLunge },
      resistance_band: { ...gear(t("Đặt dây an toàn dưới chân trụ, giữ tay cầm ngang vai.", "Secure the band under the stationary foot and hold handles near the shoulders."), t("Giữ chân trước đè lên dây cả khi đứng lên.", "Keep the front foot on the band as you rise."), undefined, "foot"), ...reverseLunge }
    }
  },
  step_up: {
    references: [nsca("§2.7 Step-Up")], motion: { ...squat, position: "step", start: [-30, -85], end: [-90, -89], trailingLeg: [[-96, -96], [-110, -130]], trunk: [77, 90], lowerFirst: false },
    setup: t("Dùng bục chắc, đủ thấp để kiểm soát và đặt cả bàn chân lên.", "Use a stable box low enough to control and plant the full foot."),
    effort: t("Đạp chân trên bục để nâng người, tránh bật chân dưới.", "Drive through the foot on the box rather than springing from the floor."),
    control: t("Hạ chậm cho đến khi chân dưới chạm sàn nhẹ nhàng.", "Lower until the trailing foot touches down softly."),
    mistakes: [mistake("Bật từ chân dưới", "Springing from the floor", "Dồn lực vào chân trên bục, dùng bục thấp hơn nếu cần.", "Load the foot on the box; use a lower box if needed."), mistake("Ngã người sang bên", "Tipping to the side", "Giữ hông ngang và nhìn thẳng, giảm tải.", "Keep the pelvis level and eyes forward; reduce load.")],
    gear: {
      bodyweight: gear(t("Đặt bục chắc trên sàn; dùng điểm tựa nếu chưa vững.", "Set a stable box on level ground; use a support for balance if needed."), t("Đứng thẳng trên chân trụ trước khi bước xuống.", "Stand tall over the supporting leg before stepping down.")),
      dumbbell: gear(t("Cầm một tạ mỗi bên hông, chừa lối xuống bục.", "Hold a bell by each hip and clear a path down."), t("Giữ hai quả tạ yên khi chuyển trọng lượng.", "Keep the weights still as your weight shifts.")),
      barbell: gear(t("Dùng thanh nhẹ trên lưng trên và bục không trượt.", "Use a light bar on the upper back and a nonslip box."), t("Giữ thanh cân, bước xuống thay vì nhảy.", "Keep the bar level; step down instead of jumping.")),
      resistance_band: gear(t("Ghim dây dưới chân trên bục và giữ hai đầu sát người.", "Pin the band under the box foot and hold both ends close."), t("Giữ chân trên dây khi hạ; không nhấc chân lúc dây đang căng.", "Keep the foot pinning the band during the descent; never lift it while under tension."), undefined, "boxFoot")
    }
  }
});
