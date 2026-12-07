import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WorkoutSession } from "@gym/contracts";
import { TrainingActivityCard } from "./TrainingActivityCard";

afterEach(() => { cleanup(); vi.useRealTimers(); });
describe.each(["vi", "en"] as const)("activity card (%s)", (locale) => {
  it("selects an older year and opens the selected day's workout", async () => {
    const user = userEvent.setup();
    const sessions: WorkoutSession[] = [{ id: "old", startedAt: "2024-12-31T09:00:00", finishedAt: "2024-12-31T10:00:00", exercises: [], routineNameSnapshot: { vi: "Lịch cũ", en: "Old routine" } }];
    const open = vi.fn();
    render(<TrainingActivityCard sessions={sessions} daysPerWeek={3} locale={locale} onOpenSession={open} />);
    await user.selectOptions(screen.getByLabelText(locale === "vi" ? "Năm hoạt động" : "Activity year"), "2024");
    expect(screen.getByRole("img")).toHaveAccessibleName(/2024: 1/);
    expect(screen.getByLabelText(locale === "vi" ? "Xem theo ngày" : "Inspect a date")).toHaveValue("2024-12-31");
    const expectedDate = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(2024, 11, 31, 12));
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(expectedDate);
    await user.click(screen.getByRole("button", { name: locale === "vi" ? "Lịch cũ" : "Old routine" }));
    expect(open).toHaveBeenCalledWith("old");
  });
});
