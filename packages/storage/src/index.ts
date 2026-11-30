import Dexie, { liveQuery, type EntityTable } from "dexie";
import {
  APP_VERSIONS,
  FOOD_GROUP_IDS,
  type AppSettings,
  type BodyMetric,
  type ExerciseVariant,
  type FoodPreference,
  type FoodItem,
  type MealEntry,
  type Movement,
  type NutritionPackRecord,
  type PantryItem,
  type PersonalDataSnapshot,
  type Profile,
  type Program,
  type Recipe,
  type RecoveryPoint,
  type Routine,
  type SavedMealPlan,
  type WaterEntry,
  type WorkoutSession
} from "@gym/contracts";
import { mergeWorkoutSession } from "./workout-merge";

export * from "./nutrition-pack-client";
export { nutritionPackMemberIds } from "./nutrition-pack-variant-id";
export { mergeWorkoutSession } from "./workout-merge";

export function assertFiniteRecord(value: unknown, path = "record"): void {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`${path} must contain only finite numbers`);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertFiniteRecord(item, `${path}[${index}]`));
    return;
  }
  if (value && typeof value === "object") {
    Object.entries(value).forEach(([key, item]) => assertFiniteRecord(item, `${path}.${key}`));
  }
}

export class GymDatabase extends Dexie {
  profiles!: EntityTable<Profile, "id">;
  routines!: EntityTable<Routine, "id">;
  programs!: EntityTable<Program, "id">;
  sessions!: EntityTable<WorkoutSession, "id">;
  foods!: EntityTable<FoodItem, "id">;
  meals!: EntityTable<MealEntry, "id">;
  recipes!: EntityTable<Recipe, "id">;
  waterEntries!: EntityTable<WaterEntry, "id">;
  foodPreferences!: EntityTable<FoodPreference, "id">;
  pantryItems!: EntityTable<PantryItem, "id">;
  mealPlans!: EntityTable<SavedMealPlan, "id">;
  bodyMetrics!: EntityTable<BodyMetric, "id">;
  customMovements!: EntityTable<Movement, "id">;
  customVariants!: EntityTable<ExerciseVariant, "id">;
  settings!: EntityTable<AppSettings, "id">;
  nutritionPacks!: EntityTable<NutritionPackRecord, "id">;
  recoveryPoints!: EntityTable<RecoveryPoint, "id">;

