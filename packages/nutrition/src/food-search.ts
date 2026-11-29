import type { FoodItem, FoodPreference } from "@gym/contracts";
import type { NutritionLocale } from "./index";

export function normalizeFoodSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();
}

function nameKey(value: string): string {
  return value.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function matchesFoodSearch(food: FoodItem, query: string): boolean {
  return [food.name.vi, food.name.en, ...(food.aliases ?? []), food.brand ?? ""]
    .some((value) => nameKey(normalizeFoodSearchText(value)).includes(query));
}

export function rankFoodsByPreference(
  foods: FoodItem[],
  preferences: FoodPreference[],
  locale: NutritionLocale,
  query = ""
): FoodItem[] {
  const preferenceByFoodId = new Map(preferences.map((preference) => [preference.foodId, preference]));
  const normalized = nameKey(normalizeFoodSearchText(query));
  const visible = normalized ? foods.filter((food) => matchesFoodSearch(food, normalized)) : foods;
  return [...visible].sort((left, right) => {
    const leftPreference = preferenceByFoodId.get(left.id);
    const rightPreference = preferenceByFoodId.get(right.id);
    const recent = (rightPreference?.lastUsedAt ?? "").localeCompare(leftPreference?.lastUsedAt ?? "");
    if (recent) return recent;
    if (Boolean(leftPreference?.favorite) !== Boolean(rightPreference?.favorite)) return leftPreference?.favorite ? -1 : 1;
    const useCount = (rightPreference?.useCount ?? 0) - (leftPreference?.useCount ?? 0);
    if (useCount) return useCount;
    return left.name[locale].localeCompare(right.name[locale], locale);
  });
}

function comparableNutrition(left: FoodItem, right: FoodItem): boolean {
  return (["calories", "protein", "carbs", "fat"] as const).every((key) => {
    const a = left.per100g[key];
    const b = right.per100g[key];
    return Math.abs(a - b) <= Math.max(key === "calories" ? 5 : 1, Math.max(a, b) * 0.2);
  });
}

type NameCandidate = { label: string; food: FoodItem };

function usdaTextureFamily(food: FoodItem): string | undefined {
  if (food.source !== "usda_fdc" || food.brand) return undefined;
  const [base, ...qualifiers] = food.name.en.toLowerCase().split(",").map((part) => part.trim());
  return base && qualifiers.every((part) =>
    /^(?:creamy|smooth(?: style)?|chunk(?: style|y)?|with salt|without salt|(?:lower|reduced) sodium)$/.test(part)
  ) ? nameKey(base) : undefined;
}

function comparableSodium(left: FoodItem, right: FoodItem): boolean {
  const { sodiumMg: a } = left.per100g;
  const { sodiumMg: b } = right.per100g;
  return a != null && b != null && Math.abs(a - b) <= Math.max(50, Math.max(a, b) * 0.25);
}

export function mergeFoodSearchResults(foods: FoodItem[], savedFoods: FoodItem[] = []): FoodItem[] {
  const ids = new Set<string>();
  const sourceIds = new Set<string>();
  const barcodes = new Set<string>();
  const names = new Map<string, NameCandidate[]>();
  const families = new Map<string, FoodItem[]>();
  return [...savedFoods, ...foods].filter((food, index) => {
    if (ids.has(food.id)) return false;
    ids.add(food.id);
    const saved = index < savedFoods.length;
    if (food.barcode) {
      if (!saved && barcodes.has(food.barcode)) return false;
      barcodes.add(food.barcode);
      return true;
    }
    if (food.source === "open_food_facts") return true;
    const sourceId = food.sourceFoodId ? `${food.source}:${food.sourceFoodId}` : undefined;
    if (!saved && sourceId && sourceIds.has(sourceId)) return false;
    if (sourceId) sourceIds.add(sourceId);
    const brand = nameKey(food.brand ?? "");
    const family = usdaTextureFamily(food);
    const related = family ? families.get(family) ?? [] : [];
    if (!saved && related.some((other) => comparableNutrition(food, other) && comparableSodium(food, other))) return false;
    const labels = [...new Set([food.name.vi, food.name.en].map(nameKey).filter(Boolean))];
    const candidates = labels.map((label) => {
      const folded = normalizeFoodSearchText(label);
      const key = `${brand}:${folded}`;
      return { label, folded, key, existing: names.get(key) ?? [] };
    });
    if (!saved && candidates.some(({ label, folded, existing }) => existing.some((candidate) =>
      (label === candidate.label || label === folded || candidate.label === folded)
      && comparableNutrition(food, candidate.food)
    ))) return false;
    for (const { label, key } of candidates) {
      const bucket = names.get(key) ?? [];
      bucket.push({ label, food });
      names.set(key, bucket);
    }
    if (family) {
      related.push(food);
      families.set(family, related);
    }
    return true;
  });
}
