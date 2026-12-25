#!/usr/bin/env python3
"""Populate PocketBase's dictionary_entries collection (be/pb_data/data.db) for en, nl, and zh.

Sources (open-licensed):
- Dutch (nl):   Kaikki.org English Wiktionary extract for Dutch (CC BY-SA 4.0 / GFDL)
                + curated learner entries from fe/src/lib/lesson/dictionary.json
- English (en): Kaikki.org Simple English Wiktionary extract (CC BY-SA 4.0 / GFDL)
                + Open English WordNet 2024 (CC BY 4.0)
- Chinese (zh): CC-CEDICT from MDBG (CC BY-SA 4.0)
"""

from __future__ import annotations

import gzip
import json
import re
import sqlite3
import sys
import tempfile
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
POCKETBASE_DB = ROOT / "be" / "pb_data" / "data.db"
CURATED_NL = ROOT / "fe" / "src" / "lib" / "lesson" / "dictionary.json"
CACHE_DIR = Path(tempfile.gettempdir()) / "kijk-dict-sources"

SOURCES = {
    "nl_kaikki": "https://kaikki.org/dictionary/Dutch/kaikki.org-dictionary-Dutch.jsonl.gz",
    "en_simple": "https://kaikki.org/dictionary/downloads/simple/simple-extract.jsonl.gz",
    "en_oewn": "https://en-word.net/downloads/english-wordnet-2024.xml.gz",
    "zh_cedict": "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz",
}

POS_LABELS = {
    "noun": "noun",
    "verb": "verb",
    "adj": "adjective",
    "adjective": "adjective",
    "adv": "adverb",
    "adverb": "adverb",
    "pron": "pronoun",
    "pronoun": "pronoun",
    "prep": "preposition",
    "preposition": "preposition",
    "conj": "conjunction",
    "conjunction": "conjunction",
    "det": "determiner",
    "determiner": "determiner",
    "intj": "interjection",
    "interjection": "interjection",
    "num": "numeral",
    "numeral": "numeral",
    "article": "article",
    "particle": "particle",
    "contraction": "contraction",
    "name": "proper noun",
    "proper noun": "proper noun",
    "prep_phrase": "phrase",
    "phrase": "phrase",
    "n": "noun",
    "v": "verb",
    "a": "adjective",
    "s": "adjective",
    "r": "adverb",
}

# Higher priority = preferred when multiple entries share the same normalized key.
POS_PRIORITY = {
    "verb": 95,
    "noun": 88,
    "adjective": 86,
    "adverb": 84,
    "pronoun": 95,
    "preposition": 95,
    "conjunction": 95,
    "determiner": 95,
    "article": 95,
    "interjection": 82,
    "numeral": 82,
    "particle": 80,
    "contraction": 80,
    "proper noun": 40,
    "phrase": 30,
}

# Senses tagged with these are deprioritized so obsolete/dialectal homographs do not shadow modern words.
DEMOTED_SENSE_TAGS = {
    "obsolete",
    "archaic",
    "dated",
    "historical",
    "alt-of",
    "dialectal",
    "regional",
    "rare",
    "misspelling",
}

DEMOTED_GLOSS_PREFIXES = (
    "obsolete ",
    "archaic ",
    "dated ",
    "alternative form of ",
    "alternative spelling of ",
    "misspelling of ",
)

SKIP_POS = {
    "character",
    "symbol",
    "punct",
    "prefix",
    "suffix",
    "infix",
    "interfix",
    "circumfix",
    "affix",
    "root",
    "romanization",
    "proverb",
}