  constructor(name = "gym-local", migrationHooks: {
    beforeV3Commit?: () => void | Promise<void>;
    beforeV4Commit?: () => void | Promise<void>;
    beforeV5Commit?: () => void | Promise<void>;
    beforeV6Commit?: () => void | Promise<void>;
  } = {}) {
    super(name);
    this.version(1).stores({
      profiles: "id, updatedAt",
      routines: "id, goal, updatedAt, sourceTemplateId",
      sessions: "id, routineId, startedAt, finishedAt, locationId",
      foods: "id, barcode, updatedAt",
      meals: "id, date, meal, foodId, createdAt",
      bodyMetrics: "id, date",
      customVariants: "id, movementId, reviewStatus",
      settings: "id"
    });
    this.version(2).stores({
      profiles: "id, updatedAt",
      routines: "id, goal, updatedAt, sourceTemplateId",
      sessions: "id, routineId, startedAt, finishedAt, locationId",
      foods: "id, barcode, updatedAt",
      meals: "id, date, meal, foodId, createdAt",
      bodyMetrics: "id, date",
      customVariants: "id, movementId, reviewStatus",
      settings: "id",
      nutritionPacks: "id, status, version, installedAt"
    }).upgrade(async (transaction) => {
      const settingsTable = transaction.table<AppSettings>("settings");
      const settings = await settingsTable.get("app");
      if (settings) {
        await settingsTable.put({
          ...settings,
          dbSchemaVersion: 2,
          backupVersion: 2
        });
      }
    });
    this.version(3).stores({
      profiles: "id, updatedAt",
      routines: "id, goal, updatedAt, sourceTemplateId",
      programs: "id, goal, updatedAt",
      sessions: "id, routineId, startedAt, finishedAt, locationId",
      foods: "id, barcode, updatedAt",
      meals: "id, date, meal, foodId, createdAt",
      recipes: "id, updatedAt",
      waterEntries: "id, date, createdAt",
      foodPreferences: "id, foodId, favorite, lastUsedAt",
      bodyMetrics: "id, date",
      customVariants: "id, movementId, reviewStatus",
      settings: "id",
      nutritionPacks: "id, status, version, installedAt",
      recoveryPoints: "id, createdAt"
    }).upgrade(async (transaction) => {
      const settingsTable = transaction.table<AppSettings>("settings");
      const profilesTable = transaction.table<Profile>("profiles");
      const packTable = transaction.table<NutritionPackRecord>("nutritionPacks");
      const settings = await settingsTable.get("app");
      if (settings) {
        await settingsTable.put({
          ...settings,
          dbSchemaVersion: 3,
          backupVersion: 3
        });
      }
      await profilesTable.toCollection().modify((profile) => {
        const target = profile.nutritionTarget;
        if (!target || target.source) return;
        const hasBasis = (profile.biologicalSex === "female" || profile.biologicalSex === "male")
          && Boolean(profile.age && profile.heightCm && profile.weightKg && profile.activityFactor);
        profile.nutritionTarget = {
          ...target,
          source: hasBasis ? "estimated" : "legacy",
          basis: hasBasis ? {
            biologicalSex: profile.biologicalSex as "female" | "male",
            age: profile.age!,
            heightCm: profile.heightCm!,
            weightKg: profile.weightKg!,
            activityFactor: profile.activityFactor!,
            goal: profile.goal
          } : undefined,
          calculatedAt: profile.updatedAt
        };
      });
      const pack = await packTable.get("nutrition-pack");
      if (pack?.status === "ready" && pack.version && pack.installedAt && !pack.active) {
        await packTable.put({
          ...pack,
          active: {
            version: pack.version,
            fileName: "/gym-local-nutrition.sqlite3",
            checksum: pack.checksum ?? "legacy-unverified",
            installedAt: pack.installedAt,
            foodCount: pack.foodCount,
            aliasCount: pack.aliasCount,
            vietnameseRecipeCount: pack.vietnameseRecipeCount
          }
        });
      } else if (pack && (pack.status === "downloading" || pack.status === "installing") && !pack.operation) {
        await packTable.put({
          ...pack,
          status: "error",
          error: pack.error ?? "Previous nutrition pack operation was interrupted",
          operation: {
            id: `pack_operation_${Date.now()}`,
            kind: pack.active ? "update" : "install",
            status: "failed",
            bytesDownloaded: pack.bytesDownloaded,
            totalBytes: pack.totalBytes,
            startedAt: settings?.storagePersistenceRequestedAt ?? new Date(0).toISOString(),
            errorCode: "interrupted_by_upgrade"
          }
        });
      }
      await migrationHooks.beforeV3Commit?.();
    });
    this.version(4).stores({
      profiles: "id, updatedAt",
      routines: "id, goal, updatedAt, sourceTemplateId",
      programs: "id, goal, updatedAt",
      sessions: "id, routineId, startedAt, finishedAt, locationId",
      foods: "id, barcode, updatedAt",
      meals: "id, date, meal, foodId, createdAt",
      recipes: "id, updatedAt",
      waterEntries: "id, date, createdAt",
      foodPreferences: "id, foodId, favorite, lastUsedAt",
      pantryItems: "id, kind, foodId, groupId, updatedAt",
      bodyMetrics: "id, date",
      customVariants: "id, movementId, reviewStatus",
      settings: "id",
      nutritionPacks: "id, status, version, installedAt",
      recoveryPoints: "id, createdAt"
    }).upgrade(async (transaction) => {
      const settingsTable = transaction.table<AppSettings>("settings");
      const recoveryTable = transaction.table<RecoveryPoint>("recoveryPoints");
      const settings = await settingsTable.get("app");
      if (settings) {
        await settingsTable.put({
          ...settings,
          dbSchemaVersion: 4,
          backupVersion: 4
        });
      }
      await recoveryTable.toCollection().modify((recoveryPoint) => {
        recoveryPoint.snapshot = {
          ...recoveryPoint.snapshot,
          pantryItems: recoveryPoint.snapshot.pantryItems ?? [],
          settings: {
            ...recoveryPoint.snapshot.settings,
            dbSchemaVersion: 4,
            backupVersion: 4
          }
        };
      });
      await migrationHooks.beforeV4Commit?.();
    });
    this.version(5).stores({
      profiles: "id, updatedAt",
      routines: "id, goal, updatedAt, sourceTemplateId",
      programs: "id, goal, updatedAt",
      sessions: "id, routineId, startedAt, finishedAt, locationId",
      foods: "id, barcode, updatedAt",
      meals: "id, date, meal, foodId, sourceMealPlanId, sourcePlannedMealId, createdAt",
      recipes: "id, updatedAt",
      waterEntries: "id, date, createdAt",
      foodPreferences: "id, foodId, favorite, lastUsedAt",
      pantryItems: "id, kind, foodId, groupId, updatedAt",
      mealPlans: "id, durationDays, startDate, createdAt, updatedAt",
      bodyMetrics: "id, date",
      customVariants: "id, movementId, reviewStatus",
      settings: "id",
      nutritionPacks: "id, status, version, installedAt",
      recoveryPoints: "id, createdAt"
    }).upgrade(async (transaction) => {
      const settingsTable = transaction.table<AppSettings>("settings");
      const recoveryTable = transaction.table<RecoveryPoint>("recoveryPoints");
      const settings = await settingsTable.get("app");
      if (settings) {
        await settingsTable.put({
          ...settings,
          dbSchemaVersion: 5,
          backupVersion: 5
        });
      }
      await recoveryTable.toCollection().modify((recoveryPoint) => {
        recoveryPoint.snapshot = {
          ...recoveryPoint.snapshot,
          mealPlans: recoveryPoint.snapshot.mealPlans ?? [],
          settings: {
            ...recoveryPoint.snapshot.settings,
            dbSchemaVersion: 5,
            backupVersion: 5
          }
        };
      });
      await migrationHooks.beforeV5Commit?.();
    });
    this.version(6).stores({
      customMovements: "id"
    }).upgrade(async (transaction) => {
      const settingsTable = transaction.table<AppSettings>("settings");
      const recoveryTable = transaction.table<RecoveryPoint>("recoveryPoints");
      const settings = await settingsTable.get("app");
      if (settings) {
        await settingsTable.put({
          ...settings,
          dbSchemaVersion: 6,
          backupVersion: 6
        });
      }
      await recoveryTable.toCollection().modify((recoveryPoint) => {
        recoveryPoint.snapshot = {
          ...recoveryPoint.snapshot,
          customMovements: recoveryPoint.snapshot.customMovements ?? [],
          settings: {
            ...recoveryPoint.snapshot.settings,
            dbSchemaVersion: 6,
            backupVersion: 6
          }
        };
      });
      await migrationHooks.beforeV6Commit?.();
    });
  }
}

