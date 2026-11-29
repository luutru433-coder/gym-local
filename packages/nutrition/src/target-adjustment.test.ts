import { describe, expect, it } from "vitest";
import type { MealEntry, NutritionTarget } from "@gym/contracts";
import { nutritionTargetNeedsConfirmation, confirmNutritionTarget, suggestCalorieTarget } from "./index";

const target: NutritionTarget = { calories: 2500, protein: 120, carbs: 349, fat: 69, waterMl: 2625, formulaVersion: 1, source: "estimated", confirmedAt: "2026-08-01T00:00:00.000Z" };

function day(offset: number): string {
  return new Date(Date.UTC(2026, 7, 1 + offset)).toISOString().slice(0, 10);
}

function meals(days: number[], calories: number): MealEntry[] {
  return days.map((offset) => ({
    id: `meal_${offset}`, date: day(offset), meal: "lunch", foodId: "food", foodNameSnapshot: { vi: "Cơm", en: "Rice" }, grams: 100,
    nutrientsSnapshot: { calories, protein: 0, carbs: 0, fat: 0 }, createdAt: `${day(offset)}T05:00:00.000Z`
  } as MealEntry));
}

const everyDay = Array.from({ length: 21 }, (_, index) => index);
const flat = [0, 7, 14, 20].map((offset) => ({ date: day(offset), trend: 75 }));

