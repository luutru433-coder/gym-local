import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile, WorkoutSession } from "@gym/contracts";
import { getMovement, getTrackingProfile, getVariant } from "@gym/catalog";
import { gymDb, listSessions, saveStartedSession } from "@gym/storage";
import { WorkoutPage } from "./WorkoutPage";
import { setLockScreenTimerEnabled, setRestAlertMuted } from "@gym/storage/device";
import { useGymStore } from "../../store/useGymStore";

const timestamp = "2026-08-13T10:00:00.000Z";

const profile: Profile = {
  id: "profile",
  displayName: "Minh",
  locale: "vi",
  units: "metric",
  goal: "hypertrophy",
  experience: "beginner",
  daysPerWeek: 3,
  locations: [{ id: "home", name: "Nhà", equipment: ["dumbbell", "barbell", "bench", "bodyweight"] }],
  activeLocationId: "home",
  onboardingComplete: true,
  createdAt: timestamp,
  updatedAt: timestamp
};

function session(variantId = "chest_press__dumbbell"): WorkoutSession {
  const selectedVariant = getVariant(variantId)!;
  const selectedMovement = getMovement(selectedVariant.movementId)!;
  return {
    id: "session-live",
    startedAt: timestamp,
    activeExerciseId: "exercise-one",
    restTimerEndsAt: "2099-01-01T00:01:30.000Z",
    exercises: [{
      id: "exercise-one",
      movementId: selectedMovement.id,
      movementNameSnapshot: selectedMovement.name,
      variantId: selectedVariant.id,
      variantNameSnapshot: selectedVariant.name,
      loadEntryModeSnapshot: selectedVariant.loadEntryMode,
      trackingProfileSnapshot: getTrackingProfile(selectedVariant.id),
      sets: [
        { id: "set-one", type: "working" },
        { id: "set-two", type: "working" }
      ],
      restSeconds: 90
    }]
  };
}

function arrange(activeSession: WorkoutSession | undefined, persist?: (next: WorkoutSession) => Promise<void>, workoutRestSeconds?: number) {
  const defaultPersist = async (next: WorkoutSession) => {
    useGymStore.setState((state) => ({
      activeSession: next,
      sessions: [next, ...state.sessions.filter((candidate) => candidate.id !== next.id)],
      sessionSaveStatus: "saved"
    }));
  };
  const setActiveSession = vi.fn(persist ?? defaultPersist);
  useGymStore.setState({
    profile: { ...profile, workoutRestSeconds },
    activeSession,
    sessions: activeSession ? [activeSession] : [],
    sessionSaveStatus: activeSession ? "saved" : "idle",
    error: undefined,
    setActiveSession
  });
  render(<MemoryRouter><WorkoutPage /></MemoryRouter>);
  return { setActiveSession };
}

beforeEach(() => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  if (gymDb.isOpen()) {
    gymDb.close();
    await gymDb.delete();
  }
});

function mockWorkoutMedia() {
  const handlers = new Map<MediaSessionAction, MediaSessionActionHandler>();
  const media = {
    metadata: null as MediaMetadata | null,
    playbackState: "none",
    setPositionState: vi.fn(),
    setActionHandler: (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      if (handler) handlers.set(action, handler);
      else handlers.delete(action);
    }
  };
  class MockMetadata {
    constructor(init: MediaMetadataInit) { Object.assign(this, init); }
  }
  vi.stubGlobal("MediaMetadata", MockMetadata);
  vi.stubGlobal("navigator", Object.create(navigator, {
    mediaSession: { value: media },
    vibrate: { value: vi.fn() }
  }));
  let playing = false;
  vi.spyOn(HTMLMediaElement.prototype, "paused", "get").mockImplementation(() => !playing);
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => {
    playing = true;
    return Promise.resolve();
  });
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => { playing = false; });
  const press = (action: MediaSessionAction, details?: Omit<MediaSessionActionDetails, "action">) => act(() => handlers.get(action)?.({ action, ...details }));
  return { media, handlers, play, pause, press };
}