export const gymDb = new GymDatabase();
let sessionWriteQueue: Promise<void> = Promise.resolve();

/** Runs session writes one at a time, in call order, even after a failed write. */
export function queueSessionWrite<T>(commit: () => PromiseLike<T>): Promise<T> {
  const operation = sessionWriteQueue.then(commit, commit);
  sessionWriteQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

export const defaultSettings: AppSettings = {
  id: "app",
  catalogVersion: APP_VERSIONS.catalog,
  dbSchemaVersion: APP_VERSIONS.database,
  routineTemplateVersion: APP_VERSIONS.routines,
  nutritionFormulaVersion: APP_VERSIONS.nutritionFormula,
  backupVersion: APP_VERSIONS.backup
};

export async function initializeDatabase(db: GymDatabase = gymDb): Promise<void> {
  // Dexie keeps a failed open and rejects every later query until the database is opened explicitly.
  if (!db.isOpen()) await db.open();
  const settings = await db.settings.get("app");
  if (!settings) {
    await db.settings.put(defaultSettings);
    return;
  }
  if (
    settings.catalogVersion !== APP_VERSIONS.catalog
    || settings.routineTemplateVersion !== APP_VERSIONS.routines
    || settings.nutritionFormulaVersion !== APP_VERSIONS.nutritionFormula
    || settings.backupVersion !== APP_VERSIONS.backup
    || settings.dbSchemaVersion !== APP_VERSIONS.database
  ) {
    await db.settings.put({
      ...settings,
      catalogVersion: APP_VERSIONS.catalog,
      routineTemplateVersion: APP_VERSIONS.routines,
      nutritionFormulaVersion: APP_VERSIONS.nutritionFormula,
      dbSchemaVersion: APP_VERSIONS.database,
      backupVersion: APP_VERSIONS.backup
    });
  }
}

export async function persistentStorageStatus(): Promise<boolean | undefined> {
  if (!navigator.storage?.persisted) return undefined;
  try {
    return await navigator.storage.persisted();
  } catch {
    return undefined;
  }
}

export async function requestPersistentStorage(db: GymDatabase = gymDb): Promise<boolean> {
  const granted = navigator.storage?.persist ? await navigator.storage.persist() : false;
  const settings = (await db.settings.get("app")) ?? defaultSettings;
  await db.settings.put({
    ...settings,
    storagePersistenceRequestedAt: new Date().toISOString(),
    storagePersistenceGranted: granted
  });
  return granted;
}

export async function getProfile(db: GymDatabase = gymDb): Promise<Profile | undefined> {
  return db.profiles.toCollection().first();
}

export async function saveProfile(profile: Profile, db: GymDatabase = gymDb): Promise<void> {
  assertFiniteRecord(profile, "profile");
  await db.profiles.put({ ...profile, updatedAt: new Date().toISOString() });
}

export async function listRoutines(db: GymDatabase = gymDb): Promise<Routine[]> {
  return db.routines.orderBy("updatedAt").reverse().toArray();
}

export async function saveRoutine(routine: Routine, db: GymDatabase = gymDb): Promise<Routine> {
  assertFiniteRecord(routine, "routine");
  const saved = { ...routine, updatedAt: new Date().toISOString() };
  await db.routines.put(saved);
  return saved;
}

export async function listPrograms(db: GymDatabase = gymDb): Promise<Program[]> {
  return db.programs.orderBy("updatedAt").reverse().toArray();
}

export async function saveProgram(program: Program, db: GymDatabase = gymDb): Promise<Program> {
  assertFiniteRecord(program, "program");
  const days = [...program.days]
    .sort((left, right) => left.order - right.order)
    .map((day, order) => ({ ...day, order }));
  const saved: Program = {
    ...program,
    days,
    activeDayIndex: days.length ? Math.min(Math.max(0, program.activeDayIndex), days.length - 1) : 0,
    updatedAt: new Date().toISOString()
  };
  await db.transaction("rw", db.programs, db.routines, async () => {
    const routineIds = [...new Set(saved.days.map((day) => day.routineId))];
    const routines = await db.routines.bulkGet(routineIds);
    if (routines.some((routine) => !routine)) throw new Error("Program contains a missing routine");
    await db.programs.put(saved);
  });
  return saved;
}

export async function deleteProgram(id: string, db: GymDatabase = gymDb): Promise<void> {
  await db.transaction("rw", db.programs, db.settings, async () => {
    await db.programs.delete(id);
    const settings = await db.settings.get("app");
    if (settings?.activeProgramId === id) await db.settings.put({ ...settings, activeProgramId: undefined });
  });
}

export async function selectProgram(id: string | undefined, db: GymDatabase = gymDb): Promise<AppSettings> {
  return db.transaction("rw", db.settings, db.programs, async () => {
    const settings = (await db.settings.get("app")) ?? defaultSettings;
    if (id && !(await db.programs.get(id))) throw new Error("Program not found");
    const updated = { ...settings, activeProgramId: id };
    await db.settings.put(updated);
    return updated;
  });
}

export async function saveInitialSetup(profile: Profile, routines: Routine[], db: GymDatabase = gymDb): Promise<void> {
  assertFiniteRecord(profile, "profile");
  assertFiniteRecord(routines, "routines");
  await db.transaction("rw", db.profiles, db.routines, async () => {
    if ((await db.profiles.toArray()).some((existing) => existing.onboardingComplete)) throw new Error("A profile already exists on this device");
    await db.profiles.put({ ...profile, updatedAt: new Date().toISOString() });
    if (routines.length) {
      await db.routines.bulkPut(routines.map((routine) => ({
        ...routine,
        updatedAt: new Date().toISOString()
      })));
    }
  });
}

export async function deleteRoutine(id: string, db: GymDatabase = gymDb): Promise<void> {
  await db.transaction("rw", db.routines, db.programs, async () => {
    const referenced = (await db.programs.toArray()).some((program) => program.days.some((day) => day.routineId === id));
    if (referenced) throw new Error("Routine is still used by a program");
    await db.routines.delete(id);
  });
}

export async function listSessions(db: GymDatabase = gymDb): Promise<WorkoutSession[]> {
  return db.sessions.orderBy("startedAt").reverse().toArray();
}

export async function saveSession(session: WorkoutSession, base: WorkoutSession, db: GymDatabase = gymDb): Promise<WorkoutSession> {
  if (base.id !== session.id) throw new Error("Workout edit does not match its starting snapshot");
  assertFiniteRecord(session, "session");
  const commit = () => db.transaction("rw", db.sessions, db.settings, async () => {
    const settings = (await db.settings.get("app")) ?? defaultSettings;
    const previous = await db.sessions.get(session.id);
    if (!previous) throw new Error("Workout is no longer active");
    if (!session.finishedAt && !previous.finishedAt) {
      const active = await readUnfinishedSession(db, settings.activeSessionId);
      if (active && active.id !== session.id) throw new Error("Workout is no longer active");
    }
    const saved = mergeWorkoutSession(base, session, previous);
    if (previous.finishedAt) {
      saved.finishedAt = previous.finishedAt;
      saved.restTimerEndsAt = undefined;
    }
    await db.sessions.put(saved);
    const activeSessionId = saved.finishedAt
      ? (settings.activeSessionId === session.id ? undefined : settings.activeSessionId)
      : session.id;
    if (settings.activeSessionId !== activeSessionId) await db.settings.put({ ...settings, activeSessionId });
    return saved;
  });
  return queueSessionWrite(commit);
}

export async function saveStartedSession(
  session: WorkoutSession,
  db: GymDatabase = gymDb
): Promise<WorkoutSession> {
  assertFiniteRecord(session, "session");
  if (session.finishedAt) throw new Error("Started session cannot already be finished");
  const commit = () => db.transaction("rw", db.sessions, db.settings, db.programs, async () => {
    const settings = (await db.settings.get("app")) ?? defaultSettings;
    const active = await readUnfinishedSession(db, settings.activeSessionId);
    if (active) return active;
    if (session.programId) {
      const program = await db.programs.get(session.programId);
      if (!program) throw new Error("Program not found");
      const activeIndex = program.days.length ? Math.min(Math.max(0, program.activeDayIndex), program.days.length - 1) : 0;
      const currentDay = [...program.days].sort((left, right) => left.order - right.order)[activeIndex];
      if (!session.routineId || currentDay?.routineId !== session.routineId) {
        throw new Error("Workout does not match the selected program day");
      }
    }
    await db.sessions.put(session);
    await db.settings.put({
      ...settings,
      activeSessionId: session.id,
      activeProgramId: session.programId ?? settings.activeProgramId
    });
    return session;
  });
  return queueSessionWrite(commit);
}

/**
 * Completes a workout and advances only the explicitly selected program when
 * its current day matches this routine. Both writes share one IndexedDB transaction, so a failed
 * program update cannot leave a completed session with a stale next day.
 */
export async function saveCompletedSessionAndAdvanceProgram(
  session: WorkoutSession,
  db: GymDatabase = gymDb,
  base?: WorkoutSession
): Promise<{ session: WorkoutSession; programs: Program[] }> {
  assertFiniteRecord(session, "session");
  if (!session.finishedAt) throw new Error("Completed session requires finishedAt");

  const commit = () => db.transaction("rw", db.sessions, db.settings, db.programs, async () => {
    const existing = await db.programs.toArray();
    const sortPrograms = (left: Program, right: Program) => right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id);
    const previous = await db.sessions.get(session.id);
    if (!previous && base) throw new Error("Workout is no longer active");
    const saved = previous ? mergeWorkoutSession(base, session, previous) : { ...session };
    saved.finishedAt = previous?.finishedAt ?? session.finishedAt;
    saved.restTimerEndsAt = undefined;
    if (previous?.finishedAt) {
      if (base) await db.sessions.put(saved);
      return { session: base ? saved : previous, programs: existing.sort(sortPrograms) };
    }
    await db.sessions.put(saved);
    const settings = (await db.settings.get("app")) ?? defaultSettings;
    if (settings.activeSessionId === session.id) await db.settings.put({ ...settings, activeSessionId: undefined });
    const timestamp = new Date().toISOString();
    const selected = saved.programId ? existing.find((program) => program.id === saved.programId) : undefined;
    const activeIndex = selected?.days.length
      ? Math.min(Math.max(0, selected.activeDayIndex), selected.days.length - 1)
      : 0;
    const currentDay = selected ? [...selected.days].sort((left, right) => left.order - right.order)[activeIndex] : undefined;
    const advanced = selected && saved.routineId && currentDay?.routineId === saved.routineId ? {
      ...selected,
      activeDayIndex: (activeIndex + 1) % selected.days.length,
      updatedAt: timestamp
    } : undefined;
    if (advanced) await db.programs.put(advanced);
    const programs = existing
      .map((program) => program.id === advanced?.id ? advanced : program)
      .sort(sortPrograms);
    return { session: saved, programs };
  });
  return queueSessionWrite(commit);
}

