# Vietnamese names in offline food search

The app uses the existing released schema-3 pack. The search worker overlays Vietnamese names and aliases on selected FoodData Central records by stable FDC ID; it keeps their English names, nutrients and provenance. The overlay applies only to those entries: other foods retain their released pack labels, including bilingual USDA descriptions, and untranslated imports without a reviewed replacement stay out of ordinary search. Barcode and user-created names, existing diary snapshots and saved food IDs are unchanged.

The names and aliases in `packages/storage/src/vietnamese-food-names.ts` were checked against the underlying English descriptions in nutrition pack `2026.11.1` on 2026-11-29. The nutrient source is the USDA [FoodData Central](https://fdc.nal.usda.gov/) SR Legacy and FNDDS data in that pack (CC0). No paid-app data was used.

The two Vietnamese dish entries are project-authored estimates, not measured restaurant dishes. The module lists each FDC ingredient ID and cooked serving weight in grams so values can be reproduced. Bún gạo stands in for noodles in phở bò; cooked white rice is a nutrient proxy for cooked broken white rice in cơm tấm. The estimates do not cover optional toppings, cooking variations or extra sauce.
