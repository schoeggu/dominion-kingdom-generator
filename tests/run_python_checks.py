"""
Python CLI validation checks for Dominion Kingdom Generator.
Verifies data integrity, HTML script/CSS references, and Python build script syntax.
Usage: python tests/run_python_checks.py
"""
import json
import py_compile
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
failures = []


def check(name: str, cond: bool, detail: str = "") -> None:
    if cond:
        print(f"  PASS  {name}")
    else:
        msg = f"{name}: {detail}" if detail else name
        failures.append(msg)
        print(f"  FAIL  {msg}")


print("Data & Project Structure Checks (Python)")

# 1. dominion-data.js parses cleanly and matches expected counts
data_text = (ROOT / "js" / "data" / "dominion-data.js").read_text(encoding="utf-8")
m = re.search(r"window\.DOMINION_DATA\s*=\s*(\{.*\});", data_text, re.S)
check("dominion-data.js exports valid JSON object", m is not None)
if m:
    data = json.loads(m.group(1))
    check("18 expansion groups present", len(data["groups"]) == 18, f"got {len(data['groups'])}")
    check("25 expansion sets present", len(data["sets"]) == 25, f"got {len(data['sets'])}")
    check(
        "Cornucopia & Guilds separated (13 cards each in 1E & 2E)",
        all(len(data["sets"][s]["cards"]) == 13 for s in ("cornucopia", "cornucopia2", "guilds", "guilds2")),
    )
    check(
        "All cards, landscapes, and boons have EN & DE names and local WebP img & art paths",
        all(
            item.get("name", {}).get("en")
            and item.get("name", {}).get("de")
            and str(item.get("img", "")).startswith("assets/cards/")
            and str(item.get("art", "")).startswith("assets/art/")
            and bool(item.get("text", {}).get("en"))
            and bool(item.get("text", {}).get("de"))
            for s in data["sets"].values()
            for item in (s.get("cards", []) + s.get("landscapes", []) + s.get("boons", []))
        ),
    )

    missing_media = []
    for s in data["sets"].values():
        for item in s.get("cards", []) + s.get("landscapes", []) + s.get("boons", []):
            for key in ("img", "art"):
                rel = item.get(key)
                if rel and not (ROOT / rel).exists():
                    missing_media.append(rel)
    check(
        "Every referenced card & art WebP exists on disk",
        not missing_media,
        f"{len(missing_media)} missing (e.g. {missing_media[:5]})",
    )

    missing_set_icons = [
        f"assets/icons/set_{g['id']}.webp"
        for g in data["groups"]
        if not (ROOT / "assets" / "icons" / f"set_{g['id']}.webp").exists()
    ]
    check("All 18 expansion icons exist locally", not missing_set_icons, f"missing: {missing_set_icons}")

# 2. Zero external image URLs in runtime JS files, and all referenced local assets exist
for js_rel in ("js/components.js", "js/app.js"):
    js_text = (ROOT / js_rel).read_text(encoding="utf-8")
    ext_imgs = re.findall(r"https?://[^\s\"'`]+\.(?:png|jpg|jpeg|webp|svg)", js_text, re.I)
    check(f"{js_rel} has zero external image URLs", not ext_imgs, f"found: {ext_imgs[:3]}")

    # Check literal assets/... references (excluding template interpolation ${...})
    asset_refs = re.findall(r'assets/[A-Za-z0-9_./-]+\.(?:webp|svg|png|jpg)', js_text)
    missing_refs = sorted({r for r in asset_refs if not (ROOT / r).exists()})
    check(f"{js_rel} literal assets/ references exist", not missing_refs, f"missing: {missing_refs[:5]}")

# 3. All local <script src="..."> and <link href="..."> in index.html & tests/index.html exist
for html_rel in ("index.html", "tests/index.html"):
    html_path = ROOT / html_rel
    html = html_path.read_text(encoding="utf-8")
    refs = re.findall(r'(?:src|href)="([^"]+)"', html)
    missing = [
        r for r in refs
        if not r.startswith(("http://", "https://", "#", "data:"))
        and not (html_path.parent / r).exists()
    ]
    check(f"{html_rel} local asset references exist", not missing, f"missing: {missing}")

# 4. Python build/fetch scripts compile cleanly
for script_rel in ("scripts/build_data.py", "scripts/fetch_assets.py"):
    try:
        py_compile.compile(str(ROOT / script_rel), doraise=True)
        check(f"{script_rel} compiles cleanly", True)
    except py_compile.PyCompileError as exc:
        check(f"{script_rel} compiles cleanly", False, str(exc))

print(f"\nPython checks: {0 if failures else 'ALL'} passed ({len(failures)} failed)")
if failures:
    sys.exit(1)
