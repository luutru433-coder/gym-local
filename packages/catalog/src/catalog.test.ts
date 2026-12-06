import manifest from "../../../content/exercise-video-guides.json";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import photoManifest from "../../../content/exercise-reference-photos.json";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  CONTENT_SOURCES,
  EXERCISE_ANIMATIONS,
  EXERCISE_TRACKING_PROFILES,
  EXERCISE_VARIANTS,
  MOVEMENTS,
  getExerciseAnimation,
  getExerciseReferencePhotos,
  getMovementAnimation,
  getTrackingProfile,
  getVariantsForMovement,
  rankVariantsForEquipment,
  searchCatalog
} from "./index";
import { TECHNIQUE_GROUPS, TECHNIQUE_REFERENCE_SOURCES, blendPose, loadExerciseTechnique, measureAngle, resolvePose, shownAngle, type TechniqueGuide } from "./technique";
import { loadAllExerciseTechniques } from "./technique/records";
import type { TechniqueFigure, TechniqueMark } from "@gym/contracts";

describe("exercise catalog", () => {
  it("ships traceable offline reference poses for known equipment variants", async () => {
    const variants = new Set(EXERCISE_VARIANTS.map((variant) => variant.id));
    const seen = new Set<string>();
    for (const record of photoManifest.records) {
      expect(variants.has(record.variantId)).toBe(true);
      expect(seen.has(record.variantId)).toBe(false);
      seen.add(record.variantId);
      const photos = (await getExerciseReferencePhotos(record.variantId))!;
      expect(photos.source.redistributionAllowed).toBe(true);
      expect(photos.source.attribution).toBeTruthy();
      expect(photos.source.licenseUrl).toMatch(/^https:\/\//);
      for (const asset of photos.assets) {
        expect(asset.path.startsWith(`exercise-reference-photos/${record.variantId}/`)).toBe(true);
        const publicDir = existsSync("public/exercise-reference-photos") ? "public" : "../../public";
        const bytes = readFileSync(resolve(publicDir, asset.path));
        expect(createHash("sha256").update(bytes).digest("hex")).toBe(asset.sha256);
      }
    }
    expect(await getExerciseReferencePhotos("custom-example")).toBeUndefined();
  });

  it("ships the agreed core breadth", () => {
    expect(MOVEMENTS.length).toBeGreaterThanOrEqual(50);
    expect(EXERCISE_VARIANTS.length).toBeGreaterThanOrEqual(180);
  });

  it("keeps offline source assets but only serves equipment-matched demonstrations", () => {
    const reviewed = EXERCISE_VARIANTS.filter((variant) => variant.reviewStatus === "reviewed");
    expect(EXERCISE_ANIMATIONS).toHaveLength(reviewed.length);
    for (const variant of reviewed) {
      const animation = getExerciseAnimation(variant.id);
      const source = EXERCISE_ANIMATIONS.find((entry) => entry.variantId === variant.id)!;
      if (source.match !== "exact") {
        expect(animation, variant.id).toBeUndefined();
        continue;
      }
      expect(animation, variant.id).toBeDefined();
      expect(animation?.frames.length).toBeGreaterThanOrEqual(variant.id === "plank__bodyweight" ? 1 : 2);
      expect(animation?.onlineOnly).toBe(false);
      for (const frame of animation?.frames ?? []) {
        expect(["public", "../../public"].some((base) => existsSync(resolve(base, frame))), frame).toBe(true);
      }
    }
    expect(MOVEMENTS.every((movement) => getMovementAnimation(movement.id))).toBe(true);
    expect(getExerciseAnimation("chest_press__barbell")).toMatchObject({ match: "exact", frames: { length: 3 } });
    expect(getExerciseAnimation("plank__bodyweight")?.frames).toEqual(["exercise-animations/plank/frame-1.svg"]);
    expect(getExerciseAnimation("chest_press__cable")).toBeUndefined();
    expect(getExerciseAnimation("pullover__dumbbell")).toBeUndefined();
    expect(getExerciseAnimation("rear_delt_fly__resistance_band")).toBeUndefined();
    expect(getMovementAnimation("chest_press", "cable")).toBeUndefined();
    expect(getMovementAnimation("chest_press", "dumbbell")?.variantId).toBe("chest_press__dumbbell");
    expect(CONTENT_SOURCES.some((source) => source.id === "workout-guide" && source.licenseId === "cc-by-sa-4.0")).toBe(true);
  });

  it("contains the required chest press equipment alternatives", () => {
    const variants = getVariantsForMovement("chest_press");
    const equipment = variants.flatMap((variant) => variant.equipment);
    expect(equipment).toEqual(expect.arrayContaining(["machine", "cable", "dumbbell", "smith"]));
    expect(EXERCISE_VARIANTS.every((variant) => variant.media.length === 0)).toBe(true);
    expect(CONTENT_SOURCES.every((source) => source.sourcePath || source.sourceUrl?.startsWith("https://"))).toBe(true);
  });

  it("publishes only the approved mappings and keeps offline guidance for held videos", () => {
    const reviewed = EXERCISE_VARIANTS.filter((variant) => variant.reviewStatus === "reviewed");
    expect(reviewed).toHaveLength(EXERCISE_VARIANTS.length);
    expect(new Set(manifest.map((entry) => entry.variantId))).toEqual(new Set(reviewed.map((variant) => variant.id)));
    for (const entry of manifest) {
      const variant = reviewed.find((item) => item.id === entry.variantId)!;
      expect(variant.videoGuides.map((guide) => guide.videoId)).toEqual(entry.withheldReason ? [] : [entry.videoId]);
      expect(variant.instructions.length).toBeGreaterThan(0);
    }
    expect(reviewed.find((variant) => variant.id === "side_bend__machine")?.videoGuides).toEqual([]);
    expect(reviewed.find((variant) => variant.id === "squat__machine")?.videoGuides[0].title.en).toMatch(/hack squat/i);
    expect(reviewed.find((variant) => variant.id === "triceps_press__dumbbell")?.videoGuides[0].title.en).toMatch(/close grip/i);
    expect(reviewed.every((variant) => variant.videoGuides.every((guide) =>
      guide.variantId === variant.id
      && /^[A-Za-z0-9_-]{11}$/.test(guide.videoId)
      && guide.watchUrl === `https://www.youtube.com/watch?v=${guide.videoId}`
      && !guide.watchUrl.includes("/results")
      && guide.reviewStatus === "reviewed"
    ))).toBe(true);
    expect(CONTENT_SOURCES.some((source) => source.id === "youtube-video-guides" && source.licenseId === "provider-terms")).toBe(true);
  });

  it("ranks variants available at the active gym first", () => {
    const ranked = rankVariantsForEquipment("chest_press", ["cable", "dumbbell", "bench"]);
    expect(ranked.slice(0, 2).map((variant) => variant.id)).toEqual(expect.arrayContaining([
      "chest_press__cable",
      "chest_press__dumbbell"
    ]));
  });

  it("uses distance/duration logging for loaded carries", () => {
    expect(EXERCISE_VARIANTS.find((variant) => variant.id === "farmer_carry__dumbbell")?.loadEntryMode).toBe("duration_distance");
    expect(getTrackingProfile("farmer_carry__dumbbell")?.effortKind).toBe("distance_duration");
  });

  it("reviews assisted, timed, and per-hand tracking semantics explicitly", () => {
    const assistedPullUp = EXERCISE_VARIANTS.find((variant) => variant.id === "pull_up__machine");
    expect(assistedPullUp).toMatchObject({ loadEntryMode: "assisted", equipment: ["machine"] });
    expect(getTrackingProfile("pull_up__machine")).toMatchObject({
      loadEntryMode: "assisted",
      progressDirection: "lower_assistance",
      volumeMetric: "none",
      e1rmMetric: "none"
    });
    expect(getTrackingProfile("plank__bodyweight")).toMatchObject({ effortKind: "duration", volumeMetric: "none" });
    expect(getTrackingProfile("chest_press__dumbbell")).toMatchObject({
      laterality: "bilateral",
      volumeMetric: "external_load",
      volumeMultiplier: 2
    });
    expect(getTrackingProfile("one_arm_row__dumbbell")).toMatchObject({
      laterality: "unilateral",
      volumeMetric: "none"
    });
    expect(EXERCISE_VARIANTS.find((variant) => variant.id === "chest_press__cable")?.equipment).toEqual(["cable"]);
    expect(EXERCISE_VARIANTS.find((variant) => variant.id === "deadlift__barbell")?.difficulty).toBe("intermediate");
    expect(EXERCISE_VARIANTS.find((variant) => variant.id === "nordic_curl__bodyweight")?.difficulty).toBe("advanced");
    expect(new Set(EXERCISE_VARIANTS.map((variant) => variant.difficulty))).toEqual(new Set(["beginner", "intermediate", "advanced"]));
  });

  it("matches photographed setups to equipment and coaching cues", () => {
    const byId = (id: string) => EXERCISE_VARIANTS.find((variant) => variant.id === id)!;
    expect(byId("chest_fly__resistance_band").equipment).toEqual(["resistance_band"]);
    expect(byId("chest_press__resistance_band").equipment).toContain("bench");
    expect(byId("hip_thrust__bodyweight").equipment).toContain("bench");
    expect(byId("hip_thrust__machine").equipment).not.toContain("bench");
    expect(byId("hip_thrust__bodyweight").instructions.map((step) => step.en).join(" ")).not.toContain("to stand");
    const legPressSteps = byId("leg_press__machine").instructions;
    expect(legPressSteps.map((step) => step.en).join(" ")).not.toMatch(/stand|lower the hips/i);
    expect(legPressSteps.map((step) => step.vi).join(" ")).not.toMatch(/đứng lên|hạ hông/i);
    expect(legPressSteps.map((step) => step.en).join(" ")).toContain("hips against the pad");
    expect(legPressSteps.map((step) => step.vi).join(" ")).toContain("hông áp đệm");
    expect(byId("leg_extension__cable").equipment).toEqual(["cable", "bench"]);
    expect(byId("leg_extension__machine").equipment).toEqual(["machine"]);
    const machine = byId("biceps_curl__machine");
    expect(machine.instructions).toContainEqual(machine.cues[0]);
    expect(machine.cues[0].vi).toContain("trục xoay");
    expect(machine.cues[0].en).toContain("machine pivot");
    expect(byId("biceps_curl__dumbbell").cues[0].en).toContain("near the torso");
  });

  it("defines exactly one immutable tracking profile for every variant", () => {
    expect(EXERCISE_TRACKING_PROFILES).toHaveLength(EXERCISE_VARIANTS.length);
    expect(new Set(EXERCISE_TRACKING_PROFILES.map((profile) => profile.variantId)).size).toBe(EXERCISE_VARIANTS.length);
    expect(EXERCISE_VARIANTS.every((variant) => getTrackingProfile(variant.id)?.variantId === variant.id)).toBe(true);
  });

  it("matches Vietnamese search queries with or without diacritics", () => {
    const ids = (query: string) => searchCatalog(query).map((movement) => movement.id);
    expect(ids("Kéo xà")).toContain("pull_up");
    expect(ids("keo xa")).toEqual(ids("Kéo xà"));
    expect(ids("KEO XA")).toEqual(ids("Kéo xà"));
    expect(ids("keo")).toEqual(ids("kéo"));
    expect(ids("day nguc")).toContain("chest_press");
    expect(ids("  pull-up ")).toContain("pull_up");
  });
});

describe("exercise technique figures", () => {
  const variantIds = new Set(EXERCISE_VARIANTS.map((variant) => variant.id));
  let techniques: TechniqueGuide[];
  beforeAll(async () => { techniques = await loadAllExerciseTechniques(); });
  const figuresOf = (technique: TechniqueGuide): [TechniqueFigure, TechniqueMark[]][] => [
    [technique.setup.figure, technique.setup.cues],
    ...technique.phases.map((phase): [TechniqueFigure, TechniqueMark[]] => [phase.figure, phase.cues]),
    ...technique.mistakes.flatMap((mistake): [TechniqueFigure, TechniqueMark[]][] => [
      [mistake.wrong, mistake.mark ? [mistake.mark] : []],
      [mistake.right, mistake.mark ? [mistake.mark] : []]
    ])
  ];

  it("covers all 50 movements and all 199 exact built-in variants, each once", async () => {
    expect(variantIds.size).toBe(199);
    expect(MOVEMENTS).toHaveLength(50);
    const keys = techniques.flatMap((technique) => technique.equipment.map((equipment) => `${technique.movementId}__${equipment}`));
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(keys)).toEqual(variantIds);
    expect(Object.keys(TECHNIQUE_GROUPS).sort()).toEqual(MOVEMENTS.map((movement) => movement.id).sort());
    for (const key of keys) {
      const [movementId, equipment] = key.split("__");
      expect(await loadExerciseTechnique(key), key).toMatchObject({ movementId, equipment: [equipment] });
    }
    expect(await loadExerciseTechnique("chest_press__cable")).toMatchObject({ equipment: ["cable"] });
    for (const id of ["chest_press__smith", "squat__dumbbell", "pull_up__resistance_band", "lat_pulldown__machine", "face_pull__resistance_band", "standing_calf_raise__machine"]) {
      expect(await loadExerciseTechnique(id), id).toMatchObject({ equipment: [id.split("__")[1]] });
    }
    expect(await loadExerciseTechnique("custom-123")).toBeUndefined();
    expect(await loadExerciseTechnique("chest_press__trap_bar")).toBeUndefined();
    expect(await loadExerciseTechnique("chest_press__barbell__bench")).toBeUndefined();
  });

  it("gives every technique localized setup, breathing, execution and illustrated fixes with editorial references", () => {
    const sourceIds = new Set(CONTENT_SOURCES.map((source) => source.id));
    let vietnameseOnly = 0;
    for (const technique of techniques) {
      const id = `${technique.movementId}/${technique.equipment[0]}`;
      expect(sourceIds.has(technique.sourceId), id).toBe(true);
      expect(technique.sourceId, id).toBe("gym-local-original");
      expect(technique.references.length, id).toBeGreaterThan(0);
      for (const reference of technique.references) {
        expect(Object.hasOwn(TECHNIQUE_REFERENCE_SOURCES, reference.source), id).toBe(true);
        expect(reference.section.trim(), id).not.toBe("");
        const url = new URL(reference.url);
        expect(url.protocol, id).toBe("https:");
        expect(url.hostname, id).toBe(new URL(TECHNIQUE_REFERENCE_SOURCES[reference.source].url).hostname);
      }
      expect(technique.setup.cues.length, id).toBeGreaterThanOrEqual(3);
      expect(technique.phases.length, id).toBeGreaterThanOrEqual(1);
      expect(technique.phases.every((phase) => phase.cues.length >= 3), id).toBe(true);
      expect(technique.mistakes.length, id).toBeGreaterThanOrEqual(2);
      const cues = [technique.setup, ...technique.phases].flatMap((step) => step.cues);
      expect(cues.some(({ text }) => /thở|hít/.test(text.vi)), id).toBe(true);
      const texts = [
        technique.setup.title,
        ...technique.setup.cues.map((cue) => cue.text),
        ...technique.phases.flatMap((phase) => [phase.title, ...phase.cues.map((cue) => cue.text)]),
        ...technique.mistakes.flatMap((mistake) => [mistake.title, mistake.fix])
      ];
      for (const text of texts) {
        expect(text.vi.trim().length, id).toBeGreaterThan(0);
        expect(text.en.trim().length, id).toBeGreaterThan(0);
      }
      if (technique.setup.title.en === technique.setup.title.vi) {
        vietnameseOnly++;
        expect(texts.every(({ vi, en }) => vi === en), id).toBe(true);
      } else {
        expect(cues.some(({ text }) => /breath|inhale|exhale/i.test(text.en)), id).toBe(true);
      }
    }
    expect(vietnameseOnly).toBe(159);
  });

  it("resolves every pose and every mark to finite joint positions", () => {
    for (const technique of techniques) {
      for (const [figure, marks] of figuresOf(technique)) {
        expect(figure.poses.length).toBeGreaterThanOrEqual(1);
        const joints = figure.poses.map((pose) => resolvePose(pose, figure.view));
        for (const resolved of joints) {
          for (const point of Object.values(resolved)) expect(point.every(Number.isFinite), technique.movementId).toBe(true);
        }
        const last = joints[joints.length - 1];
        for (const mark of marks) {
          if (mark.at) expect(last[mark.at], `${technique.movementId} ${mark.at}`).toBeDefined();
          if (mark.angle) {
            expect(last[mark.angle[1]], `${technique.movementId} ${mark.angle[1]}`).toBeDefined();
            expect(Number.isFinite(measureAngle(last, mark.angle)), `${technique.movementId} ${mark.angle.join("-")}`).toBe(true);
          }
        }
      }
    }
  });

  it("shows a wrong pose that differs from the right one", () => {
    for (const technique of techniques) {
      for (const mistake of technique.mistakes) {
        expect(JSON.stringify(mistake.wrong), `${technique.movementId}: ${mistake.title.en}`).not.toBe(JSON.stringify(mistake.right));
      }
    }
  });

  it("coaches forward resistance for standing cable chest presses and distinguishes the two incline paths", async () => {
    const cable = EXERCISE_VARIANTS.find(({ id }) => id === "chest_press__cable")!;
    expect(cable.instructions.map(({ en }) => en).join(" ")).toContain("press the handles forward");
    expect(cable.instructions.map(({ en }) => en).join(" ")).not.toContain("while lowering");
    const bar = (await loadExerciseTechnique("incline_chest_press__barbell"))!;
    const dumbbells = (await loadExerciseTechnique("incline_chest_press__dumbbell"))!;
    expect(bar.phases.flatMap(({ cues }) => cues.map(({ text }) => text.en)).join(" ")).toContain("up and slightly back");
    expect(dumbbells.phases.flatMap(({ cues }) => cues.map(({ text }) => text.en)).join(" ")).toContain("up and slightly inward");
  });

  it.each(["resistance_band", "smith"])("bends on lowering and straightens on effort for %s push-ups", async (equipment) => {
    const guide = (await loadExerciseTechnique(`push_up__${equipment}`))!;
    const [lowering, effort] = guide.phases;
    const elbowAngles = ({ figure }: typeof lowering) =>
      figure.poses.map((pose) => measureAngle(resolvePose(pose, figure.view), ["shoulder", "elbow", "wrist"]));
    const [straight, bent] = elbowAngles(lowering);
    expect(straight).toBeGreaterThan(155);
    expect(bent).toBeLessThan(125);
    expect(elbowAngles(effort)).toEqual([bent, straight]);
  });

  it.each([
    ["leg_curl__cable", "ankle2", "ankle"],
    ["glute_kickback__cable", "ankle2", "ankle"],
    ["glute_kickback__bodyweight", "knee2", "knee"],
    ["leg_raise__machine", "hip", "knee"],
    ["step_up__resistance_band", "toe", "toe2"]
  ])("keeps the support fixed while the working limb moves for %s", async (id, support, moving) => {
    const { figure } = (await loadExerciseTechnique(id))!.phases[0];
    const [start, end] = figure.poses.map((pose) => resolvePose(pose, figure.view));
    expect(end[support][0]).toBeCloseTo(start[support][0]);
    expect(end[support][1]).toBeCloseTo(start[support][1]);
    expect(end[moving][1]).toBeLessThan(start[moving][1] - 10);
    expect(end[moving][1]).toBeLessThan(figure.floor!);
  });

  it.each(["bodyweight", "dumbbell", "barbell", "resistance_band"])("clears the box without trailing knee hyperextension throughout %s step-ups", async (equipment) => {
    const { phases } = (await loadExerciseTechnique(`step_up__${equipment}`))!;
    for (const [phase, { figure }] of phases.entries()) {
      const [left, top] = figure.pads![0];
      const [from, to] = figure.poses;
      for (let frame = 0; frame <= 40; frame += 1) {
        const { hip, knee2, ankle2, toe2 } = resolvePose(blendPose(from, to, frame / 40), figure.view);
        expect(Math.max(hip[1], knee2[1])).toBeLessThan(top - 3);
        expect(Math.max(knee2[0], ankle2[0], toe2[0])).toBeLessThan(left - 3);
        const thigh = [knee2[0] - hip[0], knee2[1] - hip[1]];
        const shin = [ankle2[0] - knee2[0], ankle2[1] - knee2[1]];
        const flexion = thigh[0] * shin[1] - thigh[1] * shin[0];
        expect(flexion).toBeGreaterThanOrEqual(-1e-6);
        if (frame === (phase === 0 ? 40 : 0)) expect(flexion).toBeGreaterThan(0);
      }
    }
  });

  it.each(["smith", "resistance_band", "barbell"])("coaches a consistent step direction for %s lunges", async (equipment) => {
    const guide = (await loadExerciseTechnique(`lunge__${equipment}`))!;
    const text = [guide.setup, ...guide.phases].flatMap(({ cues }) => cues.map((cue) => cue.text.vi)).join(" ");
    if (equipment === "barbell") {
      expect(text).toContain("Bước tới");
    } else {
      expect(text).toMatch(/chân trước tại chỗ.*bước chân kia lùi/);
      expect(text).not.toMatch(/bước tới/i);
    }
  });

  it.each(["dumbbell", "smith", "machine", "resistance_band"])("raises the hip around fixed supports for %s hip thrusts", async (equipment) => {
    const { figure } = (await loadExerciseTechnique(`hip_thrust__${equipment}`))!.phases[0];
    const [start, end] = figure.poses.map((pose) => resolvePose(pose, figure.view));
    for (const support of ["shoulder", "ankle", "toe"]) {
      expect(end[support][0]).toBeCloseTo(start[support][0]);
      expect(end[support][1]).toBeCloseTo(start[support][1]);
    }
    expect(end.hip[1]).toBeLessThan(start.hip[1] - 15);
    expect(measureAngle(end, ["shoulder", "hip", "knee"])).toBeGreaterThan(165);
  });

  it.each(["standing_calf_raise__smith", "seated_calf_raise__machine"])("pivots at a planted forefoot for %s", async (id) => {
    const { figure } = (await loadExerciseTechnique(id))!.phases[0];
    const [start, end] = figure.poses.map((pose) => resolvePose(pose, figure.view));
    expect(end.toe[0]).toBeCloseTo(start.toe[0]);
    expect(end.toe[1]).toBeCloseTo(figure.floor!);
    expect(start.toe[1]).toBeCloseTo(figure.floor!);
    expect(end.ankle[1]).toBeLessThan(start.ankle[1] - 5);
    expect(measureAngle(end, ["knee", "ankle", "toe"])).toBeGreaterThan(measureAngle(start, ["knee", "ankle", "toe"]) + 40);
  });

  it("anchors Nordic assistance behind the athlete and attaches it to the chest in every diagram", async () => {
    const guide = (await loadExerciseTechnique("nordic_curl__resistance_band"))!;
    for (const [figure] of figuresOf(guide)) {
      expect(figure.grip).toEqual({ at: "spine", kind: "none" });
      for (const pose of figure.poses) {
        const { spine } = resolvePose(pose, figure.view);
        expect(figure.cable![0]).toBeLessThan(spine[0]);
        expect(figure.cable![1]).toBeLessThan(spine[1]);
      }
    }
  });

  it.each(["bodyweight", "machine", "resistance_band"])("keeps the falling Nordic curl pose inside the %s viewBox", async (equipment) => {
    const guide = (await loadExerciseTechnique(`nordic_curl__${equipment}`))!;
    const { wrong } = guide.mistakes.find(({ title }) => title.vi === "Rơi tự do về sàn")!;
    const [x, y, width, height] = wrong.box!;
    const joints = resolvePose(wrong.poses[0], wrong.view);
    for (const [joint, [jointX, jointY]] of Object.entries(joints)) {
      const margin = joint === "head" ? 10 : 4;
      expect(jointX).toBeGreaterThan(x + margin);
      expect(jointX).toBeLessThan(x + width - margin);
      expect(jointY).toBeGreaterThan(y + margin);
      expect(jointY).toBeLessThan(y + height - margin);
    }
  });

  it("keeps the rear chest press pulley and handles aligned at chest height", async () => {
    const guide = (await loadExerciseTechnique("chest_press__cable"))!;
    for (const { figure } of [guide.setup, ...guide.phases]) {
      const [anchorX, anchorY] = figure.cable!;
      for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
        const pose = blendPose(figure.poses[0], figure.poses.at(-1)!, progress);
        const { shoulder, spine, wrist } = resolvePose(pose, figure.view);
        expect(anchorX).toBeLessThan(shoulder[0]);
        expect(anchorY).toBeGreaterThan(shoulder[1]);
        expect(anchorY).toBeLessThan(spine[1]);
        expect(wrist[0]).toBeGreaterThan(shoulder[0]);
        expect(Math.abs(anchorY - wrist[1])).toBeLessThan(2);
      }
    }
  });

  it("measures angles from the pose instead of storing them", () => {
    const straight = resolvePose({ hip: [100, 100], torso: 90, arm: [-90, -90], leg: [-90, -90] }, "side");
    const bent = resolvePose({ hip: [100, 100], torso: 90, arm: [-90, 0], leg: [0, -90] }, "side");
    expect(shownAngle(measureAngle(straight, ["shoulder", "elbow", "wrist"]))).toBe(180);
    expect(shownAngle(measureAngle(bent, ["shoulder", "elbow", "wrist"]))).toBe(90);
    expect(shownAngle(measureAngle(bent, ["hip", "knee", "ankle"]))).toBe(90);
    const halfway = resolvePose(blendPose({ hip: [100, 100], torso: 90, arm: [-90, -90], leg: [-90, -90] }, { hip: [100, 100], torso: 90, arm: [-90, 0], leg: [0, -90] }, 0.5), "side");
    expect(shownAngle(measureAngle(halfway, ["shoulder", "elbow", "wrist"]))).toBe(135);
    expect(shownAngle(92.4)).toBe(90);
  });
});