async function readUnfinishedSession(db: GymDatabase, id: string | undefined): Promise<WorkoutSession | undefined> {
  const session = id ? await db.sessions.get(id) : undefined;
  return session?.finishedAt ? undefined : session;
}

export async function getActiveSession(db: GymDatabase = gymDb): Promise<WorkoutSession | undefined> {
  return db.transaction("r", db.settings, db.sessions, async () =>
    readUnfinishedSession(db, (await db.settings.get("app"))?.activeSessionId)
  );
}

export function observeActiveSession(onChange: (session: WorkoutSession | undefined) => void, onError: () => void): () => void {
  const subscription = liveQuery(() => getActiveSession()).subscribe({ next: onChange, error: onError });
  return () => subscription.unsubscribe();
}

export function observeWorkoutSession(
  id: string, onChange: (session: WorkoutSession | undefined) => void, onError: (error: unknown) => void
): () => void {
  const subscription = liveQuery(() => gymDb.sessions.get(id)).subscribe({ next: onChange, error: onError });
  return () => subscription.unsubscribe();
}

export function runWhenWorkoutIdle(action: () => void, db: GymDatabase = gymDb): Promise<WorkoutSession | undefined> {
  // Use the same read-write scope as workout starts so a start cannot commit between the check and the action.
  return db.transaction("rw", db.settings, db.sessions, async () => {
    const active = await readUnfinishedSession(db, (await db.settings.get("app"))?.activeSessionId);
    if (!active) action();
    return active;
  });
}

