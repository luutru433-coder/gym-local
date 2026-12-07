import { act, cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Profile, WorkoutSession } from "@gym/contracts";
import { defaultSettings } from "@gym/storage";
import { cloneRoutineTemplate } from "@gym/workouts";
import { useGymStore } from "../../store/useGymStore";
import { HomePage } from "./HomePage";

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("weekly training goal", () => {
  it.each(["vi", "en"] as const)("counts training days, not same-day workouts, in %s", (locale) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 7, 12, 12));
    const timestamp = new Date().toISOString();
    const profile: Profile = {
      id: "profile", displayName: "Minh", locale, units: "metric", goal: "general",
      experience: "beginner", daysPerWeek: 3, locations: [], onboardingComplete: true,
      createdAt: timestamp, updatedAt: timestamp
    };
    function session(day: number, index: number): WorkoutSession {
      const finishedAt = new Date(2026, 7, day, 9 + index).toISOString();
      return { id: `session-${index}`, startedAt: finishedAt, finishedAt, exercises: [] };
    }
    const monday = session(10, 0);
    const secondMonday = session(10, 1);
    const tuesday = session(11, 2);
    const state = {
      profile, settings: defaultSettings, activeSession: undefined, meals: [], programs: [],
      routines: [cloneRoutineTemplate("tpl_full_body_a")]
    };
    useGymStore.setState({ ...state, sessions: [tuesday, secondMonday, monday] });
    const view = render(<MemoryRouter><HomePage /></MemoryRouter>);

    const goal = () => screen.getByRole("progressbar", { name: locale === "vi" ? "Mục tiêu tập luyện tuần" : "Weekly training goal" });
    expect(goal()).toHaveAttribute("aria-valuetext", "2 / 3");
    expect(screen.queryByText(locale === "vi" ? "Đã đạt mục tiêu tuần này" : "Weekly goal reached")).not.toBeInTheDocument();
    expect(screen.getByText(locale === "vi" ? "Còn 1 ngày tập để đạt mục tiêu" : "1 training day to your goal")).toBeVisible();
    expect(screen.getByText(locale === "vi" ? "2/3 ngày tập" : "2/3 training days", { exact: false })).toBeVisible();

    act(() => useGymStore.setState({ sessions: [session(12, 3), tuesday, secondMonday, monday] }));
    view.rerender(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(goal()).toHaveAttribute("aria-valuetext", "3 / 3");
    expect(goal()).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByText(locale === "vi" ? "Đã đạt mục tiêu tuần này" : "Weekly goal reached")).toBeVisible();
  });
});
