import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MealEntry, Profile } from "@gym/contracts";
import { weightTrend } from "@gym/progress";
import { dismissCalorieCheck } from "@gym/storage/device";
import { useGymStore } from "../../store/useGymStore";
import { CalorieTargetCard } from "./CalorieTargetCard";

function day(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function profile(locale: "vi" | "en"): Profile {
  return {
    id: "profile", displayName: "Minh", locale, units: "metric", experience: "intermediate", daysPerWeek: 4,
    locations: [], onboardingComplete: true, biologicalSex: "male", age: 30, heightCm: 175, weightKg: 75,
    activityFactor: 1.55, goal: "general", createdAt: "2026-08-01T00:00:00.000Z", updatedAt: "2026-08-01T00:00:00.000Z",
    nutritionTarget: { calories: 2500, protein: 120, carbs: 349, fat: 69, waterMl: 2625, formulaVersion: 2, source: "estimated", confirmedAt: "2026-08-01T00:00:00.000Z" }
  } as Profile;
}

function meals(calories: number, start = -20): MealEntry[] {
  return Array.from({ length: 20 }, (_, index) => ({
    id: `meal_${index}`, date: day(start + index), meal: "lunch", foodId: "food", foodNameSnapshot: { vi: "Cơm", en: "Rice" }, grams: 100,
    nutrientsSnapshot: { calories, protein: 0, carbs: 0, fat: 0 }, createdAt: "2026-08-01T00:00:00.000Z"
  } as MealEntry));
}

const steady = weightTrend([-20, -13, -6, -1].map((offset) => ({ date: day(offset), value: 75 })));

function setup(locale: "vi" | "en", calories: number, trend = steady, mealStart = -20) {
  const updateProfile = vi.fn<(profile: Profile) => Promise<void>>(async (next) => useGymStore.setState({ profile: next }));
  useGymStore.setState({ profile: profile(locale), meals: meals(calories, mealStart), updateProfile });
  render(<CalorieTargetCard trend={trend} />);
  return { user: userEvent.setup(), updateProfile };
}

afterEach(() => {
  cleanup();
  dismissCalorieCheck("");
});

describe("CalorieTargetCard", () => {
  it("saves the suggested target only after the user accepts it", async () => {
    const { user, updateProfile } = setup("vi", 2300);

    expect(screen.getByText(/2\.500 → 2\.300 kcal/)).toBeInTheDocument();
    expect(updateProfile).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Dùng mục tiêu mới" }));

    await waitFor(() => expect(updateProfile).toHaveBeenCalledTimes(1));
    expect(updateProfile.mock.calls[0]![0].nutritionTarget).toMatchObject({ calories: 2300, protein: 120, fat: 64, carbs: 311, source: "manual", confirmedAt: expect.any(String) });
    expect(updateProfile.mock.calls[0]![0].weightKg).toBe(75);
    expect(await screen.findByText("Đã đổi mục tiêu thành 2.300 kcal/ngày.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Dùng mục tiêu mới" })).toBeNull();
  });

  it("hides an ignored suggestion until a new weight is entered", async () => {
    const { user, updateProfile } = setup("en", 2300);

    await user.click(screen.getByRole("button", { name: "Ignore" }));
    expect(screen.getByText(/^Suggestion ignored\./)).toBeInTheDocument();
    expect(updateProfile).not.toHaveBeenCalled();

    cleanup();
    render(<CalorieTargetCard trend={steady} />);
    expect(screen.queryByRole("button", { name: "Use new target" })).toBeNull();
    expect(screen.getByText(/^Suggestion ignored\./)).toBeInTheDocument();

    cleanup();
    render(<CalorieTargetCard trend={weightTrend([-20, -13, -6, -1, 0].map((offset) => ({ date: day(offset), value: 75 })))} />);
    expect(screen.getByRole("button", { name: "Use new target" })).toBeInTheDocument();
  });

  it("brings an ignored suggestion back when the same day's weight is corrected", async () => {
    const { user } = setup("en", 2300);
    await user.click(screen.getByRole("button", { name: "Ignore" }));
    cleanup();
    render(<CalorieTargetCard trend={weightTrend([-20, -13, -6].map((offset) => ({ date: day(offset), value: 75 })).concat({ date: day(-1), value: 74.5 }))} />);
    expect(screen.getByRole("button", { name: "Use new target" })).toBeInTheDocument();
  });

  it("keeps the suggestion from the latest weigh-in instead of letting it expire", () => {
    setup("en", 2300, weightTrend([-45, -38, -31, -26].map((offset) => ({ date: day(offset), value: 75 }))), -45);
    expect(screen.getByText(/2,500 → 2,300 kcal/)).toBeInTheDocument();
  });

  it("applies a muscle-gain surplus after a goal switch", () => {
    setup("en", 2500);
    cleanup();
    useGymStore.setState({ profile: { ...profile("en"), goal: "hypertrophy" } });
    render(<CalorieTargetCard trend={steady} />);
    expect(screen.getByText(/2,500 → 2,710 kcal/)).toBeInTheDocument();
  });

  it("says the target still fits when intake and trend agree with it", () => {
    setup("en", 2500);
    expect(screen.getByText("Your current target of 2,500 kcal/day still fits your data.")).toBeInTheDocument();
  });

  it("offers the formula target at the new weight until there is enough diary data", async () => {
    const { user, updateProfile } = setup("en", 2300, weightTrend([{ date: day(-20), value: 75 }, { date: day(-13), value: 78 }]));
    expect(screen.getByText(/needs at least 3 weigh-ins across 14 days.*So far: 2 weigh-ins across 7 days/)).toBeInTheDocument();
    expect(screen.getByText("Formula at 78 kg")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Use new target" }));
    await waitFor(() => expect(updateProfile).toHaveBeenCalledTimes(1));
    const saved = updateProfile.mock.calls[0]![0];
    expect(saved.weightKg).toBe(78);
    expect(saved.nutritionTarget).toMatchObject({ source: "estimated", formulaVersion: 2, basis: { weightKg: 78, goal: "general" }, confirmedAt: expect.any(String) });
    act(() => useGymStore.setState({ profile: saved }));
    expect(await screen.findByText(/Target changed to/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Use new target" })).not.toBeInTheDocument();
  });

  it("shows nothing to accept when the formula target already matches", () => {
    setup("en", 2300, weightTrend([{ date: day(-1), value: 75 }]));
    useGymStore.setState({ profile: { ...profile("en"), nutritionTarget: { calories: 2633, protein: 120, carbs: 359, fat: 73, waterMl: 2625, formulaVersion: 2, source: "estimated", confirmedAt: "2026-08-01T00:00:00.000Z" } } });
    cleanup();
    render(<CalorieTargetCard trend={weightTrend([{ date: day(-1), value: 75 }])} />);
    expect(screen.queryByRole("button", { name: "Use new target" })).toBeNull();
  });
});
