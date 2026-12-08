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
        "All cards have EN & DE names and image paths",
        all(
            c.get("name", {}).get("en") and c.get("name", {}).get("de") and c.get("img")
            for s in data["sets"].values()
            for c in s.get("cards", [])
        ),
    )

# 2. All local <script src="..."> and <link href="..."> in index.html & tests/index.html exist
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

# 3. scripts/build_data.py compiles cleanly
try:
    py_compile.compile(str(ROOT / "scripts" / "build_data.py"), doraise=True)
    check("scripts/build_data.py compiles cleanly", True)
except py_compile.PyCompileError as exc:
    check("scripts/build_data.py compiles cleanly", False, str(exc))

print(f"\nPython checks: {0 if failures else 'ALL'} passed ({len(failures)} failed)")
if failures:
    sys.exit(1)
