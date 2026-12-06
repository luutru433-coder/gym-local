import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@gym/contracts";
import { confirmNutritionTarget, estimateNutritionTarget } from "@gym/nutrition";
import { defaultSettings, exportAllData, getProfile, gymDb, listSessions, replaceAllData, saveProfile } from "@gym/storage";
import { cloneRoutineTemplate } from "@gym/workouts";
import { useGymStore } from "../../store/useGymStore";
import { SettingsPage } from "./SettingsPage";

const timestamp = "2026-08-13T10:00:00.000Z";

function profile(): Profile {
  const input = {
    biologicalSex: "male" as const,
    age: 30,
    heightCm: 175,
    weightKg: 75,
    activityFactor: 1.55 as const,
    goal: "hypertrophy" as const
  };
  return {
    id: "profile",
    displayName: "Minh",
    locale: "vi",
    units: "metric",
    experience: "intermediate",
    daysPerWeek: 4,
    locations: [],
    onboardingComplete: true,
    ...input,
    nutritionTarget: { ...estimateNutritionTarget(input), confirmedAt: timestamp },
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  useGymStore.setState(useGymStore.getInitialState());
});

describe("weekly session target", () => {
  afterEach(async () => {
    await gymDb.delete();
  });

  it("saves a weekly session target lower than seven", async () => {
    const storedProfile = profile();
    await saveProfile({ ...storedProfile, daysPerWeek: 7, nutritionTarget: confirmNutritionTarget(storedProfile.nutritionTarget!) });
    await useGymStore.getState().hydrate();
    const user = userEvent.setup();
    render(<SettingsPage />);

    const weeklyTarget = screen.getByRole("combobox", { name: "Số buổi / tuần" });
    expect(weeklyTarget).toHaveValue("7");
    expect(within(weeklyTarget).getAllByRole("option").map((option) => option.textContent)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    await user.selectOptions(weeklyTarget, "3");
    expect(weeklyTarget).toHaveValue("3");

    await user.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    expect(await screen.findByRole("button", { name: "Đã lưu" })).toBeInTheDocument();
    expect(useGymStore.getState().profile?.daysPerWeek).toBe(3);
    expect((await getProfile())?.daysPerWeek).toBe(3);
  });
});

describe("workout rest preference", () => {
  beforeEach(async () => {
    await gymDb.open();
  });

  afterEach(async () => {
    await gymDb.delete();
  });

  it("validates, saves and clears the rest preference without rewriting an active workout or its routine", async () => {
    const storedProfile = profile();
    await saveProfile({ ...storedProfile, nutritionTarget: confirmNutritionTarget(storedProfile.nutritionTarget!) });
    await useGymStore.getState().hydrate();
    const user = userEvent.setup();
    const view = render(<SettingsPage />);
    const restField = () => screen.getByRole("textbox", { name: "Thời gian nghỉ (giây)" });
    const save = () => user.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(restField()).toHaveValue("");
    await user.type(restField(), "901");
    await save();
    expect(screen.getByText(/Nhập số giây nghỉ nguyên/)).toBeInTheDocument();
    expect((await getProfile())?.workoutRestSeconds).toBeUndefined();

    await user.clear(restField());
    await user.type(restField(), "135");
    await save();
    expect(await screen.findByRole("button", { name: "Đã lưu" })).toBeInTheDocument();
    expect((await getProfile())?.workoutRestSeconds).toBe(135);
    view.unmount();

    const routine = cloneRoutineTemplate("tpl_full_body_a");
    const routineDurations = routine.items.map((item) => item.restSeconds);
    await useGymStore.getState().startWorkout(routine);
    expect((await listSessions())[0].exercises.map((exercise) => exercise.restSeconds)).toEqual(routineDurations.map(() => 135));
    expect(routine.items.map((item) => item.restSeconds)).toEqual(routineDurations);

    render(<SettingsPage />);
    expect(restField()).toHaveValue("135");
    await user.clear(restField());
    await save();
    expect(await screen.findByRole("button", { name: "Đã lưu" })).toBeInTheDocument();
    expect((await getProfile())?.workoutRestSeconds).toBeUndefined();
    expect(useGymStore.getState().activeSession?.exercises.every((exercise) => exercise.restSeconds === 135)).toBe(true);
  });
});

describe("undo restore after startup", () => {
  beforeEach(async () => {
    await gymDb.open();
  });

  afterEach(async () => {
    await gymDb.delete();
  });

  it.each([0, 1, 2])("reflects %i stored recovery points and updates after undo", async (count) => {
    await saveProfile(profile());
    const snapshot = await exportAllData();
    for (let index = 0; index < count; index++) {
      await replaceAllData(snapshot);
    }

    await useGymStore.getState().hydrate();
    expect(useGymStore.getState()).toMatchObject({ ready: true, error: undefined, recoveryAvailable: count > 0 });
    render(<SettingsPage />);
    const user = userEvent.setup();
    const undoButton = { name: /Hoàn tác khôi phục/ };

    for (let remaining = count; remaining > 0; remaining--) {
      const button = screen.getByRole("button", undoButton);
      await waitFor(() => expect(button).toBeEnabled());
      await user.click(button);
      await waitFor(() => expect(useGymStore.getState()).toMatchObject({
        busy: false, error: undefined, recoveryAvailable: remaining > 1
      }));
    }

    expect(screen.queryByRole("button", undoButton)).not.toBeInTheDocument();
  });
});

describe("nutrition target confirmation", () => {
  it("does not replace a target after body details change until the estimate is confirmed", async () => {
    const user = userEvent.setup();
    const storedProfile = profile();
    const updateProfile = vi.fn(async (updated: Profile) => {
      useGymStore.setState({ profile: updated });
    });
    useGymStore.setState({
      profile: storedProfile,
      settings: defaultSettings,
      activeSession: undefined,
      recoveryAvailable: false,
      updateProfile
    });
    render(<SettingsPage />);

    const weight = screen.getByRole("spinbutton", { name: "Cân nặng (kg)" });
    await user.clear(weight);
    await user.type(weight, "80");
    await user.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    expect(updateProfile).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Xác nhận mục tiêu dinh dưỡng" })).toBeInTheDocument();
    expect(screen.getByText(/80 kg/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Xác nhận & lưu" }));

    await waitFor(() => expect(updateProfile).toHaveBeenCalledTimes(1));
    expect(updateProfile.mock.calls[0]?.[0].nutritionTarget).toMatchObject({
      confirmedAt: expect.any(String),
      basis: { weightKg: 80 }
    });
  });
});

