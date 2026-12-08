#!/usr/bin/env python3
"""
Downloads and converts all Dominion card scans, pre-cropped artwork, expansion icons,
game token icons, and player mats into local compressed WebP assets under assets/.

Usage:
    python scripts/fetch_assets.py

Requires:
    Pillow (pip install pillow)
"""

import concurrent.futures
import io
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_JS = REPO_ROOT / "js" / "data" / "dominion-data.js"
ASSETS_DIR = REPO_ROOT / "assets"
CARDS_DIR = ASSETS_DIR / "cards"
ART_DIR = ASSETS_DIR / "art"
ICONS_DIR = ASSETS_DIR / "icons"
COMPONENTS_DIR = ASSETS_DIR / "components"

RAW_BASE = "https://raw.githubusercontent.com/blakevanlan/KingdomCreator/master"
KC_CARDS = f"{RAW_BASE}/docs/img/cards"
KC_SET_ICONS = f"{RAW_BASE}/docs/img/Templates-set"
KC_ELEMENTS = f"{RAW_BASE}/docs/img/elements"

# Crop boxes as fractions (left, top, right, bottom)
PORTRAIT_ART_CROP = (0.075, 0.125, 0.925, 0.545)
LANDSCAPE_ART_CROP = (0.065, 0.155, 0.935, 0.625)

SET_ICON_MAP = {
    "base": "baseset",
    "intrigue": "intrigue",
    "seaside": "seaside",
    "alchemy": "alchemy",
    "prosperity": "prosperity",
    "cornucopia": "cornucopia",
    "hinterlands": "hinterlands",
    "darkages": "darkages",
    "guilds": "guilds",
    "adventures": "adventures",
    "empires": "empires",
    "nocturne": "nocturne",
    "renaissance": "renaissance",
    "menagerie": "menagerie",
    "allies": "allies",
    "plunder": "plunder",
    "risingsun": "risingsun",
    "promos": "promos",
}

ELEMENT_ICONS = {
    "coin": f"{KC_ELEMENTS}/coin.png",
    "potion": f"{KC_ELEMENTS}/potion.png",
    "debt": f"{KC_ELEMENTS}/debt_130.png",
    "vp": f"{KC_ELEMENTS}/victory_130.png",
    "sun": f"{KC_ELEMENTS}/rsun.png",
}

