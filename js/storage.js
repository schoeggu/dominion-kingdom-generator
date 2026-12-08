/**
 * Persistence layer (localStorage) for user preferences (language, owned expansions/editions,
 * generator options) plus prepared slots for future History & Favorites features.
 */
window.DOMINION_STORAGE = (function () {
  const KEYS = {
    settings: "dominion_gen_settings_v1",
    history: "dominion_gen_history_v1",
    favorites: "dominion_gen_favorites_v1"
  };

  function allPromoShortIds() {
    const promos = window.DOMINION_DATA.sets.promos;
    if (!promos) return [];
    return [
      ...(promos.cards || []).map((c) => c.shortId),
      ...(promos.landscapes || []).map((l) => l.shortId)
    ];
  }

  function defaultSettings() {
    const selection = {};
    for (const g of window.DOMINION_DATA.groups) {
      selection[g.id] = {
        enabled: g.id === "base" || g.id === "intrigue" || g.id === "seaside" || g.id === "prosperity",
        edition: g.editions["2E"] ? "2E" : "1E"
      };
    }
    return {
      lang: "en",
      selection,
      enabledPromos: allPromoShortIds(),
      options: {
        landscapes: "random",
        platinum: "official",
        shelters: "official",
        sortBy: "cost",
        cardDisplay: "full"
      },
      constraints: {
        forcedCards: [],
        forcedLandscapes: [],
        forcedComponents: [],
        vetoedItems: []
      }
    };
  }

  function loadSettings() {
    const defaults = defaultSettings();
    try {
      const raw = localStorage.getItem(KEYS.settings);
      if (!raw) return defaults;
      const saved = JSON.parse(raw);
      const sc = saved.constraints || {};

      // Deep-merge selection per expansion group so saved enabled/edition choices are always preserved
      const selection = {};
      const savedSel = saved.selection && typeof saved.selection === "object" ? saved.selection : {};
      for (const g of window.DOMINION_DATA.groups) {
        const def = defaults.selection[g.id];
        const entry = savedSel[g.id];
        if (entry && typeof entry === "object") {
          const validEditions = g.editions["2E"] ? ["1E", "2E", "both"] : ["1E"];
          const edition = validEditions.includes(entry.edition) ? entry.edition : def.edition;
          selection[g.id] = {
            enabled: typeof entry.enabled === "boolean" ? entry.enabled : def.enabled,
            edition
          };
        } else {
          selection[g.id] = { ...def };
        }
      }

      const validPromoSet = new Set(allPromoShortIds());
      const enabledPromos = Array.isArray(saved.enabledPromos)
        ? saved.enabledPromos.filter((id) => validPromoSet.has(id))
        : defaults.enabledPromos;

      const validDisplays = ["full", "art", "art-text", "text", "title"];
      const savedOpts = saved.options && typeof saved.options === "object" ? saved.options : {};
      let cardDisplay = defaults.options.cardDisplay;
      if (validDisplays.includes(savedOpts.cardDisplay)) {
        cardDisplay = savedOpts.cardDisplay;
      } else if (savedOpts.imageMode) {
        // Migrate legacy imageMode + showCardText
        if (savedOpts.imageMode === "art") {
          cardDisplay = savedOpts.showCardText ? "art-text" : "art";
        } else if (savedOpts.imageMode === "none") {
          cardDisplay = savedOpts.showCardText === false ? "title" : "text";
        } else {
          cardDisplay = "full";
        }
      }

      return {
        lang: saved.lang === "de" ? "de" : "en",
        selection,
        enabledPromos,
        options: {
          landscapes: savedOpts.landscapes || defaults.options.landscapes,
          platinum: savedOpts.platinum || defaults.options.platinum,
          shelters: savedOpts.shelters || defaults.options.shelters,
          sortBy: savedOpts.sortBy || defaults.options.sortBy,
          cardDisplay
        },
        constraints: {
          forcedCards: Array.isArray(sc.forcedCards) ? sc.forcedCards : [],
          forcedLandscapes: Array.isArray(sc.forcedLandscapes) ? sc.forcedLandscapes : [],
          forcedComponents: Array.isArray(sc.forcedComponents) ? sc.forcedComponents : [],
          vetoedItems: Array.isArray(sc.vetoedItems) ? sc.vetoedItems : []
        }
      };
    } catch {
      return defaults;
    }
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  // Prepared for upcoming History & Favorites features
  function loadList(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveList(key, items) {
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // Ignore
    }
  }

  const MAX_HISTORY = 50;

  function buildGlobalLookup() {
    const cards = new Map();
    const landscapes = new Map();
    const boons = new Map();
    for (const setObj of Object.values(window.DOMINION_DATA.sets || {})) {
      for (const c of setObj.cards || []) cards.set(c.shortId, c);
      for (const l of setObj.landscapes || []) landscapes.set(l.shortId, l);
      for (const b of setObj.boons || []) boons.set(b.shortId, b);
    }
    return { cards, landscapes, boons };
  }

  function serializeKingdom(kingdom) {
    const id = kingdom.historyId || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const expansions = Array.from(new Set((kingdom.cards || []).map((c) => c.groupId).filter(Boolean)));
    return {
      id,
      createdAt: kingdom.createdAt || new Date().toISOString(),
      favorite: Boolean(kingdom.favorite),
      cards: (kingdom.cards || []).map((c) => c.shortId),
      landscapes: (kingdom.landscapes || []).map((l) => ({
        s: l.shortId,
        t: l.traitTarget ? l.traitTarget.shortId : undefined,
        o: l.obeliskTarget ? l.obeliskTarget.shortId : undefined
      })),
      bane: kingdom.bane ? kingdom.bane.shortId : null,
      ferryman: kingdom.ferrymanCard ? kingdom.ferrymanCard.shortId : null,
      mouse: kingdom.mouseCard ? kingdom.mouseCard.shortId : null,
      riverboat: kingdom.riverboatCard ? kingdom.riverboatCard.shortId : null,
      army: kingdom.approachingArmyCard ? kingdom.approachingArmyCard.shortId : null,
      boons: (kingdom.druidBoons || []).map((b) => b.shortId),
      plat: Boolean(kingdom.usePlatinumColony),
      shel: Boolean(kingdom.useShelters),
      expansions
    };
  }

  function deserializeKingdom(entry) {
    if (!entry || !Array.isArray(entry.cards)) return null;
    const { cards: cardMap, landscapes: lsMap, boons: boonMap } = buildGlobalLookup();
    const cards = entry.cards.map((sid) => cardMap.get(sid)).filter(Boolean);
    if (!cards.length) return null;

    const landscapes = (entry.landscapes || [])
      .map((l) => {
        const sid = typeof l === "string" ? l : l.s;
        const base = lsMap.get(sid);
        if (!base) return null;
        const copy = { ...base };
        if (typeof l === "object" && l.t && cardMap.has(l.t)) copy.traitTarget = cardMap.get(l.t);
        if (typeof l === "object" && l.o && cardMap.has(l.o)) copy.obeliskTarget = cardMap.get(l.o);
        return copy;
      })
      .filter(Boolean);

    const kingdom = {
      historyId: entry.id,
      favorite: Boolean(entry.favorite),
      createdAt: entry.createdAt || new Date().toISOString(),
      cards,
      landscapes,
      bane: entry.bane ? cardMap.get(entry.bane) || null : null,
      ferrymanCard: entry.ferryman ? cardMap.get(entry.ferryman) || null : null,
      mouseCard: entry.mouse ? cardMap.get(entry.mouse) || null : null,
      riverboatCard: entry.riverboat ? cardMap.get(entry.riverboat) || null : null,
      approachingArmyCard: entry.army ? cardMap.get(entry.army) || null : null,
      druidBoons: (entry.boons || []).map((sid) => boonMap.get(sid)).filter(Boolean),
      usePlatinumColony: Boolean(entry.plat),
      useShelters: Boolean(entry.shel)
    };

    if (window.DOMINION_COMPONENTS) {
      kingdom.components = window.DOMINION_COMPONENTS.detect(kingdom);
    }
    return kingdom;
  }

  function addHistoryEntry(kingdom) {
    const entry = serializeKingdom(kingdom);
    const list = loadList(KEYS.history);
    const next = [entry, ...list.filter((e) => e.id !== entry.id)];
    // Keep all favorites plus up to MAX_HISTORY total entries
    const favs = next.filter((e) => e.favorite);
    const nonFavs = next.filter((e) => !e.favorite).slice(0, Math.max(0, MAX_HISTORY - favs.length));
    const trimmed = [...next].filter((e) => favs.includes(e) || nonFavs.includes(e));
    saveList(KEYS.history, trimmed);
    return entry;
  }

  function toggleHistoryFavorite(id) {
    const list = loadList(KEYS.history).map((e) => (e.id === id ? { ...e, favorite: !e.favorite } : e));
    saveList(KEYS.history, list);
    return list;
  }

  function deleteHistoryEntry(id) {
    const list = loadList(KEYS.history).filter((e) => e.id !== id);
    saveList(KEYS.history, list);
    return list;
  }

  function clearHistory(keepFavorites = true) {
    const list = keepFavorites ? loadList(KEYS.history).filter((e) => e.favorite) : [];
    saveList(KEYS.history, list);
    return list;
  }

  function encodeKingdomHash(kingdom) {
    const s = serializeKingdom(kingdom);
    const params = new URLSearchParams();
    params.set("c", s.cards.join(","));
    if (s.landscapes.length) {
      params.set(
        "l",
        s.landscapes.map((x) => `${x.s}${x.t ? `:${x.t}` : ""}${x.o ? `@${x.o}` : ""}`).join(",")
      );
    }
    if (s.bane) params.set("b", s.bane);
    if (s.ferryman) params.set("f", s.ferryman);
    if (s.mouse) params.set("m", s.mouse);
    if (s.riverboat) params.set("r", s.riverboat);
    if (s.army) params.set("a", s.army);
    if (s.boons.length) params.set("bo", s.boons.join(","));
    if (s.plat) params.set("p", "1");
    if (s.shel) params.set("s", "1");
    return `#k=${params.toString()}`;
  }

  function decodeKingdomHash(hash) {
    if (!hash || !hash.startsWith("#k=")) return null;
    try {
      const params = new URLSearchParams(hash.slice(3));
      const cRaw = params.get("c");
      if (!cRaw) return null;
      const lRaw = params.get("l") || "";
      const landscapes = lRaw
        ? lRaw.split(",").filter(Boolean).map((tok) => {
            const [beforeAt, o] = tok.split("@");
            const [s, t] = beforeAt.split(":");
            return { s, t: t || undefined, o: o || undefined };
          })
        : [];
      const boRaw = params.get("bo") || "";
      return deserializeKingdom({
        id: "shared",
        createdAt: new Date().toISOString(),
        favorite: false,
        cards: cRaw.split(",").filter(Boolean),
        landscapes,
        bane: params.get("b") || null,
        ferryman: params.get("f") || null,
        mouse: params.get("m") || null,
        riverboat: params.get("r") || null,
        army: params.get("a") || null,
        boons: boRaw ? boRaw.split(",").filter(Boolean) : [],
        plat: params.get("p") === "1",
        shel: params.get("s") === "1"
      });
    } catch {
      return null;
    }
  }

  return {
    loadSettings,
    saveSettings,
    loadHistory: () => loadList(KEYS.history),
    saveHistory: (items) => saveList(KEYS.history, items),
    addHistoryEntry,
    toggleHistoryFavorite,
    deleteHistoryEntry,
    clearHistory,
    serializeKingdom,
    deserializeKingdom,
    encodeKingdomHash,
    decodeKingdomHash,
    loadFavorites: () => loadList(KEYS.favorites),
    saveFavorites: (items) => saveList(KEYS.favorites, items)
  };
})();
