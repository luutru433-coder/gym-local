import type { WorkoutSession } from "@gym/contracts";
import { listBodyMetrics, listSessions } from "@gym/storage";
import { deleteBodyMetric, deleteFinishedSession, updateFinishedSession, WorkoutHistoryConflictError } from "@gym/storage/history";
import { useGymStore } from "../../store/useGymStore";

/** History corrections live with the Progress page so they stay out of the entry chunk. */
export async function removeBodyMetric(id: string): Promise<void> {
  await deleteBodyMetric(id);
  useGymStore.setState({ bodyMetrics: await listBodyMetrics() });
}

export async function updatePastSession(session: WorkoutSession, base: WorkoutSession): Promise<void> {
  try {
    await updateFinishedSession(session, base);
  } catch (error) {
    if (error instanceof WorkoutHistoryConflictError) {
      const current = error.current;
      useGymStore.setState((state) => ({
        sessions: current
          ? state.sessions
            .map((item) => item.id === current.id ? current : item)
            .sort((left, right) => right.startedAt.localeCompare(left.startedAt))
          : state.sessions.filter((item) => item.id !== session.id)
      }));
    }
    throw error;
  }
  useGymStore.setState({ sessions: await listSessions() });
}

export async function removePastSession(id: string): Promise<void> {
  await deleteFinishedSession(id);
  useGymStore.setState({ sessions: await listSessions() });
}
