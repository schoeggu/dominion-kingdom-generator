#!/usr/bin/env python3
"""
Builds js/data/dominion-data.js containing all official Dominion expansions
(1st & 2nd editions + Promos), English and German card/set names, card costs,
types, flags, landscapes (Events, Landmarks, Projects, Ways, Allies, Traits,
Prophecies, Boons), and card image URLs.

Data source: blakevanlan/KingdomCreator (MIT License)
https://github.com/blakevanlan/KingdomCreator
"""

import json
import os
import re
import urllib.request
from pathlib import Path

RAW_BASE = "https://raw.githubusercontent.com/blakevanlan/KingdomCreator/master"
IMG_BASE = f"{RAW_BASE}/docs/img/cards"
TABS_BASE = "https://raw.githubusercontent.com/sumpfork/dominiontabs/master/card_db_src"

# Accurate German Dominion terminology (ASS Altenburger style) for the 32 landscapes
# not yet present in sumpfork/dominiontabs cards_de.json
DE_TEXT_FALLBACKS = {
    "desperation": "Einmal pro Zug: Du darfst einen Fluch nehmen. Wenn du das tust: +1 Kauf und +2 Geld.",
    "demand": "Nimm ein Pferd und eine Karte, die bis zu 4 Geld kostet, beide auf deinen Nachziehstapel.",
    "deliver": "+1 Kauf\nImmer wenn du in diesem Zug eine Karte nimmst, lege sie zur Seite und nimm sie am Zugende auf deine Hand.",
    "scrounge": "Wähle eins: Entsorge eine Karte aus deiner Hand; oder nimm ein Anwesen aus dem Müll und wenn du das tust, nimm eine Karte, die bis zu 5 Geld kostet.",
    "cursed": "Wenn du eine Verflucht-Karte nimmst, nimm eine Kostbarkeit und einen Fluch.",
    "friendly": "Zu Beginn deiner Aufräumphase darfst du eine Freundlich-Karte ablegen, um eine Freundlich-Karte zu nehmen.",
    "hasty": "Wenn du eine Eilig-Karte nimmst, lege sie zur Seite und spiele sie zu Beginn deines nächsten Zuges.",
    "continue": "Einmal pro Zug: Nimm eine Aktionskarte (keine Angriffskarte), die bis zu 4 Geld kostet. Kehre in deine Aktionsphase zurück und spiele sie. +1 Aktion und +1 Kauf.",
    "amass": "Wenn du keine Aktionskarten im Spiel hast, nimm eine Aktionskarte, die bis zu 5 Geld kostet.",
    "asceticism": "Bezahle beliebig viel Geld, um ebenso viele Karten aus deiner Hand zu entsorgen.",
    "credit": "Nimm eine Aktions- oder Geldkarte, die bis zu 8 Geld kostet. +Schulden in Höhe ihrer Kosten.",
    "foresight": "Decke Karten von deinem Nachziehstapel auf, bis du eine Aktionskarte aufdeckst. Lege sie zur Seite und lege die übrigen Karten ab. Nimm sie am Zugende auf deine Hand.",
    "kintsugi": "Entsorge eine Karte aus deiner Hand. Wenn du in diesem Spiel bereits ein Gold genommen hast, nimm eine Karte, die bis zu 2 Geld mehr kostet als die entsorgte Karte.",
    "practice": "Du darfst eine Aktionskarte aus deiner Hand zweimal spielen.",
    "seatrade": "+1 Karte pro Aktionskarte, die du im Spiel hast. Entsorge bis zu ebenso viele Karten aus deiner Hand.",
    "receivetribute": "Wenn du in diesem Zug mindestens 3 Karten genommen hast, nimm bis zu 3 verschieden benannte Aktionskarten, von denen du keine im Spiel hast.",
    "gather": "Nimm eine Karte, die genau 3 Geld kostet, eine Karte, die genau 4 Geld kostet, und eine Karte, die genau 5 Geld kostet.",
    "approachingarmy": "Nachdem du eine Angriffskarte gespielt hast: +1 Geld.\n---\nVorbereitung: Füge dem Vorrat einen zusätzlichen Angriffs-Königreichstapel hinzu.",
    "bidingtime": "Zu Beginn deiner Aufräumphase lege deine Handkarten verdeckt zur Seite. Zu Beginn deines nächsten Zuges nimm diese Karten auf deine Hand.",
    "bureaucracy": "Wenn du eine Karte nimmst, die nicht 0 Geld kostet, nimm ein Kupfer.",
    "divinewind": "Wenn du den letzten Sonnenmarker entfernst, entferne alle Königreichstapel aus dem Vorrat und lege 10 neue zufällige Stapel bereit.",
    "enlightenment": "Geldkarten sind auch Aktionskarten. Wenn du eine Geldkarte in einer Aktionsphase spielst, führe statt ihrer Anweisungen aus: +1 Karte und +1 Aktion.",
    "flourishingtrade": "Karten kosten 1 Geld weniger. Du darfst Aktionen wie Käufe verwenden.",
    "goodharvest": "Wenn du in deinem Zug zum ersten Mal eine verschieden benannte Geldkarte spielst, zuerst: +1 Kauf und +1 Geld.",
    "greatleader": "Nach jeder Aktionskarte, die du spielst: +1 Aktion.",
    "growth": "Wenn du eine Geldkarte nimmst, nimm eine billigere Karte.",
    "harshwinter": "Wenn du in deinem Zug eine Karte nimmst: Liegen Schulden auf ihrem Stapel, nimm sie; ansonsten lege 2 Schulden auf ihren Stapel.",
    "kindemperor": "Zu Beginn deines Zuges und wenn du den letzten Sonnenmarker entfernst: Nimm eine Aktionskarte auf deine Hand.",
    "panic": "Wenn du eine Geldkarte spielst: +2 Käufe. Wenn du eine aus dem Spiel ablegst, lege sie auf ihren Stapel zurück.",
    "progress": "Wenn du eine Karte nimmst, lege sie auf deinen Nachziehstapel.",
    "rapidexpansion": "Wenn du eine Aktions- oder Geldkarte nimmst, lege sie zur Seite und spiele sie zu Beginn deines nächsten Zuges.",
    "sickness": "Zu Beginn deines Zuges wähle eins: Nimm einen Fluch auf deinen Nachziehstapel; oder lege 3 Karten ab.",
}

