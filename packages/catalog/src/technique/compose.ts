import type { EquipmentType, ExerciseTechnique, LocalizedText, TechniqueFigure, TechniqueLimb, TechniquePose } from "@gym/contracts";
import { at, cue, reviewed, stepTitle, t } from "./movements/shared";
import { breathingReference, type TechniqueReference } from "./references";

export type TechniqueGuide = ExerciseTechnique & { references: readonly TechniqueReference[] };
type Limb = [number, number];
type Position = "stand" | "sit" | "bench" | "incline" | "hinge" | "hang" | "floor" | "supine" | "kneel" | "prone" | "split" | "side" | "front" | "step" | "kneeStation" | "hipThrust";
type Joint = "wrist" | "elbow" | "shoulder" | "hip" | "knee" | "ankle" | "spine";
type Mistake = [title: LocalizedText, fix: LocalizedText];
type Motion = {
  position: Position;
  joint: Joint;
  start: Limb;
  end: Limb;
  error: Limb;
  legs?: [Limb, Limb];
  trailingLeg?: [Limb, Limb];
  trunk?: [number, number];
  hold?: boolean;
  bilateral?: boolean;
  lowerFirst?: boolean;
  foot?: [number, number];
  pose?: Partial<TechniquePose>;
  errors?: [Partial<TechniquePose>, Partial<TechniquePose>];
};

type Gear = {
  setup: LocalizedText;
  action: LocalizedText;
  effort?: LocalizedText;
  control?: LocalizedText;
  position?: Position;
  anchor?: keyof typeof anchors;
  attachment?: Joint;
  motion?: Partial<Motion>;
};

export type Family = {
  references: readonly TechniqueReference[];
  motion: Motion;
  setup: LocalizedText;
  effort: LocalizedText;
  control: LocalizedText;
  mistakes: [Mistake, Mistake];
  gear: Partial<Record<EquipmentType, Gear>>;
};

export const gear = (setup: LocalizedText, action: LocalizedText, position?: Position, anchor?: Gear["anchor"], motion?: Partial<Motion>): Gear =>
  ({ setup, action, position, anchor, motion });

export const mistake = (viTitle: string, enTitle: string, viFix: string, enFix: string): Mistake =>
  [t(viTitle, enTitle), t(viFix, enFix)];

const seatedPad: TechniqueFigure["pads"] = [[68, 104, 57, 5], [89, 109, 6, 42]];
const seatBack: TechniqueFigure["pads"] = [...seatedPad, [69, 60, 6, 43]];
const flatPad: TechniqueFigure["pads"] = [[36, 103, 92, 6], [72, 110, 6, 42]];
const anchors = { low: [175, 151], mid: [175, 65], high: [161, 13], behind: [26, 76], behindHigh: [27, 16], behindLow: [22, 151], foot: [101, 151], boxFoot: [143, 128] } satisfies Record<string, [number, number]>;
const grips: Partial<Record<EquipmentType, "bar" | "dumbbell" | "handle">> = {
  barbell: "bar", smith: "bar", dumbbell: "dumbbell", kettlebell: "dumbbell", trap_bar: "bar", cable: "handle", resistance_band: "handle", machine: "handle"
};