export async function listFoods(db: GymDatabase = gymDb): Promise<FoodItem[]> {
  return db.foods.orderBy("updatedAt").reverse().toArray();
}

export async function saveFood(food: FoodItem, db: GymDatabase = gymDb): Promise<void> {
  assertFiniteRecord(food, "food");
  await db.foods.put(food);
}

export async function findSavedFoodByBarcode(barcode: string, db: GymDatabase = gymDb): Promise<FoodItem | undefined> {
  const normalized = barcode.replace(/\D/g, "");
  if (normalized.length < 8 || normalized.length > 14) throw new Error("Invalid barcode");
  return db.foods.where("barcode").equals(normalized).first();
}

/** Removes a saved food and its UI preference; immutable meal/recipe snapshots remain intact. */
export async function deleteFood(id: string, db: GymDatabase = gymDb): Promise<void> {
  await db.transaction("rw", db.foods, db.foodPreferences, async () => {
    await db.foods.delete(id);
    await db.foodPreferences.where("foodId").equals(id).delete();
  });
}

export async function listMealsForDate(date: string, db: GymDatabase = gymDb): Promise<MealEntry[]> {
  return db.meals.where("date").equals(date).toArray();
}

export async function listMeals(db: GymDatabase = gymDb): Promise<MealEntry[]> {
  return db.meals.orderBy("createdAt").reverse().toArray();
}

export async function saveMeal(entry: MealEntry, db: GymDatabase = gymDb): Promise<void> {
  assertFiniteRecord(entry, "meal");
  await db.meals.put(entry);
}

export async function saveMealAndRecordFoodUse(
  entry: MealEntry,
  options: { defaultServingGrams?: number; usedAt?: string } = {},
  db: GymDatabase = gymDb
): Promise<FoodPreference> {
  assertFiniteRecord(entry, "meal");
  const usedAt = options.usedAt ?? entry.createdAt;
  if (!Number.isFinite(Date.parse(usedAt))) throw new Error("Invalid food use date");
  if (options.defaultServingGrams !== undefined
    && (!Number.isFinite(options.defaultServingGrams) || options.defaultServingGrams <= 0 || options.defaultServingGrams > 100_000)) {
    throw new Error("Invalid default serving amount");
  }
  let saved!: FoodPreference;
  await db.transaction("rw", db.meals, db.foodPreferences, async () => {
    await db.meals.put(entry);
    const existing = await db.foodPreferences.where("foodId").equals(entry.foodId).first();
    saved = {
      id: existing?.id ?? `food_preference_${crypto.randomUUID()}`,
      foodId: entry.foodId,
      favorite: existing?.favorite ?? false,
      defaultServingGrams: options.defaultServingGrams ?? existing?.defaultServingGrams,
      lastUsedAt: usedAt,
      useCount: (existing?.useCount ?? 0) + 1
    };
    await db.foodPreferences.put(saved);
  });
  return saved;
}

export async function deleteMeal(id: string, db: GymDatabase = gymDb): Promise<void> {
  await db.meals.delete(id);
}

export async function listRecipes(db: GymDatabase = gymDb): Promise<Recipe[]> {
  return db.recipes.orderBy("updatedAt").reverse().toArray();
}

export async function saveRecipe(recipe: Recipe, db: GymDatabase = gymDb): Promise<Recipe> {
  assertFiniteRecord(recipe, "recipe");
  if (!recipe.ingredients.length || recipe.yieldGrams <= 0 || (recipe.servings !== undefined && recipe.servings <= 0)) {
    throw new Error("Recipe needs ingredients and a positive yield");
  }
  const saved = { ...recipe, updatedAt: new Date().toISOString() };
  await db.recipes.put(saved);
  return saved;
}