# Ordered chronologically by release
SET_FILES = [
    ("base-set.yaml", "baseset", "base", "1E", 2008),
    ("base-set-2.yaml", "baseset2", "base", "2E", 2016),
    ("intrigue.yaml", "intrigue", "intrigue", "1E", 2009),
    ("intrigue-2.yaml", "intrigue2", "intrigue", "2E", 2016),
    ("seaside.yaml", "seaside", "seaside", "1E", 2009),
    ("seaside-2.yaml", "seaside2", "seaside", "2E", 2022),
    ("alchemy.yaml", "alchemy", "alchemy", "1E", 2010),
    ("prosperity.yaml", "prosperity", "prosperity", "1E", 2010),
    ("prosperity-2.yaml", "prosperity2", "prosperity", "2E", 2022),
    ("cornucopia.yaml", "cornucopia", "cornucopia", "1E", 2011),
    ("hinterlands.yaml", "hinterlands", "hinterlands", "1E", 2011),
    ("hinterlands-2.yaml", "hinterlands2", "hinterlands", "2E", 2022),
    ("dark-ages.yaml", "darkages", "darkages", "1E", 2012),
    ("guilds.yaml", "guilds", "guilds", "1E", 2013),
    ("guildscornucopia.yaml", "guildscornucopia", "guildscornucopia", "1E", 2015),
    ("guildscornucopia-2.yaml", "guildscornucopia2", "guildscornucopia", "2E", 2024),
    ("adventures.yaml", "adventures", "adventures", "1E", 2015),
    ("empires.yaml", "empires", "empires", "1E", 2016),
    ("nocturne.yaml", "nocturne", "nocturne", "1E", 2017),
    ("renaissance.yaml", "renaissance", "renaissance", "1E", 2018),
    ("menagerie.yaml", "menagerie", "menagerie", "1E", 2020),
    ("allies.yaml", "allies", "allies", "1E", 2022),
    ("plunder.yaml", "plunder", "plunder", "1E", 2022),
    ("risingsun.yaml", "risingsun", "risingsun", "1E", 2024),
    ("promos.yaml", "promos", "promos", "1E", 2009),
]

