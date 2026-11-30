import { foldFoodSearchWord, foodSearchWords } from "./nutrition-pack-search";
import { nutritionPackVariantId } from "./nutrition-pack-variant-id";

type Row = Record<string, unknown>;
type Names = { vi: string; en: string };
type Variant = { base: Names; method: Method; fat?: "added" | "none" };
type Member = { id: string; calories: number };
type Group = { variant: Variant; members: Member[]; split: boolean };
type ReadRows = (sql: string, bind: Record<string, string | number>) => Row[];

const methods = {
  boiled: { vi: "luộc", en: "boiled" },
  grilled: { vi: "nướng vỉ", en: "grilled" },
  roasted: { vi: "nướng", en: "roasted" },
  broiled: { vi: "nướng lửa trên", en: "broiled" },
  bakedOrBroiled: { vi: "nướng lò hoặc nướng lửa trên", en: "baked or broiled" },
  bakedBroiledOrRoasted: { vi: "nướng (không rõ kiểu)", en: "baked, broiled, or roasted" },
  fried: { vi: "chiên", en: "fried" },
  braised: { vi: "om", en: "braised" },
  kho: { vi: "kho", en: "simmered in sauce" },
  steamed: { vi: "hấp", en: "steamed" },
  raw: { vi: "sống", en: "raw" },
  stewed: { vi: "hầm", en: "stewed" },
  poached: { vi: "chần", en: "poached" },
  baked: { vi: "nướng lò", en: "baked" },
  sauteed: { vi: "xào", en: "sautéed" },
  omelet: { vi: "tráng", en: "omelet" },
  scrambled: { vi: "khuấy", en: "scrambled" },
  omeletOrScrambled: { vi: "tráng hoặc khuấy", en: "omelet or scrambled" },
  cooked: { vi: "đã nấu", en: "cooked, method unspecified" },
  pickled: { vi: "ngâm chua", en: "pickled" }
} satisfies Record<string, Names>;
type Method = keyof typeof methods;

const chickenBreast = { vi: "Ức gà", en: "Chicken breast" };
const chickenEgg = { vi: "Trứng gà", en: "Chicken egg" };
const focusNames = new Map([
  ["uc ga", chickenBreast], ["chicken breast", chickenBreast], ["chicken breasts", chickenBreast],
  ["trung", chickenEgg], ["trung ga", chickenEgg], ["egg", chickenEgg], ["eggs", chickenEgg],
  ["chicken egg", chickenEgg], ["chicken eggs", chickenEgg]
]);

const prepMethod = new Map<string, Method>([
  ["boiled", "boiled"], ["hard-boiled", "boiled"], ["soft-boiled", "boiled"], ["boiled or poached", "boiled"],
  ["grilled", "grilled"], ["grilled without sauce", "grilled"], ["roasted", "roasted"], ["rotisserie", "roasted"],
  ["broiled", "broiled"], ["baked or broiled", "bakedOrBroiled"], ["baked/broiled/roasted", "bakedBroiledOrRoasted"],
  ["fried", "fried"], ["braised", "braised"], ["simmered in sauce", "kho"], ["steamed", "steamed"], ["raw", "raw"],
  ["stewed", "stewed"], ["poached", "poached"], ["baked", "baked"], ["sauteed", "sauteed"],
  ["omelet", "omelet"], ["scrambled", "scrambled"], ["ns as to cooking method", "cooked"], ["pickled", "pickled"]
]);
const addedFat = /^(?:no (?:added fat|fat added)|fat added|ns as to (?:added )?fat|(?:made )?with (?:added fat|oil|butter|margarine|animal fat or meat drippings|cooking spray))$/;
const minorQualifier = /^(?:cooked|fresh|whole|frozen|pasteurized|boneless|skinless|skin (?:eaten|not eaten|on|off)|with(?:out)? skin|meat (?:and skin|only)|with added solution|drained|from (?:raw|pre-cooked|fast food \/ restaurant))$/;