# Component cards, official player mats, and token images
COMPONENT_ASSETS = {
    # Physical component cards
    "platinum": f"{KC_CARDS}/prosperity/prosperity_platinum.jpg",
    "colony": f"{KC_CARDS}/prosperity/prosperity_colony.jpg",
    "hovel": f"{KC_CARDS}/darkages/darkages_hovel.jpg",
    "necropolis": f"{KC_CARDS}/darkages/darkages_necropolis.jpg",
    "overgrownestate": f"{KC_CARDS}/darkages/darkages_overgrownestate.jpg",
    "potion_card": f"{KC_CARDS}/alchemy/alchemy_potion.jpg",
    "loot_jewels": f"{KC_CARDS}/plunder/plunder_jewels.jpg",
    "loot_amphora": f"{KC_CARDS}/plunder/plunder_amphora.jpg",
    "loot_doubloons": f"{KC_CARDS}/plunder/plunder_doubloons.jpg",
    "ruinedlibrary": f"{KC_CARDS}/darkages/darkages_ruinedlibrary.jpg",
    "ruinedmarket": f"{KC_CARDS}/darkages/darkages_ruinedmarket.jpg",
    "ruinedvillage": f"{KC_CARDS}/darkages/darkages_ruinedvillage.jpg",
    "spoils": f"{KC_CARDS}/darkages/darkages_spoils.jpg",
    "madman": f"{KC_CARDS}/darkages/darkages_madman.jpg",
    "mercenary": f"{KC_CARDS}/darkages/darkages_mercenary.jpg",
    "bagofgold": f"{KC_CARDS}/cornucopia/cornucopia_bagofgold.jpg",
    "diadem": f"{KC_CARDS}/cornucopia/cornucopia_diadem.jpg",
    "followers": f"{KC_CARDS}/cornucopia/cornucopia_followers.jpg",
    "princess": f"{KC_CARDS}/cornucopia/cornucopia_princess.jpg",
    "trustysteed": f"{KC_CARDS}/cornucopia/cornucopia_trustysteed.jpg",
    "coronet": f"{KC_CARDS}/guildscornucopia2add/guildscornucopia2add_coronet.jpg",
    "courser": f"{KC_CARDS}/guildscornucopia2add/guildscornucopia2add_courser.jpg",
    "demesne": f"{KC_CARDS}/guildscornucopia2add/guildscornucopia2add_demesne.jpg",
    "housecarl": f"{KC_CARDS}/guildscornucopia2add/guildscornucopia2add_housecarl.jpg",
    "hugeturnip": f"{KC_CARDS}/guildscornucopia2add/guildscornucopia2add_hugeturnip.jpg",
    "renown": f"{KC_CARDS}/guildscornucopia2add/guildscornucopia2add_renown.jpg",
    "treasurehunter": f"{KC_CARDS}/adventures/adventures_treasurehunter.jpg",
    "warrior": f"{KC_CARDS}/adventures/adventures_warrior.jpg",
    "hero": f"{KC_CARDS}/adventures/adventures_hero.jpg",
    "champion": f"{KC_CARDS}/adventures/adventures_champion.jpg",
    "soldier": f"{KC_CARDS}/adventures/adventures_soldier.jpg",
    "fugitive": f"{KC_CARDS}/adventures/adventures_fugitive.jpg",
    "disciple": f"{KC_CARDS}/adventures/adventures_disciple.jpg",
    "teacher": f"{KC_CARDS}/adventures/adventures_teacher.jpg",
    "willowisp": f"{KC_CARDS}/nocturne/nocturne_willowisp.jpg",
    "boon_thesunsgift": f"{KC_CARDS}/nocturne/nocturne_boon_thesunsgift.jpg",
    "state_deluded": f"{KC_CARDS}/nocturne/nocturne_deluded.jpg",
    "state_envious": f"{KC_CARDS}/nocturne/nocturne_envious.jpg",
    "state_miserable": f"{KC_CARDS}/nocturne/nocturne_miserable.jpg",
    "state_lostinthewoods": f"{KC_CARDS}/nocturne/nocturne_lostinthewoods.jpg",
    "hauntedmirror": f"{KC_CARDS}/nocturne/nocturne_hauntedmirror.jpg",
    "luckycoin": f"{KC_CARDS}/nocturne/nocturne_luckycoin.jpg",
    "goat": f"{KC_CARDS}/nocturne/nocturne_goat.jpg",
    "cursedgold": f"{KC_CARDS}/nocturne/nocturne_cursedgold.jpg",
    "magiclamp": f"{KC_CARDS}/nocturne/nocturne_magiclamp.jpg",
    "pasture": f"{KC_CARDS}/nocturne/nocturne_pasture.jpg",
    "pouch": f"{KC_CARDS}/nocturne/nocturne_pouch.jpg",
    "wish": f"{KC_CARDS}/nocturne/nocturne_wish.jpg",
    "bat": f"{KC_CARDS}/nocturne/nocturne_bat.jpg",
    "imp": f"{KC_CARDS}/nocturne/nocturne_imp.jpg",
    "ghost": f"{KC_CARDS}/nocturne/nocturne_ghost.jpg",
    "zombieapprentice": f"{KC_CARDS}/nocturne/nocturne_zombieapprentice.jpg",
    "zombiemason": f"{KC_CARDS}/nocturne/nocturne_zombiemason.jpg",
    "zombiespy": f"{KC_CARDS}/nocturne/nocturne_zombiespy.jpg",
    "artifact_horn": f"{KC_CARDS}/renaissance/renaissance_horn.jpg",
    "artifact_lantern": f"{KC_CARDS}/renaissance/renaissance_lantern.jpg",
    "artifact_flag": f"{KC_CARDS}/renaissance/renaissance_flag.jpg",
    "artifact_treasurechest": f"{KC_CARDS}/renaissance/renaissance_treasurechest.jpg",
    "artifact_key": f"{KC_CARDS}/renaissance/renaissance_key.jpg",
    "horse": f"{KC_CARDS}/menagerie/menagerie_horse.jpg",
    # Official player mats
    "mat_tavern": f"{KC_CARDS}/adventures/adventures_other_Tavern_mat.jpg",
    "mat_exile": f"{KC_CARDS}/menagerie/menagerie_other_Exile_mat.jpg",
    "mat_traderoute": f"{KC_CARDS}/prosperity/prosperity_other_Trade_Route_mat.jpg",
    "mat_nativevillage": f"{KC_CARDS}/seaside/seaside_other_Native_Village_mat.jpg",
    "mat_island": f"{KC_CARDS}/seaside/seaside_other_Island_mat.jpg",
    "mat_pirateship": f"{KC_CARDS}/seaside/seaside_other_Pirate_Ship_mat.jpg",
    "mat_coffers": f"{KC_CARDS}/guilds/guilds_other_Coffers_mat.jpg",
    "mat_coffers_villagers": f"{KC_CARDS}/renaissance/renaissance_other_CoffersVillagers_Mat.jpg",
    "mat_favors": f"{KC_CARDS}/allies/allies_other_Favors_mat.jpg",
    # Official token sheets / photos
    "token_coins": f"{KC_CARDS}/renaissance/renaissance_other_CoinsTokens.jpg",
    "token_vp": f"{KC_CARDS}/empires/empires_other_VPTokens.jpg",
    "token_debt": f"{KC_CARDS}/empires/empires_other_DebtTokens.jpg",
    "token_embargo": f"{KC_CARDS}/seaside/seaside_other_EmbargoTokens.jpg",
    "token_journey": f"{KC_CARDS}/adventures/adventures_other_Journey_token.jpg",
    "token_minus_card": f"{KC_CARDS}/adventures/adventures_other_MinusCard_token.jpg",
    "token_minus_coin": f"{KC_CARDS}/adventures/adventures_other_MinusCoin_token.jpg",
    "token_plus_card": f"{KC_CARDS}/adventures/adventures_other_Card_token.jpg",
    "token_plus_action": f"{KC_CARDS}/adventures/adventures_other_Action_token.jpg",
    "token_plus_buy": f"{KC_CARDS}/adventures/adventures_other_Buy_token.jpg",
    "token_plus_coin": f"{KC_CARDS}/adventures/adventures_other_PlusCoin_token.jpg",
}

