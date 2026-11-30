// @vitest-environment node

import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { searchNutritionPackFoods } from "./nutrition-pack-foods";
import { NutritionPackFoodVariantIndex } from "./nutrition-pack-food-variants";
import { nutritionPackMemberIds } from "./nutrition-pack-variant-id";
import { exactFoodNameRank, nutritionPackSearchQueries, wholeFoodNameRank } from "./nutrition-pack-search";
import { estimateVietnameseDish, fallbackVietnameseFoodName, vietnameseDishEstimates, vietnameseFoodName, vietnameseFoodsMatching } from "./vietnamese-food-names";

const releasedPackPath = process.env.GYM_NUTRITION_PACK_DB
  ?? fileURLToPath(new URL("../../../outputs/gym-local-nutrition-2026.11.2.sqlite3", import.meta.url));

describe("offline food variant groups", () => {
  it("averages one everyday method within 30 kcal of the median and retains every member ID", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(readFileSync(new URL("../../../content/nutrition-pack-schema-v3.sql", import.meta.url), "utf8"));
      db.exec(`
        INSERT INTO foods (id, name_vi, name_en, source, translation_status, calories, protein, carbs, fat, iron_mg, data_quality)
        VALUES
          ('low', 'Ức gà nướng bỏ da', 'Chicken breast, grilled, skin not eaten', 'usda_fdc', 'reviewed', 140, 20, 0, 4, NULL, 'partial'),
          ('edge', 'Ức gà nướng có da', 'Chicken breast, roasted, skin eaten', 'usda_fdc', 'reviewed', 170, 24, 2, 6, 2, 'complete'),
          ('high', 'Ức gà nướng vỉ ở nhà hàng', 'Chicken breast, grilled, skin eaten, from fast food / restaurant', 'usda_fdc', 'reviewed', 230, 32, 1, 8, 3, 'complete'),
          ('raw', 'Ức gà sống', 'Chicken breast, raw, skin eaten', 'usda_fdc', 'reviewed', 145, 21, 0, 3, 1, 'complete'),
          ('boiled', 'Ức gà luộc', 'Chicken breast, boiled, skinless', 'usda_fdc', 'reviewed', 145, 21, 0, 3, 1, 'complete'),
          ('steamed', 'Ức gà hấp', 'Chicken breast, steamed, skinless', 'usda_fdc', 'reviewed', 145, 21, 0, 3, 1, 'complete'),
          ('kho', 'Trứng gà kho', 'Egg, whole, simmered in sauce', 'usda_fdc', 'reviewed', 150, 12, 2, 8, 1, 'complete'),
          ('duck_skinless', 'Vịt, nướng, không ăn da', 'Duck, roasted, skin not eaten', 'usda_fdc', 'reviewed', 200, 24, 0, 11, 3, 'complete'),
          ('duck_with_skin', 'Vịt, nướng, ăn cả da', 'Duck, roasted, skin eaten', 'usda_fdc', 'reviewed', 336, 19, 0, 28, 1, 'complete'),
          ('custom', 'Ức gà nướng riêng', 'Chicken breast, grilled, skinless', 'custom', 'reviewed', 150, 99, 0, 0, 1, 'complete');
        CREATE VIRTUAL TABLE food_fts USING fts5(name_vi, name_en, aliases, tokenize='unicode61 remove_diacritics 2');
        INSERT INTO food_fts (rowid, name_vi, name_en, aliases) SELECT rowid, name_vi, name_en, '' FROM foods;
      `);
      db.function("gym_food_name_rank", (name, query) => exactFoodNameRank(String(name), String(query)));
      db.function("gym_food_whole_name_rank", (name, query) => wholeFoodNameRank(String(name), String(query)));
      const variants = new NutritionPackFoodVariantIndex();
      const search = (query: string, limit = 30) => searchNutritionPackFoods(
        (sql, bind) => db.prepare(sql).all(bind), 3, query, limit, "2026.11.2", variants
      );
      const [average] = search("ức gà nướng vỉ");
      expect(search("ức gà nướng vỉ")).toEqual([average]);
      expect(search("grilled chicken breast", 1)).toEqual([average]);
      expect(average).toMatchObject({
        id: expect.stringMatching(/^variant_v1_/), name_vi: "Ức gà nướng",
        calories: 155, protein: 22, carbs: 1, fat: 5, iron_mg: 2, vitamin_c_mg: null, serving_grams: 100
      });
      expect(average.source_food_id).toBeUndefined();
      expect(nutritionPackMemberIds(`pack_${average.id}`)).toEqual(["edge", "high", "low"]);
      for (const query of ["ức gà nướng có da", "grilled chicken breast with skin"]) {
        const withSkin = search(query);
        expect(withSkin.map(({ id }) => id), query).toEqual(["edge", "high"]);
        expect(withSkin[1]).toMatchObject({ id: "high", calories: 230 });
      }
      expect(search("uc ga").map(({ id }) => id)).toEqual(["boiled", average.id, "steamed", "raw"]);
      expect(search("trứng gà kho")).toEqual([expect.objectContaining({ id: "kho", name_vi: "Trứng gà kho" })]);
      expect(search("vịt nướng")).toEqual([
        expect.objectContaining({ name_vi: "Vịt nướng", calories: 268, protein: 21.5, fat: 19.5, iron_mg: 2 })
      ]);
      expect(search("ức gà nướng riêng")).toContainEqual(expect.objectContaining({ id: "custom", protein: 99 }));
    } finally {
      db.close();
    }
  });

  it.skipIf(!process.env.GYM_NUTRITION_PACK_DB && !existsSync(releasedPackPath))("reduces common chicken and egg queries on the released pack", () => {
    const db = new DatabaseSync(releasedPackPath, { readOnly: true });
    try {
      db.function("gym_food_name_rank", (name, query) => exactFoodNameRank(String(name), String(query)));
      db.function("gym_food_whole_name_rank", (name, query) => wholeFoodNameRank(String(name), String(query)));
      const variants = new NutritionPackFoodVariantIndex();
      const search = (query: string) => searchNutritionPackFoods((sql, bind) => db.prepare(sql).all(bind), 3, query, 50, "2026.11.2", variants);
      const chicken = search("ức gà");
      expect(chicken.map(({ name_vi }) => name_vi)).toEqual([
        "Ức gà nướng", "Ức gà chiên", "Ức gà chiên xù", "Ức gà om", "Ức gà sống", "Ức gà hầm", "Ức gà xào"
      ]);
      for (const query of ["uc ga", "chicken breast"]) expect(search(query).map(({ id }) => id), query).toEqual(chicken.map(({ id }) => id));
      const recipeRoast = search("roasted chicken breast").find(({ id }) => nutritionPackMemberIds(`pack_${id}`).includes("usda_171477"));
      expect(recipeRoast).toMatchObject({ name_vi: "Ức gà nướng", id: expect.stringMatching(/^variant_v1_/) });
      expect(recipeRoast?.calories).toBeCloseTo(172.92);
      for (const query of ["ức gà nướng có da", "roasted chicken breast with skin"]) {
        expect(search(query), query).toContainEqual(expect.objectContaining({ id: "usda_2705967", calories: 206 }));
      }
      const eggs = search("trứng");
      expect(eggs.map(({ name_vi }) => name_vi)).toEqual([
        "Trứng gà luộc", "Trứng gà nướng", "Trứng gà chiên", "Trứng gà sống", "Trứng gà chần",
        "Trứng gà tráng", "Trứng gà khuấy", "Trứng gà ngâm chua"
      ]);
      expect(eggs.find(({ name_vi }) => name_vi === "Trứng gà chiên")?.calories).toBeCloseTo(186.57);
      for (const query of ["trung", "egg"]) expect(search(query).map(({ id }) => id), query).toEqual(eggs.map(({ id }) => id));
      expect(search("trứng luộc")[0]).toMatchObject({ name_vi: "Trứng gà luộc", calories: 149 });
      expect(search("trung luoc").map(({ id }) => id)).not.toContain("usda_170166");
      expect(search("baked chicken breast")).not.toHaveLength(0);
      const friedChicken = search("ức gà chiên");
      expect(friedChicken[0]?.name_vi).toBe("Ức gà chiên");
      const breadedChicken = friedChicken.find(({ name_vi }) => name_vi === "Ức gà chiên xù");
      expect(nutritionPackMemberIds(`pack_${breadedChicken?.id}`)).toContain("usda_2705975");
      const plainIds = nutritionPackMemberIds(`pack_${friedChicken[0]?.id}`);
      const breadedIds = nutritionPackMemberIds(`pack_${breadedChicken?.id}`);
      for (const id of ["usda_2705974", "usda_2705977", "usda_2705979"]) {
        expect(plainIds).toContain(id);
        expect(breadedIds).not.toContain(id);
      }
      const shrimp = search("grilled shrimp");
      expect(shrimp[0]).toMatchObject({ id: "usda_2706362", calories: 110 });
      expect(shrimp.flatMap((row) => row.search_aliases ?? [])).not.toContain("Shrimp, baked or broiled");
      const noFat = search("trứng chiên không thêm chất béo");
      expect(noFat[0]).toMatchObject({ id: "usda_2707156", name_vi: "Trứng nguyên quả chiên không thêm chất béo", calories: 143 });
      expect(search("trứng vịt")).toContainEqual(expect.objectContaining({ id: "usda_172189" }));
      expect(search("trứng gà kho")).toEqual([]);
    } finally {
      db.close();
    }
  });
});