describe("lock-screen workout controls", () => {
  afterEach(() => {
    cleanup();
    setLockScreenTimerEnabled(false);
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("opts in on the workout gesture and connects media actions to set and rest state", async () => {
    vi.useFakeTimers();
    const { media, handlers, play, pause, press } = mockWorkoutMedia();
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets[0] = { ...live.exercises[0].sets[0], targetMaxReps: 10, weightKg: 20 };
    live.exercises[0].sets[1] = { ...live.exercises[0].sets[1], reps: 8, weightKg: 22 };
    setLockScreenTimerEnabled(true);
    arrange(live);

    expect(play).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Bắt đầu set 1" })); });
    expect(media.metadata?.title).toMatch(/^Set 1 · /);
    expect(media.metadata?.artist).toMatch(/20 kg.* × 10 lần/);
    const weight = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    fireEvent.change(weight, { target: { value: "22,5 kg" } });
    fireEvent.blur(weight);
    press("nexttrack");
    expect(useGymStore.getState().activeSession?.exercises[0].sets[0]?.completedAt).toBeUndefined();
    fireEvent.keyDown(weight, { key: "Escape" });
    press("nexttrack");
    expect(useGymStore.getState().activeSession?.exercises[0].sets[0]).toMatchObject({ reps: 10 });
    expect(media.metadata?.title).toBe("Nghỉ 1:30");
    expect(media.metadata?.artist).toMatch(/22 kg.* × 8 lần/);
    expect(media.setPositionState).toHaveBeenLastCalledWith({ duration: 90, playbackRate: 1, position: expect.any(Number) });
    press("pause");
    expect(pause).toHaveBeenCalled();
    expect(media.playbackState).toBe("paused");
    await act(async () => { press("play"); });
    expect(media.playbackState).toBe("playing");
    press("previoustrack");
    expect(useGymStore.getState().activeSession?.restTimerEndsAt).toBeUndefined();
    press("seekforward");
    expect(useGymStore.getState().activeSession?.exercises[0].sets[1].startedAt).toBeDefined();
    cleanup();
    expect(handlers.size).toBe(0);
    expect(media.metadata).toBeNull();
    expect(media.playbackState).toBe("none");
  });

  it("waits for an uncommitted weight before recording through lock-screen Next", async () => {
    vi.useFakeTimers();
    const { handlers, press } = mockWorkoutMedia();
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets[0] = { id: "set-one", type: "working", weightKg: 20, reps: 10 };
    setLockScreenTimerEnabled(true);
    arrange(live);

    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Bắt đầu set 1" })); });
    expect(handlers.has("nexttrack")).toBe(true);
    const weight = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    const set = () => useGymStore.getState().activeSession!.exercises[0].sets[0];
    act(() => weight.focus());
    fireEvent.change(weight, { target: { value: "22,5" } });

    press("nexttrack");
    expect(weight).toHaveFocus();
    expect(weight).toHaveValue("22,5");
    expect(set().weightKg).toBe(20);
    expect(set().completedAt).toBeUndefined();

    act(() => weight.blur());
    expect(set().weightKg).toBe(22.5);
    press("nexttrack");
    expect(set()).toMatchObject({ weightKg: 22.5, completedAt: expect.any(String) });
  });

  it("plays the rest bell on the same element, then returns to the audio loop", async () => {
    vi.useFakeTimers();
    const { media, play } = mockWorkoutMedia();
    const live = session();
    live.restTimerEndsAt = new Date(Date.now() + 1000).toISOString();
    setLockScreenTimerEnabled(true);
    arrange(live);

    await act(async () => { fireEvent.click(screen.getByRole("region", { name: "Bộ đếm thời gian nghỉ" })); });
    const audio = play.mock.contexts[0] as HTMLAudioElement;
    const carrier = audio.src;
    expect(audio.loop).toBe(true);
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(play.mock.contexts[1]).toBe(audio);
    expect(audio.src).not.toBe(carrier);
    expect(audio.loop).toBe(false);
    expect(media.metadata?.title).toBe("Hết giờ nghỉ");
    await act(async () => { fireEvent.ended(audio); });
    expect(audio.src).toBe(carrier);
    expect(audio.loop).toBe(true);
  });

  it("restores the lock-screen position from the current rest deadline when reopening a workout", async () => {
    vi.useFakeTimers();
    const { media } = mockWorkoutMedia();
    const live = session();
    live.exercises[0].sets[0].completedAt = new Date(Date.now() - 180_000).toISOString();
    live.restTimerEndsAt = new Date(Date.now() + 80_000).toISOString();
    setLockScreenTimerEnabled(true);
    arrange(live);

    await act(async () => { fireEvent.click(screen.getByRole("region", { name: "Bộ đếm thời gian nghỉ" })); });
    expect(media.metadata?.title).toBe("Nghỉ 1:20");
    expect(media.setPositionState).toHaveBeenLastCalledWith({ duration: 90, playbackRate: 1, position: 10 });
  });

  it.each([
    ["seekforward", true],
    ["seekbackward", false]
  ] as const)("routes %s during rest to the workout without seeking the carrier", async (action, startsNextSet) => {
    vi.useFakeTimers();
    const { handlers, play, press } = mockWorkoutMedia();
    const seek = vi.spyOn(HTMLMediaElement.prototype, "currentTime", "set");
    const live = session();
    live.exercises[0].sets[0].completedAt = new Date().toISOString();
    live.restTimerEndsAt = new Date(Date.now() + 90_000).toISOString();
    setLockScreenTimerEnabled(true);
    arrange(live);

    await act(async () => { fireEvent.click(screen.getByRole("region", { name: "Bộ đếm thời gian nghỉ" })); });
    expect(handlers.has("seekforward")).toBe(true);
    expect(handlers.has("seekbackward")).toBe(true);
    expect(handlers.has("seekto")).toBe(true);
    press("seekto", { seekTime: 90 });
    expect(useGymStore.getState().activeSession?.restTimerEndsAt).toBe(live.restTimerEndsAt);
    press(action, { seekOffset: 10 });
    const active = useGymStore.getState().activeSession;
    expect(active?.restTimerEndsAt).toBeUndefined();
    expect(Boolean(active?.exercises[0].sets[1].startedAt)).toBe(startsNextSet);
    expect(seek).not.toHaveBeenCalled();
    expect(play).toHaveBeenCalledTimes(1);
  });
});

describe("live workout editing", () => {
  it("persists a dragged exercise once without changing logged sets, the active exercise or rest", () => {
    const base = session();
    base.exercises[0].sets[0].completedAt = timestamp;
    base.exercises.push({ ...session("squat__barbell").exercises[0], id: "exercise-two", sets: [{ id: "set-three", type: "working" }] });
    const { setActiveSession } = arrange(base);
    const [first, second] = screen.getAllByTitle("Kéo để đổi thứ tự bài tập");
    first.closest<HTMLElement>("[data-exercise-reorder-item]")!.getBoundingClientRect = () => new DOMRect(0, 100, 300, 200);
    second.closest<HTMLElement>("[data-exercise-reorder-item]")!.getBoundingClientRect = () => new DOMRect(0, 310, 300, 90);
    second.setPointerCapture = vi.fn();
    const pointer = { pointerId: 1, isPrimary: true, pointerType: "touch" };
    fireEvent.pointerDown(second, { ...pointer, clientY: 335 });
    fireEvent.pointerMove(second, { ...pointer, clientY: 155 });
    expect(setActiveSession).not.toHaveBeenCalled();
    fireEvent.pointerUp(second, { ...pointer, clientY: 155 });
    expect(setActiveSession).toHaveBeenCalledExactlyOnceWith({
      ...base,
      exercises: [base.exercises[1], base.exercises[0]]
    }, base);
  });

  it("groups two exercises into a superset and alternates sets before resting", async () => {
    const user = userEvent.setup();
    const base = session();
    base.restTimerEndsAt = undefined;
    base.exercises.push({ ...structuredClone(base.exercises[0]), id: "exercise-two", sets: [{ id: "set-three", type: "working" }] });
    arrange(base);

    await user.click(screen.getByRole("button", { name: "Ghép bài sau" }));
    await waitFor(() => expect(useGymStore.getState().activeSession?.exercises.map((exercise) => exercise.supersetGroup)).toEqual(["A", "A"]));
    expect(screen.getByText(/không nghỉ/)).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "Set 1, Số lần" }), "10");
    await user.click(screen.getByRole("button", { name: "Hoàn tất set 1" }));
    await waitFor(() => expect(useGymStore.getState().activeSession?.activeExerciseId).toBe("exercise-two"));
    expect(useGymStore.getState().activeSession?.restTimerEndsAt).toBeUndefined();
    expect(screen.getByText(/hết lượt: nghỉ 90s/)).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "Set 1, Số lần" }), "8");
    await user.click(screen.getByRole("button", { name: "Hoàn tất set 1" }));
    await waitFor(() => expect(useGymStore.getState().activeSession?.restTimerEndsAt).toBeDefined());
    expect(useGymStore.getState().activeSession?.activeExerciseId).toBe("exercise-one");
  });

  it("changes set type, removes unfinished sets, and persists notes", async () => {
    const user = userEvent.setup();
    arrange(session());

    expect(screen.getByText("Bạn quyết định")).toBeInTheDocument();
    expect(screen.getByText(/Chưa đủ set chính đã hoàn tất của đúng biến thể/)).toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox", { name: "Loại của set 1" }), "drop");
    await waitFor(() => expect(useGymStore.getState().activeSession?.exercises[0]?.sets[0]?.type).toBe("drop"));

    await user.click(screen.getByRole("button", { name: "Xóa set 2" }));
    await waitFor(() => expect(useGymStore.getState().activeSession?.exercises[0]?.sets).toHaveLength(1));

    const note = screen.getByRole("textbox", { name: "Ghi chú bài tập" });
    await user.type(note, "Ghế nấc 4");
    await user.tab();
    await waitFor(() => expect(useGymStore.getState().activeSession?.exercises[0]?.note).toBe("Ghế nấc 4"));
  });

  it("starts a freestyle session and opens the exact-variant picker", async () => {
    const user = userEvent.setup();
    arrange(undefined);

    await user.click(screen.getByRole("button", { name: "Tập tự do" }));

    expect(await screen.findByRole("dialog", { name: "Thêm bài tập" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Tìm bài tập" })).toBeInTheDocument();
    expect(useGymStore.getState().activeSession).toMatchObject({ exercises: [] });
    expect(useGymStore.getState().activeSession?.routineId).toBeUndefined();
  });

  it.each([undefined, 0, 135])("uses the configured rest duration %s for a freestyle exercise", async (workoutRestSeconds) => {
    await gymDb.open();
    const user = userEvent.setup();
    arrange(undefined, undefined, workoutRestSeconds);
    await user.click(screen.getByRole("button", { name: "Tập tự do" }));
    const picker = await screen.findByRole("dialog", { name: "Thêm bài tập" });
    await user.click(within(picker).getByText(getVariant("chest_press__dumbbell")!.name.vi, { exact: true }));
    expect(useGymStore.getState().activeSession?.exercises[0].restSeconds).toBe(workoutRestSeconds ?? 90);

    await user.type(screen.getByRole("textbox", { name: "Set 1, Số lần" }), "10");
    await user.click(screen.getByRole("button", { name: "Hoàn tất set 1" }));
    const active = useGymStore.getState().activeSession!;
    const completedAt = Date.parse(active.exercises[0].sets[0].completedAt!);
    expect(Date.parse(active.restTimerEndsAt!) - completedAt).toBeCloseTo((workoutRestSeconds ?? 90) * 1000, -2);
  });

  it("syncs remote notes without saving unchanged fields on blur", async () => {
    const user = userEvent.setup();
    const first = session();
    const { setActiveSession } = arrange(first);
    const sessionNote = screen.getByRole("textbox", { name: "Ghi chú buổi tập" });
    const exerciseNote = screen.getByRole("textbox", { name: "Ghi chú bài tập" });
    await user.type(exerciseNote, "Local exercise note");
    await user.tab();
    expect(setActiveSession).toHaveBeenCalledTimes(1);
    await user.click(sessionNote);

    act(() => useGymStore.setState({
      activeSession: { ...first, notes: "Remote session note", exercises: [{ ...first.exercises[0], note: "Remote exercise note" }] }
    }));

    expect(exerciseNote).toHaveValue("Remote exercise note");
    await user.tab();
    expect(sessionNote).toHaveValue("Remote session note");
    expect(setActiveSession).toHaveBeenCalledTimes(1);
    await user.click(exerciseNote);
    await user.tab();
    expect(setActiveSession).toHaveBeenCalledTimes(1);
  });

  it("resumes the shared workout from the empty workout page", async () => {
    const user = userEvent.setup();
    await gymDb.open();
    const shared = await saveStartedSession(session());
    const { setActiveSession } = arrange(undefined);

    await user.click(screen.getByRole("button", { name: "Tập tự do" }));

    await waitFor(() => expect(useGymStore.getState()).toMatchObject({
      activeSession: shared,
      notice: "Đã tiếp tục buổi tập chưa hoàn tất."
    }));
    expect(screen.queryByRole("dialog", { name: "Thêm bài tập" })).not.toBeInTheDocument();
    expect(setActiveSession).not.toHaveBeenCalled();
    expect(await listSessions()).toEqual([shared]);
  });

  it("keeps the failed mutation available for an explicit retry", async () => {
    const user = userEvent.setup();
    const original = session();
    let attempt = 0;
    const persist = async (next: WorkoutSession) => {
      attempt += 1;
      if (attempt === 1) {
        useGymStore.setState({ activeSession: original, sessionSaveStatus: "error", error: "disk full" });
        throw new Error("disk full");
      }
      useGymStore.setState({ activeSession: next, sessions: [next], sessionSaveStatus: "saved", error: undefined });
    };
    const { setActiveSession } = arrange(original, persist);

    await user.selectOptions(screen.getByRole("combobox", { name: "Loại của set 1" }), "failure");

    expect(await screen.findByRole("alert")).toHaveTextContent("Thay đổi gần nhất chưa được lưu");
    await user.click(screen.getByRole("button", { name: "Thử lại" }));

    await waitFor(() => expect(useGymStore.getState().activeSession?.exercises[0]?.sets[0]?.type).toBe("failure"));
    expect(setActiveSession).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Đã lưu trên thiết bị")).toBeInTheDocument();
  });

  it("shows display-only per-side plates for eligible exact variants", () => {
    const barbellSession = session("chest_press__barbell");
    barbellSession.exercises[0].sets[0].weightKg = 100;
    arrange(barbellSession);

    expect(screen.getByText("Mỗi bên: 25 + 15 kg")).toBeInTheDocument();
    expect(screen.getByText("Chỉ tính số bánh mỗi bên; không thay đổi tải của set.")).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Khối lượng thanh hoặc Smith, kg" })).toHaveValue(20);
  });

  it("completes a set in one tap with last time's weight and reps for the exact variant", async () => {
    const user = userEvent.setup();
    const live = session();
    live.restTimerEndsAt = undefined;
    const lastTime: WorkoutSession = {
      ...session(),
      id: "session-last",
      restTimerEndsAt: undefined,
      finishedAt: "2026-08-10T10:00:00.000Z"
    };
    lastTime.exercises[0].sets = [
      { id: "last-one", type: "working", weightKg: 40, reps: 10, completedAt: "2026-08-10T09:30:00.000Z" },
      { id: "last-two", type: "working", weightKg: 40, reps: 8, completedAt: "2026-08-10T09:35:00.000Z" }
    ];
    arrange(live);
    useGymStore.setState({ sessions: [live, lastTime] });

    const reps = await screen.findByRole("textbox", { name: "Set 1, Số lần" });
    expect(reps).toHaveValue("");
    expect(reps).toHaveAttribute("placeholder", "10");

    await user.click(screen.getByRole("button", { name: "Hoàn tất set 1 với 40 kg × 10" }));
    await waitFor(() => expect(useGymStore.getState().activeSession?.exercises[0]?.sets[0]).toMatchObject({ weightKg: 40, reps: 10 }));
    expect(useGymStore.getState().activeSession?.exercises[0]?.sets[0]?.completedAt).toBeTruthy();

    await user.type(screen.getByRole("textbox", { name: "Set 2, Số lần" }), "9");
    await user.click(screen.getByRole("button", { name: "Hoàn tất set 2 với 40 kg × 9" }));
    await waitFor(() => expect(useGymStore.getState().activeSession?.exercises[0]?.sets[1]).toMatchObject({ weightKg: 40, reps: 9 }));
  });

  it("suggests load and reps from today's estimated strength and re-plans after each set", async () => {
    const user = userEvent.setup();
    const target = { targetMinReps: 8, targetMaxReps: 12 };
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets = [{ id: "set-one", type: "working", ...target }, { id: "set-two", type: "working", ...target }];
    const lastTime: WorkoutSession = { ...session(), id: "session-last", restTimerEndsAt: undefined, finishedAt: "2026-08-10T10:00:00.000Z" };
    lastTime.exercises[0].sets = [
      { id: "last-one", type: "working", ...target, weightKg: 40, reps: 10, completedAt: "2026-08-10T09:30:00.000Z" },
      { id: "last-two", type: "working", ...target, weightKg: 40, reps: 9, completedAt: "2026-08-10T09:35:00.000Z" }
    ];
    arrange(live);
    useGymStore.setState({ sessions: [live, lastTime] });

    const hint = await screen.findByText("Gợi ý hôm nay");
    expect(hint).toHaveTextContent("40 × 10 · còn khoảng 2 lần");

    await user.click(screen.getByRole("button", { name: "Hoàn tất set 1 với 40 kg × 10" }));
    await waitFor(() => expect(useGymStore.getState().activeSession?.exercises[0]?.sets[0]).toMatchObject({ weightKg: 40, reps: 10 }));
    // Last time set 2 was 40 × 9; the engine plans from today's set and the fatigue it caused instead.
    const next = await screen.findByText("Gợi ý set 2");
    expect(next).toHaveTextContent("40 × 8");
    expect(next).toHaveTextContent("tính lại sau 1 set hôm nay");
    expect(screen.getByRole("button", { name: "Hoàn tất set 2 với 40 kg × 8" })).toBeInTheDocument();
  });

  it("keeps completion disabled when there is nothing to suggest", () => {
    arrange(session());
    expect(screen.getByRole("button", { name: "Set 1: nhập số lần, quãng đường hoặc thời gian trước" })).toBeDisabled();
  });

  it("alerts with vibration once when a running rest countdown ends, unless muted", async () => {
    const user = userEvent.setup();
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrate });
    setRestAlertMuted(false);
    const live = session();
    live.restTimerEndsAt = new Date(Date.now() + 1100).toISOString();
    arrange(live);

    expect(vibrate).not.toHaveBeenCalled();
    await waitFor(() => expect(vibrate).toHaveBeenCalledTimes(1), { timeout: 4000 });
    expect(screen.getByText("Hết giờ nghỉ, sẵn sàng tập")).toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: "Âm báo và rung khi hết giờ nghỉ" });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(screen.getByRole("button", { name: "Bắt đầu lại giờ nghỉ" }));
    await user.click(screen.getByRole("button", { name: "Giảm 15 giây nghỉ" }));
    expect(vibrate).toHaveBeenCalledTimes(1);
    setRestAlertMuted(false);
  });

  it("stays silent for a rest timer that had already expired", async () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrate });
    const live = session();
    live.restTimerEndsAt = new Date(Date.now() - 60000).toISOString();
    arrange(live);

    expect(await screen.findByText("Hết giờ nghỉ, sẵn sàng tập", undefined, { timeout: 4000 })).toBeInTheDocument();
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("badges a new exact-variant record live and shows the finish summary", async () => {
    const user = userEvent.setup();
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets = [
      { id: "set-one", type: "working", weightKg: 40, reps: 10, completedAt: "2026-08-13T10:05:00.000Z" },
      { id: "set-two", type: "working" }
    ];
    const lastTime: WorkoutSession = { ...session(), id: "session-last", restTimerEndsAt: undefined, finishedAt: "2026-08-10T10:00:00.000Z" };
    lastTime.exercises[0].sets = [{ id: "last-one", type: "working", weightKg: 40, reps: 8, completedAt: "2026-08-10T09:30:00.000Z" }];
    arrange(live);
    const completeWorkout = vi.fn(async () => {
      const finished = { ...useGymStore.getState().activeSession!, finishedAt: "2026-08-13T10:45:00.000Z" };
      useGymStore.setState({ activeSession: undefined, sessions: [finished, lastTime] });
      return finished;
    });
    useGymStore.setState({ sessions: [live, lastTime], completeWorkout });

    expect(await screen.findByText("Kỷ lục mới")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Kết thúc" }));

    expect(await screen.findByRole("heading", { name: "Hoàn thành buổi tập" })).toBeInTheDocument();
    expect(completeWorkout).toHaveBeenCalledTimes(1);
    expect(screen.getByText("45 phút")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByText("800 kg")).toBeInTheDocument();
    expect(screen.getByText("1RM ước tính")).toBeInTheDocument();
    expect(screen.getByText("40 kg × 10")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Xem tiến độ" })).toBeInTheDocument();
  });

  it.each(["saved", "error"] as const)("defers Finish until the weight save is %s", async (saveStatus) => {
    const user = userEvent.setup();
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets[0].weightKg = 20;
    let resolveSave!: () => void;
    const saving = new Promise<void>((resolve) => { resolveSave = resolve; });
    arrange(live, async (next) => {
      useGymStore.setState({ activeSession: next, sessionSaveStatus: "saving" });
      await saving;
      useGymStore.setState({ activeSession: saveStatus === "saved" ? next : live, sessionSaveStatus: saveStatus });
      if (saveStatus === "error") throw new Error("disk full");
    });
    const completeWorkout = vi.fn(async () => undefined);
    useGymStore.setState({ completeWorkout });

    const weight = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    await user.clear(weight);
    await user.type(weight, "22,5");
    expect(weight).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Kết thúc" }));
    expect(useGymStore.getState().sessionSaveStatus).toBe("saving");
    expect(window.confirm).not.toHaveBeenCalled();
    expect(completeWorkout).not.toHaveBeenCalled();

    await act(async () => { resolveSave(); });
    const saved = saveStatus === "saved";
    expect(window.confirm).toHaveBeenCalledTimes(saved ? 1 : 0);
    expect(completeWorkout).toHaveBeenCalledTimes(saved ? 1 : 0);
    expect(useGymStore.getState().activeSession?.exercises[0].sets[0].weightKg).toBe(saved ? 22.5 : 20);
  });

  it("commits exact decimal weights in the focus panel and keeps the weight steppers", async () => {
    const user = userEvent.setup();
    const live = session("chest_press__barbell");
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets[0] = { id: "set-one", type: "working", targetMaxReps: 10, weightKg: 20 };
    arrange(live);

    const focus = within(screen.getByRole("region", { name: "Set hiện tại" }));
    const currentSet = () => useGymStore.getState().activeSession!.exercises[0].sets[0];
    const weight = focus.getByRole("textbox", { name: "Khối lượng (kg)" });
    expect(weight).toHaveAttribute("inputmode", "decimal");
    expect(weight).toHaveStyle({ "--weight-chars": "2" });
    await user.clear(weight);
    await user.type(weight, "21,25");
    expect(weight).toHaveStyle({ "--weight-chars": "5" });
    expect(currentSet().weightKg).toBe(20);
    await user.keyboard("{Enter}");
    expect(weight).toHaveValue("21.25");
    expect(currentSet().weightKg).toBe(21.25);

    await user.click(focus.getByRole("button", { name: "Tăng 2.5 kg" }));
    expect(weight).toHaveValue("23.75");
    await user.click(focus.getByRole("button", { name: "Giảm 2.5 kg" }));
    expect(weight).toHaveValue("21.25");

    await user.click(screen.getByRole("button", { name: "Bắt đầu set 1" }));
    const runningWeight = focus.getByRole("textbox", { name: "Khối lượng (kg)" });
    await user.clear(runningWeight);
    await user.type(runningWeight, "24.5");
    await user.click(screen.getByRole("button", { name: "Kết thúc set" }));
    expect(currentSet()).toMatchObject({ weightKg: 24.5, reps: 10, completedAt: expect.any(String) });

    const correction = focus.getByRole("textbox", { name: "Khối lượng (kg)" });
    await user.clear(correction);
    await user.type(correction, "0");
    await user.tab();
    expect(currentSet()).toMatchObject({ weightKg: 0, completedAt: expect.any(String) });
  });

  it("keeps invalid focus weights with feedback until the edit is discarded", async () => {
    const user = userEvent.setup();
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets[0].weightKg = 12;
    const { setActiveSession } = arrange(live);

    const weight = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    for (const [index, invalid] of ["", "abc", "-1", "1001", "22,5 kg"].entries()) {
      await user.clear(weight);
      if (invalid) await user.type(weight, invalid);
      if (index % 2 === 0) await user.tab();
      else await user.keyboard("{Enter}");
      expect(weight).toHaveValue(invalid);
      expect(weight).toHaveAttribute("aria-invalid", "true");
      expect(weight).toHaveAccessibleDescription(/Nhập số từ 0 đến 1.000, không kèm đơn vị/);
      expect(screen.getByRole("button", { name: "Tăng 1 kg" })).toBeDisabled();
      await user.click(screen.getByRole("button", { name: "Hủy sửa mức tạ" }));
      expect(weight).toHaveValue("12");
      expect(weight).not.toHaveAttribute("aria-invalid");
    }
    expect(setActiveSession).not.toHaveBeenCalled();
  });

  it("explains the next set's blocked Start and discards its draft without ending rest", async () => {
    const user = userEvent.setup();
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets[0] = { id: "set-one", type: "working", weightKg: 20, reps: 10 };
    live.exercises[0].sets[1] = { id: "set-two", type: "working", weightKg: 25, reps: 10 };
    const { setActiveSession } = arrange(live);

    const weight = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    await user.clear(weight);
    await user.type(weight, "22,5 kg");
    await user.click(screen.getByRole("button", { name: "Hoàn tất set 2" }));
    const resting = useGymStore.getState().activeSession!;
    expect(resting.restTimerEndsAt).toBeDefined();

    const start = screen.getByRole("button", { name: "Bắt đầu set 1" });
    expect(start).toBeDisabled();
    expect(start).toHaveAccessibleDescription("Mức tạ của set tiếp theo chưa được lưu.");
    expect(screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" })).toHaveValue("25");
    await user.click(screen.getByRole("button", { name: "Hủy sửa mức tạ" }));
    expect(start).toBeEnabled();
    expect(start).not.toHaveAccessibleDescription();
    expect(screen.getByRole("region", { name: "Bộ đếm thời gian nghỉ" })).toBeInTheDocument();
    expect(useGymStore.getState().activeSession).toBe(resting);
    expect(setActiveSession).toHaveBeenCalledTimes(1);

    await user.click(start);
    expect(screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" })).toHaveValue("20");
  });

  it("retains an invalid weight offscreen when another exercise is added or edited", async () => {
    const user = userEvent.setup();
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets[0] = { id: "set-one", type: "working", weightKg: 20, reps: 10 };
    arrange(live);

    const weight = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    await user.clear(weight);
    await user.type(weight, "22,5 kg");
    await user.click(screen.getByRole("button", { name: "Thêm bài" }));
    const picker = await screen.findByRole("dialog", { name: "Thêm bài tập" });
    await user.click(within(picker).getByText(getVariant("chest_press__barbell")!.name.vi, { exact: true }));

    const savedSession = () => useGymStore.getState().activeSession!;
    expect(savedSession().exercises).toHaveLength(2);
    await user.selectOptions(screen.getByRole("combobox", { name: "Loại của set 1" }), "drop");
    expect(savedSession().exercises[1].sets[0].type).toBe("drop");
    expect(savedSession().activeExerciseId).toBe(savedSession().exercises[1].id);
    expect(screen.getByRole("textbox", { name: "Khối lượng (kg)" })).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("button", { name: "Bắt đầu set 1" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: new RegExp(live.exercises[0].variantNameSnapshot.vi) }));
    expect(screen.getByRole("button", { name: "Hoàn tất set 1" })).toBeDisabled();
    expect(savedSession().exercises[0].sets[0].weightKg).toBe(20);
    expect(savedSession().exercises[0].sets[0].completedAt).toBeUndefined();
    await user.selectOptions(screen.getByRole("combobox", { name: "Loại của set 1" }), "warmup");
    const restored = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    expect(restored).toHaveValue("22,5 kg");
    expect(restored).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("button", { name: "Bắt đầu set 1" })).toBeDisabled();
    await user.clear(restored);
    await user.type(restored, "22,5{Enter}");
    expect(restored).toHaveValue("22.5");
    expect(savedSession().exercises[0].sets[0].weightKg).toBe(22.5);
    expect(savedSession().exercises[1].sets[0].weightKg).toBeUndefined();
  });

  it.each(["discard", "fix"] as const)("reorders immediately and restores the draft so the user can %s it", async (action) => {
    const user = userEvent.setup();
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets.forEach((set) => { set.completedAt = timestamp; });
    const edited = { ...session().exercises[0], id: "edited", sets: [{ id: "edit-set", type: "working" as const, weightKg: 20 }] };
    const moved = { ...session("squat__barbell").exercises[0], id: "moved", sets: [{ id: "move-set", type: "working" as const, weightKg: 40 }] };
    live.exercises.push(edited, moved);
    arrange(live);

    const weight = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    await user.clear(weight);
    await user.type(weight, "22,5 kg");
    await user.click(screen.getByRole("button", { name: new RegExp(moved.variantNameSnapshot.vi) }));
    await user.click(screen.getByRole("button", { name: "Đưa bài lên trước" }));
    expect(screen.getByRole("textbox", { name: "Khối lượng (kg)" })).toHaveValue("40");
    await user.click(screen.getByRole("button", { name: "Đưa bài xuống sau" }));
    const restored = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    expect(restored).toHaveValue("22,5 kg");
    expect(restored).toHaveAttribute("aria-invalid", "true");

    if (action === "discard") {
      await user.click(screen.getByRole("button", { name: "Hủy sửa mức tạ" }));
    } else {
      await user.clear(restored);
      await user.type(restored, "22,5{Enter}");
    }
    await user.click(screen.getByRole("button", { name: "Đưa bài lên trước" }));
    expect(screen.getByRole("textbox", { name: "Khối lượng (kg)" })).toHaveValue("40");
    const saved = useGymStore.getState().activeSession!;
    expect(saved.activeExerciseId).toBe(live.activeExerciseId);
    expect(saved.exercises.map((exercise) => exercise.id)).toEqual(["exercise-one", "moved", "edited"]);
    expect(saved.exercises[2].sets[0].weightKg).toBe(action === "discard" ? 20 : 22.5);
  });

  it.each(["ready", "rest"] as const)("allows ready undo without discarding a draft and protects a rest correction (%s)", async (phase) => {
    const user = userEvent.setup();
    const live = session("squat__barbell");
    live.exercises[0].sets = [{ id: "set-one", type: "working", completedAt: timestamp }];
    live.exercises.push({
      ...session().exercises[0],
      id: "edited",
      sets: phase === "rest"
        ? [{ id: "edit-set", type: "working", weightKg: 20, completedAt: "2026-08-13T10:01:00.000Z" }]
        : [{ id: "edit-set", type: "working", weightKg: 20, reps: 10 }]
    });
    if (phase === "ready") live.restTimerEndsAt = undefined;
    arrange(live);
    const weight = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    await user.clear(weight);
    await user.type(weight, "22,5 kg{Enter}");

    const undo = screen.getByRole("button", { name: "Bỏ hoàn tất set 1" });
    if (phase === "ready") {
      expect(undo).toBeEnabled();
      await user.click(undo);
      expect(screen.getByRole("button", { name: /Set 1: nhập số lần/ })).toBeDisabled();
      const reopenedWeight = screen.getByRole("textbox", { name: "Khối lượng (kg)" });
      expect(reopenedWeight).not.toHaveAttribute("aria-invalid");
      await user.clear(reopenedWeight);
      await user.type(reopenedWeight, "30");
      await user.click(screen.getByRole("button", { name: "Tăng 1 lần" }));
      await user.clear(reopenedWeight);
      await user.type(reopenedWeight, "32,5");
      await user.click(screen.getByRole("button", { name: "Bắt đầu set 1" }));
      const saved = useGymStore.getState().activeSession!;
      expect(saved.exercises[0].sets[0]).toMatchObject({ weightKg: 32.5, reps: 1, startedAt: expect.any(String) });
      expect(saved.exercises[1].sets[0]).toMatchObject({ weightKg: 20, reps: 10 });
      expect(saved.exercises[1].sets[0].startedAt).toBeUndefined();
    } else {
      expect(undo).toBeDisabled();
      expect(weight).toHaveValue("22,5 kg");
      expect(weight).toHaveAttribute("aria-invalid", "true");
    }
    expect(useGymStore.getState().activeSession?.exercises[0].sets[0].completedAt).toBe(phase === "ready" ? undefined : timestamp);
  });

  it("clears the invalid weight draft when switching equipment replaces the set", async () => {
    const user = userEvent.setup();
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets[0] = { id: "set-one", type: "working", weightKg: 20, reps: 10 };
    arrange(live);

    const openPicker = async () => {
      await user.click(screen.getByRole("button", { name: "Đổi máy / dụng cụ" }));
      return within(await screen.findByRole("dialog", { name: "Đổi máy / dụng cụ" }));
    };
    const oldWeight = screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" });
    await user.clear(oldWeight);
    await user.type(oldWeight, "22,5 kg");
    const sameVariantPicker = await openPicker();
    await user.click(sameVariantPicker.getByText(getVariant("chest_press__dumbbell")!.name.vi, { exact: true }));
    expect(oldWeight).toHaveValue("22,5 kg");
    expect(useGymStore.getState().activeSession?.exercises[0].sets[0].id).toBe("set-one");

    const differentVariantPicker = await openPicker();
    await user.click(differentVariantPicker.getByText(getVariant("chest_press__barbell")!.name.vi, { exact: true }));
    const exercise = () => useGymStore.getState().activeSession!.exercises[0];
    expect(exercise().variantId).toBe("chest_press__barbell");
    expect(exercise().id).not.toBe("exercise-one");
    expect(exercise().sets[0].id).not.toBe("set-one");
    expect(exercise().sets[0].weightKg).toBeUndefined();
    const newWeight = screen.getByRole("textbox", { name: "Khối lượng (kg)" });
    expect(newWeight).toHaveValue("0");
    expect(newWeight).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("button", { name: "Bắt đầu set 1" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Tăng 2.5 kg" }));
    expect(exercise().sets[0].weightKg).toBe(2.5);
    const switchBack = await openPicker();
    await user.click(switchBack.getByText(getVariant("chest_press__dumbbell")!.name.vi, { exact: true }));
    expect(screen.getByRole("textbox", { name: "Khối lượng (kg/tay)" })).toHaveValue("0");
  });

  it("does not record a running set at its old weight while an invalid edit remains", async () => {
    const user = userEvent.setup();
    const live = session("chest_press__barbell");
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets[0] = { id: "set-one", type: "working", weightKg: 20, reps: 10 };
    arrange(live);

    await user.click(screen.getByRole("button", { name: "Bắt đầu set 1" }));
    const endSet = screen.getByRole("button", { name: "Kết thúc set" });
    const tableComplete = screen.getByRole("button", { name: "Hoàn tất set 1" });
    const weight = screen.getByRole("textbox", { name: "Khối lượng (kg)" });
    const currentSet = () => useGymStore.getState().activeSession!.exercises[0].sets[0];
    await user.clear(weight);
    await user.type(weight, "22,5 kg");
    await user.click(endSet);
    expect(endSet).toBeDisabled();
    expect(tableComplete).toBeDisabled();
    expect(currentSet().completedAt).toBeUndefined();
    expect(currentSet().weightKg).toBe(20);

    await user.clear(weight);
    await user.type(weight, "22,5");
    await user.keyboard("{Enter}");
    expect(currentSet().weightKg).toBe(22.5);
    await user.clear(weight);
    await user.type(weight, "22.5");
    await user.click(endSet);
    expect(currentSet()).toMatchObject({ weightKg: 22.5, completedAt: expect.any(String) });
  });

  it("starts and ends a set from the focus panel, then rests and lets the reps be corrected", async () => {
    const user = userEvent.setup();
    const live = session();
    live.restTimerEndsAt = undefined;
    live.exercises[0].sets[0] = { id: "set-one", type: "working", targetMinReps: 8, targetMaxReps: 10, weightKg: 20 };
    arrange(live);

    await user.click(screen.getByRole("button", { name: "Bắt đầu set 1" }));
    const started = useGymStore.getState().activeSession!.exercises[0].sets[0];
    expect(started.startedAt).toBeDefined();
    expect(screen.getByRole("timer", { name: /Thời gian set/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Kết thúc set" }));
    const ended = useGymStore.getState().activeSession!;
    expect(ended.exercises[0].sets[0]).toMatchObject({ reps: 10, weightKg: 20 });
    expect(ended.exercises[0].sets[0].completedAt).toBeDefined();
    expect(ended.exercises[0].sets[0].workSeconds).toBeGreaterThanOrEqual(0);
    expect(ended.restTimerEndsAt).toBeDefined();
    expect(screen.getByRole("timer", { name: /Thời gian nghỉ còn lại/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Giảm lần" }));
    expect(useGymStore.getState().activeSession!.exercises[0].sets[0].reps).toBe(9);

    await user.click(screen.getByRole("button", { name: "Bắt đầu set 2" }));
    const next = useGymStore.getState().activeSession!;
    expect(next.restTimerEndsAt).toBeUndefined();
    expect(next.exercises[0].sets[1].restBeforeSeconds).toBeGreaterThanOrEqual(0);
  });
  it("saves the pre-workout check-in on the session and lets it be skipped", async () => {
    const user = userEvent.setup();
    const live = session();
    live.restTimerEndsAt = undefined;
    arrange(live);

    const energy = screen.getByRole("group", { name: "Năng lượng lúc này" });
    await user.click(within(energy).getByRole("button", { name: "Năng lượng lúc này: 1" }));
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(useGymStore.getState().activeSession?.checkIn).toEqual({ sleep: 3, energy: 1, soreness: 3 }));
    expect(screen.getByText(/năng lượng 1\/5 · cơ hết mỏi 3\/5 · gợi ý tạ -1%/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sửa" }));
    await user.click(screen.getByRole("button", { name: "Xoá câu trả lời" }));
    await waitFor(() => expect(useGymStore.getState().activeSession?.checkIn).toBeUndefined());
    expect(screen.getByText("Chưa trả lời câu hỏi đầu buổi.")).toBeInTheDocument();
  });
});
