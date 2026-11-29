"""Resolve complete Vietnamese food labels from committed, source-keyed content."""

from __future__ import annotations

import json
import re
import unicodedata
from collections import Counter
from functools import lru_cache
from pathlib import Path
from typing import Any


WORDS = re.compile(r"[^\W\d_]+", re.UNICODE)
SOURCE_TOKENS = re.compile(r"[^\W_]+(?:[-'’][^\W_]+)*", re.UNICODE)
CONNECTIVES = {"and/or": "và/hoặc", "and": "và", "or": "hoặc"}
PREFIXES = {
    "made with": "làm với", "prepared with": "chế biến với",
    "made from": "làm từ", "cooked with": "nấu với",
    "prepared from": "chế biến từ", "with added": "có bổ sung",
    "with no added": "không thêm", "without added": "không thêm",
    "no added": "không thêm", "without": "không có", "with": "có",
    "no": "không có", "from": "từ", "in": "trong", "on": "trên",
    "ns as to": "không rõ về", "except": "trừ", "including": "gồm cả", "excluding": "không gồm",
    "for use with": "dùng kèm với", "fortified with": "bổ sung", "flavored with": "tạo vị bằng",
    "pre-sweetened with": "đã tạo ngọt bằng",
}
NOUN_SUFFIXES = {
    "flavored drink": "đồ uống vị", "juice drink": "đồ uống từ nước ép",
    "sandwich": "bánh mì kẹp", "topping": "phần phủ", "style": "kiểu",
    "soup": "súp", "broth": "nước dùng", "salad": "món trộn",
    "juice": "nước ép", "syrup": "xi rô", "powder": "bột",
    "sauce": "xốt", "spread": "dạng phết", "flavor": "vị", "based": "có nền từ",
}


def source_key(value: str) -> str:
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())


def split_description(description: str, delimiter: str = ",") -> list[str]:
    segments = []
    depth = start = 0
    for index, char in enumerate(description):
        if char == "(":
            depth += 1
        elif char == ")":
            depth = max(0, depth - 1)
        elif char == delimiter and depth == 0:
            segments.append(description[start:index].strip())
            start = index + 1
    segments.append(description[start:].strip())
    return [segment for segment in segments if segment]


