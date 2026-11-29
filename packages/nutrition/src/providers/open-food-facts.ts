import { z } from "zod";
import type { FoodLookupCandidate } from "../index";
import { barcodeMatchKey } from "../barcode";

const openFoodFactsProductSchema = z.object({
  code: z.string().optional(),
  product_name: z.string().optional(),
  product_name_vi: z.string().optional(),
  product_name_en: z.string().optional(),
  brands: z.string().optional(),
  quantity: z.string().optional(),
  serving_size: z.string().optional(),
  serving_quantity: z.number().optional(),
  serving_quantity_unit: z.string().optional(),
  product_quantity_unit: z.string().optional(),
  last_modified_t: z.number().int().nonnegative().optional(),
  nutriments: z.record(z.string(), z.unknown()).optional()
});

const openFoodFactsSchema = z.object({
  status: z.union([z.number(), z.string()]).optional(),
  product: openFoodFactsProductSchema.optional()
});
type OpenFoodFactsProduct = z.infer<typeof openFoodFactsProductSchema>;

const coreNutrients = ["calories", "protein", "carbs", "fat"] as const;
const volumeUnitInMl = new Map([["ml", 1], ["cl", 10], ["dl", 100], ["l", 1000]]);

function labelVolumes(label = ""): number[] {
  return Array.from(label.toLowerCase().matchAll(/(\d+(?:[.,]\d+)?|[.,]\d+)\s*(ml|cl|dl|l)\b/g), ([, value, unit]) =>
    Number(value.replace(",", ".")) * (volumeUnitInMl.get(unit) ?? 1)
  );
}

function nutrientValue(nutriments: Record<string, unknown>, key: string, multiplier = 1): number | null {
  const value = nutriments[`${key}_100g`];
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value * multiplier : null;
}

export async function lookupOpenFoodFactsBarcode(barcode: string, signal?: AbortSignal): Promise<FoodLookupCandidate | undefined> {
  const fields = "code,product_name,product_name_vi,product_name_en,brands,quantity,serving_size,serving_quantity,serving_quantity_unit,product_quantity_unit,last_modified_t,nutriments";
  const response = await fetch(`https://world.openfoodfacts.org/api/v3/product/${barcode}?fields=${fields}`, { signal });
  if (response.status === 404) return undefined;
  if (response.status === 429) throw new Error("Open Food Facts rate limit reached");
  if (!response.ok) throw new Error("Food lookup is unavailable");
  const result = openFoodFactsSchema.parse(await response.json());
  if (!result.product || result.status === 0 || result.status === "failure") return undefined;
  return toOpenFoodFactsCandidate(result.product, barcode, new Date().toISOString());
}

const catalogSchema = z.object({
  retrievedAt: z.iso.date(),
  products: z.record(z.string(), z.unknown())
});
let vietnamCatalog: Promise<z.infer<typeof catalogSchema>> | undefined;

export async function lookupVietnamBarcode(barcode: string): Promise<FoodLookupCandidate | undefined> {
  vietnamCatalog ??= fetch(`${import.meta.env.BASE_URL}barcodes-vietnam.json`)
    .then(async (response) => {
      if (!response.ok) throw new Error("Vietnam barcode catalog is unavailable");
      return catalogSchema.parse(await response.json());
    })
    .catch((error: unknown) => {
      vietnamCatalog = undefined;
      throw error;
    });
  const catalog = await vietnamCatalog;
  const product = catalog.products[barcodeMatchKey(barcode)];
  if (!product) return undefined;
  return toOpenFoodFactsCandidate(openFoodFactsProductSchema.parse(product), barcode, `${catalog.retrievedAt}T00:00:00.000Z`);
}

