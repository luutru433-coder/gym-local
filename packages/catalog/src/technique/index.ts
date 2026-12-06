import type { EquipmentType, ExerciseTechnique } from "@gym/contracts";
import { citeTechnique, type TechniqueGuide } from "./compose";
import type { TechniqueReference } from "./references";

export { blendPose, markPoint, measureAngle, resolvePose, shownAngle } from "./figure";
export type { Joints, Point } from "./figure";
export { TECHNIQUE_REFERENCE_SOURCES } from "./references";
export type { TechniqueGuide } from "./compose";

type Group = () => Promise<TechniqueGuide[]>;
type GuideData = { references: Record<string, readonly TechniqueReference[]>; guides: TechniqueGuide[] };

const chest = () => import("./movements/chest-press").then((module) => module.chestPressTechniques);
const compound = () => import("./movements/compound").then((module) => module.compoundTechniques);
const upper = () => import("./movements/upper").then((module) => module.upperTechniques);
const arms = () => import("./movements/arms").then((module) => module.armTechniques);
const lower = () => import("./movements/lower").then((module) => module.lowerTechniques);

function group(load: () => Promise<GuideData>, ...loadOriginals: (() => Promise<ExerciseTechnique[]>)[]): Group {
  let pending: ReturnType<Group> | undefined;
  return () => pending ??= Promise.all([load(), ...loadOriginals.map((originals) => originals())]).then(([data, ...originals]) => [
    ...data.guides,
    ...originals.flat().filter((guide) => Object.hasOwn(data.references, guide.movementId))
      .map((guide) => citeTechnique(guide, data.references[guide.movementId]))
  ]);
}

const pressGuides = group(() => import("./press-guides").then((module) => module.pressGuides), chest, upper);
const pullGuides = group(() => import("./pull-guides").then((module) => module.pullGuides), compound, upper);
const shoulderGuides = group(() => import("./shoulder-guides").then((module) => module.shoulderGuides), compound, upper);
const armGuides = group(() => import("./arm-guides").then((module) => module.armGuides), arms);
const squatGuides = group(() => import("./squat-guides").then((module) => module.squatGuides), compound, lower);
const hingeGuides = group(() => import("./hinge-guides").then((module) => module.hingeGuides), compound, lower);
const legGuides = group(() => import("./leg-guides").then((module) => module.legGuides), lower);
const coreGuides = group(() => import("./core-guides").then((module) => module.coreGuides), lower);

export const TECHNIQUE_GROUPS: Record<string, Group> = {
  chest_press: pressGuides, incline_chest_press: pressGuides, chest_fly: pressGuides, push_up: pressGuides, dip: pressGuides,
  lat_pulldown: pullGuides, pull_up: pullGuides, horizontal_row: pullGuides, one_arm_row: pullGuides, pullover: pullGuides,
  face_pull: pullGuides, back_extension: pullGuides,
  overhead_press: shoulderGuides, lateral_raise: shoulderGuides, rear_delt_fly: shoulderGuides, front_raise: shoulderGuides,
  upright_row: shoulderGuides, shrug: shoulderGuides,
  biceps_curl: armGuides, hammer_curl: armGuides, preacher_curl: armGuides, reverse_curl: armGuides, triceps_pushdown: armGuides,
  overhead_triceps_extension: armGuides, triceps_press: armGuides, triceps_kickback: armGuides,
  squat: squatGuides, leg_press: squatGuides, split_squat: squatGuides, lunge: squatGuides, step_up: squatGuides,
  deadlift: hingeGuides, romanian_deadlift: hingeGuides, hip_thrust: hingeGuides, good_morning: hingeGuides, nordic_curl: hingeGuides,
  leg_curl: legGuides, leg_extension: legGuides, glute_kickback: legGuides, hip_abduction: legGuides, hip_adduction: legGuides,
  standing_calf_raise: legGuides, seated_calf_raise: legGuides,
  plank: coreGuides, crunch: coreGuides, leg_raise: coreGuides, rotation: coreGuides, anti_rotation: coreGuides,
  side_bend: coreGuides, farmer_carry: coreGuides
};

export async function loadExerciseTechnique(variantId: string): Promise<TechniqueGuide | undefined> {
  const [movementId, equipment, extra] = variantId.split("__");
  if (!equipment || extra !== undefined) return undefined;
  const group = Object.hasOwn(TECHNIQUE_GROUPS, movementId) ? TECHNIQUE_GROUPS[movementId] : undefined;
  if (!group) return undefined;
  return (await group()).find((technique) => technique.movementId === movementId && technique.equipment.includes(equipment as EquipmentType));
}
