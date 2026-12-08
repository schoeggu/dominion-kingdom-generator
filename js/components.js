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

  const IMG = "https://raw.githubusercontent.com/blakevanlan/KingdomCreator/master/docs/img/cards";

  // Card artwork for additional components that are physical Dominion cards
  const COMPONENT_CARD_IMAGES = {
    "platinum-colony": [
      { name: { en: "Platinum", de: "Platin" }, img: `${IMG}/prosperity/prosperity_platinum.jpg` },
      { name: { en: "Colony", de: "Kolonie" }, img: `${IMG}/prosperity/prosperity_colony.jpg` }
    ],
    "shelters": [
      { name: { en: "Hovel", de: "Hütte" }, img: `${IMG}/darkages/darkages_hovel.jpg` },
      { name: { en: "Necropolis", de: "Nekropole" }, img: `${IMG}/darkages/darkages_necropolis.jpg` },
      { name: { en: "Overgrown Estate", de: "Verfallenes Anwesen" }, img: `${IMG}/darkages/darkages_overgrownestate.jpg` }
    ],
    "potions": [
      { name: { en: "Potion", de: "Trank" }, img: `${IMG}/alchemy/alchemy_potion.jpg` }
    ],
    "loot-deck": [
      { name: { en: "Jewels", de: "Juwelen" }, img: `${IMG}/plunder/plunder_jewels.jpg` },
      { name: { en: "Amphora", de: "Amphore" }, img: `${IMG}/plunder/plunder_amphora.jpg` },
      { name: { en: "Doubloons", de: "Dublonen" }, img: `${IMG}/plunder/plunder_doubloons.jpg` }
    ],
    "ruins": [
      { name: { en: "Ruined Library", de: "Verfallene Bibliothek" }, img: `${IMG}/darkages/darkages_ruinedlibrary.jpg` },
      { name: { en: "Ruined Market", de: "Verfallener Markt" }, img: `${IMG}/darkages/darkages_ruinedmarket.jpg` },
      { name: { en: "Ruined Village", de: "Verfallenes Dorf" }, img: `${IMG}/darkages/darkages_ruinedvillage.jpg` }
    ],
    "spoils": [
      { name: { en: "Spoils", de: "Beute" }, img: `${IMG}/darkages/darkages_spoils.jpg` }
    ],
    "madman": [
      { name: { en: "Madman", de: "Verrückter" }, img: `${IMG}/darkages/darkages_madman.jpg` }
    ],
    "mercenary": [
      { name: { en: "Mercenary", de: "Söldner" }, img: `${IMG}/darkages/darkages_mercenary.jpg` }
    ],
    "prizes": [
      { name: { en: "Bag of Gold", de: "Sack voller Gold" }, img: `${IMG}/cornucopia/cornucopia_bagofgold.jpg` },
      { name: { en: "Diadem", de: "Diadem" }, img: `${IMG}/cornucopia/cornucopia_diadem.jpg` },
      { name: { en: "Followers", de: "Gefolge" }, img: `${IMG}/cornucopia/cornucopia_followers.jpg` },
      { name: { en: "Princess", de: "Prinzessin" }, img: `${IMG}/cornucopia/cornucopia_princess.jpg` },
      { name: { en: "Trusty Steed", de: "Streitross" }, img: `${IMG}/cornucopia/cornucopia_trustysteed.jpg` }
    ],
    "rewards": [
      { name: { en: "Coronet", de: "Coronet" }, img: `${IMG}/guildscornucopia2add/guildscornucopia2add_coronet.jpg` },
      { name: { en: "Courser", de: "Courser" }, img: `${IMG}/guildscornucopia2add/guildscornucopia2add_courser.jpg` },
      { name: { en: "Demesne", de: "Demesne" }, img: `${IMG}/guildscornucopia2add/guildscornucopia2add_demesne.jpg` },
      { name: { en: "Housecarl", de: "Housecarl" }, img: `${IMG}/guildscornucopia2add/guildscornucopia2add_housecarl.jpg` },
      { name: { en: "Huge Turnip", de: "Huge Turnip" }, img: `${IMG}/guildscornucopia2add/guildscornucopia2add_hugeturnip.jpg` },
      { name: { en: "Renown", de: "Renown" }, img: `${IMG}/guildscornucopia2add/guildscornucopia2add_renown.jpg` }
    ],
    "page-line": [
      { name: { en: "Treasure Hunter", de: "Schatzsucher" }, img: `${IMG}/adventures/adventures_treasurehunter.jpg` },
      { name: { en: "Warrior", de: "Krieger" }, img: `${IMG}/adventures/adventures_warrior.jpg` },
      { name: { en: "Hero", de: "Held" }, img: `${IMG}/adventures/adventures_hero.jpg` },
      { name: { en: "Champion", de: "Champion" }, img: `${IMG}/adventures/adventures_champion.jpg` }
    ],
    "peasant-line": [
      { name: { en: "Soldier", de: "Soldat" }, img: `${IMG}/adventures/adventures_soldier.jpg` },
      { name: { en: "Fugitive", de: "Flüchtling" }, img: `${IMG}/adventures/adventures_fugitive.jpg` },
      { name: { en: "Disciple", de: "Schüler" }, img: `${IMG}/adventures/adventures_disciple.jpg` },
      { name: { en: "Teacher", de: "Lehrer" }, img: `${IMG}/adventures/adventures_teacher.jpg` }
    ],
    "boons": [
      { name: { en: "Will-o'-Wisp", de: "Irrlicht" }, img: `${IMG}/nocturne/nocturne_willowisp.jpg` },
      { name: { en: "The Sun's Gift", de: "Gabe der Sonne" }, img: `${IMG}/nocturne/nocturne_boon_thesunsgift.jpg`, isLandscape: true }
    ],
    "will-o-wisp": [
      { name: { en: "Will-o'-Wisp", de: "Irrlicht" }, img: `${IMG}/nocturne/nocturne_willowisp.jpg` }
    ],
    "hexes": [
      { name: { en: "Deluded", de: "Verblendet" }, img: `${IMG}/nocturne/nocturne_deluded.jpg`, isLandscape: true },
      { name: { en: "Envious", de: "Neidisch" }, img: `${IMG}/nocturne/nocturne_envious.jpg`, isLandscape: true },
      { name: { en: "Miserable", de: "Elend" }, img: `${IMG}/nocturne/nocturne_miserable.jpg`, isLandscape: true }
    ],
    "heirloom-cemetery": [
      { name: { en: "Haunted Mirror", de: "Verwunschener Spiegel" }, img: `${IMG}/nocturne/nocturne_hauntedmirror.jpg` }
    ],
    "heirloom-fool": [
      { name: { en: "Lucky Coin", de: "Glücksmünze" }, img: `${IMG}/nocturne/nocturne_luckycoin.jpg` }
    ],
    "heirloom-pixie": [
      { name: { en: "Goat", de: "Ziege" }, img: `${IMG}/nocturne/nocturne_goat.jpg` }
    ],
    "heirloom-pooka": [
      { name: { en: "Cursed Gold", de: "Verfluchtes Gold" }, img: `${IMG}/nocturne/nocturne_cursedgold.jpg` }
    ],
    "heirloom-secretcave": [
      { name: { en: "Magic Lamp", de: "Wunderlampe" }, img: `${IMG}/nocturne/nocturne_magiclamp.jpg` }
    ],
    "heirloom-shepherd": [
      { name: { en: "Pasture", de: "Weide" }, img: `${IMG}/nocturne/nocturne_pasture.jpg` }
    ],
    "heirloom-tracker": [
      { name: { en: "Pouch", de: "Beutel" }, img: `${IMG}/nocturne/nocturne_pouch.jpg` }
    ],
    "wish": [
      { name: { en: "Wish", de: "Wunsch" }, img: `${IMG}/nocturne/nocturne_wish.jpg` }
    ],
    "bat": [
      { name: { en: "Bat", de: "Fledermaus" }, img: `${IMG}/nocturne/nocturne_bat.jpg` }
    ],
    "imp": [
      { name: { en: "Imp", de: "Kobold" }, img: `${IMG}/nocturne/nocturne_imp.jpg` }
    ],
    "ghost": [
      { name: { en: "Ghost", de: "Geist" }, img: `${IMG}/nocturne/nocturne_ghost.jpg` }
    ],
    "zombies": [
      { name: { en: "Zombie Apprentice", de: "Zombie-Lehrling" }, img: `${IMG}/nocturne/nocturne_zombieapprentice.jpg` },
      { name: { en: "Zombie Mason", de: "Zombie-Maurer" }, img: `${IMG}/nocturne/nocturne_zombiemason.jpg` },
      { name: { en: "Zombie Spy", de: "Zombie-Spion" }, img: `${IMG}/nocturne/nocturne_zombiespy.jpg` }
    ],
    "lost-in-the-woods": [
      { name: { en: "Lost in the Woods", de: "Im Wald verirrt" }, img: `${IMG}/nocturne/nocturne_lostinthewoods.jpg`, isLandscape: true }
    ],
    "artifact-borderguard": [
      { name: { en: "Horn", de: "Horn" }, img: `${IMG}/renaissance/renaissance_horn.jpg`, isLandscape: true },
      { name: { en: "Lantern", de: "Laterne" }, img: `${IMG}/renaissance/renaissance_lantern.jpg`, isLandscape: true }
    ],
    "artifact-flagbearer": [
      { name: { en: "Flag", de: "Flagge" }, img: `${IMG}/renaissance/renaissance_flag.jpg`, isLandscape: true }
    ],
    "artifact-swashbuckler": [
      { name: { en: "Treasure Chest", de: "Schatztruhe" }, img: `${IMG}/renaissance/renaissance_treasurechest.jpg`, isLandscape: true }
    ],
    "artifact-treasurer": [
      { name: { en: "Key", de: "Schlüssel" }, img: `${IMG}/renaissance/renaissance_key.jpg`, isLandscape: true }
    ],
    "horses": [
      { name: { en: "Horse", de: "Pferd" }, img: `${IMG}/menagerie/menagerie_horse.jpg` }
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
      addComp(
        "platinum-colony",
        "supply",
        "💎",
        "Platinum & Colony",
        "Platin & Kolonie",
        "Add the Platinum Treasure pile and Colony Victory pile to the Basic Supply.",
        "Lege Platin (Geld) und Kolonie (Punkte) zusätzlich in den Basisvorrat.",
        null
      );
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
        addComp(
          "potions",
          "supply",
          "🧪",
          "Potions",
          "Tränke",
          "Add the Potion Treasure pile to the Basic Supply.",
          "Lege den Trank-Stapel zusätzlich in den Basisvorrat.",
          item
        );
      }

      // Debt tokens
      if (cost.debt > 0 || SETS.debtEffects.has(sid)) {
        addComp(
          "debt-tokens",
          "tokens",
          "⬡",
          "Debt Tokens",
          "Schuldenmarker",
          "Keep Debt tokens in the center of the table.",
          "Lege die Schuldenmarker bereit.",
          item
        );
      }

      // Coffers / Metal Coin Tokens
      if (SETS.coffers.has(sid)) {
        addComp(
          "coffers",
          "tokens",
          "🪙",
          "Coffers Mat & Metal Coin Tokens",
          "Taler-Tableau & Metallmünzen",
          "Give each player a Coffers mat and place Metal Coin tokens in the center.",
          "Jeder Spieler erhält ein Taler-Tableau; lege die Metallmünzen bereit.",
          item
        );
      }

      // Villagers
      if (SETS.villagers.has(sid)) {
        addComp(
          "villagers",
          "tokens",
          "👥",
          "Villagers Mat & Tokens",
          "Dorfbewohner-Tableau & Marker",
          "Use the Villagers side of the player mat and Metal Coin tokens.",
          "Verwende das Dorfbewohner-Tableau und die Metallmünzen.",
          item
        );
      }

      // VP Tokens
      if (SETS.vpTokens.has(sid) || flags.isGathering) {
        addComp(
          "vp-tokens",
          "tokens",
          "🛡️",
          "Victory Point (VP) Tokens",
          "Siegespunkt-Marker (SP)",
          "Place metal Victory Point tokens in the center of the table.",
          "Lege die Siegespunkt-Marker aus Metall bereit.",
          item
        );
      }

      // Loot Deck (Plunder)
      if (flags.isLootSupplier || SETS.lootEventsTraits.has(sid)) {
        addComp(
          "loot-deck",
          "piles",
          "💰",
          "Loot Deck (Plunder)",
          "Kostbarkeiten-Stapel (Plünderer)",
          "Shuffle the 30-card Loot deck and place it face down.",
          "Mische den 30-Karten-Kostbarkeiten-Stapel und lege ihn verdeckt bereit.",
          item
        );
      }

      // Seaside mats & tokens
      if (SETS.nativeVillageMat.has(sid)) {
        addComp("native-village-mat", "mats", "🛖", "Native Village Mat", "Eingeborenendorf-Tableau",
          "Give each player a Native Village mat.", "Jeder Spieler erhält ein Eingeborenendorf-Tableau.", item);
      }
      if (SETS.islandMat.has(sid)) {
        addComp("island-mat", "mats", "🏝️", "Island Mat", "Insel-Tableau",
          "Give each player an Island mat.", "Jeder Spieler erhält ein Insel-Tableau.", item);
      }
      if (SETS.pirateShipMat.has(sid)) {
        addComp("pirate-ship-mat", "mats", "🏴‍☠️", "Pirate Ship Mat & Coin Tokens", "Piratenschiff-Tableau & Münzen",
          "Give each player a Pirate Ship mat and coin tokens.", "Jeder Spieler erhält ein Piratenschiff-Tableau samt Münzmarkern.", item);
      }
      if (SETS.embargoTokens.has(sid)) {
        addComp("embargo-tokens", "tokens", "⛔", "Embargo Tokens", "Embargo-Marker",
          "Place Embargo tokens in the center of the table.", "Lege die Embargo-Marker bereit.", item);
      }
      if (SETS.tradeRouteMat.has(sid)) {
        addComp("trade-route-mat", "mats", "🗺️", "Trade Route Mat & Coin Tokens", "Handelsroute-Tableau & Münzen",
          "Place the Trade Route mat and 1 coin token on each Victory pile.", "Lege das Handelsroute-Tableau und je 1 Münzmarker auf jeden Punktestapel.", item);
      }

      // Dark Ages piles
      if (SETS.ruins.has(sid)) {
        addComp("ruins", "supply", "🏚️", "Ruins Pile", "Ruinen-Stapel",
          "Shuffle the Ruins deck and put 10 cards per player (minus 10) into the Supply.",
          "Mische die Ruinen und lege 10 Karten pro Spieler (abzüglich 10) in den Vorrat.", item);
      }
      if (SETS.spoils.has(sid)) {
        addComp("spoils", "piles", "💎", "Spoils Pile", "Beute-Stapel",
          "Place the 15 Spoils cards next to the Supply.", "Lege die 15 Beute-Karten neben den Vorrat.", item);
      }
      if (SETS.madman.has(sid)) {
        addComp("madman", "piles", "🤪", "Madman Pile", "Verrückter-Stapel",
          "Place the 10 Madman cards next to the Supply.", "Lege die 10 Verrückter-Karten neben den Vorrat.", item);
      }
      if (SETS.mercenary.has(sid)) {
        addComp("mercenary", "piles", "⚔️", "Mercenary Pile", "Söldner-Stapel",
          "Place the 10 Mercenary cards next to the Supply.", "Lege die 10 Söldner-Karten neben den Vorrat.", item);
      }

      // Cornucopia & Guilds
      if (SETS.prizes.has(sid)) {
        addComp("prizes", "piles", "🏆", "Prizes (5 Cards)", "Preise (5 Karten)",
          "Place the 5 unique Prize cards face up next to the Supply.", "Lege die 5 einzigartigen Preiskarten offen neben den Vorrat.", item);
      }
      if (SETS.rewards.has(sid)) {
        addComp("rewards", "piles", "🎖️", "Rewards (6 Cards)", "Belohnungen (6 Karten)",
          "Place the 6 Reward cards face up next to the Supply.", "Lege die 6 Belohnungskarten offen neben den Vorrat.", item);
      }

      // Adventures
      if (flags.isReserve || types.includes("Reserve")) {
        addComp("tavern-mat", "mats", "🍺", "Tavern Mat", "Wirtshaus-Tableau",
          "Give each player a Tavern mat for Reserve cards.", "Jeder Spieler erhält ein Wirtshaus-Tableau für Reserve-Karten.", item);
      }
      if (SETS.pageLine.has(sid)) {
        addComp("page-line", "piles", "📜", "Page Upgrade Piles", "Page-Aufwertungsstapel",
          "Set out Treasure Hunter, Warrior, Hero, and Champion piles.", "Lege Schatzsucher, Krieger, Held und Champion bereit.", item);
      }
      if (SETS.peasantLine.has(sid)) {
        addComp("peasant-line", "piles", "🌾", "Peasant Upgrade Piles", "Kleinbauer-Aufwertungsstapel",
          "Set out Soldier, Fugitive, Disciple, and Teacher piles.", "Lege Soldat, Flüchtling, Schüler und Lehrer bereit.", item);
      }
      if (SETS.journeyToken.has(sid)) {
        addComp("journey-token", "tokens", "🧭", "Journey Token", "Reise-Marker",
          "Give each player a double-sided Journey token (face up).", "Jeder Spieler erhält einen Reise-Marker (Vorderseite oben).", item);
      }
      if (SETS.minusCardToken.has(sid)) {
        addComp("minus-card-token", "tokens", "➖", "-1 Card Token", "-1-Karte-Marker",
          "Give each player a -1 Card token.", "Jeder Spieler erhält einen -1-Karte-Marker.", item);
      }
      if (SETS.minusCoinToken.has(sid)) {
        addComp("minus-coin-token", "tokens", "➖", "-$1 Coin Token", "-1-Geld-Marker",
          "Give each player a -$1 token.", "Jeder Spieler erhält einen -1-Geld-Marker.", item);
      }
      if (SETS.plusTokens.has(sid)) {
        addComp("adventure-plus-tokens", "tokens", "➕", "Adventures +1 / Estate Tokens", "Abenteuer-Marker (+1 / Anwesen)",
          "Give each player the relevant Adventures tokens (+1 Card, +1 Action, +1 Buy, +$1, -2 Cost, or Estate).",
          "Lege die entsprechenden Abenteuer-Marker bereit (+1 Karte, +1 Aktion, +1 Kauf, +1 Geld, -2 Kosten bzw. Anwesen).", item);
      }

      // Nocturne
      if (flags.isFate || types.includes("Fate")) {
        addComp("boons", "piles", "✨", "Boons Deck & Will-o'-Wisp", "Gaben-Stapel & Irrlicht",
          "Shuffle the 12 Boons and place the Will-o'-Wisp pile next to the Supply.",
          "Mische die 12 Gaben und lege den Irrlicht-Stapel bereit.", item);
      }
      if (flags.isDoom || types.includes("Doom")) {
        addComp("hexes", "piles", "💀", "Hexes Deck & States (Deluded / Envious / Miserable)", "Plagen-Stapel & Zustände",
          "Shuffle the 12 Hexes and set out Deluded/Envious and Miserable/Twice Miserable States.",
          "Mische die 12 Plagen und lege die Zustände (Verblendet/Neidisch, Elend) bereit.", item);
      }
      if (SETS.heirlooms[sid]) {
        const hl = SETS.heirlooms[sid];
        addComp(
          `heirloom-${sid}`,
          "supply",
          "💍",
          `Heirloom: ${hl.en}`,
          `Erbstück: ${hl.de}`,
          `Replace 1 starting Copper for each player with ${hl.en}.`,
          `Ersetze 1 Start-Kupfer jedes Spielers durch ${hl.de}.`,
          item
        );
      }
      if (SETS.wish.has(sid)) {
        addComp("wish", "piles", "🌟", "Wish Pile", "Wunsch-Stapel",
          "Place the 12 Wish cards next to the Supply.", "Lege die 12 Wunsch-Karten neben den Vorrat.", item);
      }
      if (SETS.bat.has(sid)) {
        addComp("bat", "piles", "🦇", "Bat Pile", "Fledermaus-Stapel",
          "Place the 10 Bat cards next to the Supply.", "Lege die 10 Fledermaus-Karten neben den Vorrat.", item);
      }
      if (SETS.imp.has(sid)) {
        addComp("imp", "piles", "😈", "Imp Pile", "Kobold-Stapel",
          "Place the 13 Imp cards next to the Supply.", "Lege die 13 Kobold-Karten neben den Vorrat.", item);
      }
      if (SETS.ghost.has(sid)) {
        addComp("ghost", "piles", "👻", "Ghost Pile", "Geist-Stapel",
          "Place the 6 Ghost cards next to the Supply.", "Lege die 6 Geist-Karten neben den Vorrat.", item);
      }
      if (SETS.willOWisp.has(sid)) {
        addComp("will-o-wisp", "piles", "✨", "Will-o'-Wisp Pile", "Irrlicht-Stapel",
          "Place the 12 Will-o'-Wisp cards next to the Supply.", "Lege die 12 Irrlicht-Karten neben den Vorrat.", item);
      }
      if (SETS.blackMarket.has(sid)) {
        addComp("black-market-deck", "piles", "🕶️", "Black Market Deck", "Schwarzmarkt-Stapel",
          "Shuffle at least 15 (up to 60) unused Kingdom cards face down as the Black Market deck.",
          "Mische mindestens 15 (bis zu 60) ungenutzte Königreichkarten verdeckt als Schwarzmarkt-Stapel.", item);
      }
      if (SETS.zombies.has(sid)) {
        addComp("zombies", "piles", "🧟", "3 Zombie Cards (in Trash)", "3 Zombie-Karten (im Müll)",
          "Start the game with Zombie Apprentice, Zombie Mason, and Zombie Spy in the Trash.",
          "Lege Zombie-Lehrling, Zombie-Maurer und Zombie-Spion zu Spielbeginn auf den Müll.", item);
      }
      if (SETS.lostInTheWoods.has(sid)) {
        addComp("lost-in-the-woods", "mats", "🌲", "Lost in the Woods State", "Zustand: Im Wald verirrt",
          "Set out the Lost in the Woods State card.", "Lege die Zustandskarte „Im Wald verirrt“ bereit.", item);
      }

      // Renaissance
      if (SETS.artifacts[sid]) {
        const art = SETS.artifacts[sid];
        addComp(
          `artifact-${sid}`,
          "piles",
          "🏺",
          `Artifact: ${art.en}`,
          `Artefakt: ${art.de}`,
          `Place the ${art.en} Artifact card(s) in the center.`,
          `Lege das Artefakt ${art.de} in die Tischmitte.`,
          item
        );
      }
      if (item.kind === "project") {
        addComp("wooden-cubes", "tokens", "🟦", "Wooden Player Cubes (Projects)", "Holzwürfel (Projekte)",
          "Give each player 2 wooden cubes in their color for Projects.",
          "Jeder Spieler erhält 2 Holzwürfel seiner Farbe für Projekte.", item);
      }

      // Menagerie
      if (SETS.horses.has(sid)) {
        addComp("horses", "piles", "🐴", "Horses Pile", "Pferde-Stapel",
          "Place the 30 Horse cards next to the Supply.", "Lege die 30 Pferde-Karten neben den Vorrat.", item);
      }
      if (SETS.exileMat.has(sid)) {
        addComp("exile-mat", "mats", "⛺", "Exile Mat", "Exil-Tableau",
          "Give each player an Exile mat.", "Jeder Spieler erhält ein Exil-Tableau.", item);
      }

      // Allies
      if (flags.isLiaison || types.includes("Liaison") || item.kind === "ally") {
        addComp("favors", "tokens", "🤝", "Favor Tokens & Mat", "Gefallen-Marker & Tableau",
          "Give each player a Favor mat and start with 1 Favor token.",
          "Jeder Spieler erhält ein Gefallen-Tableau und startet mit 1 Gefallen-Marker.", item);
      }

      // Rising Sun
      if (flags.isOmen || types.includes("Omen") || item.kind === "prophecy") {
        addComp("sun-tokens", "tokens", "☀️", "Sun Tokens (Prophecy)", "Sonnen-Marker (Prophezeiung)",
          "Place Sun tokens on the Prophecy (5 for 2p, 8 for 3p, 10 for 4p, 12 for 5p, 13 for 6p).",
          "Lege Sonnen-Marker auf die Prophezeiung (5 bei 2 Sp., 8 bei 3 Sp., 10 bei 4 Sp.).", item);
      }
    }

    return components;
  }

  return { detect };
})();