CUBE_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="top" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#3b82f6"/>
    </linearGradient>
    <linearGradient id="left" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2563eb"/><stop offset="100%" stop-color="#1d4ed8"/>
    </linearGradient>
    <linearGradient id="right" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1e40af"/><stop offset="100%" stop-color="#172554"/>
    </linearGradient>
  </defs>
  <polygon points="32,8 56,21 32,34 8,21" fill="url(#top)" stroke="#93c5fd" stroke-width="1.5"/>
  <polygon points="8,21 32,34 32,56 8,43" fill="url(#left)" stroke="#60a5fa" stroke-width="1.2"/>
  <polygon points="56,21 32,34 32,56 56,43" fill="url(#right)" stroke="#3b82f6" stroke-width="1.2"/>
</svg>
"""

BLACKMARKET_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="10" y="6" width="34" height="48" rx="4" fill="#1e2436" stroke="#d4a84b" stroke-width="2.2" transform="rotate(-8 27 30)"/>
  <rect x="20" y="10" width="34" height="48" rx="4" fill="#141926" stroke="#f0c869" stroke-width="2.2" transform="rotate(6 37 34)"/>
  <circle cx="37" cy="34" r="9" fill="none" stroke="#d4a84b" stroke-width="2"/>
  <text x="37" y="39" text-anchor="middle" font-family="Georgia,serif" font-size="14" font-weight="bold" fill="#f0c869">?</text>
</svg>
"""


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "dominion-kingdom-generator/1.0"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return resp.read()


def save_webp(img: Image.Image, dest: Path, max_w: int, quality: int = 80, keep_alpha: bool = False):
    if keep_alpha and img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
    else:
        img = img.convert("RGB")
    if img.width > max_w:
        ratio = max_w / img.width
        img = img.resize((max_w, max(1, round(img.height * ratio))), Image.Resampling.LANCZOS)
    img.save(dest, format="WEBP", quality=quality, method=4)


def load_dominion_data() -> dict:
    raw = DATA_JS.read_text(encoding="utf-8")
    idx = raw.index("window.DOMINION_DATA = ") + len("window.DOMINION_DATA = ")
    return json.loads(raw[idx:].strip().rstrip(";"))


def candidate_urls_for_item(item: dict) -> list[str]:
    """Build ordered candidate KingdomCreator URLs for a card, landscape, or boon."""
    sid = item.get("setId", "")
    short_id = item.get("shortId", "")
    kind = item.get("kind")
    prefix = f"{kind}_" if kind else ""
    urls = []
    if item.get("img", "").startswith("http"):
        urls.append(item["img"])
    else:
        # Reconstruct from setId / shortId
        if sid:
            urls.append(f"{KC_CARDS}/{sid}/{sid}_{prefix}{short_id}.jpg")
        else:
            # Boon
            urls.append(f"{KC_CARDS}/nocturne/{item['id']}.jpg")

    if sid.endswith("2"):
        base_set = sid[:-1]
        urls.append(f"{KC_CARDS}/{sid}add/{sid}add_{prefix}{short_id}.jpg")
        urls.append(f"{KC_CARDS}/{base_set}/{base_set}_{prefix}{short_id}.jpg")
    if item.get("groupId") in ("cornucopia", "guilds"):
        urls.append(f"{KC_CARDS}/guildscornucopia2add/guildscornucopia2add_{prefix}{short_id}.jpg")
        urls.append(f"{KC_CARDS}/cornucopia/cornucopia_{prefix}{short_id}.jpg")
        urls.append(f"{KC_CARDS}/guilds/guilds_{prefix}{short_id}.jpg")
    # Deduplicate preserving order
    seen = set()
    return [u for u in urls if not (u in seen or seen.add(u))]