export async function deleteRecipe(id: string, db: GymDatabase = gymDb): Promise<void> {
  await db.recipes.delete(id);
}

export async function listWaterEntries(db: GymDatabase = gymDb): Promise<WaterEntry[]> {
  return db.waterEntries.orderBy("createdAt").reverse().toArray();
}

export async function listWaterEntriesForDate(date: string, db: GymDatabase = gymDb): Promise<WaterEntry[]> {
  return db.waterEntries.where("date").equals(date).sortBy("createdAt");
}

export async function saveWaterEntry(entry: WaterEntry, db: GymDatabase = gymDb): Promise<void> {
  assertFiniteRecord(entry, "water entry");
  if (entry.amountMl <= 0 || entry.amountMl > 20_000) throw new Error("Invalid water amount");
  await db.waterEntries.put(entry);
}

export async function deleteWaterEntry(id: string, db: GymDatabase = gymDb): Promise<void> {
  await db.waterEntries.delete(id);
}

export async function listFoodPreferences(db: GymDatabase = gymDb): Promise<FoodPreference[]> {
  return db.foodPreferences.toArray();
}

export async function saveFoodPreference(preference: FoodPreference, db: GymDatabase = gymDb): Promise<FoodPreference> {
  assertFiniteRecord(preference, "food preference");
  if (!Number.isInteger(preference.useCount) || preference.useCount < 0) throw new Error("Invalid food use count");
  if (preference.defaultServingGrams !== undefined
    && (preference.defaultServingGrams <= 0 || preference.defaultServingGrams > 100_000)) {
    throw new Error("Invalid default serving amount");
  }
  let saved = preference;
  await db.transaction("rw", db.foodPreferences, async () => {
    const existing = await db.foodPreferences.where("foodId").equals(preference.foodId).first();
    saved = existing && existing.id !== preference.id ? { ...preference, id: existing.id } : preference;
    await db.foodPreferences.put(saved);
  });
  return saved;
}

export async function deleteFoodPreference(id: string, db: GymDatabase = gymDb): Promise<void> {
  await db.foodPreferences.delete(id);
}

export async function listPantryItems(db: GymDatabase = gymDb): Promise<PantryItem[]> {
  return db.pantryItems.orderBy("updatedAt").reverse().toArray();
}

export async function savePantryItem(item: PantryItem, db: GymDatabase = gymDb): Promise<PantryItem> {
  assertFiniteRecord(item, "pantry item");
  if (item.availableGrams !== undefined && (item.availableGrams <= 0 || item.availableGrams > 1_000_000)) {
    throw new Error("Pantry amount must be between 0 and 1,000,000 grams");
  }
  if (item.groupId && !FOOD_GROUP_IDS.includes(item.groupId)) throw new Error("Pantry food group is invalid");
  if (item.kind === "food" && (!item.foodId || !item.foodNameSnapshot.vi || !item.foodNameSnapshot.en)) {
    throw new Error("Pantry food requires an exact food snapshot");
  }
  if (item.kind === "group" && (!item.groupId || !item.groupNameSnapshot.vi || !item.groupNameSnapshot.en)) {
    throw new Error("Pantry group requires a group snapshot");
  }
  const saved = { ...item, updatedAt: new Date().toISOString() };
  await db.pantryItems.put(saved);
  return saved;
}

export async function deletePantryItem(id: string, db: GymDatabase = gymDb): Promise<void> {
  await db.pantryItems.delete(id);
}

function mealPlanDate(startDate: string, dayIndex: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) throw new Error("Meal plan start date is invalid");
  const date = new Date(`${startDate}T00:00:00Z`);
  if (!Number.isFinite(date.getTime())) throw new Error("Meal plan start date is invalid");
  date.setUTCDate(date.getUTCDate() + dayIndex);
  return date.toISOString().slice(0, 10);
}

function validateMealPlan(plan: SavedMealPlan): void {
  assertFiniteRecord(plan, "meal plan");
  if (plan.durationDays !== 1 && plan.durationDays !== 7) throw new Error("Meal plan duration is invalid");
  if (!plan.name.vi.trim() || !plan.name.en.trim()) throw new Error("Meal plan name is required");
  if (plan.days.length !== plan.durationDays) throw new Error("Meal plan day count does not match its duration");
  const dayIndexes = new Set<number>();
  const plannedMealIds = new Set<string>();
  for (const day of plan.days) {
    if (!Number.isInteger(day.dayIndex) || day.dayIndex < 0 || day.dayIndex >= plan.durationDays || dayIndexes.has(day.dayIndex)) {
      throw new Error("Meal plan contains an invalid day index");
    }
    dayIndexes.add(day.dayIndex);
    if (day.date && !/^\d{4}-\d{2}-\d{2}$/.test(day.date)) throw new Error("Meal plan contains an invalid date");
    for (const meal of day.meals) {
      if (meal.dayIndex !== day.dayIndex || plannedMealIds.has(meal.id)) throw new Error("Meal plan contains an invalid meal relationship");
      if (!meal.recipeNameSnapshot.vi.trim() || !meal.recipeNameSnapshot.en.trim() || meal.servingGrams <= 0) {
        throw new Error("Meal plan contains an invalid meal snapshot");
      }
      plannedMealIds.add(meal.id);
    }
  }
  if (!Number.isInteger(plan.algorithmVersion) || plan.algorithmVersion < 1 || !plan.sourcePackVersion.trim()) {
    throw new Error("Meal plan version metadata is invalid");
  }
}

