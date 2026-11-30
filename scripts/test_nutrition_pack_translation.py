from __future__ import annotations

import io
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory

from nutrition_pack_translation import VietnameseFoodTranslations


def food(food_id: str, description: str, name_vi: str = "", naming: str = "unreviewed") -> dict[str, str]:
    return {"id": food_id, "description": description, "name_vi": name_vi, "naming": naming}


class VietnameseFoodTranslationsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        path = Path(__file__).resolve().parent.parent / "content/vietnamese-food-translations.json"
        cls.translations = VietnameseFoodTranslations(path)

    def test_uses_longest_qualifier_and_translates_all_segments(self) -> None:
        entry = food("usda_169275", "Purslane, cooked, boiled, drained, without salt")
        self.assertEqual(self.translations.translate(entry), ("Rau sam, luộc chín, để ráo, không thêm muối", []))

    def test_uses_override_only_for_its_original_source(self) -> None:
        source = "Peanut butter, reduced sodium"
        self.assertEqual(
            self.translations.translate(food("usda_169869", source)),
            ("Bơ đậu phộng giảm natri", []),
        )
        label, problems = self.translations.translate(food("usda_169869", "Peanut butter, creamy"))
        self.assertEqual(label, "")
        self.assertIn("override source changed", problems[0])

    def test_reports_missing_english_instead_of_showing_an_incomplete_label(self) -> None:
        entry = food("usda_1", "Purslane, steamed under pressure")
        self.assertEqual(self.translations.translate(entry), ("", ["steamed under pressure"]))
        self.assertEqual(self.translations.invalid_words("Rau sam (raw)"), ["raw"])
        self.assertEqual(self.translations.invalid_words("Thịt cừu non, xuất xứ New Zealand"), [])
        self.assertEqual(self.translations.invalid_words("Bánh mì new"), ["new"])

    def test_keeps_brand_spelling_and_composes_ingredients(self) -> None:
        entry = food("usda_1", "McDONALD'S, bread with cheese and bacon (lowfat)")
        self.assertEqual(
            self.translations.translate(entry),
            ("McDONALD'S, bánh mì với phô mai và thịt muối kiểu xông khói (ít chất béo)", []),
        )
        self.assertEqual(self.translations.translate_phrase("made with whole milk"), "làm với sữa nguyên kem")
        self.assertEqual(
            self.translations.translate_phrase('DOMINO\'S 14" pepperoni pizza'),
            "DOMINO'S, pizza xúc xích pepperoni cỡ 14 inch",
        )
        self.assertIsNone(self.translations.translate_phrase("cheese with an unknown ingredient"))

    def test_translates_generic_words_shared_with_brand_names(self) -> None:
        for description, translated_text in (
            ("Cereal, shredded wheat, plain", "lúa mì xé sợi"),
            ("Soup, chicken, canned, chunky, ready-to-serve", "dạng còn miếng"),
            ("Beverages, CAMPBELL'S CHUNKY", "CAMPBELL'S CHUNKY"),
            ("Cereals, CREAM OF WHEAT, instant, dry", "CREAM OF WHEAT"),
        ):
            with self.subTest(description=description):
                label, problems = self.translations.translate(food("usda_1", description))
                self.assertEqual(problems, [])
                self.assertIn(translated_text, label)

    def test_writes_frequency_and_accepted_ids_when_audit_fails(self) -> None:
        original_ids = [food(food_id, row["nameEn"]) for food_id, row in self.translations.overrides.items()]
        with TemporaryDirectory() as directory:
            report = Path(directory)
            with redirect_stdout(io.StringIO()), self.assertRaises(SystemExit):
                self.translations.audit([
                    *original_ids,
                    food("usda_1", "Purslane, unknown qualifier"),
                    food("usda_2", "unknown cut"),
                ], report)
            self.assertEqual((report / "unresolved-phrases.tsv").read_text(), "1\tunknown cut\n1\tunknown qualifier\n")
            self.assertEqual((report / "unresolved-tokens.tsv").read_text(), "2\tunknown\n1\tcut\n1\tqualifier\n")
            self.assertIn("usda_169869\tPeanut butter, reduced sodium\t", (report / "accepted-labels.tsv").read_text())

    def test_translates_sandwich_bread_shorthand(self) -> None:
        for bread, translated in (("white", "trắng"), ("wheat", "lúa mì"), ("whole wheat", "nguyên cám")):
            with self.subTest(bread=bread):
                label, problems = self.translations.translate(food("usda_1", f"Turkey and ham sandwich on {bread}"))
                self.assertEqual((label, problems), (f"Bánh mì {translated} kẹp gà tây và giăm bông", []))
        self.assertEqual(self.translations.translate_phrase("white"), "màu trắng")

    def test_translates_produce_peel_without_changing_meat_skin(self) -> None:
        for food_id, description, expected in (
            ("usda_170034", "Potatoes, baked, skin, without salt", "Vỏ khoai tây nướng, không thêm muối"),
            ("usda_1", "Apples, raw, without skin", "Táo, sống, bỏ vỏ"),
            ("usda_2", "Chicken, skin", "Thịt gà, da"),
        ):
            with self.subTest(description=description):
                self.assertEqual(self.translations.translate(food(food_id, description)), (expected, []))

    def test_keeps_meatless_chow_mein_and_chop_suey_distinct(self) -> None:
        for suffix, expected in (
            ("no noodles", "Rau củ xào kiểu chop suey, không thịt, không mì"),
            ("with noodles", "Mì xào rau củ kiểu Hoa, không thịt"),
        ):
            with self.subTest(suffix=suffix):
                entry = food("usda_1", f"Chow mein or chop suey, meatless, {suffix}")
                self.assertEqual(self.translations.translate(entry), (expected, []))

    def test_translates_units_semicolons_and_compound_dish_names(self) -> None:
        self.assertEqual(self.translations.translate_phrase('14" pizza'), "pizza cỡ 14 inch")
        self.assertEqual(self.translations.translate_phrase("85% lean meat / 15% fat"), "85% thịt nạc / 15% mỡ")
        self.assertEqual(
            self.translations.translate_phrase("and dark-green leafy; no potatoes"),
            "và rau lá xanh đậm; không có khoai tây",
        )
        self.assertEqual(self.translations.translate_phrase("tuna sandwich"), "bánh mì kẹp cá ngừ")
        self.assertIsNone(self.translations.translate_phrase("tuna sandwich; unknown qualifier"))

    def test_rejects_untranslated_rows_and_label_collisions_before_build(self) -> None:
        original_ids = [
            food(food_id, row["nameEn"]) for food_id, row in self.translations.overrides.items()
        ]
        output = io.StringIO()
        with redirect_stdout(output), self.assertRaisesRegex(SystemExit, "audit failed"):
            self.translations.audit([
                *original_ids,
                food("usda_1", "unknown food"),
                food("usda_2", "Beans, white"),
                food("usda_3", "BEANS, WHITE"),
            ])
        self.assertIn("UNTRANSLATED usda_1", output.getvalue())
        self.assertIn("AMBIGUOUS VIETNAMESE LABEL 'Đậu trắng': usda_2, usda_3", output.getvalue())

    def test_composes_fortification_without_guessing_unknown_nutrients(self) -> None:
        self.assertEqual(self.translations.translate_phrase("with added calcium"), "bổ sung canxi")
        self.assertEqual(self.translations.translate_phrase("with calcium added"), "bổ sung canxi")
        self.assertEqual(
            self.translations.translate_phrase("with added vitamin A and vitamin D"),
            "bổ sung vitamin A và vitamin D",
        )
        self.assertEqual(self.translations.translate_phrase("fortified with vitamin B12"), "bổ sung vitamin B12")
        self.assertEqual(
            self.translations.translate_phrase("fortified with vitamins A, C, E, B6"),
            "bổ sung vitamin A, C, E, B6",
        )
        self.assertEqual(self.translations.translate_phrase("96% lean / 4% fat"), "96% thịt nạc / 4% mỡ")
        self.assertIsNone(self.translations.translate_phrase("with added unknown nutrient"))

    def test_disambiguates_punctuation_only_differences(self) -> None:
        original_ids = [food(food_id, row["nameEn"]) for food_id, row in self.translations.overrides.items()]
        rows = [
            dict(food("usda_1", "Flour, soy, defatted"), dataset_id="usda-foundation"),
            dict(food("usda_2", "Soy flour, defatted"), dataset_id="usda-sr-legacy"),
        ]
        with redirect_stdout(io.StringIO()):
            labels = self.translations.audit([*original_ids, *rows])
        self.assertIn("dữ liệu phân tích nền tảng của USDA", labels["usda_1"])
        self.assertIn("dữ liệu tham chiếu lưu trữ của USDA", labels["usda_2"])

    def test_translates_egg_white_as_an_ingredient_not_a_color(self) -> None:
        for description, expected in (
            ("Egg, white, raw, fresh", "Lòng trắng trứng, sống, tươi"),
            ("Egg, white, dried, powder, stabilized, glucose reduced",
             "Bột lòng trắng trứng sấy khô, đã ổn định kết cấu, giảm đường glucose"),
        ):
            with self.subTest(description=description):
                self.assertEqual(self.translations.translate(food("usda_1", description)), (expected, []))

    def test_labels_meatless_chicken_and_bacon_as_substitutes(self) -> None:
        for description, expected in (
            ("Chicken, meatless", "Gà chay"),
            ("Chicken, meatless, breaded, fried", "Gà chay, tẩm vụn bánh mì, chiên"),
            ("Bacon, meatless", "Thịt xông khói chay"),
            ("Bacon bits, meatless", "Vụn thịt xông khói chay"),
        ):
            with self.subTest(description=description):
                self.assertEqual(self.translations.translate(food("usda_1", description)), (expected, []))

    def test_requires_unspecified_qualifiers_even_for_legacy_labels(self) -> None:
        source = "Yogurt, NS as to type of milk, plain"
        omitted = food("usda_1", source, "Sữa chua nguyên vị", "curated")
        fallback = food("usda_2", "Yogurt, uncommon variant, NS as to type of milk", "Sữa chua nguyên vị", "dictionary_complete")
        for row in (omitted, fallback):
            self.assertEqual(self.translations.translate(row)[1], ["ns as to type of milk"])
        self.assertEqual(self.translations.translate(food("usda_3", source))[1], [])

    def test_uses_distinguishing_qualifier_before_dataset(self) -> None:
        original_ids = [food(food_id, row["nameEn"]) for food_id, row in self.translations.overrides.items()]
        rows = [
            dict(food("usda_1", "Example food, regular", "Bánh mì", "dictionary_complete"), dataset_id="usda-sr-legacy"),
            dict(food("usda_2", "Example food, lowfat", "Bánh mì", "dictionary_complete"), dataset_id="usda-sr-legacy"),
            dict(food("usda_3", "Beans, white"), dataset_id="usda-sr-legacy"),
            dict(food("usda_4", "Beans, white"), dataset_id="usda-fndds"),
        ]
        with redirect_stdout(io.StringIO()):
            labels = self.translations.audit([*original_ids, *rows])
        self.assertEqual(labels["usda_1"], "Bánh mì (loại thường)")
        self.assertEqual(labels["usda_2"], "Bánh mì (ít chất béo)")
        self.assertEqual(labels["usda_3"], "Đậu trắng (dữ liệu tham chiếu lưu trữ của USDA)")
        self.assertEqual(labels["usda_4"], "Đậu trắng (dữ liệu khảo sát khẩu phần của USDA)")


if __name__ == "__main__":
    unittest.main()