LATIN_TRIM_RE = re.compile(r"^[^a-zA-ZÀ-ÿ']+|[^a-zA-ZÀ-ÿ]+$")
CJK_ONLY_RE = re.compile(r"^[\u3400-\u9fff\uf900-\ufaff]+$")
CEDICT_LINE_RE = re.compile(r"^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+/(.+)/\s*$")
CEDICT_INLINE_CL_RE = re.compile(r"\s*\(CL:[^)]+\)")
PINYIN_SYLLABLE_RE = re.compile(r"^([a-zA-ZüÜ:]+)([1-5])$")
EN_INFLECTION_GLOSS_RE = re.compile(
    r"^(?:The\s+)?(?:simple\s+)?(?:past\s+tense(?:\s+and\s+past\s+participle)?|present\s+participle|"
    r"past\s+participle|plural(?:\s+form)?|third[- ]person\s+singular(?:\s+simple\s+present)?(?:\s+form)?|"
    r"comparative(?:\s+form)?|superlative(?:\s+form)?)\s+of\s+([a-zA-Z][a-zA-Z'-]*)\.?$",
    re.IGNORECASE,
)

TONE_MARKS = {
    "a": "āáǎàa",
    "e": "ēéěèe",
    "i": "īíǐìi",
    "o": "ōóǒòo",
    "u": "ūúǔùu",
    "ü": "ǖǘǚǜü",
    "A": "ĀÁǍÀA",
    "E": "ĒÉĚÈE",
    "I": "ĪÍǏÌI",
    "O": "ŌÓǑÒO",
    "U": "ŪÚǓÙU",
    "Ü": "ǕǗǙǛÜ",
}


def download_if_needed(name: str, url: str) -> Path:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    dest = CACHE_DIR / f"{name}{Path(url).suffix}"
    if dest.exists() and dest.stat().st_size > 0:
        print(f"  [cache] {dest.name} ({dest.stat().st_size / 1_048_576:.1f} MB)")
        return dest

    print(f"  [fetch] {url}")
    req = urllib.request.Request(url, headers={"User-Agent": "kijk-dictionary-builder/1.0"})
    tmp = dest.with_suffix(dest.suffix + ".part")
    with urllib.request.urlopen(req, timeout=120) as resp, open(tmp, "wb") as out:
        while True:
            chunk = resp.read(1 << 16)
            if not chunk:
                break
            out.write(chunk)
    tmp.replace(dest)
    print(f"  [saved] {dest.name} ({dest.stat().st_size / 1_048_576:.1f} MB)")
    return dest


def normalize_latin(word: str) -> str:
    w = unicodedata.normalize("NFC", word.strip().lower())
    w = w.replace("’", "'")
    w = LATIN_TRIM_RE.sub("", w)
    return w


def clean_gloss(text: str, max_len: int = 160) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return ""
    if len(text) <= max_len:
        return text
    # Trim cleanly at the first sentence boundary if available.
    sentence_match = re.match(r"^(.{25,}?[.!?])(?:\s|$)", text)
    if sentence_match and len(sentence_match.group(1)) <= max_len:
        return sentence_match.group(1)
    cut = text[: max_len - 1].rsplit(" ", 1)[0].rstrip(",;:")
    return cut + "…"


def extract_ipa(sounds: list[dict[str, Any]] | None) -> str:
    if not sounds:
        return ""
    for sound in sounds:
        ipa = sound.get("ipa")
        if isinstance(ipa, str) and ipa.strip():
            return ipa.strip()
    return ""


def is_demoted_sense(sense: dict[str, Any], raw_gloss: str) -> bool:
    tags = {str(tag).lower() for tag in (sense.get("tags") or [])}
    if tags & DEMOTED_SENSE_TAGS:
        return True
    lower_gloss = raw_gloss.lower()
    return lower_gloss.startswith(DEMOTED_GLOSS_PREFIXES)


