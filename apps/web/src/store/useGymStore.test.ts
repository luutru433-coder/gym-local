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