describe("nutritionPackSearchQueries", () => {
  it("returns nothing to search for an empty or punctuation-only query", () => {
    expect(nutritionPackSearchQueries("   ")).toBeNull();
    expect(nutritionPackSearchQueries("\"*^()")).toBeNull();
  });

  it("matches every typed word as a prefix and ranks names that follow the typed order", () => {
    expect(nutritionPackSearchQueries("thịt gà")).toEqual({
      match: "\"thịt\"* \"gà\"*",
      nameStart: "{name_vi name_en} : ((^ \"thịt\" + \"gà\" *))",
      namePhrase: "{name_vi name_en} : ((\"thịt\" + \"gà\" *))"
    });
  });

  it("also tries đ for unaccented words starting with d, which the tokenizer does not fold", () => {
    expect(nutritionPackSearchQueries("dau do")?.nameStart).toBe(
      "{name_vi name_en} : ((^ \"dau\" + \"do\" *) OR (^ \"đau\" + \"do\" *) OR (^ \"dau\" + \"đo\" *) OR (^ \"đau\" + \"đo\" *))"
    );
    expect(nutritionPackSearchQueries("da ga")?.namePhrase).toBe(
      "{name_vi name_en} : ((\"da\" + \"ga\" *) OR (\"đa\" + \"ga\" *))"
    );
  });

  it("strips FTS5 syntax so typed text cannot change the query", () => {
    expect(nutritionPackSearchQueries("name_vi:^\"cơm\"+ gà*")?.match).toBe("\"name_vi\"* \"cơm\"* \"gà\"*");
  });

  it("uses at most eight words", () => {
    expect(nutritionPackSearchQueries("a b c d e f g h i j")?.match.split(" AND ")).toHaveLength(8);
  });

  it("runs against Unicode FTS5 and matches both spellings without relying on stored aliases", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(`
        CREATE VIRTUAL TABLE food_fts USING fts5(name_vi, name_en, aliases, tokenize='unicode61 remove_diacritics 2');
        INSERT INTO food_fts VALUES ('Phở bò', 'Beef pho', ''), ('Cơm tấm', 'Broken rice', ''),
          ('Đậu đỏ', 'Red bean', ''), ('Da gà', 'Chicken skin', '');
      `);
      const search = db.prepare("SELECT name_vi FROM food_fts WHERE food_fts MATCH ? AND rowid IN (SELECT rowid FROM food_fts WHERE food_fts MATCH ?)");
      for (const [query, name] of [
        ["pho bo", "Phở bò"], ["phở bò", "Phở bò"], ["beef pho", "Phở bò"],
        ["com tam", "Cơm tấm"], ["cơm-tấm", "Cơm tấm"],
        ["dau do", "Đậu đỏ"], ["ĐẬU ĐỎ", "Đậu đỏ"], ["đa ga", "Da gà"]
      ]) {
        const built = nutritionPackSearchQueries(query)!;
        expect(search.get(built.match, built.nameStart)?.name_vi).toBe(name);
      }
    } finally {
      db.close();
    }
  });

  it("ranks the typed Vietnamese tone ahead of alternate folded names", () => {
    expect(exactFoodNameRank("Dầu ô liu", "dầu")).toBe(0);
    expect(exactFoodNameRank("Đậu que, đã nấu với dầu", "dầu")).toBe(1);
    expect(exactFoodNameRank("Đậu đỏ", "dầu")).toBe(3);
    expect(exactFoodNameRank("Đậu hũ mềm", "ĐẬU hu")).toBe(0);
  });

  it("prefers whole-word phrases to folded prefixes", () => {
    expect(wholeFoodNameRank("Phở bò", "pho bo")).toBe(0);
    expect(wholeFoodNameRank("Phở bò tái", "pho bo")).toBe(1);
    expect(wholeFoodNameRank("Bơ đậu phộng", "pho bo")).toBe(3);
  });
});