def extract_kaikki_senses(senses: list[Any]) -> tuple[list[str], bool, str, str]:
    """Return (direct_glosses, only_demoted, form_target, form_note) for one Kaikki record."""
    modern_glosses: list[str] = []
    demoted_glosses: list[str] = []
    form_target = ""
    form_note = ""

    for sense in senses:
        if not isinstance(sense, dict):
            continue
        glosses = sense.get("glosses") or []
        if not isinstance(glosses, list) or not glosses:
            continue

        raw_gloss = str(glosses[-1]).strip()
        if not raw_gloss:
            continue

        form_of = sense.get("form_of") or []
        has_form_target = isinstance(form_of, list) and len(form_of) > 0 and isinstance(form_of[0], dict)
        if has_form_target:
            candidate = str(form_of[0].get("word") or "").strip()
            if candidate and not form_target:
                form_target = candidate
                parent_ends_with_colon = len(glosses) >= 2 and str(glosses[0]).endswith(":")
                form_note = (
                    f"{str(glosses[0]).rstrip(':')} — {raw_gloss}"
                    if parent_ends_with_colon
                    else raw_gloss
                )
            continue

        cleaned = clean_gloss(raw_gloss)
        if not cleaned:
            continue
        target_bucket = demoted_glosses if is_demoted_sense(sense, raw_gloss) else modern_glosses
        if cleaned not in target_bucket:
            target_bucket.append(cleaned)

    if modern_glosses:
        return modern_glosses, False, form_target, form_note
    return demoted_glosses, bool(demoted_glosses), form_target, form_note


def parse_kaikki(path: Path, lang_code: str, filter_lang_code: str | None = None) -> dict[str, dict[str, Any]]:
    """Parse a Kaikki JSONL.gz dump into normalized single-word entries + resolve form_of lemmas."""
    direct: dict[str, tuple[int, dict[str, Any]]] = {}
    direct_by_pos: dict[tuple[str, str], tuple[int, dict[str, Any]]] = {}
    forms: dict[str, tuple[int, dict[str, Any]]] = {}

    with gzip.open(path, "rt", encoding="utf-8", errors="replace") as fh:
        for line in fh:
            if not line.strip():
                continue
            try:
                rec = json.loads(line)
            except json.JSONDecodeError:
                continue

            if filter_lang_code and rec.get("lang_code") != filter_lang_code:
                continue

            raw_word = rec.get("word")
            is_single_word = isinstance(raw_word, str) and " " not in raw_word.strip()
            if not is_single_word:
                continue

            raw_pos = str(rec.get("pos") or "").lower()
            if raw_pos in SKIP_POS:
                continue

            norm = normalize_latin(raw_word)
            if not norm or len(norm) > 48:
                continue

            pos = POS_LABELS.get(raw_pos, raw_pos)
            ipa = extract_ipa(rec.get("sounds"))
            is_lowercase_head = raw_word.strip() == raw_word.strip().lower()
            base_score = POS_PRIORITY.get(pos, 50) + (20 if is_lowercase_head else 0) + (5 if ipa else 0)

            direct_glosses, only_demoted, form_target, form_note = extract_kaikki_senses(
                rec.get("senses") or []
            )

            if direct_glosses:
                entry = {
                    "gloss": direct_glosses[0],
                    "pos": pos,
                    "ipa": ipa,
                    "lemma": raw_word.strip() if raw_word.strip() != norm else "",
                    "note": "",
                    "also": direct_glosses[1:4],
                }
                demotion_penalty = 65 if only_demoted else 0
                score = base_score + min(len(direct_glosses), 8) - demotion_penalty

                prev_pos = direct_by_pos.get((norm, pos))
                if prev_pos is None or score > prev_pos[0]:
                    direct_by_pos[(norm, pos)] = (score, entry)
                elif not prev_pos[1]["ipa"] and ipa:
                    prev_pos[1]["ipa"] = ipa

                prev = direct.get(norm)
                if prev is None or score > prev[0]:
                    direct[norm] = (score, entry)
                elif not prev[1]["ipa"] and ipa:
                    prev[1]["ipa"] = ipa
                continue

            if not form_target:
                continue

            entry = {
                "gloss": clean_gloss(form_note),
                "pos": pos,
                "ipa": ipa,
                "lemma": form_target,
                "note": clean_gloss(form_note),
                "also": [],
            }
            prev = forms.get(norm)
            if prev is None or base_score > prev[0]:
                forms[norm] = (base_score, entry)

    result: dict[str, dict[str, Any]] = {k: v[1] for k, v in direct.items()}

    # Replace "inflection of X" placeholders with the matching-POS base lemma's meaning.
    # Also allow high-scoring modern inflections (e.g. "bent", "doet") to beat obsolete words or proper nouns.
    for norm, (form_score, fentry) in forms.items():
        existing = direct.get(norm)
        if existing is not None and existing[0] + 10 >= form_score:
            continue

        lemma_norm = normalize_latin(fentry["lemma"])
        pos_match = direct_by_pos.get((lemma_norm, fentry["pos"]))
        any_match = direct.get(lemma_norm)
        target_pair = pos_match or any_match
        if target_pair:
            target = target_pair[1]
            result[norm] = {
                "gloss": target["gloss"],
                "pos": fentry["pos"] or target["pos"],
                "ipa": fentry["ipa"] or target["ipa"],
                "lemma": fentry["lemma"],
                "note": fentry["note"],
                "also": target["also"],
            }
        elif fentry["gloss"] and existing is None:
            result[norm] = fentry

    print(f"  [parsed] {lang_code} from {path.name}: {len(result):,} entries ({len(direct):,} direct, {len(result) - len(direct):,} inflected)")
    return result