export async function listMealPlans(db: GymDatabase = gymDb): Promise<SavedMealPlan[]> {
  return db.mealPlans.orderBy("updatedAt").reverse().toArray();
}

export async function saveMealPlan(plan: SavedMealPlan, db: GymDatabase = gymDb): Promise<SavedMealPlan> {
  validateMealPlan(plan);
  const existing = await db.mealPlans.get(plan.id);
  const saved: SavedMealPlan = {
    ...plan,
    createdAt: existing?.createdAt ?? plan.createdAt,
    updatedAt: new Date().toISOString()
  };
  await db.mealPlans.put(saved);
  return saved;
}

export async function deleteMealPlan(id: string, db: GymDatabase = gymDb): Promise<void> {
  await db.mealPlans.delete(id);
}

export interface LogMealPlanDaysResult {
  createdMeals: MealEntry[];
  skippedPlannedMealIds: string[];
}

export async function logMealPlanDays(
  planId: string,
  dayIndexes: number[],
  db: GymDatabase = gymDb
): Promise<LogMealPlanDaysResult> {
  const plan = await db.mealPlans.get(planId);
  if (!plan) throw new Error("Meal plan not found");
  validateMealPlan(plan);
  const selected = new Set(dayIndexes);
  if (!selected.size || [...selected].some((dayIndex) => !Number.isInteger(dayIndex) || dayIndex < 0 || dayIndex >= plan.durationDays)) {
    throw new Error("Select at least one valid meal-plan day");
  }
  const createdMeals: MealEntry[] = [];
  const skippedPlannedMealIds: string[] = [];
  await db.transaction("rw", db.meals, db.foodPreferences, async () => {
    const existing = await db.meals.where("sourceMealPlanId").equals(plan.id).toArray();
    const existingPlannedIds = new Set(existing.map((meal) => meal.sourcePlannedMealId).filter(Boolean));
    for (const day of plan.days.filter((candidate) => selected.has(candidate.dayIndex))) {
      const date = day.date ?? (plan.startDate ? mealPlanDate(plan.startDate, day.dayIndex) : undefined);
      if (!date) throw new Error("Meal-plan day needs a date before it can be logged");
      for (const planned of day.meals) {
        if (existingPlannedIds.has(planned.id)) {
          skippedPlannedMealIds.push(planned.id);
          continue;
        }
        const createdAt = new Date().toISOString();
        const entry: MealEntry = {
          id: `meal_${crypto.randomUUID()}`,
          date,
          meal: planned.meal,
          foodId: `pack_${planned.recipeId}`,
          foodNameSnapshot: { ...planned.recipeNameSnapshot },
          grams: planned.servingGrams,
          nutrientsSnapshot: { ...planned.nutrientsSnapshot },
          sourceMealPlanId: plan.id,
          sourcePlannedMealId: planned.id,
          createdAt
        };
        await db.meals.add(entry);
        const foodPreference = await db.foodPreferences.where("foodId").equals(entry.foodId).first();
        await db.foodPreferences.put({
          id: foodPreference?.id ?? `food_preference_${crypto.randomUUID()}`,
          foodId: entry.foodId,
          favorite: foodPreference?.favorite ?? false,
          defaultServingGrams: foodPreference?.defaultServingGrams ?? entry.grams,
          lastUsedAt: createdAt,
          useCount: (foodPreference?.useCount ?? 0) + 1
        });
        existingPlannedIds.add(planned.id);
        createdMeals.push(entry);
      }
    }
  });
  return { createdMeals, skippedPlannedMealIds };
}

export async function listBodyMetrics(db: GymDatabase = gymDb): Promise<BodyMetric[]> {
  return db.bodyMetrics.orderBy("date").toArray();
}

export async function saveBodyMetric(metric: BodyMetric, db: GymDatabase = gymDb): Promise<void> {
  assertFiniteRecord(metric, "body metric");
  await db.bodyMetrics.put(metric);
}

export async function listCustomExercises(db: GymDatabase = gymDb): Promise<{ movements: Movement[]; variants: ExerciseVariant[] }> {
  const [movements, variants] = await Promise.all([db.customMovements.toArray(), db.customVariants.toArray()]);
  return { movements, variants };
}

export async function getSettings(db: GymDatabase = gymDb): Promise<AppSettings> {
  return (await db.settings.get("app")) ?? defaultSettings;
}

export async function markBackupCreated(lastBackupAt: string, db: GymDatabase = gymDb): Promise<void> {
  await db.transaction("rw", db.settings, async () => {
    const settings = await getSettings(db);
    await db.settings.put({ ...settings, lastBackupAt });
  });
}

export async function getNutritionPackRecord(db: GymDatabase = gymDb): Promise<NutritionPackRecord> {
  return (await db.nutritionPacks.get("nutrition-pack")) ?? {
    id: "nutrition-pack",
    status: "not_installed",
    bytesDownloaded: 0
  };
}

export async function saveNutritionPackRecord(record: NutritionPackRecord, db: GymDatabase = gymDb): Promise<void> {
  assertFiniteRecord(record, "nutrition pack record");
  await db.nutritionPacks.put(record);
}

