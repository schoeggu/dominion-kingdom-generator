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

  function pickUnused(poolCards, usedShortIds, predicate) {
    const candidates = shuffle(poolCards.filter((c) => !usedShortIds.has(c.shortId) && predicate(c)));
    if (!candidates.length) return null;
    usedShortIds.add(candidates[0].shortId);
    return candidates[0];
  }

  /**
   * Synchronize all rulebook-mandated special setup cards & landscape targets
   * (Bane, Ferryman, Way of the Mouse, Riverboat, Approaching Army, Druid Boons,
   * Ally for Liaisons, Prophecy for Omens, non-overlapping Trait targets, Obelisk target).
   */
  function syncSpecials(kingdom, pool) {
    const chosen = kingdom.cards || [];
    const used = new Set(chosen.map((c) => c.shortId));
    const poolCards = pool.cards;

    // 1. Auto-add/remove Ally for Liaisons and Prophecy for Omens (base check on chosen first)
    const landscapes = [...(kingdom.landscapes || [])];

    const hasCard = (sid) =>
      chosen.some((c) => c.shortId === sid) ||
      kingdom.bane?.shortId === sid ||
      kingdom.ferrymanCard?.shortId === sid ||
      kingdom.mouseCard?.shortId === sid ||
      kingdom.riverboatCard?.shortId === sid ||
      kingdom.approachingArmyCard?.shortId === sid;

    // Keep existing valid special cards if their trigger is still present, else clear/pick
    let bane = kingdom.bane && !used.has(kingdom.bane.shortId) ? kingdom.bane : null;
    if (chosen.some((c) => c.shortId === "youngwitch")) {
      if (bane) used.add(bane.shortId);
      else {
        bane = pickUnused(
          poolCards,
          used,
          (c) => c.cost.potion === 0 && c.cost.debt === 0 && (c.cost.coins === 2 || c.cost.coins === 3)
        );
      }
    } else {
      bane = null;
    }

    let ferrymanCard = kingdom.ferrymanCard && !used.has(kingdom.ferrymanCard.shortId) ? kingdom.ferrymanCard : null;
    if (chosen.some((c) => c.shortId === "ferryman")) {
      if (ferrymanCard) used.add(ferrymanCard.shortId);
      else {
        ferrymanCard = pickUnused(
          poolCards,
          used,
          (c) => c.cost.potion === 0 && c.cost.debt === 0 && (c.cost.coins === 3 || c.cost.coins === 4)
        );
      }
    } else {
      ferrymanCard = null;
    }

    // Way of the Mouse (Menagerie): unused non-Duration Action costing $2 or $3
    const hasWayOfMouse = landscapes.some((l) => l.shortId === "wayofthemouse");
    let mouseCard = kingdom.mouseCard && !used.has(kingdom.mouseCard.shortId) ? kingdom.mouseCard : null;
    if (hasWayOfMouse) {
      if (mouseCard) used.add(mouseCard.shortId);
      else {
        mouseCard = pickUnused(
          poolCards,
          used,
          (c) =>
            c.types.includes("Action") &&
            !c.types.includes("Duration") &&
            c.cost.potion === 0 &&
            c.cost.debt === 0 &&
            (c.cost.coins === 2 || c.cost.coins === 3)
        );
      }
    } else {
      mouseCard = null;
    }

    // Riverboat (Rising Sun): unused non-Duration Action costing exactly $5
    let riverboatCard = kingdom.riverboatCard && !used.has(kingdom.riverboatCard.shortId) ? kingdom.riverboatCard : null;
    if (chosen.some((c) => c.shortId === "riverboat")) {
      if (riverboatCard) used.add(riverboatCard.shortId);
      else {
        riverboatCard = pickUnused(
          poolCards,
          used,
          (c) =>
            c.types.includes("Action") &&
            !c.types.includes("Duration") &&
            c.cost.potion === 0 &&
            c.cost.debt === 0 &&
            c.cost.coins === 5
        );
      }
    } else {
      riverboatCard = null;
    }

    // Check Liaisons & Omens across kingdom + extra setup cards
    const activeCards = [chosen, bane, ferrymanCard, mouseCard, riverboatCard].flat().filter(Boolean);
    const hasLiaison = activeCards.some((c) => c.flags?.isLiaison || c.types.includes("Liaison"));
    const hasOmen = activeCards.some((c) => c.flags?.isOmen || c.types.includes("Omen"));

    let updatedLandscapes = landscapes.filter((l) => {
      if (l.kind === "ally" && !hasLiaison) return false;
      if (l.kind === "prophecy" && !hasOmen) return false;
      return true;
    });

    if (hasLiaison && !updatedLandscapes.some((l) => l.kind === "ally")) {
      const allies = window.DOMINION_DATA.sets.allies?.landscapes.filter((l) => l.kind === "ally") || [];
      if (allies.length) updatedLandscapes.push(allies[randInt(allies.length)]);
    }
    if (hasOmen && !updatedLandscapes.some((l) => l.kind === "prophecy")) {
      const prophecies = window.DOMINION_DATA.sets.risingsun?.landscapes.filter((l) => l.kind === "prophecy") || [];
      if (prophecies.length) updatedLandscapes.push(prophecies[randInt(prophecies.length)]);
    }

    // Approaching Army (Rising Sun Prophecy): add an unused Attack Kingdom card pile to Supply
    const hasApproachingArmy = updatedLandscapes.some((l) => l.shortId === "approachingarmy");
    let approachingArmyCard =
      kingdom.approachingArmyCard && !used.has(kingdom.approachingArmyCard.shortId)
        ? kingdom.approachingArmyCard
        : null;
    if (hasApproachingArmy) {
      if (approachingArmyCard) used.add(approachingArmyCard.shortId);
      else {
        approachingArmyCard = pickUnused(poolCards, used, (c) => c.types.includes("Attack"));
      }
    } else {
      approachingArmyCard = null;
    }

    // Druid Boons (3 random Boons from Nocturne)
    const allSetupCards = [...activeCards, approachingArmyCard].filter(Boolean);
    let druidBoons = kingdom.druidBoons || [];
    if (allSetupCards.some((c) => c.shortId === "druid")) {
      if (!druidBoons.length) {
        const nocturne = window.DOMINION_DATA.sets.nocturne;
        druidBoons = nocturne?.boons ? shuffle(nocturne.boons).slice(0, 3) : [];
      }
    } else {
      druidBoons = [];
    }

    // Assign Trait targets (Plunder rule: Action or Treasure Supply pile, never two Traits on same pile)
    // and Obelisk target (Empires rule: Action Supply pile)
    const supplyCards = [...chosen, bane, approachingArmyCard].filter(Boolean);
    const supplyIds = new Set(supplyCards.map((c) => c.shortId));
    const usedTraitTargets = new Set();

    updatedLandscapes = updatedLandscapes.map((ls) => {
      if (ls.kind === "trait") {
        let target = ls.traitTarget && supplyIds.has(ls.traitTarget.shortId) && !usedTraitTargets.has(ls.traitTarget.shortId)
          ? ls.traitTarget
          : null;
        if (!target) {
          const eligible = supplyCards.filter(
            (c) => (c.types.includes("Action") || c.types.includes("Treasure")) && !usedTraitTargets.has(c.shortId)
          );
          target = eligible.length ? eligible[randInt(eligible.length)] : null;
        }
        if (target) usedTraitTargets.add(target.shortId);
        return { ...ls, traitTarget: target };
      }
      if (ls.shortId === "obelisk") {
        let target = ls.obeliskTarget && supplyIds.has(ls.obeliskTarget.shortId) ? ls.obeliskTarget : null;
        if (!target) {
          const eligible = supplyCards.filter((c) => c.types.includes("Action"));
          target = eligible.length ? eligible[randInt(eligible.length)] : null;
        }
        return { ...ls, obeliskTarget: target };
      }
      return ls;
    });

    return {
      ...kingdom,
      landscapes: updatedLandscapes,
      bane,
      ferrymanCard,
      mouseCard,
      riverboatCard,
      approachingArmyCard,
      druidBoons
    };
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
      pickedLandscapes.push(ls);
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

    let kingdom = {
      cards: chosen,
      landscapes: pickedLandscapes,
      bane: null,
      ferrymanCard: null,
      mouseCard: null,
      riverboatCard: null,
      approachingArmyCard: null,
      druidBoons: [],
      usePlatinumColony,
      useShelters,
      createdAt: new Date().toISOString()
    };

    kingdom = syncSpecials(kingdom, pool);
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
    if (kingdom.mouseCard) used.add(kingdom.mouseCard.shortId);
    if (kingdom.riverboatCard) used.add(kingdom.riverboatCard.shortId);
    if (kingdom.approachingArmyCard) used.add(kingdom.approachingArmyCard.shortId);

    const candidates = pool.cards.filter((c) => !used.has(c.shortId));
    if (!candidates.length) return kingdom;

    const replacement = candidates[randInt(candidates.length)];
    const updatedCards = [...kingdom.cards];
    updatedCards[cardIndex] = replacement;

    let updated = syncSpecials({ ...kingdom, cards: updatedCards }, pool);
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
