import type { SetLog, WorkoutSession } from "@gym/contracts";

function sameValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
  const a = left as Record<string, unknown>;
  const b = right as Record<string, unknown>;
  return [...Object.keys(a), ...Object.keys(b)].every((key) => sameValue(a[key], b[key]));
}

export function sameWorkoutSnapshot(left: WorkoutSession | undefined, right: WorkoutSession): boolean {
  return sameValue(left, right);
}

function mergeFields<T extends object>(base: T | undefined, edited: T, latest: T): T {
  const result = { ...latest };
  for (const key of new Set([...Object.keys(base ?? {}), ...Object.keys(edited)] as (keyof T)[])) {
    if (sameValue(edited[key], base?.[key])) continue;
    if (edited[key] === undefined && !(key in edited)) delete result[key];
    else result[key] = edited[key];
  }
  return result;
}

function mergeRows<T extends { id: string }>(
  base: T[] | undefined, edited: T[], latest: T[],
  merge: (base: T | undefined, edited: T, latest: T) => T
): T[] {
  const startingRows = new Map(base?.map((row) => [row.id, row]));
  const editedRows = new Map(edited.map((row) => [row.id, row]));
  const rows = new Map<string, T>();
  for (const row of latest) {
    const before = startingRows.get(row.id);
    const next = editedRows.get(row.id);
    if (next) rows.set(row.id, merge(before, next, row));
    else if (!before || !sameValue(before, row)) rows.set(row.id, row);
  }
  for (const row of edited) {
    if (!rows.has(row.id) && !sameValue(startingRows.get(row.id), row)) rows.set(row.id, row);
  }

  const commonOrder = base?.filter((row) => editedRows.has(row.id)).map((row) => row.id);
  const reordered = commonOrder && !sameValue(commonOrder, edited.filter((row) => startingRows.has(row.id)).map((row) => row.id));
  const order = (reordered ? edited : latest).map((row) => row.id).filter((id) => rows.has(id));
  const other = reordered ? latest : edited;
  const included = new Set(order);
  for (let i = 0; i < other.length; i++) {
    const { id } = other[i];
    if (!rows.has(id) || included.has(id)) continue;
    const next = other.slice(i + 1).find((row) => included.has(row.id));
    order.splice(next ? order.indexOf(next.id) : order.length, 0, id);
    included.add(id);
  }
  return order.map((id) => rows.get(id)!);
}

function mergeSet(base: SetLog | undefined, edited: SetLog, latest: SetLog): SetLog {
  // Concurrent completions have timestamps; never replace a newer completion with an older one or a stale reopen.
  if (edited.completedAt !== base?.completedAt && latest.completedAt !== base?.completedAt
    && latest.completedAt && (!edited.completedAt || latest.completedAt > edited.completedAt)) return latest;
  return mergeFields(base, edited, latest);
}

/** Replays only the changes the user made against the most recent snapshot. */
export function mergeWorkoutSession(base: WorkoutSession | undefined, edited: WorkoutSession, latest: WorkoutSession): WorkoutSession {
  const { exercises: before, ...beforeSession } = base ?? { exercises: undefined };
  const { exercises: editedExercises, ...editedSession } = edited;
  const { exercises: latestExercises, ...latestSession } = latest;
  const session = mergeFields(base ? beforeSession as Omit<WorkoutSession, "exercises"> : undefined, editedSession, latestSession);
  const exercises = mergeRows(before, editedExercises, latestExercises, (baseExercise, editedExercise, latestExercise) => {
    const { sets: beforeSets, ...beforeFields } = baseExercise ?? { sets: undefined };
    const { sets: editedSets, ...editedFields } = editedExercise;
    const { sets: latestSets, ...latestFields } = latestExercise;
    const fields = mergeFields(baseExercise ? beforeFields as Omit<typeof latestExercise, "sets"> : undefined, editedFields, latestFields);
    const sets = mergeRows(beforeSets, editedSets, latestSets, mergeSet);
    return { ...fields, sets: sets.length || base?.finishedAt ? sets : latestSets.slice(0, 1) };
  });
  return { ...session, exercises };
}
