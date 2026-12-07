import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { cloneRoutineTemplate } from "@gym/workouts";
import { buildCustomExercise } from "@gym/catalog/custom";
import { defaultSettings, GymDatabase } from "./index";
import { addRoutinePlan } from "./routine-import";

const databases: GymDatabase[] = [];
afterEach(async () => { for (const db of databases.splice(0)) { db.close(); await db.delete(); } });

describe("add-only routine import", () => {
  it("adds routines atomically and never overwrites a conflicting ID or leaves custom exercise fragments", async () => {
    const db = new GymDatabase(`routine-import-${crypto.randomUUID()}`);
    databases.push(db);
    const existing = cloneRoutineTemplate("tpl_full_body_a");
    await db.routines.add(existing);
    const settings = { ...defaultSettings, activeSessionId: "active" };
    const active = { id: "active", startedAt: new Date().toISOString(), exercises: [] };
    await db.settings.put(settings);
    await db.sessions.add(active);
    const { movement, variant } = buildCustomExercise({ name: "Imported", primaryMuscle: "back", secondaryMuscles: [], equipment: "cable", loadEntryMode: "total_weight" });
    await expect(addRoutinePlan({ routines: [{ ...existing, name: { vi: "Changed", en: "Changed" } }], customMovements: [movement], customVariants: [variant] }, db)).rejects.toThrow();
    expect(await db.routines.toArray()).toEqual([existing]);
    expect(await db.customMovements.count()).toBe(0);
    expect(await db.customVariants.count()).toBe(0);
    const imported = { ...existing, id: "new-routine" };
    await addRoutinePlan({ routines: [imported], customMovements: [movement], customVariants: [variant] }, db);
    expect(await db.routines.count()).toBe(2);
    expect(await db.customVariants.get(variant.id)).toEqual(variant);
    expect(await db.sessions.toArray()).toEqual([active]);
    expect(await db.settings.get("app")).toEqual(settings);
  });
});