describe("suggestCalorieTarget", () => {
  it("keeps the target when intake at target holds weight for a maintenance goal", () => {
    const result = suggestCalorieTarget({ trend: flat, meals: meals(everyDay, 2500), target, goal: "general", today: day(21) });
    expect(result).toMatchObject({ status: "on_track", averageIntake: 2500, estimatedExpenditure: 2500, suggestedCalories: 2500, weighIns: 4, spanDays: 20, loggedDays: 21 });
  });

  it("estimates expenditure from intake and trend change and applies the fat-loss deficit", () => {
    // Losing 1 kg in 20 days on 2200 kcal: 2200 + 7700 / 20 = 2585 kcal spent; minus 0.5 % of 74 kg a week ≈ 407 kcal a day.
    const trend = [0, 10, 20].map((offset) => ({ date: day(offset), trend: 75 - offset / 20 }));
    const result = suggestCalorieTarget({ trend, meals: meals(everyDay, 2200), target: { ...target, calories: 2400 }, goal: "fat_loss", today: day(21) });
    expect(result).toMatchObject({ status: "adjust", estimatedExpenditure: 2585, trendChangeKg: -1, weeklyChangeKg: -0.35, goalWeeklyChangeKg: -0.37, suggestedCalories: 2180, limited: false });
    if (result.status !== "adjust") throw new Error("expected a suggestion");
    expect(result.suggestedTarget).toEqual({ calories: 2180, protein: 148, carbs: 260, fat: 61, waterMl: 2590, formulaVersion: 2, source: "manual" });
    expect(nutritionTargetNeedsConfirmation(confirmNutritionTarget(result.suggestedTarget))).toBe(false);
  });

  it("adds a small surplus for muscle gain", () => {
    const result = suggestCalorieTarget({ trend: flat, meals: meals(everyDay, 2500), target, goal: "hypertrophy", today: day(21) });
    expect(result).toMatchObject({ status: "adjust", estimatedExpenditure: 2500, goalWeeklyChangeKg: 0.19, suggestedCalories: 2710, suggestedTarget: { protein: 135, fat: 75, carbs: 374 } });
  });

  it("follows a goal switch on the next weigh-in", () => {
    const base = { trend: flat, meals: meals(everyDay, 2500), target, today: day(21) };
    expect(suggestCalorieTarget({ ...base, goal: "general" })).toMatchObject({ status: "on_track", suggestedCalories: 2500 });
    expect(suggestCalorieTarget({ ...base, goal: "fat_loss" })).toMatchObject({ status: "adjust", suggestedCalories: 2200, limited: true });
    expect(suggestCalorieTarget({ ...base, goal: "strength" })).toMatchObject({ status: "adjust", suggestedCalories: 2710 });
  });

  it("keeps protein and fat within the suggested calories", () => {
    const heavy = [0, 7, 14, 20].map((offset) => ({ date: day(offset), trend: 150 }));
    const result = suggestCalorieTarget({ trend: heavy, meals: meals(everyDay, 1100), target: { ...target, calories: 1500 }, goal: "fat_loss", today: day(21) });
    if (result.status === "insufficient") throw new Error("expected a suggestion");
    expect(result.suggestedTarget).toMatchObject({ calories: 1200, protein: 255, fat: 20, carbs: 0 });
    expect(result.suggestedTarget.protein * 4 + result.suggestedTarget.fat * 9).toBeLessThanOrEqual(1200);
  });

  it("suggests new macros when protein moves even though calories hold", () => {
    const base = { trend: flat, meals: meals(everyDay, 2500), target, goal: "general" as const, today: day(21) };
    expect(suggestCalorieTarget(base)).toMatchObject({ status: "on_track" });
    expect(suggestCalorieTarget({ ...base, target: { ...target, protein: 100 } })).toMatchObject({ status: "adjust", suggestedCalories: 2500, suggestedTarget: { protein: 120 } });
  });

  it("limits one suggestion to 300 kcal", () => {
    const result = suggestCalorieTarget({ trend: flat, meals: meals(everyDay, 1800), target, goal: "general", today: day(21) });
    expect(result).toMatchObject({ status: "adjust", suggestedCalories: 2200, limited: true });
  });

  it("uses a 1200 kcal floor for women and 1500 kcal for men, and never raises a lower target to it", () => {
    const base = { trend: flat, meals: meals(everyDay, 1300), target: { ...target, calories: 1500, protein: 150 }, goal: "fat_loss" as const, today: day(21) };
    expect(suggestCalorieTarget({ ...base, biologicalSex: "female" })).toMatchObject({ status: "adjust", suggestedCalories: 1200, limited: true });
    expect(suggestCalorieTarget({ ...base, biologicalSex: "male" })).toMatchObject({ status: "on_track", suggestedCalories: 1500 });
    const lower = suggestCalorieTarget({ ...base, meals: meals(everyDay, 1050), target: { ...target, calories: 1100, protein: 150 }, biologicalSex: "female" });
    expect(lower).toMatchObject({ status: "on_track", suggestedCalories: 1100 });
  });

  it("ignores today's open diary and days outside the weigh-in span", () => {
    const result = suggestCalorieTarget({ trend: flat, meals: [...meals(everyDay, 2500), ...meals([21, 22], 9000)], target, goal: "general", today: day(21) });
    expect(result).toMatchObject({ status: "on_track", averageIntake: 2500 });
  });

  it("asks for more data instead of guessing", () => {
    const base = { trend: flat, meals: meals(everyDay, 2500), target, goal: "general" as const, today: day(21) };
    expect(suggestCalorieTarget({ ...base, target: undefined })).toMatchObject({ status: "insufficient", reason: "no_target" });
    expect(suggestCalorieTarget({ ...base, trend: flat.slice(0, 2) })).toMatchObject({ status: "insufficient", reason: "weigh_ins", weighIns: 2 });
    expect(suggestCalorieTarget({ ...base, trend: [0, 5, 10].map((offset) => ({ date: day(offset), trend: 75 })) })).toMatchObject({ status: "insufficient", reason: "weigh_ins", spanDays: 10 });
    expect(suggestCalorieTarget({ ...base, meals: meals([1, 2, 3, 4, 5, 6, 7, 8, 9], 2500), trend: flat })).toMatchObject({ status: "insufficient", reason: "intake", loggedDays: 9 });
    expect(suggestCalorieTarget({ ...base, meals: meals(everyDay, 400), trend: flat })).toMatchObject({ status: "insufficient", reason: "implausible" });
    // Weigh-ins older than three weeks do not count.
    expect(suggestCalorieTarget({ ...base, trend: flat, today: day(40) })).toMatchObject({ status: "insufficient", reason: "weigh_ins" });
  });
});