DE_CARD_FILES = [
    "cards.de.adventures.json",
    "cards.de.alchemy.json",
    "cards.de.allies.json",
    "cards.de.baseset.json",
    "cards.de.cornucopia.json",
    "cards.de.darkages.json",
    "cards.de.empires.json",
    "cards.de.guilds.json",
    "cards.de.guildscornucopia.json",
    "cards.de.hinterlands.json",
    "cards.de.intrigue.json",
    "cards.de.menagerie.json",
    "cards.de.nocturne.json",
    "cards.de.plunder.json",
    "cards.de.promos.json",
    "cards.de.prosperity.json",
    "cards.de.renaissance.json",
    "cards.de.risingsun.json",
    "cards.de.seaside.json",
]

# Expansion groups shown in the UI
EXPANSION_GROUPS = [
    {"id": "base", "en": "Dominion (Base)", "de": "Dominion (Basisspiel)", "editions": {"1E": "baseset", "2E": "baseset2"}, "year": 2008},
    {"id": "intrigue", "en": "Intrigue", "de": "Die Intrige", "editions": {"1E": "intrigue", "2E": "intrigue2"}, "year": 2009},
    {"id": "seaside", "en": "Seaside", "de": "Seaside", "editions": {"1E": "seaside", "2E": "seaside2"}, "year": 2009},
    {"id": "alchemy", "en": "Alchemy", "de": "Die Alchemisten", "editions": {"1E": "alchemy"}, "year": 2010},
    {"id": "prosperity", "en": "Prosperity", "de": "Blütezeit", "editions": {"1E": "prosperity", "2E": "prosperity2"}, "year": 2010},
    {"id": "cornucopia", "en": "Cornucopia", "de": "Reiche Ernte", "editions": {"1E": "cornucopia", "2E": "cornucopia2"}, "year": 2011},
    {"id": "hinterlands", "en": "Hinterlands", "de": "Hinterland", "editions": {"1E": "hinterlands", "2E": "hinterlands2"}, "year": 2011},
    {"id": "darkages", "en": "Dark Ages", "de": "Dark Ages", "editions": {"1E": "darkages"}, "year": 2012},
    {"id": "guilds", "en": "Guilds", "de": "Die Gilden", "editions": {"1E": "guilds", "2E": "guilds2"}, "year": 2013},
    {"id": "adventures", "en": "Adventures", "de": "Abenteuer", "editions": {"1E": "adventures"}, "year": 2015},
    {"id": "empires", "en": "Empires", "de": "Empires", "editions": {"1E": "empires"}, "year": 2016},
    {"id": "nocturne", "en": "Nocturne", "de": "Nocturne", "editions": {"1E": "nocturne"}, "year": 2017},
    {"id": "renaissance", "en": "Renaissance", "de": "Renaissance", "editions": {"1E": "renaissance"}, "year": 2018},
    {"id": "menagerie", "en": "Menagerie", "de": "Menagerie", "editions": {"1E": "menagerie"}, "year": 2020},
    {"id": "allies", "en": "Allies", "de": "Verbündete", "editions": {"1E": "allies"}, "year": 2022},
    {"id": "plunder", "en": "Plunder", "de": "Plünderer", "editions": {"1E": "plunder"}, "year": 2022},
    {"id": "risingsun", "en": "Rising Sun", "de": "Rising Sun", "editions": {"1E": "risingsun"}, "year": 2024},
    {"id": "promos", "en": "Promo Cards", "de": "Promo-Karten", "editions": {"1E": "promos"}, "year": 2009},
]