const personalTableNames = [
  "profiles",
  "routines",
  "programs",
  "sessions",
  "foods",
  "meals",
  "recipes",
  "waterEntries",
  "foodPreferences",
  "pantryItems",
  "mealPlans",
  "bodyMetrics",
  "customMovements",
  "customVariants",
  "settings"
] as const;

function personalTables(db: GymDatabase) {
  return personalTableNames.map((name) => db.table(name));
}

async function readSnapshotInCurrentTransaction(db: GymDatabase): Promise<PersonalDataSnapshot> {
  const [profile, routines, programs, sessions, foods, meals, recipes, waterEntries, foodPreferences, pantryItems, mealPlans, bodyMetrics, customMovements, customVariants, settings] = await Promise.all([
    db.profiles.toCollection().first(),
    db.routines.toArray(),
    db.programs.toArray(),
    db.sessions.toArray(),
    db.foods.toArray(),
    db.meals.toArray(),
    db.recipes.toArray(),
    db.waterEntries.toArray(),
    db.foodPreferences.toArray(),
    db.pantryItems.toArray(),
    db.mealPlans.toArray(),
    db.bodyMetrics.toArray(),
    db.customMovements.toArray(),
    db.customVariants.toArray(),
    db.settings.get("app")
  ]);
  return {
    profile,
    routines,
    programs,
    sessions,
    foods,
    meals,
    recipes,
    waterEntries,
    foodPreferences,
    pantryItems,
    mealPlans,
    bodyMetrics,
    customMovements,
    customVariants,
    settings: settings ?? defaultSettings
  };
}

async function putSnapshotInCurrentTransaction(data: PersonalDataSnapshot, db: GymDatabase): Promise<void> {
  for (const table of personalTables(db)) await table.clear();
  if (data.profile) await db.profiles.put(data.profile);
  await db.routines.bulkPut(data.routines);
  await db.programs.bulkPut(data.programs);
  await db.sessions.bulkPut(data.sessions);
  await db.foods.bulkPut(data.foods);
  await db.meals.bulkPut(data.meals);
  await db.recipes.bulkPut(data.recipes);
  await db.waterEntries.bulkPut(data.waterEntries);
  await db.foodPreferences.bulkPut(data.foodPreferences);
  await db.pantryItems.bulkPut(data.pantryItems);
  await db.mealPlans.bulkPut(data.mealPlans);
  await db.bodyMetrics.bulkPut(data.bodyMetrics);
  await db.customMovements.bulkPut(data.customMovements ?? []);
  await db.customVariants.bulkPut(data.customVariants);
  await db.settings.put(data.settings);
}

export async function exportAllData(db: GymDatabase = gymDb): Promise<PersonalDataSnapshot> {
  await sessionWriteQueue;
  return db.transaction("r", personalTables(db), () => readSnapshotInCurrentTransaction(db));
}

export async function replaceAllData(data: PersonalDataSnapshot, db: GymDatabase = gymDb): Promise<void> {
  await sessionWriteQueue;
  assertFiniteRecord(data, "restore data");
  const tables = [...personalTables(db), db.recoveryPoints];
  await db.transaction("rw", tables, async () => {
    const currentSettings = await db.settings.get("app");
    const activeSession = currentSettings?.activeSessionId ? await db.sessions.get(currentSettings.activeSessionId) : undefined;
    if (activeSession && !activeSession.finishedAt) throw new Error("Finish the active workout before restoring a backup");
    const current = await readSnapshotInCurrentTransaction(db);
    const newestRecovery = await db.recoveryPoints.orderBy("createdAt").last();
    const newestCreatedAt = newestRecovery ? Date.parse(newestRecovery.createdAt) : Number.NaN;
    const createdAt = new Date(Math.max(Date.now(), Number.isFinite(newestCreatedAt) ? newestCreatedAt + 1 : 0)).toISOString();
    const recoveryPoint: RecoveryPoint = {
      id: `recovery_${crypto.randomUUID()}`,
      reason: "before_restore",
      createdAt,
      snapshot: current
    };
    await db.recoveryPoints.put(recoveryPoint);
    const obsolete = await db.recoveryPoints.orderBy("createdAt").reverse().offset(2).toArray();
    if (obsolete.length) await db.recoveryPoints.bulkDelete(obsolete.map((point) => point.id));
    await putSnapshotInCurrentTransaction(data, db);
  });
}

export async function hasRecoveryPoint(db: GymDatabase = gymDb): Promise<boolean> {
  return (await db.recoveryPoints.count()) > 0;
}

export async function listRecoveryPoints(db: GymDatabase = gymDb): Promise<RecoveryPoint[]> {
  return db.recoveryPoints.orderBy("createdAt").reverse().toArray();
}

export async function undoLatestRestore(db: GymDatabase = gymDb): Promise<boolean> {
  await sessionWriteQueue;
  const tables = [...personalTables(db), db.recoveryPoints];
  return db.transaction("rw", tables, async () => {
    const currentSettings = await db.settings.get("app");
    const activeSession = currentSettings?.activeSessionId ? await db.sessions.get(currentSettings.activeSessionId) : undefined;
    if (activeSession && !activeSession.finishedAt) throw new Error("Finish the active workout before undoing a restore");
    const latest = await db.recoveryPoints.orderBy("createdAt").last();
    if (!latest) return false;
    await putSnapshotInCurrentTransaction(latest.snapshot, db);
    await db.recoveryPoints.delete(latest.id);
    return true;
  });
}

export async function storageEstimate() {
  if (!navigator.storage?.estimate) return undefined;
  return navigator.storage.estimate();
}
