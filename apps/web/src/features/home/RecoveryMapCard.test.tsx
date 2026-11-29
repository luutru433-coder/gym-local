import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WorkoutSession } from "@gym/contracts";
import { getMovement, getTrackingProfile, getVariant } from "@gym/catalog";
import { WorkoutHistoryConflictError } from "@gym/storage/history";
import { RecoveryMapCard } from "./RecoveryMapCard";

const updatePastSession = vi.hoisted(() => vi.fn());
vi.mock("../progress/history-actions", () => ({ updatePastSession }));

function finishedSession(): WorkoutSession {
  const variant = getVariant("chest_press__dumbbell")!;
  const movement = getMovement(variant.movementId)!;
  const finishedAt = new Date(Date.now() - 3 * 3_600_000).toISOString();
  return {
    id: "session-done",
    startedAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
    finishedAt,
    exercises: [{
      id: "exercise-one",
      movementId: movement.id,
      movementNameSnapshot: movement.name,
      variantId: variant.id,
      variantNameSnapshot: variant.name,
      loadEntryModeSnapshot: variant.loadEntryMode,
      trackingProfileSnapshot: getTrackingProfile(variant.id),
      sets: [1, 2, 3, 4, 5].map((index) => ({ id: `set-${index}`, type: "working" as const, load: 20, reps: 8, rir: 0, completedAt: finishedAt })),
      restSeconds: 90
    }]
  };
}

describe("RecoveryMapCard soreness", () => {
  afterEach(() => { cleanup(); updatePastSession.mockReset(); });

  it("asks about the last workout's main muscles and saves the answer on that session", async () => {
    const session = finishedSession();
    updatePastSession.mockResolvedValue(undefined);
    render(<RecoveryMapCard locale="vi" sessions={[session]} />);

    const chest = screen.getByRole("group", { name: "Ngực" });
    await userEvent.click(within(chest).getByRole("button", { name: "Vẫn còn đau" }));

    await waitFor(() => expect(updatePastSession).toHaveBeenCalledWith({ ...session, soreness: { chest: 4 } }, session));
  });

  it("shows the saved answer, clears it on a second tap, and has no questions without a recent workout", async () => {
    const session = { ...finishedSession(), soreness: { chest: 4 as const } };
    updatePastSession.mockResolvedValue(undefined);
    const view = render(<RecoveryMapCard locale="en" sessions={[session]} />);

    const stillSore = within(screen.getByRole("group", { name: "Chest" })).getByRole("button", { name: "Still sore" });
    expect(stillSore).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(stillSore);
    await waitFor(() => expect(updatePastSession).toHaveBeenCalledWith({ ...session, soreness: {} }, session));

    view.rerender(<RecoveryMapCard locale="en" sessions={[]} />);
    expect(screen.queryByRole("group", { name: "Chest" })).toBeNull();
  });

  it("keeps the first answer when a second muscle is rated before the first save comes back", async () => {
    const session = finishedSession();
    session.exercises.push({ ...session.exercises[0], id: "exercise-two", movementId: "squat" });
    let finishFirstSave!: () => void;
    const firstSave = new Promise<void>((resolve) => { finishFirstSave = resolve; });
    updatePastSession.mockResolvedValue(undefined).mockReturnValueOnce(firstSave);
    render(<RecoveryMapCard locale="en" sessions={[session]} />);

    await userEvent.click(within(screen.getByRole("group", { name: "Chest" })).getByRole("button", { name: "Still sore" }));
    await userEvent.click(within(screen.getByRole("group", { name: "Quads" })).getByRole("button", { name: "Not sore" }));

    const firstAnswer = { ...session, soreness: { chest: 4 } };
    expect(updatePastSession).toHaveBeenCalledExactlyOnceWith(firstAnswer, session);
    finishFirstSave();
    await waitFor(() => expect(updatePastSession).toHaveBeenLastCalledWith({ ...session, soreness: { chest: 4, quadriceps: 1 } }, firstAnswer));
  });

  it("identifies each unsaved soreness answer when the first save conflicts", async () => {
    const session = finishedSession();
    session.exercises.push({ ...session.exercises[0], id: "exercise-two", movementId: "squat" });
    let rejectFirstSave!: (error: Error) => void;
    const firstSave = new Promise<void>((_, reject) => { rejectFirstSave = reject; });
    updatePastSession.mockReturnValueOnce(firstSave);
    const view = render(<RecoveryMapCard locale="en" sessions={[session]} />);

    await userEvent.click(within(screen.getByRole("group", { name: "Chest" })).getByRole("button", { name: "Still sore" }));
    await userEvent.click(within(screen.getByRole("group", { name: "Quads" })).getByRole("button", { name: "Not sore" }));
    view.rerender(<RecoveryMapCard locale="en" sessions={[]} />);
    rejectFirstSave(new WorkoutHistoryConflictError());

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Could not save soreness answers for: Chest, Quads. Try again."));
    expect(updatePastSession).toHaveBeenCalledTimes(1);
  });
});