def tokenize(s: str) -> str:
    return re.sub(r"[\s'\-/]", "", s).lower()


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "dominion-kingdom-generator/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8-sig")


def parse_scalar(val: str):
    v = val.strip()
    if not v:
        return ""
    if (v.startswith('"') and v.endswith('"')) or (v.startswith("'") and v.endswith("'")):
        return v[1:-1]
    low = v.lower()
    if low == "true":
        return True
    if low == "false":
        return False
    if re.fullmatch(r"-?\d+", v):
        return int(v)
    return v


def parse_simple_yaml(text: str) -> dict:
    """Parse the flat/2-level YAML structure used in KingdomCreator sets/*.yaml."""
    result = {}
    current_section = None
    current_item = None
    current_subdict = None

    for raw_line in text.splitlines():
        # Strip inline comments if not inside quotes
        line = raw_line.rstrip()
        if not line.strip() or line.strip().startswith("#"):
            continue

        indent = len(line) - len(line.lstrip(" "))
        stripped = line.strip()

        # Top-level key (indent == 0, not starting with -)
        if indent == 0 and not stripped.startswith("-"):
            m = re.match(r"^([A-Za-z0-9_]+)\s*:\s*(.*)$", stripped)
            if m:
                key, val = m.group(1), m.group(2).strip()
                if val:
                    result[key] = parse_scalar(val)
                    current_section = None
                else:
                    result[key] = []
                    current_section = key
                current_item = None
                current_subdict = None
            continue

        # New list item under current_section (e.g. "  - name: Foo" or "- name: Foo")
        if stripped.startswith("- ") and current_section is not None:
            current_item = {}
            current_subdict = None
            result[current_section].append(current_item)
            rest = stripped[2:].strip()
            m = re.match(r"^([A-Za-z0-9_]+)\s*:\s*(.*)$", rest)
            if m:
                k, v = m.group(1), m.group(2).strip()
                if v:
                    current_item[k] = parse_scalar(v)
                else:
                    current_item[k] = {}
                    current_subdict = k
            continue

        # Property of current_item or nested subdict (like cost:)
        if current_item is not None:
            m = re.match(r"^([A-Za-z0-9_]+)\s*:\s*(.*)$", stripped)
            if m:
                k, v = m.group(1), m.group(2).strip()
                # Heuristic: cost subfields (treasure, potion, debt) or indent >= 6 belong to current_subdict
                if current_subdict and (indent >= 6 or k in ("treasure", "potion", "debt")):
                    current_item[current_subdict][k] = parse_scalar(v)
                else:
                    current_subdict = None
                    if v:
                        current_item[k] = parse_scalar(v)
                    else:
                        current_item[k] = {}
                        current_subdict = k
            continue

    return result


def extract_types(item: dict) -> list[str]:
    type_flags = [
        ("isAction", "Action"),
        ("isTreasure", "Treasure"),
        ("isVictory", "Victory"),
        ("isAttack", "Attack"),
        ("isReaction", "Reaction"),
        ("isDuration", "Duration"),
        ("isReserve", "Reserve"),
        ("isTraveller", "Traveller"),
        ("isGathering", "Gathering"),
        ("isCastle", "Castle"),
        ("isNight", "Night"),
        ("isFate", "Fate"),
        ("isDoom", "Doom"),
        ("isHeirloom", "Heirloom"),
        ("isSpirit", "Spirit"),
        ("isZombie", "Zombie"),
        ("isCommand", "Command"),
        ("isLiaison", "Liaison"),
        ("isAugur", "Augur"),
        ("isClash", "Clash"),
        ("isFort", "Fort"),
        ("isOdyssey", "Odyssey"),
        ("isTownsfolk", "Townsfolk"),
        ("isWizard", "Wizard"),
        ("isOmen", "Omen"),
        ("isShadow", "Shadow"),
        ("isLoot", "Loot"),
    ]
    types = [label for flag, label in type_flags if item.get(flag) is True]
    return types or ["Action"]