describe("Vietnamese names on the released pack", () => {
  it("matches Vietnamese and English names for common dishes and reviewed ingredients", () => {
    for (const query of ["phở bò", "pho bo", "beef pho"]) {
      expect(vietnameseFoodsMatching(query).dishes.map(({ id }) => id)).toEqual(["vi_search_pho_bo"]);
    }
    for (const query of ["cơm tấm", "com tam", "broken rice"]) {
      expect(vietnameseFoodsMatching(query).dishes.map(({ id }) => id)).toEqual(["vi_search_com_tam_suon_trung"]);
    }
    expect(vietnameseFoodsMatching("dau phu").ingredients).toContain("usda_172448");
    expect(vietnameseFoodsMatching("rice paper").ingredients).toContain("usda_2708166");
    expect(vietnameseFoodName("usda_2708166")?.[0]).toBe("Bánh tráng");
  });

  it("only uses overlay labels as a fallback for unreviewed ingredients", () => {
    expect(fallbackVietnameseFoodName("usda_2708403", "reviewed")).toBeUndefined();
    expect(fallbackVietnameseFoodName("usda_2708403", null)).toBe("Cơm trắng");
    expect(fallbackVietnameseFoodName("usda_2708403", "unreviewed")).toBe("Cơm trắng");
  });

  it("uses the overlay for legacy bilingual labels but keeps reviewed Vietnamese qualifiers", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(readFileSync(new URL("../../../content/nutrition-pack-schema-v3.sql", import.meta.url), "utf8"));
      db.exec(`
        INSERT INTO foods (id, name_vi, name_en, source, translation_status, calories, protein, carbs, fat, data_quality)
        VALUES ('usda_2707124', 'Súp (Soup, pho, with meat)', 'Soup, pho, with meat', 'usda_fdc', 'reviewed', 0, 0, 0, 0, 'partial'),
          ('usda_168914', 'Bún gạo', 'Cooked rice noodles', 'usda_fdc', 'reviewed', 0, 0, 0, 0, 'partial');
        CREATE VIRTUAL TABLE food_fts USING fts5(name_vi, name_en, aliases, tokenize='unicode61 remove_diacritics 2');
        INSERT INTO food_fts (rowid, name_vi, name_en, aliases) SELECT rowid, name_vi, name_en, '' FROM foods;
      `);
      db.function("gym_food_name_rank", (name, query) => exactFoodNameRank(String(name), String(query)));
      db.function("gym_food_whole_name_rank", (name, query) => wholeFoodNameRank(String(name), String(query)));
      for (const query of ["phở", "pho", "phở có thịt"]) {
        const results = searchNutritionPackFoods((sql, bind) => db.prepare(sql).all(bind), 3, query, 30);
        expect(results, query).toEqual([expect.objectContaining({
          id: "usda_2707124", name_vi: "Phở có thịt", search_aliases: ["pho with meat"]
        })]);
      }
      for (const [version, nameVi] of [["2026.11.1", "Bún gạo đã nấu"], ["2026.11.2", "Bún gạo"]]) {
        const results = searchNutritionPackFoods((sql, bind) => db.prepare(sql).all(bind), 3, "bún gạo", 30, version);
        expect(results, version).toContainEqual(expect.objectContaining({ id: "usda_168914", name_vi: nameVi }));
      }
    } finally {
      db.close();
    }
    expect(fallbackVietnameseFoodName("usda_2708403", "reviewed", {
      name_vi: "Cơm trắng (không rõ có thêm chất béo hay không)", name_en: "Cooked white rice"
    })).toBeUndefined();
  });

  it("estimates per 100g from all ingredients and keeps missing micronutrients unknown", () => {
    const dish = vietnameseDishEstimates[0];
    const rows = new Map(Object.keys(dish.ingredients).map((id) => [id, { calories: 100, protein: 10, carbs: 15, fat: 0 }]));
    expect(estimateVietnameseDish(dish, rows)).toMatchObject({
      serving_grams: 475, calories: 100, protein: 10, carbs: 15, fat: 0, sodium_mg: null, data_quality: "estimated_recipe"
    });
    rows.delete("usda_168914");
    expect(estimateVietnameseDish(dish, rows)).toBeUndefined();
  });

  it.skipIf(!process.env.GYM_NUTRITION_PACK_DB && !existsSync(releasedPackPath))("resolves both dish estimates from the released SQLite pack", () => {
    const db = new DatabaseSync(releasedPackPath, { readOnly: true });
    try {
      db.function("gym_food_name_rank", (name, query) => exactFoodNameRank(String(name), String(query)));
      db.function("gym_food_whole_name_rank", (name, query) => wholeFoodNameRank(String(name), String(query)));
      const search = (query: string, limit = 30) => searchNutritionPackFoods(
        (sql, bind) => db.prepare(sql).all(bind), 3, query, limit
      );
      for (const query of ["pho bo", "phở bò", "beef pho"]) {
        const results = search(query);
        expect(results.map((food) => food.name_vi), query).toEqual(["Phở bò"]);
        expect(results[0]).toMatchObject({ id: "vi_search_pho_bo", serving_grams: 475, data_quality: "estimated_recipe" });
        expect(results[0]?.calories).toBeCloseTo(72.431579, 5);
      }
      const [comTam] = search("com tam");
      expect(comTam).toMatchObject({ id: "vi_search_com_tam_suon_trung", serving_grams: 340, data_quality: "estimated_recipe" });
      expect(comTam?.calories).toBeCloseTo(144.544118, 5);
      expect(search("cơm tẻ")).toContainEqual(expect.objectContaining({
        id: "usda_2708403",
        name_vi: "Cơm trắng (không rõ có thêm chất béo hay không)",
        search_aliases: ["Cơm trắng", "cơm tẻ"]
      }));
      expect(search("cơm trắng").map(({ id }) => id)).toEqual(expect.arrayContaining([
        "usda_2708404", "usda_2708405", "usda_2708406"
      ]));
      for (const query of ["xôi trắng", "xoi trang"]) {
        const [first, ...otherResults] = search(query);
        expect(first?.name_vi, query).toBe("Xôi trắng");
        expect(otherResults, query).toContainEqual(expect.objectContaining({ id: "usda_2708422" }));
      }
      const oilResults = search("dầu");
      const oliveOilIndex = oilResults.findIndex((food) => food.name_en === "Olive oil");
      expect(oliveOilIndex).toBeGreaterThanOrEqual(0);
      expect(oilResults.slice(0, oliveOilIndex).every((food) => exactFoodNameRank(String(food.name_vi), "dầu") === 0)).toBe(true);
      for (const [query, id] of [
        ["kim chi", "usda_2710077"], ["rau bina sống", "usda_168462"], ["tôm sấy khô", "usda_2706366"]
      ]) {
        expect(search(query).map((row) => row.id), query).toContain(id);
      }
      for (const query of ["tóp mỡ heo", "top mo heo", "pork cracklings"]) {
        expect(search(query), query).toContainEqual(expect.objectContaining({
          id: "usda_2705895", name_vi: "Tóp mỡ heo", name_en: "Pork, cracklings", translation_status: "reviewed"
        }));
      }
    } finally {
      db.close();
    }
  });
});
