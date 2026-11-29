import { readFileSync } from "node:fs";
import { URL as NodeURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const catalog = JSON.parse(readFileSync(new NodeURL("../../../../public/barcodes-vietnam.json", import.meta.url), "utf8"));
const local = "8935217464647";
const imported = "8691216097193";
const upc = "016000275287";
const brandedFood = {
  fdcId: 2517161,
  gtinUpc: "00016000275287",
  dataType: "Branded",
  description: "Cheerios Cereal",
  brandName: "Cheerios",
  servingSize: 20,
  servingSizeUnit: "GRM",
  householdServingFullText: "3/4 cup (20g)",
  foodNutrients: [
    { nutrientId: 1008, value: 359, unitName: "KCAL" },
    { nutrientId: 1003, value: 12.8, unitName: "G" },
    { nutrientId: 1005, value: 74.4, unitName: "G" },
    { nutrientId: 1004, value: 6.41, unitName: "G" },
    { nutrientId: 1093, value: 0, unitName: "MG" }
  ]
};

beforeEach(() => vi.resetModules());
afterEach(() => vi.restoreAllMocks());

describe("barcode provider fallback", () => {
  it("still accepts the original AbortSignal argument", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    const { lookupFoodByBarcode } = await import("../index");
    const controller = new AbortController();
    controller.abort();
    await expect(lookupFoodByBarcode(local, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("can abort one lookup while the shared catalog is still loading", async () => {
    let finishCatalog!: (response: Response) => void;
    const catalogResponse = new Promise<Response>((resolve) => { finishCatalog = resolve; });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockReturnValueOnce(catalogResponse);
    const { lookupFoodByBarcode } = await import("./barcode-lookup");
    const controller = new AbortController();
    const cancelled = lookupFoodByBarcode(local, { signal: controller.signal });
    const surviving = lookupFoodByBarcode(imported);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    controller.abort();
    await expect(cancelled).rejects.toMatchObject({ name: "AbortError" });
    finishCatalog(Response.json(catalog));
    await expect(surviving).resolves.toMatchObject({ barcode: imported });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses the bundled snapshot for Vietnam-market products even with both remote providers offline", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      if (String(url).endsWith("/barcodes-vietnam.json")) return Response.json(catalog);
      throw new TypeError("Network offline");
    });
    const { lookupFoodByBarcode } = await import("../index");

    await expect(lookupFoodByBarcode(`0${local}`, { usdaApiKey: "test-only" })).resolves.toMatchObject({
      barcode: local,
      name: { vi: "Sữa hạt và gạo lứt đỏ", en: "Sữa hạt và gạo lứt đỏ" },
      per100g: { calories: 53, protein: 1, carbs: 9, fat: 1 },
      missingCoreNutrients: [],
      source: "open_food_facts"
    });
    await expect(lookupFoodByBarcode(imported)).resolves.toMatchObject({ barcode: imported, name: { vi: "Chamallows" } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(catalog).toMatchObject({ source: "Open Food Facts contributors", license: "ODbL-1.0" });
  });

  it("looks up a local miss online without requiring or sending a USDA key", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json(catalog))
      .mockResolvedValueOnce(Response.json({
        status: "success", product: {
          code: "3017620422003", product_name: "Nutella",
          nutriments: { "energy-kj_100g": 2259, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 }
        }
      }));
    const { lookupFoodByBarcode } = await import("../index");
    const result = await lookupFoodByBarcode("3017620422003");
    expect(result?.per100g.calories).toBeCloseTo(539.91);
    expect(result?.missingCoreNutrients).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1][0])).toContain("/api/v3/product/3017620422003?");
  });

  it("can reach both online providers with cancellation on browsers without AbortSignal.any", async () => {
    const unsupported = () => { throw new TypeError("AbortSignal static method is unavailable"); };
    vi.spyOn(AbortSignal, "any").mockImplementation(unsupported);
    vi.spyOn(AbortSignal, "timeout").mockImplementation(unsupported);
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json(catalog))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(Response.json({ foods: [brandedFood] }));
    const { lookupFoodByBarcode } = await import("../index");
    const controller = new AbortController();
    await expect(lookupFoodByBarcode(upc, { signal: controller.signal, usdaApiKey: "test-only" }))
      .resolves.toMatchObject({ source: "usda_fdc" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it.each(["cancelled by the caller", "timed out"] as const)("aborts a provider fetch when %s", async (mode) => {
    const timedOut = mode === "timed out";
    const { lookupFoodByBarcode } = await import("./barcode-lookup");
    let providerStarted!: () => void;
    const started = new Promise<void>((resolve) => { providerStarted = resolve; });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json(catalog));
    if (!timedOut) fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));
    fetchMock.mockImplementationOnce((_url, options) => new Promise((_resolve, reject) => {
      const signal = options?.signal;
      signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
      providerStarted();
    }));
    const controller = new AbortController();
    vi.useFakeTimers();
    try {
      const result = lookupFoodByBarcode(upc, { signal: controller.signal, usdaApiKey: timedOut ? undefined : "test-only" });
      const outcome = expect(result).rejects.toMatchObject({ name: timedOut ? "TimeoutError" : "AbortError" });
      await started;
      if (timedOut) await vi.advanceTimersByTimeAsync(8_000);
      else controller.abort();
      await outcome;
      expect(fetchMock).toHaveBeenCalledTimes(timedOut ? 2 : 3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("matches USDA only by exact GTIN across UPC padding and does not put the key in the URL", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json(catalog))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(Response.json({ foods: [{ ...brandedFood, gtinUpc: "00016000275294" }, brandedFood] }));
    const { lookupFoodByBarcode } = await import("../index");
    const result = await lookupFoodByBarcode(upc, { usdaApiKey: " test-only " });
    expect(result).toMatchObject({
      barcode: upc,
      name: { vi: "Cheerios Cereal", en: "Cheerios Cereal" },
      servingGrams: 20,
      per100g: { calories: 359, protein: 12.8, carbs: 74.4, fat: 6.41, sodiumMg: 0 },
      source: "usda_fdc",
      sourceUrl: "https://fdc.nal.usda.gov/food-details/2517161/nutrients"
    });
    const [url, options] = fetchMock.mock.calls[2];
    const request = new URL(String(url));
    expect(request.origin).toBe("https://api.nal.usda.gov");
    expect(request.searchParams.get("query")).toBe(`00016000275287 ${upc}`);
    expect(String(url)).not.toContain("test-only");
    expect(options).toMatchObject({ headers: { "X-Api-Key": "test-only" }, cache: "no-store" });
    expect(fetchMock.mock.calls[1][1]?.headers).toBeUndefined();
  });

  it("rejects unrelated USDA search results and keeps partial OFF data when USDA is rate-limited", async () => {
    const partial = () => Response.json({ product: { code: upc, product_name: "Cheerios", nutriments: { "energy-kcal_100g": 359 } } });
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json(catalog))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(Response.json({ foods: [{ ...brandedFood, gtinUpc: "00016000275294" }] }))
      .mockResolvedValueOnce(partial())
      .mockResolvedValueOnce(new Response(null, { status: 429 }));
    const { lookupFoodByBarcode } = await import("../index");
    await expect(lookupFoodByBarcode(upc, { usdaApiKey: "test-only" })).resolves.toBeUndefined();
    await expect(lookupFoodByBarcode(upc, { usdaApiKey: "test-only" })).resolves.toMatchObject({
      missingCoreNutrients: ["protein", "carbs", "fat"],
      source: "open_food_facts"
    });
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("leaves conflicting duplicate USDA nutrients missing instead of picking a value", async () => {
    const { lookupUsdaBarcode } = await import("./usda-fooddata-central");
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({ foods: [{
      ...brandedFood, foodNutrients: [
        ...brandedFood.foodNutrients,
        { nutrientId: 1008, value: 500, unitName: "KCAL" },
        { nutrientId: 1003, value: 12.8, unitName: "g" }
      ]
    }] }));
    await expect(lookupUsdaBarcode(upc, "test-only")).resolves.toMatchObject({
      per100g: { calories: undefined, protein: 12.8 },
      missingCoreNutrients: ["calories"]
    });
  });

  it("does not treat a fluid serving or nutrition per 100mL as gram data", async () => {
    const { lookupFoodByBarcode } = await import("../index");
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json(catalog))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(Response.json({ foods: [{ ...brandedFood, servingSizeUnit: "MLT" }] }));

    await expect(lookupFoodByBarcode("8935049510604")).resolves.toMatchObject({
      name: { vi: "Sprite" }, servingLabel: "1 bottle (390 ml)", servingGrams: undefined,
      missingCoreNutrients: ["calories", "protein", "carbs", "fat"]
    });
    await expect(lookupFoodByBarcode("8935049510055")).resolves.toMatchObject({
      name: { vi: "Coca-Cola 600ml" }, missingCoreNutrients: ["calories", "protein", "carbs", "fat"]
    });
    await expect(lookupFoodByBarcode("4099100033595")).resolves.toMatchObject({
      name: { vi: "Coconut oil" }, servingGrams: 14, missingCoreNutrients: ["calories", "protein", "carbs", "fat"]
    });
    await expect(lookupFoodByBarcode("8935217400195")).resolves.toMatchObject({
      name: { vi: "Sữa TH true milk có đường bịch 220ml" },
      servingGrams: undefined,
      missingCoreNutrients: ["calories", "protein", "carbs", "fat"]
    });
    await expect(lookupFoodByBarcode(upc, { usdaApiKey: "test-only" })).resolves.toMatchObject({
      servingGrams: undefined, missingCoreNutrients: ["calories", "protein", "carbs", "fat"]
    });
  });

  it("keeps gram data when the package also lists a volume", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json(catalog));
    const { lookupFoodByBarcode } = await import("../index");
    await expect(lookupFoodByBarcode("3428420019971")).resolves.toMatchObject({
      per100g: { calories: 229, protein: 4.7, carbs: 28, fat: 10 },
      missingCoreNutrients: []
    });
  });

  it.each([".33 L", ",33 L"])("does not turn a %s package into a 330 g serving", async (quantity) => {
    const { lookupOpenFoodFactsBarcode } = await import("./open-food-facts");
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({
      product: {
        code: upc, product_name: "Soda", quantity, serving_size: "330 g", serving_quantity: 330,
        serving_quantity_unit: "g", nutriments: { "energy-kcal_100g": 45 }
      }
    }));
    await expect(lookupOpenFoodFactsBarcode(upc)).resolves.toMatchObject({
      servingGrams: undefined,
      missingCoreNutrients: ["calories", "protein", "carbs", "fat"]
    });
  });
});
