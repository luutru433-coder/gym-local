import { exactFoodNameRank, foldFoodSearchWord, foodSearchWords, nutritionPackSearchQueries, wholeFoodNameRank } from "./nutrition-pack-search";
import { NutritionPackFoodVariantIndex } from "./nutrition-pack-food-variants";
import { estimateVietnameseDish, fallbackVietnameseFoodName, vietnameseFoodName, vietnameseFoodsMatching } from "./vietnamese-food-names";

export function searchNutritionPackFoods(
  readRows: (sql: string, bind: Record<string, string | number>) => Record<string, unknown>[],
  schemaVersion: number,
  query: string,
  limit: number,
  packVersion?: string,
  variants = new NutritionPackFoodVariantIndex()
): Record<string, unknown>[] {
  const queries = nutritionPackSearchQueries(String(query));
  if (!queries) return [];
  const queryWords = foodSearchWords(query);
  const hasAccents = queryWords.some((word) => word.toLowerCase() !== foldFoodSearchWord(word));
  const preferShortLabels = hasAccents && queryWords.length === 1;
  const schema3Columns = schemaVersion >= 3
    ? `, f.source_dataset_id, f.source_dataset_version, f.source_license_id,
      f.translation_status, f.translation_reviewed_at`
    : `, NULL AS source_dataset_id, NULL AS source_dataset_version, NULL AS source_license_id,
      NULL AS translation_status, NULL AS translation_reviewed_at`;
  const visibilityFilter = schemaVersion >= 3 ? "AND f.translation_status='reviewed'" : "";
  const maxResults = Math.min(50, Math.max(1, Number(limit) || 30));
  const columns = `f.id, f.name_vi, f.name_en, f.source, f.source_food_id, f.source_url,
      f.serving_label, f.serving_grams, f.calories, f.protein, f.carbs, f.fat,
      f.fiber, f.sugar, f.sodium_mg, f.calcium_mg, f.iron_mg, f.potassium_mg,
      f.magnesium_mg, f.zinc_mg, f.vitamin_a_mcg, f.vitamin_c_mg, f.vitamin_d_mcg,
      f.vitamin_e_mg, f.vitamin_k_mcg, f.vitamin_b6_mg, f.vitamin_b12_mcg,
      f.folate_mcg, f.data_quality ${schema3Columns}`;
  const overlay = vietnameseFoodsMatching(query);
  const overlayIds = [...new Set([...overlay.ingredients, ...overlay.dishes.flatMap(({ ingredients }) => Object.keys(ingredients))])];
  const overlayRows = overlayIds.length ? readRows(
    `SELECT ${columns} FROM foods f WHERE f.source = 'usda_fdc' AND f.id IN (SELECT value FROM json_each($ids))`,
    { $ids: JSON.stringify(overlayIds) }
  ) : [];
  const overlayById = new Map(overlayRows.map((row) => [String(row.id), row]));
  const dishRows = overlay.dishes.flatMap((dish) => {
    const estimated = estimateVietnameseDish(dish, overlayById);
    return estimated ? [estimated] : [];
  });
  const exactDish = dishRows.length > 0 && queryWords.length > 1
    && overlay.dishes.some((dish) => dishRows.some((row) => row.id === dish.id)
      && dish.names.some((name) => wholeFoodNameRank(name, query) === 0));
  const ingredientRows = overlay.ingredients.flatMap((id) => {
    const row = overlayById.get(id);
    return row && (!exactDish || [String(row.name_vi), String(row.name_en), ...(vietnameseFoodName(id) ?? [])]
      .some((name) => wholeFoodNameRank(name, query) < 3)) ? [row] : [];
  });
  const wholeRank = "min(gym_food_whole_name_rank(f.name_vi, $query), gym_food_whole_name_rank(f.name_en, $query))";
  const indexedRows = readRows(
    `SELECT ${columns}
      FROM food_fts JOIN foods f ON f.rowid = food_fts.rowid
      WHERE food_fts MATCH $match ${visibilityFilter} ${exactDish ? `AND ${wholeRank} < 3` : ""}
      ORDER BY ${hasAccents ? "gym_food_name_rank(f.name_vi, $query)," : ""} ${wholeRank}, CASE
          WHEN f.rowid IN (SELECT rowid FROM food_fts WHERE food_fts MATCH $nameStart) THEN 0
          WHEN f.rowid IN (SELECT rowid FROM food_fts WHERE food_fts MATCH $namePhrase) THEN 1
          ELSE 2
        END,
        f.source <> 'usda_fdc',
        ${preferShortLabels ? "length(f.name_vi)," : ""}
        bm25(food_fts)
      LIMIT $limit`,
    {
      $match: queries.match,
      $nameStart: queries.nameStart,
      $namePhrase: queries.namePhrase,
      $query: query,
      $limit: maxResults
    }
  );
  const uniqueRows = new Map<string, Record<string, unknown>>([...dishRows, ...ingredientRows, ...indexedRows]
    .map((row) => [String(row.id), row]));
  const results = [...uniqueRows.values()].map((row) => {
    const names = row.source === "usda_fdc" && vietnameseFoodName(String(row.id));
    if (!names) return row;
    const fallbackName = fallbackVietnameseFoodName(String(row.id), row.translation_status, row, packVersion);
    if (!fallbackName) return { ...row, search_aliases: names.filter((name) => name !== row.name_vi) };
    return {
      ...row,
      name_vi: fallbackName,
      search_aliases: names.slice(1),
      translation_status: "reviewed",
      translation_reviewed_at: "2026-11-29"
    };
  });
  const aliasesFor = (row: Record<string, unknown>) => Array.isArray(row.search_aliases) ? row.search_aliases.map(String) : [];
  const matchesEntireName = (name: string) => wholeFoodNameRank(name, query) === 0
    && (!hasAccents || exactFoodNameRank(name, query) === 0);
  const entireNameRankFor = (row: Record<string, unknown>) => {
    if ([String(row.name_vi), String(row.name_en)].some(matchesEntireName)) return 0;
    return aliasesFor(row).some(matchesEntireName) ? 1 : 2;
  };
  const exactRankFor = (row: Record<string, unknown>) => Math.min(
    exactFoodNameRank(String(row.name_vi), query), ...aliasesFor(row).map((alias) => exactFoodNameRank(alias, query))
  );
  const wholeRankFor = (row: Record<string, unknown>) => Math.min(
    wholeFoodNameRank(String(row.name_vi), query), wholeFoodNameRank(String(row.name_en), query),
    ...aliasesFor(row).map((alias) => wholeFoodNameRank(alias, query))
  );
  results.sort((a, b) => entireNameRankFor(a) - entireNameRankFor(b)
    || (hasAccents ? exactRankFor(a) - exactRankFor(b) : 0)
    || wholeRankFor(a) - wholeRankFor(b));
  return variants.group(readRows, schemaVersion, results, query, columns).slice(0, maxResults);
}
