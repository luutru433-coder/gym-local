export type Id = string;

export interface LocalizedText {
  vi: string;
  en: string;
}

export type Goal = "hypertrophy" | "strength" | "fat_loss" | "general";
export type Difficulty = "beginner" | "intermediate" | "advanced";
export type ReviewStatus = "draft" | "reviewed" | "deprecated";

export type MuscleGroup =
  | "chest"
  | "back"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "quadriceps"
  | "hamstrings"
  | "glutes"
  | "calves"
  | "core"
  | "forearms"
  | "full_body";

export type EquipmentType =
  | "bodyweight"
  | "dumbbell"
  | "barbell"
  | "smith"
  | "cable"
  | "machine"
  | "resistance_band"
  | "kettlebell"
  | "trap_bar"
  | "bench"
  | "pullup_bar";

export type LoadEntryMode =
  | "total_weight"
  | "per_hand"
  | "per_side"
  | "bodyweight_plus"
  | "assisted"
  | "reps_only"
  | "duration_distance";

export type TrackingEffortKind = "reps" | "duration" | "distance_duration";
export type TrackingVolumeMetric = "external_load" | "added_load" | "none";
export type TrackingE1rmMetric = "entered_load" | "none";
export type TrackingProgressDirection = "higher_load" | "lower_assistance" | "higher_reps" | "longer_duration" | "greater_distance";
export type ExerciseLaterality = "bilateral" | "unilateral" | "ambiguous" | "not_applicable";

export interface ExerciseTrackingProfile {
  variantId: Id;
  effortKind: TrackingEffortKind;
  loadEntryMode: LoadEntryMode;
  laterality: ExerciseLaterality;
  volumeMetric: TrackingVolumeMetric;
  volumeMultiplier?: 1 | 2;
  e1rmMetric: TrackingE1rmMetric;
  progressDirection: TrackingProgressDirection;
}

export interface ContentSource {
  id: Id;
  label: string;
  sourceUrl?: string;
  sourcePath?: string;
  author: string;
  licenseId: string;
  licenseUrl?: string;
  attribution: string;
  reviewedAt: string;
}

export interface MediaAsset {
  id: Id;
  type: "image" | "video" | "youtube" | "model3d";
  url: string;
  thumbnailUrl?: string;
  sourceId: Id;
  title: LocalizedText;
  onlineOnly: boolean;
  reviewStatus: ReviewStatus;
}

export interface ExerciseVideoGuide {
  id: Id;
  variantId: Id;
  provider: "youtube";
  demonstrationType: "human" | "3d";
  videoId: string;
  watchUrl: string;
  thumbnailUrl: string;
  sourceId: Id;
  title: LocalizedText;
  creator: string;
  onlineOnly: true;
  reviewStatus: ReviewStatus;
  reviewMethod: "title-and-equipment-match";
  reviewedAt: string;
  lastVerifiedAt: string;
}

export interface ExerciseAnimation {
  variantId: Id;
  frames: string[];
  frameDurationMs: number;
  shownExercise: LocalizedText;
  match: "exact" | "closest";
  sourceId: Id;
  onlineOnly: false;
  reviewStatus: ReviewStatus;
  reviewedAt: string;
}

export type TechniqueLimb = [number, number] | { to: [number, number]; bend?: 1 | -1 };

/** Segment directions in degrees: 0 points right (the way the figure faces), 90 points up. */
export interface TechniquePose {
  hip?: [number, number];
  pin?: [string, number, number];
  torso?: number;
  /** Side view only: degrees of spinal rounding (positive) or arching (negative). */
  round?: number;
  head?: number;
  arm: TechniqueLimb;
  leg: TechniqueLimb;
  arm2?: TechniqueLimb;
  leg2?: TechniqueLimb;
  foot?: number;
  foot2?: number;
  scale?: { torso?: number; upper?: number; fore?: number; thigh?: number; shin?: number };
}

export interface TechniqueFigure {
  view: "side" | "front" | "back" | "top";
  poses: TechniquePose[];
  grip?: { at?: string; offset?: [number, number]; kind?: "bar" | "dumbbell" | "handle" | "plate" | "none"; size?: number };
  box?: [number, number, number, number];
  floor?: number;
  pads?: [number, number, number, number][];
  lines?: [number, number, number, number][];
  cable?: [number, number];
}

