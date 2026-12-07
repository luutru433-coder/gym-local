import { describe, expect, it, vi } from "vitest";
import { cloneRoutineTemplate } from "@gym/workouts";
import { buildCustomExercise } from "@gym/catalog/custom";
import { copyRoutinePlan, exportRoutinePlan, readRoutinePlan } from "./index";

function fixture() {
  const routine = cloneRoutineTemplate("tpl_full_body_a");
  const { movement, variant } = buildCustomExercise({ name: "My press", primaryMuscle: "chest", secondaryMuscles: [], equipment: "dumbbell", loadEntryMode: "per_hand" });
  routine.items.push({ ...routine.items[0], id: "custom-item", movementId: movement.id, preferredVariantId: variant.id, supersetGroup: "A", note: "Slow descent" });
  return { routine, movement, variant };
}

describe("routine-only files", () => {
  it("round-trips targets, equipment, supersets and custom text without personal metadata or media", () => {
    const { routine, movement, variant } = fixture();
    const text = exportRoutinePlan([{ ...routine, profile: { name: "PRIVATE" }, items: routine.items.map((item) => ({ ...item, session: "PRIVATE", sets: item.sets.map((set) => ({ ...set, weightKg: 99, completedAt: "PRIVATE" })) })) } as typeof routine], [movement], [{ ...variant, media: [{ url: "PRIVATE" }] } as typeof variant]);
    expect(text).not.toContain("PRIVATE");
    expect(text).not.toContain('"weightKg"');
    expect(text).not.toContain('"media"');
    const plan = readRoutinePlan(text);
    expect(plan.routines[0].items.at(-1)).toMatchObject({ preferredVariantId: variant.id, supersetGroup: "A", note: "Slow descent" });
    expect(plan.routines[0].items[0].sets).toEqual(routine.items[0].sets);
    expect(plan.customVariants[0]).toMatchObject({ loadEntryMode: "per_hand", media: [], sourceIds: [] });
  });
  it("creates independent copies while preserving built-in IDs and remapping custom exercise references", () => {
    const { routine, movement, variant } = fixture();
    const plan = readRoutinePlan(exportRoutinePlan([routine], [movement], [variant]));
    const first = copyRoutinePlan(plan);
    const second = copyRoutinePlan(plan);
    expect(first.routines[0].id).not.toBe(routine.id);
    expect(first.routines[0].id).not.toBe(second.routines[0].id);
    expect(first.routines[0].sourceTemplateId).toBeUndefined();
    expect(first.routines[0].items[0].preferredVariantId).toBe(routine.items[0].preferredVariantId);
    expect(first.routines[0].items[0].sets[0].id).not.toBe(routine.items[0].sets[0].id);
    expect(first.routines[0].items.at(-1)).toMatchObject({ movementId: first.customMovements[0].id, preferredVariantId: first.customVariants[0].id });
    expect(first.customVariants[0].movementId).toBe(first.customMovements[0].id);
    expect(plan.routines[0].id).toBe(routine.id);
  });
  it("rejects backups, future versions, malformed numbers, catalog collisions and missing or mismatched references", () => {
    const { routine, movement, variant } = fixture();
    const valid = JSON.parse(exportRoutinePlan([routine], [movement], [variant]));
    for (const change of [
      { format: "gym-local-backup" }, { version: 2 }, { sessions: [] }, { routines: [] },
      { customVariants: [] }, { customMovements: [{ ...movement, id: "squat" }] },
      { customVariants: [{ ...variant, id: "squat__barbell" }] },
      { routines: [{ ...routine, items: [{ ...routine.items[0], movementId: "wrong" }] }] },
      { routines: [{ ...routine, items: [{ ...routine.items[0], restSeconds: -1 }] }] }
    ]) expect(() => readRoutinePlan(JSON.stringify({ ...valid, ...change }))).toThrow();
    expect(() => readRoutinePlan("not json")).toThrow();
  });
  it("keeps same-device and repeated imports editable with distinct names, without changing existing exercises", () => {
    const { routine, movement, variant } = fixture();
    const plan = readRoutinePlan(exportRoutinePlan([routine], [movement], [variant]));
    const existing = { ...movement, name: { vi: " MY PRESS ", en: "My press" } };
    const first = copyRoutinePlan(plan, [existing]);
    const second = copyRoutinePlan(plan, [existing, ...first.customMovements]);
    expect(first.customMovements[0].name).toEqual({ vi: "My press (2)", en: "My press (2)" });
    expect(first.customVariants[0].name).toEqual(first.customMovements[0].name);
    expect(second.customMovements[0].name.vi).toBe("My press (3)");
    expect(first.customVariants[0].loadEntryMode).toBe("per_hand");
    expect(existing.name.vi).toBe(" MY PRESS ");
    expect(plan.customMovements[0].name.vi).toBe("My press");
    const longName = "A".repeat(80);
    const longPlan = { ...plan, customMovements: [{ ...movement, name: { vi: longName, en: longName } }] };
    const copy = copyRoutinePlan(longPlan, longPlan.customMovements);
    expect(copy.customMovements[0].name.vi).toHaveLength(80);
    expect(copy.customMovements[0].name.vi).toMatch(/ \(2\)$/);
  });
  it("exports legacy fractional targets as whole reps without altering the saved routine", () => {
    const { routine, movement, variant } = fixture();
    routine.items[0].sets[0] = { ...routine.items[0].sets[0], minReps: 8.5, maxReps: 12.2 };
    const text = exportRoutinePlan([routine], [movement], [variant]);
    expect(readRoutinePlan(text).routines[0].items[0].sets[0]).toMatchObject({ minReps: 9, maxReps: 12 });
    expect(routine.items[0].sets[0]).toMatchObject({ minReps: 8.5, maxReps: 12.2 });
    for (const targets of [{ minReps: -0.1, maxReps: 12 }, { minReps: 8.9, maxReps: 8.8 }]) {
      routine.items[0].sets[0] = { ...routine.items[0].sets[0], ...targets };
      expect(() => exportRoutinePlan([routine], [movement], [variant])).toThrow();
    }
  });
  it("matches editor whitespace normalization and shortens whole Unicode graphemes when numbering copies", () => {
    const { routine, movement, variant } = fixture();
    const plan = readRoutinePlan(exportRoutinePlan([routine], [movement], [variant]));
    const cases = [
      { source: `${"A".repeat(75)} BBBB`, prefix: "A".repeat(75) },
      { source: `${"A".repeat(75)}💪ABC`, prefix: "A".repeat(75) },
      { source: `${"A".repeat(75)}e\u0301ABC`, prefix: "A".repeat(75) },
      { source: `${"A".repeat(73)}👩‍🔬AB`, prefix: "A".repeat(73) }
    ];
    for (const { source, prefix } of cases) {
      const original = { ...movement, name: { vi: source, en: source } };
      const numbered = { ...movement, id: "custom_movement_existing_copy", name: { vi: `${prefix} (2)`, en: `${prefix} (2)` } };
      const sourcePlan = { ...plan, customMovements: [original], customVariants: [{ ...variant, name: original.name }] };
      const copied = copyRoutinePlan(sourcePlan, [original, numbered]);
      expect(copied.customMovements[0].name).toEqual({ vi: `${prefix} (3)`, en: `${prefix} (3)` });
      expect(copied.customVariants[0].name).toEqual(copied.customMovements[0].name);
      expect(copied.customMovements[0].name.vi.length).toBeLessThanOrEqual(80);
      expect(copied.customMovements[0].name.vi.replace(/\s+/g, " ")).toBe(copied.customMovements[0].name.vi);
    }
  });
  it("imports built-in and Unicode custom plans without the optional Intl.Segmenter browser API", () => {
    const { routine, movement, variant } = fixture();
    const name = { vi: `${"A".repeat(75)}💪ABC`, en: `${"A".repeat(75)}💪ABC` };
    const custom = { ...movement, name };
    const plan = readRoutinePlan(exportRoutinePlan([routine], [custom], [{ ...variant, name }]));
    vi.stubGlobal("Intl", Object.create(Intl, { Segmenter: { value: undefined } }));
    try {
      expect(copyRoutinePlan(plan, [custom]).customMovements[0].name.vi).toBe(`${"A".repeat(75)} (2)`);
      const builtIn = readRoutinePlan(exportRoutinePlan([cloneRoutineTemplate("tpl_full_body_a")]));
      expect(copyRoutinePlan(builtIn).routines).toHaveLength(1);
    } finally { vi.unstubAllGlobals(); }
  });
});
