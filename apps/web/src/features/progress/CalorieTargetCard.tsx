import { useState } from "react";
import { Flame } from "lucide-react";
import { Button, Card, Notice, SectionTitle } from "@gym/ui";
import type { WeightTrendPoint } from "@gym/progress";
import type { NutritionTarget, Profile } from "@gym/contracts";
import { TARGET_ADJUSTMENT_MIN_STEP_KCAL, confirmNutritionTarget, estimateNutritionTarget, suggestCalorieTarget } from "@gym/nutrition";
import { calorieCheckDismissedWeighIn, dismissCalorieCheck } from "@gym/storage/device";
import { formatNumber } from "../../lib/i18n";
import { useGymStore } from "../../store/useGymStore";
import "./CalorieTargetCard.css";

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Formula target at the newly entered weight, used until there is enough diary data to measure expenditure. */
function estimateAtWeight(profile: Profile, weightKg: number): NutritionTarget | undefined {
  const { biologicalSex, age, heightCm, activityFactor, goal } = profile;
  if ((biologicalSex !== "female" && biologicalSex !== "male") || !age || !heightCm || !activityFactor) return undefined;
  try {
    return estimateNutritionTarget({ biologicalSex, age, heightCm, weightKg, activityFactor, goal });
  } catch {
    return undefined;
  }
}

function shortDate(date: string, locale: "vi" | "en"): string {
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", { day: "2-digit", month: "2-digit" }).format(new Date(`${date}T12:00:00`));
}