export interface TechniqueMark {
  at?: string;
  angle?: [string, string, string];
  arrow?: number;
  tag?: LocalizedText;
  shift?: [number, number];
}

export interface TechniqueCue extends TechniqueMark {
  text: LocalizedText;
}

export interface TechniqueStep {
  title: LocalizedText;
  figure: TechniqueFigure;
  cues: TechniqueCue[];
}

export interface TechniqueMistake {
  title: LocalizedText;
  fix: LocalizedText;
  wrong: TechniqueFigure;
  right: TechniqueFigure;
  mark?: TechniqueMark;
}

export interface ExerciseTechnique {
  movementId: Id;
  equipment: EquipmentType[];
  setup: TechniqueStep;
  phases: TechniqueStep[];
  mistakes: TechniqueMistake[];
  sourceId: Id;
  reviewStatus: ReviewStatus;
  reviewedAt: string;
}

export interface Movement {
  id: Id;
  name: LocalizedText;
  aliases: string[];
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  pattern: "push" | "pull" | "squat" | "hinge" | "lunge" | "isolation" | "core" | "carry";
  description: LocalizedText;
  reviewStatus: ReviewStatus;
  contentVersion: number;
}

export interface ExerciseVariant {
  id: Id;
  movementId: Id;
  name: LocalizedText;
  equipment: EquipmentType[];
  difficulty: Difficulty;
  loadEntryMode: LoadEntryMode;
  instructions: LocalizedText[];
  cues: LocalizedText[];
  commonMistakes: LocalizedText[];
  safety: LocalizedText[];
  media: MediaAsset[];
  videoGuides: ExerciseVideoGuide[];
  sourceIds: Id[];
  reviewStatus: ReviewStatus;
  contentVersion: number;
  deprecatedAt?: string;
  supersededBy?: Id;
}

export interface TrainingLocation {
  id: Id;
  name: string;
  equipment: EquipmentType[];
}

export type SetType = "warmup" | "working" | "drop" | "failure";

export interface RoutineSetTarget {
  id: Id;
  type: SetType;
  minReps?: number;
  maxReps?: number;
  durationSeconds?: number;
  targetRir?: number;
}

export interface RoutineItem {
  id: Id;
  movementId: Id;
  preferredVariantId: Id;
  sets: RoutineSetTarget[];
  restSeconds: number;
  note?: string;
  supersetGroup?: string;
}

