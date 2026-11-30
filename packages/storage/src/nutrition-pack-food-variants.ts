import { foldFoodSearchWord, foodSearchWords } from "./nutrition-pack-search";
import { nutritionPackVariantId } from "./nutrition-pack-variant-id";

type Row = Record<string, unknown>;
type Names = { vi: string; en: string };
type Variant = { base: Names; method: Method };
type Member = { id: string; calories: number; nameEn: string };
type Group = { variant: Variant; members: Member[]; averageMembers: Member[] };
type ReadRows = (sql: string, bind: Record<string, string | number>) => Row[];

const methods = {
  boiled: { vi: "luộc", en: "boiled" },
  roasted: { vi: "nướng", en: "roasted" },
  fried: { vi: "chiên", en: "fried" },
  breaded: { vi: "chiên xù", en: "breaded and fried" },
  braised: { vi: "om", en: "braised" },
  kho: { vi: "kho", en: "simmered in sauce" },
  steamed: { vi: "hấp", en: "steamed" },
  raw: { vi: "sống", en: "raw" },
  stewed: { vi: "hầm", en: "stewed" },
  poached: { vi: "chần", en: "poached" },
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
  ["grilled", "roasted"], ["grilled without sauce", "roasted"], ["roasted", "roasted"], ["rotisserie", "roasted"],
  ["baked", "roasted"], ["broiled", "roasted"], ["baked or broiled", "roasted"], ["baked/broiled/roasted", "roasted"],
  ["fried", "fried"], ["braised", "braised"], ["simmered in sauce", "kho"], ["steamed", "steamed"], ["raw", "raw"],
  ["stewed", "stewed"], ["poached", "poached"], ["sauteed", "sauteed"],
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

  const friedWithCoating = base === chickenBreast && parts.includes("fried")
    && parts.some((part) => /^(?:coated|batter|flour)$/.test(part));
  const coatingNotEaten = parts.some((part) => /\bcoating not eaten$/.test(part));
  for (const part of parts) {
    const qualifier = part.startsWith("fried ") ? part.slice(6) : part;
    const hasFatQualifier = addedFat.test(qualifier);
    const friedWithFat = part !== qualifier && hasFatQualifier;
    const prep = friedWithFat ? "fried" : prepMethod.get(part);
    if (prep) {
      if (method && method !== prep) return undefined;
      method = prep;
    } else if (!minorQualifier.test(part) && !hasFatQualifier && !(friedWithCoating
      && /^(?:coated|batter|flour|prepared skinless|(?:skin (?:\/|and) )?coating (?:not )?eaten)$/.test(part))) {
      return undefined;
    }
  }
  return method ? { base, method: friedWithCoating && !coatingNotEaten ? "breaded" : method } : undefined;
}

function queryKey(value: string) {
  return foodSearchWords(value).map(foldFoodSearchWord).join(" ");
}

function matchesAllWords(name: string, query: string) {
  const words = foodSearchWords(name).map((word) => word.toLowerCase());
  return foodSearchWords(query.toLowerCase()).every((word) =>
    word === foldFoodSearchWord(word) ? words.some((candidate) => foldFoodSearchWord(candidate) === word) : words.includes(word));
}

function namesFor({ base, method }: Variant): Names {
  const prep = methods[method];
  return { vi: `${base.vi} ${prep.vi}`, en: `${base.en}, ${prep.en}` };
}

const methodAliases = new Map<Method, string[]>([
  ["roasted", ["grilled", "baked", "broiled", "rotisserie", "baked or broiled", "nướng vỉ", "nướng lò", "nướng lửa trên"]],
  ["boiled", ["hard boiled", "soft boiled"]]
]);

const primaryMethods = new Map<string, Variant>();
for (const [alias, base] of focusNames) {
  for (const [method, names] of Object.entries(methods) as [Method, Names][]) {
    for (const label of [names.vi, names.en, ...(methodAliases.get(method) ?? [])]) {
      const suffix = queryKey(label);
      primaryMethods.set(`${alias} ${suffix}`, { base, method });
      primaryMethods.set(`${suffix} ${alias}`, { base, method });
    }
  }
}

function isDefaultQuery({ base, method }: Variant, query: string) {
  const prep = methods[method];
  return [base.vi, base.en].some((baseName) => query === queryKey(baseName)
    || [prep.vi, prep.en].some((label) =>
      query === queryKey(`${baseName} ${label}`) || query === queryKey(`${label} ${baseName}`)));
}

function skinQualifier(query: string) {
  const match = /^(.*) (co da|an ca da|with skin|skin on|bo da|khong an da|khong da|without skin|skin off)$/.exec(query);
  if (!match) return undefined;
  const method = primaryMethods.get(match[1]);
  if (method?.base !== chickenBreast) return undefined;
  const skinOn = /^(?:co da|an ca da|with skin|skin on)$/.test(match[2]);
  const sourceWords = skinOn ? /\b(?:skin eaten|skin on|with skin|meat and skin)\b/i
    : /\b(?:skin not eaten|skin off|without skin|skinless|meat only)\b/i;
  return { method: method.method, sourceWords };
}

