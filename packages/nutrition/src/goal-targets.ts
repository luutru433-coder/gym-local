import type { Goal } from "@gym/contracts";

/** Energy stored in or released from one kilogram of body weight change. */
export const KCAL_PER_KG_BODY_WEIGHT = 7700;

/**
 * Planned weekly weight change as a share of body weight.
 * Fat loss sits inside the 0.5–1 %/week range RP Diet Coach and Fitia publish; muscle gain inside RP's 0.125–0.5 %.
 */
export const GOAL_WEEKLY_RATE: Record<Goal, number> = {
  fat_loss: -0.005,
  general: 0,
  strength: 0.0025,
  hypertrophy: 0.0025
};

/** Protein per kg body weight: higher in a deficit to keep muscle. */
export const GOAL_PROTEIN_G_PER_KG: Record<Goal, number> = {
  fat_loss: 2,
  general: 1.6,
  strength: 1.8,
  hypertrophy: 1.8
};

export const TARGET_FAT_SHARE = 0.25;
export const TARGET_MIN_FAT_SHARE = 0.15;
export const MIN_CALORIES_BY_SEX = { female: 1200, male: 1500 } as const;
export const MIN_CALORIES_UNSPECIFIED = 1200;

export interface GoalMacros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function minimumCalories(sex: "female" | "male" | undefined): number {
  return sex ? MIN_CALORIES_BY_SEX[sex] : MIN_CALORIES_UNSPECIFIED;
}

/** Daily calories added to (or removed from) maintenance for the goal's weekly rate. */
export function goalDailyCalorieChange(goal: Goal, weightKg: number): number {
  return (GOAL_WEEKLY_RATE[goal] * weightKg * KCAL_PER_KG_BODY_WEIGHT) / 7;
}

export function goalWeeklyChangeKg(goal: Goal, weightKg: number): number {
  return Math.round(GOAL_WEEKLY_RATE[goal] * weightKg * 100) / 100;
}

/**
 * Splits calories for a goal: protein from body weight, fat at 25 % (never under 15 %), carbs take the rest.
 * When calories are too low for that, carbs give way first, then fat down to 15 %, and protein last.
 */
export function goalMacros(calories: number, goal: Goal, weightKg: number): GoalMacros {
  const minFat = Math.round((calories * TARGET_MIN_FAT_SHARE) / 9);
  const protein = Math.max(0, Math.min(Math.round(weightKg * GOAL_PROTEIN_G_PER_KG[goal]), Math.floor((calories - minFat * 9) / 4)));
  const fat = Math.max(0, Math.min(Math.round((calories * TARGET_FAT_SHARE) / 9), Math.floor((calories - protein * 4) / 9)));
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { calories, protein, carbs, fat };
}
