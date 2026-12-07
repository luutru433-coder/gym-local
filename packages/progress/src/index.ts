import type { BodyMetric, MuscleGroup, SessionExercise, SetLog, WorkoutSession } from "@gym/contracts";
import { getMovement, getTrackingProfile, trackingProfileForLoadMode } from "@gym/catalog";
export { trainingConsistency, trainingYearCalendar } from "./activity";

export interface VariantHistoryEntry {
  sessionId: string;
  date: string;
  weightKg?: number;
  reps?: number;
  durationSeconds?: number;
  distanceMeters?: number;
  e1rm?: number;
  loadEntryMode: SessionExercise["loadEntryModeSnapshot"];
}

export interface SessionVolumeMetrics {
  externalLoadVolumeKg: number;
  contributingSets: number;
  excludedSets: number;
}

export interface WorkoutCalendarDay {
  date: string;
  sessions: number;
  completedWorkingSets: number;
  externalLoadVolumeKg: number;
  durationMinutes: number;
}

export interface VariantTrendPoint {
  sessionId: string;
  date: string;
  variantId: string;
  bestLoadKg?: number;
  minAssistanceKg?: number;
  bestReps?: number;
  bestDurationSeconds?: number;
  bestDistanceMeters?: number;
  bestE1rmKg?: number;
  externalLoadVolumeKg: number;
  completedWorkingSets: number;
  totalReps: number;
  isLoadPr: boolean;
  isE1rmPr: boolean;
  isAssistancePr: boolean;
}

export interface VariantVolumeSummary {
  variantId: string;
  movementId: string;
  completedWorkingSets: number;
  externalLoadVolumeKg: number;
}

export type VolumeExclusionReason =
  | "incomplete"
  | "warmup"
  | "non_repetition_effort"
  | "unsupported_load_semantics"
  | "missing_load_or_reps";

export interface SetPerformanceMetrics {
  externalLoadVolumeKg?: number;
  e1rmKg?: number;
  assistanceKg?: number;
  exclusionReason?: VolumeExclusionReason;
}

export function estimatedOneRepMax(weightKg: number, reps: number): number | undefined {
  if (weightKg <= 0 || reps < 1 || reps > 10) return undefined;
  return Math.round((weightKg * (1 + reps / 30)) * 10) / 10;
}

function completedWorkingSets(exercise: SessionExercise): SetLog[] {
  return exercise.sets.filter((set) => set.completedAt && set.type !== "warmup");
}

function orderedFinishedSessions(sessions: WorkoutSession[]): WorkoutSession[] {
  return [...sessions]
    .filter((session) => Boolean(session.finishedAt))
    .sort((a, b) => new Date(b.finishedAt!).getTime() - new Date(a.finishedAt!).getTime());
}

function trackingProfile(exercise: SessionExercise) {
  return exercise.trackingProfileSnapshot
    ?? getTrackingProfile(exercise.variantId)
    ?? trackingProfileForLoadMode(exercise.variantId, exercise.loadEntryModeSnapshot);
}

export function setPerformanceMetrics(exercise: SessionExercise, set: SetLog): SetPerformanceMetrics {
  if (!set.completedAt) return { exclusionReason: "incomplete" };
  if (set.type === "warmup") return { exclusionReason: "warmup" };
  const profile = trackingProfile(exercise);
  const e1rmKg = profile.e1rmMetric === "entered_load" && set.weightKg && set.reps
    ? estimatedOneRepMax(set.weightKg, set.reps)
    : undefined;
  if (profile.loadEntryMode === "assisted") {
    return { assistanceKg: set.weightKg, e1rmKg, exclusionReason: "unsupported_load_semantics" };
  }
  if (profile.effortKind !== "reps") return { e1rmKg, exclusionReason: "non_repetition_effort" };
  if (profile.volumeMetric === "none") return { e1rmKg, exclusionReason: "unsupported_load_semantics" };
  if (!set.weightKg || !set.reps) return { e1rmKg, exclusionReason: "missing_load_or_reps" };
  return {
    externalLoadVolumeKg: Math.round(set.weightKg * set.reps * (profile.volumeMultiplier ?? 1) * 10) / 10,
    e1rmKg
  };
}

function historyEntries(session: WorkoutSession, exercise: SessionExercise): VariantHistoryEntry[] {
  const profile = trackingProfile(exercise);
  return completedWorkingSets(exercise).map((set) => ({
    sessionId: session.id,
    date: session.finishedAt!,
    weightKg: set.weightKg,
    reps: set.reps,
    durationSeconds: set.durationSeconds,
    distanceMeters: set.distanceMeters,
    e1rm: setPerformanceMetrics(exercise, set).e1rmKg,
    loadEntryMode: profile.loadEntryMode
  }));
}