function body(position: Position): { pose: TechniquePose; frame: Omit<TechniqueFigure, "poses"> } {
  const standing: TechniquePose = { pin: ["ankle", 97, 148], torso: 90, arm: [-87, -88], leg: [-91, -89] };
  const frame: Omit<TechniqueFigure, "poses"> = { view: "side", floor: 152, box: [5, -45, 190, 207] };
  switch (position) {
    case "sit": return { frame: { ...frame, pads: seatBack }, pose: { ...standing, pin: undefined, hip: [83, 96], leg: [-10, -85], scale: { shin: 1.15 } } };
    case "bench": return { frame: { ...frame, pads: flatPad }, pose: { ...standing, pin: undefined, hip: [102, 96], torso: 180, leg: [-7, -84] } };
    case "incline": return { frame: { ...frame, pads: [[104, 104, 40, 6]], lines: [[114, 105, 54, 71]] }, pose: { ...standing, pin: undefined, hip: [112, 96], torso: 150, leg: [-7, -89] } };
    case "hinge": return { frame, pose: { ...standing, torso: 35, leg: [-65, -105] } };
    case "hang": return { frame: { ...frame, floor: undefined, lines: [[76, 12, 134, 12]], box: [5, -8, 190, 208] }, pose: { ...standing, pin: ["wrist", 109, 12] } };
    case "floor": return { frame, pose: { ...standing, pin: ["ankle", 45, 147], torso: 14, leg: [-170, -174] } };
    case "supine": return { frame, pose: { ...standing, pin: undefined, hip: [94, 143], torso: 3, arm: [177, 179], leg: [-174, -176] } };
    case "kneel": return { frame, pose: { ...standing, pin: ["knee", 98, 146], leg: [-90, 180], foot: 150 } };
    case "prone": return { frame: { ...frame, pads: [[56, 113, 95, 6], [100, 119, 6, 32]] }, pose: { ...standing, pin: undefined, hip: [105, 105], torso: 0, leg: [176, 178] } };
    case "split": return { frame, pose: { ...standing, leg: [-79, -96], leg2: [-129, -77], foot2: -50 } };
    case "side": return { frame: { ...frame, view: "front" }, pose: { ...standing, pin: undefined, hip: [100, 72], arm2: [-91, -92], leg2: [-97, -90] } };
    case "front": return { frame: { ...frame, view: "front" }, pose: { ...standing, pin: undefined, hip: [100, 72] } };
    case "step": return { frame: { ...frame, pads: [[121, 128, 58, 7], [147, 135, 6, 17]] }, pose: { ...standing, pin: ["toe", 143, 128], foot2: -18 } };
    case "kneeStation": return { frame: { ...frame, pads: [[84, 15, 7, 47], [93, 44, 30, 5]], lines: [[87, 49, 87, 152]] }, pose: { ...standing, pin: undefined, hip: [93, 61], arm: [-93, 0] } };
    case "hipThrust": return { frame: { ...frame, pads: [[30, 112, 54, 6], [46, 118, 6, 34]] }, pose: { ...standing, pin: ["shoulder", 67, 106], arm: [-12, 15], leg: { to: [151, 152], bend: 1 } } };
    default: return { frame, pose: standing };
  }
}

const loc = (value: LocalizedText, joint?: string) => cue(value.vi, value.en, joint ? at(joint) : {});
const effortTitle = t("Pha dùng lực", "Effort");
const returnTitle = t("Trở về có kiểm soát", "Controlled return");
const breathing = t("Gồng nhẹ thân người; thở ra ở pha dùng lực và hít vào khi trở về có kiểm soát.", "Brace lightly; breathe out through the effort and in on the controlled return.");
const holding = t("Giữ sức căng vừa đủ nhưng vẫn thở đều; không nín thở khi giữ tư thế.", "Keep enough tension to hold the position while breathing steadily; do not hold your breath.");
const adjacentAngles = (start: Limb, end: Limb): Limb =>
  end.map((angle, i) => start[i] + ((angle - start[i] + 540) % 360) - 180) as Limb;

export function citeTechnique(original: ExerciseTechnique, references: Family["references"]): TechniqueGuide {
  return {
    ...original,
    references: [...references, breathingReference],
    setup: {
      ...original.setup,
      cues: [...original.setup.cues, loc(original.movementId === "plank" ? holding : breathing)]
    }
  };
}

