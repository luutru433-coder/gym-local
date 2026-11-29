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
VITAMIN_CODE = r"[abcdek]|b(?:1|2|3|5|6|7|9|12)|d[23]|k[12]"
PREFIXES = {
    "made with": "làm với", "prepared with": "chế biến với",
    "made from": "làm từ", "cooked with": "nấu với",
    "prepared from": "chế biến từ", "with added": "bổ sung",
    "with no added": "không thêm", "without added": "không thêm",
    "no added": "không thêm", "without": "không có", "with": "có",
    "no": "không có", "from": "từ", "in": "trong", "on": "trên",
    "ns as to": "không rõ về", "except": "trừ", "including": "gồm cả", "excluding": "không gồm",
    "for use with": "dùng kèm với", "fortified with": "bổ sung", "flavored with": "tạo vị bằng",
    "pre-sweetened with": "đã tạo ngọt bằng",
}
NOUN_SUFFIXES = {
    "flavored drink": "đồ uống vị", "juice drink": "đồ uống từ nước ép",
    "sandwich": "bánh mì kẹp", "pizza": "pizza", "topping": "phần phủ", "style": "kiểu",
    "soup": "súp", "broth": "nước dùng", "salad": "món trộn",
    "juice": "nước ép", "syrup": "xi rô", "powder": "bột",
    "sauce": "xốt", "spread": "dạng phết", "flavor": "vị", "based": "có nền từ",
}
DATASET_QUALIFIERS = {
    "usda-foundation": "dữ liệu phân tích nền tảng của USDA",
    "usda-sr-legacy": "dữ liệu tham chiếu lưu trữ của USDA",
    "usda-fndds": "dữ liệu khảo sát khẩu phần của USDA",
}
PRODUCE_WITH_PEEL = re.compile(r"^(?:apples?|plums?|potato(?:es)?|sweet potatoes?|sweet potato|squash)\b")
PEEL_QUALIFIERS = {
    "skin": "vỏ", "flesh and skin": "phần thịt và vỏ", "includes skin": "gồm cả vỏ",
    "in skin": "còn vỏ", "with skin": "còn vỏ", "without skin": "bỏ vỏ",
    "cooked without skin": "nấu chín sau khi bỏ vỏ", "baked in skin": "nướng nguyên vỏ",
    "skin with salt": "vỏ có muối", "skin only": "chỉ lấy vỏ",
}


def source_key(value: str) -> str:
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())


