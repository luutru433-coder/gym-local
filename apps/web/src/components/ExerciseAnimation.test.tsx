import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ExerciseAnimation as Animation } from "@gym/contracts";
import { ExerciseAnimation } from "./ExerciseAnimation";

vi.mock("./ExercisePackImage", () => ({
  default: ({ onImageAvailabilityChange }: { onImageAvailabilityChange: (available: boolean) => void }) => <>
    <button onClick={() => onImageAvailabilityChange(true)}>Load chosen image</button>
    <button onClick={() => onImageAvailabilityChange(false)}>Fail chosen image</button>
  </>
}));

const animation: Animation = {
  variantId: "chest_press__dumbbell",
  frames: ["exercise-animations/dumbbell-bench-press/frame-1.svg", "exercise-animations/dumbbell-bench-press/frame-2.svg", "exercise-animations/dumbbell-bench-press/frame-3.svg"],
  frameDurationMs: 650, shownExercise: { vi: "Đẩy ngực với tạ đơn", en: "Dumbbell Bench Press" },
  match: "exact", sourceId: "workout-guide", onlineOnly: false, reviewStatus: "reviewed", reviewedAt: "2026-12-06"
};
const props = { primaryMuscles: ["chest"] as const, secondaryMuscles: ["triceps"] as const, locale: "en" as const };
const guideProps = { ...props, primaryMuscles: [...props.primaryMuscles], secondaryMuscles: [...props.secondaryMuscles] };

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("exercise illustration selection", () => {
  it("never displays a different exercise or equipment as technique", () => {
    const view = render(<ExerciseAnimation {...guideProps} animation={{ ...animation, match: "closest" }} />);
    expect(screen.queryByTestId("exercise-animation")).not.toBeInTheDocument();
    expect(screen.getByText(/No matching illustration/)).toBeInTheDocument();
    view.rerender(<ExerciseAnimation {...guideProps} variantId="chest_press__cable" animation={animation} />);
    expect(screen.queryByTestId("exercise-animation")).not.toBeInTheDocument();
  });

  it("uses the chosen pack image instead of stacking a second demonstration", async () => {
    render(<ExerciseAnimation {...guideProps} animation={animation} />);
    expect(screen.getByTestId("exercise-animation")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Load chosen image" }));
    expect(screen.queryByTestId("exercise-animation")).not.toBeInTheDocument();
    expect(screen.queryByText(/No matching illustration/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fail chosen image" }));
    expect(screen.getByTestId("exercise-animation")).toBeInTheDocument();
  });

  it("shows an isometric hold without animating a rest or reset pose", () => {
    render(<ExerciseAnimation {...guideProps} animation={{ ...animation, variantId: "plank__bodyweight", frames: ["exercise-animations/plank/frame-1.svg"] }} />);
    expect(screen.getByText("Offline hold position")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Pause animation|Play animation/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("mounts the muscle diagram only when requested", async () => {
    const { container } = render(<ExerciseAnimation {...guideProps} animation={animation} />);
    expect(container.querySelector(".muscle-map")).toBeNull();
    const details = screen.getByText(/Muscles worked/).closest("details")!;
    details.open = true;
    fireEvent(details, new Event("toggle"));
    await waitFor(() => expect(container.querySelector(".muscle-map")).not.toBeNull());
    details.open = false;
    fireEvent(details, new Event("toggle"));
    await waitFor(() => expect(container.querySelector(".muscle-map")).toBeNull());
  });

  it("loops forward and back and stops when paused", async () => {
    render(<ExerciseAnimation {...guideProps} animation={animation} />);
    await screen.findByRole("button", { name: "Load chosen image" });
    vi.useFakeTimers();
    // Changing playback starts the interval under the fake clock.
    fireEvent.click(screen.getByRole("button", { name: "Pause animation" }));
    fireEvent.click(screen.getByRole("button", { name: "Play animation" }));
    const stage = screen.getByTestId("exercise-animation");
    act(() => vi.advanceTimersByTime(650));
    expect(stage).toHaveAttribute("data-frame", "2");
    act(() => vi.advanceTimersByTime(650));
    expect(stage).toHaveAttribute("data-frame", "3");
    act(() => vi.advanceTimersByTime(650));
    expect(stage).toHaveAttribute("data-frame", "2");
    fireEvent.click(screen.getByRole("button", { name: "Pause animation" }));
    act(() => vi.advanceTimersByTime(2000));
    expect(stage).toHaveAttribute("data-frame", "2");
  });
});