export function variantHistory(sessions: WorkoutSession[], variantId: string): VariantHistoryEntry[] {
  return orderedFinishedSessions(sessions).flatMap((session) => session.exercises
    .filter((exercise) => exercise.variantId === variantId)
    .flatMap((exercise) => historyEntries(session, exercise)));
}

export function latestVariantHistory(sessions: WorkoutSession[], variantId: string): VariantHistoryEntry[] {
  for (const session of orderedFinishedSessions(sessions)) {
    const exercise = [...session.exercises]
      .reverse()
      .find((item) => item.variantId === variantId && completedWorkingSets(item).length > 0);
    if (exercise) return historyEntries(session, exercise);
  }
  return [];
}

export function personalRecord(sessions: WorkoutSession[], variantId: string) {
  const history = variantHistory(sessions, variantId);
  const assisted = history.some((entry) => entry.loadEntryMode === "assisted");
  const assistanceValues = assisted
    ? history.map((entry) => entry.weightKg).filter((value): value is number => value !== undefined && value >= 0)
    : [];
  const best = history.reduce<{ maxWeightKg: number; maxE1rm: number }>((record, entry) => ({
    maxWeightKg: assisted ? 0 : Math.max(record.maxWeightKg, entry.weightKg ?? 0),
    maxE1rm: Math.max(record.maxE1rm, entry.e1rm ?? 0)
  }), { maxWeightKg: 0, maxE1rm: 0 });
  return {
    ...best,
    minAssistanceKg: assistanceValues.length ? Math.min(...assistanceValues) : undefined
  };
}

export type SessionRecordKind = "e1rm" | "load" | "assistance";

export interface SessionRecordSet {
  exerciseId: string;
  setId: string;
  variantId: string;
  kinds: SessionRecordKind[];
  weightKg?: number;
  reps?: number;
  e1rmKg?: number;
}

/**
 * Completed working sets of `session` that beat the exact-variant record held by
 * the other finished sessions. A variant with no earlier history has no record to beat.
 */
export function sessionRecordSets(sessions: WorkoutSession[], session: WorkoutSession): SessionRecordSet[] {
  const earlier = sessions.filter((candidate) => candidate.id !== session.id);
  const bests = new Map<string, { e1rm: number; load: number; assistance?: number } | undefined>();
  const records: SessionRecordSet[] = [];

  // Judge sets in the order they were logged, so a later set never takes a badge from an earlier one.
  const logged = session.exercises
    .flatMap((exercise) => completedWorkingSets(exercise).map((set) => ({ exercise, set })))
    .sort((left, right) => left.set.completedAt!.localeCompare(right.set.completedAt!));

  logged.forEach(({ exercise, set }) => {
    if (!bests.has(exercise.variantId)) {
      const record = variantHistory(earlier, exercise.variantId).length > 0
        ? personalRecord(earlier, exercise.variantId)
        : undefined;
      bests.set(exercise.variantId, record
        ? { e1rm: record.maxE1rm, load: record.maxWeightKg, assistance: record.minAssistanceKg }
        : undefined);
    }
    const best = bests.get(exercise.variantId);
    if (!best) return;
    const kinds: SessionRecordKind[] = [];
    const e1rmKg = setPerformanceMetrics(exercise, set).e1rmKg;
    if (trackingProfile(exercise).loadEntryMode === "assisted") {
      if (best.assistance !== undefined && set.weightKg !== undefined && set.weightKg >= 0 && set.weightKg < best.assistance) {
        kinds.push("assistance");
        best.assistance = set.weightKg;
      }
    } else {
      if (best.e1rm > 0 && e1rmKg !== undefined && e1rmKg > best.e1rm) {
        kinds.push("e1rm");
        best.e1rm = e1rmKg;
      }
      // No reps check: carries and holds log a load without reps, as on the Progress page.
      if (best.load > 0 && (set.weightKg ?? 0) > best.load) {
        kinds.push("load");
        best.load = set.weightKg!;
      }
    }
    if (kinds.length) {
      records.push({ exerciseId: exercise.id, setId: set.id, variantId: exercise.variantId, kinds, weightKg: set.weightKg, reps: set.reps, e1rmKg });
    }
  });

  return records;
}

