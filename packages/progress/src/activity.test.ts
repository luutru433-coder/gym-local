import { describe, expect, it } from "vitest";
import type { WorkoutSession } from "@gym/contracts";
import { trainingConsistency, trainingYearCalendar } from "./index";

function session(year: number, month: number, day: number, id = String(day)): WorkoutSession {
  return { id, startedAt: new Date(year, month - 1, day, 9).toISOString(), finishedAt: new Date(year, month - 1, day, 10).toISOString(), exercises: [] };
}

describe("training consistency", () => {
  it("counts distinct local days and allows the partial current week to finish", () => {
    const sessions = [session(2026, 8, 3), session(2026, 8, 5), session(2026, 8, 10), session(2026, 8, 12), session(2026, 8, 12, "duplicate")];
    expect(trainingConsistency(sessions, 2, new Date(2026, 7, 18, 12))).toEqual({ target: 2, currentWeeks: 2, bestWeeks: 2, trainedDaysThisWeek: 0 });
    expect(trainingConsistency(sessions, 2, new Date(2026, 7, 24, 12)).currentWeeks).toBe(0);
    expect(trainingConsistency(sessions, 3, new Date(2026, 7, 18, 12)).bestWeeks).toBe(0);
  });
  it("handles local Sunday/Monday and year boundaries without fixed-duration week math", () => {
    const sessions = [session(2025, 12, 28), session(2026, 1, 1), session(2026, 1, 5)];
    expect(trainingConsistency(sessions, 1, new Date(2026, 0, 5, 12))).toMatchObject({ currentWeeks: 3, bestWeeks: 3 });
    expect(trainingConsistency([], 0).currentWeeks).toBe(0);
    expect(trainingConsistency([...sessions, { ...sessions[0], finishedAt: "invalid" }, session(2030, 1, 1)], 1, new Date(2026, 0, 5, 12)).currentWeeks).toBe(3);
  });
  it("uses local days even when UTC crosses midnight, and keeps streaks across daylight saving", () => {
    const early = { ...session(2026, 8, 10), finishedAt: new Date(2026, 7, 10, 0, 15).toISOString() };
    const late = { ...session(2026, 8, 10, "late"), finishedAt: new Date(2026, 7, 10, 23, 45).toISOString() };
    expect(trainingConsistency([early, late], 2, new Date(2026, 7, 11, 12))).toMatchObject({ currentWeeks: 0, trainedDaysThisWeek: 1 });
    expect(trainingConsistency([session(2026, 3, 2), session(2026, 3, 9)], 1, new Date(2026, 2, 16, 12)).currentWeeks).toBe(2);
  });
});

describe("annual activity", () => {
  it("fills leap years, aggregates same-day sessions and excludes unfinished/future workouts", () => {
    const leap = session(2024, 2, 29);
    const days = trainingYearCalendar([leap, { ...leap, id: "second" }, { ...leap, finishedAt: undefined }, session(2025, 1, 1)], 2024, new Date(2024, 11, 31, 12));
    expect(days).toHaveLength(366);
    expect(days.find((day) => day.date === "2024-02-29")).toMatchObject({ sessions: 2, durationMinutes: 120 });
    expect(days[0].date).toBe("2024-01-01");
    expect(days.at(-1)?.date).toBe("2024-12-31");
    expect(trainingYearCalendar([], 2025)).toHaveLength(365);
  });
});
