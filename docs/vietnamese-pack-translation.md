# Vietnamese USDA pack translation audit

The strict audit passes for all 12,532 deduplicated USDA foods. It works against the same USDA records, stable IDs, and duplicate selection as the pack builder. Audit mode does not write a pack.

The [initial 50-row spot check](vietnamese-pack-translation-sample.tsv) sampled 25 previously English-only and 25 previously bilingual rows from the covered subset (FDC ID order, seed `20261129`). The first expansion moves the strict audit from 1,099 to 4,410 of 12,532 USDA labels, with 8,122 rows still unresolved. Its [30-row spot check](vietnamese-pack-translation-batch1.tsv) samples newly accepted IDs in FDC ID order with seed `20261130`.

The term dictionary in `content/vietnamese-food-translations.json` uses case-folded English source phrases, including comma-separated qualifiers. The longest matching phrase wins. Food-specific overrides are keyed by stable FDC ID and require the exact English description so that upstream edits cannot silently reuse a stale translation. Proper names and accepted loanwords must be explicitly listed; an unresolved segment, unexpected vocabulary, or ambiguous label fails the audit. The vocabulary check detects unapproved words, not mistranslations: check the full label against the description before adding an entry.

Inputs are the public USDA FoodData Central downloads (CC0-1.0). The following ZIP files reproduced the released `2026.11.1` pack byte for byte:

| USDA archive from `https://fdc.nal.usda.gov/fdc-datasets/` | SHA-256 |
| --- | --- |
| `FoodData_Central_foundation_food_json_2026-04-30.zip` | `186e988ec542e913f51ef62b86a47758e8cdd0d1dc3889e7b055581f3c09c77a` |
| `FoodData_Central_sr_legacy_food_json_2018-04.zip` | `0fe8ae486a2c8eb42cb96413f058deb51863a46c8fb8eeb4b1fb45006dd338ef` |
| `FoodData_Central_survey_food_json_2024-10-31.zip` | `dfb06ae7ddc397ccd570b91c14b75438ab2ba39f64f22d321f61d4a52a77f3eb` |

After extracting them, run from the repository root:

```sh
python scripts/build-nutrition-pack.py \
  --foundation /path/to/FoodData_Central_foundation_food_json_2026-04-30.json \
  --sr-legacy /path/to/FoodData_Central_sr_legacy_food_json_2018-04.json \
  --fndds /path/to/surveyDownload.json \
  --repository-url https://github.com/luutru433-coder/gym-local \
  --audit-vietnamese content/vietnamese-food-translations.json \
  --translation-report-dir /path/to/audit-reports
```

The audit lists unresolved IDs and phrases, then exits nonzero if anything is unresolved. The report directory gets accepted ID/source/label rows and separate frequency tables for unresolved tokens and phrases. The third expansion passed 8,653 of 12,532 rows (1,917 newly accepted), leaving 3,879 for direct review. See the [30-row spot check](vietnamese-pack-translation-batch3.tsv). When food labels collide, the resolver appends a distinguishing Vietnamese qualifier from the description or, if there is no food qualifier, the translated USDA dataset description. Unresolved collisions still fail the audit.

To build `outputs/gym-local-nutrition-2026.11.2.sqlite3` and regenerate `public/nutrition-pack-manifest.json`, omit both audit flags and pass `--previous-pack /path/to/gym-local-nutrition-2026.11.1.sqlite3` using the [released asset](https://github.com/luutru433-coder/gym-local/releases/tag/nutrition-v2026.11.1). The build checks that asset's checksum and carries forward the earlier Vietnamese search aliases for renamed foods. It runs the same strict audit before writing either output file. Run `pnpm nutrition:verify-pack` before publishing. CI and Pages require the matching release asset; publish it before merging a manifest that references it.

Run the resolver tests with `python -m unittest discover -s scripts -p test_nutrition_pack_translation.py`.

## Row-by-row translation batches

The remaining rows were translated directly as source-keyed overrides, grouped using USDA's source food categories. The strict audit accepts all 12,532 labels, with zero unresolved rows and zero unused overrides. The [final 50-label spot check](vietnamese-pack-translation-final-sample.tsv) samples the entire audited USDA catalog in FDC ID order with seed `20261129`.

| Batch | USDA food groups | Overrides | Spot check |
| --- | --- | ---: | --- |
| 1 | Fruits and Fruit Juices; Vegetables and Vegetable Products | 291 | [20 labels](vietnamese-pack-translation-overrides-batch1.tsv) |
| 2 | Cereal Grains and Pasta; Legumes and Legume Products; Rice mixed dishes; Seafood mixed dishes; Stir-fry and soy-based sauce mixtures | 279 | [20 labels](vietnamese-pack-translation-overrides-batch2.tsv) |
| 3 | Beef Products; Lamb, Veal, and Game Products; Meat mixed dishes; Pork Products; Poultry Products; Sausages and Luncheon Meats | 293 | [20 labels](vietnamese-pack-translation-overrides-batch3.tsv) |
| 4 | Beverages; Liquor and cocktails; Spices and Herbs; Nutritional beverages; Protein and nutritional powders; Sport and energy drinks; Diet sport and energy drinks | 319 | [20 labels](vietnamese-pack-translation-overrides-batch4.tsv) |
| 5 | Fats and Oils; Finfish and Shellfish Products; Soups, Sauces, and Gravies; three ingredient-use rows | 294 | [20 labels](vietnamese-pack-translation-overrides-batch5.tsv) |
| 6 | Sweets; Candy containing chocolate; Candy not containing chocolate; Gelatins, ices, sorbets; Jams, syrups, toppings; Pudding; Sugar substitutes; one frozen dairy dessert | 285 | [20 labels](vietnamese-pack-translation-overrides-batch6.tsv) |
| 7 | Baked Products; Snacks | 307 | [20 labels](vietnamese-pack-translation-overrides-batch7.tsv) |
| 8 | Fast Foods; Breakfast Cereals; four related burger and cereal variants | 304 | [20 labels](vietnamese-pack-translation-overrides-batch8.tsv) |
| 9 | Baby Foods; infant and toddler formulas; Dairy and Egg Products; cheese; eggs and omelets | 303 | [20 labels](vietnamese-pack-translation-overrides-batch9.tsv) |
| 10 | American Indian/Alaska Native Foods; Nut and Seed Products; ready meals; poultry mixed dishes; Restaurant Foods | 304 | [20 labels](vietnamese-pack-translation-overrides-batch10.tsv) |
| 11 | Remaining bakery products; grain snacks; cereals and bars; frozen desserts; drinks and fruit preparations | 323 | [20 labels](vietnamese-pack-translation-overrides-batch11.tsv) |
| 12 | Meat and seafood; sandwiches; pizza and pasta; soups and rice dishes; condiments and dressings | 309 | [20 labels](vietnamese-pack-translation-overrides-batch12.tsv) |
| 13 | Vegetables and legumes; miscellaneous ingredients and foods; final sample corrections | 273 | [20 labels](vietnamese-pack-translation-overrides-batch13.tsv) |
