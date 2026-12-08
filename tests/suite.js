/**
 * Shared zero-dependency test suite for Dominion Kingdom Generator.
 * Runs identically in the browser (tests/index.html) and in Node.js (tests/run-node.js).
 */
window.DOMINION_TESTS = (function () {
  function runAll() {
    const D = window.DOMINION_DATA;
    const I = window.DOMINION_I18N;
    const G = window.DOMINION_GENERATOR;
    const C = window.DOMINION_COMPONENTS;
    const S = window.DOMINION_STORAGE;

    const suites = [];
    let currentSuite = null;

    function describe(name, fn) {
      currentSuite = { name, tests: [] };
      suites.push(currentSuite);
      fn();
      currentSuite = null;
    }

    function test(name, fn) {
      try {
        fn();
        currentSuite.tests.push({ name, pass: true });
      } catch (err) {
        currentSuite.tests.push({ name, pass: false, error: err && err.message ? err.message : String(err) });
      }
    }

    function assert(cond, msg) {
      if (!cond) throw new Error(msg || "Assertion failed");
    }

    function assertEqual(actual, expected, msg) {
      if (actual !== expected) {
        throw new Error(`${msg ? msg + ": " : ""}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
      }
    }

    // Shared helpers
    function allSelection(editionFor2E = "both") {
      const sel = {};
      for (const g of D.groups) {
        sel[g.id] = { enabled: true, edition: g.editions["2E"] ? editionFor2E : "1E" };
      }
      return sel;
    }

    const allPromos = [
      ...(D.sets.promos.cards || []).map((c) => c.shortId),
      ...(D.sets.promos.landscapes || []).map((l) => l.shortId)
    ];
    const fullPool = G.buildPool(allSelection("both"), allPromos);
    const cardById = new Map(fullPool.cards.map((c) => [c.shortId, c]));
    const lsById = new Map(fullPool.landscapes.map((l) => [l.shortId, l]));

    // =========================================================================
    // 1. DATA INTEGRITY
    // =========================================================================
    describe("Data Integrity (dominion-data.js)", () => {
      test("has 18 expansion groups and 25 sets", () => {
        assertEqual(D.groups.length, 18, "group count");
        assertEqual(Object.keys(D.sets).length, 25, "set count");
      });

      test("separates Cornucopia (13) and Guilds (13) for both 1E and 2E", () => {
        const groupIds = D.groups.map((g) => g.id);
        assert(groupIds.includes("cornucopia"), "missing cornucopia group");
        assert(groupIds.includes("guilds"), "missing guilds group");
        assert(!groupIds.includes("guildscornucopia"), "legacy combined group should not exist");
        assertEqual(D.sets.cornucopia.cards.length, 13, "cornucopia 1E");
        assertEqual(D.sets.cornucopia2.cards.length, 13, "cornucopia 2E");
        assertEqual(D.sets.guilds.cards.length, 13, "guilds 1E");
        assertEqual(D.sets.guilds2.cards.length, 13, "guilds 2E");
      });

      test("contains all 12 Promo items (11 cards + Summon event)", () => {
        assertEqual(D.sets.promos.cards.length, 11, "promo cards");
        assertEqual(D.sets.promos.landscapes.length, 1, "promo landscapes");
        assertEqual(D.sets.promos.landscapes[0].shortId, "summon", "promo event is Summon");
      });

      test("every card and landscape has required fields and unique shortId per set", () => {
        for (const [sid, setObj] of Object.entries(D.sets)) {
          const seenCards = new Set();
          for (const c of setObj.cards || []) {
            assert(c.id && c.shortId, `${sid}: missing id/shortId`);
            assert(!seenCards.has(c.shortId), `${sid}: duplicate card shortId ${c.shortId}`);
            seenCards.add(c.shortId);
            assert(c.name && c.name.en && c.name.de, `${sid}/${c.shortId}: missing EN/DE name`);
            assert(c.cost && typeof c.cost.coins === "number", `${sid}/${c.shortId}: invalid cost`);
            assert(Array.isArray(c.types) && c.types.length > 0, `${sid}/${c.shortId}: missing types`);
            assert(typeof c.img === "string" && c.img.startsWith("https://"), `${sid}/${c.shortId}: expected upstream card img URL`);
            assert(!("art" in c), `${sid}/${c.shortId}: pre-cropped art field should be omitted`);
            assert(c.text && c.text.en && c.text.de, `${sid}/${c.shortId}: missing EN/DE rules text`);
          }
          const seenLs = new Set();
          for (const l of setObj.landscapes || []) {
            assert(l.id && l.shortId && l.kind, `${sid}: landscape missing id/shortId/kind`);
            assert(!seenLs.has(l.shortId), `${sid}: duplicate landscape shortId ${l.shortId}`);
            seenLs.add(l.shortId);
            assert(l.name && l.name.en && l.name.de, `${sid}/${l.shortId}: missing EN/DE name`);
            assert(typeof l.img === "string" && l.img.startsWith("https://"), `${sid}/${l.shortId}: expected upstream landscape img URL`);
            assert(!("art" in l), `${sid}/${l.shortId}: pre-cropped art field should be omitted`);
            assert(l.text && l.text.en && l.text.de, `${sid}/${l.shortId}: missing landscape EN/DE rules text`);
          }
        }
      });

      test("Nocturne includes all 12 Boons", () => {
        assertEqual((D.sets.nocturne.boons || []).length, 12, "Nocturne boons count");
      });
    });

    // =========================================================================
    // 2. I18N PARITY
    // =========================================================================
    describe("Translations (i18n.js)", () => {
      test("EN and DE have identical top-level and nested keys", () => {
        const enKeys = Object.keys(I.en).sort();
        const deKeys = Object.keys(I.de).sort();
        assertEqual(JSON.stringify(deKeys), JSON.stringify(enKeys), "top-level i18n keys");

        for (const nested of ["kinds", "types", "compCategories"]) {
          const enN = Object.keys(I.en[nested]).sort();
          const deN = Object.keys(I.de[nested]).sort();
          assertEqual(JSON.stringify(deN), JSON.stringify(enN), `nested i18n keys (${nested})`);
        }
      });
    });

    // =========================================================================
    // 3. POOL BUILDING & EDITIONS
    // =========================================================================
    describe("Pool Building & Edition Selection (generator.js)", () => {
      test("respects 1E vs 2E vs both edition selection", () => {
        const p1 = G.buildPool({ base: { enabled: true, edition: "1E" } });
        const p2 = G.buildPool({ base: { enabled: true, edition: "2E" } });
        const pBoth = G.buildPool({ base: { enabled: true, edition: "both" } });
        assertEqual(p1.cards.length, 25, "Base 1E has 25 cards");
        assertEqual(p2.cards.length, 26, "Base 2E has 26 cards");
        assertEqual(pBoth.cards.length, 32, "Base 1E+2E deduplicated has 32 cards");
        // Shared card (Village) should prefer 2E setId when both selected
        const village = pBoth.cards.find((c) => c.shortId === "village");
        assertEqual(village.setId, "baseset2", "shared card prefers 2E metadata");
      });

      test("filters Promo cards and Summon event by enabledPromos", () => {
        const sel = { promos: { enabled: true, edition: "1E" } };
        const subset = G.buildPool(sel, ["blackmarket", "stash", "summon"]);
        assertEqual(subset.cards.length, 2, "2 promo cards enabled");
        assertEqual(subset.landscapes.length, 1, "Summon enabled");

        const none = G.buildPool(sel, []);
        assertEqual(none.cards.length, 0, "0 promo cards when empty");
        assertEqual(none.landscapes.length, 0, "0 promo landscapes when empty");
      });

      test("returns errorNotEnoughCards when pool has fewer than 10 cards", () => {
        const res = G.generate({ promos: { enabled: true, edition: "1E" } }, { landscapes: "0" }, [], ["stash"]);
        assertEqual(res.error, "errorNotEnoughCards");
      });
    });

    // =========================================================================
    // 4. KINGDOM GENERATION & RULEBOOK CONFORMANCE
    // =========================================================================
    describe("Kingdom Generation & Rulebook Conformance (generator.js)", () => {
      test("generates 10 unique cards and preserves locked cards", () => {
        const sel = allSelection("2E");
        const locked = [cardById.get("village"), cardById.get("smithy")];
        const k = G.generate(sel, { landscapes: "0", platinum: "never", shelters: "never" }, locked, allPromos);
        assertEqual(k.cards.length, 10, "kingdom size");
        const ids = new Set(k.cards.map((c) => c.shortId));
        assertEqual(ids.size, 10, "10 unique cards");
        assert(ids.has("village") && ids.has("smithy"), "locked cards preserved");
      });

      test("Young Witch creates valid Bane card ($2 or $3, no Potion/Debt, unused)", () => {
        const k = G.generate(allSelection("both"), { landscapes: "0", platinum: "never", shelters: "never" }, [cardById.get("youngwitch")], allPromos);
        assert(k.bane, "bane generated");
        assert(k.bane.cost.coins === 2 || k.bane.cost.coins === 3, "bane costs $2 or $3");
        assertEqual(k.bane.cost.potion, 0, "bane has no potion");
        assertEqual(k.bane.cost.debt, 0, "bane has no debt");
        assert(!k.cards.some((c) => c.shortId === k.bane.shortId), "bane not duplicated in kingdom");
      });

      test("Ferryman creates valid extra pile ($3 or $4, no Potion/Debt, unused)", () => {
        const k = G.generate(allSelection("both"), { landscapes: "0", platinum: "never", shelters: "never" }, [cardById.get("ferryman")], allPromos);
        assert(k.ferrymanCard, "ferrymanCard generated");
        assert(k.ferrymanCard.cost.coins === 3 || k.ferrymanCard.cost.coins === 4, "ferryman pile costs $3 or $4");
        assertEqual(k.ferrymanCard.cost.potion, 0, "no potion");
        assertEqual(k.ferrymanCard.cost.debt, 0, "no debt");
        assert(!k.cards.some((c) => c.shortId === k.ferrymanCard.shortId), "not duplicated in kingdom");
      });

      test("Riverboat sets aside unused non-Duration Action costing exactly $5", () => {
        const k = G.generate(allSelection("both"), { landscapes: "0", platinum: "never", shelters: "never" }, [cardById.get("riverboat")], allPromos);
        assert(k.riverboatCard, "riverboatCard generated");
        assertEqual(k.riverboatCard.cost.coins, 5, "costs $5");
        assertEqual(k.riverboatCard.cost.potion, 0, "no potion");
        assertEqual(k.riverboatCard.cost.debt, 0, "no debt");
        assert(k.riverboatCard.types.includes("Action"), "must be Action");
        assert(!k.riverboatCard.types.includes("Duration"), "must not be Duration");
        assert(!k.cards.some((c) => c.shortId === k.riverboatCard.shortId), "not duplicated in kingdom");
      });

      test("Druid deals 3 unique Boons from Nocturne", () => {
        const k = G.generate(allSelection("both"), { landscapes: "0", platinum: "never", shelters: "never" }, [cardById.get("druid")], allPromos);
        assertEqual(k.druidBoons.length, 3, "3 Druid Boons");
        assertEqual(new Set(k.druidBoons.map((b) => b.id)).size, 3, "3 unique Boons");
      });

      test("Liaison triggers exactly 1 Ally; Omen triggers exactly 1 Prophecy", () => {
        const liaison = fullPool.cards.find((c) => c.types.includes("Liaison"));
        const omen = fullPool.cards.find((c) => c.types.includes("Omen"));
        const k = G.generate(allSelection("both"), { landscapes: "0", platinum: "never", shelters: "never" }, [liaison, omen], allPromos);
        assertEqual(k.landscapes.filter((l) => l.kind === "ally").length, 1, "1 Ally");
        assertEqual(k.landscapes.filter((l) => l.kind === "prophecy").length, 1, "1 Prophecy");
      });

      test("rerollCard replaces card and clears/updates special setup triggers", () => {
        const sel = { base: { enabled: true, edition: "2E" }, cornucopia: { enabled: true, edition: "2E" } };
        const yw = D.sets.cornucopia2.cards.find((c) => c.shortId === "youngwitch");
        let k = G.generate(sel, { landscapes: "0", platinum: "never", shelters: "never" }, [yw], []);
        assert(k.bane, "bane initially present");
        const ywIdx = k.cards.findIndex((c) => c.shortId === "youngwitch");
        k = G.rerollCard(k, ywIdx, sel, []);
        assert(!k.cards.some((c) => c.shortId === "youngwitch"), "Young Witch replaced");
        assertEqual(k.bane, null, "bane cleared after Young Witch rerolled away");
      });

      test("sortCards sorts by cost, name, and expansion", () => {
        const sample = [cardById.get("smithy"), cardById.get("chapel"), cardById.get("market")];
        const byCost = G.sortCards(sample, "cost", "en");
        assertEqual(byCost[0].shortId, "chapel", "cheapest first ($2)");
        assertEqual(byCost[2].shortId, "market", "most expensive last ($5)");
        const byName = G.sortCards(sample, "name", "en");
        assertEqual(byName[0].shortId, "chapel", "alphabetical first");
        assertEqual(byName[2].shortId, "smithy", "alphabetical last");
      });

      test("stress test (300 kingdoms): Way limit, Trait non-overlap, Mouse, Obelisk, Approaching Army", () => {
        const sel = allSelection("both");
        for (let i = 0; i < 300; i++) {
          const k = G.generate(sel, { landscapes: "2", platinum: "official", shelters: "official" }, [], allPromos);
          assertEqual(k.cards.length, 10, "always 10 cards");
          const ways = k.landscapes.filter((l) => l.kind === "way");
          assert(ways.length <= 1, "at most 1 Way per game");

          const traits = k.landscapes.filter((l) => l.kind === "trait" && l.traitTarget);
          if (traits.length === 2) {
            assert(traits[0].traitTarget.shortId !== traits[1].traitTarget.shortId, "two Traits must not share a pile");
          }

          if (k.landscapes.some((l) => l.shortId === "wayofthemouse")) {
            assert(k.mouseCard, "Way of the Mouse has set-aside card");
            assert(k.mouseCard.types.includes("Action") && !k.mouseCard.types.includes("Duration"), "Mouse card is non-Duration Action");
            assert(k.mouseCard.cost.coins === 2 || k.mouseCard.cost.coins === 3, "Mouse card costs $2 or $3");
          }

          const ob = k.landscapes.find((l) => l.shortId === "obelisk");
          if (ob) {
            assert(ob.obeliskTarget && ob.obeliskTarget.types.includes("Action"), "Obelisk targets an Action pile");
          }

          if (k.landscapes.some((l) => l.shortId === "approachingarmy")) {
            assert(k.approachingArmyCard && k.approachingArmyCard.types.includes("Attack"), "Approaching Army adds an Attack pile");
          }
        }
      });
    });

    // =========================================================================
    // 5. ADDITIONAL COMPONENTS DETECTION
    // =========================================================================
    describe("Additional Components Detection (components.js)", () => {
      function compIds(kingdom) {
        return new Set(C.detect(kingdom).map((c) => c.id));
      }

      test("detects Platinum/Colony and Shelters when enabled", () => {
        const ids = compIds({ cards: [], landscapes: [], usePlatinumColony: true, useShelters: true });
        assert(ids.has("platinum-colony") && ids.has("shelters"));
      });

      test("Joust triggers Rewards (with 6 card images) AND Coffers", () => {
        const comps = C.detect({ cards: [cardById.get("joust")], landscapes: [] });
        const rewards = comps.find((c) => c.id === "rewards");
        assert(rewards && rewards.cardImages.length === 6, "Rewards has 6 card images");
        assert(comps.some((c) => c.id === "coffers"), "Joust requires Coffers");
      });

      test("Exorcist triggers all three Spirit piles (Will-o'-Wisp, Imp, Ghost)", () => {
        const ids = compIds({ cards: [cardById.get("exorcist")], landscapes: [] });
        assert(ids.has("will-o-wisp") && ids.has("imp") && ids.has("ghost"));
      });

      test("detects Rising Sun Debt effects, Guildhall Coffers, Peasant +1 tokens, and Black Market deck", () => {
        assert(compIds({ cards: [cardById.get("goldmine")], landscapes: [] }).has("debt-tokens"), "Gold Mine -> Debt");
        assert(compIds({ cards: [cardById.get("litter")], landscapes: [] }).has("debt-tokens"), "Litter -> Debt");
        assert(compIds({ cards: [], landscapes: [lsById.get("guildhall")] }).has("coffers"), "Guildhall -> Coffers");
        assert(compIds({ cards: [cardById.get("peasant")], landscapes: [] }).has("adventure-plus-tokens"), "Peasant -> +1 tokens");
        assert(compIds({ cards: [cardById.get("blackmarket")], landscapes: [] }).has("black-market-deck"), "Black Market -> deck");
      });

      test("no false positives for Bridge, Pirate Ship, Pickaxe, Wealthy Village, or scoring-only Landmarks", () => {
        assert(!compIds({ cards: [cardById.get("bridge")], landscapes: [] }).has("minus-coin-token"), "Bridge != -$1 token");
        assert(!compIds({ cards: [cardById.get("pirateship")], landscapes: [] }).has("coffers"), "Pirate Ship != Coffers");
        assert(!compIds({ cards: [cardById.get("pickaxe")], landscapes: [] }).has("coffers"), "Pickaxe != Coffers");
        assert(!compIds({ cards: [cardById.get("wealthyvillage")], landscapes: [] }).has("coffers"), "Wealthy Village != Coffers");
        for (const lmId of ["banditfort", "fountain", "keep", "museum", "obelisk", "orchard", "palace", "tower", "wall", "wolfden"]) {
          assert(!compIds({ cards: [], landscapes: [lsById.get(lmId)] }).has("vp-tokens"), `${lmId} != VP tokens`);
        }
      });

      test("extra setup cards (Way of the Mouse, Riverboat, Approaching Army) trigger their own components", () => {
        const ids = compIds({
          cards: [],
          landscapes: [],
          mouseCard: cardById.get("sleigh"),      // Horses
          riverboatCard: cardById.get("baker"),   // Coffers
          approachingArmyCard: cardById.get("marauder") // Ruins + Spoils
        });
        assert(ids.has("horses"), "mouseCard triggers Horses");
        assert(ids.has("coffers"), "riverboatCard triggers Coffers");
        assert(ids.has("ruins") && ids.has("spoils"), "approachingArmyCard triggers Ruins & Spoils");
      });
    });

    // =========================================================================
    // 6. STORAGE PERSISTENCE
    // =========================================================================
    describe("Storage Persistence (storage.js)", () => {
      test("loads defaults, saves/reloads settings, and survives corrupted JSON", () => {
        const prev = localStorage.getItem("dominion_gen_settings_v1");
        try {
          localStorage.removeItem("dominion_gen_settings_v1");
          const defs = S.loadSettings();
          assertEqual(defs.lang, "en", "default lang");
          assertEqual(defs.enabledPromos.length, 12, "default all 12 promos");

          const custom = { ...defs, lang: "de", enabledPromos: ["stash"] };
          S.saveSettings(custom);
          const reloaded = S.loadSettings();
          assertEqual(reloaded.lang, "de", "saved lang");
          assertEqual(JSON.stringify(reloaded.enabledPromos), JSON.stringify(["stash"]), "saved promos");

          localStorage.setItem("dominion_gen_settings_v1", "{not-valid-json");
          const fallback = S.loadSettings();
          assertEqual(fallback.lang, "en", "corrupted JSON falls back cleanly");
        } finally {
          if (prev === null) localStorage.removeItem("dominion_gen_settings_v1");
          else localStorage.setItem("dominion_gen_settings_v1", prev);
        }
      });

      test("Storage defaults, persists cardDisplay modes, and migrates legacy imageMode/showCardText", () => {
        if (typeof localStorage === "undefined") return;
        const prev = localStorage.getItem("dominion_gen_settings_v1");
        try {
          localStorage.removeItem("dominion_gen_settings_v1");
          const defaults = S.loadSettings();
          assertEqual(defaults.options.cardDisplay, "full", "default cardDisplay is full");

          for (const mode of ["full", "art", "art-text", "text", "title"]) {
            const custom = { ...defaults, options: { ...defaults.options, cardDisplay: mode } };
            S.saveSettings(custom);
            assertEqual(S.loadSettings().options.cardDisplay, mode, `cardDisplay '${mode}' persisted`);
          }

          // Legacy migration from old imageMode + showCardText
          localStorage.setItem(
            "dominion_gen_settings_v1",
            JSON.stringify({ options: { imageMode: "art", showCardText: true } })
          );
          assertEqual(S.loadSettings().options.cardDisplay, "art-text", "legacy art+text migrated");

          localStorage.setItem(
            "dominion_gen_settings_v1",
            JSON.stringify({ options: { imageMode: "none", showCardText: false } })
          );
          assertEqual(S.loadSettings().options.cardDisplay, "title", "legacy none+no-text migrated to title");
        } finally {
          if (prev === null) localStorage.removeItem("dominion_gen_settings_v1");
          else localStorage.setItem("dominion_gen_settings_v1", prev);
        }
      });

      test("Additional components have concise descriptions without boilerplate", () => {
        const prophecy = fullPool.landscapes.find((l) => l.kind === "prophecy");
        const project = fullPool.landscapes.find((l) => l.kind === "project");
        const k = {
          cards: [
            cardById.get("alchemist"),
            cardById.get("baker"),
            cardById.get("pixie"),
            cardById.get("necromancer"),
            cardById.get("marauder"),
            cardById.get("traderoute"),
            cardById.get("ranger"),
            cardById.get("aristocrat"),
            cardById.get("blackmarket")
          ],
          landscapes: [prophecy, project],
          usePlatinumColony: true,
          useShelters: true
        };
        const comps = C.detect(k);
        const byId = new Map(comps.map((c) => [c.id, c]));

        // Self-explanatory items have no filler text
        assertEqual(byId.get("platinum-colony").desc.en, "", "Platinum/Colony has no boilerplate");
        assertEqual(byId.get("potions").desc.en, "", "Potion has no boilerplate");
        assertEqual(byId.get("coffers").desc.en, "", "Coffers has no boilerplate");
        assert(!byId.get("coffers").cardImages.some((img) => img.img.includes("token_coins")), "Coffers omits metal coin token thumbnail");

        const debtVp = new Map(C.detect({ cards: [cardById.get("engineer"), cardById.get("bishop")], landscapes: [] }).map((c) => [c.id, c]));
        assertEqual(debtVp.get("debt-tokens").cardImages.length, 0, "Debt tokens use icon + text only");
        assertEqual(debtVp.get("vp-tokens").cardImages.length, 0, "VP tokens use icon + text only");

        // Meaningful setup rules are preserved in EN and DE
        for (const id of ["shelters", "heirloom-pixie", "zombies", "ruins", "trade-route-mat", "journey-token", "sun-tokens", "wooden-cubes", "black-market-deck"]) {
          const item = byId.get(id);
          assert(item, `Expected component ${id}`);
          assert(item.desc.en.length > 0 && item.desc.de.length > 0, `Component ${id} should keep concise EN & DE setup text`);
          assert(!/next to the supply|neben dem vorrat/i.test(item.desc.en + " " + item.desc.de), `Component ${id} should not contain filler placement text`);
        }
      });
    });

    // =========================================================================
    // 7. PHASE 4: FORCE-INCLUDE & VETO CONSTRAINTS
    // =========================================================================
    describe("Force-Include & Veto Constraints", () => {
      test("forced cards, landscapes, & components are included and vetoed items never appear", () => {
        const sel = allSelection("both");
        const constraints = {
          forcedCards: ["village", "chapel"],
          forcedLandscapes: ["keep"],
          forcedComponents: ["attack", "potions", "shelters", "platinum"],
          vetoedItems: ["witch", "militia", "bandit", "wayofthemouse", "youngwitch"]
        };
        for (let i = 0; i < 20; i++) {
          const k = G.generate(sel, { landscapes: "0", platinum: "never", shelters: "never" }, [], allPromos, constraints);
          assert(!k.error, `Unexpected error: ${k.error}`);
          assertEqual(k.cards.length, 10, "always 10 cards");
          const ids = new Set(k.cards.map((c) => c.shortId));
          assert(ids.has("village") && ids.has("chapel"), "forced cards present");
          assert(k.landscapes.some((l) => l.shortId === "keep"), "forced landscape present");
          assert(k.cards.some((c) => c.types.includes("Attack")), "forced Attack component satisfied");
          assert(k.cards.some((c) => (c.cost.potion || 0) > 0), "forced Potions component satisfied");
          assertEqual(k.useShelters, true, "forced Shelters satisfied");
          assertEqual(k.usePlatinumColony, true, "forced Platinum/Colony satisfied");

          const allUsed = [
            ...k.cards,
            ...k.landscapes,
            k.bane,
            k.ferrymanCard,
            k.mouseCard,
            k.riverboatCard,
            k.approachingArmyCard
          ].filter(Boolean);
          for (const v of constraints.vetoedItems) {
            assert(!allUsed.some((x) => x.shortId === v), `vetoed item ${v} must never appear`);
          }
        }
      });

      test("constraint solver returns clear errors on conflicts and impossible constraints", () => {
        const baseOnly = {};
        for (const g of D.groups) baseOnly[g.id] = { enabled: g.id === "base", edition: "2E" };

        const conflict = G.generate(baseOnly, { landscapes: "0", platinum: "never", shelters: "never" }, [], [], {
          forcedCards: ["village"],
          forcedLandscapes: [],
          forcedComponents: [],
          vetoedItems: ["village"]
        });
        assertEqual(conflict.error, "errorConstraintConflict", "forced + vetoed same card errors");

        const missing = G.generate(baseOnly, { landscapes: "0", platinum: "never", shelters: "never" }, [], [], {
          forcedCards: ["alchemist"],
          forcedLandscapes: [],
          forcedComponents: [],
          vetoedItems: []
        });
        assertEqual(missing.error, "errorForcedNotInPool", "forced card outside selected sets errors");

        const noPotion = G.generate(baseOnly, { landscapes: "0", platinum: "never", shelters: "never" }, [], [], {
          forcedCards: [],
          forcedLandscapes: [],
          forcedComponents: ["potions"],
          vetoedItems: []
        });
        assertEqual(noPotion.error, "errorForcedComponentUnavailable", "impossible forced component errors");

        const twoWays = G.generate(allSelection("2E"), { landscapes: "2", platinum: "never", shelters: "never" }, [], allPromos, {
          forcedCards: [],
          forcedLandscapes: ["wayofthepig", "wayoftheowl"],
          forcedComponents: [],
          vetoedItems: []
        });
        assertEqual(twoWays.error, "errorMultipleWays", "forcing 2 Ways errors");
      });

      test("rerollCard respects vetoed items", () => {
        const baseOnly = {};
        for (const g of D.groups) baseOnly[g.id] = { enabled: g.id === "base", edition: "2E" };
        const pool = G.buildPool(baseOnly, []);
        const vetoed = pool.cards.slice(11).map((c) => c.shortId);
        const allowedSpare = pool.cards[10].shortId;
        const constraints = { forcedCards: [], forcedLandscapes: [], forcedComponents: [], vetoedItems: vetoed };
        const k = G.generate(baseOnly, { landscapes: "0", platinum: "never", shelters: "never" }, [], [], constraints);
        assert(!k.error, "initial generate succeeds");
        const rerolled = G.rerollCard(k, 0, baseOnly, [], constraints);
        assert(!vetoed.includes(rerolled.cards[0].shortId), "rerolled card is not vetoed");
        assert(rerolled.cards.some((c) => c.shortId === allowedSpare), "rerolled picked the non-vetoed spare");
      });
    });

    // =========================================================================
    // 8. PHASE 5: KINGDOM HISTORY & SHAREABLE URL HASH
    // =========================================================================
    describe("Kingdom History & Shareable URLs", () => {
      test("history add, favorite/pin, delete, clear (preserving favorites), and deserialize round-trip", () => {
        if (typeof localStorage === "undefined") return;
        const prev = localStorage.getItem("dominion_gen_history_v1");
        try {
          localStorage.removeItem("dominion_gen_history_v1");
          const sel = allSelection("2E");
          const k1 = G.generate(sel, { landscapes: "1", platinum: "always", shelters: "always" }, [], allPromos);
          const k2 = G.generate(sel, { landscapes: "0", platinum: "never", shelters: "never" }, [], allPromos);

          const e1 = S.addHistoryEntry(k1);
          const e2 = S.addHistoryEntry(k2);
          assertEqual(S.loadHistory().length, 2, "two history entries saved");

          S.toggleHistoryFavorite(e1.id);
          assertEqual(S.loadHistory().find((e) => e.id === e1.id).favorite, true, "entry 1 pinned as favorite");

          S.clearHistory(true);
          const afterClear = S.loadHistory();
          assertEqual(afterClear.length, 1, "clearHistory(true) keeps favorites");
          assertEqual(afterClear[0].id, e1.id, "favorite entry preserved");

          const restored = S.deserializeKingdom(afterClear[0]);
          assertEqual(restored.cards.length, 10, "restored 10 cards");
          assertEqual(restored.usePlatinumColony, true, "restored Platinum/Colony flag");
          assertEqual(restored.useShelters, true, "restored Shelters flag");
          assert(Array.isArray(restored.components) && restored.components.length > 0, "restored components");

          S.deleteHistoryEntry(e1.id);
          assertEqual(S.loadHistory().length, 0, "deleted favorite entry");
        } finally {
          if (prev === null) localStorage.removeItem("dominion_gen_history_v1");
          else localStorage.setItem("dominion_gen_history_v1", prev);
        }
      });

      test("URL hash encodeKingdomHash / decodeKingdomHash round-trip preserves cards, landscapes, & flags", () => {
        const sel = allSelection("both");
        const k = G.generate(
          sel,
          { landscapes: "2", platinum: "always", shelters: "always" },
          [cardById.get("youngwitch")],
          allPromos
        );
        const hash = S.encodeKingdomHash(k);
        assert(hash.startsWith("#k="), "hash starts with #k=");
        const decoded = S.decodeKingdomHash(hash);
        assert(decoded, "hash decoded cleanly");
        assertEqual(
          JSON.stringify(decoded.cards.map((c) => c.shortId)),
          JSON.stringify(k.cards.map((c) => c.shortId)),
          "10 cards preserved in hash"
        );
        assertEqual(decoded.bane?.shortId, k.bane?.shortId, "Bane preserved in hash");
        assertEqual(decoded.usePlatinumColony, true, "Platinum preserved in hash");
        assertEqual(decoded.useShelters, true, "Shelters preserved in hash");
        assertEqual(S.decodeKingdomHash("#invalid"), null, "invalid hash returns null");
      });

      test("user preferences (expansions, editions 1E/2E/both, promos, display options) persist cleanly", () => {
        if (typeof localStorage === "undefined") return;
        const prev = localStorage.getItem("dominion_gen_settings_v1");
        try {
          localStorage.removeItem("dominion_gen_settings_v1");
          const settings = S.loadSettings();
          settings.lang = "de";
          settings.selection.base = { enabled: true, edition: "1E" };
          settings.selection.seaside = { enabled: true, edition: "both" };
          settings.selection.prosperity = { enabled: false, edition: "2E" };
          settings.selection.promos = { enabled: true, edition: "1E" };
          settings.enabledPromos = ["blackmarket", "saunaavanto"];
          settings.options.cardDisplay = "art-text";
          S.saveSettings(settings);

          const loaded = S.loadSettings();
          assertEqual(loaded.lang, "de", "lang persisted");
          assertEqual(loaded.selection.base.enabled, true, "base enabled persisted");
          assertEqual(loaded.selection.base.edition, "1E", "base 1E persisted");
          assertEqual(loaded.selection.seaside.edition, "both", "seaside both persisted");
          assertEqual(loaded.selection.prosperity.enabled, false, "prosperity disabled persisted");
          assertEqual(loaded.selection.promos.enabled, true, "promos enabled persisted");
          assertEqual(JSON.stringify(loaded.enabledPromos), JSON.stringify(["blackmarket", "saunaavanto"]), "selected promos persisted");
          assertEqual(loaded.options.cardDisplay, "art-text", "cardDisplay persisted");
        } finally {
          if (prev === null) localStorage.removeItem("dominion_gen_settings_v1");
          else localStorage.setItem("dominion_gen_settings_v1", prev);
        }
      });
    });

    const allTests = suites.flatMap((s) => s.tests);
    const passed = allTests.filter((t) => t.pass).length;
    return { suites, total: allTests.length, passed, failed: allTests.length - passed };
  }

  return { runAll };
})();
