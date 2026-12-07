import { CUSTOM_MOVEMENT_ID_PREFIX, CUSTOM_VARIANT_ID_PREFIX, type PersonalDataSnapshot } from "@gym/contracts";
import { assertFiniteRecord, gymDb, type GymDatabase } from "./index";

/** Add-only transaction: a failed/custom-ID collision cannot partially import or overwrite a record. */
export async function addRoutinePlan(plan: Pick<PersonalDataSnapshot, "routines" | "customMovements" | "customVariants">, db: GymDatabase = gymDb): Promise<void> {
  assertFiniteRecord(plan);
  if (plan.customMovements.some((movement) => !movement.id.startsWith(CUSTOM_MOVEMENT_ID_PREFIX)) || plan.customVariants.some((variant) => !variant.id.startsWith(CUSTOM_VARIANT_ID_PREFIX))) throw new Error("Invalid custom exercise IDs");
  await db.transaction("rw", db.routines, db.customMovements, db.customVariants, async () => {
    await db.customMovements.bulkAdd(plan.customMovements);
    await db.customVariants.bulkAdd(plan.customVariants);
    await db.routines.bulkAdd(plan.routines);
  });
}