function classify(row: Row): Variant | undefined {
  if (row.source !== "usda_fdc" || row.barcode || row.brand) return undefined;
  const english = String(row.name_en).toLowerCase()
    .replace("baked, broiled, or roasted", "baked/broiled/roasted")
    .replace(/,? \(includes foods for usda's food distribution program\)$/, "");
  const [head, ...parts] = english.split(",").map((part) => part.trim());
  let base: Names;
  let method: Method | undefined;
  let fat: Variant["fat"];
  if (head === "chicken breast") {
    base = chickenBreast;
  } else if (head === "roasted skinless chicken breast") {
    base = chickenBreast;
    method = "roasted";
  } else if (head === "chicken" && parts.includes("breast")
    && parts.every((part) => !/^(?:back|drumstick|leg|thigh|wing)s?$/.test(part))) {
    base = chickenBreast;
    for (const qualifier of ["breast", "broiler or fryers", "broilers or fryers", "broiler", "bbq", "original seasoning"]) {
      if (parts.includes(qualifier)) parts.splice(parts.indexOf(qualifier), 1);
    }
  } else if (head === "egg" && parts[0] === "whole") {
    base = chickenEgg;
    parts.shift();
  } else if (head === "hard-boiled egg" || head === "soft-boiled egg" || head === "egg omelet or scrambled egg") {
    base = chickenEgg;
    method = head === "egg omelet or scrambled egg" ? "omeletOrScrambled" : "boiled";
  } else if (english === "eggs, grade a, large, egg whole") {
    return { base: chickenEgg, method: "raw" };
  } else {
    const vi = String(row.name_vi).split(",")[0].trim();
    if (!head || vi === row.name_vi || vi.includes("(") || !parts.length) return undefined;
    base = { vi, en: String(row.name_en).split(",")[0].trim() };
  }

  for (const part of parts) {
    const qualifier = part.startsWith("fried ") ? part.slice(6) : part;
    const hasFatQualifier = addedFat.test(qualifier);
    const friedWithFat = part !== qualifier && hasFatQualifier;
    const prep = friedWithFat ? "fried" : prepMethod.get(part);
    if (hasFatQualifier && !qualifier.startsWith("ns ")) {
      fat = qualifier.startsWith("no ") ? "none" : "added";
    }
    if (prep) {
      if (method && method !== prep) return undefined;
      method = prep;
    } else if (!minorQualifier.test(part) && !addedFat.test(part)) {
      return undefined;
    }
  }
  return method ? { base, method, fat: method === "fried" && base === chickenEgg ? fat : undefined } : undefined;
}

function queryKey(value: string) {
  return foodSearchWords(value).map(foldFoodSearchWord).join(" ");
}

function matchesAllWords(name: string, query: string) {
  const words = foodSearchWords(name).map((word) => word.toLowerCase());
  return foodSearchWords(query.toLowerCase()).every((word) =>
    word === foldFoodSearchWord(word) ? words.some((candidate) => foldFoodSearchWord(candidate) === word) : words.includes(word));
}

function namesFor({ base, method, fat }: Variant): Names {
  const prep = methods[method];
  const viFat = fat === "none" ? ", không thêm chất béo" : fat === "added" ? ", có thêm chất béo" : "";
  const enFat = fat === "none" ? ", no added fat" : fat === "added" ? ", with added fat" : "";
  return { vi: `${base.vi} ${prep.vi}${viFat}`, en: `${base.en}, ${prep.en}${enFat}` };
}

const primaryMethods = new Map<string, Variant>();
for (const [alias, base] of focusNames) {
  for (const [method, names] of Object.entries(methods) as [Method, Names][]) {
    const suffix = queryKey(alias.includes("chicken") || /^eggs?$/.test(alias) ? names.en : names.vi);
    primaryMethods.set(`${alias} ${suffix}`, { base, method });
    primaryMethods.set(`${suffix} ${alias}`, { base, method });
  }
}
for (const [query, variant] of [
  ["boiled egg", { base: chickenEgg, method: "boiled" }],
  ["hard boiled egg", { base: chickenEgg, method: "boiled" }],
  ["grilled chicken breast", { base: chickenBreast, method: "grilled" }],
  ["roasted chicken breast", { base: chickenBreast, method: "roasted" }]
] as const) primaryMethods.set(query, variant);

const nutrientFields = [
  "calories", "protein", "carbs", "fat", "fiber", "sugar", "sodium_mg", "calcium_mg",
  "iron_mg", "potassium_mg", "magnesium_mg", "zinc_mg", "vitamin_a_mcg", "vitamin_c_mg",
  "vitamin_d_mcg", "vitamin_e_mg", "vitamin_k_mcg", "vitamin_b6_mg", "vitamin_b12_mcg", "folate_mcg"
];

function average(rows: Row[], field: string) {
  const values = rows.map((row) => row[field]).filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function displayGroup(group: Group, rows: Row[]): Row {
  const names = namesFor(group.variant);
  const rangeStart = group.members[0].calories;
  const rangeEnd = group.members[group.members.length - 1].calories;
  const range = rangeStart === rangeEnd ? String(Math.round(rangeStart)) : `${Math.round(rangeStart)}–${Math.round(rangeEnd)}`;
  const suffix = group.split ? ` (${range} kcal/100 g)` : "";
  const labels = {
    name_vi: names.vi + suffix,
    name_en: names.en + suffix,
    search_aliases: [...new Set([names.vi, names.en, ...rows.flatMap((row) => [
      String(row.name_vi), String(row.name_en), ...(Array.isArray(row.search_aliases) ? row.search_aliases.map(String) : [])
    ])])]
  };
  if (rows.length === 1) return { ...rows[0], ...labels };
  return {
    ...labels,
    id: nutritionPackVariantId(rows.map((row) => String(row.id))),
    source: "usda_fdc",
    source_license_id: rows[0].source_license_id,
    serving_grams: 100,
    data_quality: rows.every((row) => row.data_quality === "complete") ? "complete" : "partial",
    ...Object.fromEntries(nutrientFields.map((field) => [field, average(rows, field)]))
  };
}

export class NutritionPackFoodVariantIndex {
  private groupsById?: Map<string, Group>;

  private index(readRows: ReadRows, schemaVersion: number) {
    if (this.groupsById) return this.groupsById;
    const families = new Map<string, { variant: Variant; members: Member[] }>();
    for (const row of readRows(`SELECT id, name_en, name_vi, source, calories FROM foods
      WHERE source='usda_fdc' ${schemaVersion >= 3 ? "AND translation_status='reviewed'" : ""}`, {})) {
      const variant = classify(row);
      if (!variant || typeof row.calories !== "number" || !Number.isFinite(row.calories)) continue;
      const key = `${queryKey(variant.base.en)}:${variant.method}:${variant.fat ?? ""}`;
      const family = families.get(key) ?? { variant, members: [] };
      family.members.push({ id: String(row.id), calories: row.calories });
      families.set(key, family);
    }
    this.groupsById = new Map();
    for (const { variant, members } of families.values()) {
      const clusters: Member[][] = [];
      for (const member of members.sort((a, b) => a.calories - b.calories || a.id.localeCompare(b.id))) {
        const last = clusters.at(-1);
        if (last && member.calories - last[0].calories <= 30) last.push(member);
        else clusters.push([member]);
      }
      for (const cluster of clusters) {
        if (cluster.length === 1 && variant.base !== chickenBreast && variant.base !== chickenEgg && clusters.length === 1) continue;
        const group = { variant, members: cluster, split: clusters.length > 1 };
        for (const { id } of cluster) this.groupsById.set(id, group);
      }
    }
    return this.groupsById;
  }

  group(readRows: ReadRows, schemaVersion: number, rows: Row[], query: string, columns: string): Row[] {
    const foldedQuery = queryKey(query);
    const focus = focusNames.get(foldedQuery);
    const methodFocus = primaryMethods.get(foldedQuery);
    if (!focus && !methodFocus && !rows.some(classify)) return rows;
    const index = this.index(readRows, schemaVersion);
    const methodOrder = Object.keys(methods);
    const base = focus ?? methodFocus?.base;
    const focused = base ? [...new Set(index.values())]
      .filter(({ variant }) => variant.base === base && (!methodFocus || variant.method === methodFocus.method))
      .sort((a, b) => methodOrder.indexOf(a.variant.method) - methodOrder.indexOf(b.variant.method)) : [];
    const methodWords = methodFocus ? foodSearchWords(namesFor(methodFocus).vi) : [];
    const matchQuery = foodSearchWords(query).map((word) =>
      methodWords.find((canonical) => foldFoodSearchWord(canonical) === foldFoodSearchWord(word)) ?? word).join(" ");
    const matchingRows = methodFocus ? rows.filter((row) =>
      [String(row.name_vi), String(row.name_en)].some((name) => matchesAllWords(name, matchQuery))) : rows;
    const matchedItems = matchingRows.map((row) => index.get(String(row.id)) ?? row);
    const items = focused.length ? [...focused, ...(methodFocus ? matchedItems : [])] : matchedItems;
    const groups = new Set(items.filter((item): item is Group => "members" in item));
    if (!groups.size) return matchingRows;
    const ids = [...groups].flatMap(({ members }) => members.map(({ id }) => id));
    const byId = new Map(readRows(`SELECT ${columns} FROM foods f WHERE f.id IN (SELECT value FROM json_each($ids))`,
      { $ids: JSON.stringify(ids) }).map((row) => [String(row.id), row]));
    for (const row of rows) byId.set(String(row.id), row);
    const displayed = new Map([...groups].map((group) => [
      group, displayGroup(group, group.members.map(({ id }) => byId.get(id)!))
    ]));
    return [...new Set(items)].map((item) => "members" in item ? displayed.get(item as Group)! : item);
  }
}