class VietnameseFoodTranslations:
    def __init__(self, path: Path, base_terms: dict[str, str] | None = None) -> None:
        content = json.loads(path.read_text(encoding="utf-8"))
        if content["schemaVersion"] != 1:
            raise ValueError(f"{path}: unknown translation schema")
        self.terms = content["terms"]
        self.max_segments = max((term.count(",") + 1 for term in self.terms), default=1)
        self.overrides = content["overrides"]
        self.brands = set(content.get("brands", []))
        retained = set(content["retainedNames"]) | self.brands
        self.allowed_words = set(content["unaccentedVietnamese"]) | {name for name in retained if WORDS.fullmatch(name)}
        self.retained_phrases = tuple(
            re.compile(r"(?<!\w)" + re.escape(name) + r"(?!\w)")
            for name in sorted(retained, key=lambda value: (-len(value), value)) if not WORDS.fullmatch(name)
        )
        for term, label in self.terms.items():
            if not term or term != source_key(term) or self.invalid_words(label):
                raise ValueError(f"{path}: invalid term {term!r} → {label!r}")
        for food_id, row in self.overrides.items():
            if not re.fullmatch(r"usda_\d+", food_id) or not row["nameEn"] or self.invalid_words(row["nameVi"]):
                raise ValueError(f"{path}: invalid override {food_id}: {row!r}")
        self.base_terms = {key: value for key, value in (base_terms or {}).items() if not self.invalid_words(value)}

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

    @lru_cache(maxsize=20_000)
    def translate_phrase(self, phrase: str) -> str | None:
        phrase = " ".join(phrase.split())
        key = source_key(phrase)
        if key in self.brands:
            return phrase
        if key in self.terms:
            return self.terms[key]
        if key in self.base_terms:
            return self.base_terms[key]
        for ending, replacement in (("ies", "y"), ("es", ""), ("s", "")):
            if not re.fullmatch(r"[a-z]+", key) or not key.endswith(ending) or len(key) < len(ending) + 3:
                continue
            singular = key[:-len(ending)] + replacement
            if singular in self.terms or singular in self.base_terms:
                return self.terms.get(singular) or self.base_terms[singular]
        if match := re.fullmatch(r"(\d+(?:\.\d+)?)\s*%", key):
            return f"{match[1]}%"
        if match := re.fullmatch(r"(\d+(?:\.\d+)?)% (fat|milkfat)", key):
            shared = "chất béo sữa" if match[2] == "milkfat" else "chất béo"
            return f"{match[1]}% {shared}"
        if match := re.fullmatch(r"(\d+)% lean meat\s*/\s*(\d+)% fat", key):
            return f"{match[1]}% thịt nạc / {match[2]}% mỡ"
        if match := re.fullmatch(r"(\d+(?:\.\d+)?)\s*(?:\"|inch) (.+)", key):
            if item := self.translate_phrase(phrase[match.start(2):]):
                return f"{item} cỡ {match[1]} inch"
        if match := re.fullmatch(r"(\d+) (small|medium|large) (?:patty|patties)", key):
            size = {"small": "nhỏ", "medium": "vừa", "large": "lớn"}[match[2]]
            return f"{match[1]} miếng thịt xay cỡ {size}"
        clauses = split_description(phrase, ";")
        if len(clauses) > 1:
            labels = [self.translate_phrase(clause) for clause in clauses]
            if all(label is not None for label in labels):
                return "; ".join(label for label in labels if label)
        if match := re.fullmatch(r"ribs (\d+(?:-\d+)?)", key):
            return f"xương sườn số {match[1]}"
        if match := re.fullmatch(r"(.*?)\s*\(([^()]+)\)", phrase):
            qualifier = self.translate_phrase(match[2])
            head = self.translate_phrase(match[1].strip()) if match[1].strip() else ""
            if qualifier and head is not None:
                return f"{head} ({qualifier})".lstrip()
        for connective, localized in CONNECTIVES.items():
            prefix = connective + " "
            if key.startswith(prefix) and (tail := self.translate_phrase(phrase[len(prefix):])):
                return f"{localized} {tail}"
        for prefix, localized in PREFIXES.items():
            prefix += " "
            if key.startswith(prefix) and (tail := self.translate_phrase(phrase[len(prefix):])):
                return f"{localized} {tail}"
        for connector, localized in {**CONNECTIVES, "with": "với", "without": "không có", "in": "trong", "on": "trên"}.items():
            separator = f" {connector} "
            if separator not in key:
                continue
            start = key.index(separator)
            left = self.translate_phrase(phrase[:start])
            right = self.translate_phrase(phrase[start + len(separator):])
            if left and right:
                return f"{left} {localized} {right}"
        for suffix, head in NOUN_SUFFIXES.items():
            suffix = " " + suffix
            if key.endswith(suffix) and (ingredient := self.translate_phrase(phrase[:-len(suffix)])):
                return f"{head} {ingredient}"
        return None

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

        segments = split_description(description)
        translated = []
        missing = []
        start = 0
        while start < len(segments):
            for end in range(min(len(segments), start + self.max_segments), start, -1):
                phrase = ", ".join(segments[start:end])
                translated_phrase = self.translate_phrase(phrase)
                if translated_phrase:
                    translated.append(translated_phrase)
                    start = end
                    break
            else:
                missing.append(source_key(segments[start]))
                start += 1
        if not missing:
            candidate = ", ".join(translated)
        elif record["naming"] == "dictionary_complete" and "(" not in record["name_vi"]:
            candidate = record["name_vi"]
        else:
            return "", missing
        starts_with_brand = source_key(segments[0]) in self.brands if segments else False
        if candidate and not starts_with_brand:
            candidate = candidate[:1].upper() + candidate[1:]
        return candidate, self.invalid_words(candidate)

    def audit(self, records: list[dict[str, Any]], report_dir: Path | None = None) -> None:
        candidates: dict[str, list[tuple[dict[str, Any], str]]] = {}
        frequency: Counter[str] = Counter()
        failures = 0
        remaining_overrides = set(self.overrides)
        for record in records:
            remaining_overrides.discard(record["id"])
            label, problems = self.translate(record)
            if problems:
                print(f"UNTRANSLATED {record['id']} {record['description']!r}: {'; '.join(problems)}")
                frequency.update(problems)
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
        if report_dir is not None:
            self.write_report(report_dir, candidates, frequency)
        print(f"Vietnamese translation audit: {len(records) - failures}/{len(records)} USDA labels ready, "
              f"{failures} rows need work, {len(remaining_overrides)} unused overrides")
        if failures or remaining_overrides:
            raise SystemExit("Vietnamese food translation audit failed")

    @staticmethod
    def write_report(path: Path, candidates: dict[str, list[tuple[dict[str, Any], str]]],
                     phrases: Counter[str]) -> None:
        path.mkdir(parents=True, exist_ok=True)
        words: Counter[str] = Counter()
        for phrase, count in phrases.items():
            words.update({word: count * times for word, times in Counter(SOURCE_TOKENS.findall(phrase)).items()})
        for name, counts in (("phrases", phrases), ("tokens", words)):
            (path / f"unresolved-{name}.tsv").write_text(
                "".join(f"{count}\t{item}\n" for item, count in sorted(counts.items(), key=lambda row: (-row[1], row[0]))),
                encoding="utf-8",
            )
        accepted = sorted(
            (record["id"], record["description"], label)
            for matches in candidates.values() if len(matches) == 1 for record, label in matches
        )
        (path / "accepted-labels.tsv").write_text(
            "".join(f"{food_id}\t{source}\t{label}\n" for food_id, source, label in accepted), encoding="utf-8",
        )
