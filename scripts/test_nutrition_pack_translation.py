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
        self.assertIsNone(self.translations.translate_phrase("cheese with an unknown ingredient"))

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


if __name__ == "__main__":
    unittest.main()
