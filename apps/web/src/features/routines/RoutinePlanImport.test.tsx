import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { exportRoutinePlan } from "@gym/backup";
import { cloneRoutineTemplate } from "@gym/workouts";
import { RoutinePlanImport } from "./RoutinePlanImport";
import { importRoutinePlan } from "./routinePlanActions";

vi.mock("./routinePlanActions", () => ({ importRoutinePlan: vi.fn(async () => undefined) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function file(text: string) {
  const value = new File([text], "routine.json", { type: "application/json" });
  Object.defineProperty(value, "text", { value: async () => text });
  return value;
}
describe.each(["vi", "en"] as const)("routine file import (%s)", (locale) => {
  it("previews without writing, supports cancellation and imports only after confirmation", async () => {
    const user = userEvent.setup();
    render(<RoutinePlanImport locale={locale} />);
    const input = screen.getByLabelText(locale === "vi" ? "File JSON lịch tập" : "Routine JSON file");
    const planFile = file(exportRoutinePlan([cloneRoutineTemplate("tpl_full_body_a")]));
    await user.upload(input, planFile);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(importRoutinePlan).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: locale === "vi" ? "Hủy" : "Cancel" }));
    expect(importRoutinePlan).not.toHaveBeenCalled();
    await user.upload(input, planFile);
    await user.click(await screen.findByRole("button", { name: locale === "vi" ? "Thêm lịch tập" : "Add routines" }));
    await waitFor(() => expect(importRoutinePlan).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole("status")).toHaveTextContent(locale === "vi" ? "Đã thêm 1" : "Added 1");
  });
  it("rejects invalid files and keeps a failed import available for retry", async () => {
    const user = userEvent.setup();
    render(<RoutinePlanImport locale={locale} />);
    const input = screen.getByLabelText(locale === "vi" ? "File JSON lịch tập" : "Routine JSON file");
    await user.upload(input, file("{}"));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(importRoutinePlan).not.toHaveBeenCalled();
    vi.mocked(importRoutinePlan).mockRejectedValueOnce(new Error("storage unavailable"));
    await user.upload(input, file(exportRoutinePlan([cloneRoutineTemplate("tpl_full_body_a")])));
    const add = await screen.findByRole("button", { name: locale === "vi" ? "Thêm lịch tập" : "Add routines" });
    await user.click(add);
    expect(await screen.findByRole("alert")).toHaveTextContent(locale === "vi" ? "Nhập thất bại" : "Import failed");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(add);
    expect(await screen.findByRole("status")).toBeInTheDocument();
  });
});
