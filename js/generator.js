/**
 * Kingdom randomization engine for Dominion.
 * Supports 1E / 2E / Both edition selection, card locking, single-card rerolling,
 * Landscapes (Events, Landmarks, Projects, Ways, Traits), and automatic special
 * setup cards (Young Witch Bane, Ferryman pile, Allies for Liaisons, Prophecies
 * for Omens, Druid Boons, Platinum/Colony, Shelters).
 */
window.DOMINION_GENERATOR = (function () {
  function randInt(max) {
    return Math.floor(Math.random() * max);
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /**
   * Build the active pool of Supply cards and Landscape cards from the user's
   * expansion selection: { [groupId]: { enabled: bool, edition: "1E" | "2E" | "both" } }
   * and optional enabledPromos array of promo shortIds.
   */
  function buildPool(selection, enabledPromos) {
    const data = window.DOMINION_DATA;
    const cardMap = new Map(); // shortId -> card (deduplicated, preferring 2E)
    const landscapeMap = new Map(); // id -> landscape
    const activeSetIds = [];
    const promoFilter = Array.isArray(enabledPromos) ? new Set(enabledPromos) : null;

    for (const group of data.groups) {
      const sel = selection[group.id];
      if (!sel || !sel.enabled) continue;

      const editions = group.editions;
      const setIdsToLoad = [];
      if (editions["2E"]) {
        if (sel.edition === "1E") {
          setIdsToLoad.push(editions["1E"]);
        } else if (sel.edition === "both") {
          // Load 1E first, then 2E so 2E overwrites shared cards with updated art
          setIdsToLoad.push(editions["1E"], editions["2E"]);
        } else {
          setIdsToLoad.push(editions["2E"]);
        }
      } else {
        setIdsToLoad.push(editions["1E"]);
      }

      for (const sid of setIdsToLoad) {
        const setObj = data.sets[sid];
        if (!setObj) continue;
        activeSetIds.push(sid);
        for (const card of setObj.cards) {
          if (sid === "promos" && promoFilter && !promoFilter.has(card.shortId)) continue;
          cardMap.set(card.shortId, card);
        }
        for (const ls of setObj.landscapes || []) {
          if (sid === "promos" && promoFilter && !promoFilter.has(ls.shortId)) continue;
          landscapeMap.set(ls.id, ls);
        }
      }
    }

    return {
      cards: Array.from(cardMap.values()),
      landscapes: Array.from(landscapeMap.values()),
      activeSetIds
    };
  }

  function decideProportional(rule, cards, targetGroupId) {
    if (rule === "always") return true;
    if (rule === "never") return false;
    // Official Dominion rule: pick a random card from the 10-card kingdom;
    // if it belongs to Prosperity (or Dark Ages), include Platinum/Colony (or Shelters).
    if (!cards.length) return false;
    const picked = cards[randInt(cards.length)];
    return picked.groupId === targetGroupId;
  }

  function generate(selection, options, lockedCards, enabledPromos) {
    const pool = buildPool(selection, enabledPromos);
    if (pool.cards.length < 10) {
      return { error: "errorNotEnoughCards", poolSize: pool.cards.length };
    }

    // Keep locked cards that still exist in the current pool
    const poolByShortId = new Map(pool.cards.map((c) => [c.shortId, c]));
    const kept = [];
    const usedShortIds = new Set();
    for (const lc of lockedCards || []) {
      if (poolByShortId.has(lc.shortId) && !usedShortIds.has(lc.shortId) && kept.length < 10) {
        kept.push(poolByShortId.get(lc.shortId));
        usedShortIds.add(lc.shortId);
      }
    }

    const remainingPool = shuffle(pool.cards.filter((c) => !usedShortIds.has(c.shortId)));
    const needed = 10 - kept.length;
    const chosen = [...kept, ...remainingPool.slice(0, needed)];
    const leftover = remainingPool.slice(needed);

    // Special setup cards
    let bane = null;
    if (chosen.some((c) => c.shortId === "youngwitch")) {
      const baneCandidates = leftover.filter(
        (c) => c.cost.potion === 0 && c.cost.debt === 0 && (c.cost.coins === 2 || c.cost.coins === 3)
      );
      if (baneCandidates.length > 0) {
        bane = baneCandidates[0];
      }
    }

    let ferrymanCard = null;
    if (chosen.some((c) => c.shortId === "ferryman")) {
      const ferryCandidates = leftover.filter(
        (c) =>
          (!bane || c.shortId !== bane.shortId) &&
          c.cost.potion === 0 &&
          c.cost.debt === 0 &&
          (c.cost.coins === 3 || c.cost.coins === 4)
      );
      if (ferryCandidates.length > 0) {
        ferrymanCard = ferryCandidates[0];
      }
    }

    // Druid Boons (3 random Boons from Nocturne)
    let druidBoons = [];
    if (chosen.some((c) => c.shortId === "druid")) {
      const nocturne = window.DOMINION_DATA.sets.nocturne;
      if (nocturne && nocturne.boons) {
        druidBoons = shuffle(nocturne.boons).slice(0, 3);
      }
    }

    // Landscapes (Events, Landmarks, Projects, Ways, Traits)
    // Allies and Prophecies are triggered ONLY by Liaisons / Omens respectively
    const generalLandscapes = pool.landscapes.filter(
      (ls) => ls.kind !== "ally" && ls.kind !== "prophecy"
    );
    let desiredLandscapes = 0;
    if (options.landscapes === "random") {
      desiredLandscapes = generalLandscapes.length > 0 ? randInt(3) : 0;
    } else {
      desiredLandscapes = parseInt(options.landscapes, 10) || 0;
    }

    const pickedLandscapes = [];
    const shuffledLs = shuffle(generalLandscapes);
    let hasWay = false;
    for (const ls of shuffledLs) {
      if (pickedLandscapes.length >= desiredLandscapes) break;
      // Official rule: at most 1 Way per game
      if (ls.kind === "way" && hasWay) continue;
      if (ls.kind === "way") hasWay = true;

      // If Trait, assign it to a random Action or Treasure card in the kingdom
      if (ls.kind === "trait") {
        const eligibleTargets = chosen.filter(
          (c) => c.types.includes("Action") || c.types.includes("Treasure")
        );
        const target = eligibleTargets.length ? eligibleTargets[randInt(eligibleTargets.length)] : null;
        pickedLandscapes.push({ ...ls, traitTarget: target });
      } else {
        pickedLandscapes.push(ls);
      }
    }

    // Auto-add 1 Ally if any Liaison card is in the kingdom
    const hasLiaison = chosen.some((c) => c.flags.isLiaison || c.types.includes("Liaison"));
    if (hasLiaison) {
      const allies = window.DOMINION_DATA.sets.allies?.landscapes.filter((l) => l.kind === "ally") || [];
      if (allies.length) {
        pickedLandscapes.push(allies[randInt(allies.length)]);
      }
    }

    // Auto-add 1 Prophecy if any Omen card is in the kingdom
    const hasOmen = chosen.some((c) => c.flags.isOmen || c.types.includes("Omen"));
    if (hasOmen) {
      const prophecies = window.DOMINION_DATA.sets.risingsun?.landscapes.filter((l) => l.kind === "prophecy") || [];
      if (prophecies.length) {
        pickedLandscapes.push(prophecies[randInt(prophecies.length)]);
      }
    }

    // Platinum/Colony & Shelters
    const hasProsperitySelected = Boolean(selection.prosperity?.enabled);
    const hasDarkAgesSelected = Boolean(selection.darkages?.enabled);

    const usePlatinumColony =
      options.platinum === "always"
        ? true
        : options.platinum === "never" || !hasProsperitySelected
        ? false
        : decideProportional("official", chosen, "prosperity");

    const useShelters =
      options.shelters === "always"
        ? true
        : options.shelters === "never" || !hasDarkAgesSelected
        ? false
        : decideProportional("official", chosen, "darkages");

    const kingdom = {
      cards: chosen,
      landscapes: pickedLandscapes,
      bane,
      ferrymanCard,
      druidBoons,
      usePlatinumColony,
      useShelters,
      createdAt: new Date().toISOString()
    };

    kingdom.components = window.DOMINION_COMPONENTS.detect(kingdom);
    return kingdom;
  }

  /**
   * Replace a single card in an existing kingdom with a new unused card from the pool.
   */
  function rerollCard(kingdom, cardIndex, selection, enabledPromos) {
    const pool = buildPool(selection, enabledPromos);
    const used = new Set(kingdom.cards.map((c) => c.shortId));
    if (kingdom.bane) used.add(kingdom.bane.shortId);
    if (kingdom.ferrymanCard) used.add(kingdom.ferrymanCard.shortId);

    const candidates = pool.cards.filter((c) => !used.has(c.shortId));
    if (!candidates.length) return kingdom;

    const replacement = candidates[randInt(candidates.length)];
    const updatedCards = [...kingdom.cards];
    updatedCards[cardIndex] = replacement;

    const updated = { ...kingdom, cards: updatedCards };

    // Refresh Young Witch Bane if needed
    if (updatedCards.some((c) => c.shortId === "youngwitch") && !updated.bane) {
      const banePool = candidates.filter(
        (c) => c.shortId !== replacement.shortId && c.cost.potion === 0 && c.cost.debt === 0 && (c.cost.coins === 2 || c.cost.coins === 3)
      );
      updated.bane = banePool.length ? banePool[randInt(banePool.length)] : null;
    } else if (!updatedCards.some((c) => c.shortId === "youngwitch")) {
      updated.bane = null;
    }

    // Refresh Druid Boons if needed
    if (updatedCards.some((c) => c.shortId === "druid") && (!updated.druidBoons || !updated.druidBoons.length)) {
      const nocturne = window.DOMINION_DATA.sets.nocturne;
      updated.druidBoons = nocturne?.boons ? shuffle(nocturne.boons).slice(0, 3) : [];
    } else if (!updatedCards.some((c) => c.shortId === "druid")) {
      updated.druidBoons = [];
    }

    updated.components = window.DOMINION_COMPONENTS.detect(updated);
    return updated;
  }

  function sortCards(cards, sortBy, lang) {
    const copy = [...cards];
    if (sortBy === "name") {
      copy.sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
    } else if (sortBy === "expansion") {
      const order = new Map(window.DOMINION_DATA.groups.map((g, idx) => [g.id, idx]));
      copy.sort((a, b) => {
        const diff = (order.get(a.groupId) ?? 99) - (order.get(b.groupId) ?? 99);
        if (diff !== 0) return diff;
        return a.name[lang].localeCompare(b.name[lang], lang);
      });
    } else {
      // Default: Cost (coins, then potion, then debt, then name)
      copy.sort((a, b) => {
        const ca = a.cost.coins + a.cost.potion * 2.5 + a.cost.debt;
        const cb = b.cost.coins + b.cost.potion * 2.5 + b.cost.debt;
        if (ca !== cb) return ca - cb;
        if (a.cost.potion !== b.cost.potion) return a.cost.potion - b.cost.potion;
        if (a.cost.debt !== b.cost.debt) return a.cost.debt - b.cost.debt;
        return a.name[lang].localeCompare(b.name[lang], lang);
      });
    }
    return copy;
  }

  return { buildPool, generate, rerollCard, sortCards };
})();
