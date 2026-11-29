import { z } from "zod";
import type { FoodLookupCandidate } from "../index";
import { barcodeMatchKey } from "../barcode";

const brandedFoodSchema = z.object({
  fdcId: z.number().int().positive(),
  gtinUpc: z.string(),
  description: z.string().trim().min(1),
  dataType: z.literal("Branded"),
  marketCountry: z.string().nullish(),
  brandName: z.string().nullish(),
  brandOwner: z.string().nullish(),
  servingSize: z.number().nullish(),
  servingSizeUnit: z.string().nullish(),
  householdServingFullText: z.string().nullish(),
  publishedDate: z.iso.date().nullish(),
  foodNutrients: z.array(z.unknown()).optional()
});
const responseSchema = z.object({ foods: z.array(z.unknown()) });
const nutrientSchema = z.object({ nutrientId: z.number(), unitName: z.string(), value: z.number().nonnegative() });

export async function lookupUsdaBarcode(barcode: string, apiKey: string, signal?: AbortSignal): Promise<FoodLookupCandidate | undefined> {
  const key = barcodeMatchKey(barcode);
  const params = new URLSearchParams({
    query: [...new Set([key, barcode])].join(" "),
    dataType: "Branded",
    pageSize: "25"
  });
  const response = await fetch(`https://api.nal.usda.gov/fdc/v1/foods/search?${params}`, {
    signal,
    headers: { "X-Api-Key": apiKey },
    cache: "no-store",
    credentials: "omit",
    redirect: "error"
  });
  if (response.status === 429) throw new Error("FoodData Central rate limit reached");
  if (!response.ok) throw new Error("FoodData Central lookup is unavailable");
  const { foods } = responseSchema.parse(await response.json());
  const food = foods.flatMap((entry) => {
    const result = brandedFoodSchema.safeParse(entry);
    return result.success && barcodeMatchKey(result.data.gtinUpc) === key ? [result.data] : [];
  }).sort((a, b) => Number(soldInVietnam(b.marketCountry)) - Number(soldInVietnam(a.marketCountry))
    || (b.publishedDate ?? "").localeCompare(a.publishedDate ?? "") || b.fdcId - a.fdcId)[0];
  if (!food) return undefined;

  const unit = food.servingSizeUnit?.trim().toUpperCase();
  const massBased = unit === "GRM" || unit === "G";
  const nutrients = new Map<string, number | null>();
  // The diary is gram-based. Do not assume that a mL or unspecified unit is a gram.
  if (massBased) {
    for (const entry of food.foodNutrients ?? []) {
      const nutrient = nutrientSchema.safeParse(entry);
      if (!nutrient.success) continue;
      const { nutrientId, unitName, value } = nutrient.data;
      const key = `${nutrientId}/${unitName.trim().toUpperCase()}`;
      const previous = nutrients.get(key);
      nutrients.set(key, previous === undefined || previous === value ? value : null);
    }
  }
  const amount = (id: number, unit: string) => nutrients.get(`${id}/${unit}`) ?? undefined;
  const per100g = {
    calories: amount(1008, "KCAL"),
    protein: amount(1003, "G"),
    carbs: amount(1005, "G"),
    fat: amount(1004, "G"),
    fiber: amount(1079, "G"),
    sugar: amount(2000, "G") ?? amount(1063, "G"),
    sodiumMg: amount(1093, "MG"),
    calciumMg: amount(1087, "MG"),
    ironMg: amount(1089, "MG"),
    potassiumMg: amount(1092, "MG"),
    magnesiumMg: amount(1090, "MG"),
    zincMg: amount(1095, "MG"),
    vitaminAMcg: amount(1106, "UG"),
    vitaminCMg: amount(1162, "MG"),
    vitaminDMcg: amount(1114, "UG"),
    vitaminEMg: amount(1109, "MG"),
    vitaminKMcg: amount(1185, "UG"),
    vitaminB6Mg: amount(1175, "MG"),
    vitaminB12Mcg: amount(1178, "UG"),
    folateMcg: amount(1177, "UG")
  };
  return {
    id: `usda_${food.fdcId}`,
    barcode,
    name: { vi: food.description, en: food.description },
    brand: food.brandName?.trim() || food.brandOwner?.trim() || undefined,
    servingLabel: food.householdServingFullText?.trim() || undefined,
    servingGrams: massBased && food.servingSize != null && food.servingSize > 0 ? food.servingSize : undefined,
    per100g,
    missingCoreNutrients: (["calories", "protein", "carbs", "fat"] as const).filter((field) => per100g[field] == null),
    source: "usda_fdc",
    sourceUrl: `https://fdc.nal.usda.gov/food-details/${food.fdcId}/nutrients`,
    updatedAt: food.publishedDate ? `${food.publishedDate}T00:00:00.000Z` : new Date().toISOString()
  };
}

function soldInVietnam(country?: string | null): boolean {
  return /^viet\s?nam$/i.test(country?.trim() ?? "");
}
