import { normalizeBarcode } from "../barcode";
import type { FoodLookupCandidate } from "../index";
import { lookupOpenFoodFactsBarcode, lookupVietnamBarcode } from "./open-food-facts";
import { lookupUsdaBarcode } from "./usda-fooddata-central";

export async function lookupFoodByBarcode(
  value: string,
  { signal, usdaApiKey }: { signal?: AbortSignal; usdaApiKey?: string } = {}
): Promise<FoodLookupCandidate | undefined> {
  const barcode = normalizeBarcode(value);
  signal?.throwIfAborted();
  const local = await lookupVietnamBarcode(barcode).catch(() => undefined);
  signal?.throwIfAborted();
  if (local) return local;

  const timedSignal = () => {
    const timeout = AbortSignal.timeout(8_000);
    return signal ? AbortSignal.any([signal, timeout]) : timeout;
  };
  let openFoodFactsError: unknown;
  const community = await lookupOpenFoodFactsBarcode(barcode, timedSignal()).catch((error: unknown) => {
    openFoodFactsError = error;
    return undefined;
  });
  signal?.throwIfAborted();
  const apiKey = usdaApiKey?.trim();
  if (apiKey && (!community || community.missingCoreNutrients.length)) {
    const usda = await lookupUsdaBarcode(barcode, apiKey, timedSignal()).catch((error: unknown) => {
      if (!community) throw error;
      return undefined;
    });
    signal?.throwIfAborted();
    if (usda && (!community || usda.missingCoreNutrients.length < community.missingCoreNutrients.length)) return usda;
  }
  if (openFoodFactsError) throw openFoodFactsError;
  return community;
}
