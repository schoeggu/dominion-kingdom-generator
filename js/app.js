(function () {
  const state = {
    settings: window.DOMINION_STORAGE.loadSettings(),
    kingdom: null,
    lockedShortIds: new Set(),
    setupOpen: false,
    openMenu: null,
    promoPanelOpen: false,
    historyOpen: false,
    historyFilter: "all"
  };

  const KC_IMG_BASE = "https://raw.githubusercontent.com/blakevanlan/KingdomCreator/master/docs/img";
  const SET_ICON_BASE = `${KC_IMG_BASE}/Templates-set`;
  const EL_ICON_BASE = `${KC_IMG_BASE}/elements`;
  const CARD_IMG_BASE = `${KC_IMG_BASE}/cards`;

  const groupMap = new Map(window.DOMINION_DATA.groups.map((g) => [g.id, g]));

  // Global lookup of all cards and landscapes by shortId for displaying constraint chips
  const allItemsByShortId = new Map();
  for (const setObj of Object.values(window.DOMINION_DATA.sets)) {
    for (const c of setObj.cards || []) {
      allItemsByShortId.set(c.shortId, { item: c, isLandscape: false });
    }
    for (const l of setObj.landscapes || []) {
      allItemsByShortId.set(l.shortId, { item: l, isLandscape: true });
    }
  }

  // DOM references
  const els = {
    appTitle: document.getElementById("app-title"),
    headerGenBtn: document.getElementById("header-generate-btn"),
    headerGenLabel: document.getElementById("header-generate-label"),
    expHeading: document.getElementById("expansions-heading"),
    expSubHeading: document.getElementById("expansions-subheading"),
    poolSummary: document.getElementById("pool-summary"),
    setupToggleBtn: document.getElementById("setup-toggle-btn"),
    setupToggleLabel: document.getElementById("setup-toggle-label"),
    setupBody: document.getElementById("setup-body"),
    expGrid: document.getElementById("expansions-grid"),
    displayMenuBtn: document.getElementById("display-menu-btn"),
    displayMenuLabel: document.getElementById("display-menu-label"),
    displayMenuList: document.getElementById("display-menu-list"),
    sortMenuBtn: document.getElementById("sort-menu-btn"),
    sortMenuLabel: document.getElementById("sort-menu-label"),
    sortMenuList: document.getElementById("sort-menu-list"),
    promoPanel: document.getElementById("promo-panel"),
    promoHeading: document.getElementById("promo-heading"),
    promoGrid: document.getElementById("promo-grid"),
    btnPromoAll: document.getElementById("btn-promo-all"),
    btnPromoNone: document.getElementById("btn-promo-none"),
    btnSelectAll: document.getElementById("btn-select-all"),
    btnSelectNone: document.getElementById("btn-select-none"),
    optLandscapes: document.getElementById("opt-landscapes"),
    optPlatinum: document.getElementById("opt-platinum"),
    optShelters: document.getElementById("opt-shelters"),
    lblLandscapes: document.getElementById("lbl-landscapes"),
    lblPlatinum: document.getElementById("lbl-platinum"),
    lblShelters: document.getElementById("lbl-shelters"),
    constraintsHeading: document.getElementById("constraints-heading"),
    constraintsSummary: document.getElementById("constraints-summary"),
    constraintsClearBtn: document.getElementById("constraints-clear-btn"),
    constraintsBody: document.getElementById("constraints-body"),
    constraintsSearch: document.getElementById("constraints-search"),
    constraintsSearchResults: document.getElementById("constraints-search-results"),
    lblForcedComponents: document.getElementById("lbl-forced-components"),
    forcedComponentsGrid: document.getElementById("forced-components-grid"),
    lblForcedItems: document.getElementById("lbl-forced-items"),
    forcedItemsList: document.getElementById("forced-items-list"),
    lblVetoedItems: document.getElementById("lbl-vetoed-items"),
    vetoedItemsList: document.getElementById("vetoed-items-list"),
    historyToggleBtn: document.getElementById("history-toggle-btn"),
    historyToggleLabel: document.getElementById("history-toggle-label"),
    historyPanel: document.getElementById("history-panel"),
    historyHeading: document.getElementById("history-heading"),
    historyTabAll: document.getElementById("history-tab-all"),
    historyTabFavs: document.getElementById("history-tab-favs"),
    historyClearBtn: document.getElementById("history-clear-btn"),
    historyList: document.getElementById("history-list"),
    shareKingdomBtn: document.getElementById("share-kingdom-btn"),
    shareKingdomLabel: document.getElementById("share-kingdom-label"),
    errorBanner: document.getElementById("error-banner"),
    emptyState: document.getElementById("empty-state"),
    emptyTitle: document.getElementById("empty-title"),
    emptyDesc: document.getElementById("empty-desc"),
    kingdomSection: document.getElementById("kingdom-section"),
    kingdomHeading: document.getElementById("kingdom-heading"),
    kingdomGrid: document.getElementById("kingdom-grid"),
    landscapesSection: document.getElementById("landscapes-section"),
    landscapesHeading: document.getElementById("landscapes-heading"),
    landscapesGrid: document.getElementById("landscapes-grid"),
    componentsSection: document.getElementById("components-section"),
    componentsHeading: document.getElementById("components-heading"),
    componentsContainer: document.getElementById("components-container"),
    footerCredit: document.getElementById("footer-credit"),
    noticesOpenBtn: document.getElementById("notices-open-btn"),
    footerGithubLink: document.getElementById("footer-github-link"),
    noticesModal: document.getElementById("notices-modal"),
    noticesModalTitle: document.getElementById("notices-modal-title"),
    noticesModalContent: document.getElementById("notices-modal-content"),
    noticesCloseBtn: document.getElementById("notices-close-btn"),
    modal: document.getElementById("card-modal"),
    modalBox: document.getElementById("modal-card-box"),
    modalImg: document.getElementById("modal-img"),
    modalTitle: document.getElementById("modal-title"),
    modalCost: document.getElementById("modal-cost"),
    modalMeta: document.getElementById("modal-meta"),
    modalRules: document.getElementById("modal-rules"),
    modalCloseBtn: document.getElementById("modal-close-btn")
  };

  function lang() {
    return state.settings.lang;
  }

  function tr(key, params) {
    return window.t(lang(), key, params);
  }

  function groupName(groupId) {
    const g = groupMap.get(groupId);
    return g ? g[lang()] || g.en : groupId;
  }

  function formatCostHTML(cost) {
    if (!cost) return "";
    const parts = [];
    if (cost.coins > 0 || (cost.potion === 0 && cost.debt === 0)) {
      parts.push(
        `<span class="cost-coin" title="Coins"><img class="cost-icon-bg" src="${EL_ICON_BASE}/coin.png" alt="" aria-hidden="true" /><span class="cost-num">${cost.coins}</span></span>`
      );
    }
    if (cost.potion > 0) {
      parts.push(
        `<span class="cost-potion" title="Potion"><img class="cost-potion-img" src="${EL_ICON_BASE}/potion.png" alt="Potion" /></span>`
      );
    }
    if (cost.debt > 0) {
      parts.push(
        `<span class="cost-debt" title="Debt"><img class="cost-icon-bg" src="${EL_ICON_BASE}/debt_130.png" alt="" aria-hidden="true" /><span class="cost-num">${cost.debt}</span></span>`
      );
    }
    return parts.join("");
  }

  function primaryCardType(types) {
    if (!types || !types.length) return "Action";
    const priority = ["Night", "Duration", "Reaction", "Reserve", "Treasure", "Victory", "Action"];
    for (const p of priority) {
      if (types.includes(p)) return p;
    }
    return types[0];
  }

  function translateTypes(types) {
    return (types || []).map((tp) => tr(`types.${tp}`)).join(" – ");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatRulesHTML(textObj) {
    const raw = textObj ? textObj[lang()] || textObj.en || "" : "";
    if (!raw) return "";
    return raw
      .split("\n")
      .map((line) => (line.trim() === "---" ? '<hr class="rules-divider" />' : `<div>${escapeHtml(line)}</div>`))
      .join("");
  }

  function updateStaticTranslations() {
    document.documentElement.lang = lang();
    document.title = tr("appTitle");
    els.appTitle.textContent = tr("appTitle");
    els.headerGenLabel.textContent = tr("generateBtn");
    els.expHeading.textContent = tr("expansionsHeading");
    els.expSubHeading.textContent = tr("expansionsSubHeading");
    els.btnSelectAll.textContent = tr("selectAll");
    els.btnSelectNone.textContent = tr("selectNone");
    els.promoHeading.textContent = tr("promoHeading");
    els.btnPromoAll.textContent = tr("promoAll");
    els.btnPromoNone.textContent = tr("promoNone");

    els.lblLandscapes.textContent = tr("landscapesLabel");
    document.getElementById("opt-ls-random").textContent = tr("landscapesRandom");
    document.getElementById("opt-ls-0").textContent = tr("landscapes0");
    document.getElementById("opt-ls-1").textContent = tr("landscapes1");
    document.getElementById("opt-ls-2").textContent = tr("landscapes2");

    els.lblPlatinum.textContent = tr("platinumLabel");
    els.lblShelters.textContent = tr("sheltersLabel");
    document.querySelectorAll(".opt-rule-official").forEach((o) => (o.textContent = tr("ruleOfficial")));
    document.querySelectorAll(".opt-rule-always").forEach((o) => (o.textContent = tr("ruleAlways")));
    document.querySelectorAll(".opt-rule-never").forEach((o) => (o.textContent = tr("ruleNever")));

    els.displayMenuBtn.title = tr("cardDisplayLabel");
    els.displayMenuBtn.setAttribute("aria-label", tr("cardDisplayLabel"));
    els.sortMenuBtn.title = tr("sortByLabel");
    els.sortMenuBtn.setAttribute("aria-label", tr("sortByLabel"));
    document.getElementById("opt-sort-cost").textContent = tr("sortCost");
    document.getElementById("opt-sort-name").textContent = tr("sortName");
    document.getElementById("opt-sort-exp").textContent = tr("sortExpansion");
    document.getElementById("opt-disp-full").textContent = tr("cardDisplayFull");
    document.getElementById("opt-disp-art").textContent = tr("cardDisplayArt");
    document.getElementById("opt-disp-art-text").textContent = tr("cardDisplayArtText");
    document.getElementById("opt-disp-text").textContent = tr("cardDisplayText");
    document.getElementById("opt-disp-title").textContent = tr("cardDisplayTitle");
    renderSetupCollapse();
    renderToolbarMenus();

    els.constraintsHeading.textContent = tr("constraintsHeading");
    els.constraintsClearBtn.textContent = tr("constraintsClearAll");
    els.constraintsSearch.placeholder = tr("constraintsSearchPlaceholder");
    els.lblForcedComponents.textContent = tr("constraintsComponentsLabel");
    els.lblForcedItems.textContent = tr("constraintsForcedLabel");
    els.lblVetoedItems.textContent = tr("constraintsVetoedLabel");
    els.historyHeading.textContent = tr("historyHeading");
    els.historyClearBtn.textContent = tr("historyClear");
    els.shareKingdomLabel.textContent = tr("shareKingdom");
    renderConstraints();
    renderHistory();

    els.emptyTitle.textContent = tr("emptyStateTitle");
    els.emptyDesc.textContent = tr("emptyStateDesc");
    els.kingdomHeading.textContent = tr("kingdomHeading");
    els.landscapesHeading.textContent = tr("landscapesSectionHeading");
    els.componentsHeading.textContent = tr("componentsHeading");
    els.footerCredit.textContent = tr("footerCredit");
    els.noticesOpenBtn.textContent = tr("footerNotices");
    els.footerGithubLink.textContent = tr("footerGithub");
    els.noticesModalTitle.textContent = tr("noticesModalTitle");
    els.noticesCloseBtn.textContent = tr("close");
    els.modalCloseBtn.textContent = tr("close");

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === lang());
    });
  }

  function getAllPromoItems() {
    const promos = window.DOMINION_DATA.sets.promos;
    if (!promos) return [];
    return [
      ...(promos.cards || []).map((c) => ({ ...c, isLandscape: false })),
      ...(promos.landscapes || []).map((l) => ({ ...l, isLandscape: true }))
    ];
  }

  function renderPoolSummary() {
    const enabledCount = Object.values(state.settings.selection).filter((s) => s.enabled).length;
    const pool = window.DOMINION_GENERATOR.buildPool(
      state.settings.selection,
      state.settings.enabledPromos
    );
    const c = getConstraints();
    const forcedCount = c.forcedCards.length + c.forcedLandscapes.length + c.forcedComponents.length;
    const vetoedCount = c.vetoedItems.length;
    let summary = tr("selectedCount", {
      count: enabledCount,
      cards: pool.cards.length
    });
    if (forcedCount > 0 || vetoedCount > 0) {
      summary += ` · ${tr("constraintsSummary", { forced: forcedCount, vetoed: vetoedCount })}`;
    }
    els.poolSummary.textContent = summary;
  }

  function renderPromoPanel() {
    const promoEnabled = Boolean(state.settings.selection.promos?.enabled);
    if (!promoEnabled || !state.promoPanelOpen) {
      els.promoPanel.classList.add("hidden");
      return;
    }

    els.promoPanel.classList.remove("hidden");
    els.promoGrid.innerHTML = "";
    const enabledSet = new Set(state.settings.enabledPromos || []);
    const allItems = getAllPromoItems();

    for (const item of allItems) {
      const checked = enabledSet.has(item.shortId);
      const label = document.createElement("label");
      label.className = `promo-item${checked ? " checked" : ""}`;

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = checked;
      cb.addEventListener("change", () => {
        if (cb.checked) {
          enabledSet.add(item.shortId);
        } else {
          enabledSet.delete(item.shortId);
        }
        state.settings.enabledPromos = Array.from(enabledSet);
        window.DOMINION_STORAGE.saveSettings(state.settings);
        renderExpansions();
      });

      const nameSpan = document.createElement("span");
      nameSpan.textContent = item.name[lang()] || item.name.en;

      label.append(cb, nameSpan);
      if (item.isLandscape && item.kind) {
        const tag = document.createElement("span");
        tag.className = "promo-kind-tag";
        tag.textContent = tr(`kinds.${item.kind}`);
        label.appendChild(tag);
      }

      els.promoGrid.appendChild(label);
    }
  }

  function renderExpansions() {
    els.expGrid.innerHTML = "";
    const allPromos = getAllPromoItems();
    const enabledPromoCount = (state.settings.enabledPromos || []).length;

    for (const group of window.DOMINION_DATA.groups) {
      const sel = state.settings.selection[group.id] || {
        enabled: false,
        edition: group.editions["2E"] ? "2E" : "1E"
      };
      const has2E = Boolean(group.editions["2E"]);

      const card = document.createElement("div");
      card.className = `exp-card${sel.enabled ? " enabled" : ""}`;

      const top = document.createElement("label");
      top.className = "exp-top";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = sel.enabled;
      cb.addEventListener("change", () => {
        state.settings.selection[group.id] = { ...sel, enabled: cb.checked };
        if (group.id === "promos" && cb.checked) {
          state.promoPanelOpen = true;
        }
        window.DOMINION_STORAGE.saveSettings(state.settings);
        renderExpansions();
      });

      const iconImg = document.createElement("img");
      iconImg.className = "exp-icon";
      iconImg.alt = "";
      iconImg.setAttribute("aria-hidden", "true");
      const iconKey = group.id === "base" ? "baseset" : group.id;
      iconImg.src = `${SET_ICON_BASE}/${iconKey}-small.png`;
      iconImg.onerror = () => {
        iconImg.style.display = "none";
      };

      const nameSpan = document.createElement("span");
      nameSpan.className = "exp-name";
      nameSpan.textContent = group[lang()] || group.en;

      const yearSpan = document.createElement("span");
      yearSpan.className = "exp-year";
      yearSpan.textContent = group.year;

      top.append(cb, iconImg, nameSpan, yearSpan);
      card.appendChild(top);

      if (has2E) {
        const pills = document.createElement("div");
        pills.className = "edition-pills";
        const choices = [
          { val: "1E", label: tr("edition1E") },
          { val: "2E", label: tr("edition2E") },
          { val: "both", label: tr("editionBoth") }
        ];
        for (const ch of choices) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `edition-pill${sel.edition === ch.val ? " active" : ""}`;
          btn.textContent = ch.label;
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            state.settings.selection[group.id] = { enabled: true, edition: ch.val };
            window.DOMINION_STORAGE.saveSettings(state.settings);
            renderExpansions();
          });
          pills.appendChild(btn);
        }
        card.appendChild(pills);
      } else if (group.id === "promos") {
        const pills = document.createElement("div");
        pills.className = "edition-pills";
        const cfgBtn = document.createElement("button");
        cfgBtn.type = "button";
        cfgBtn.className = `edition-pill${sel.enabled && state.promoPanelOpen ? " active" : ""}`;
        cfgBtn.textContent = tr("promoConfigure", {
          selected: enabledPromoCount,
          total: allPromos.length
        });
        cfgBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!sel.enabled) {
            state.settings.selection.promos = { enabled: true, edition: "1E" };
            state.promoPanelOpen = true;
            window.DOMINION_STORAGE.saveSettings(state.settings);
          } else {
            state.promoPanelOpen = !state.promoPanelOpen;
          }
          renderExpansions();
        });
        pills.appendChild(cfgBtn);
        card.appendChild(pills);
      }

      els.expGrid.appendChild(card);
    }
    renderPromoPanel();
    renderPoolSummary();
  }

  function renderSetupCollapse() {
    els.setupBody.classList.toggle("hidden", !state.setupOpen);
    els.setupToggleBtn.setAttribute("aria-expanded", String(state.setupOpen));
    els.setupToggleBtn.classList.toggle("active", state.setupOpen);
    els.setupToggleLabel.textContent = state.setupOpen
      ? tr("setupToggleHide")
      : tr("setupToggleShow");
  }

  function renderToolbarMenus() {
    const curDisplay = state.settings.options.cardDisplay || "full";
    const curSort = state.settings.options.sortBy || "cost";

    const displayKeyMap = {
      full: "cardDisplayFull",
      art: "cardDisplayArt",
      "art-text": "cardDisplayArtText",
      text: "cardDisplayText",
      title: "cardDisplayTitle"
    };
    const sortKeyMap = {
      cost: "sortCost",
      name: "sortName",
      expansion: "sortExpansion"
    };

    els.displayMenuLabel.textContent = tr(displayKeyMap[curDisplay] || "cardDisplayFull");
    els.displayMenuList.classList.toggle("hidden", state.openMenu !== "display");
    els.displayMenuBtn.setAttribute("aria-expanded", String(state.openMenu === "display"));
    els.displayMenuList.querySelectorAll(".dropdown-item").forEach((btn) => {
      const active = btn.dataset.display === curDisplay;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });

    els.sortMenuLabel.textContent = tr(sortKeyMap[curSort] || "sortCost");
    els.sortMenuList.classList.toggle("hidden", state.openMenu !== "sort");
    els.sortMenuBtn.setAttribute("aria-expanded", String(state.openMenu === "sort"));
    els.sortMenuList.querySelectorAll(".dropdown-item").forEach((btn) => {
      const active = btn.dataset.sort === curSort;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  function getCardDisplayFlags() {
    const mode = state.settings.options.cardDisplay || "full";
    return {
      mode,
      showImage: mode === "full" || mode === "art" || mode === "art-text",
      isArtOnly: mode === "art" || mode === "art-text",
      showText: mode === "art-text" || mode === "text"
    };
  }

  function attachImageWithFallback(img, item) {
    const candidates = [];
    if (item.img) candidates.push(item.img);
    if (item.setId && item.shortId) {
      const prefix = item.kind ? `${item.kind}_` : "";
      if (item.setId.endsWith("2")) {
        const base = item.setId.slice(0, -1);
        candidates.push(`${CARD_IMG_BASE}/${item.setId}add/${item.setId}add_${prefix}${item.shortId}.jpg`);
        candidates.push(`${CARD_IMG_BASE}/${base}/${base}_${prefix}${item.shortId}.jpg`);
      }
    }
    const unique = [...new Set(candidates)];
    let idx = 0;
    img.style.display = "block";
    img.onerror = () => {
      idx += 1;
      if (idx < unique.length) {
        img.src = unique[idx];
      } else {
        img.style.display = "none";
      }
    };
    if (unique.length) img.src = unique[0];
  }

  function createCardElement(card, index, { isSpecial = false, specialBadge = null } = {}) {
    const isLocked = !isSpecial && state.lockedShortIds.has(card.shortId);
    const { showImage, isArtOnly, showText } = getCardDisplayFlags();
    const pType = primaryCardType(card.types);
    const cardTitle = card.name[lang()] || card.name.en;
    const setLabel = groupName(card.groupId);

    const tile = document.createElement("article");
    tile.className = `card-tile${showImage ? "" : " mode-none"} accent-${pType}${isLocked ? " locked" : ""}`;

    const header = document.createElement("div");
    header.className = "card-header";
    header.title = tr("zoomCard");
    header.addEventListener("click", () => openModal(card, false, specialBadge));

    if (specialBadge) {
      const badgeEl = document.createElement("div");
      badgeEl.innerHTML = `<span class="kind-badge">${escapeHtml(specialBadge)}</span>`;
      header.appendChild(badgeEl);
    }

    const titleRow = document.createElement("div");
    titleRow.className = "card-title-row";
    titleRow.innerHTML = `
      <div class="card-name">${escapeHtml(cardTitle)}</div>
      <div class="card-cost">${formatCostHTML(card.cost)}</div>
    `;
    header.appendChild(titleRow);

    tile.appendChild(header);

    if (showImage) {
      const artWrap = document.createElement("div");
      artWrap.className = `card-art-wrap${isArtOnly ? " art-only" : ""}`;
      artWrap.title = tr("zoomCard");
      artWrap.addEventListener("click", () => openModal(card, false, specialBadge));

      // Styled fallback behind image
      const fallback = document.createElement("div");
      fallback.className = `card-fallback type-${pType}`;
      fallback.innerHTML = `
        <div class="fallback-title">${escapeHtml(cardTitle)}</div>
        <div class="fallback-emblem">♛</div>
        <div class="fallback-types">${escapeHtml(translateTypes(card.types))}</div>
      `;
      artWrap.appendChild(fallback);

      const img = document.createElement("img");
      img.loading = "lazy";
      img.alt = cardTitle;
      img.style.position = "relative";
      img.style.zIndex = "1";
      attachImageWithFallback(img, card);
      artWrap.appendChild(img);
      tile.appendChild(artWrap);
    }

    const meta = document.createElement("div");
    meta.className = "card-meta";
    if (!showImage) {
      meta.style.cursor = "pointer";
      meta.title = tr("zoomCard");
      meta.addEventListener("click", () => openModal(card, false, specialBadge));
    }

    // Card types are always shown below the image
    const typesEl = document.createElement("div");
    typesEl.className = "card-types-line";
    typesEl.textContent = translateTypes(card.types);
    meta.appendChild(typesEl);

    if (showText) {
      const rulesHtml = formatRulesHTML(card.text);
      if (rulesHtml) {
        const rulesEl = document.createElement("div");
        rulesEl.className = "card-rules-text";
        rulesEl.innerHTML = rulesHtml;
        meta.appendChild(rulesEl);
      }
    }

    const subRow = document.createElement("div");
    subRow.className = "card-sub-row";
    subRow.innerHTML = `<span class="card-set-badge" title="${escapeHtml(setLabel)}">${escapeHtml(setLabel)}</span>`;

    if (!isSpecial) {
      const actions = document.createElement("div");
      actions.className = "card-actions";

      const lockBtn = document.createElement("button");
      lockBtn.type = "button";
      lockBtn.className = `icon-btn${isLocked ? " active" : ""}`;
      lockBtn.title = isLocked ? tr("unlockCard") : tr("lockCard");
      lockBtn.textContent = isLocked ? "🔒" : "🔓";
      lockBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.lockedShortIds.has(card.shortId)) {
          state.lockedShortIds.delete(card.shortId);
        } else {
          state.lockedShortIds.add(card.shortId);
        }
        renderKingdom();
      });

      const rerollBtn = document.createElement("button");
      rerollBtn.type = "button";
      rerollBtn.className = "icon-btn";
      rerollBtn.title = tr("rerollCard");
      rerollBtn.textContent = "🎲";
      rerollBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const realIdx = state.kingdom.cards.findIndex((c) => c.shortId === card.shortId);
        if (realIdx !== -1) {
          state.lockedShortIds.delete(card.shortId);
          state.kingdom = window.DOMINION_GENERATOR.rerollCard(
            state.kingdom,
            realIdx,
            state.settings.selection,
            state.settings.enabledPromos,
            state.settings.constraints
          );
          renderKingdom();
        }
      });

      const vetoBtn = document.createElement("button");
      vetoBtn.type = "button";
      vetoBtn.className = "icon-btn icon-btn-veto";
      vetoBtn.title = tr("vetoCard");
      vetoBtn.textContent = "🚫";
      vetoBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        addVetoItem(card.shortId);
        const realIdx = state.kingdom.cards.findIndex((c) => c.shortId === card.shortId);
        if (realIdx !== -1) {
          state.lockedShortIds.delete(card.shortId);
          state.kingdom = window.DOMINION_GENERATOR.rerollCard(
            state.kingdom,
            realIdx,
            state.settings.selection,
            state.settings.enabledPromos,
            state.settings.constraints
          );
          renderKingdom();
        }
      });

      actions.append(lockBtn, rerollBtn, vetoBtn);
      subRow.appendChild(actions);
    }

    meta.appendChild(subRow);
    tile.appendChild(meta);
    return tile;
  }

  function createLandscapeElement(ls) {
    const { showImage, isArtOnly, showText } = getCardDisplayFlags();
    const tile = document.createElement("article");
    tile.className = `landscape-tile${showImage ? "" : " mode-none"}`;

    const title = ls.name[lang()] || ls.name.en;
    const kindLabel = tr(`kinds.${ls.kind}`);
    const setLabel = groupName(ls.groupId);
    const costHtml = ls.cost && (ls.cost.coins > 0 || ls.cost.debt > 0 || ls.cost.potion > 0)
      ? formatCostHTML(ls.cost)
      : "";

    const header = document.createElement("div");
    header.className = "card-header";
    header.title = tr("zoomCard");
    header.addEventListener("click", () => openModal(ls, true, kindLabel));
    header.innerHTML = `
      <div class="card-title-row">
        <div class="card-name">${escapeHtml(title)}</div>
        <div class="card-cost">${costHtml}</div>
      </div>
    `;
    tile.appendChild(header);

    if (showImage) {
      const artWrap = document.createElement("div");
      artWrap.className = `landscape-art-wrap${isArtOnly ? " art-only" : ""}`;
      artWrap.title = tr("zoomCard");
      artWrap.addEventListener("click", () => openModal(ls, true, kindLabel));

      const fallback = document.createElement("div");
      fallback.className = "card-fallback";
      fallback.innerHTML = `
        <div class="fallback-title">${escapeHtml(title)}</div>
        <div class="fallback-types">${escapeHtml(kindLabel)}</div>
      `;
      artWrap.appendChild(fallback);

      const img = document.createElement("img");
      img.loading = "lazy";
      img.alt = title;
      img.style.position = "relative";
      img.style.zIndex = "1";
      attachImageWithFallback(img, ls);
      artWrap.appendChild(img);
      tile.appendChild(artWrap);
    }

    const meta = document.createElement("div");
    meta.className = "card-meta";
    if (!showImage) {
      meta.style.cursor = "pointer";
      meta.title = tr("zoomCard");
      meta.addEventListener("click", () => openModal(ls, true, kindLabel));
    }

    const rulesHtml = showText ? formatRulesHTML(ls.text) : "";

    meta.innerHTML = `
      <div class="card-types-line">${escapeHtml(kindLabel)}</div>
      ${rulesHtml ? `<div class="card-rules-text">${rulesHtml}</div>` : ""}
      ${
        ls.traitTarget
          ? `<div class="trait-note">${escapeHtml(tr("traitTarget"))}: <strong>${escapeHtml(ls.traitTarget.name[lang()] || ls.traitTarget.name.en)}</strong></div>`
          : ""
      }
      ${
        ls.obeliskTarget
          ? `<div class="trait-note">${escapeHtml(tr("obeliskTarget"))}: <strong>${escapeHtml(ls.obeliskTarget.name[lang()] || ls.obeliskTarget.name.en)}</strong></div>`
          : ""
      }
      <div class="card-sub-row">
        <span class="card-set-badge">${escapeHtml(setLabel)}</span>
      </div>
    `;

    tile.appendChild(meta);
    return tile;
  }

  function renderComponents(components) {
    els.componentsContainer.innerHTML = "";

    if (!components || components.length === 0) {
      els.componentsContainer.innerHTML = `
        <div class="basic-supply-note" style="margin-top:0;">${escapeHtml(tr("componentsNone"))}</div>
      `;
      return;
    }

    const list = document.createElement("ul");
    list.className = "components-flat-grid";

    for (const item of components) {
      const li = document.createElement("li");
      li.className = "comp-card";
      const sourceNames = (item.sources || [])
        .map((s) => s.name[lang()] || s.name.en)
        .join(", ");

      const iconHtml = item.iconImg
        ? `<img class="comp-icon-img" src="${escapeHtml(item.iconImg)}" alt="" aria-hidden="true" />`
        : escapeHtml(item.icon || "");

      const descText = item.desc[lang()] || item.desc.en;
      li.innerHTML = `
        <div class="comp-card-head">
          <div class="comp-icon" aria-hidden="true">${iconHtml}</div>
          <div class="comp-card-text">
            <div class="comp-name">${escapeHtml(item.name[lang()] || item.name.en)}</div>
            ${descText ? `<div class="comp-desc">${escapeHtml(descText)}</div>` : ""}
            ${sourceNames ? `<div class="comp-sources">${escapeHtml(tr("neededBy"))}: ${escapeHtml(sourceNames)}</div>` : ""}
          </div>
        </div>
      `;

      if (item.cardImages && item.cardImages.length > 0) {
        const thumbs = document.createElement("div");
        thumbs.className = "comp-card-thumbs";
        for (const ci of item.cardImages) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `comp-thumb-btn${ci.isLandscape ? " landscape" : ""}`;
          const ciTitle = ci.name[lang()] || ci.name.en;
          btn.title = `${ciTitle} — ${tr("zoomCard")}`;

          const img = document.createElement("img");
          img.alt = ciTitle;
          img.src = ci.img;
          img.onerror = () => {
            btn.style.display = "none";
          };

          const cap = document.createElement("span");
          cap.className = "comp-thumb-caption";
          cap.textContent = ciTitle;

          btn.append(img, cap);
          btn.addEventListener("click", () =>
            openModal({ name: ci.name, img: ci.img }, Boolean(ci.isLandscape), item.name[lang()] || item.name.en)
          );
          thumbs.appendChild(btn);
        }
        li.appendChild(thumbs);
      }

      list.appendChild(li);
    }

    els.componentsContainer.appendChild(list);

    const basicNote = document.createElement("div");
    basicNote.className = "basic-supply-note";
    basicNote.innerHTML = `<strong>${escapeHtml(tr("basicSupplyTitle"))}:</strong> ${escapeHtml(tr("basicSupplyDesc"))}`;
    els.componentsContainer.appendChild(basicNote);
  }

  function renderKingdom() {
    if (!state.kingdom) {
      els.emptyState.classList.remove("hidden");
      els.kingdomSection.classList.add("hidden");
      els.landscapesSection.classList.add("hidden");
      els.componentsSection.classList.add("hidden");
      return;
    }

    els.emptyState.classList.add("hidden");
    els.kingdomSection.classList.remove("hidden");
    els.componentsSection.classList.remove("hidden");

    // 10 Kingdom Cards
    const sorted = window.DOMINION_GENERATOR.sortCards(
      state.kingdom.cards,
      state.settings.options.sortBy,
      lang()
    );
    els.kingdomGrid.innerHTML = "";
    sorted.forEach((card, idx) => {
      els.kingdomGrid.appendChild(createCardElement(card, idx));
    });

    // Landscapes & Special Setup Cards (Bane, Ferryman, Way of the Mouse, Riverboat, Approaching Army, Druid Boons)
    const hasSpecials =
      (state.kingdom.landscapes && state.kingdom.landscapes.length > 0) ||
      state.kingdom.bane ||
      state.kingdom.ferrymanCard ||
      state.kingdom.mouseCard ||
      state.kingdom.riverboatCard ||
      state.kingdom.approachingArmyCard ||
      (state.kingdom.druidBoons && state.kingdom.druidBoons.length > 0);

    if (hasSpecials) {
      els.landscapesSection.classList.remove("hidden");
      els.landscapesGrid.innerHTML = "";

      for (const ls of state.kingdom.landscapes || []) {
        els.landscapesGrid.appendChild(createLandscapeElement(ls));
      }
      if (state.kingdom.bane) {
        els.landscapesGrid.appendChild(
          createCardElement(state.kingdom.bane, -1, {
            isSpecial: true,
            specialBadge: tr("baneLabel")
          })
        );
      }
      if (state.kingdom.ferrymanCard) {
        els.landscapesGrid.appendChild(
          createCardElement(state.kingdom.ferrymanCard, -1, {
            isSpecial: true,
            specialBadge: tr("ferrymanLabel")
          })
        );
      }
      if (state.kingdom.mouseCard) {
        els.landscapesGrid.appendChild(
          createCardElement(state.kingdom.mouseCard, -1, {
            isSpecial: true,
            specialBadge: tr("mouseLabel")
          })
        );
      }
      if (state.kingdom.riverboatCard) {
        els.landscapesGrid.appendChild(
          createCardElement(state.kingdom.riverboatCard, -1, {
            isSpecial: true,
            specialBadge: tr("riverboatLabel")
          })
        );
      }
      if (state.kingdom.approachingArmyCard) {
        els.landscapesGrid.appendChild(
          createCardElement(state.kingdom.approachingArmyCard, -1, {
            isSpecial: true,
            specialBadge: tr("approachingArmyLabel")
          })
        );
      }
      for (const boon of state.kingdom.druidBoons || []) {
        els.landscapesGrid.appendChild(
          createLandscapeElement({
            ...boon,
            kind: "boon",
            groupId: "nocturne",
            cost: { coins: 0, potion: 0, debt: 0 }
          })
        );
      }
    } else {
      els.landscapesSection.classList.add("hidden");
    }

    renderComponents(state.kingdom.components);
  }

  function openModal(item, isLandscape, badge) {
    els.modalBox.classList.toggle("landscape-modal", Boolean(isLandscape));
    els.modalImg.alt = item.name[lang()] || item.name.en;
    attachImageWithFallback(els.modalImg, item);

    const title = item.name[lang()] || item.name.en;
    const otherLang = lang() === "en" ? "de" : "en";
    const otherName = item.name[otherLang];
    els.modalTitle.textContent = otherName && otherName !== title ? `${title} (${otherName})` : title;
    els.modalCost.innerHTML = item.cost ? formatCostHTML(item.cost) : "";

    const metaParts = [];
    if (badge) metaParts.push(badge);
    if (item.groupId) metaParts.push(`${tr("expansionLabel")}: ${groupName(item.groupId)}`);
    if (item.types && item.types.length) metaParts.push(`${tr("typesLabel")}: ${translateTypes(item.types)}`);
    els.modalMeta.textContent = metaParts.join("  •  ");

    const rulesHtml = formatRulesHTML(item.text);
    if (rulesHtml) {
      els.modalRules.innerHTML = rulesHtml;
      els.modalRules.classList.remove("hidden");
    } else {
      els.modalRules.innerHTML = "";
      els.modalRules.classList.add("hidden");
    }

    els.modal.classList.add("open");
  }

  function closeModal() {
    els.modal.classList.remove("open");
  }

  function formatInlineMarkdown(raw) {
    let html = escapeHtml(raw);
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
    html = html.replace(/&lt;(https?:\/\/[^&\s]+)&gt;/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    return html;
  }

  function renderMarkdownToHtml(md) {
    const lines = String(md || "").replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    let inCode = false;
    let codeBuf = [];
    let inList = false;
    let paraBuf = [];

    const flushPara = () => {
      if (paraBuf.length) {
        out.push(`<p>${formatInlineMarkdown(paraBuf.join(" "))}</p>`);
        paraBuf = [];
      }
    };
    const closeList = () => {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
    };

    for (const line of lines) {
      if (inCode) {
        if (/^```/.test(line.trim())) {
          out.push(`<pre><code>${escapeHtml(codeBuf.join("\n"))}</code></pre>`);
          codeBuf = [];
          inCode = false;
        } else {
          codeBuf.push(line);
        }
        continue;
      }

      if (/^```/.test(line.trim())) {
        flushPara();
        closeList();
        inCode = true;
        continue;
      }

      if (/^---+$/.test(line.trim())) {
        flushPara();
        closeList();
        out.push("<hr />");
        continue;
      }

      const heading = line.match(/^(#{1,3})\s+(.+)$/);
      if (heading) {
        flushPara();
        closeList();
        const level = Math.min(heading[1].length + 2, 5);
        out.push(`<h${level}>${formatInlineMarkdown(heading[2].trim())}</h${level}>`);
        continue;
      }

      const bullet = line.match(/^\s*-\s+(.+)$/);
      if (bullet) {
        flushPara();
        if (!inList) {
          out.push("<ul>");
          inList = true;
        }
        out.push(`<li>${formatInlineMarkdown(bullet[1].trim())}</li>`);
        continue;
      }

      if (!line.trim()) {
        flushPara();
        closeList();
        continue;
      }

      paraBuf.push(line.trim());
    }

    flushPara();
    closeList();
    if (inCode && codeBuf.length) {
      out.push(`<pre><code>${escapeHtml(codeBuf.join("\n"))}</code></pre>`);
    }
    return out.join("\n");
  }

  let noticesLoadedHtml = null;
  const NOTICES_FALLBACK =
    "## Dominion Game Assets & Rules Text (All Rights Reserved)\n\n" +
    "*Dominion* and all of its expansions, card names, card rules texts, card artwork, player mats, tokens, and expansion icons are © **Rio Grande Games** / **ASS Altenburger**.\n\n" +
    "- This project is an **unofficial, non-commercial fan tool**.\n" +
    "- No copyrighted card images, icons, or mats are bundled in this repository; assets are loaded at runtime from upstream sources:\n" +
    "- [blakevanlan/KingdomCreator](https://github.com/blakevanlan/KingdomCreator) (MIT License)\n" +
    "- [sumpfork/dominiontabs](https://github.com/sumpfork/dominiontabs) (MIT License, with Rio Grande Games non-commercial exception)";

  async function openNoticesModal() {
    els.noticesModal.classList.add("open");
    if (noticesLoadedHtml !== null) {
      els.noticesModalContent.innerHTML = noticesLoadedHtml;
      return;
    }
    els.noticesModalContent.innerHTML = "<p>Loading…</p>";
    try {
      const resp = await fetch("THIRD_PARTY_NOTICES.md");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      noticesLoadedHtml = renderMarkdownToHtml(await resp.text());
    } catch {
      noticesLoadedHtml = renderMarkdownToHtml(NOTICES_FALLBACK);
    }
    els.noticesModalContent.innerHTML = noticesLoadedHtml;
  }

  function closeNoticesModal() {
    els.noticesModal.classList.remove("open");
  }

  function getConstraints() {
    if (!state.settings.constraints) {
      state.settings.constraints = { forcedCards: [], forcedLandscapes: [], forcedComponents: [], vetoedItems: [] };
    }
    return state.settings.constraints;
  }

  function addForcedItem(shortId, isLandscape) {
    const c = getConstraints();
    c.vetoedItems = c.vetoedItems.filter((id) => id !== shortId);
    const list = isLandscape ? c.forcedLandscapes : c.forcedCards;
    if (!list.includes(shortId)) list.push(shortId);
    window.DOMINION_STORAGE.saveSettings(state.settings);
    renderConstraints();
    renderConstraintSearchResults();
  }

  function removeForcedItem(shortId) {
    const c = getConstraints();
    c.forcedCards = c.forcedCards.filter((id) => id !== shortId);
    c.forcedLandscapes = c.forcedLandscapes.filter((id) => id !== shortId);
    window.DOMINION_STORAGE.saveSettings(state.settings);
    renderConstraints();
    renderConstraintSearchResults();
  }

  function addVetoItem(shortId) {
    const c = getConstraints();
    c.forcedCards = c.forcedCards.filter((id) => id !== shortId);
    c.forcedLandscapes = c.forcedLandscapes.filter((id) => id !== shortId);
    if (!c.vetoedItems.includes(shortId)) c.vetoedItems.push(shortId);
    window.DOMINION_STORAGE.saveSettings(state.settings);
    renderConstraints();
    renderConstraintSearchResults();
  }

  function removeVetoItem(shortId) {
    const c = getConstraints();
    c.vetoedItems = c.vetoedItems.filter((id) => id !== shortId);
    window.DOMINION_STORAGE.saveSettings(state.settings);
    renderConstraints();
    renderConstraintSearchResults();
  }

  function toggleForcedComponent(compId) {
    const c = getConstraints();
    if (c.forcedComponents.includes(compId)) {
      c.forcedComponents = c.forcedComponents.filter((id) => id !== compId);
    } else {
      c.forcedComponents.push(compId);
    }
    window.DOMINION_STORAGE.saveSettings(state.settings);
    renderConstraints();
  }

  function itemDisplayName(shortId) {
    const found = allItemsByShortId.get(shortId);
    if (found) return found.item.name[lang()] || found.item.name.en;
    const fc = window.DOMINION_GENERATOR.FORCE_COMPONENTS.find((f) => f.id === shortId);
    if (fc) return fc.label[lang()] || fc.label.en;
    return shortId;
  }

  function renderConstraints() {
    const c = getConstraints();
    const forcedCount = c.forcedCards.length + c.forcedLandscapes.length + c.forcedComponents.length;
    const vetoedCount = c.vetoedItems.length;

    els.constraintsClearBtn.classList.toggle("hidden", forcedCount === 0 && vetoedCount === 0);
    renderPoolSummary();

    if (forcedCount === 0 && vetoedCount === 0) {
      els.constraintsSummary.textContent = tr("constraintsSummaryNone");
      els.constraintsSummary.classList.remove("has-active");
    } else {
      els.constraintsSummary.textContent = tr("constraintsSummary", { forced: forcedCount, vetoed: vetoedCount });
      els.constraintsSummary.classList.add("has-active");
    }

    // Force Components toggle chips
    els.forcedComponentsGrid.innerHTML = "";
    for (const fc of window.DOMINION_GENERATOR.FORCE_COMPONENTS) {
      const active = c.forcedComponents.includes(fc.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `constraint-chip comp-chip${active ? " active-force" : ""}`;
      btn.textContent = `${active ? "✓ " : "+ "}${fc.label[lang()] || fc.label.en}`;
      btn.addEventListener("click", () => toggleForcedComponent(fc.id));
      els.forcedComponentsGrid.appendChild(btn);
    }

    // Active forced cards & landscapes
    els.forcedItemsList.innerHTML = "";
    const forcedAll = [
      ...c.forcedCards.map((id) => ({ id, isLandscape: false })),
      ...c.forcedLandscapes.map((id) => ({ id, isLandscape: true }))
    ];
    if (!forcedAll.length) {
      els.forcedItemsList.innerHTML = `<span class="chip-empty">—</span>`;
    } else {
      for (const entry of forcedAll) {
        const chip = document.createElement("span");
        chip.className = "constraint-chip active-force";
        chip.innerHTML = `<span>${escapeHtml(itemDisplayName(entry.id))}</span>`;
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "chip-remove";
        rm.textContent = "×";
        rm.addEventListener("click", () => removeForcedItem(entry.id));
        chip.appendChild(rm);
        els.forcedItemsList.appendChild(chip);
      }
    }

    // Active vetoed items
    els.vetoedItemsList.innerHTML = "";
    if (!c.vetoedItems.length) {
      els.vetoedItemsList.innerHTML = `<span class="chip-empty">—</span>`;
    } else {
      for (const id of c.vetoedItems) {
        const chip = document.createElement("span");
        chip.className = "constraint-chip active-veto";
        chip.innerHTML = `<span>${escapeHtml(itemDisplayName(id))}</span>`;
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "chip-remove";
        rm.textContent = "×";
        rm.addEventListener("click", () => removeVetoItem(id));
        chip.appendChild(rm);
        els.vetoedItemsList.appendChild(chip);
      }
    }
  }

  function renderConstraintSearchResults() {
    const q = (els.constraintsSearch.value || "").trim().toLowerCase();
    if (!q) {
      els.constraintsSearchResults.classList.add("hidden");
      els.constraintsSearchResults.innerHTML = "";
      return;
    }

    const pool = window.DOMINION_GENERATOR.buildPool(state.settings.selection, state.settings.enabledPromos);
    const c = getConstraints();
    const candidates = [
      ...pool.cards.map((item) => ({ item, isLandscape: false })),
      ...pool.landscapes.map((item) => ({ item, isLandscape: true }))
    ];

    const matches = candidates
      .filter(({ item, isLandscape }) => {
        const en = (item.name.en || "").toLowerCase();
        const de = (item.name.de || "").toLowerCase();
        const setLabel = groupName(item.groupId).toLowerCase();
        const typeStr = isLandscape
          ? tr(`kinds.${item.kind}`).toLowerCase()
          : `${(item.types || []).join(" ").toLowerCase()} ${translateTypes(item.types).toLowerCase()}`;
        return en.includes(q) || de.includes(q) || setLabel.includes(q) || typeStr.includes(q);
      })
      .slice(0, 14);

    els.constraintsSearchResults.classList.remove("hidden");
    els.constraintsSearchResults.innerHTML = "";

    if (!matches.length) {
      els.constraintsSearchResults.innerHTML = `<div class="search-empty">${escapeHtml(tr("constraintsNoMatches"))}</div>`;
      return;
    }

    for (const { item, isLandscape } of matches) {
      const isForced = isLandscape
        ? c.forcedLandscapes.includes(item.shortId)
        : c.forcedCards.includes(item.shortId);
      const isVetoed = c.vetoedItems.includes(item.shortId);

      const row = document.createElement("div");
      row.className = "search-result-row";

      const title = item.name[lang()] || item.name.en;
      const sub = isLandscape ? `${tr(`kinds.${item.kind}`)} • ${groupName(item.groupId)}` : `${translateTypes(item.types)} • ${groupName(item.groupId)}`;
      row.innerHTML = `
        <div class="search-result-info">
          <span class="search-result-name">${escapeHtml(title)}</span>
          <span class="search-result-sub">${escapeHtml(sub)}</span>
        </div>
      `;

      const btns = document.createElement("div");
      btns.className = "search-result-btns";

      const fBtn = document.createElement("button");
      fBtn.type = "button";
      fBtn.className = `btn btn-ghost btn-xs${isForced ? " active-force-btn" : ""}`;
      fBtn.textContent = tr("constraintsForceBtn");
      fBtn.addEventListener("click", () => (isForced ? removeForcedItem(item.shortId) : addForcedItem(item.shortId, isLandscape)));

      const vBtn = document.createElement("button");
      vBtn.type = "button";
      vBtn.className = `btn btn-ghost btn-xs${isVetoed ? " active-veto-btn" : ""}`;
      vBtn.textContent = tr("constraintsVetoBtn");
      vBtn.addEventListener("click", () => (isVetoed ? removeVetoItem(item.shortId) : addVetoItem(item.shortId)));

      btns.append(fBtn, vBtn);
      row.appendChild(btns);
      els.constraintsSearchResults.appendChild(row);
    }
  }

  function updateShareHash(kingdom) {
    if (!kingdom || !window.history?.replaceState) return;
    try {
      const hash = window.DOMINION_STORAGE.encodeKingdomHash(kingdom);
      window.history.replaceState(null, "", hash);
    } catch {
      // Ignore in restricted environments
    }
  }

  function renderHistory() {
    const entries = window.DOMINION_STORAGE.loadHistory();
    const favCount = entries.filter((e) => e.favorite).length;

    els.historyToggleLabel.textContent = state.historyOpen
      ? tr("historyHide")
      : tr("historyShow", { count: entries.length });
    els.historyPanel.classList.toggle("hidden", !state.historyOpen);

    els.historyTabAll.textContent = tr("historyTabAll", { count: entries.length });
    els.historyTabFavs.textContent = tr("historyTabFavs", { count: favCount });
    els.historyTabAll.classList.toggle("active", state.historyFilter === "all");
    els.historyTabFavs.classList.toggle("active", state.historyFilter === "favs");
    els.historyClearBtn.classList.toggle("hidden", entries.length === favCount);

    const visible = state.historyFilter === "favs" ? entries.filter((e) => e.favorite) : entries;
    els.historyList.innerHTML = "";

    if (!visible.length) {
      const empty = document.createElement("div");
      empty.className = "history-empty";
      empty.textContent = state.historyFilter === "favs" ? tr("historyEmptyFavs") : tr("historyEmpty");
      els.historyList.appendChild(empty);
      return;
    }

    for (const entry of visible) {
      const row = document.createElement("div");
      row.className = `history-item${entry.favorite ? " is-fav" : ""}`;

      const dateStr = new Date(entry.createdAt).toLocaleString(lang() === "de" ? "de-DE" : "en-US", {
        dateStyle: "short",
        timeStyle: "short"
      });
      const cardNames = (entry.cards || []).map((sid) => itemDisplayName(sid)).join(", ");
      const lsNames = (entry.landscapes || []).map((l) => itemDisplayName(typeof l === "string" ? l : l.s)).join(", ");
      const expNames = (entry.expansions || []).map((gid) => groupName(gid)).join(" • ");

      row.innerHTML = `
        <div class="history-info">
          <div class="history-meta-row">
            <span class="history-date">${escapeHtml(dateStr)}</span>
            ${expNames ? `<span class="history-sets">${escapeHtml(expNames)}</span>` : ""}
          </div>
          <div class="history-cards">${escapeHtml(cardNames)}</div>
          ${lsNames ? `<div class="history-landscapes">${escapeHtml(lsNames)}</div>` : ""}
        </div>
      `;

      const actions = document.createElement("div");
      actions.className = "history-actions";

      const loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = "btn btn-sm";
      loadBtn.textContent = tr("historyRestore");
      loadBtn.addEventListener("click", () => {
        const restored = window.DOMINION_STORAGE.deserializeKingdom(entry);
        if (restored) {
          state.lockedShortIds.clear();
          state.kingdom = restored;
          updateShareHash(restored);
          renderKingdom();
        }
      });

      const favBtn = document.createElement("button");
      favBtn.type = "button";
      favBtn.className = `icon-btn${entry.favorite ? " active" : ""}`;
      favBtn.title = entry.favorite ? tr("historyUnpin") : tr("historyPin");
      favBtn.textContent = entry.favorite ? "★" : "☆";
      favBtn.addEventListener("click", () => {
        window.DOMINION_STORAGE.toggleHistoryFavorite(entry.id);
        renderHistory();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-btn icon-btn-veto";
      delBtn.title = tr("historyDelete");
      delBtn.textContent = "🗑";
      delBtn.addEventListener("click", () => {
        window.DOMINION_STORAGE.deleteHistoryEntry(entry.id);
        renderHistory();
      });

      actions.append(loadBtn, favBtn, delBtn);
      row.appendChild(actions);
      els.historyList.appendChild(row);
    }
  }

  function handleGenerate() {
    els.errorBanner.classList.add("hidden");
    const lockedCards = state.kingdom
      ? state.kingdom.cards.filter((c) => state.lockedShortIds.has(c.shortId))
      : [];

    const result = window.DOMINION_GENERATOR.generate(
      state.settings.selection,
      state.settings.options,
      lockedCards,
      state.settings.enabledPromos,
      state.settings.constraints
    );

    if (result.error) {
      const detail = result.detail ? itemDisplayName(result.detail) : "";
      els.errorBanner.textContent = tr(result.error, { detail });
      els.errorBanner.classList.remove("hidden");
      return;
    }

    const saved = window.DOMINION_STORAGE.addHistoryEntry(result);
    result.historyId = saved.id;
    state.kingdom = result;
    updateShareHash(result);
    renderKingdom();
    renderHistory();
  }

  function syncOptionControls() {
    els.optLandscapes.value = state.settings.options.landscapes;
    els.optPlatinum.value = state.settings.options.platinum;
    els.optShelters.value = state.settings.options.shelters;
    renderToolbarMenus();
  }

  function bindEvents() {
    // Language switcher
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.settings.lang = btn.dataset.lang;
        window.DOMINION_STORAGE.saveSettings(state.settings);
        updateStaticTranslations();
        renderExpansions();
        renderKingdom();
      });
    });

    // Generate button
    els.headerGenBtn.addEventListener("click", handleGenerate);

    // Quick selection presets
    els.btnSelectAll.addEventListener("click", () => {
      for (const g of window.DOMINION_DATA.groups) {
        const cur = state.settings.selection[g.id] || { edition: g.editions["2E"] ? "2E" : "1E" };
        state.settings.selection[g.id] = { ...cur, enabled: true };
      }
      window.DOMINION_STORAGE.saveSettings(state.settings);
      renderExpansions();
    });

    els.btnSelectNone.addEventListener("click", () => {
      for (const g of window.DOMINION_DATA.groups) {
        const cur = state.settings.selection[g.id] || { edition: g.editions["2E"] ? "2E" : "1E" };
        state.settings.selection[g.id] = { ...cur, enabled: false };
      }
      state.promoPanelOpen = false;
      window.DOMINION_STORAGE.saveSettings(state.settings);
      renderExpansions();
    });

    els.btnPromoAll.addEventListener("click", () => {
      state.settings.enabledPromos = getAllPromoItems().map((p) => p.shortId);
      window.DOMINION_STORAGE.saveSettings(state.settings);
      renderExpansions();
    });

    els.btnPromoNone.addEventListener("click", () => {
      state.settings.enabledPromos = [];
      window.DOMINION_STORAGE.saveSettings(state.settings);
      renderExpansions();
    });

    // Collapsible unified Kingdom Setup toggle
    els.setupToggleBtn.addEventListener("click", () => {
      state.setupOpen = !state.setupOpen;
      renderSetupCollapse();
    });

    // Kingdom toolbar dropdowns (Card Display & Sort By)
    els.displayMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.openMenu = state.openMenu === "display" ? null : "display";
      renderToolbarMenus();
    });

    els.displayMenuList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-display]");
      if (!btn) return;
      state.settings.options.cardDisplay = btn.dataset.display;
      state.openMenu = null;
      window.DOMINION_STORAGE.saveSettings(state.settings);
      renderToolbarMenus();
      renderKingdom();
    });

    els.sortMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.openMenu = state.openMenu === "sort" ? null : "sort";
      renderToolbarMenus();
    });

    els.sortMenuList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sort]");
      if (!btn) return;
      state.settings.options.sortBy = btn.dataset.sort;
      state.openMenu = null;
      window.DOMINION_STORAGE.saveSettings(state.settings);
      renderToolbarMenus();
      renderKingdom();
    });

    document.addEventListener("click", () => {
      if (state.openMenu) {
        state.openMenu = null;
        renderToolbarMenus();
      }
    });

    // Options
    els.optLandscapes.addEventListener("change", () => {
      state.settings.options.landscapes = els.optLandscapes.value;
      window.DOMINION_STORAGE.saveSettings(state.settings);
    });

    // Constraints search & clear
    els.constraintsClearBtn.addEventListener("click", () => {
      state.settings.constraints = { forcedCards: [], forcedLandscapes: [], forcedComponents: [], vetoedItems: [] };
      window.DOMINION_STORAGE.saveSettings(state.settings);
      renderConstraints();
      renderConstraintSearchResults();
    });

    els.constraintsSearch.addEventListener("input", renderConstraintSearchResults);

    // History panel & share link
    els.historyToggleBtn.addEventListener("click", () => {
      state.historyOpen = !state.historyOpen;
      renderHistory();
    });
    els.historyTabAll.addEventListener("click", () => {
      state.historyFilter = "all";
      renderHistory();
    });
    els.historyTabFavs.addEventListener("click", () => {
      state.historyFilter = "favs";
      renderHistory();
    });
    els.historyClearBtn.addEventListener("click", () => {
      window.DOMINION_STORAGE.clearHistory(true);
      renderHistory();
    });
    els.shareKingdomBtn.addEventListener("click", () => {
      if (!state.kingdom) return;
      updateShareHash(state.kingdom);
      const url = window.location.href;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
      els.shareKingdomLabel.textContent = tr("shareCopied");
      setTimeout(() => {
        els.shareKingdomLabel.textContent = tr("shareKingdom");
      }, 1800);
    });
    els.optPlatinum.addEventListener("change", () => {
      state.settings.options.platinum = els.optPlatinum.value;
      window.DOMINION_STORAGE.saveSettings(state.settings);
    });
    els.optShelters.addEventListener("change", () => {
      state.settings.options.shelters = els.optShelters.value;
      window.DOMINION_STORAGE.saveSettings(state.settings);
    });

    // Modal close & Escape menu close
    els.modalCloseBtn.addEventListener("click", closeModal);
    els.modal.addEventListener("click", (e) => {
      if (e.target === els.modal) closeModal();
    });
    els.noticesOpenBtn.addEventListener("click", openNoticesModal);
    els.noticesCloseBtn.addEventListener("click", closeNoticesModal);
    els.noticesModal.addEventListener("click", (e) => {
      if (e.target === els.noticesModal) closeNoticesModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal();
        closeNoticesModal();
        if (state.openMenu) {
          state.openMenu = null;
          renderToolbarMenus();
        }
      }
    });
  }

  // Init
  syncOptionControls();
  updateStaticTranslations();
  renderExpansions();
  bindEvents();

  const fromHash = window.DOMINION_STORAGE.decodeKingdomHash(window.location.hash);
  if (fromHash) {
    state.kingdom = fromHash;
    renderKingdom();
  } else {
    handleGenerate();
  }
})();