function compile(movementId: string, equipment: EquipmentType, family: Family, adaptation: Gear): TechniqueGuide {
  const motion = { ...family.motion, ...adaptation.motion };
  const position = adaptation.position ?? motion.position;
  const { pose: base, frame } = body(position);
  const ankleLoad = ["leg_curl", "leg_extension", "glute_kickback", "hip_abduction", "hip_adduction", "leg_raise"].includes(movementId);
  const props: Omit<TechniqueFigure, "poses"> = {
    ...frame,
    ...(grips[equipment] && (motion.joint === "wrist" || motion.joint === "elbow" || motion.joint === "shoulder" || adaptation.anchor || equipment === "barbell" || equipment === "smith" || equipment === "trap_bar" || equipment === "dumbbell") ? {
      grip: {
        kind: grips[equipment],
        ...(ankleLoad ? { at: "ankle" } : {}),
        ...(["squat", "split_squat", "lunge", "step_up", "good_morning", "standing_calf_raise"].includes(movementId) && (equipment === "barbell" || equipment === "smith") ? { at: "shoulder" } : {}),
        ...(movementId === "seated_calf_raise" ? { at: "knee" } : {}),
        ...(movementId === "hip_thrust" ? { at: "hip" } : {}),
        ...(adaptation.attachment ? { at: adaptation.attachment, kind: "none" as const } : {})
      }
    } : {}),
    ...(adaptation.anchor ? { cable: anchors[adaptation.anchor] } : {}),
    ...(equipment === "smith" ? { lines: [...(frame.lines ?? []), [104, 2, 104, 150]] } : {})
  };
  const wristMotion = ["wrist", "elbow", "shoulder"].includes(motion.joint);
  const pose = (end: boolean, wrong = false): TechniquePose => {
    const limb: TechniqueLimb = wrong ? motion.error : end ? adjacentAngles(motion.start, motion.end) : motion.start;
    const legs = motion.legs?.[end ? 1 : 0] ?? base.leg;
    const torso = motion.trunk?.[end ? 1 : 0] ?? base.torso;
    return {
      ...base,
      torso,
      arm: wristMotion ? limb : motion.pose?.arm ?? base.arm,
      leg: wrong && motion.legs ? motion.error : wristMotion || motion.legs || position === "hipThrust" || !["ankle", "hip", "knee"].includes(motion.joint) ? legs : limb,
      ...motion.pose,
      ...(motion.trailingLeg ? { leg2: motion.trailingLeg[end ? 1 : 0] } : {}),
      ...(motion.foot ? { foot: motion.foot[end ? 1 : 0] } : {}),
      ...(motion.bilateral && position === "side" ? { leg2: limb } : {})
    };
  };
  const start = pose(false);
  const end = pose(true);
  const wrongLimb = pose(true, true);
  const wrong = motion.errors ? { ...end, ...motion.errors[0] }
    : ["spine", "ankle"].includes(motion.joint) && !motion.legs ? { ...end, arm: motion.error } : wrongLimb;
  const compensating = { ...end, ...(motion.errors?.[1] ?? { torso: (end.torso ?? 90) - 25, round: 13 }) };
  const figure = (...poses: TechniquePose[]): TechniqueFigure => ({ ...props, poses });
  const joint = motion.joint;
  const effort = {
    title: motion.hold ? stepTitle.hold : effortTitle,
    figure: motion.hold && movementId !== "farmer_carry" ? figure(end) : motion.lowerFirst ? figure(end, start) : figure(start, end),
    cues: [loc(adaptation.effort ?? family.effort, joint), loc(adaptation.action), loc(motion.hold ? holding : breathing)]
  };
  const controlledReturn = {
    title: motion.lowerFirst ? stepTitle.lower : returnTitle,
    figure: motion.lowerFirst ? figure(start, end) : figure(end, start),
    cues: [
      loc(adaptation.control ?? family.control, joint),
      loc(t("Giảm tốc trước khi đổi hướng; không thả rơi tải.", "Slow down before reversing; don't let the resistance drop.")),
      loc(t("Hít vào từ từ; giữ thân ổn định.", "Breathe in gradually while maintaining your position."))
    ]
  };
  if (motion.hold) effort.cues.push(loc(family.control));
  return {
    movementId,
    equipment: [equipment],
    ...reviewed,
    references: [...family.references, breathingReference],
    setup: { title: stepTitle.setup, figure: figure(start), cues: [loc(adaptation.setup, joint), loc(family.setup), loc(motion.hold ? holding : breathing)] },
    phases: motion.hold ? [effort] : motion.lowerFirst ? [controlledReturn, effort] : [effort, controlledReturn],
    mistakes: [
      { title: family.mistakes[0][0], fix: family.mistakes[0][1], wrong: figure(wrong), right: figure(end), mark: at(joint) },
      { title: family.mistakes[1][0], fix: family.mistakes[1][1], wrong: figure(compensating), right: figure(end), mark: at("spine") }
    ]
  };
}

export function compose(families: Record<string, Family>) {
  return {
    references: Object.fromEntries(Object.entries(families).map(([movement, family]) => [movement, family.references])),
    guides: Object.entries(families).flatMap(([movement, family]) => Object.entries(family.gear).map(([equipment, adaptation]) =>
      compile(movement, equipment as EquipmentType, family, adaptation)))
  };
}
