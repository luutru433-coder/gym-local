import { TECHNIQUE_GROUPS } from "./index";

/** Every record at once, for content checks; the app loads one group at a time through `loadExerciseTechnique`. */
export async function loadAllExerciseTechniques() {
  return (await Promise.all([...new Set(Object.values(TECHNIQUE_GROUPS))].map((group) => group()))).flat();
}