def download_card_and_art(item_id: str, candidates: list[str], is_landscape: bool) -> tuple[str, bool, str]:
    card_dest = CARDS_DIR / f"{item_id}.webp"
    art_dest = ART_DIR / f"{item_id}.webp"
    if card_dest.exists() and art_dest.exists():
        return (item_id, True, "cached")

    last_err = ""
    for url in candidates:
        try:
            raw = fetch_bytes(url)
            im = Image.open(io.BytesIO(raw))
            max_w = 500 if is_landscape else 360
            save_webp(im, card_dest, max_w=max_w, quality=80)

            w, h = im.size
            l, t, r, b = LANDSCAPE_ART_CROP if is_landscape else PORTRAIT_ART_CROP
            cropped = im.crop((round(w * l), round(h * t), round(w * r), round(h * b)))
            save_webp(cropped, art_dest, max_w=440 if is_landscape else 340, quality=82)
            return (item_id, True, "ok")
        except Exception as e:
            last_err = f"{url}: {e}"
    return (item_id, False, last_err)


def download_simple(name: str, url: str, dest: Path, max_w: int, keep_alpha: bool = False) -> tuple[str, bool, str]:
    if dest.exists():
        return (name, True, "cached")
    try:
        raw = fetch_bytes(url)
        im = Image.open(io.BytesIO(raw))
        save_webp(im, dest, max_w=max_w, quality=82, keep_alpha=keep_alpha)
        return (name, True, "ok")
    except Exception as e:
        return (name, False, f"{url}: {e}")


def main():
    for d in (CARDS_DIR, ART_DIR, ICONS_DIR, COMPONENTS_DIR):
        d.mkdir(parents=True, exist_ok=True)

    # Write custom SVGs
    (ICONS_DIR / "cube.svg").write_text(CUBE_SVG, encoding="utf-8")
    (ICONS_DIR / "blackmarket.svg").write_text(BLACKMARKET_SVG, encoding="utf-8")

    data = load_dominion_data()

    # Collect all card, landscape, and boon tasks
    card_tasks = {}
    for set_id, s in data["sets"].items():
        for c in s.get("cards", []):
            card_tasks[c["id"]] = (candidate_urls_for_item(c), False)
        for ls in s.get("landscapes", []):
            card_tasks[ls["id"]] = (candidate_urls_for_item(ls), True)
        for bn in s.get("boons", []):
            card_tasks[bn["id"]] = (candidate_urls_for_item(bn), True)

    print(f"Downloading {len(card_tasks)} cards/landscapes/boons (+ pre-cropped art)...")
    failures = []
    ok_count = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        futs = [
            pool.submit(download_card_and_art, item_id, cands, is_ls)
            for item_id, (cands, is_ls) in card_tasks.items()
        ]
        for i, fut in enumerate(concurrent.futures.as_completed(futs), 1):
            item_id, ok, msg = fut.result()
            if ok:
                ok_count += 1
            else:
                failures.append((item_id, msg))
            if i % 100 == 0 or i == len(futs):
                print(f"  Progress: {i}/{len(futs)} ({ok_count} ok, {len(failures)} failed)")

    print(f"Downloading {len(SET_ICON_MAP)} expansion icons, {len(ELEMENT_ICONS)} element icons, {len(COMPONENT_ASSETS)} component assets...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        simple_futs = []
        for group_id, slug in SET_ICON_MAP.items():
            url = f"{KC_SET_ICONS}/{slug}-small.png"
            simple_futs.append(pool.submit(download_simple, f"set_{group_id}", url, ICONS_DIR / f"set_{group_id}.webp", 64, True))
        for name, url in ELEMENT_ICONS.items():
            simple_futs.append(pool.submit(download_simple, f"icon_{name}", url, ICONS_DIR / f"{name}.webp", 96, True))
        for name, url in COMPONENT_ASSETS.items():
            max_w = 480 if name.startswith(("mat_", "state_", "artifact_", "boon_")) else 340
            simple_futs.append(pool.submit(download_simple, f"comp_{name}", url, COMPONENTS_DIR / f"{name}.webp", max_w, False))

        for fut in concurrent.futures.as_completed(simple_futs):
            name, ok, msg = fut.result()
            if not ok:
                failures.append((name, msg))

    # Compute total size
    total_bytes = sum(p.stat().st_size for p in ASSETS_DIR.rglob("*") if p.is_file())
    print(f"\nFinished! Total assets size: {total_bytes / (1024 * 1024):.2f} MB")
    if failures:
        print(f"FAILURES ({len(failures)}):")
        for k, msg in failures[:30]:
            print(f"  - {k}: {msg}")
        sys.exit(1)
    else:
        print("0 failures — all assets downloaded and converted to WebP!")


if __name__ == "__main__":
    main()
