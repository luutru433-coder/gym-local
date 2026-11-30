import "fake-indexeddb/auto";
import { afterEach, expect, it, vi } from "vitest";
import * as storage from "@gym/storage";
import { useGymStore } from "./useGymStore";

afterEach(async () => {
  vi.restoreAllMocks();
  await storage.gymDb.delete();
});

it("checks restore-point existence without listing snapshots on startup, restore, or undo", async () => {
  const hasRecoveryPoint = vi.spyOn(storage, "hasRecoveryPoint");
  const listRecoveryPoints = vi.spyOn(storage, "listRecoveryPoints");
  const { hydrate, restore, undoRestore } = useGymStore.getState();

  await hydrate();
  expect(hasRecoveryPoint).toHaveBeenCalledTimes(1);
  expect(listRecoveryPoints).not.toHaveBeenCalled();

  await restore(await storage.exportAllData());
  expect(hasRecoveryPoint).toHaveBeenCalledTimes(2);
  expect(listRecoveryPoints).not.toHaveBeenCalled();

  expect(await undoRestore()).toBe(true);
  expect(hasRecoveryPoint).toHaveBeenCalledTimes(3);
  expect(listRecoveryPoints).not.toHaveBeenCalled();
});

it("reuses an exact saved product before fetching any barcode data", async () => {
  const food = {
    id: "saved-upc",
    barcode: "0016000275287",
    name: { vi: "Tên đã sửa", en: "Edited name" },
    per100g: { calories: 120, protein: 4, carbs: 22, fat: 1 },
    source: "open_food_facts" as const,
    updatedAt: "2026-11-29T00:00:00.000Z"
  };
  await storage.gymDb.open();
  await useGymStore.getState().addFood(food);
  const fetchMock = vi.spyOn(globalThis, "fetch");
  await expect(useGymStore.getState().lookupBarcodeFood("016000275287", { usdaApiKey: "test-only" })).resolves.toEqual(food);
  expect(fetchMock).not.toHaveBeenCalled();
});
