import { copyRoutinePlan, type RoutinePlan } from "@gym/backup";
import { setCustomExercises } from "@gym/catalog";
import { addRoutinePlan } from "@gym/storage/routine-import";
import { useGymStore } from "../../store/useGymStore";

export async function importRoutinePlan(plan: RoutinePlan): Promise<void> {
  const copies = copyRoutinePlan(plan, useGymStore.getState().customMovements);
  await addRoutinePlan(copies);
  const current = useGymStore.getState();
  const customMovements = [...current.customMovements, ...copies.customMovements];
  const customVariants = [...current.customVariants, ...copies.customVariants];
  setCustomExercises(customMovements, customVariants);
  useGymStore.setState({ routines: [...copies.routines, ...current.routines], customMovements, customVariants });
}