export function sessionVolumeMetrics(session: WorkoutSession): SessionVolumeMetrics {
  let externalLoadVolumeKg = 0;
  let contributingSets = 0;
  let excludedSets = 0;

  session.exercises.forEach((exercise) => {
    completedWorkingSets(exercise).forEach((set) => {
      const metrics = setPerformanceMetrics(exercise, set);
      if (metrics.externalLoadVolumeKg === undefined) {
        excludedSets += 1;
        return;
      }
      externalLoadVolumeKg += metrics.externalLoadVolumeKg;
      contributingSets += 1;
    });
  });

  return {
    externalLoadVolumeKg: Math.round(externalLoadVolumeKg * 10) / 10,
    contributingSets,
    excludedSets
  };
}

export function sessionExternalVolume(session: WorkoutSession): number {
  return sessionVolumeMetrics(session).externalLoadVolumeKg;
}

export function weeklyMuscleSets(sessions: WorkoutSession[], weekStart: Date): Partial<Record<MuscleGroup, number>> {
  const end = new Date(weekStart);
  end.setDate(end.getDate() + 7);
  const result: Partial<Record<MuscleGroup, number>> = {};
  sessions.filter((session) => {
    if (!session.finishedAt) return false;
    const date = new Date(session.finishedAt);
    return date >= weekStart && date < end;
  }).forEach((session) => {
    session.exercises.forEach((exercise) => {
      const movement = getMovement(exercise.movementId);
      if (!movement) return;
      const workingSets = exercise.sets.filter((set) => set.completedAt && set.type !== "warmup").length;
      movement.primaryMuscles.forEach((muscle) => {
        result[muscle] = (result[muscle] ?? 0) + workingSets;
      });
    });
  });
  return result;
}

function localDateKey(value: string): string {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function workoutCalendar(sessions: WorkoutSession[]): WorkoutCalendarDay[] {
  const days = new Map<string, WorkoutCalendarDay>();
  orderedFinishedSessions(sessions).forEach((session) => {
    const date = localDateKey(session.finishedAt!);
    const existing = days.get(date) ?? {
      date,
      sessions: 0,
      completedWorkingSets: 0,
      externalLoadVolumeKg: 0,
      durationMinutes: 0
    };
    existing.sessions += 1;
    existing.completedWorkingSets += session.exercises.reduce(
      (sum, exercise) => sum + completedWorkingSets(exercise).length,
      0
    );
    existing.externalLoadVolumeKg += sessionExternalVolume(session);
    existing.durationMinutes += Math.max(0, Math.round(
      (new Date(session.finishedAt!).getTime() - new Date(session.startedAt).getTime()) / 60_000
    ));
    days.set(date, existing);
  });
  return [...days.values()]
    .map((day) => ({ ...day, externalLoadVolumeKg: Math.round(day.externalLoadVolumeKg * 10) / 10 }))
    .sort((left, right) => left.date.localeCompare(right.date));
}

export function exactVariantTrend(sessions: WorkoutSession[], variantId: string): VariantTrendPoint[] {
  let recordLoad = 0;
  let recordE1rm = 0;
  let recordAssistance = Number.POSITIVE_INFINITY;
  return orderedFinishedSessions(sessions)
    .reverse()
    .flatMap((session) => {
      const exercises = session.exercises.filter((exercise) => exercise.variantId === variantId);
      if (!exercises.length) return [];
      const sets = exercises.flatMap(completedWorkingSets);
      if (!sets.length) return [];
      const profile = trackingProfile(exercises[0]);
      const loadValues = sets.map((set) => set.weightKg).filter((value): value is number => value !== undefined);
      const e1rmValues = exercises.flatMap((exercise) => completedWorkingSets(exercise)
        .map((set) => setPerformanceMetrics(exercise, set).e1rmKg)
        .filter((value): value is number => value !== undefined));
      const bestLoadKg = profile.loadEntryMode === "assisted" || !loadValues.length ? undefined : Math.max(...loadValues);
      const minAssistanceKg = profile.loadEntryMode === "assisted" && loadValues.length ? Math.min(...loadValues) : undefined;
      const bestE1rmKg = e1rmValues.length ? Math.max(...e1rmValues) : undefined;
      const externalLoadVolumeKg = exercises.reduce((sum, exercise) => sum + completedWorkingSets(exercise)
        .reduce((setSum, set) => setSum + (setPerformanceMetrics(exercise, set).externalLoadVolumeKg ?? 0), 0), 0);
      const isLoadPr = bestLoadKg !== undefined && bestLoadKg > recordLoad;
      const isE1rmPr = bestE1rmKg !== undefined && bestE1rmKg > recordE1rm;
      const isAssistancePr = minAssistanceKg !== undefined && minAssistanceKg < recordAssistance;
      if (bestLoadKg !== undefined) recordLoad = Math.max(recordLoad, bestLoadKg);
      if (bestE1rmKg !== undefined) recordE1rm = Math.max(recordE1rm, bestE1rmKg);
      if (minAssistanceKg !== undefined) recordAssistance = Math.min(recordAssistance, minAssistanceKg);
      return [{
        sessionId: session.id,
        date: session.finishedAt!,
        variantId,
        bestLoadKg,
        minAssistanceKg,
        bestReps: Math.max(0, ...sets.map((set) => set.reps ?? 0)) || undefined,
        bestDurationSeconds: Math.max(0, ...sets.map((set) => set.durationSeconds ?? 0)) || undefined,
        bestDistanceMeters: Math.max(0, ...sets.map((set) => set.distanceMeters ?? 0)) || undefined,
        bestE1rmKg,
        externalLoadVolumeKg: Math.round(externalLoadVolumeKg * 10) / 10,
        completedWorkingSets: sets.length,
        totalReps: sets.reduce((sum, set) => sum + (set.reps ?? 0), 0),
        isLoadPr,
        isE1rmPr,
        isAssistancePr
      }];
    });
}

export function variantVolumeSummary(sessions: WorkoutSession[]): VariantVolumeSummary[] {
  const summaries = new Map<string, VariantVolumeSummary>();
  orderedFinishedSessions(sessions).forEach((session) => {
    session.exercises.forEach((exercise) => {
      const existing = summaries.get(exercise.variantId) ?? {
        variantId: exercise.variantId,
        movementId: exercise.movementId,
        completedWorkingSets: 0,
        externalLoadVolumeKg: 0
      };
      completedWorkingSets(exercise).forEach((set) => {
        existing.completedWorkingSets += 1;
        existing.externalLoadVolumeKg += setPerformanceMetrics(exercise, set).externalLoadVolumeKg ?? 0;
      });
      summaries.set(exercise.variantId, existing);
    });
  });
  return [...summaries.values()]
    .map((summary) => ({ ...summary, externalLoadVolumeKg: Math.round(summary.externalLoadVolumeKg * 10) / 10 }))
    .sort((left, right) => right.externalLoadVolumeKg - left.externalLoadVolumeKg
      || right.completedWorkingSets - left.completedWorkingSets
      || left.variantId.localeCompare(right.variantId));
}

export interface WeeklyTrainingSummary {
  /** Local Monday of the week, as YYYY-MM-DD. */
  weekStart: string;
  sessions: number;
  completedWorkingSets: number;
  externalLoadVolumeKg: number;
  durationMinutes: number;
  muscleSets: Partial<Record<MuscleGroup, number>>;
}

function localWeekStart(value: Date): Date {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() || 7) - 1));
  return date;
}