def display_label_key(value: str) -> str:
    return " ".join(re.findall(r"[^\W_]+", source_key(value)))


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
        self.brand_prefixes = sorted(self.brands - self.terms.keys(), key=lambda name: (-len(name), name))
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
        if key in self.terms:
            return self.terms[key]
        if key in self.brands:
            return phrase
        if key in self.base_terms:
            return self.base_terms[key]
        if match := re.fullmatch(r"(.+ sandwich(?: or sub)?) on (white|wheat|whole wheat)(?: bread)?", key):
            if sandwich := self.translate_phrase(phrase[:match.end(1)]):
                bread = {"white": "bánh mì trắng", "wheat": "bánh mì lúa mì", "whole wheat": "bánh mì nguyên cám"}[match[2]]
                if sandwich.startswith("bánh mì "):
                    return f"{bread} {sandwich.removeprefix('bánh mì ')}"
                return f"{sandwich}, dùng {bread}"
        for brand in self.brand_prefixes:
            if key.startswith(brand + " ") and (product := self.translate_phrase(phrase[len(brand) + 1:])):
                return f"{phrase[:len(brand)]}, {product}"
        if match := re.fullmatch(rf"vitamin ({VITAMIN_CODE})", key):
            return f"vitamin {match[1].upper()}"
        if key.startswith("vitamins "):
            codes = re.split(r",\s*(?:and\s+)?|\s+and\s+", key.removeprefix("vitamins "))
            if all(re.fullmatch(VITAMIN_CODE, code) for code in codes):
                return "vitamin " + (" và ".join(code.upper() for code in codes) if len(codes) < 3 else ", ".join(code.upper() for code in codes))
        if key.endswith(" fortified") and (nutrient := self.translate_phrase(phrase[:-len(" fortified")])):
            return f"bổ sung {nutrient}"
        if match := re.fullmatch(r"with (.+) added", phrase, re.IGNORECASE):
            if nutrient := self.translate_phrase(match[1]):
                return f"bổ sung {nutrient}"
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
        if match := re.fullmatch(r"(\d+)% lean(?: meat)?(?:\s*/\s*(\d+)% fat)?", key):
            return f"{match[1]}% thịt nạc" + (f" / {match[2]}% mỡ" if match[2] else "")
        if match := re.fullmatch(r"(\d+(?:\.\d+)?)% protein", key):
            return f"{match[1]}% chất đạm"
        if match := re.fullmatch(r"(\d+(?: \d+/\d+)?) minutes? cook time", key):
            return f"nấu trong {match[1]} phút"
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
            return override["nameVi"], self.missing_ns_qualifiers(description, override["nameVi"])

        if record["naming"] == "curated":
            label = record["name_vi"]
            return label, self.invalid_words(label) + self.missing_ns_qualifiers(description, label)

        segments = split_description(description)
        produce_with_peel = bool(segments and PRODUCE_WITH_PEEL.match(source_key(segments[0])))
        translated = []
        missing = []
        start = 0
        while start < len(segments):
            for end in range(min(len(segments), start + self.max_segments), start, -1):
                phrase = ", ".join(segments[start:end])
                translated_phrase = self.translate_qualifier(phrase, produce_with_peel)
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
        head = source_key(segments[0]) if segments else ""
        starts_with_brand = any(head == brand or head.startswith(brand + " ") for brand in self.brand_prefixes)
        if candidate and not starts_with_brand:
            candidate = candidate[:1].upper() + candidate[1:]
        return candidate, self.invalid_words(candidate) + self.missing_ns_qualifiers(description, candidate)

    def missing_ns_qualifiers(self, description: str, label: str) -> list[str]:
        label_key = display_label_key(label).replace("không rõ về ", "không rõ ")
        missing = []
        for qualifier in re.findall(r"\bns as to [^,;()]+", source_key(description)):
            translated = self.translate_phrase(qualifier)
            alternatives = (translated, "không rõ có thêm chất béo hay không") if qualifier == "ns as to fat" else (translated,)
            if not any(
                text and f" {display_label_key(text).replace('không rõ về ', 'không rõ ')} " in f" {label_key} "
                for text in alternatives
            ):
                missing.append(qualifier)
        return missing

    def translate_qualifier(self, phrase: str, produce_with_peel: bool) -> str | None:
        if produce_with_peel and (peel := PEEL_QUALIFIERS.get(source_key(phrase))):
            return peel
        return self.translate_phrase(phrase)

    def disambiguate(self, matches: list[tuple[dict[str, Any], str]]) -> list[tuple[dict[str, Any], str]]:
        if len(matches) < 2:
            return matches
        qualifiers = [
            list(dict.fromkeys(
                part for segment in split_description(record["description"])[1:]
                if (part := self.translate_qualifier(segment, bool(PRODUCE_WITH_PEEL.match(source_key(record["description"])))))
            ))
            for record, _ in matches
        ]
        counts = Counter(source_key(part) for parts in qualifiers for part in parts)
        labels = []
        for (record, label), parts in zip(matches, qualifiers):
            label_segments = set(map(source_key, split_description(label)))
            distinct = [part for part in parts if counts[source_key(part)] == 1 and source_key(part) not in label_segments]
            if distinct and record["naming"] != "curated":
                label = f"{label} ({', '.join(distinct)})"
            labels.append((record, label))

        duplicates = Counter(display_label_key(label) for _, label in labels)
        resolved = []
        for record, label in labels:
            dataset = DATASET_QUALIFIERS.get(record.get("dataset_id"))
            if duplicates[display_label_key(label)] > 1 and dataset and record["naming"] != "curated":
                label = f"{label} ({dataset})"
            resolved.append((record, label))
        return resolved

    def audit(self, records: list[dict[str, Any]], report_dir: Path | None = None) -> dict[str, str]:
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
            candidates.setdefault(display_label_key(label), []).append((record, label))
        resolved: dict[str, list[tuple[dict[str, Any], str]]] = {}
        for matches in candidates.values():
            for record, label in self.disambiguate(matches):
                if problems := self.invalid_words(label):
                    print(f"UNTRANSLATED {record['id']} {record['description']!r}: {'; '.join(problems)}")
                    frequency.update(problems)
                    failures += 1
                    continue
                resolved.setdefault(display_label_key(label), []).append((record, label))
        for matches in resolved.values():
            if len(matches) > 1:
                ids = ", ".join(record["id"] for record, _ in matches)
                print(f"AMBIGUOUS VIETNAMESE LABEL {matches[0][1]!r}: {ids}")
                failures += len(matches)
                continue
        for food_id in sorted(remaining_overrides):
            print(f"UNUSED VIETNAMESE OVERRIDE {food_id}")
        if report_dir is not None:
            self.write_report(report_dir, resolved, frequency)
        print(f"Vietnamese translation audit: {len(records) - failures}/{len(records)} USDA labels ready, "
              f"{failures} rows need work, {len(remaining_overrides)} unused overrides")
        if failures or remaining_overrides:
            raise SystemExit("Vietnamese food translation audit failed")
        return {record["id"]: label for [(record, label)] in resolved.values()}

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
