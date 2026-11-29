import { describe, expect, it } from "vitest";
import { goalDailyCalorieChange, goalMacros, goalWeeklyChangeKg, minimumCalories } from "./index";

describe("goal targets", () => {
  it("plans a weekly change per goal from body weight", () => {
    expect(goalWeeklyChangeKg("fat_loss", 80)).toBe(-0.4);
    expect(goalWeeklyChangeKg("hypertrophy", 80)).toBe(0.2);
    expect(goalWeeklyChangeKg("general", 80)).toBe(0);
    expect(Math.round(goalDailyCalorieChange("fat_loss", 80))).toBe(-440);
    expect(Math.round(goalDailyCalorieChange("hypertrophy", 80))).toBe(220);
  });

  it("splits macros with protein from weight and carbs as the remainder", () => {
    expect(goalMacros(2000, "hypertrophy", 80)).toEqual({ calories: 2000, protein: 144, carbs: 230, fat: 56 });
  });

  it("cuts carbs, then fat down to 15 %, then protein when calories are tight", () => {
    expect(goalMacros(1200, "fat_loss", 100)).toEqual({ calories: 1200, protein: 200, carbs: 26, fat: 33 });
    const tight = goalMacros(1200, "fat_loss", 150);
    expect(tight).toEqual({ calories: 1200, protein: 255, carbs: 0, fat: 20 });
    expect(tight.protein * 4 + tight.fat * 9).toBeLessThanOrEqual(1200);
    const odd = goalMacros(1210, "fat_loss", 150);
    expect(odd.fat * 9).toBeGreaterThanOrEqual(1210 * 0.15);
  });

  it("uses a higher calorie floor for men", () => {
    expect(minimumCalories("male")).toBe(1500);
    expect(minimumCalories("female")).toBe(1200);
    expect(minimumCalories(undefined)).toBe(1200);
  });
});