/** One entry per local Monday-based week, oldest first, ending with the week containing `now`. Empty weeks are kept. */
export function weeklyTrainingSummary(sessions: WorkoutSession[], weeks: number, now: Date = new Date()): WeeklyTrainingSummary[] {
  const count = Math.max(1, Math.floor(weeks));
  const currentWeek = localWeekStart(now);
  const byWeek = new Map<string, WeeklyTrainingSummary>();
  const result: WeeklyTrainingSummary[] = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    const start = new Date(currentWeek);
    start.setDate(start.getDate() - index * 7);
    const summary: WeeklyTrainingSummary = {
      weekStart: localDateKey(start.toISOString()),
      sessions: 0,
      completedWorkingSets: 0,
      externalLoadVolumeKg: 0,
      durationMinutes: 0,
      muscleSets: {}
    };
    byWeek.set(summary.weekStart, summary);
    result.push(summary);
  }
  orderedFinishedSessions(sessions).forEach((session) => {
    const finished = new Date(session.finishedAt!);
    const summary = byWeek.get(localDateKey(localWeekStart(finished).toISOString()));
    if (!summary) return;
    summary.sessions += 1;
    summary.externalLoadVolumeKg += sessionExternalVolume(session);
    summary.durationMinutes += Math.max(0, Math.round((finished.getTime() - new Date(session.startedAt).getTime()) / 60_000));
    session.exercises.forEach((exercise) => {
      const workingSets = completedWorkingSets(exercise).length;
      summary.completedWorkingSets += workingSets;
      if (!workingSets) return;
      getMovement(exercise.movementId)?.primaryMuscles.forEach((muscle) => {
        summary.muscleSets[muscle] = (summary.muscleSets[muscle] ?? 0) + workingSets;
      });
    });
  });
  return result.map((summary) => ({ ...summary, externalLoadVolumeKg: Math.round(summary.externalLoadVolumeKg * 10) / 10 }));
}

