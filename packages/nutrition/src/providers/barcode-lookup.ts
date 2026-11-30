import { normalizeBarcode } from "../barcode";
import type { FoodLookupCandidate } from "../index";
import { lookupOpenFoodFactsBarcode, lookupVietnamBarcode } from "./open-food-facts";
import { lookupUsdaBarcode } from "./usda-fooddata-central";

function lookupLocal(barcode: string, signal?: AbortSignal): Promise<FoodLookupCandidate | undefined> {
  const lookup = lookupVietnamBarcode(barcode).catch(() => undefined);
  if (!signal) return lookup;

  return new Promise((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    void lookup.then((candidate) => {
      signal.removeEventListener("abort", onAbort);
      resolve(candidate);
    });
  });
}

async function withProviderTimeout<T>(signal: AbortSignal | undefined, lookup: (signal: AbortSignal) => Promise<T>): Promise<T> {
  signal?.throwIfAborted();
  const controller = new AbortController();
  const onAbort = () => controller.abort(signal?.reason);
  signal?.addEventListener("abort", onAbort, { once: true });
  const timeout = setTimeout(() => controller.abort(new DOMException("Barcode lookup timed out", "TimeoutError")), 8_000);
  try {
    return await lookup(controller.signal);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", onAbort);
  }
}

export async function lookupFoodByBarcode(
  value: string,
  { signal, usdaApiKey }: { signal?: AbortSignal; usdaApiKey?: string } = {}
): Promise<FoodLookupCandidate | undefined> {
  const barcode = normalizeBarcode(value);
  signal?.throwIfAborted();
  const local = await lookupLocal(barcode, signal);
  signal?.throwIfAborted();
  if (local) return local;

  let openFoodFactsError: unknown;
  const community = await withProviderTimeout(signal, (providerSignal) => lookupOpenFoodFactsBarcode(barcode, providerSignal)).catch((error: unknown) => {
    openFoodFactsError = error;
    return undefined;
  });
  signal?.throwIfAborted();
  const apiKey = usdaApiKey?.trim();
  if (apiKey && (!community || community.missingCoreNutrients.length)) {
    const usda = await withProviderTimeout(signal, (providerSignal) => lookupUsdaBarcode(barcode, apiKey, providerSignal)).catch((error: unknown) => {
      if (!community) throw error;
      return undefined;
    });
    signal?.throwIfAborted();
    if (usda && (!community || usda.missingCoreNutrients.length < community.missingCoreNutrients.length)) return usda;
  }
  if (openFoodFactsError) throw openFoodFactsError;
  return community;
}