function signed(value: number, locale: "vi" | "en", digits: number): string {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatNumber(Math.abs(value), locale, digits)}`;
}

export function CalorieTargetCard({ trend }: { trend: WeightTrendPoint[] }) {
  const profile = useGymStore((state) => state.profile)!;
  const meals = useGymStore((state) => state.meals);
  const updateProfile = useGymStore((state) => state.updateProfile);
  const locale = profile.locale;
  const vi = locale === "vi";
  const [today] = useState(() => localDateKey(new Date()));
  const [dismissedWeighIn, setDismissedWeighIn] = useState(() => calorieCheckDismissedWeighIn());
  const [saving, setSaving] = useState(false);
  const [accepted, setAccepted] = useState<{ weighIn: string; calories: number }>();
  const [failed, setFailed] = useState(false);

  const latest = trend.at(-1);
  const latestWeightKg = latest ? Math.round(latest.value * 10) / 10 : undefined;
  const currentTarget = profile.nutritionTarget?.confirmedAt ? profile.nutritionTarget : undefined;
  // Anchored to the latest weigh-in, so the suggestion only changes when a new weight is entered.
  const anchor = latest && latest.date < today ? latest.date : today;
  const weighInKey = latest ? `${latest.date}:${latest.value}` : undefined;
  const acceptedCalories = accepted && accepted.weighIn === weighInKey ? accepted.calories : undefined;
  const result = suggestCalorieTarget({
    trend,
    meals,
    target: currentTarget,
    goal: profile.goal,
    biologicalSex: profile.biologicalSex === "female" || profile.biologicalSex === "male" ? profile.biologicalSex : undefined,
    today: anchor
  });
  const estimate = result.status === "insufficient" && latestWeightKg !== undefined ? estimateAtWeight(profile, latestWeightKg) : undefined;
  const fallback = estimate && (!currentTarget || Math.abs(estimate.calories - currentTarget.calories) >= TARGET_ADJUSTMENT_MIN_STEP_KCAL || estimate.protein !== currentTarget.protein) ? estimate : undefined;
  const dismissed = Boolean(weighInKey && dismissedWeighIn === weighInKey);

  const dismiss = () => {
    if (!weighInKey) return;
    dismissCalorieCheck(weighInKey);
    setDismissedWeighIn(weighInKey);
  };

  const save = async (next: NutritionTarget) => {
    setSaving(true);
    setFailed(false);
    try {
      await updateProfile({ ...profile, weightKg: latestWeightKg !== undefined && latestWeightKg >= 35 && latestWeightKg <= 350 ? latestWeightKg : profile.weightKg, nutritionTarget: confirmNutritionTarget(next), updatedAt: new Date().toISOString() });
      if (weighInKey) setAccepted({ weighIn: weighInKey, calories: next.calories });
      dismiss();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const acceptedNotice = acceptedCalories !== undefined
    ? <Notice tone="success">{vi ? `Đã đổi mục tiêu thành ${formatNumber(acceptedCalories, locale, 0)} kcal/ngày.` : `Target changed to ${formatNumber(acceptedCalories, locale, 0)} kcal/day.`}</Notice>
    : undefined;
  const suggestion = (from: number | undefined, next: NutritionTarget, label: string) => acceptedNotice
    ?? (dismissed
      ? <p className="calorie-check__text">{vi ? "Đã bỏ qua gợi ý. App sẽ tính lại khi bạn nhập cân mới." : "Suggestion ignored. The app recalculates when you enter a new weight."}</p>
      : <div className="calorie-check__suggestion">
        <p><span>{label}</span><strong>{from !== undefined ? `${formatNumber(from, locale, 0)} → ` : ""}{formatNumber(next.calories, locale, 0)} kcal</strong></p>
        <small>{vi
          ? `Đạm ${next.protein} g · bột đường ${next.carbs} g · béo ${next.fat} g`
          : `Protein ${next.protein} g · carbs ${next.carbs} g · fat ${next.fat} g`}</small>
        <div className="calorie-check__actions">
          <Button size="sm" disabled={saving} onClick={() => void save(next)}>{vi ? "Dùng mục tiêu mới" : "Use new target"}</Button>
          <Button size="sm" variant="secondary" disabled={saving} onClick={dismiss}>{vi ? "Bỏ qua" : "Ignore"}</Button>
        </div>
        {failed ? <Notice tone="warning">{vi ? "Không thể lưu mục tiêu mới." : "Could not save the new target."}</Notice> : null}
      </div>);

  let body;
  if (result.status === "insufficient") {
    const have = vi
      ? `Hiện có ${result.weighIns} lần cân trải trên ${result.spanDays} ngày và ${result.loggedDays} ngày có nhật ký ăn.`
      : `So far: ${result.weighIns} weigh-ins across ${result.spanDays} days and ${result.loggedDays} days with a food diary.`;
    body = <>
      <p className="calorie-check__text">{result.reason === "no_target" && !fallback
        ? (vi ? "Hãy nhập đủ tuổi, giới tính, chiều cao và mức hoạt động rồi xác nhận mục tiêu dinh dưỡng trong Cài đặt; sau đó app tính lại mỗi khi bạn nhập cân mới." : "Enter age, sex, height and activity, then confirm a nutrition target in Settings; the app then recalculates whenever you enter a new weight.")
        : result.reason === "implausible"
          ? (vi ? "Số liệu 3 tuần gần đây cho kết quả không hợp lý (có thể nhật ký ăn còn thiếu), nên app chỉ dùng công thức theo cân mới." : "The last 3 weeks of data give an unrealistic result (the food diary may be incomplete), so the app only uses the formula at your new weight.")
          : result.reason === "no_target"
            ? (vi ? "Chưa có mục tiêu đã xác nhận; đây là mục tiêu theo công thức ở cân mới nhất." : "No confirmed target yet; this is the formula target at your latest weight.")
            : (vi
              ? `Để đo mức tiêu hao thật, cần ít nhất 3 lần cân trải trên 14 ngày và 10 ngày ghi bữa ăn trong 3 tuần gần nhất. ${have}`
              : `Measuring your real expenditure needs at least 3 weigh-ins across 14 days and 10 days of logged meals in the last 3 weeks. ${have}`)}</p>
      {fallback ? <>
        {suggestion(currentTarget?.calories, fallback, vi ? `Theo công thức ở ${formatNumber(latestWeightKg!, locale, 1)} kg` : `Formula at ${formatNumber(latestWeightKg!, locale, 1)} kg`)}
        <p className="fine-print">{vi
          ? "Mifflin–St Jeor × hệ số hoạt động, cộng/trừ theo mục tiêu (giảm mỡ −0,5%, tăng cơ +0,25% cân nặng mỗi tuần). Chỉ tính lại khi bạn nhập cân mới. Đây là ước tính, không phải tư vấn y tế."
          : "Mifflin–St Jeor × activity factor, adjusted for the goal (fat loss −0.5 %, muscle gain +0.25 % of body weight a week). Recalculated only when you enter a new weight. This is an estimate, not medical advice."}</p>
      </> : acceptedNotice ?? null}
    </>;
  } else {
    body = <>
      <dl className="chart-facts">
        <div><dt>{vi ? "Ăn trung bình" : "Average intake"}</dt><dd>{formatNumber(result.averageIntake, locale, 0)} kcal</dd></div>
        <div><dt>{vi ? "Xu hướng cân" : "Weight trend"}</dt><dd>{signed(result.weeklyChangeKg, locale, 2)} {vi ? "kg/tuần" : "kg/wk"}</dd></div>
        <div><dt>{vi ? "Mục tiêu" : "Goal pace"}</dt><dd>{signed(result.goalWeeklyChangeKg, locale, 2)} {vi ? "kg/tuần" : "kg/wk"}</dd></div>
        <div><dt>{vi ? "Tiêu hao ước tính" : "Est. expenditure"}</dt><dd>{formatNumber(result.estimatedExpenditure, locale, 0)} kcal</dd></div>
      </dl>
      {result.status === "on_track" && acceptedCalories === undefined
        ? <p className="calorie-check__text">{vi ? `Mục tiêu hiện tại ${formatNumber(result.currentCalories, locale, 0)} kcal/ngày vẫn phù hợp với số liệu của bạn.` : `Your current target of ${formatNumber(result.currentCalories, locale, 0)} kcal/day still fits your data.`}</p>
        : suggestion(result.currentCalories, result.suggestedTarget, vi ? "Gợi ý mục tiêu" : "Suggested target")}
      <p className="fine-print">{vi
        ? `Tính từ ${result.loggedDays} ngày có nhật ký và ${result.weighIns} lần cân, ${shortDate(result.fromDate, locale)}–${shortDate(result.toDate, locale)}. Ngày không ghi bữa ăn bị bỏ qua, nên ghi thiếu sẽ làm kết quả thấp hơn thực tế. Đạm theo cân nặng và mục tiêu; giảm calo thì bớt bột đường và béo trước. Mỗi lần đổi tối đa 300 kcal, chỉ tính lại khi bạn nhập cân mới. Đây là ước tính, không phải tư vấn y tế.`
        : `Based on ${result.loggedDays} logged days and ${result.weighIns} weigh-ins, ${shortDate(result.fromDate, locale)}–${shortDate(result.toDate, locale)}. Days without meals are skipped, so under-logging makes the result too low. Protein follows body weight and goal; calorie cuts come from carbs and fat first. Each change is at most 300 kcal and is recalculated only when you enter a new weight. This is an estimate, not medical advice.`}</p>
    </>;
  }

  return (
    <Card className="chart-card calorie-check">
      <SectionTitle eyebrow={vi ? "Theo lần cân gần nhất" : "From your latest weigh-in"} title={vi ? "Mục tiêu calo & macro" : "Calorie & macro target"} action={<Flame size={18} aria-hidden="true" />} />
      {body}
    </Card>
  );
}
