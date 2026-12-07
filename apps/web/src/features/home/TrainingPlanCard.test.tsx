import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cloneRoutineTemplate } from "@gym/workouts";
import { DEFAULT_PROGRESSION_RULE, planAdaptiveSession, planTrainingWeek } from "@gym/workouts/plan";
import { TrainingPlanCard } from "./TrainingPlanCard";

afterEach(cleanup);

describe("training plan disclosure", () => {
  it.each(["vi", "en"] as const)("keeps the %s calendar visible and adjustment controls available on demand", async (locale) => {
    const routine = cloneRoutineTemplate("tpl_full_body_a");
    const original = structuredClone(routine);
    const plan = planAdaptiveSession(routine, [], DEFAULT_PROGRESSION_RULE);
    // A previous load makes the adjustment opt-out relevant.
    plan.items[0].loadKg = 20;
    const weekPlan = planTrainingWeek({ daysPerWeek: 3, sessions: [], upcomingRoutineIds: [routine.id] });
    function Plan() {
      const [apply, setApply] = useState(true);
      return <TrainingPlanCard locale={locale} routines={[routine]} sessionPlan={plan} weekPlan={weekPlan} applyAdjustments={apply} onApplyAdjustmentsChange={setApply} />;
    }
    const user = userEvent.setup();
    render(<Plan />);

    expect(screen.getByRole("list", { name: locale === "vi" ? "Lịch tuần này" : "This week's schedule" })).toBeVisible();
    const summary = screen.getByText(locale === "vi" ? "Bài tập & điều chỉnh" : "Exercises & adjustments").closest("summary")!;
    const disclosure = summary.parentElement!;
    expect(disclosure).not.toHaveAttribute("open");
    expect(screen.getByText(locale === "vi" ? "Tự điều chỉnh đang bật" : "Auto-adjustments on")).toBeVisible();

    await user.click(summary);
    const toggle = screen.getByRole("checkbox");
    expect(toggle).toBeVisible();
    expect(toggle).toBeChecked();
    await user.click(toggle);
    expect(toggle).not.toBeChecked();
    await user.click(summary);
    expect(disclosure).not.toHaveAttribute("open");
    expect(screen.getByText(locale === "vi" ? "Tự điều chỉnh đang tắt" : "Auto-adjustments off")).toBeVisible();
    expect(routine).toEqual(original);
  });
});
