"""Resolve complete Vietnamese food labels from committed, source-keyed content."""

from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path
from typing import Any


WORDS = re.compile(r"[^\W\d_]+", re.UNICODE)


def source_key(value: str) -> str:
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())


class VietnameseFoodTranslations:
    def __init__(self, path: Path) -> None:
        content = json.loads(path.read_text(encoding="utf-8"))
        if content["schemaVersion"] != 1:
            raise ValueError(f"{path}: unknown translation schema")
        self.terms = content["terms"]
        self.max_segments = max((term.count(",") + 1 for term in self.terms), default=1)
        self.overrides = content["overrides"]
        self.allowed_words = set(content["unaccentedVietnamese"]) | {
            name for name in content["retainedNames"] if " " not in name
        }
        self.retained_phrases = tuple(re.compile(r"(?<!\w)" + re.escape(name) + r"(?!\w)")
                                      for name in content["retainedNames"] if " " in name)
        for term, label in self.terms.items():
            if not term or term != source_key(term) or self.invalid_words(label):
                raise ValueError(f"{path}: invalid term {term!r} → {label!r}")
        for food_id, row in self.overrides.items():
            if not re.fullmatch(r"usda_\d+", food_id) or not row["nameEn"] or self.invalid_words(row["nameVi"]):
                raise ValueError(f"{path}: invalid override {food_id}: {row!r}")

    def invalid_words(self, label: str) -> list[str]:
        if not label.strip():
            return ["<empty label>"]
        text = source_key(label)
        for phrase in self.retained_phrases:
            text = phrase.sub(" ", text)
        invalid = []
        for word in WORDS.findall(text):
            if word in self.allowed_words:
                continue
            decomposed = unicodedata.normalize("NFD", word.replace("đ", "d"))
            stem = "".join(letter for letter in decomposed if not unicodedata.combining(letter))
            if word.isascii() or not stem.isascii():
                invalid.append(word)
        return sorted(set(invalid))

    def translate(self, record: dict[str, Any]) -> tuple[str, list[str]]:
        description = record["description"]
        override = self.overrides.get(record["id"])
        if override:
            if description != override["nameEn"]:
                return "", [f"override source changed from {override['nameEn']!r}"]
            if record["naming"] == "curated" and record["name_vi"] != override["nameVi"]:
                return "", ["override conflicts with the recipe ingredient catalog"]
            return override["nameVi"], []

        if record["naming"] == "curated":
            return record["name_vi"], self.invalid_words(record["name_vi"])

        segments = [source_key(segment) for segment in description.split(",") if segment.strip()]
        translated = []
        missing = []
        start = 0
        while start < len(segments):
            for end in range(min(len(segments), start + self.max_segments), start, -1):
                phrase = ", ".join(segments[start:end])
                if phrase in self.terms:
                    translated.append(self.terms[phrase])
                    start = end
                    break
            else:
                missing.append(segments[start])
                start += 1
        if not missing:
            candidate = ", ".join(translated)
        elif record["naming"] == "dictionary_complete" and "(" not in record["name_vi"]:
            candidate = record["name_vi"]
        else:
            return "", missing
        return candidate[:1].upper() + candidate[1:], self.invalid_words(candidate)

    def audit(self, records: list[dict[str, Any]]) -> None:
        candidates: dict[str, list[tuple[dict[str, Any], str]]] = {}
        failures = 0
        remaining_overrides = set(self.overrides)
        for record in records:
            remaining_overrides.discard(record["id"])
            label, problems = self.translate(record)
            if problems:
                print(f"UNTRANSLATED {record['id']} {record['description']!r}: {'; '.join(problems)}")
                failures += 1
                continue
            candidates.setdefault(source_key(label), []).append((record, label))
        for matches in candidates.values():
            if len(matches) > 1:
                ids = ", ".join(record["id"] for record, _ in matches)
                print(f"AMBIGUOUS VIETNAMESE LABEL {matches[0][1]!r}: {ids}")
                failures += len(matches)
                continue
        for food_id in sorted(remaining_overrides):
            print(f"UNUSED VIETNAMESE OVERRIDE {food_id}")
        print(f"Vietnamese translation audit: {len(records) - failures}/{len(records)} USDA labels ready, "
              f"{failures} rows need work, {len(remaining_overrides)} unused overrides")
        if failures or remaining_overrides:
            raise SystemExit("Vietnamese food translation audit failed")
