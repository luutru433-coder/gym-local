import { foodSearchWords, foldFoodSearchWord } from "./nutrition-pack-search";

const ingredientNames = {
  usda_167827: ["Cốt lết heo nướng, có nạc và mỡ", "sườn cốt lết nướng", "broiled pork chop"],
  usda_168451: ["Củ cải trắng sống", "daikon"],
  usda_168610: ["Nạm bò om, chỉ phần nạc", "braised lean flank steak"],
  usda_168914: ["Bún gạo đã nấu", "bún chín"],
  usda_169225: ["Dưa leo sống bỏ vỏ", "dưa chuột sống bỏ vỏ"],
  usda_169742: ["Bún gạo khô"],
  usda_169957: ["Giá đỗ sống", "giá đậu xanh", "bean sprouts"],
  usda_170005: ["Hành lá sống", "scallion", "green onion"],
  usda_171538: ["Nước dùng bò đóng hộp, dùng ngay", "nước lèo bò", "ready-to-serve beef broth"],
  usda_172448: ["Đậu hũ cứng", "đậu phụ cứng"],
  usda_172449: ["Đậu hũ mềm làm đông bằng canxi sulfat và magiê clorua", "đậu phụ mềm"],
  usda_172451: ["Đậu hũ chiên", "đậu phụ rán"],
  usda_173423: ["Trứng chiên nguyên quả", "trứng rán", "fried egg"],
  usda_2706457: ["Nước mắm"],
  usda_2707124: ["Phở có thịt", "pho with meat"],
  usda_2707125: ["Phở không thịt", "meatless pho"],
  usda_2708166: ["Bánh tráng", "rice paper wrapper"],
  usda_2708403: ["Cơm trắng", "cơm tẻ"],
  usda_2708404: ["Cơm trắng nấu với dầu"],
  usda_2708405: ["Cơm trắng nấu với bơ"],
  usda_2708406: ["Cơm trắng nấu với bơ thực vật"],
  usda_2708422: ["Nếp đã nấu chín", "xôi trắng"],
  usda_2708704: ["Gỏi cuốn thịt hoặc tôm với rau", "gỏi cuốn", "fresh spring roll"]
} satisfies Record<string, [name: string, ...aliases: string[]]>;

export const vietnameseDishEstimates = [
  {
    id: "vi_search_pho_bo",
    names: ["Phở bò", "Beef pho", "beef pho noodle soup"],
    ingredients: { usda_168914: 130, usda_168610: 75, usda_171538: 240, usda_169957: 25, usda_170005: 5 }
  },
  {
    id: "vi_search_com_tam_suon_trung",
    names: ["Cơm tấm sườn trứng", "Broken rice with pork chop and fried egg", "cơm tấm sườn nướng trứng chiên"],
    ingredients: { usda_2708403: 160, usda_167827: 90, usda_173423: 45, usda_168409: 35, usda_2706457: 10 }
  }
] satisfies { id: string; names: [vi: string, en: string, ...aliases: string[]]; ingredients: Record<string, number> }[];

export function vietnameseFoodName(id: string) {
  return (ingredientNames as Record<string, [name: string, ...aliases: string[]]>)[id];
}

export function fallbackVietnameseFoodName(
  id: string,
  translationStatus: unknown,
  packNames?: { name_vi?: unknown; name_en?: unknown },
  packVersion?: string
): string | undefined {
  const nameVi = packNames?.name_vi;
  const nameEn = packNames?.name_en;
  const isBilingual = typeof nameVi === "string" && typeof nameEn === "string" && nameEn.length > 0
    && nameVi.endsWith(` (${nameEn})`);
  const isLegacyRiceNoodles = packVersion === "2026.11.1" && id === "usda_168914" && nameVi === "Bún gạo";
  return translationStatus === "reviewed" && !isBilingual && !isLegacyRiceNoodles ? undefined : vietnameseFoodName(id)?.[0];
}

function matchesName(query: string[], name: string) {
  const words = foodSearchWords(name).map(foldFoodSearchWord);
  return query.every((token) => words.some((word) => word.startsWith(token)));
}

export function vietnameseFoodsMatching(query: string) {
  const tokens = foodSearchWords(query).slice(0, 8).map(foldFoodSearchWord);
  if (!tokens.length) return { ingredients: [], dishes: [] };
  return {
    ingredients: Object.entries(ingredientNames)
      .filter(([, names]) => names.some((name) => matchesName(tokens, name)))
      .map(([id]) => id),
    dishes: vietnameseDishEstimates.filter(({ names }) => names.some((name) => matchesName(tokens, name)))
  };
}

const nutrientColumns = [
  "calories", "protein", "carbs", "fat", "fiber", "sugar", "sodium_mg",
  "calcium_mg", "iron_mg", "potassium_mg", "magnesium_mg", "zinc_mg",
  "vitamin_a_mcg", "vitamin_c_mg", "vitamin_d_mcg", "vitamin_e_mg", "vitamin_k_mcg",
  "vitamin_b6_mg", "vitamin_b12_mcg", "folate_mcg"
];

export function estimateVietnameseDish(
  dish: (typeof vietnameseDishEstimates)[number],
  foods: ReadonlyMap<string, Record<string, unknown>>
) {
  const ingredients = Object.entries(dish.ingredients).map(([id, grams]) => ({ food: foods.get(id), grams: grams! }));
  if (ingredients.some(({ food }) => nutrientColumns.slice(0, 4).some((key) => typeof food?.[key] !== "number"))) return undefined;
  const servingGrams = ingredients.reduce((sum, item) => sum + item.grams, 0);
  const nutrients = Object.fromEntries(nutrientColumns.map((key) => {
    let total = 0;
    for (const { food, grams } of ingredients) {
      const value = food?.[key];
      if (typeof value !== "number") return [key, null];
      total += value * grams;
    }
    return [key, total / servingGrams];
  }));
  const [name_vi, name_en, ...aliases] = dish.names;
  return {
    ...nutrients,
    id: dish.id,
    name_vi,
    name_en,
    search_aliases: aliases,
    serving_grams: servingGrams,
    source: "vietnamese_recipe",
    source_url: "https://fdc.nal.usda.gov/",
    source_license_id: "CC0-1.0",
    data_quality: "estimated_recipe"
  };
}
