import type { WorkoutSession } from "@gym/contracts";
import { workoutCalendar, type WorkoutCalendarDay } from "./index";

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function monday(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() || 7) - 1), 12);
}

function previousWeek(key: string): string {
  const date = new Date(`${key}T12:00:00`);
  date.setDate(date.getDate() - 7);
  return dateKey(date);
}

/** Rest days do not break a weekly streak; an unfinished current week is given time to finish. */
export function trainingConsistency(sessions: WorkoutSession[], daysPerWeek: number, now = new Date()) {
  const target = Math.min(7, Math.max(1, Math.trunc(daysPerWeek) || 1));
  const weeks = new Map<string, Set<string>>();
  for (const session of sessions) {
    if (!session.finishedAt) continue;
    const date = new Date(session.finishedAt);
    if (!Number.isFinite(date.getTime()) || date > now) continue;
    const week = dateKey(monday(date));
    const days = weeks.get(week) ?? new Set<string>();
    days.add(dateKey(date));
    weeks.set(week, days);
  }
  const qualified = new Set([...weeks].filter(([, days]) => days.size >= target).map(([key]) => key));
  let bestWeeks = 0;
  let run = 0;
  let previous: string | undefined;
  for (const week of [...qualified].sort()) {
    run = previous === previousWeek(week) ? run + 1 : 1;
    bestWeeks = Math.max(bestWeeks, run);
    previous = week;
  }
  const thisWeek = dateKey(monday(now));
  let cursor = qualified.has(thisWeek) ? thisWeek : previousWeek(thisWeek);
  let currentWeeks = 0;
  while (qualified.has(cursor)) { currentWeeks += 1; cursor = previousWeek(cursor); }
  return { target, currentWeeks, bestWeeks, trainedDaysThisWeek: weeks.get(thisWeek)?.size ?? 0 };
}

export function trainingYearCalendar(sessions: WorkoutSession[], year: number, now = new Date()): WorkoutCalendarDay[] {
  if (!Number.isInteger(year) || year < 1000 || year > 9999) throw new Error("Invalid calendar year");
  const days = new Map(workoutCalendar(sessions.filter((session) => session.finishedAt && new Date(session.finishedAt) <= now)).map((day) => [day.date, day]));
  const result: WorkoutCalendarDay[] = [];
  for (let date = new Date(year, 0, 1, 12); date.getFullYear() === year; date = new Date(year, date.getMonth(), date.getDate() + 1, 12)) {
    const key = dateKey(date);
    result.push(days.get(key) ?? { date: key, sessions: 0, completedWorkingSets: 0, externalLoadVolumeKg: 0, durationMinutes: 0 });
  }
  return result;
}
