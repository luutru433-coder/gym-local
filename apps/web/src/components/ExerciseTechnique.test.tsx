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
  it("distinguishes the draft from its cited source", async () => {
    render(<ExerciseTechnique variantId="chest_press__cable" locale="en" />);
    const details = (await screen.findByText("Technique detail")).closest("details")!;
    toggle(details, true);
    expect(await screen.findByText("Draft · Not independently reviewed")).toBeInTheDocument();
    expect(screen.getByText(/They did not write or approve this guide/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /NSCA.*3\.7 Vertical Chest Press/ })).toHaveAttribute("href", expect.stringMatching(/^https:\/\/www\.human-kinetics\.co\.uk\//));
  });

  it("localizes draft status and links to the specific coaching reference", async () => {
    render(<ExerciseTechnique variantId="farmer_carry__trap_bar" locale="vi" />);
    const details = (await screen.findByText("Kỹ thuật chi tiết")).closest("details")!;
    toggle(details, true);
    expect(await screen.findByText("Bản nháp · Chưa được chuyên gia độc lập thẩm định")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /ACE.*Farmer’s Carry/ })).toHaveAttribute("href", "https://www.acefitness.org/resources/everyone/exercise-library/359/farmer-s-carry/");
  });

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