const nutrientFields = [
  "calories", "protein", "carbs", "fat", "fiber", "sugar", "sodium_mg", "calcium_mg",
  "iron_mg", "potassium_mg", "magnesium_mg", "zinc_mg", "vitamin_a_mcg", "vitamin_c_mg",
  "vitamin_d_mcg", "vitamin_e_mg", "vitamin_k_mcg", "vitamin_b6_mg", "vitamin_b12_mcg", "folate_mcg"
];

function average(rows: Row[], field: string) {
  const values = rows.map((row) => row[field]).filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function displayGroup(group: Group, byId: Map<string, Row>): Row {
  const names = namesFor(group.variant);
  const members = group.members.map(({ id }) => byId.get(id)!);
  const rows = group.averageMembers.map(({ id }) => byId.get(id)!);
  const labels = {
    name_vi: names.vi,
    name_en: names.en,
    search_aliases: [...new Set([names.vi, names.en, ...members.flatMap((row) => [
      String(row.name_vi), String(row.name_en), ...(Array.isArray(row.search_aliases) ? row.search_aliases.map(String) : [])
    ])])]
  };
  if (members.length === 1) return { ...members[0], ...labels };
  return {
    ...labels,
    id: nutritionPackVariantId(group.members.map(({ id }) => id)),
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
      const key = `${queryKey(variant.base.en)}:${variant.method}`;
      const family = families.get(key) ?? { variant, members: [] };
      family.members.push({ id: String(row.id), calories: row.calories, nameEn: String(row.name_en) });
      families.set(key, family);
    }
    this.groupsById = new Map();
    for (const { variant, members } of families.values()) {
      if (members.length === 1 && variant.base !== chickenBreast && variant.base !== chickenEgg) continue;
      members.sort((a, b) => a.calories - b.calories || a.id.localeCompare(b.id));
      const middle = (members.length - 1) / 2;
      const median = (members[Math.floor(middle)].calories + members[Math.ceil(middle)].calories) / 2;
      const averageMembers = members.filter(({ calories }) => Math.abs(calories - median) <= 30);
      const group = { variant, members, averageMembers: averageMembers.length ? averageMembers : members };
      for (const { id } of members) this.groupsById.set(id, group);
    }
    return this.groupsById;
  }

  group(readRows: ReadRows, schemaVersion: number, rows: Row[], query: string, columns: string): Row[] {
    const foldedQuery = queryKey(query);
    const focus = focusNames.get(foldedQuery);
    const methodFocus = primaryMethods.get(foldedQuery);
    const skin = skinQualifier(foldedQuery);
    if (!focus && !methodFocus && !skin && !rows.some(classify)) return rows;
    const index = this.index(readRows, schemaVersion);
    const hydrate = (ids: string[]) => readRows(`SELECT ${columns} FROM foods f WHERE f.id IN (SELECT value FROM json_each($ids))`,
      { $ids: JSON.stringify(ids) });
    const allGroups = [...new Set(index.values())];
    if (skin) {
      const group = allGroups.find(({ variant }) => variant.base === chickenBreast && variant.method === skin.method);
      const matches = group?.members.filter(({ nameEn }) => skin.sourceWords.test(nameEn)) ?? [];
      if (matches.length) {
        const byId = new Map(hydrate(matches.map(({ id }) => id)).map((row) => [String(row.id), row]));
        return matches.map(({ id }) => byId.get(id)!);
      }
    }
    const methodOrder = Object.keys(methods);
    const base = focus ?? methodFocus?.base;
    const focused = base ? allGroups
      .filter(({ variant }) => variant.base === base && (!methodFocus || variant.method === methodFocus.method))
      .filter(({ variant }) => !focus || (variant.method !== "cooked" && variant.method !== "omeletOrScrambled"))
      .sort((a, b) => methodOrder.indexOf(a.variant.method) - methodOrder.indexOf(b.variant.method)) : [];
    const methodWords = methodFocus ? foodSearchWords(namesFor(methodFocus).vi) : [];
    const matchQuery = foodSearchWords(query).map((word) =>
      methodWords.find((canonical) => foldFoodSearchWord(canonical) === foldFoodSearchWord(word)) ?? word).join(" ");
    const matchingRows = methodFocus ? rows.filter((row) =>
      [String(row.name_vi), String(row.name_en)].some((name) => matchesAllWords(name, matchQuery))) : rows;
    const matchedItems = matchingRows.map((row) => {
      const group = index.get(String(row.id));
      if (!group) return row;
      const specific = !focus && !methodFocus && !isDefaultQuery(group.variant, foldedQuery)
        && [String(row.name_vi), String(row.name_en)].some((name) => matchesAllWords(name, query));
      return specific ? row : group;
    });
    const items = focused.length ? [...focused, ...(methodFocus ? matchedItems : [])] : matchedItems;
    const groups = new Set(items.filter((item): item is Group => "members" in item));
    if (!groups.size) return matchingRows;
    const ids = [...groups].flatMap(({ members }) => members.map(({ id }) => id));
    const byId = new Map(hydrate(ids).map((row) => [String(row.id), row]));
    for (const row of rows) byId.set(String(row.id), row);
    const displayed = new Map([...groups].map((group) => [
      group, displayGroup(group, byId)
    ]));
    return [...new Set(items)].map((item) => "members" in item ? displayed.get(item as Group)! : item);
  }
}