def extract_cost(item: dict) -> dict:
    c = item.get("cost")
    if not isinstance(c, dict):
        return {"coins": 0, "potion": 0, "debt": 0}
    return {
        "coins": int(c.get("treasure", 0) or 0),
        "potion": int(c.get("potion", 0) or 0),
        "debt": int(c.get("debt", 0) or 0),
    }


def extract_flags(item: dict) -> dict:
    flags = {}
    for k in (
        "isTrashing",
        "isDrawer",
        "isMultiDrawer",
        "isActionSupplier",
        "isBuySupplier",
        "isTerminal",
        "isLootSupplier",
        "isAttack",
        "isReaction",
        "isDuration",
        "isReserve",
        "isTraveller",
        "isGathering",
        "isNight",
        "isFate",
        "isDoom",
        "isLiaison",
        "isOmen",
        "isShadow",
        "isCommand",
    ):
        if item.get(k) is True:
            flags[k] = True
    return flags


def clean_rules_text(raw: str, lang: str) -> str:
    if not raw:
        return ""
    s = raw
    s = re.sub(r"<line>", "\n---\n", s, flags=re.I)
    s = re.sub(r"<(?:br|n)\s*/?>", "\n", s, flags=re.I)
    s = s.replace("<*COIN*>", "$" if lang == "en" else "Geld")
    s = s.replace("<*POTION*>", "Potion" if lang == "en" else "Trank")
    s = s.replace("<*VP*>", "VP" if lang == "en" else "SP")
    s = s.replace("<VP>", "VP" if lang == "en" else "SP")
    s = re.sub(r"</?(?:b|i|u|center|left|justify)>", "", s, flags=re.I)
    if lang == "en":
        s = re.sub(r"\+(\d+)\s+Coins?\b", r"+$\1", s, flags=re.I)
        s = re.sub(r"\b(\d+)\s+Coins?\b", r"$\1", s, flags=re.I)
        s = s.replace("_ Coin", "$X")
    else:
        s = re.sub(r"\+(\d+)\s+Coins?\b", r"+\1 Geld", s, flags=re.I)
        s = re.sub(r"\b(\d+)\s+Coins?\b", r"\1 Geld", s, flags=re.I)
    # Collapse excess spaces/blank lines
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in s.splitlines()]
    return "\n".join(ln for ln in lines if ln != "")


def load_rules_texts() -> tuple[dict, dict]:
    print("Fetching EN & DE card rules texts from sumpfork/dominiontabs...")
    en_raw = json.loads(fetch_text(f"{TABS_BASE}/en_us/cards_en_us.json"))
    de_raw = json.loads(fetch_text(f"{TABS_BASE}/de/cards_de.json"))

    def index_map(src: dict, lang: str) -> dict:
        out = {}
        for k, v in src.items():
            if not isinstance(v, dict):
                continue
            desc = clean_rules_text(v.get("description", ""), lang)
            if not desc:
                continue
            out[tokenize(k)] = desc
            if v.get("name"):
                out[tokenize(v["name"])] = desc
        return out

    en_map = index_map(en_raw, "en")
    de_map = index_map(de_raw, "de")
    for short_id, txt in DE_TEXT_FALLBACKS.items():
        de_map.setdefault(short_id, txt)
    return en_map, de_map


