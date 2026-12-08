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
        imageMode: "full",
        showCardText: false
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
      return {
        lang: saved.lang === "de" ? "de" : "en",
        selection: { ...defaults.selection, ...(saved.selection || {}) },
        enabledPromos: Array.isArray(saved.enabledPromos) ? saved.enabledPromos : defaults.enabledPromos,
        options: { ...defaults.options, ...(saved.options || {}) },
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

  return {
    loadSettings,
    saveSettings,
    loadHistory: () => loadList(KEYS.history),
    saveHistory: (items) => saveList(KEYS.history, items),
    loadFavorites: () => loadList(KEYS.favorites),
    saveFavorites: (items) => saveList(KEYS.favorites, items)
  };
})();
