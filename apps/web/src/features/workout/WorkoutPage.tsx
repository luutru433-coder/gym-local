import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Dumbbell,
  Link2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  X
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button, Card, EmptyState, Modal, ProgressBar } from "@gym/ui";
import type { ExerciseVariant, LoadEntryMode, ProgressionRule, SetLog, SetType, WorkoutSession } from "@gym/contracts";
import type { SetSuggestion } from "@gym/workouts";
import { EQUIPMENT_OPTIONS, listMovements, getExerciseAnimation, getMovement, getTrackingProfile, getVariant, rankVariantsForEquipment, trackingProfileForLoadMode } from "@gym/catalog";
import {
  addExerciseBlock,
  addSet,
  applySetSuggestion,
  calculatePlateLoading,
  removeExerciseBlock,
  removeSet,
  reorderExerciseBlock,
  sessionProgress,
  suggestDoubleProgression,
  suggestSetValues,
  switchExerciseVariant,
  updateSet
} from "@gym/workouts";
import { cancelRunningSet, lastFinishedSet, nextOpenSet, reopenSet, runningSeconds, runningSet, stampWorkSeconds, startSet, type SetRef } from "@gym/workouts/set-timer";
import { adviseSet, buildAdviceContext, usesWarmupFeel, type SetAdvice } from "@gym/workouts/autoregulation-plan";
import { advanceSuperset, linkSupersetWithNext, nextInSupersetRound, restingExercise, supersetMembers, unlinkSuperset } from "@gym/workouts/superset";
import { latestVariantHistory, sessionRecordSets, type SessionRecordSet } from "@gym/progress";
import { localize } from "../../lib/i18n";
import { useGymStore } from "../../store/useGymStore";
import { ExerciseAnimation } from "../../components/ExerciseAnimation";
import { ExerciseDragHandle } from "../../components/ExerciseDragHandle";
import { ExerciseVideoPlayer } from "../../components/ExerciseVideoPlayer";
import { isLockScreenTimerEnabled, isRestAlertMuted, setRestAlertMuted } from "@gym/storage/device";
import { primeRestAlert, useScreenWakeLock } from "./restAlert";
import { recordKindsLabel } from "./recordLabels";
import { WorkoutSummary } from "./WorkoutSummary";
import { ReadinessCheckInCard, WarmupFeelPicker } from "./ReadinessCheckIn";
import { clock } from "./clock";
import { SetFocus, type FocusNumber, type FocusSet, type FocusState, type WeightDraft } from "./SetFocus";
import { WorkoutMedia } from "./WorkoutMedia";
import "./WorkoutPage.css";

function durationLabel(startedAt: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function restLabel(endsAt: string | undefined, now: number): number {
  return endsAt ? Math.max(0, Math.ceil((new Date(endsAt).getTime() - now) / 1000)) : 0;
}

function nonNegativeNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const number = Number(value.replace(",", "."));
  return Number.isFinite(number) ? Math.max(0, number) : undefined;
}

function nonNegativeInteger(value: string, maximum?: number): number | undefined {
  const number = nonNegativeNumber(value);
  if (number === undefined) return undefined;
  const rounded = Math.round(number);
  return maximum === undefined ? rounded : Math.min(maximum, rounded);
}

const loadModeLabels: Record<LoadEntryMode, { vi: string; en: string }> = {
  total_weight: { vi: "Tổng mức tạ", en: "Total weight" },
  per_hand: { vi: "Mức tạ mỗi tay", en: "Weight per hand" },
  per_side: { vi: "Mức tạ mỗi bên", en: "Weight per side" },
  bodyweight_plus: { vi: "Trọng lượng cơ thể + tạ", en: "Bodyweight + added load" },
  assisted: { vi: "Mức trợ lực", en: "Assistance weight" },
  reps_only: { vi: "Chỉ số lần", en: "Reps only" },
  duration_distance: { vi: "Quãng đường và thời gian", en: "Distance and duration" }
};

const setTypeLabels: Record<SetType, { vi: string; en: string }> = {
  warmup: { vi: "Khởi động", en: "Warm-up" },
  working: { vi: "Set chính", en: "Working" },
  drop: { vi: "Drop set", en: "Drop set" },
  failure: { vi: "Tới ngưỡng", en: "To failure" }
};

const defaultProgressionRule: ProgressionRule = {
  type: "double_progression",
  successSessions: 2,
  defaultIncrementKg: 2.5,
  fallbackIncreasePercent: 5
};

type ExercisePickerState =
  | { mode: "add" }
  | { mode: "replace"; exerciseId: string };

function exerciseTracking(exercise: WorkoutSession["exercises"][number]) {
  const { variantId, trackingProfileSnapshot, loadEntryModeSnapshot } = exercise;
  return trackingProfileSnapshot ?? getTrackingProfile(variantId) ?? trackingProfileForLoadMode(variantId, loadEntryModeSnapshot);
}

const weightKey = (set: SetLog, exercise: WorkoutSession["exercises"][number]) => `${set.id}:${exercise.variantId}`;

function invalidDraft(draft?: WeightDraft) {
  return Boolean(draft && draft.status !== "valid");
}

function WorkoutNote({ label, value = "", rows, placeholder, onSave }: {
  label: string;
  value?: string;
  rows: number;
  placeholder: string;
  onSave: (value: string) => void;
}) {
  const [edit, setEdit] = useState<{ initial: string; draft: string }>();
  return (
    <label className="workout-note">
      <span>{label}</span>
      <textarea rows={rows} placeholder={placeholder} value={edit?.draft ?? value}
        onFocus={() => setEdit({ initial: value, draft: value })}
        onChange={(event) => {
          const draft = event.target.value;
          setEdit((current) => ({ initial: current?.initial ?? value, draft }));
        }}
        onBlur={() => {
          setEdit(undefined);
          const next = edit?.draft.trim();
          if (next !== undefined && next !== edit?.initial.trim() && next !== value) onSave(next);
        }}
      />
    </label>
  );
}