def main():
    print("Fetching German card translations...")
    de_names = {}
    for fname in DE_CARD_FILES:
        url = f"{RAW_BASE}/src/i18n/locales/messages/de/cards/{fname}"
        try:
            data = json.loads(fetch_text(url))
            de_names.update(data)
        except Exception as e:
            print(f"  Warning: could not fetch {fname}: {e}")

    # Also build a shortId -> German name fallback map
    de_by_short = {}
    for card_id, de_name in de_names.items():
        parts = card_id.split("_")
        short = parts[-1]
        if short not in de_by_short:
            de_by_short[short] = de_name

    en_texts, de_texts = load_rules_texts()

    def lookup_text(short_id: str, en_name: str) -> dict:
        t_en = en_texts.get(short_id) or en_texts.get(tokenize(en_name)) or ""
        t_de = de_texts.get(short_id) or de_texts.get(tokenize(en_name)) or t_en
        return {"en": t_en, "de": t_de}

    # Cards added in the 2024 Cornucopia & Guilds 2nd Edition
    CORNUCOPIA_2E_NEW = {"carnival", "farmhands", "ferryman", "joust", "shop"}
    GUILDS_2E_NEW = {"farrier", "footpad", "infirmary"}
    ADD_PACK_SETS = {"seaside2", "prosperity2", "hinterlands2"}

    sets_out = {}
    total_cards = 0
    total_landscapes = 0

    def resolve_card_img(set_id: str, short_id: str) -> str:
        if set_id in ADD_PACK_SETS:
            base_id = set_id[:-1]
            base_shorts = {c["shortId"] for c in sets_out.get(base_id, {}).get("cards", [])}
            if short_id in base_shorts:
                return f"{IMG_BASE}/{base_id}/{base_id}_{short_id}.jpg"
            return f"{IMG_BASE}/{set_id}add/{set_id}add_{short_id}.jpg"
        return f"{IMG_BASE}/{set_id}/{set_id}_{short_id}.jpg"

    for filename, set_id, group_id, edition, year in SET_FILES:
        if set_id in ("guildscornucopia", "guildscornucopia2"):
            # Split into separate cornucopia/cornucopia2 and guilds/guilds2 sets below
            continue
        url = f"{RAW_BASE}/sets/{filename}"
        print(f"Fetching {filename} ({set_id})...")
        parsed = parse_simple_yaml(fetch_text(url))

        cards = []
        for raw in parsed.get("cards", []):
            name = str(raw.get("name", "")).strip()
            if not name:
                continue
            short_id = tokenize(name)
            card_id = f"{set_id}_{short_id}"
            de_name = de_names.get(card_id) or de_by_short.get(short_id) or name
            cards.append({
                "id": card_id,
                "shortId": short_id,
                "setId": set_id,
                "groupId": group_id,
                "name": {"en": name, "de": de_name},
                "cost": extract_cost(raw),
                "types": extract_types(raw),
                "flags": extract_flags(raw),
                "text": lookup_text(short_id, name),
                "img": resolve_card_img(set_id, short_id),
            })
        total_cards += len(cards)

        landscapes = []
        landscape_kinds = [
            ("events", "event"),
            ("landmarks", "landmark"),
            ("projects", "project"),
            ("ways", "way"),
            ("allies", "ally"),
            ("traits", "trait"),
            ("prophecies", "prophecy"),
        ]
        for yaml_key, kind in landscape_kinds:
            for raw in parsed.get(yaml_key, []):
                name = str(raw.get("name", "")).strip()
                if not name:
                    continue
                short_id = tokenize(name)
                card_id = f"{set_id}_{kind}_{short_id}"
                de_name = de_names.get(card_id) or de_by_short.get(short_id) or name
                landscapes.append({
                    "id": card_id,
                    "shortId": short_id,
                    "setId": set_id,
                    "groupId": group_id,
                    "kind": kind,
                    "name": {"en": name, "de": de_name},
                    "cost": extract_cost(raw),
                    "text": lookup_text(short_id, name),
                    "img": f"{IMG_BASE}/{set_id}/{card_id}.jpg",
                })
        total_landscapes += len(landscapes)

        boons = []
        for raw in parsed.get("boons", []):
            name = str(raw.get("name", "")).strip()
            if not name:
                continue
            short_id = tokenize(name)
            card_id = f"{set_id}_boon_{short_id}"
            de_name = de_names.get(card_id) or de_by_short.get(short_id) or name
            boons.append({
                "id": card_id,
                "shortId": short_id,
                "name": {"en": name, "de": de_name},
                "text": lookup_text(short_id, name),
                "img": f"{IMG_BASE}/{set_id}/{card_id}.jpg",
            })

        sets_out[set_id] = {
            "id": set_id,
            "groupId": group_id,
            "edition": edition,
            "year": year,
            "cards": cards,
            "landscapes": landscapes,
            **({"boons": boons} if boons else {}),
        }

    # Build separate cornucopia2 and guilds2 from guildscornucopia-2.yaml
    print("Fetching guildscornucopia-2.yaml (splitting into cornucopia2 & guilds2)...")
    gc2_parsed = parse_simple_yaml(fetch_text(f"{RAW_BASE}/sets/guildscornucopia-2.yaml"))
    cornucopia_1e_shorts = {c["shortId"] for c in sets_out["cornucopia"]["cards"]}
    guilds_1e_shorts = {c["shortId"] for c in sets_out["guilds"]["cards"]}

    cornucopia2_cards = []
    guilds2_cards = []
    for raw in gc2_parsed.get("cards", []):
        name = str(raw.get("name", "")).strip()
        if not name:
            continue
        short_id = tokenize(name)
        is_c2 = short_id in cornucopia_1e_shorts or short_id in CORNUCOPIA_2E_NEW
        is_g2 = short_id in guilds_1e_shorts or short_id in GUILDS_2E_NEW
        if is_c2:
            target_set, target_group = "cornucopia2", "cornucopia"
            card_id = f"{target_set}_{short_id}"
            de_name = de_names.get(f"guildscornucopia2_{short_id}") or de_names.get(f"cornucopia_{short_id}") or de_by_short.get(short_id) or name
            img_url = (
                f"{IMG_BASE}/guildscornucopia2add/guildscornucopia2add_{short_id}.jpg"
                if short_id in CORNUCOPIA_2E_NEW
                else f"{IMG_BASE}/cornucopia/cornucopia_{short_id}.jpg"
            )
            cornucopia2_cards.append({
                "id": card_id,
                "shortId": short_id,
                "setId": target_set,
                "groupId": target_group,
                "name": {"en": name, "de": de_name},
                "cost": extract_cost(raw),
                "types": extract_types(raw),
                "flags": extract_flags(raw),
                "text": lookup_text(short_id, name),
                "img": img_url,
            })
        elif is_g2:
            target_set, target_group = "guilds2", "guilds"
            card_id = f"{target_set}_{short_id}"
            de_name = de_names.get(f"guildscornucopia2_{short_id}") or de_names.get(f"guilds_{short_id}") or de_by_short.get(short_id) or name
            img_url = (
                f"{IMG_BASE}/guildscornucopia2add/guildscornucopia2add_{short_id}.jpg"
                if short_id in GUILDS_2E_NEW
                else f"{IMG_BASE}/guilds/guilds_{short_id}.jpg"
            )
            guilds2_cards.append({
                "id": card_id,
                "shortId": short_id,
                "setId": target_set,
                "groupId": target_group,
                "name": {"en": name, "de": de_name},
                "cost": extract_cost(raw),
                "types": extract_types(raw),
                "flags": extract_flags(raw),
                "text": lookup_text(short_id, name),
                "img": img_url,
            })

    sets_out["cornucopia2"] = {
        "id": "cornucopia2",
        "groupId": "cornucopia",
        "edition": "2E",
        "year": 2024,
        "cards": cornucopia2_cards,
        "landscapes": [],
    }
    sets_out["guilds2"] = {
        "id": "guilds2",
        "groupId": "guilds",
        "edition": "2E",
        "year": 2024,
        "cards": guilds2_cards,
        "landscapes": [],
    }
    total_cards += len(cornucopia2_cards) + len(guilds2_cards)

    out_obj = {
        "groups": EXPANSION_GROUPS,
        "sets": sets_out,
    }

    out_path = Path(__file__).resolve().parent.parent / "js" / "data" / "dominion-data.js"
    header = (
        "// Auto-generated by scripts/build_data.py\n"
        "// Card metadata & German translations sourced from blakevanlan/KingdomCreator (MIT License)\n"
        "window.DOMINION_DATA = "
    )
    out_path.write_text(header + json.dumps(out_obj, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Done! Wrote {len(sets_out)} sets, {total_cards} kingdom cards, {total_landscapes} landscapes to {out_path}")


if __name__ == "__main__":
    main()
