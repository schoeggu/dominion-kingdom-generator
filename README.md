# Dominion Kingdom Generator

A lightweight, zero-build-step web app for generating 10-card Kingdoms for the card game **Dominion**.

## Features

- **All Official Expansions (1st & 2nd Editions + Promos)**: Base, Intrigue, Seaside, Alchemy, Prosperity, Cornucopia & Guilds, Hinterlands, Dark Ages, Adventures, Empires, Nocturne, Renaissance, Menagerie, Allies, Plunder, Rising Sun, and Promos.
- **Edition Selector**: Choose `1st Ed.`, `2nd Ed.`, or `1st + 2nd` combined per expansion.
- **English & German (EN / DE)**: Full UI and card/expansion name translations.
- **Card Images + Styled Fallback**: Loads real card artwork with an offline-friendly styled Dominion card fallback, plus click-to-zoom inspection.
- **Lock & Single-Card Re-roll**: Lock favorite cards in place and re-roll individual slots or the rest of the kingdom.
- **Landscapes & Special Setup**: Automatically handles Events, Landmarks, Projects, Ways, Traits (assigned to a pile), Allies (when Liaisons are present), Prophecies (when Omens are present), Young Witch's Bane card, Ferryman's extra pile, and Druid's 3 Boons.
- **Additional Components Checklist**: Lists every extra mat, token, coin, and non-supply pile required (Platinum/Colony, Shelters, Potions, Coffers/Metal Coins, Villagers, VP Tokens, Debt Tokens, Loot Deck, Horses, Exile Mat, Tavern Mat, Boons/Hexes/Heirlooms, Artifacts, Sun Tokens, Favor Tokens, etc.) along with which card requires each.

## Running Locally

Simply open `index.html` directly in your browser, or run a local static server:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Credits

- Dominion is © Rio Grande Games / ASS Altenburger.
- Card metadata, German translations, and card images are sourced from the MIT-licensed [KingdomCreator](https://github.com/blakevanlan/KingdomCreator) dataset (`scripts/build_data.py` reproduces `js/data/dominion-data.js`).
