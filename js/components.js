/**
 * Detects all additional Dominion setup components required by a generated Kingdom
 * (metal coins / coffers, VP tokens, debt tokens, Loot deck, Shelters, Platinum/Colony,
 * Potions, mats, non-supply piles, Heirlooms, Artifacts, Boons/Hexes, Horses, Sun tokens, etc.).
 */
window.DOMINION_COMPONENTS = (function () {
  // Exact shortId sets for cards requiring specific tokens/mats/piles
  const SETS = {
    // Seaside mats & tokens
    nativeVillageMat: new Set(["nativevillage"]),
    islandMat: new Set(["island"]),
    pirateShipMat: new Set(["pirateship"]),
    embargoTokens: new Set(["embargo"]),

    // Prosperity / Empires VP tokens (only cards/events/landmarks that use VP tokens during play)
    vpTokens: new Set([
      "bishop", "goons", "monument", "collection",
      "chariotrace", "farmersmarket", "groundskeeper", "encampmentplunder",
      "sacrifice", "temple", "wildhunt", "castles", "patricianemporium",
      "aqueduct", "arena", "basilica", "baths", "battlefield",
      "colonnade", "defiledshrine", "labyrinth", "mountainpass", "tomb",
      "conquest", "dominate", "ritual", "salttheearth",
      "triumph", "wedding"
    ]),
    tradeRouteMat: new Set(["traderoute"]),

    // Coffers / Coin Tokens (metal coins on Coffers mat)
    coffers: new Set([
      "baker", "butcher", "candlestickmaker", "footpad", "joust", "merchantguild", "plaza",
      "ducat", "guildmaster", "guildhall", "pageant", "patron", "silkmerchant", "spices",
      "swashbuckler", "exploration"
    ]),

    // Villagers (Renaissance + Allies/etc.)
    villagers: new Set([
      "actingtroupe", "lackeys", "patron", "recruiter", "sculptor",
      "silkmerchant", "academy", "citadel", "pageant"
    ]),

    // Dark Ages extra piles
    ruins: new Set(["cultist", "deathcart", "marauder"]),
    spoils: new Set(["banditcamp", "marauder", "pillage"]),
    madman: new Set(["hermit"]),
    mercenary: new Set(["urchin"]),

    // Cornucopia & Guilds
    prizes: new Set(["tournament"]),
    rewards: new Set(["joust"]),

    // Adventures tokens & travellers
    pageLine: new Set(["page"]),
    peasantLine: new Set(["peasant"]),
    journeyToken: new Set(["giant", "ranger", "pilgrimage"]),
    minusCardToken: new Set(["borrow", "raid", "relic"]),
    minusCoinToken: new Set(["bridgetroll", "ball"]),
    plusTokens: new Set([
      "ferry", "inheritance", "lostarts", "pathfinding", "peasant", "plan",
      "seaway", "training"
    ]),

    // Empires / Rising Sun Debt tokens (in addition to any card with cost.debt > 0)
    debtEffects: new Set([
      "capital", "donate", "mountainpass", "tax", "triumph", "wedding",
      "change", "credit", "goldmine", "imperialenvoy", "litter", "rootcellar"
    ]),

    // Nocturne
    wish: new Set(["leprechaun", "secretcave"]),
    bat: new Set(["vampire"]),
    imp: new Set(["devilsworkshop", "exorcist", "tormentor"]),
    ghost: new Set(["cemetery", "exorcist"]),
    willOWisp: new Set(["exorcist"]),
    zombies: new Set(["necromancer"]),
    lostInTheWoods: new Set(["fool"]),

    // Promos
    blackMarket: new Set(["blackmarket"]),

    // Heirlooms (card shortId -> Heirloom name EN/DE)
    heirlooms: {
      cemetery: { en: "Haunted Mirror", de: "Verwunschener Spiegel" },
      fool: { en: "Lucky Coin", de: "Glücksmünze" },
      pixie: { en: "Goat", de: "Ziege" },
      pooka: { en: "Cursed Gold", de: "Verfluchtes Gold" },
      secretcave: { en: "Magic Lamp", de: "Wunderlampe" },
      shepherd: { en: "Pasture", de: "Weide" },
      tracker: { en: "Pouch", de: "Beutel" }
    },

    // Renaissance Artifacts
    artifacts: {
      borderguard: { en: "Horn & Lantern", de: "Horn & Laterne" },
      flagbearer: { en: "Flag", de: "Flagge" },
      swashbuckler: { en: "Treasure Chest", de: "Schatztruhe" },
      treasurer: { en: "Key", de: "Schlüssel" }
    },

    // Menagerie
    horses: new Set([
      "cavalry", "groom", "hostelry", "livery", "paddock", "scrap",
      "sleigh", "supplies", "bargain", "demand", "ride", "stampede",
      "wayofthehorse"
    ]),
    exileMat: new Set([
      "bountyhunter", "cameltrain", "cardinal", "coven", "displace",
      "gatekeeper", "sanctuary", "stockpile", "banish", "enclave",
      "invest", "transport", "wayoftheworm"
    ]),

    // Plunder Loot (in addition to card.flags.isLootSupplier)
    lootEventsTraits: new Set([
      "foray", "invasion", "looting", "peril", "prosper", "rush", "cursed"
    ])
  };

  const KC_IMG = "https://raw.githubusercontent.com/blakevanlan/KingdomCreator/master/docs/img";
  const KC_CARDS = `${KC_IMG}/cards`;
  const KC_SET = `${KC_IMG}/Templates-set`;
  const KC_EL = `${KC_IMG}/elements`;

  const CUBE_SVG_URI =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<polygon points="32,8 56,21 32,34 8,21" fill="#3b82f6" stroke="#93c5fd" stroke-width="1.5"/>' +
      '<polygon points="8,21 32,34 32,56 8,43" fill="#2563eb" stroke="#60a5fa" stroke-width="1.2"/>' +
      '<polygon points="56,21 32,34 32,56 56,43" fill="#1e40af" stroke="#3b82f6" stroke-width="1.2"/>' +
      "</svg>"
    );

  const BLACKMARKET_SVG_URI =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<rect x="10" y="6" width="34" height="48" rx="4" fill="#1e2436" stroke="#d4a84b" stroke-width="2.2" transform="rotate(-8 27 30)"/>' +
      '<rect x="20" y="10" width="34" height="48" rx="4" fill="#141926" stroke="#f0c869" stroke-width="2.2" transform="rotate(6 37 34)"/>' +
      '<circle cx="37" cy="34" r="9" fill="none" stroke="#d4a84b" stroke-width="2"/>' +
      '<text x="37" y="39" text-anchor="middle" font-family="Georgia,serif" font-size="14" font-weight="bold" fill="#f0c869">?</text>' +
      "</svg>"
    );

  // Runtime upstream icon image for each component
  const COMPONENT_ICONS = {
    "platinum-colony": `${KC_SET}/prosperity-small.png`,
    "shelters": `${KC_SET}/darkages-small.png`,
    "potions": `${KC_EL}/potion.png`,
    "debt-tokens": `${KC_EL}/debt_130.png`,
    "coffers": `${KC_EL}/coin.png`,
    "villagers": `${KC_SET}/renaissance-small.png`,
    "vp-tokens": `${KC_EL}/victory_130.png`,
    "loot-deck": `${KC_SET}/plunder-small.png`,
    "native-village-mat": `${KC_SET}/seaside-small.png`,
    "island-mat": `${KC_SET}/seaside-small.png`,
    "pirate-ship-mat": `${KC_SET}/seaside-small.png`,
    "embargo-tokens": `${KC_CARDS}/seaside/seaside_other_EmbargoTokens.jpg`,
    "trade-route-mat": `${KC_EL}/coin.png`,
    "ruins": `${KC_SET}/darkages-small.png`,
    "spoils": `${KC_EL}/coin.png`,
    "madman": `${KC_SET}/darkages-small.png`,
    "mercenary": `${KC_SET}/darkages-small.png`,
    "prizes": `${KC_SET}/cornucopia-small.png`,
    "rewards": `${KC_SET}/cornucopia-small.png`,
    "tavern-mat": `${KC_SET}/adventures-small.png`,
    "page-line": `${KC_SET}/adventures-small.png`,
    "peasant-line": `${KC_SET}/adventures-small.png`,
    "journey-token": `${KC_CARDS}/adventures/adventures_other_Journey_token.jpg`,
    "minus-card-token": `${KC_CARDS}/adventures/adventures_other_MinusCard_token.jpg`,
    "minus-coin-token": `${KC_CARDS}/adventures/adventures_other_MinusCoin_token.jpg`,
    "adventure-plus-tokens": `${KC_CARDS}/adventures/adventures_other_Card_token.jpg`,
    "boons": `${KC_SET}/nocturne-small.png`,
    "will-o-wisp": `${KC_SET}/nocturne-small.png`,
    "hexes": `${KC_SET}/nocturne-small.png`,
    "wish": `${KC_SET}/nocturne-small.png`,
    "bat": `${KC_SET}/nocturne-small.png`,
    "imp": `${KC_SET}/nocturne-small.png`,
    "ghost": `${KC_SET}/nocturne-small.png`,
    "zombies": `${KC_SET}/nocturne-small.png`,
    "lost-in-the-woods": `${KC_SET}/nocturne-small.png`,
    "black-market-deck": BLACKMARKET_SVG_URI,
    "wooden-cubes": CUBE_SVG_URI,
    "horses": `${KC_SET}/menagerie-small.png`,
    "exile-mat": `${KC_SET}/menagerie-small.png`,
    "favors": `${KC_SET}/allies-small.png`,
    "sun-tokens": `${KC_EL}/rsun.png`
  };

  function iconForComponent(id) {
    if (COMPONENT_ICONS[id]) return COMPONENT_ICONS[id];
    if (id.startsWith("heirloom-")) return `${KC_SET}/nocturne-small.png`;
    if (id.startsWith("artifact-")) return `${KC_SET}/renaissance-small.png`;
    return `${KC_EL}/coin.png`;
  }

  // Runtime upstream card, mat, and token artwork for additional components
  const COMPONENT_CARD_IMAGES = {
    "platinum-colony": [
      { name: { en: "Platinum", de: "Platin" }, img: `${KC_CARDS}/prosperity/prosperity_platinum.jpg` },
      { name: { en: "Colony", de: "Kolonie" }, img: `${KC_CARDS}/prosperity/prosperity_colony.jpg` }
    ],
    "shelters": [
      { name: { en: "Hovel", de: "Hütte" }, img: `${KC_CARDS}/darkages/darkages_hovel.jpg` },
      { name: { en: "Necropolis", de: "Nekropole" }, img: `${KC_CARDS}/darkages/darkages_necropolis.jpg` },
      { name: { en: "Overgrown Estate", de: "Verfallenes Anwesen" }, img: `${KC_CARDS}/darkages/darkages_overgrownestate.jpg` }
    ],
    "potions": [
      { name: { en: "Potion", de: "Trank" }, img: `${KC_CARDS}/alchemy/alchemy_potion.jpg` }
    ],
    "coffers": [
      { name: { en: "Coffers Mat", de: "Taler-Tableau" }, img: `${KC_CARDS}/guilds/guilds_other_Coffers_mat.jpg`, isLandscape: true }
    ],
    "villagers": [
      { name: { en: "Coffers / Villagers Mat", de: "Taler- / Dorfbewohner-Tableau" }, img: `${KC_CARDS}/renaissance/renaissance_other_CoffersVillagers_Mat.jpg`, isLandscape: true }
    ],
    "loot-deck": [
      { name: { en: "Jewels", de: "Juwelen" }, img: `${KC_CARDS}/plunder/plunder_jewels.jpg` },
      { name: { en: "Amphora", de: "Amphore" }, img: `${KC_CARDS}/plunder/plunder_amphora.jpg` },
      { name: { en: "Doubloons", de: "Dublonen" }, img: `${KC_CARDS}/plunder/plunder_doubloons.jpg` }
    ],
    "native-village-mat": [
      { name: { en: "Native Village Mat", de: "Eingeborenendorf-Tableau" }, img: `${KC_CARDS}/seaside/seaside_other_Native_Village_mat.jpg`, isLandscape: true }
    ],
    "island-mat": [
      { name: { en: "Island Mat", de: "Insel-Tableau" }, img: `${KC_CARDS}/seaside/seaside_other_Island_mat.jpg`, isLandscape: true }
    ],
    "pirate-ship-mat": [
      { name: { en: "Pirate Ship Mat", de: "Piratenschiff-Tableau" }, img: `${KC_CARDS}/seaside/seaside_other_Pirate_Ship_mat.jpg`, isLandscape: true }
    ],
    "embargo-tokens": [
      { name: { en: "Embargo Tokens", de: "Embargo-Marker" }, img: `${KC_CARDS}/seaside/seaside_other_EmbargoTokens.jpg`, isLandscape: true }
    ],
    "trade-route-mat": [
      { name: { en: "Trade Route Mat", de: "Handelsroute-Tableau" }, img: `${KC_CARDS}/prosperity/prosperity_other_Trade_Route_mat.jpg`, isLandscape: true }
    ],
    "ruins": [
      { name: { en: "Ruined Library", de: "Verfallene Bibliothek" }, img: `${KC_CARDS}/darkages/darkages_ruinedlibrary.jpg` },
      { name: { en: "Ruined Market", de: "Verfallener Markt" }, img: `${KC_CARDS}/darkages/darkages_ruinedmarket.jpg` },
      { name: { en: "Ruined Village", de: "Verfallenes Dorf" }, img: `${KC_CARDS}/darkages/darkages_ruinedvillage.jpg` }
    ],
    "spoils": [
      { name: { en: "Spoils", de: "Beute" }, img: `${KC_CARDS}/darkages/darkages_spoils.jpg` }
    ],
    "madman": [
      { name: { en: "Madman", de: "Verrückter" }, img: `${KC_CARDS}/darkages/darkages_madman.jpg` }
    ],
    "mercenary": [
      { name: { en: "Mercenary", de: "Söldner" }, img: `${KC_CARDS}/darkages/darkages_mercenary.jpg` }
    ],
    "prizes": [
      { name: { en: "Bag of Gold", de: "Sack voller Gold" }, img: `${KC_CARDS}/cornucopia/cornucopia_bagofgold.jpg` },
      { name: { en: "Diadem", de: "Diadem" }, img: `${KC_CARDS}/cornucopia/cornucopia_diadem.jpg` },
      { name: { en: "Followers", de: "Gefolge" }, img: `${KC_CARDS}/cornucopia/cornucopia_followers.jpg` },
      { name: { en: "Princess", de: "Prinzessin" }, img: `${KC_CARDS}/cornucopia/cornucopia_princess.jpg` },
      { name: { en: "Trusty Steed", de: "Streitross" }, img: `${KC_CARDS}/cornucopia/cornucopia_trustysteed.jpg` }
    ],
    "rewards": [
      { name: { en: "Coronet", de: "Coronet" }, img: `${KC_CARDS}/guildscornucopia2add/guildscornucopia2add_coronet.jpg` },
      { name: { en: "Courser", de: "Courser" }, img: `${KC_CARDS}/guildscornucopia2add/guildscornucopia2add_courser.jpg` },
      { name: { en: "Demesne", de: "Demesne" }, img: `${KC_CARDS}/guildscornucopia2add/guildscornucopia2add_demesne.jpg` },
      { name: { en: "Housecarl", de: "Housecarl" }, img: `${KC_CARDS}/guildscornucopia2add/guildscornucopia2add_housecarl.jpg` },
      { name: { en: "Huge Turnip", de: "Huge Turnip" }, img: `${KC_CARDS}/guildscornucopia2add/guildscornucopia2add_hugeturnip.jpg` },
      { name: { en: "Renown", de: "Renown" }, img: `${KC_CARDS}/guildscornucopia2add/guildscornucopia2add_renown.jpg` }
    ],
    "tavern-mat": [
      { name: { en: "Tavern Mat", de: "Wirtshaus-Tableau" }, img: `${KC_CARDS}/adventures/adventures_other_Tavern_mat.jpg`, isLandscape: true }
    ],
    "page-line": [
      { name: { en: "Treasure Hunter", de: "Schatzsucher" }, img: `${KC_CARDS}/adventures/adventures_treasurehunter.jpg` },
      { name: { en: "Warrior", de: "Krieger" }, img: `${KC_CARDS}/adventures/adventures_warrior.jpg` },
      { name: { en: "Hero", de: "Held" }, img: `${KC_CARDS}/adventures/adventures_hero.jpg` },
      { name: { en: "Champion", de: "Champion" }, img: `${KC_CARDS}/adventures/adventures_champion.jpg` }
    ],
    "peasant-line": [
      { name: { en: "Soldier", de: "Soldat" }, img: `${KC_CARDS}/adventures/adventures_soldier.jpg` },
      { name: { en: "Fugitive", de: "Flüchtling" }, img: `${KC_CARDS}/adventures/adventures_fugitive.jpg` },
      { name: { en: "Disciple", de: "Schüler" }, img: `${KC_CARDS}/adventures/adventures_disciple.jpg` },
      { name: { en: "Teacher", de: "Lehrer" }, img: `${KC_CARDS}/adventures/adventures_teacher.jpg` }
    ],
    "journey-token": [
      { name: { en: "Journey Token", de: "Reise-Marker" }, img: `${KC_CARDS}/adventures/adventures_other_Journey_token.jpg`, isLandscape: true }
    ],
    "minus-card-token": [
      { name: { en: "-1 Card Token", de: "-1-Karte-Marker" }, img: `${KC_CARDS}/adventures/adventures_other_MinusCard_token.jpg`, isLandscape: true }
    ],
    "minus-coin-token": [
      { name: { en: "-$1 Coin Token", de: "-1-Geld-Marker" }, img: `${KC_CARDS}/adventures/adventures_other_MinusCoin_token.jpg`, isLandscape: true }
    ],
    "adventure-plus-tokens": [
      { name: { en: "+1 Card", de: "+1 Karte" }, img: `${KC_CARDS}/adventures/adventures_other_Card_token.jpg`, isLandscape: true },
      { name: { en: "+1 Action", de: "+1 Aktion" }, img: `${KC_CARDS}/adventures/adventures_other_Action_token.jpg`, isLandscape: true },
      { name: { en: "+1 Buy", de: "+1 Kauf" }, img: `${KC_CARDS}/adventures/adventures_other_Buy_token.jpg`, isLandscape: true },
      { name: { en: "+$1", de: "+1 Geld" }, img: `${KC_CARDS}/adventures/adventures_other_PlusCoin_token.jpg`, isLandscape: true }
    ],
    "boons": [
      { name: { en: "Will-o'-Wisp", de: "Irrlicht" }, img: `${KC_CARDS}/nocturne/nocturne_willowisp.jpg` },
      { name: { en: "The Sun's Gift", de: "Gabe der Sonne" }, img: `${KC_CARDS}/nocturne/nocturne_boon_thesunsgift.jpg`, isLandscape: true }
    ],
    "will-o-wisp": [
      { name: { en: "Will-o'-Wisp", de: "Irrlicht" }, img: `${KC_CARDS}/nocturne/nocturne_willowisp.jpg` }
    ],
    "hexes": [
      { name: { en: "Deluded", de: "Verblendet" }, img: `${KC_CARDS}/nocturne/nocturne_deluded.jpg`, isLandscape: true },
      { name: { en: "Envious", de: "Neidisch" }, img: `${KC_CARDS}/nocturne/nocturne_envious.jpg`, isLandscape: true },
      { name: { en: "Miserable", de: "Elend" }, img: `${KC_CARDS}/nocturne/nocturne_miserable.jpg`, isLandscape: true }
    ],
    "heirloom-cemetery": [
      { name: { en: "Haunted Mirror", de: "Verwunschener Spiegel" }, img: `${KC_CARDS}/nocturne/nocturne_hauntedmirror.jpg` }
    ],
    "heirloom-fool": [
      { name: { en: "Lucky Coin", de: "Glücksmünze" }, img: `${KC_CARDS}/nocturne/nocturne_luckycoin.jpg` }
    ],
    "heirloom-pixie": [
      { name: { en: "Goat", de: "Ziege" }, img: `${KC_CARDS}/nocturne/nocturne_goat.jpg` }
    ],
    "heirloom-pooka": [
      { name: { en: "Cursed Gold", de: "Verfluchtes Gold" }, img: `${KC_CARDS}/nocturne/nocturne_cursedgold.jpg` }
    ],
    "heirloom-secretcave": [
      { name: { en: "Magic Lamp", de: "Wunderlampe" }, img: `${KC_CARDS}/nocturne/nocturne_magiclamp.jpg` }
    ],
    "heirloom-shepherd": [
      { name: { en: "Pasture", de: "Weide" }, img: `${KC_CARDS}/nocturne/nocturne_pasture.jpg` }
    ],
    "heirloom-tracker": [
      { name: { en: "Pouch", de: "Beutel" }, img: `${KC_CARDS}/nocturne/nocturne_pouch.jpg` }
    ],
    "wish": [
      { name: { en: "Wish", de: "Wunsch" }, img: `${KC_CARDS}/nocturne/nocturne_wish.jpg` }
    ],
    "bat": [
      { name: { en: "Bat", de: "Fledermaus" }, img: `${KC_CARDS}/nocturne/nocturne_bat.jpg` }
    ],
    "imp": [
      { name: { en: "Imp", de: "Kobold" }, img: `${KC_CARDS}/nocturne/nocturne_imp.jpg` }
    ],
    "ghost": [
      { name: { en: "Ghost", de: "Geist" }, img: `${KC_CARDS}/nocturne/nocturne_ghost.jpg` }
    ],
    "zombies": [
      { name: { en: "Zombie Apprentice", de: "Zombie-Lehrling" }, img: `${KC_CARDS}/nocturne/nocturne_zombieapprentice.jpg` },
      { name: { en: "Zombie Mason", de: "Zombie-Maurer" }, img: `${KC_CARDS}/nocturne/nocturne_zombiemason.jpg` },
      { name: { en: "Zombie Spy", de: "Zombie-Spion" }, img: `${KC_CARDS}/nocturne/nocturne_zombiespy.jpg` }
    ],
    "lost-in-the-woods": [
      { name: { en: "Lost in the Woods", de: "Im Wald verirrt" }, img: `${KC_CARDS}/nocturne/nocturne_lostinthewoods.jpg`, isLandscape: true }
    ],
    "artifact-borderguard": [
      { name: { en: "Horn", de: "Horn" }, img: `${KC_CARDS}/renaissance/renaissance_horn.jpg`, isLandscape: true },
      { name: { en: "Lantern", de: "Laterne" }, img: `${KC_CARDS}/renaissance/renaissance_lantern.jpg`, isLandscape: true }
    ],
    "artifact-flagbearer": [
      { name: { en: "Flag", de: "Flagge" }, img: `${KC_CARDS}/renaissance/renaissance_flag.jpg`, isLandscape: true }
    ],
    "artifact-swashbuckler": [
      { name: { en: "Treasure Chest", de: "Schatztruhe" }, img: `${KC_CARDS}/renaissance/renaissance_treasurechest.jpg`, isLandscape: true }
    ],
    "artifact-treasurer": [
      { name: { en: "Key", de: "Schlüssel" }, img: `${KC_CARDS}/renaissance/renaissance_key.jpg`, isLandscape: true }
    ],
    "horses": [
      { name: { en: "Horse", de: "Pferd" }, img: `${KC_CARDS}/menagerie/menagerie_horse.jpg` }
    ],
    "exile-mat": [
      { name: { en: "Exile Mat", de: "Exil-Tableau" }, img: `${KC_CARDS}/menagerie/menagerie_other_Exile_mat.jpg`, isLandscape: true }
    ],
    "favors": [
      { name: { en: "Favors Mat", de: "Gefallen-Tableau" }, img: `${KC_CARDS}/allies/allies_other_Favors_mat.jpg`, isLandscape: true }
    ]
  };

  function detect(kingdom) {
    const components = [];
    const byId = new Map();

    function addComp(id, category, icon, nameEn, nameDe, descEn, descDe, sourceCard) {
      if (!byId.has(id)) {
        const entry = {
          id,
          category,
          icon,
          iconImg: iconForComponent(id),
          name: { en: nameEn, de: nameDe },
          desc: { en: descEn, de: descDe },
          sources: [],
          cardImages: COMPONENT_CARD_IMAGES[id] || []
        };
        byId.set(id, entry);
        components.push(entry);
      }
      if (sourceCard) {
        const entry = byId.get(id);
        if (!entry.sources.some((s) => s.id === sourceCard.id)) {
          entry.sources.push(sourceCard);
        }
      }
    }

    const allCards = [...(kingdom.cards || [])];
    if (kingdom.bane) allCards.push(kingdom.bane);
    if (kingdom.ferrymanCard) allCards.push(kingdom.ferrymanCard);
    if (kingdom.mouseCard) allCards.push(kingdom.mouseCard);
    if (kingdom.riverboatCard) allCards.push(kingdom.riverboatCard);
    if (kingdom.approachingArmyCard) allCards.push(kingdom.approachingArmyCard);
    const landscapes = kingdom.landscapes || [];
    const everything = [...allCards, ...landscapes];

    // 1. Platinum & Colony
    if (kingdom.usePlatinumColony) {
      addComp("platinum-colony", "supply", "💎", "Platinum & Colony", "Platin & Kolonie", "", "", null);
    }

    // 2. Shelters
    if (kingdom.useShelters) {
      addComp(
        "shelters",
        "supply",
        "🏚️",
        "Shelters (Hovel, Necropolis, Overgrown Estate)",
        "Unterschlüpfe (Hütte, Nekropole, Verfallenes Anwesen)",
        "Replace each player's 3 starting Estates with the 3 Shelters.",
        "Ersetze die 3 Start-Anwesen jedes Spielers durch die 3 Unterschlüpfe.",
        null
      );
    }

    // Scan every card & landscape
    for (const item of everything) {
      const sid = item.shortId;
      const flags = item.flags || {};
      const cost = item.cost || {};
      const types = item.types || [];

      // Potions
      if (cost.potion > 0) {
        addComp("potions", "supply", "🧪", "Potions", "Tränke", "", "", item);
      }

      // Debt tokens
      if (cost.debt > 0 || SETS.debtEffects.has(sid)) {
        addComp("debt-tokens", "tokens", "⬡", "Debt Tokens", "Schuldenmarker", "", "", item);
      }

      // Coffers / Metal Coin Tokens
      if (SETS.coffers.has(sid)) {
        addComp("coffers", "tokens", "🪙", "Coffers Mat & Coin Tokens", "Taler-Tableau & Metallmünzen", "", "", item);
      }

      // Villagers
      if (SETS.villagers.has(sid)) {
        addComp("villagers", "tokens", "👥", "Villagers Mat & Tokens", "Dorfbewohner-Tableau & Marker", "", "", item);
      }

      // VP Tokens
      if (SETS.vpTokens.has(sid) || flags.isGathering) {
        addComp("vp-tokens", "tokens", "🛡️", "Victory Point (VP) Tokens", "Siegespunkt-Marker (SP)", "", "", item);
      }

      // Loot Deck (Plunder)
      if (flags.isLootSupplier || SETS.lootEventsTraits.has(sid)) {
        addComp(
          "loot-deck",
          "piles",
          "💰",
          "Loot Deck (30 Cards)",
          "Kostbarkeiten-Stapel (30 Karten)",
          "Shuffle face down.",
          "Verdeckt mischen.",
          item
        );
      }

      // Seaside mats & tokens
      if (SETS.nativeVillageMat.has(sid)) {
        addComp("native-village-mat", "mats", "🛖", "Native Village Mat", "Eingeborenendorf-Tableau", "", "", item);
      }
      if (SETS.islandMat.has(sid)) {
        addComp("island-mat", "mats", "🏝️", "Island Mat", "Insel-Tableau", "", "", item);
      }
      if (SETS.pirateShipMat.has(sid)) {
        addComp("pirate-ship-mat", "mats", "🏴‍☠️", "Pirate Ship Mat & Coin Tokens", "Piratenschiff-Tableau & Münzen", "", "", item);
      }
      if (SETS.embargoTokens.has(sid)) {
        addComp("embargo-tokens", "tokens", "⛔", "Embargo Tokens", "Embargo-Marker", "", "", item);
      }
      if (SETS.tradeRouteMat.has(sid)) {
        addComp("trade-route-mat", "mats", "🗺️", "Trade Route Mat & Coin Tokens", "Handelsroute-Tableau & Münzen",
          "Put 1 Coin token on each Victory pile.", "Je 1 Münzmarker auf jeden Punktestapel legen.", item);
      }

      // Dark Ages piles
      if (SETS.ruins.has(sid)) {
        addComp("ruins", "supply", "🏚️", "Ruins Pile", "Ruinen-Stapel",
          "Shuffle; use 10 cards per player minus 10 (10 for 2p, 20 for 3p, 30 for 4p).",
          "Mischen; 10 Karten pro Spieler minus 10 verwenden (10 bei 2 Sp., 20 bei 3 Sp., 30 bei 4 Sp.).", item);
      }
      if (SETS.spoils.has(sid)) {
        addComp("spoils", "piles", "💎", "Spoils (15 Cards)", "Beute (15 Karten)", "", "", item);
      }
      if (SETS.madman.has(sid)) {
        addComp("madman", "piles", "🤪", "Madman (10 Cards)", "Verrückter (10 Karten)", "", "", item);
      }
      if (SETS.mercenary.has(sid)) {
        addComp("mercenary", "piles", "⚔️", "Mercenary (10 Cards)", "Söldner (10 Karten)", "", "", item);
      }

      // Cornucopia & Guilds
      if (SETS.prizes.has(sid)) {
        addComp("prizes", "piles", "🏆", "Prizes (5 Cards)", "Preise (5 Karten)", "", "", item);
      }
      if (SETS.rewards.has(sid)) {
        addComp("rewards", "piles", "🎖️", "Rewards (6 Cards)", "Belohnungen (6 Karten)", "", "", item);
      }

      // Adventures
      if (flags.isReserve || types.includes("Reserve")) {
        addComp("tavern-mat", "mats", "🍺", "Tavern Mat", "Wirtshaus-Tableau", "", "", item);
      }
      if (SETS.pageLine.has(sid)) {
        addComp("page-line", "piles", "📜", "Page Upgrade Piles", "Page-Aufwertungsstapel",
          "Treasure Hunter, Warrior, Hero, Champion.", "Schatzsucher, Krieger, Held, Champion.", item);
      }
      if (SETS.peasantLine.has(sid)) {
        addComp("peasant-line", "piles", "🌾", "Peasant Upgrade Piles", "Kleinbauer-Aufwertungsstapel",
          "Soldier, Fugitive, Disciple, Teacher.", "Soldat, Flüchtling, Schüler, Lehrer.", item);
      }
      if (SETS.journeyToken.has(sid)) {
        addComp("journey-token", "tokens", "🧭", "Journey Token", "Reise-Marker",
          "Start face up.", "Startet mit Vorderseite oben.", item);
      }
      if (SETS.minusCardToken.has(sid)) {
        addComp("minus-card-token", "tokens", "➖", "-1 Card Token", "-1-Karte-Marker", "", "", item);
      }
      if (SETS.minusCoinToken.has(sid)) {
        addComp("minus-coin-token", "tokens", "➖", "-$1 Coin Token", "-1-Geld-Marker", "", "", item);
      }
      if (SETS.plusTokens.has(sid)) {
        addComp("adventure-plus-tokens", "tokens", "➕", "Adventures +1 / Estate Tokens", "Abenteuer-Marker (+1 / Anwesen)", "", "", item);
      }

      // Nocturne
      if (flags.isFate || types.includes("Fate")) {
        addComp("boons", "piles", "✨", "Boons Deck (12) & Will-o'-Wisp (12)", "Gaben-Stapel (12) & Irrlicht (12)",
          "Shuffle the 12 Boons face down.", "Die 12 Gaben verdeckt mischen.", item);
      }
      if (flags.isDoom || types.includes("Doom")) {
        addComp("hexes", "piles", "💀", "Hexes Deck (12) & States", "Plagen-Stapel (12) & Zustände",
          "Shuffle the 12 Hexes face down; include Deluded/Envious & Miserable.",
          "Die 12 Plagen verdeckt mischen; Verblendet/Neidisch & Elend bereitlegen.", item);
      }
      if (SETS.heirlooms[sid]) {
        const hl = SETS.heirlooms[sid];
        addComp(
          `heirloom-${sid}`,
          "supply",
          "💍",
          `Heirloom: ${hl.en}`,
          `Erbstück: ${hl.de}`,
          `Replace 1 starting Copper per player with ${hl.en}.`,
          `Ersetze 1 Start-Kupfer pro Spieler durch ${hl.de}.`,
          item
        );
      }
      if (SETS.wish.has(sid)) {
        addComp("wish", "piles", "🌟", "Wish (12 Cards)", "Wunsch (12 Karten)", "", "", item);
      }
      if (SETS.bat.has(sid)) {
        addComp("bat", "piles", "🦇", "Bat (10 Cards)", "Fledermaus (10 Karten)", "", "", item);
      }
      if (SETS.imp.has(sid)) {
        addComp("imp", "piles", "😈", "Imp (13 Cards)", "Kobold (13 Karten)", "", "", item);
      }
      if (SETS.ghost.has(sid)) {
        addComp("ghost", "piles", "👻", "Ghost (6 Cards)", "Geist (6 Karten)", "", "", item);
      }
      if (SETS.willOWisp.has(sid)) {
        addComp("will-o-wisp", "piles", "✨", "Will-o'-Wisp (12 Cards)", "Irrlicht (12 Karten)", "", "", item);
      }
      if (SETS.blackMarket.has(sid)) {
        addComp("black-market-deck", "piles", "🕶️", "Black Market Deck", "Schwarzmarkt-Stapel",
          "Shuffle 15–60 unused Kingdom cards face down.",
          "15–60 ungenutzte Königreichkarten verdeckt mischen.", item);
      }
      if (SETS.zombies.has(sid)) {
        addComp("zombies", "piles", "🧟", "3 Zombie Cards", "3 Zombie-Karten",
          "Start the game with all 3 Zombies in the Trash.",
          "Alle 3 Zombies liegen zu Spielbeginn im Müll.", item);
      }
      if (SETS.lostInTheWoods.has(sid)) {
        addComp("lost-in-the-woods", "mats", "🌲", "Lost in the Woods State", "Zustand: Im Wald verirrt", "", "", item);
      }

      // Renaissance
      if (SETS.artifacts[sid]) {
        const art = SETS.artifacts[sid];
        addComp(`artifact-${sid}`, "piles", "🏺", `Artifact: ${art.en}`, `Artefakt: ${art.de}`, "", "", item);
      }
      if (item.kind === "project") {
        addComp("wooden-cubes", "tokens", "🟦", "Wooden Player Cubes", "Holzwürfel (Projekte)",
          "2 cubes per player.", "2 Holzwürfel pro Spieler.", item);
      }

      // Menagerie
      if (SETS.horses.has(sid)) {
        addComp("horses", "piles", "🐴", "Horses (30 Cards)", "Pferde (30 Karten)", "", "", item);
      }
      if (SETS.exileMat.has(sid)) {
        addComp("exile-mat", "mats", "⛺", "Exile Mat", "Exil-Tableau", "", "", item);
      }

      // Allies
      if (flags.isLiaison || types.includes("Liaison") || item.kind === "ally") {
        addComp("favors", "tokens", "🤝", "Favor Tokens & Mat", "Gefallen-Marker & Tableau",
          "Each player starts with 1 Favor.", "Jeder Spieler startet mit 1 Gefallen.", item);
      }

      // Rising Sun
      if (flags.isOmen || types.includes("Omen") || item.kind === "prophecy") {
        addComp("sun-tokens", "tokens", "☀️", "Sun Tokens (Prophecy)", "Sonnen-Marker (Prophezeiung)",
          "On Prophecy: 5 (2p), 8 (3p), 10 (4p), 12 (5p), 13 (6p).",
          "Auf der Prophezeiung: 5 (2 Sp.), 8 (3 Sp.), 10 (4 Sp.), 12 (5 Sp.), 13 (6 Sp.).", item);
      }
    }

    return components;
  }

  return { detect };
})();