def parse_oewn(path: Path, existing_en: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """Fill missing English entries from Open English WordNet 2024 XML."""
    synset_defs: dict[str, str] = {}
    word_senses: dict[str, list[tuple[str, str, str]]] = {}

    with gzip.open(path, "rb") as fh:
        for _, elem in ET.iterparse(fh, events=("end",)):
            if elem.tag == "Synset":
                sid = elem.attrib.get("id", "")
                def_el = elem.find("Definition")
                if sid and def_el is not None and def_el.text:
                    synset_defs[sid] = clean_gloss(def_el.text)
                elem.clear()
                continue

            if elem.tag != "LexicalEntry":
                continue

            lemma_el = elem.find("Lemma")
            written = lemma_el.attrib.get("writtenForm", "").strip() if lemma_el is not None else ""
            raw_pos = lemma_el.attrib.get("partOfSpeech", "") if lemma_el is not None else ""
            senses = [s.attrib.get("synset", "") for s in elem.findall("Sense")[:4]]
            elem.clear()

            if not written or " " in written or not senses:
                continue
            norm = normalize_latin(written)
            if not norm or len(norm) > 48:
                continue

            pos = POS_LABELS.get(raw_pos, raw_pos)
            bucket = word_senses.setdefault(norm, [])
            for sid in senses:
                if sid:
                    bucket.append((written, pos, sid))

    added = 0
    for norm, items in word_senses.items():
        if norm in existing_en:
            continue
        items.sort(
            key=lambda it: (
                0 if it[0] == it[0].lower() else 1,
                -POS_PRIORITY.get(it[1], 50),
            )
        )
        best_lemma, best_pos, _ = items[0]
        glosses: list[str] = []
        for _, _, sid in items:
            definition = synset_defs.get(sid)
            if definition and definition not in glosses:
                glosses.append(definition)
        if not glosses:
            continue
        existing_en[norm] = {
            "gloss": glosses[0],
            "pos": best_pos,
            "ipa": "",
            "lemma": best_lemma if best_lemma != norm else "",
            "note": "",
            "also": glosses[1:4],
        }
        added += 1

    # Resolve Simple Wiktionary inflectional glosses (e.g. "The past tense of go.") against the combined English set.
    resolved = 0
    for entry in existing_en.values():
        lemma_candidate = entry["lemma"]
        is_inflection_only = bool(lemma_candidate and entry["note"] == entry["gloss"])
        if not is_inflection_only:
            match = EN_INFLECTION_GLOSS_RE.match(entry["gloss"])
            if match:
                lemma_candidate = match.group(1)
                is_inflection_only = True
        if not is_inflection_only or not lemma_candidate:
            continue

        target = existing_en.get(normalize_latin(lemma_candidate))
        has_target_gloss = target is not None and target is not entry and bool(target["gloss"])
        if not has_target_gloss:
            continue

        if not entry["note"]:
            entry["note"] = entry["gloss"]
        entry["lemma"] = lemma_candidate
        entry["gloss"] = target["gloss"]
        if not entry["also"]:
            entry["also"] = target["also"]
        resolved += 1

    print(f"  [parsed] en from {path.name}: +{added:,} WordNet entries ({resolved:,} inflections resolved), total {len(existing_en):,}")
    return existing_en


def find_pinyin_tone_index(lower_syllable: str) -> int:
    """Standard pinyin tone placement: a/e first, then 'o' in 'ou', otherwise the last vowel."""
    for vowel in ("a", "e"):
        idx = lower_syllable.find(vowel)
        if idx != -1:
            return idx
    ou_idx = lower_syllable.find("ou")
    if ou_idx != -1:
        return ou_idx
    for idx in range(len(lower_syllable) - 1, -1, -1):
        if lower_syllable[idx] in "aeiouü":
            return idx
    return -1


def numbered_pinyin_to_marks(raw: str) -> str:
    out: list[str] = []
    for part in raw.strip().split():
        match = PINYIN_SYLLABLE_RE.match(part)
        if not match:
            out.append(part)
            continue
        base = match.group(1).replace("u:", "ü").replace("U:", "Ü").replace("v", "ü").replace("V", "Ü")
        tone = int(match.group(2))
        if tone == 5:
            out.append(base)
            continue

        target_idx = find_pinyin_tone_index(base.lower())
        if target_idx != -1:
            ch = base[target_idx]
            marked = TONE_MARKS.get(ch, ch * 5)[tone - 1]
            base = base[:target_idx] + marked + base[target_idx + 1 :]
        out.append(base)
    return " ".join(out)


def join_note(*parts: str) -> str:
    return " · ".join(part for part in parts if part)


def parse_cedict(path: Path) -> dict[str, dict[str, Any]]:
    """Parse CC-CEDICT into Simplified + Traditional entries with tone-marked Pinyin."""
    entries: dict[str, tuple[int, dict[str, Any]]] = {}

    def consider(word: str, score: int, entry: dict[str, Any]) -> None:
        prev = entries.get(word)
        if prev is None or score > prev[0]:
            entries[word] = (score, entry)
        elif prev is not None and score == prev[0]:
            # Merge extra senses into 'also' if not already present.
            existing_glosses = {prev[1]["gloss"], *prev[1]["also"]}
            if entry["gloss"] not in existing_glosses and len(prev[1]["also"]) < 4:
                prev[1]["also"].append(entry["gloss"])

    with gzip.open(path, "rt", encoding="utf-8", errors="replace") as fh:
        for line in fh:
            if not line or line.startswith("#"):
                continue
            match = CEDICT_LINE_RE.match(line)
            if not match:
                continue
            trad, simp, raw_pinyin, raw_defs = match.groups()
            if not CJK_ONLY_RE.match(simp):
                continue

            raw_parts = [p.strip() for p in raw_defs.split("/") if p.strip()]
            defs: list[str] = []
            note_parts: list[str] = []
            for p in raw_parts:
                if p.startswith("CL:"):
                    note_parts.append(p)
                else:
                    cleaned = clean_gloss(CEDICT_INLINE_CL_RE.sub("", p))
                    if cleaned and cleaned not in defs:
                        defs.append(cleaned)
            if not defs:
                continue

            pinyin = numbered_pinyin_to_marks(raw_pinyin)
            is_proper = raw_pinyin[:1].isupper()
            is_variant = any(
                defs[0].lower().startswith(prefix)
                for prefix in ("variant of ", "old variant of ", "surname ", "abbr. for ")
            )
            score = (0 if is_proper else 20) + (0 if is_variant else 15) + min(len(defs), 4)

            base_note = "; ".join(note_parts[:1])
            simp_entry = {
                "gloss": defs[0],
                "pos": "proper noun" if is_proper else "",
                "ipa": pinyin,
                "lemma": "",
                "note": join_note(f"Traditional: {trad}" if trad != simp else "", base_note),
                "also": defs[1:4],
            }
            consider(simp, score, simp_entry)

            if trad != simp and CJK_ONLY_RE.match(trad):
                trad_entry = {
                    "gloss": defs[0],
                    "pos": "proper noun" if is_proper else "",
                    "ipa": pinyin,
                    "lemma": simp,
                    "note": join_note(f"Simplified: {simp}", base_note),
                    "also": defs[1:4],
                }
                consider(trad, score - 1, trad_entry)

    result = {k: v[1] for k, v in entries.items()}
    print(f"  [parsed] zh from {path.name}: {len(result):,} entries")
    return result


def overlay_curated_dutch(nl_entries: dict[str, dict[str, Any]]) -> None:
    if not CURATED_NL.exists():
        return
    curated = json.loads(CURATED_NL.read_text(encoding="utf-8"))
    count = 0
    for key, val in curated.items():
        norm = normalize_latin(key)
        if not norm:
            continue
        nl_entries[norm] = {
            "gloss": str(val.get("g") or ""),
            "pos": str(val.get("pos") or ""),
            "ipa": str(val.get("ipa") or ""),
            "lemma": str(val.get("l") or ""),
            "note": str(val.get("note") or ""),
            "also": [str(x) for x in (val.get("also") or []) if str(x)],
        }
        count += 1
    print(f"  [curated] overlaid {count} hand-crafted Dutch entries")


def write_pocketbase(all_entries: dict[str, dict[str, dict[str, Any]]]) -> None:
    if not POCKETBASE_DB.exists():
        raise SystemExit(
            f"PocketBase database not found at {POCKETBASE_DB}. Start the backend once so migrations create dictionary_entries."
        )

    conn = sqlite3.connect(POCKETBASE_DB, timeout=30.0)
    try:
        table_exists = conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'dictionary_entries'"
        ).fetchone()
        if not table_exists:
            raise SystemExit(
                "Table 'dictionary_entries' not found in be/pb_data/data.db. Start the backend once so PocketBase runs its migration."
            )

        rows = []
        for lang, entries in all_entries.items():
            for word, entry in entries.items():
                also_json = json.dumps(entry["also"], ensure_ascii=False) if entry["also"] else ""
                rows.append(
                    (
                        lang,
                        word,
                        entry["gloss"],
                        entry["pos"],
                        entry["ipa"],
                        entry["lemma"],
                        entry["note"],
                        also_json,
                    )
                )

        conn.execute("PRAGMA busy_timeout = 30000;")
        conn.execute("BEGIN IMMEDIATE;")
        conn.execute("DELETE FROM dictionary_entries;")
        conn.executemany(
            "INSERT INTO dictionary_entries (lang, word, gloss, pos, ipa, lemma, note, also) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            rows,
        )
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    size_mb = POCKETBASE_DB.stat().st_size / 1_048_576
    counts = ", ".join(f"{lang}={len(entries):,}" for lang, entries in all_entries.items())
    print(f"\nPopulated {POCKETBASE_DB} ({size_mb:.1f} MB, {len(rows):,} total entries: {counts})")


def main() -> int:
    print("Downloading open-licensed dictionary sources...")
    paths = {name: download_if_needed(name, url) for name, url in SOURCES.items()}

    print("\nParsing dictionaries...")
    nl_entries = parse_kaikki(paths["nl_kaikki"], "nl")
    overlay_curated_dutch(nl_entries)

    en_entries = parse_kaikki(paths["en_simple"], "en", filter_lang_code="en")
    en_entries = parse_oewn(paths["en_oewn"], en_entries)

    zh_entries = parse_cedict(paths["zh_cedict"])

    print("\nWriting into PocketBase data.db (dictionary_entries)...")
    write_pocketbase({"nl": nl_entries, "en": en_entries, "zh": zh_entries})
    return 0


if __name__ == "__main__":
    sys.exit(main())