export interface Routine {
  id: Id;
  name: LocalizedText;
  goal: Goal;
  difficulty: Difficulty;
  daysPerWeek: number;
  templateVersion: number;
  sourceTemplateId?: Id;
  items: RoutineItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ProgressionRule {
  type: "double_progression";
  successSessions: number;
  defaultIncrementKg: number;
  fallbackIncreasePercent: number;
}

export interface Program {
  id: Id;
  name: LocalizedText;
  goal: Goal;
  difficulty: Difficulty;
  days: Array<{ order: number; routineId: Id }>;
  activeDayIndex: number;
  progressionRule?: ProgressionRule;
  createdAt: string;
  updatedAt: string;
}

export interface SetLog {
  id: Id;
  type: SetType;
  targetMinReps?: number;
  targetMaxReps?: number;
  targetDurationSeconds?: number;
  targetRir?: number;
  weightKg?: number;
  reps?: number;
  durationSeconds?: number;
  distanceMeters?: number;
  rir?: number;
  rpe?: number;
  completedAt?: string;
  /** Set timer (ADR 0020): when the set was started; a set with `startedAt` and no `completedAt` is running. */
  startedAt?: string;
  /** Seconds from start to end of the set. Not the logged effort of a timed exercise (`durationSeconds`). */
  workSeconds?: number;
  /** Seconds actually rested between the previous finished set of the session and the start of this one. */
  restBeforeSeconds?: number;
}

/** Pre-workout answers (ADR 0025), 1-5 each; 3 is a normal day and soreness 5 means none. */
export interface ReadinessCheckIn {
  sleep: number;
  energy: number;
  soreness: number;
}

/** How sore a muscle got after a session (ADR 0026): 1 not sore, 2 sore but gone well before the next session, 3 gone just in time, 4 still sore at the next session. */
export type SorenessScore = 1 | 2 | 3 | 4;

export type WarmupFeel = "worse" | "expected" | "better";

export interface SessionExercise {
  id: Id;
  movementId: Id;
  movementNameSnapshot: LocalizedText;
  variantId: Id;
  variantNameSnapshot: LocalizedText;
  loadEntryModeSnapshot: LoadEntryMode;
  trackingProfileSnapshot?: ExerciseTrackingProfile;
  sets: SetLog[];
  restSeconds: number;
  note?: string;
  supersetGroup?: string;
  /** How this exercise's warm-up felt against a normal day (ADR 0025). */
  warmupFeel?: WarmupFeel;
}

export interface WorkoutSession {
  id: Id;
  programId?: Id;
  routineId?: Id;
  routineNameSnapshot?: LocalizedText;
  locationId?: Id;
  startedAt: string;
  finishedAt?: string;
  activeExerciseId?: Id;
  restTimerEndsAt?: string;
  exercises: SessionExercise[];
  notes?: string;
  /** Answered at the start of the workout; absent when skipped (ADR 0025). */
  checkIn?: ReadinessCheckIn;
  /** Answered after the session, per muscle it trained; unanswered muscles are absent (ADR 0026). */
  soreness?: Partial<Record<MuscleGroup, SorenessScore>>;
}

export interface NutrientProfile {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | null;
  sugar?: number | null;
  sodiumMg?: number | null;
  calciumMg?: number | null;
  ironMg?: number | null;
  potassiumMg?: number | null;
  magnesiumMg?: number | null;
  zincMg?: number | null;
  vitaminAMcg?: number | null;
  vitaminCMg?: number | null;
  vitaminDMcg?: number | null;
  vitaminEMg?: number | null;
  vitaminKMcg?: number | null;
  vitaminB6Mg?: number | null;
  vitaminB12Mcg?: number | null;
  folateMcg?: number | null;
}

export type FoodSource =
  | "custom"
  | "open_food_facts"
  | "usda_fdc"
  | "taiwan_fda"
  | "korea_rda"
  | "vietnamese_recipe"
  | "asian_recipe";

export type FoodTranslationStatus = "unreviewed" | "generated" | "reviewed";

export type AsianCuisine =
  | "vietnamese"
  | "chinese"
  | "japanese"
  | "korean"
  | "thai"
  | "taiwanese"
  | "indian"
  | "southeast_asian";

export interface FoodItem {
  id: Id;
  name: LocalizedText;
  aliases?: string[];
  brand?: string;
  barcode?: string;
  servingLabel?: string;
  servingGrams?: number;
  per100g: NutrientProfile;
  source: FoodSource;
  sourceFoodId?: string;
  sourceUrl?: string;
  sourceDatasetId?: string;
  sourceDatasetVersion?: string;
  sourceLicenseId?: string;
  translationStatus?: FoodTranslationStatus;
  translationReviewedAt?: string;
  dataQuality?: "complete" | "partial" | "estimated_recipe";
  updatedAt: string;
}

export interface MealEntry {
  id: Id;
  date: string;
  meal: "breakfast" | "lunch" | "dinner" | "snack";
  foodId: Id;
  foodNameSnapshot: LocalizedText;
  grams: number;
  nutrientsSnapshot: NutrientProfile;
  sourceMealPlanId?: Id;
  sourcePlannedMealId?: Id;
  createdAt: string;
}

export interface RecipeIngredient {
  id: Id;
  foodId: Id;
  foodNameSnapshot: LocalizedText;
  grams: number;
  nutrientsPer100gSnapshot: NutrientProfile;
}

export interface Recipe {
  id: Id;
  name: LocalizedText;
  ingredients: RecipeIngredient[];
  yieldGrams: number;
  servings?: number;
  createdAt: string;
  updatedAt: string;
}

export interface WaterEntry {
  id: Id;
  date: string;
  amountMl: number;
  createdAt: string;
}

export interface FoodPreference {
  id: Id;
  foodId: Id;
  favorite: boolean;
  defaultServingGrams?: number;
  lastUsedAt?: string;
  useCount: number;
}

export const FOOD_GROUP_IDS = [
  "starch", "meat", "seafood", "eggs", "plant_protein",
  "vegetables", "fruit", "dairy", "fats", "seasonings"
] as const;

export type FoodGroupId = typeof FOOD_GROUP_IDS[number];

interface PantryItemBase {
  id: Id;
  availableGrams?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PantryFoodItem extends PantryItemBase {
  kind: "food";
  foodId: Id;
  foodNameSnapshot: LocalizedText;
  groupId?: FoodGroupId;
}

export interface PantryFoodGroupItem extends PantryItemBase {
  kind: "group";
  groupId: FoodGroupId;
  groupNameSnapshot: LocalizedText;
}

export type PantryItem = PantryFoodItem | PantryFoodGroupItem;

export type MealPlanDurationDays = 1 | 7;

export type MealPlanWarningCode =
  | "insufficient_candidates"
  | "partial_plan"
  | "target_out_of_range"
  | "missing_pantry"
  | "unknown_nutrients"
  | "stale_target";

export interface MealPlanTargetSnapshot {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  formulaVersion: number;
  confirmedAt?: string;
  source?: "estimated" | "manual" | "legacy";
}

export interface MealPlanFiltersSnapshot {
  includeSnack: boolean;
  cuisines: AsianCuisine[];
  dietaryTags: string[];
  excludedAllergens: string[];
  seed: string;
}

export interface MealPlanRequest {
  durationDays?: MealPlanDurationDays;
  includeSnack: boolean;
  startDate?: string;
  target: MealPlanTargetSnapshot;
  cuisines?: AsianCuisine[];
  dietaryTags?: string[];
  excludedAllergens?: string[];
  seed?: string;
}

export interface PlannedMealIngredient {
  foodId: Id;
  nameSnapshot: LocalizedText;
  grams: number;
  groupId: FoodGroupId;
  required: boolean;
  availableGrams?: number;
  missingGrams: number;
  nutrientsPer100gSnapshot?: NutrientProfile;
}

export interface PlannedMeal {
  id: Id;
  dayIndex: number;
  meal: MealEntry["meal"];
  recipeId: Id;
  recipeNameSnapshot: LocalizedText;
  cuisine: AsianCuisine;
  servingGrams: number;
  nutrientsSnapshot: NutrientProfile;
  ingredientSnapshots: PlannedMealIngredient[];
  sourcePackVersion: string;
}

export interface MealPlanDay {
  dayIndex: number;
  date?: string;
  meals: PlannedMeal[];
  totalsSnapshot: NutrientProfile;
}

export interface MealPlanShoppingItem {
  foodId: Id;
  nameSnapshot: LocalizedText;
  groupId: FoodGroupId;
  missingGrams: number;
}

export interface MealPlanWarning {
  code: MealPlanWarningCode;
  message: LocalizedText;
  dayIndex?: number;
  meal?: MealEntry["meal"];
}

export interface GeneratedMealPlan {
  durationDays: MealPlanDurationDays;
  startDate?: string;
  targetSnapshot: MealPlanTargetSnapshot;
  filtersSnapshot: MealPlanFiltersSnapshot;
  days: MealPlanDay[];
  shoppingListSnapshot: MealPlanShoppingItem[];
  warnings: MealPlanWarning[];
  algorithmVersion: number;
  sourcePackVersion: string;
}

export interface SavedMealPlan extends GeneratedMealPlan {
  id: Id;
  name: LocalizedText;
  createdAt: string;
  updatedAt: string;
}

export interface NutritionPackManifest {
  id: "gym-local-nutrition";
  version: string;
  schemaVersion: number;
  createdAt: string;
  minimumAppVersion: string;
  fileName: string;
  downloadUrl: string;
  sizeBytes: number;
  sha256: string;
  foodCount: number;
  aliasCount: number;
  vietnameseRecipeCount: number;
  foodGroupCount?: number;
  recipeIngredientCount?: number;
  vietnameseDisplayFoodCount?: number;
  activeRecipeCount?: number;
  deprecatedRecipeCount?: number;
  recipeStepCount?: number;
  cuisineCounts?: Partial<Record<AsianCuisine, number>>;
  sources: Array<{
    id: string;
    label: string;
    url: string;
    licenseId: string;
    licenseUrl: string;
    retrievedAt: string;
  }>;
}

export interface NutritionPackRecord {
  id: "nutrition-pack";
  version?: string;
  schemaVersion?: number;
  status: "not_installed" | "downloading" | "installing" | "ready" | "error";
  bytesDownloaded: number;
  totalBytes?: number;
  installedAt?: string;
  checksum?: string;
  foodCount?: number;
  aliasCount?: number;
  vietnameseRecipeCount?: number;
  foodGroupCount?: number;
  recipeIngredientCount?: number;
  vietnameseDisplayFoodCount?: number;
  activeRecipeCount?: number;
  deprecatedRecipeCount?: number;
  recipeStepCount?: number;
  cuisineCounts?: Partial<Record<AsianCuisine, number>>;
  error?: string;
  active?: InstalledNutritionPack;
  previous?: InstalledNutritionPack;
  operation?: NutritionPackOperation;
}

export interface InstalledNutritionPack {
  version: string;
  schemaVersion?: number;
  fileName: string;
  checksum: string;
  installedAt: string;
  foodCount?: number;
  aliasCount?: number;
  vietnameseRecipeCount?: number;
  foodGroupCount?: number;
  recipeIngredientCount?: number;
  vietnameseDisplayFoodCount?: number;
  activeRecipeCount?: number;
  deprecatedRecipeCount?: number;
  recipeStepCount?: number;
  cuisineCounts?: Partial<Record<AsianCuisine, number>>;
}

export interface NutritionPackOperation {
  id: Id;
  kind: "install" | "update" | "remove";
  status: "downloading" | "validating" | "activating" | "failed";
  bytesDownloaded: number;
  totalBytes?: number;
  startedAt: string;
  errorCode?: string;
}

export interface NutritionTarget {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
  formulaVersion: number;
  confirmedAt?: string;
  source?: "estimated" | "manual" | "legacy";
  basis?: {
    biologicalSex: "female" | "male";
    age: number;
    heightCm: number;
    weightKg: number;
    activityFactor: 1.2 | 1.375 | 1.55 | 1.725 | 1.9;
    goal: Goal;
  };
  calculatedAt?: string;
}

export interface BodyMetric {
  id: Id;
  date: string;
  weightKg?: number;
  waistCm?: number;
  chestCm?: number;
  hipsCm?: number;
  armCm?: number;
  thighCm?: number;
}

export interface Profile {
  id: Id;
  displayName: string;
  locale: "vi" | "en";
  units: "metric" | "imperial";
  goal: Goal;
  experience: Difficulty;
  daysPerWeek: number;
  workoutRestSeconds?: number;
  age?: number;
  biologicalSex?: "female" | "male" | "unspecified";
  heightCm?: number;
  weightKg?: number;
  activityFactor?: 1.2 | 1.375 | 1.55 | 1.725 | 1.9;
  nutritionTarget?: NutritionTarget;
  locations: TrainingLocation[];
  activeLocationId?: Id;
  onboardingComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: "app";
  catalogVersion: number;
  dbSchemaVersion: number;
  routineTemplateVersion: number;
  nutritionFormulaVersion: number;
  backupVersion: number;
  lastBackupAt?: string;
  activeSessionId?: Id;
  activeProgramId?: Id;
  storagePersistenceRequestedAt?: string;
  storagePersistenceGranted?: boolean;
}

export interface PersonalDataSnapshot {
  profile?: Profile;
  routines: Routine[];
  programs: Program[];
  sessions: WorkoutSession[];
  foods: FoodItem[];
  meals: MealEntry[];
  recipes: Recipe[];
  waterEntries: WaterEntry[];
  foodPreferences: FoodPreference[];
  pantryItems: PantryItem[];
  mealPlans: SavedMealPlan[];
  bodyMetrics: BodyMetric[];
  customMovements: Movement[];
  customVariants: ExerciseVariant[];
  settings: AppSettings;
}

export interface RecoveryPoint {
  id: Id;
  reason: "before_restore";
  createdAt: string;
  snapshot: PersonalDataSnapshot;
}

export interface BackupPayload {
  manifest: {
    appVersion: string;
    backupVersion: number;
    exportedAt: string;
    checksum?: string;
    format?: "gym-local-backup";
    dbSchemaVersion?: number;
    dataBytes?: number;
    counts?: Partial<Record<keyof Omit<PersonalDataSnapshot, "profile" | "settings">, number>>;
  };
  data: PersonalDataSnapshot;
}

export const CUSTOM_MOVEMENT_ID_PREFIX = "custom_movement_";
export const CUSTOM_VARIANT_ID_PREFIX = "custom_variant_";

export const APP_VERSIONS = {
  app: "0.7.0",
  database: 6,
  catalog: 3,
  routines: 2,
  nutritionFormula: 2,
  backup: 6,
  minimumNutritionPackSchema: 1,
  nutritionPackSchema: 3
} as const;

export function createId(prefix: string): Id {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}_${id}`;
}
