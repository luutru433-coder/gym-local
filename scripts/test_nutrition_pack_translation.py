from __future__ import annotations

import io
import unittest
from contextlib import redirect_stdout
from pathlib import Path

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
