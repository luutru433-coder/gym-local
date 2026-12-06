import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ExerciseTechnique from "./ExerciseTechnique";

vi.mock("./TechniqueFigure", () => ({ TechniqueFigure: () => <div data-testid="technique-figure" /> }));
afterEach(cleanup);

function toggle(details: HTMLDetailsElement, open: boolean) {
  details.open = open;
  fireEvent(details, new Event("toggle"));
}

describe("optional technique illustrations", () => {
  it("unmounts closed diagrams, including mistakes after closing and reopening the guide", async () => {
    render(<ExerciseTechnique variantId="chest_press__dumbbell" locale="en" />);
    const details = (await screen.findByText("Technique detail")).closest("details")!;
    expect(screen.queryAllByTestId("technique-figure")).toHaveLength(0);
    toggle(details, true);
    await waitFor(() => expect(screen.queryAllByTestId("technique-figure")).toHaveLength(1));
    const mistakes = screen.getByText("Common mistakes and fixes").closest("details")!;
    toggle(mistakes, true);
    await waitFor(() => expect(screen.queryAllByTestId("technique-figure").length).toBeGreaterThan(1));
    toggle(details, false);
    await waitFor(() => expect(screen.queryAllByTestId("technique-figure")).toHaveLength(0));
    toggle(details, true);
    await waitFor(() => expect(screen.queryAllByTestId("technique-figure")).toHaveLength(1));
  });
});
