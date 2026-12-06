import { EXERCISE_VARIANTS } from "@gym/catalog";
import { expandPackFiles, readExercisePack, suggestExerciseImageLinks } from "@gym/media/exercise-pack";
import { listExerciseDbImages, storeExerciseDbGifs } from "@gym/media/online-gifs";
import { useGymStore } from "../../store/useGymStore";
import { customInputFromExternal } from "../catalog/exerciseDbExercise";
import { applyExerciseImageLinksWhereMissing, applySuggestedExerciseImageLinks, importExerciseImages, importRemoteExerciseImages, linkExerciseImage, listExerciseImageLinks, listExerciseImages, listLinkedRemoteExerciseImageUrls } from "@gym/storage/exercise-images";

export interface ExerciseImagePackImport {
  imported: number;
  ignored: number;
  suggested: number;
}

const BATCH = 50;

/**
 * Reads the files the owner picked (loose images, their JSON data, or a ZIP of both), stores the images on
 * this device and suggests an image for each catalog exercise that has no choice of his own yet.
 */
export async function importExerciseImagePack(files: File[], onProgress?: (stored: number, total: number) => void): Promise<ExerciseImagePackImport> {
  const expanded = await expandPackFiles(files.map((file) => ({ name: file.webkitRelativePath || file.name, blob: file })));
  const { images, ignored } = await readExercisePack(expanded);
  for (let start = 0; start < images.length; start += BATCH) {
    await importExerciseImages(images.slice(start, start + BATCH));
    onProgress?.(Math.min(start + BATCH, images.length), images.length);
  }
  const suggestions = suggestExerciseImageLinks(
    // Only his own files: a downloaded ExerciseDB GIF must not take the place of an image from his pack.
    (await listExerciseImages()).filter((image) => !image.remoteUrl),
    EXERCISE_VARIANTS.map((variant) => ({ id: variant.id, movementId: variant.movementId, equipment: variant.equipment }))
  );
  return { imported: images.length, ignored, suggested: await applySuggestedExerciseImageLinks(suggestions) };
}

export interface ExerciseDbDownload {
  listed: number;
  suggested: number;
  stored: number;
  failed: number;
}

/**
 * Downloads the free ExerciseDB image list, links a GIF to each catalog exercise that has no image yet and
 * saves those GIFs on this device. The device fetches from the service itself; nothing is bundled with the app.
 */
export async function downloadExerciseDbImages(onProgress?: (step: "list" | "gifs", done: number, total: number) => void, signal?: AbortSignal): Promise<ExerciseDbDownload> {
  const listed = await listExerciseDbImages((done, total) => onProgress?.("list", done, total), signal);
  const images = listed.map((item) => ({ id: `exercisedb:${item.id}`, name: item.name, fileName: `${item.id}.gif`, type: "image/gif", size: 0, remoteUrl: item.gifUrl, details: item.details }));
  await importRemoteExerciseImages(images);
  const suggestions = suggestExerciseImageLinks(images, EXERCISE_VARIANTS.map((variant) => ({ id: variant.id, movementId: variant.movementId, equipment: variant.equipment })));
  // Backups do not retain an external image ID. Restore only a unique match
  // with the imported instructions and setup intact, never a name alone.
  const existingLinks = new Map((await listExerciseImageLinks()).map((link) => [link.variantId, link]));
  const { customMovements, customVariants } = useGymStore.getState();
  let restored = 0;
  for (const variant of customVariants) {
    const movement = customMovements.find((item) => item.id === variant.movementId);
    const matches = images.filter((image) => {
      if (!movement || !image.details || image.name.trim().toLowerCase() !== movement.name.en.trim().toLowerCase()) return false;
      const input = customInputFromExternal(image.name, image.details);
      const steps = input.instructions?.slice(0, 12) ?? [];
      return steps.length > 0
        && variant.equipment.length === 1 && variant.equipment[0] === input.equipment
        && variant.loadEntryMode === input.loadEntryMode
        && movement.primaryMuscles.length === 1 && movement.primaryMuscles[0] === input.primaryMuscle
        && variant.instructions.length === steps.length
        && variant.instructions.every((step, index) => step.en === steps[index]);
    });
    const imageId = matches.length === 1 ? matches[0].id : undefined;
    const existing = existingLinks.get(variant.id);
    if (imageId && (!existing || (!existing.manual && existing.imageId === imageId))) {
      // Restore the exact-named owner-added exercise, not an unconfirmed
      // catalog-name suggestion. Keep later choices and removals intact.
      await linkExerciseImage(variant.id, imageId);
      restored++;
    }
  }
  const suggested = restored + await applyExerciseImageLinksWhereMissing(suggestions);
  const saved = await storeExerciseDbGifs(await listLinkedRemoteExerciseImageUrls(), (done, total) => onProgress?.("gifs", done, total), signal);
  return { listed: images.length, suggested, ...saved };
}