export function WorkoutPage() {
  const navigate = useNavigate();
  const profile = useGymStore((state) => state.profile)!;
  const activeSession = useGymStore((state) => state.activeSession);
  const sessions = useGymStore((state) => state.sessions);
  const startFreestyleWorkout = useGymStore((state) => state.startFreestyleWorkout);
  const setActiveSession = useGymStore((state) => state.setActiveSession);
  const completeWorkout = useGymStore((state) => state.completeWorkout);
  const sessionSaveStatus = useGymStore((state) => state.sessionSaveStatus);
  const storeError = useGymStore((state) => state.error);
  const locale = profile.locale;
  const vi = locale === "vi";
  // Starts at the real time: the session's start time made a reloaded rest timer show too much time left until the first tick.
  const [now, setNow] = useState(() => Date.now());
  const [expandedId, setExpandedId] = useState(activeSession?.activeExerciseId);
  const [exercisePicker, setExercisePicker] = useState<ExercisePickerState>();
  const [exerciseQuery, setExerciseQuery] = useState("");
  const [guideVariant, setGuideVariant] = useState<ExerciseVariant>();
  const finishAfterSave = useRef<string | undefined>(undefined);
  const [failedSession, setFailedSession] = useState<{ session: WorkoutSession; base: WorkoutSession | undefined }>();
  const [actionError, setActionError] = useState<string>();
  const reportActionError = (error: unknown) => setActionError(error instanceof Error ? error.message : String(error));
  const [barWeights, setBarWeights] = useState<Record<string, number>>({});
  const [summary, setSummary] = useState<{ session: WorkoutSession; records: SessionRecordSet[] }>();
  const [weightDrafts, setWeightDrafts] = useState(() => new Map<string, WeightDraft>());
  const changeWeightDraft = (key: string, draft?: WeightDraft) => {
    setWeightDrafts((current) => {
      if (!draft && !current.has(key)) return current;
      const updated = new Map(current);
      if (draft) updated.set(key, draft);
      else updated.delete(key);
      return updated;
    });
  };
  const [restAlertMuted, setRestAlertMutedState] = useState(isRestAlertMuted);
  const availableEquipment = profile.locations.find((location) => location.id === profile.activeLocationId)?.equipment ?? [];
  const customMovements = useGymStore((state) => state.customMovements);
  const filteredMovements = useMemo(() => {
    const query = exerciseQuery.trim().toLocaleLowerCase(locale);
    const movements = listMovements(customMovements);
    if (!query) return movements;
    return movements.filter((movement) => [movement.name.vi, movement.name.en, ...movement.aliases]
      .some((candidate) => candidate.toLocaleLowerCase(locale).includes(query)));
  }, [customMovements, exerciseQuery, locale]);

  // Rest handlers call this after computing the new end time, so the 1s clock is never behind it (no 02:01 for a 120s rest).
  const syncClock = useCallback(() => setNow(Date.now()), []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    // iOS freezes timers in the background: catch up as soon as the app is visible again.
    const resume = () => { if (document.visibilityState === "visible") setNow(Date.now()); };
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);

  const progress = activeSession ? sessionProgress(activeSession) : { completed: 0, total: 0, percent: 0 };
  const restRemaining = restLabel(activeSession?.restTimerEndsAt, now);
  const restEndsAt = activeSession?.restTimerEndsAt;
  const running = activeSession && runningSet(activeSession);
  const upcoming = activeSession && nextOpenSet(activeSession);
  const justDone = activeSession && lastFinishedSet(activeSession);
  const focused = running ?? (restEndsAt ? justDone : upcoming);
  const focusedDraft = focused && weightDrafts.get(weightKey(focused.set, focused.exercise));
  const nextDraft = upcoming && weightDrafts.get(weightKey(upcoming.set, upcoming.exercise));
  const restCorrection = Boolean(restEndsAt && !running);
  const invalidRestCorrection = restCorrection && invalidDraft(focusedDraft);
  const startBlocked = restCorrection && Boolean(nextDraft);
  const liveRecords = useMemo(
    () => activeSession ? sessionRecordSets(sessions, activeSession) : [],
    [sessions, activeSession]
  );

  // Finished history and muscle recovery as of the start of this workout; today's sets are read live.
  const activeSessionId = activeSession?.id;
  const activeSessionStartedAt = activeSession?.startedAt;
  const adviceContext = useMemo(
    () => activeSessionId && activeSessionStartedAt
      ? buildAdviceContext(sessions.filter((session) => session.id !== activeSessionId), new Date(activeSessionStartedAt))
      : undefined,
    [sessions, activeSessionId, activeSessionStartedAt]
  );
  /** Engine advice when the exercise can be estimated, else the "same as last time" values. */
  const suggestFor = (exercise: WorkoutSession["exercises"][number], set: SetLog, previous: SetSuggestion[]): { suggestion?: SetSuggestion; advice?: SetAdvice } => {
    if (set.completedAt) return {};
    const advice = adviceContext ? adviseSet(adviceContext, exercise, set.id, activeSession?.checkIn) : undefined;
    return advice
      ? { advice, suggestion: { weightKg: advice.weightKg, reps: advice.reps } }
      : { suggestion: suggestSetValues(exercise, set.id, previous) };
  };

  useScreenWakeLock(Boolean(activeSession));

  // A workout opens at its top (check-in, then the set panel), not at the scroll position of the screen it came from.
  useEffect(() => {
    if (activeSessionId) document.documentElement.scrollTop = 0;
  }, [activeSessionId]);

  useEffect(() => {
    // Sound unlocks only inside an activation gesture: touch release, click or key press.
    const gestures = ["pointerup", "touchend", "click", "keydown"] as const;
    gestures.forEach((gesture) => window.addEventListener(gesture, primeRestAlert));
    return () => gestures.forEach((gesture) => window.removeEventListener(gesture, primeRestAlert));
  }, []);

  const toggleRestAlert = () => {
    const muted = !restAlertMuted;
    setRestAlertMuted(muted);
    setRestAlertMutedState(muted);
  };

  const persist = async (session: WorkoutSession, base = activeSession) => {
    setFailedSession(undefined);
    setActionError(undefined);
    try {
      await setActiveSession(session, base);
    } catch (error) {
      if (useGymStore.getState().sessionSaveStatus === "error") {
        setFailedSession({ session, base });
        reportActionError(error);
      }
    }
  };

  const save = (session: WorkoutSession) => {
    void persist(session);
  };

  const retrySave = () => {
    if (failedSession) void persist(failedSession.session, failedSession.base);
  };

  const patchSet = (exerciseId: string, setId: string, values: Partial<Pick<SetLog, "weightKg" | "reps" | "rir" | "rpe" | "durationSeconds" | "distanceMeters" | "type">>) => {
    if (!activeSession) return;
    save(updateSet(activeSession, exerciseId, setId, values));
  };

  const completeSet = (exerciseId: string, setId: string, suggestion?: SetSuggestion, extra: SetSuggestion = {}) => {
    if (!activeSession || invalidRestCorrection) return;
    const exercise = activeSession.exercises.find((item) => item.id === exerciseId);
    const set = exercise?.sets.find((item) => item.id === setId);
    if (!exercise || !set || invalidDraft(weightDrafts.get(weightKey(set, exercise)))) return;
    const completed = updateSet(activeSession, exerciseId, setId, { ...applySetSuggestion(set, suggestion), ...extra }, true);
    const updated = advanceSuperset(stampWorkSeconds(completed, exerciseId, setId), exerciseId);
    save(updated);
    syncClock();
    if (updated.activeExerciseId !== exerciseId) {
      const nextId = updated.activeExerciseId;
      setExpandedId(nextId);
      if (nextId) window.requestAnimationFrame(() => document.getElementById(nextId)?.scrollIntoView?.({ behavior: "smooth", block: "start" }));
    }
  };

  const toggleComplete = (exerciseId: string, setId: string, suggestion?: SetSuggestion) => {
    if (!activeSession) return;
    const set = activeSession.exercises.find((item) => item.id === exerciseId)?.sets.find((item) => item.id === setId);
    if (!set) return;
    if (set.completedAt) {
      if (invalidRestCorrection) return;
      save(reopenSet(activeSession, exerciseId, setId));
    } else completeSet(exerciseId, setId, suggestion);
  };

  const modifyRest = (seconds?: number) => {
    if (!activeSession) return;
    if (seconds === undefined) {
      if (invalidRestCorrection) return;
      save({ ...activeSession, restTimerEndsAt: undefined });
      return;
    }
    const now = Date.now();
    const currentEnd = Math.max(now, new Date(activeSession.restTimerEndsAt ?? now).getTime());
    save({ ...activeSession, restTimerEndsAt: new Date(Math.max(now, currentEnd + seconds * 1000)).toISOString() });
    syncClock();
  };

  const restartRest = () => {
    if (!activeSession) return;
    const seconds = restingExercise(activeSession)?.restSeconds ?? 90;
    save({ ...activeSession, restTimerEndsAt: new Date(Date.now() + seconds * 1000).toISOString() });
    syncClock();
  };

  const patchExerciseNote = (exerciseId: string, note: string) => {
    if (!activeSession) return;
    save({
      ...activeSession,
      exercises: activeSession.exercises.map((exercise) => exercise.id === exerciseId
        ? { ...exercise, note: note || undefined }
        : exercise)
    });
  };

  const patchSessionNotes = (notes: string) => {
    if (!activeSession) return;
    save({ ...activeSession, notes: notes || undefined });
  };

  const moveExercise = (exerciseId: string, toIndex: number) => {
    if (!activeSession) return;
    try {
      save(reorderExerciseBlock(activeSession, exerciseId, toIndex));
    } catch (error) {
      reportActionError(error);
    }
  };

  const deleteExercise = (exerciseId: string) => {
    if (!activeSession) return;
    const exercise = activeSession.exercises.find((item) => item.id === exerciseId);
    if (!exercise || exercise.sets.some((set) => set.completedAt)) return;
    const confirmed = window.confirm(locale === "vi"
      ? `Xóa ${localize(exercise.variantNameSnapshot, locale)} khỏi buổi tập?`
      : `Remove ${localize(exercise.variantNameSnapshot, locale)} from this workout?`);
    if (!confirmed) return;
    try {
      const updated = removeExerciseBlock(activeSession, exerciseId);
      save(updated);
      setExpandedId(updated.activeExerciseId);
    } catch (error) {
      reportActionError(error);
    }
  };

  const toggleSuperset = (exerciseId: string, grouped: boolean) => {
    if (!activeSession) return;
    try {
      save(grouped ? unlinkSuperset(activeSession, exerciseId) : linkSupersetWithNext(activeSession, exerciseId));
    } catch (error) {
      reportActionError(error);
    }
  };

  const deleteSet = (exerciseId: string, setId: string) => {
    if (!activeSession) return;
    try {
      save(removeSet(activeSession, exerciseId, setId));
    } catch (error) {
      reportActionError(error);
    }
  };

  const closeExercisePicker = () => {
    setExercisePicker(undefined);
    setExerciseQuery("");
  };

  const chooseVariant = (variant: ExerciseVariant) => {
    if (!activeSession) return;
    if (exercisePicker?.mode === "add") {
      const updated = addExerciseBlock(activeSession, variant, { restSeconds: profile.workoutRestSeconds });
      const added = updated.exercises.at(-1);
      save(updated);
      setExpandedId(added?.id);
      closeExercisePicker();
      return;
    }
    if (exercisePicker?.mode !== "replace") return;
    const current = activeSession.exercises.find((exercise) => exercise.id === exercisePicker.exerciseId);
    if (!current) return;
    if (current.variantId === variant.id) {
      closeExercisePicker();
      return;
    }
    try {
      const updated = switchExerciseVariant(activeSession, current.id, variant);
      for (const set of current.sets) {
        if (!set.completedAt) changeWeightDraft(weightKey(set, current));
      }
      save(updated);
      setExpandedId(updated.activeExerciseId);
      closeExercisePicker();
    } catch (error) {
      reportActionError(error);
    }
  };

  const startFreestyle = async () => {
    setActionError(undefined);
    try {
      const { resumed } = await startFreestyleWorkout();
      if (!resumed) {
        setExercisePicker({ mode: "add" });
        setExerciseQuery("");
      }
    } catch (error) {
      reportActionError(error);
    }
  };

  const finish = async () => {
    if (!activeSession || invalidDraft(focusedDraft)) return;
    if (useGymStore.getState().sessionSaveStatus === "saving") {
      finishAfterSave.current = activeSession.id;
      return;
    }
    const incomplete = progress.total - progress.completed;
    const message = incomplete > 0
      ? (vi ? `Còn ${incomplete} set chưa hoàn tất. Kết thúc và lưu buổi tập?` : `${incomplete} sets are incomplete. Finish and save anyway?`)
      : (vi ? "Hoàn tất và lưu buổi tập?" : "Finish and save this workout?");
    if (!window.confirm(message)) return;
    try {
      const finished = await completeWorkout();
      if (finished) setSummary({ session: finished, records: sessionRecordSets(useGymStore.getState().sessions, finished) });
    } catch (error) {
      reportActionError(error);
    }
  };

  useEffect(() => {
    const queued = finishAfterSave.current;
    if (!queued || sessionSaveStatus === "saving") return;
    finishAfterSave.current = undefined;
    if (sessionSaveStatus === "saved" && queued === activeSessionId && !focusedDraft) void finish();
  });

  if (!activeSession) {
    if (summary) {
      return <WorkoutSummary session={summary.session} records={summary.records} locale={locale} onViewProgress={() => navigate("/progress")} onDone={() => navigate("/")} />;
    }
    return (
      <div className="workout-empty">
        <EmptyState
          icon={<Dumbbell size={34} />}
          title={locale === "vi" ? "Chưa có buổi tập đang mở" : "No active workout"}
          body={locale === "vi" ? "Chọn lịch có sẵn hoặc bắt đầu tự do rồi thêm bài khi tập." : "Choose a routine or start freestyle and add exercises as you train."}
          action={(
            <div className="workout-empty__actions">
              <Button onClick={() => navigate("/routines")}>{locale === "vi" ? "Chọn lịch tập" : "Choose routine"}</Button>
              <Button variant="secondary" onClick={() => void startFreestyle()}><Plus size={17} />{locale === "vi" ? "Tập tự do" : "Freestyle"}</Button>
            </div>
          )}
        />
        {actionError ? <p role="alert">{actionError}</p> : null}
      </div>
    );
  }

  const describeSet = ({ exercise, set, setNumber }: SetRef) => {
    const tracking = exerciseTracking(exercise);
    const mode = tracking.effortKind === "distance_duration" ? "distance" as const : tracking.effortKind === "duration" ? "timed" as const : "reps" as const;
    const previous = latestVariantHistory(sessions.filter((session) => session.id !== activeSession.id), exercise.variantId);
    const { suggestion, advice } = suggestFor(exercise, set, previous);
    const filled = { ...set, ...applySetSuggestion(set, suggestion) };
    const patch = (values: SetSuggestion & Pick<SetLog, "rir">, preserveFocus = Boolean(set.completedAt)) => {
      const updated = updateSet(activeSession, exercise.id, set.id, values);
      if (preserveFocus) updated.activeExerciseId = activeSession.activeExerciseId;
      save(updated);
    };
    const targetReps = set.targetMaxReps ?? set.targetMinReps;
    const repRange = set.targetMinReps !== undefined && set.targetMaxReps !== undefined && set.targetMinReps !== set.targetMaxReps
      ? `${set.targetMinReps}–${set.targetMaxReps}`
      : targetReps !== undefined ? String(targetReps) : undefined;
    const loadMode = tracking.loadEntryMode;
    const load: FocusNumber | undefined = loadMode === "reps_only" || mode === "distance" ? undefined : {
      value: filled.weightKg ?? 0,
      unit: "kg",
      label: loadMode === "per_hand" ? (vi ? "kg/tay" : "kg/hand") : loadMode === "per_side" ? (vi ? "kg/bên" : "kg/side") : loadMode === "assisted" ? (vi ? "kg trợ lực" : "assist kg") : loadMode === "bodyweight_plus" ? (vi ? "kg thêm" : "added kg") : "kg",
      step: loadMode === "total_weight" ? 2.5 : 1,
      onStep: (delta) => {
        if (!invalidDraft(focusedDraft)) patch({ weightKg: Math.max(0, (filled.weightKg ?? 0) + delta) });
      },
      onValueChange: (weightKg) => patch({ weightKg }, true)
    };
    const repsLabel = vi ? "lần" : "reps";
    const secondsLabel = vi ? "giây" : "sec";
    const effort: FocusNumber = mode === "reps"
      ? { value: filled.reps ?? repRange ?? 0, unit: repsLabel, label: repsLabel, step: 1, onStep: (delta) => patch({ reps: Math.max(0, (filled.reps ?? targetReps ?? 0) + delta) }) }
      : mode === "timed"
        ? { value: filled.durationSeconds ?? set.targetDurationSeconds ?? "—", unit: secondsLabel, label: secondsLabel, step: 5, onStep: (delta) => patch({ durationSeconds: Math.max(0, (filled.durationSeconds ?? set.targetDurationSeconds ?? 0) + delta) }) }
        : { value: filled.distanceMeters ?? "—", unit: "m", label: "m" };
    const workingIndex = exercise.sets.slice(0, setNumber).filter((candidate) => candidate.type !== "warmup").length - 1;
    const prior = set.type === "warmup" ? undefined : previous[workingIndex];
    const view: FocusSet = {
      weightKey: weightKey(set, exercise),
      exerciseName: localize(exercise.variantNameSnapshot, locale),
      exercisePosition: `${locale === "vi" ? "Bài" : "Exercise"} ${activeSession.exercises.findIndex((item) => item.id === exercise.id) + 1}/${activeSession.exercises.length}`,
      setNumber,
      setCount: exercise.sets.length,
      doneCount: exercise.sets.filter((item) => item.completedAt).length,
      targetLabel: mode === "reps" ? (repRange ? `${repRange} ${repsLabel}` : undefined) : set.targetDurationSeconds ? `${set.targetDurationSeconds}s` : undefined,
      previousLabel: prior ? (mode === "distance" ? `${prior.distanceMeters ?? "—"} m · ${prior.durationSeconds ?? "—"} s` : mode === "timed" ? `${prior.weightKg ? `${prior.weightKg} kg · ` : ""}${prior.durationSeconds ?? "—"} s` : `${prior.weightKg ?? "—"} × ${prior.reps ?? "—"}`) : undefined,
      adviceLabel: advice?.tooHeavy
        ? localize(advice.reason, locale)
        : advice
        ? `${advice.weightKg} × ${advice.reps} · ${locale === "vi" ? `còn khoảng ${Math.round(advice.expectedRir)} lần` : `about ${Math.round(advice.expectedRir)} left`} · ${localize(advice.reason, locale)}`
        : undefined,
      load,
      effort
    };
    const rir: FocusNumber = { value: set.rir ?? "–", unit: "RIR", label: "RIR", step: 1, onStep: (delta) => patch({ rir: Math.min(10, Math.max(0, (set.rir ?? set.targetRir ?? 2) + (set.rir === undefined ? 0 : delta))) }) };
    return { view, mode, suggestion, filled, targetReps, rir };
  };

  const plannedRest = restEndsAt ? restingExercise(activeSession)?.restSeconds ?? 90 : 0;
  const runningInfo = running ? describeSet(running) : undefined;
  const runningElapsed = running ? runningSeconds(running.set, now) : 0;
  let focusState: FocusState;
  if (running && runningInfo) {
    focusState = { phase: "running", set: runningInfo.view, elapsed: runningElapsed, canEnd: runningInfo.mode !== "reps" || (runningInfo.filled.reps ?? runningInfo.targetReps ?? 0) > 0 };
  } else if (restEndsAt) {
    const doneInfo = justDone ? describeSet(justDone) : undefined;
    focusState = {
      phase: "rest",
      remaining: restRemaining,
      total: Math.max(plannedRest, restRemaining),
      overtime: Math.max(0, Math.floor((now - new Date(restEndsAt).getTime()) / 1000)),
      done: doneInfo && justDone ? { ...doneInfo.view, workSeconds: justDone.set.workSeconds, rir: doneInfo.rir } : undefined,
      next: upcoming ? describeSet(upcoming).view : undefined
    };
  } else if (upcoming) {
    focusState = { phase: "ready", set: describeSet(upcoming).view };
  } else {
    focusState = { phase: "finished" };
  }

  const startFocusSet = () => {
    if (!upcoming || startBlocked || invalidDraft(focusedDraft)) return;
    save(startSet(activeSession, upcoming.exercise.id, upcoming.set.id));
    setExpandedId(upcoming.exercise.id);
    syncClock();
  };

  const endFocusSet = () => {
    if (!running || !runningInfo) return;
    const { mode, filled, targetReps, suggestion } = runningInfo;
    const elapsed = Math.max(1, runningSeconds(running.set));
    const extra: SetSuggestion = {};
    // Reps are prefilled so one tap ends the set; they stay editable during the rest.
    if (mode === "reps" && filled.reps === undefined) extra.reps = targetReps;
    // Only seconds the user entered beat the stopwatch; a suggestion from history does not.
    const entered = running.set;
    if (mode === "timed" && entered.durationSeconds === undefined) extra.durationSeconds = elapsed;
    if (mode === "distance" && !((entered.distanceMeters ?? 0) > 0 || (entered.durationSeconds ?? 0) > 0)) extra.durationSeconds = elapsed;
    completeSet(running.exercise.id, running.set.id, suggestion, extra);
  };

  const mediaAction = (action: () => void) => () => {
    if (!focusedDraft && useGymStore.getState().activeSession === activeSession) action();
  };

  const openAddExercise = () => {
    setExercisePicker({ mode: "add" });
    setExerciseQuery("");
  };

  const pickerExercise = exercisePicker?.mode === "replace"
    ? activeSession.exercises.find((exercise) => exercise.id === exercisePicker.exerciseId)
    : undefined;
  const saveFailed = sessionSaveStatus === "error";
  const saveStatusLabel = sessionSaveStatus === "saving"
    ? (vi ? "Đang lưu…" : "Saving…")
    : sessionSaveStatus === "saved"
      ? (vi ? "Đã lưu trên thiết bị" : "Saved on device")
      : saveFailed
        ? (vi ? "Lưu thất bại" : "Save failed")
        : (vi ? "Đang tập" : "Workout live");

  const finishLabel = vi ? "Kết thúc" : "Finish";

  return (
    <div className="workout-page">
      <header className="workout-header">
        <button className="icon-button icon-button--dark" type="button" onClick={() => navigate("/")} aria-label={vi ? "Quay lại trang chủ" : "Back to home"}><ArrowLeft size={21} /></button>
        <div className="workout-header__title"><span className={saveFailed ? "live-dot live-dot--error" : "live-dot"} /> <div><small role="status" aria-live="polite">{saveStatusLabel}</small><strong>{activeSession.routineNameSnapshot ? localize(activeSession.routineNameSnapshot, locale) : (vi ? "Buổi tập tự do" : "Freestyle workout")}</strong></div></div>
        <div className="workout-header__timer" role="timer" aria-label={`${vi ? "Thời gian buổi tập" : "Workout duration"}: ${durationLabel(activeSession.startedAt, now)}`}><Clock3 size={17} aria-hidden="true" /><span>{durationLabel(activeSession.startedAt, now)}</span></div>
        <Button variant="secondary" size="sm" disabled={focusedDraft?.status === "invalid"} onClick={finish}>{finishLabel}<Check size={16} /></Button>
      </header>

      <div className="workout-progress">
        <div><span>{progress.completed}/{progress.total} sets</span><strong>{progress.percent}%</strong></div>
        <ProgressBar value={progress.percent} label={vi ? "Tiến độ buổi tập" : "Workout progress"} valueText={`${progress.completed}/${progress.total} ${vi ? "set hoàn tất" : "sets complete"}`} />
      </div>

      {saveFailed || actionError ? (
        <div className="workout-save-error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          {saveFailed ? (
            <>
              <span>{vi ? "Thay đổi gần nhất chưa được lưu." : "Your latest change was not saved."}{actionError || storeError ? ` ${actionError ?? storeError}` : ""}</span>
              <button type="button" onClick={retrySave}>{vi ? "Thử lại" : "Retry"}</button>
            </>
          ) : (
            <>
              <span>{actionError}</span>
              <button type="button" aria-label={vi ? "Đóng thông báo lỗi" : "Dismiss error"} onClick={() => setActionError(undefined)}><X size={17} /></button>
            </>
          )}
        </div>
      ) : null}

      {activeSession.exercises.length > 0 && (activeSession.checkIn || progress.completed === 0) ? (
        <div className="readiness-slot">
          <ReadinessCheckInCard locale={locale} value={activeSession.checkIn} onChange={(checkIn) => save({ ...activeSession, checkIn })} />
        </div>
      ) : null}

      <SetFocus
        locale={locale}
        state={focusState}
        alertMuted={restAlertMuted}
        wakeLockSupported={"wakeLock" in navigator}
        lockScreenTimerEnabled={isLockScreenTimerEnabled() && Boolean(navigator.mediaSession) && typeof MediaMetadata !== "undefined"}
        weightDraft={{ draft: focusedDraft, onChange: changeWeightDraft }}
        startBlocked={startBlocked}
        onStart={startFocusSet}
        onEnd={endFocusSet}
        onCancelSet={() => { if (!invalidDraft(focusedDraft)) save(cancelRunningSet(activeSession)); }}
        onFinish={finish}
        onRest={modifyRest}
        onRestartRest={restartRest}
        onToggleAlert={toggleRestAlert}
      />
      <WorkoutMedia
        key={activeSession.id}
        locale={locale}
        state={focusState}
        now={now}
        restEndsAt={restEndsAt}
        plannedRest={plannedRest}
        onStart={mediaAction(startFocusSet)}
        onEnd={mediaAction(endFocusSet)}
        onSkip={mediaAction(modifyRest)}
      />

      <nav className="exercise-jump" aria-label={locale === "vi" ? "Các bài trong buổi tập" : "Workout exercises"}>
        {activeSession.exercises.map((exercise, index) => {
          const done = exercise.sets.every((set) => set.completedAt);
          return <button type="button" key={exercise.id} className={expandedId === exercise.id ? "exercise-jump__item exercise-jump__item--active" : "exercise-jump__item"} aria-pressed={expandedId === exercise.id} onClick={() => { setExpandedId(exercise.id); document.getElementById(exercise.id)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}><span>{done ? <Check size={14} /> : index + 1}</span><small>{localize(exercise.movementNameSnapshot, locale)}</small>{supersetMembers(activeSession, exercise.id).length ? <b className="exercise-jump__superset" aria-label={`Superset ${exercise.supersetGroup}`}>{exercise.supersetGroup}</b> : null}</button>;
        })}
        <button type="button" className="exercise-jump__add" onClick={openAddExercise}><Plus size={17} />{locale === "vi" ? "Thêm bài" : "Add exercise"}</button>
      </nav>

      <main className="workout-content">
        {activeSession.exercises.length === 0 ? (
          <Card className="workout-zero-state">
            <Dumbbell size={30} aria-hidden="true" />
            <h2>{locale === "vi" ? "Buổi tập đã sẵn sàng" : "Your workout is ready"}</h2>
            <p>{locale === "vi" ? "Thêm bài đầu tiên. Bạn có thể đổi thiết bị hoặc thêm bài khác bất cứ lúc nào." : "Add your first exercise. You can switch equipment or add another movement at any time."}</p>
            <Button onClick={openAddExercise}><Plus size={17} />{locale === "vi" ? "Thêm bài tập" : "Add exercise"}</Button>
          </Card>
        ) : null}
        {activeSession.exercises.map((exercise, exerciseIndex) => {
           const expanded = expandedId === exercise.id;
           const variant = getVariant(exercise.variantId);
           const variantName = localize(exercise.variantNameSnapshot, locale);
           const previous = latestVariantHistory(sessions.filter((session) => session.id !== activeSession.id), exercise.variantId);
           const doneCount = exercise.sets.filter((set) => set.completedAt).length;
           const superset = supersetMembers(activeSession, exercise.id);
           const supersetNext = superset.length ? nextInSupersetRound(activeSession, exercise.id) : undefined;
           const supersetPartners = superset.filter((member) => member.id !== exercise.id).map((member) => localize(member.variantNameSnapshot, locale)).join(" + ");
           const trackingProfile = exerciseTracking(exercise);
           const progression = suggestDoubleProgression(sessions, exercise.variantId, defaultProgressionRule);
           const distanceMode = trackingProfile.effortKind === "distance_duration";
           const timedMode = trackingProfile.effortKind === "duration";
           const repsOnly = trackingProfile.loadEntryMode === "reps_only";
           const plateEligible = trackingProfile.loadEntryMode === "total_weight"
             && Boolean(variant?.equipment.some((equipment) => equipment === "barbell" || equipment === "smith"));
           const barWeightKg = barWeights[exercise.id] ?? 20;
           const weightHeading = repsOnly ? "—" : trackingProfile.loadEntryMode === "per_hand" ? (locale === "vi" ? "KG/TAY" : "KG/HAND") : trackingProfile.loadEntryMode === "per_side" ? (locale === "vi" ? "KG/BÊN" : "KG/SIDE") : trackingProfile.loadEntryMode === "assisted" ? (locale === "vi" ? "KG TRỢ LỰC" : "ASSIST KG") : trackingProfile.loadEntryMode === "bodyweight_plus" ? (locale === "vi" ? "KG THÊM" : "ADDED KG") : "KG";
           const loadFieldLabel = repsOnly
             ? (locale === "vi" ? "Không nhập tạ" : "No load entry")
             : trackingProfile.loadEntryMode === "per_hand"
               ? (locale === "vi" ? "Kg mỗi tay" : "Kg per hand")
               : trackingProfile.loadEntryMode === "per_side"
                 ? (locale === "vi" ? "Kg mỗi bên" : "Kg per side")
                 : trackingProfile.loadEntryMode === "assisted"
                   ? (locale === "vi" ? "Kg trợ lực" : "Assistance kg")
                   : trackingProfile.loadEntryMode === "bodyweight_plus"
                     ? (locale === "vi" ? "Kg thêm" : "Added kg")
                     : (locale === "vi" ? "Mức tạ kg" : "Load kg");
           const durationFieldLabel = locale === "vi" ? "Thời gian giây" : "Duration sec";
           const effortFieldLabel = distanceMode
             ? (locale === "vi" ? "Quãng đường m" : "Distance m")
             : timedMode
               ? durationFieldLabel
               : (locale === "vi" ? "Số lần" : "Reps");
           const intensityFieldLabel = distanceMode
             ? durationFieldLabel
             : "RIR";
          return (
            <Card id={exercise.id} key={exercise.id} className={expanded ? "workout-exercise workout-exercise--expanded" : "workout-exercise"} data-exercise-reorder-item>
              <div className="workout-exercise__heading">
                <button type="button" className="workout-exercise__header" aria-expanded={expanded} aria-controls={`${exercise.id}-details`} onClick={() => setExpandedId(expanded ? undefined : exercise.id)}>
                  <span className="workout-exercise__index">{String(exerciseIndex + 1).padStart(2, "0")}</span>
                  <div><span className="eyebrow">{localize(exercise.movementNameSnapshot, locale)}{superset.length ? <b className="superset-badge">Superset {exercise.supersetGroup}</b> : null}</span><h2>{variantName}</h2><p>{doneCount}/{exercise.sets.length} sets · {exercise.restSeconds}s {locale === "vi" ? "nghỉ" : "rest"}</p></div>
                  <span className="workout-exercise__chevron"><ChevronDown size={20} /></span>
                </button>
                {activeSession.exercises.length > 1 ? <ExerciseDragHandle locale={locale} onMove={(target) => moveExercise(exercise.id, target)} /> : null}
              </div>

              {expanded ? (
                <div className="workout-exercise__body" id={`${exercise.id}-details`}>
                  <div className="exercise-tools">
                    <button type="button" onClick={() => { setExercisePicker({ mode: "replace", exerciseId: exercise.id }); setExerciseQuery(""); }}><RotateCcw size={16} />{locale === "vi" ? "Đổi máy / dụng cụ" : "Switch equipment"}</button>
                    {variant ? <button type="button" onClick={() => setGuideVariant(variant)}><CircleHelp size={16} />{locale === "vi" ? "Xem kỹ thuật" : "Form guide"}</button> : null}
                    <span className="load-mode">{loadModeLabels[exercise.loadEntryModeSnapshot][locale]}</span>
                  </div>

                  <div className="exercise-edit-tools" role="group" aria-label={`${locale === "vi" ? "Sắp xếp" : "Arrange"} ${variantName}`}>
                    <button type="button" disabled={exerciseIndex === 0} onClick={() => moveExercise(exercise.id, exerciseIndex - 1)} aria-label={locale === "vi" ? "Đưa bài lên trước" : "Move exercise earlier"}><ArrowUp size={17} />{locale === "vi" ? "Lên" : "Up"}</button>
                    <button type="button" disabled={exerciseIndex === activeSession.exercises.length - 1} onClick={() => moveExercise(exercise.id, exerciseIndex + 1)} aria-label={locale === "vi" ? "Đưa bài xuống sau" : "Move exercise later"}><ArrowDown size={17} />{locale === "vi" ? "Xuống" : "Down"}</button>
                    <button type="button" aria-pressed={superset.length > 0} disabled={!superset.length && exerciseIndex === activeSession.exercises.length - 1} onClick={() => toggleSuperset(exercise.id, superset.length > 0)} title={!superset.length && exerciseIndex === activeSession.exercises.length - 1 ? (locale === "vi" ? "Cần có bài phía sau để ghép" : "Needs an exercise after this one") : undefined}><Link2 size={17} />{superset.length ? (locale === "vi" ? "Tách superset" : "Ungroup") : (locale === "vi" ? "Ghép bài sau" : "Superset next")}</button>
                    <button type="button" className="exercise-edit-tools__remove" disabled={exercise.sets.some((set) => Boolean(set.completedAt))} onClick={() => deleteExercise(exercise.id)} title={exercise.sets.some((set) => Boolean(set.completedAt)) ? (locale === "vi" ? "Không thể xóa bài đã có set hoàn tất" : "Completed exercise blocks cannot be removed") : undefined}><Trash2 size={17} />{locale === "vi" ? "Xóa bài" : "Remove"}</button>
                  </div>

                  {superset.length ? (
                    <p className="superset-note" role="note">
                      <Link2 size={16} aria-hidden="true" />
                      <span><strong>Superset {exercise.supersetGroup}</strong> · {locale === "vi" ? `với ${supersetPartners}. ` : `with ${supersetPartners}. `}
                        {supersetNext
                          ? (locale === "vi" ? `Xong set này chuyển ngay sang ${localize(supersetNext.variantNameSnapshot, locale)}, không nghỉ.` : `After this set go straight to ${localize(supersetNext.variantNameSnapshot, locale)}, no rest.`)
                          : (locale === "vi" ? `Xong set này là hết lượt: nghỉ ${exercise.restSeconds}s.` : `This set ends the round: rest ${exercise.restSeconds}s.`)}</span>
                    </p>
                  ) : null}

                  <aside className="progression-advice" aria-label={locale === "vi" ? "Gợi ý tăng tiến theo đúng biến thể" : "Exact-variation progression advice"}>
                    <Sparkles size={18} aria-hidden="true" />
                    <div>
                      <header><strong>{locale === "vi" ? "Gợi ý đúng biến thể" : "Exact-variation advice"}</strong><em>{locale === "vi" ? "Bạn quyết định" : "You decide"}</em></header>
                      <p>{progression.explanation[locale]}</p>
                      <small>{variantName} · {progression.successStreak}/{progression.requiredSuccessSessions} {locale === "vi" ? "buổi đạt mục tiêu" : "successful sessions"}</small>
                    </div>
                  </aside>

                  {usesWarmupFeel(exercise) && exercise.sets.some((set) => set.type === "warmup" && set.completedAt) ? (
                    <WarmupFeelPicker
                      locale={locale}
                      value={exercise.warmupFeel}
                      onChange={(warmupFeel) => save({ ...activeSession, exercises: activeSession.exercises.map((item) => item.id === exercise.id ? { ...item, warmupFeel } : item) })}
                    />
                  ) : null}

                  {plateEligible ? (
                    <div className="plate-guide-config">
                      <label>
                        <span>{locale === "vi" ? "Khối lượng thanh / Smith" : "Bar / Smith base weight"}</span>
                        <input type="number" aria-label={locale === "vi" ? "Khối lượng thanh hoặc Smith, kg" : "Bar or Smith base weight, kg"} inputMode="decimal" min="0" step="0.5" value={barWeightKg} onChange={(event) => setBarWeights((current) => ({ ...current, [exercise.id]: nonNegativeNumber(event.target.value) ?? 0 }))} />
                        <b>kg</b>
                      </label>
                      <small>{locale === "vi" ? "Chỉ tính số bánh mỗi bên; không thay đổi tải của set." : "Display-only plate math; it never changes the set load."}</small>
                    </div>
                  ) : null}

                  {previous.length > 0 ? (
                    <p className="set-suggestion-hint">{locale === "vi"
                      ? "Số mờ là gợi ý tính từ lịch sử của đúng biến thể này và các set vừa xong trong buổi. Chạm ✓ để ghi đúng số đó, hoặc nhập số mới."
                      : "Greyed numbers are worked out from your history on this exact variation and the sets you just finished. Tap ✓ to log them as-is, or type new values."}</p>
                  ) : null}

                  <div className="set-table" role="group" aria-label={`${locale === "vi" ? "Các set của" : "Sets for"} ${variantName}`}>
                    <div className="set-table__head" aria-hidden="true"><span>{locale === "vi" ? "LOẠI SET" : "SET TYPE"}</span><span>{locale === "vi" ? "TRƯỚC / MỤC TIÊU" : "PREV / TARGET"}</span><span>{weightHeading}</span><span>{distanceMode ? "M" : timedMode ? (locale === "vi" ? "GIÂY" : "SEC") : "REPS"}</span><span>{distanceMode ? (locale === "vi" ? "GIÂY" : "SEC") : "RIR"}</span><span /></div>
                    {exercise.sets.map((set, setIndex) => {
                      const setNumber = setIndex + 1;
                      const workingSetIndex = exercise.sets.slice(0, setIndex + 1).filter((candidate) => candidate.type !== "warmup").length - 1;
                      const prior = set.type === "warmup" ? undefined : previous[workingSetIndex];
                      const targetLabel = distanceMode
                        ? (set.targetMinReps !== undefined || set.targetMaxReps !== undefined ? `${set.targetMinReps ?? "—"}–${set.targetMaxReps ?? "—"} m` : set.targetDurationSeconds ? `${set.targetDurationSeconds}s` : "—")
                        : timedMode
                          ? (set.targetDurationSeconds ? `${set.targetDurationSeconds}s` : "—")
                        : (set.targetMinReps !== undefined || set.targetMaxReps !== undefined ? `${set.targetMinReps ?? "—"}–${set.targetMaxReps ?? "—"}` : "—");
                      const setRecord = liveRecords.find((record) => record.setId === set.id);
                      const previousLabel = prior
                        ? (distanceMode
                          ? `${prior.distanceMeters ?? "—"}m · ${prior.durationSeconds ?? "—"}s`
                          : timedMode
                            ? `${prior.weightKg ? `${prior.weightKg}kg · ` : ""}${prior.durationSeconds ?? "—"}s`
                            : `${prior.weightKg ?? "—"} × ${prior.reps ?? "—"}`)
                        : targetLabel;
                      const { suggestion } = suggestFor(exercise, set, previous);
                      const filled = { ...set, ...applySetSuggestion(set, suggestion) };
                      const canComplete = distanceMode
                        ? Boolean((filled.distanceMeters ?? 0) > 0 || (filled.durationSeconds ?? 0) > 0)
                        : timedMode
                          ? Boolean((filled.durationSeconds ?? 0) > 0)
                        : Boolean((filled.reps ?? 0) > 0);
                      const usesSuggestion = canComplete && Object.keys(applySetSuggestion(set, suggestion)).length > 0;
                      const filledLabel = distanceMode
                        ? `${filled.distanceMeters ?? "—"} m · ${filled.durationSeconds ?? "—"} s`
                        : timedMode
                          ? `${filled.weightKg ? `${filled.weightKg} kg · ` : ""}${filled.durationSeconds} s`
                          : `${filled.weightKg !== undefined ? `${filled.weightKg} kg × ` : ""}${filled.reps}`;
                      const plateGuide = plateEligible && (set.weightKg ?? 0) > 0
                        ? calculatePlateLoading(set.weightKg!, { barWeightKg })
                        : undefined;
                      const setTypeLabel = locale === "vi" ? `Loại của set ${setNumber}` : `Type for set ${setNumber}`;
                      const completeLabel = set.completedAt
                        ? (locale === "vi" ? `Bỏ hoàn tất set ${setNumber}` : `Undo set ${setNumber}`)
                        : canComplete
                          ? (usesSuggestion
                            ? (locale === "vi" ? `Hoàn tất set ${setNumber} với ${filledLabel}` : `Complete set ${setNumber} with ${filledLabel}`)
                            : (locale === "vi" ? `Hoàn tất set ${setNumber}` : `Complete set ${setNumber}`))
                          : (locale === "vi" ? `Set ${setNumber}: nhập số lần, quãng đường hoặc thời gian trước` : `Set ${setNumber}: enter reps, distance, or duration first`);
                      const numericField = (
                        label: string,
                        field: "weightKg" | "distanceMeters" | "durationSeconds" | "reps" | "rir",
                        placeholder: number | string,
                        decimal = false,
                        maximum?: number
                      ) => (
                        <input
                          disabled={Boolean(set.completedAt)}
                          aria-label={`Set ${setNumber}, ${label}`}
                          inputMode={decimal ? "decimal" : "numeric"}
                          min="0"
                          max={maximum}
                          step={field === "weightKg" ? "0.5" : "1"}
                          value={set[field] ?? ""}
                          placeholder={String(placeholder)}
                          onChange={({ target: { value } }) => patchSet(exercise.id, set.id, {
                            [field]: decimal ? nonNegativeNumber(value) : nonNegativeInteger(value, maximum)
                          })}
                        />
                      );
                      return (
                        <div className={set.completedAt ? "set-row set-row--done" : set.startedAt ? "set-row set-row--running" : "set-row"} key={set.id}>
                          <label className="set-type-field">
                            <span className="sr-only">{setTypeLabel}</span>
                            <select className={`set-type set-type--${set.type}`} aria-label={setTypeLabel} value={set.type} disabled={Boolean(set.completedAt)} onChange={(event) => patchSet(exercise.id, set.id, { type: event.target.value as SetType })}>
                              {(Object.keys(setTypeLabels) as SetType[]).map((type) => <option key={type} value={type}>{setTypeLabels[type][locale]}</option>)}
                            </select>
                          </label>
                          <span className="previous-value"><span className="sr-only">{locale === "vi" ? "Trước hoặc mục tiêu: " : "Previous or target: "}</span>{previousLabel}{set.completedAt && set.workSeconds !== undefined ? <span className="set-time" title={locale === "vi" ? "Thời gian set và nghỉ thực tế trước set" : "Set time and real rest before the set"}>{clock(set.workSeconds)}{set.restBeforeSeconds !== undefined ? ` · ${locale === "vi" ? "nghỉ" : "rest"} ${clock(set.restBeforeSeconds)}` : ""}</span> : null}{setRecord ? <span className="set-record-badge" title={recordKindsLabel(setRecord.kinds, locale)}><Trophy size={12} aria-hidden="true" />{locale === "vi" ? "Kỷ lục mới" : "New record"}<span className="sr-only">: {recordKindsLabel(setRecord.kinds, locale)}</span></span> : null}</span>
                          <div className="set-field set-field--load">
                            <span className="set-field__label">{loadFieldLabel}</span>
                            {repsOnly ? <span className="set-input-placeholder" aria-hidden="true">—</span> : numericField(loadFieldLabel, "weightKg", suggestion?.weightKg ?? 0, true)}
                            {plateGuide ? (
                              <small className="plate-hint" aria-label={locale === "vi"
                                ? `Set ${setNumber}: mỗi bên ${plateGuide.platesPerSideKg.join(" cộng ") || "không thêm bánh"}; thanh ${plateGuide.barWeightKg} kg${plateGuide.exact ? "" : `; xếp gần nhất ${plateGuide.achievedTotalKg} kg`}`
                                : `Set ${setNumber}: each side ${plateGuide.platesPerSideKg.join(" plus ") || "no plates"}; ${plateGuide.barWeightKg} kilogram bar${plateGuide.exact ? "" : `; nearest load ${plateGuide.achievedTotalKg} kilograms`}`}>
                                {locale === "vi" ? "Mỗi bên" : "Per side"}: {plateGuide.platesPerSideKg.join(" + ") || "0"} kg{plateGuide.exact ? "" : ` · ≈${plateGuide.achievedTotalKg} kg`}
                              </small>
                            ) : null}
                          </div>
                          <label className="set-field set-field--effort">
                            <span className="set-field__label">{effortFieldLabel}</span>
                            {distanceMode
                              ? numericField(effortFieldLabel, "distanceMeters", suggestion?.distanceMeters ?? "m", true)
                              : timedMode
                                ? numericField(effortFieldLabel, "durationSeconds", suggestion?.durationSeconds ?? "s")
                                : numericField(effortFieldLabel, "reps", suggestion?.reps ?? 0)}
                          </label>
                          <label className="set-field set-field--intensity">
                            <span className="set-field__label">{intensityFieldLabel}</span>
                            {distanceMode
                              ? numericField(intensityFieldLabel, "durationSeconds", suggestion?.durationSeconds ?? "s")
                              : numericField(intensityFieldLabel, "rir", set.targetRir ?? 2, false, 10)}
                          </label>
                          <div className="set-row__actions">
                            <button type="button" className="set-complete" disabled={focusedDraft?.status === "invalid" && restCorrection || (!set.completedAt && (weightDrafts.get(weightKey(set, exercise))?.status === "invalid" || !canComplete))} onClick={() => toggleComplete(exercise.id, set.id, suggestion)} aria-label={completeLabel} aria-pressed={Boolean(set.completedAt)} title={!set.completedAt && !canComplete ? (locale === "vi" ? "Nhập số lần, quãng đường hoặc thời gian trước" : "Enter reps, distance, or duration first") : undefined}><Check size={19} aria-hidden="true" /></button>
                            <button type="button" className="set-remove" disabled={Boolean(set.completedAt)} onClick={() => deleteSet(exercise.id, set.id)} aria-label={locale === "vi" ? `Xóa set ${setNumber}` : `Remove set ${setNumber}`} title={set.completedAt ? (locale === "vi" ? "Bỏ hoàn tất trước khi xóa set" : "Undo completion before removing this set") : undefined}><Trash2 size={17} /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button type="button" className="add-set-button" onClick={() => save(addSet(activeSession, exercise.id))}><Plus size={17} />{locale === "vi" ? "Thêm set" : "Add set"}</button>
                  <WorkoutNote label={locale === "vi" ? "Ghi chú bài tập" : "Exercise note"}
                    rows={2} value={exercise.note} placeholder={locale === "vi" ? "Ví dụ: chỉnh ghế nấc 4…" : "Example: seat at notch 4…"}
                    onSave={(note) => patchExerciseNote(exercise.id, note)} />
                </div>
              ) : null}
            </Card>
          );
        })}
        <Card className="session-note-card">
          <WorkoutNote key={activeSession.id} label={locale === "vi" ? "Ghi chú buổi tập" : "Session notes"}
            rows={3} value={activeSession.notes} placeholder={locale === "vi" ? "Cảm nhận, năng lượng hoặc điều cần nhớ…" : "Energy, how you felt, or anything to remember…"}
            onSave={patchSessionNotes} />
        </Card>
      </main>

      <Modal open={Boolean(exercisePicker)} title={exercisePicker?.mode === "add" ? (locale === "vi" ? "Thêm bài tập" : "Add exercise") : (locale === "vi" ? "Đổi máy / dụng cụ" : "Switch equipment")} onClose={closeExercisePicker}>
        {exercisePicker ? (
          <div className="live-exercise-picker">
            <p>{exercisePicker.mode === "replace"
              ? (locale === "vi" ? "Lịch sử được tách riêng theo từng biến thể. Set đã hoàn tất luôn được giữ nguyên." : "History stays separate for every variation. Completed sets are always preserved.")
              : (locale === "vi" ? "Chọn đúng máy hoặc dụng cụ bạn sẽ dùng để lịch sử và kỷ lục không bị trộn." : "Choose the exact equipment you will use so history and records never get mixed.")}</p>
            {exercisePicker.mode === "add" ? (
              <label className="live-exercise-search">
                <span className="sr-only">{locale === "vi" ? "Tìm bài tập" : "Search exercises"}</span>
                <Search size={18} aria-hidden="true" />
                <input autoFocus type="search" value={exerciseQuery} onChange={(event) => setExerciseQuery(event.target.value)} placeholder={locale === "vi" ? "Tìm theo tên bài…" : "Search by movement…"} />
              </label>
            ) : null}
            <div className="live-exercise-picker__results">
              {(exercisePicker.mode === "replace" && pickerExercise
                ? listMovements().filter((movement) => movement.id === pickerExercise.movementId)
                : filteredMovements).map((movement) => {
                  const variants = rankVariantsForEquipment(movement.id, availableEquipment);
                  return (
                    <section className="live-movement-choice" key={movement.id} aria-labelledby={`live-movement-${movement.id}`}>
                      <header><h3 id={`live-movement-${movement.id}`}>{localize(movement.name, locale)}</h3><small>{variants.length} {locale === "vi" ? "lựa chọn" : "options"}</small></header>
                      {variants.map((variant) => {
                        const ready = variant.equipment.every((item) => availableEquipment.includes(item));
                        const active = pickerExercise?.variantId === variant.id;
                        return (
                          <button type="button" key={variant.id} className={active ? "variant-choice variant-choice--active" : "variant-choice"} aria-pressed={exercisePicker.mode === "replace" ? active : undefined} onClick={() => chooseVariant(variant)}>
                            <span className="variant-choice__icon"><Dumbbell size={19} /></span>
                            <span><strong>{localize(variant.name, locale)}</strong><small>{variant.equipment.map((item) => EQUIPMENT_OPTIONS.find((entry) => entry.id === item)?.name[locale]).filter(Boolean).join(" + ")}</small></span>
                            <em>{ready ? <><Check size={14} />{locale === "vi" ? "Có sẵn" : "Ready"}</> : (locale === "vi" ? "Ngoài địa điểm" : "Other equipment")}</em>
                          </button>
                        );
                      })}
                    </section>
                  );
                })}
              {exercisePicker.mode === "add" && filteredMovements.length === 0 ? <p className="live-exercise-picker__empty">{locale === "vi" ? "Không tìm thấy bài phù hợp." : "No matching exercise found."}</p> : null}
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal open={Boolean(guideVariant)} title={guideVariant ? localize(guideVariant.name, locale) : ""} onClose={() => setGuideVariant(undefined)}>
        {guideVariant ? <div className="quick-guide"><ExerciseAnimation key={guideVariant.id} variantId={guideVariant.id} exerciseName={localize(guideVariant.name, locale)} animation={getExerciseAnimation(guideVariant.id)} primaryMuscles={getMovement(guideVariant.movementId)?.primaryMuscles ?? []} secondaryMuscles={getMovement(guideVariant.movementId)?.secondaryMuscles ?? []} locale={locale} compact />{guideVariant.videoGuides[0] ? <ExerciseVideoPlayer guide={guideVariant.videoGuides[0]} locale={locale} compact /> : null}<ol>{guideVariant.instructions.map((instruction, index) => <li key={index}><span>{index + 1}</span><p>{localize(instruction, locale)}</p></li>)}</ol><div className="cue-box"><h4>{locale === "vi" ? "Cue chính" : "Key cue"}</h4>{guideVariant.cues.map((cue, index) => <p key={index}>{localize(cue, locale)}</p>)}</div><div className="safety-box"><h4>{locale === "vi" ? "An toàn" : "Safety"}</h4>{guideVariant.safety.map((item, index) => <p key={index}>{localize(item, locale)}</p>)}</div></div> : null}
      </Modal>
    </div>
  );
}