function toOpenFoodFactsCandidate(product: OpenFoodFactsProduct, barcode: string, retrievedAt: string): FoodLookupCandidate | undefined {
  const code = product.code || barcode;
  if (barcodeMatchKey(code) !== barcodeMatchKey(barcode)) return undefined;
  const name = product.product_name?.trim() || product.product_name_vi?.trim() || product.product_name_en?.trim();
  // Open Food Facts uses _100g keys for values per 100g or 100mL.
  const servingUnit = product.serving_quantity_unit?.trim().toLowerCase() ?? "";
  const packageUnit = product.product_quantity_unit?.trim().toLowerCase() ?? "";
  const servingVolumes = labelVolumes(product.serving_size);
  const packageVolumes = labelVolumes(product.quantity);
  const nameVolumes = labelVolumes(name);
  const packageHasWeight = /^(?:mg|g|kg)$/.test(packageUnit) && /\d\s*(?:mg|g|kg)\b/i.test(product.quantity ?? "");
  const volumeBased = volumeUnitInMl.has(servingUnit) || volumeUnitInMl.has(packageUnit)
    || servingVolumes.length > 0 || (!packageHasWeight && packageVolumes.length > 0) || nameVolumes.length > 0;
  const servingGrams = servingUnit === "g" && (product.serving_quantity ?? 0) > 0 ? product.serving_quantity : undefined;
  // Keep a distinct gram serving from the label, not a package volume copied as grams.
  const explicitGramServing = servingGrams !== undefined && Array.from(
    (product.serving_size ?? "").matchAll(/(\d+(?:[.,]\d+)?)\s*g\b/gi)
  ).some(([, value]) => Number(value.replace(",", ".")) === servingGrams)
    && servingVolumes.length === 0 && ![...packageVolumes, ...nameVolumes].some((volume) => Math.abs(volume - servingGrams) < 1e-6);
  const nutriments = volumeBased ? {} : product.nutriments ?? {};
  const calories = nutrientValue(nutriments, "energy-kcal") ?? nutrientValue(nutriments, "energy-kj", 1 / 4.184);
  const protein = nutrientValue(nutriments, "proteins");
  const carbs = nutrientValue(nutriments, "carbohydrates");
  const fat = nutrientValue(nutriments, "fat");
  const missingCoreNutrients = coreNutrients.filter((field) => ({ calories, protein, carbs, fat })[field] === null);
  if (!name && missingCoreNutrients.length === coreNutrients.length) return undefined;
  return {
    id: `off_${code}`,
    barcode: code,
    name: name ? { vi: name, en: name } : { vi: `Mã vạch ${code}`, en: `Barcode ${code}` },
    brand: product.brands,
    servingLabel: product.serving_size,
    servingGrams: !volumeBased || explicitGramServing ? servingGrams : undefined,
    per100g: {
      calories: calories ?? undefined,
      protein: protein ?? undefined,
      carbs: carbs ?? undefined,
      fat: fat ?? undefined,
      fiber: nutrientValue(nutriments, "fiber"),
      sugar: nutrientValue(nutriments, "sugars"),
      sodiumMg: nutrientValue(nutriments, "sodium", 1000),
      calciumMg: nutrientValue(nutriments, "calcium", 1000),
      ironMg: nutrientValue(nutriments, "iron", 1000),
      potassiumMg: nutrientValue(nutriments, "potassium", 1000),
      magnesiumMg: nutrientValue(nutriments, "magnesium", 1000),
      zincMg: nutrientValue(nutriments, "zinc", 1000),
      vitaminAMcg: nutrientValue(nutriments, "vitamin-a", 1_000_000),
      vitaminCMg: nutrientValue(nutriments, "vitamin-c", 1000),
      vitaminDMcg: nutrientValue(nutriments, "vitamin-d", 1_000_000),
      vitaminEMg: nutrientValue(nutriments, "vitamin-e", 1000),
      vitaminKMcg: nutrientValue(nutriments, "vitamin-k", 1_000_000),
      vitaminB6Mg: nutrientValue(nutriments, "vitamin-b6", 1000),
      vitaminB12Mcg: nutrientValue(nutriments, "vitamin-b12", 1_000_000),
      folateMcg: nutrientValue(nutriments, "folates", 1_000_000)
    },
    missingCoreNutrients,
    source: "open_food_facts",
    sourceUrl: `https://world.openfoodfacts.org/product/${code}`,
    updatedAt: product.last_modified_t ? new Date(product.last_modified_t * 1000).toISOString() : retrievedAt
  };
}