export type BodyMetricKey = keyof Pick<BodyMetric, "weightKg" | "waistCm" | "chestCm" | "hipsCm" | "armCm" | "thighCm">;

export interface BodyMetricPoint {
  date: string;
  value: number;
}

/** Entries that recorded the given measurement, oldest first. */
export function bodyMetricSeries(metrics: BodyMetric[], key: BodyMetricKey): BodyMetricPoint[] {
  return metrics
    .flatMap((entry) => {
      const value = entry[key];
      return value !== undefined && value > 0 ? [{ date: entry.date, value }] : [];
    })
    .sort((left, right) => left.date.localeCompare(right.date));
}

export type MuscleRecoveryStatus = "fatigued" | "recovering" | "ready";

export interface MuscleRecovery {
  muscle: MuscleGroup;
  status: MuscleRecoveryStatus;
  /** 0-100; 100 means the estimated recovery window has fully elapsed. */
  recoveryPercent: number;
  hoursUntilReady: number;
  lastTrainedAt?: string;
  /** Working sets this local Monday week where the muscle is a primary mover (same count as `weeklyMuscleSets`). */
  weeklySets: number;
}

export const RECOVERY_MUSCLES: MuscleGroup[] = ["chest", "back", "shoulders", "biceps", "triceps", "forearms", "core", "quadriceps", "hamstrings", "glutes", "calves"];

const RECOVERY_BASE_HOURS = 36;
const RECOVERY_HOURS_PER_SET = 4;
const RECOVERY_MAX_HOURS = 96;
const SECONDARY_SET_WEIGHT = 0.5;

/**
 * Estimated recovery per muscle from finished sessions. Each session gives a muscle a window of
 * 36 h + 4 h per effective working set (primary 1, secondary or full-body 0.5), capped at 96 h;
 * the least-recovered session sets the status and the latest deadline sets the hours left. Under half the window is "fatigued", under the full window "recovering".
 */
export function muscleRecoveryMap(sessions: WorkoutSession[], now: Date = new Date()): MuscleRecovery[] {
  const weekly = weeklyMuscleSets(sessions, localWeekStart(now));
  const state = new Map<MuscleGroup, { percent: number; hoursLeft: number; lastTrainedAt?: string }>();
  sessions.forEach((session) => {
    if (!session.finishedAt) return;
    const elapsedHours = (now.getTime() - new Date(session.finishedAt).getTime()) / 3_600_000;
    if (!(elapsedHours >= 0)) return;
    const load = new Map<MuscleGroup, number>();
    const add = (muscle: MuscleGroup, sets: number) => {
      if (muscle === "full_body") RECOVERY_MUSCLES.forEach((item) => load.set(item, (load.get(item) ?? 0) + sets * SECONDARY_SET_WEIGHT));
      else load.set(muscle, (load.get(muscle) ?? 0) + sets);
    };
    session.exercises.forEach((exercise) => {
      const movement = getMovement(exercise.movementId);
      const workingSets = exercise.sets.filter((set) => set.completedAt && set.type !== "warmup").length;
      if (!movement || !workingSets) return;
      movement.primaryMuscles.forEach((muscle) => add(muscle, workingSets));
      movement.secondaryMuscles.filter((muscle) => !movement.primaryMuscles.includes(muscle)).forEach((muscle) => add(muscle, workingSets * SECONDARY_SET_WEIGHT));
    });
    load.forEach((sets, muscle) => {
      const windowHours = Math.min(RECOVERY_MAX_HOURS, RECOVERY_BASE_HOURS + RECOVERY_HOURS_PER_SET * sets);
      const percent = Math.min(1, elapsedHours / windowHours);
      const current = state.get(muscle);
      const lastTrainedAt = !current?.lastTrainedAt || session.finishedAt! > current.lastTrainedAt ? session.finishedAt : current.lastTrainedAt;
      state.set(muscle, {
        percent: Math.min(percent, current?.percent ?? 1),
        hoursLeft: Math.max(0, windowHours - elapsedHours, current?.hoursLeft ?? 0),
        lastTrainedAt
      });
    });
  });
  return RECOVERY_MUSCLES.map((muscle) => {
    const item = state.get(muscle);
    const percent = item?.percent ?? 1;
    return {
      muscle,
      status: percent >= 1 ? "ready" : percent < 0.5 ? "fatigued" : "recovering",
      recoveryPercent: Math.floor(percent * 100),
      hoursUntilReady: Math.ceil(item?.hoursLeft ?? 0),
      lastTrainedAt: item?.lastTrainedAt,
      weeklySets: weekly[muscle] ?? 0
    };
  });
}

export * from "./weight-trend";
