# Dominion Kingdom Generator

A lightweight, zero-build-step static web app for generating 10-card Kingdoms for the card game **Dominion** in **English** and **German** (`EN` / `DE`).

## Features

- **All 18 Official Expansions (1E / 2E / Both) + Configurable Promos**: Base, Intrigue, Seaside, Alchemy, Prosperity, Cornucopia, Guilds, Hinterlands, Dark Ages, Adventures, Empires, Nocturne, Renaissance, Menagerie, Allies, Plunder, Rising Sun, and individual Promo card selection.
- **Edition Selector & Persistent Preferences**: Choose `1st Ed.`, `2nd Ed.`, or `1st + 2nd` per expansion. Your selections, promos, language, sort order, and display mode are automatically saved in `localStorage`.
- **English & German (`EN` / `DE`)**: Full UI, card names, card types, and rules text translations.
- **Flexible Card Display & Sorting**: Switch between *Full Card*, *Art Only* (runtime CSS artwork crop), *Art & Card Text*, *Card Text*, and *Title Only*, with click-to-zoom inspection and sorting by *Cost*, *Name*, or *Expansion*.
- **Lock, Single-Card Re-roll, Force-Include & Veto**: Lock cards in place, re-roll or veto individual slots, or force-include specific cards, landscapes, or mechanics/components.
- **Rulebook-Verified Setup & Additional Components**: Automatically handles Events, Landmarks, Projects, Ways, Traits (assigned to a pile), Allies, Prophecies, Young Witch's Bane, Ferryman, Way of the Mouse, Riverboat, Approaching Army, Obelisk, Druid's 3 Boons, and lists every extra mat, token, coin, and non-supply pile needed.
- **History, Favorites & Shareable Links**: Keeps a local history of generated kingdoms with favorite pinning and `#k=...` shareable URLs.

## Running Locally

Simply open `index.html` directly in your browser, or run a local static server:

```bash
python -m http.server 8765 --bind 127.0.0.1
```

Then visit <http://127.0.0.1:8765>.

## Running Tests

- **Data & project structure checks (Python):**
  ```bash
  python tests/run_python_checks.py
  ```
- **Unit & rulebook tests (Browser):**
  Start the local server above and open <http://127.0.0.1:8765/tests/index.html>.

## License & Third-Party Notices

- Original application code is licensed under the [MIT License](LICENSE).
- *Dominion* and all expansion/card names, rules texts, artwork, icons, and mats are © **Rio Grande Games** / **ASS Altenburger**.
- Card metadata, German translations, and runtime image URLs are sourced from [blakevanlan/KingdomCreator](https://github.com/blakevanlan/KingdomCreator) and [sumpfork/dominiontabs](https://github.com/sumpfork/dominiontabs) (`scripts/build_data.py` reproduces `js/data/dominion-data.js`). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for full notices and license texts.
