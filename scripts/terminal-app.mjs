import {
  MODULE_ID,
  HANDOUT_CATEGORIES,
  REQUEST_TYPES,
  REQUEST_STATUSES,
  NOTE_COLORS,
  LINK_COLORS
} from "./constants.mjs";
import { EncagesDataManager } from "./data-manager.mjs";
import { EncagesConfigApp } from "./config-app.mjs";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

function computePolylineMidpoint(pts) {
  if (!pts.length) return { x: 0, y: 0 };
  if (pts.length === 1) return pts[0];
  let totalLen = 0;
  const segLens = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segLens.push(d);
    totalLen += d;
  }
  if (totalLen === 0) return pts[0];
  let half = totalLen / 2;
  for (let i = 0; i < segLens.length; i++) {
    if (half <= segLens[i]) {
      const ratio = segLens[i] > 0 ? half / segLens[i] : 0;
      return {
        x: Math.round(pts[i].x + (pts[i + 1].x - pts[i].x) * ratio),
        y: Math.round(pts[i].y + (pts[i + 1].y - pts[i].y) * ratio)
      };
    }
    half -= segLens[i];
  }
  return pts[Math.floor(pts.length / 2)];
}

function findBestInsertIndex(allPts, clickX, clickY) {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < allPts.length - 1; i++) {
    const a = allPts[i];
    const b = allPts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0) {
      t = Math.max(0, Math.min(1, ((clickX - a.x) * dx + (clickY - a.y) * dy) / lenSq));
    }
    const px = a.x + t * dx;
    const py = a.y + t * dy;
    const dist = Math.hypot(clickX - px, clickY - py);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export class EncagesTerminalApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "nephilim-encages-terminal",
    classes: ["nephilim-encages-qol", "neq-terminal-app"],
    tag: "div",
    window: {
      title: "Le Fichier — Terminal Central d'Enquête",
      icon: "fa-solid fa-database",
      resizable: true
    },
    position: {
      width: 1260,
      height: 800
    },
    actions: {
      switchTab: EncagesTerminalApp.#onSwitchTab,
      openConfig: EncagesTerminalApp.#onOpenConfig,
      selectHandout: EncagesTerminalApp.#onSelectHandout,
      selectPoi: EncagesTerminalApp.#onSelectPoi,
      selectColleague: EncagesTerminalApp.#onSelectColleague,
      selectSubPage: EncagesTerminalApp.#onSelectSubPage,
      toggleHandoutShare: EncagesTerminalApp.#onToggleHandoutShare,
      toggleJournalShare: EncagesTerminalApp.#onToggleJournalShare,
      showHandoutToAll: EncagesTerminalApp.#onShowHandoutToAll,
      selectPv: EncagesTerminalApp.#onSelectPv,
      togglePvShare: EncagesTerminalApp.#onTogglePvShare,
      showPvToAll: EncagesTerminalApp.#onShowPvToAll,
      detachCurrent: EncagesTerminalApp.#onDetachCurrent,
      pinCurrentToBoard: EncagesTerminalApp.#onPinCurrentToBoard,
      setShareFilter: EncagesTerminalApp.#onSetShareFilter,
      submitItemNote: EncagesTerminalApp.#onSubmitItemNote,
      deleteItemNote: EncagesTerminalApp.#onDeleteItemNote,
      submitRequest: EncagesTerminalApp.#onSubmitRequest,
      editRequest: EncagesTerminalApp.#onEditRequest,
      deleteRequest: EncagesTerminalApp.#onDeleteRequest,
      openLinkedDoc: EncagesTerminalApp.#onOpenLinkedDoc,
      boardAddNote: EncagesTerminalApp.#onBoardAddNote,
      boardAddHandout: EncagesTerminalApp.#onBoardAddHandout,
      boardAddNpc: EncagesTerminalApp.#onBoardAddNpc,
      boardToggleLinkMode: EncagesTerminalApp.#onBoardToggleLinkMode,
      boardSelectLinkColor: EncagesTerminalApp.#onBoardSelectLinkColor,
      boardZoomIn: EncagesTerminalApp.#onBoardZoomIn,
      boardZoomOut: EncagesTerminalApp.#onBoardZoomOut,
      boardResetView: EncagesTerminalApp.#onBoardResetView,
      boardToggleMaximize: EncagesTerminalApp.#onBoardToggleMaximize,
      boardEditCard: EncagesTerminalApp.#onBoardEditCard,
      boardDeleteCard: EncagesTerminalApp.#onBoardDeleteCard,
      boardStartLinkFromCard: EncagesTerminalApp.#onBoardStartLinkFromCard,
      boardOpenCardDoc: EncagesTerminalApp.#onBoardOpenCardDoc,
      boardEditLink: EncagesTerminalApp.#onBoardEditLink
    }
  };

  static PARTS = {
    main: {
      template: `modules/${MODULE_ID}/templates/terminal.html`,
      scrollable: [".neq-list-scroll", ".neq-reader-body", ".neq-requests-scroll"]
    }
  };

  constructor(options = {}) {
    super(options);
    this.activeTab = options.initialTab || "handouts";
    this.selectedHandoutId = null;
    this.selectedPoiId = null;
    this.selectedColleagueId = null;
    this.selectedSubPageId = null;
    this.selectedPvPageId = null;
    this.searchQuery = "";
    this.categoryFilter = "all";
    this.shareFilter = "all";

    this.boardView = { panX: 40, panY: 40, zoom: 1 };
    this.linkMode = false;
    this.linkSourceId = null;
    this.activeLinkColor = "red";
    this.isMaximized = false;
    this._savedPosition = null;
  }

  static getInstance(openTab = null) {
    let app = foundry.applications.instances.get("nephilim-encages-terminal");
    if (!app) {
      app = new EncagesTerminalApp({ initialTab: openTab || "handouts" });
    } else if (openTab) {
      app.activeTab = openTab;
    }
    return app;
  }

  static open(tab = null) {
    const targetTab = tab && EncagesDataManager.isTabEnabled(tab)
      ? tab
      : (["handouts", "pv", "poi", "colleagues", "requests", "board"].find(t => EncagesDataManager.isTabEnabled(t)) || "requests");
    const app = this.getInstance(targetTab);
    app.render({ force: true });
    return app;
  }

  static refreshIfOpen() {
    const app = foundry.applications.instances.get("nephilim-encages-terminal");
    if (app?.rendered) app.render({ force: false });
  }

  async _prepareContext(_options) {
    const isGM = game.user.isGM;
    if (!EncagesDataManager.isTabEnabled(this.activeTab)) {
      this.activeTab = ["handouts", "pv", "poi", "colleagues", "requests", "board"].find(t => EncagesDataManager.isTabEnabled(t)) || "requests";
    }

    const { folder: handoutsFolder, items: allHandouts } = EncagesDataManager.getHandouts();
    const { journal: pvJournal, pages: allPvPages } = EncagesDataManager.getPvPages();
    const { folder: poiFolder, items: allPoi } = EncagesDataManager.getPoiList();
    const { folder: colleaguesFolder, items: allColleagues } = EncagesDataManager.getColleaguesList();
    const requests = EncagesDataManager.getRequests();
    const board = EncagesDataManager.getBoardData();

    const sharedHandoutsCount = allHandouts.filter(h => h.shared).length;
    const newHandoutsCount = allHandouts.filter(h => h.isNew).length;
    const sharedPvCount = allPvPages.filter(p => p.shared).length;
    const newPvCount = allPvPages.filter(p => p.isNew).length;
    const sharedPoiCount = allPoi.filter(p => p.shared).length;
    const newPoiCount = allPoi.filter(p => p.isNew).length;
    const sharedColleaguesCount = allColleagues.filter(c => c.shared).length;
    const newColleaguesCount = allColleagues.filter(c => c.isNew).length;
    const pendingRequestsCount = requests.filter(r => r.status === "pending" || r.status === "in_progress").length;

    const q = this.searchQuery.trim().toLowerCase();

    const filteredHandouts = allHandouts.filter(h => {
      if (this.categoryFilter !== "all" && h.categoryId !== this.categoryFilter) return false;
      if (isGM && this.shareFilter === "shared" && !h.shared) return false;
      if (isGM && this.shareFilter === "unshared" && h.shared) return false;
      if (q && !h.name.toLowerCase().includes(q) && !h.categoryLabel.toLowerCase().includes(q)) return false;
      return true;
    });

    const handoutGroups = [];
    for (const cat of HANDOUT_CATEGORIES) {
      const items = filteredHandouts.filter(h => h.categoryId === cat.id);
      if (items.length) {
        handoutGroups.push({
          ...cat,
          count: items.length,
          items: items.map(it => ({ ...it, isSelected: it.id === this.selectedHandoutId }))
        });
      }
    }

    const filteredPvPages = allPvPages.filter(p => {
      if (isGM && this.shareFilter === "shared" && !p.shared) return false;
      if (isGM && this.shareFilter === "unshared" && p.shared) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    }).map(p => ({ ...p, isSelected: p.id === this.selectedPvPageId }));

    const filteredPoi = allPoi.filter(p => {
      if (isGM && this.shareFilter === "shared" && !p.shared) return false;
      if (isGM && this.shareFilter === "unshared" && p.shared) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    }).map(p => ({ ...p, isSelected: p.id === this.selectedPoiId }));

    const filteredColleagues = allColleagues.filter(c => {
      if (isGM && this.shareFilter === "shared" && !c.shared) return false;
      if (isGM && this.shareFilter === "unshared" && c.shared) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    }).map(c => ({ ...c, isSelected: c.id === this.selectedColleagueId }));

    let reader = null;
    if (this.activeTab === "handouts" && this.selectedHandoutId) {
      reader = await this._prepareJournalReader(this.selectedHandoutId, "handout");
    } else if (this.activeTab === "poi" && this.selectedPoiId) {
      reader = await this._prepareJournalReader(this.selectedPoiId, "poi");
    } else if (this.activeTab === "colleagues" && this.selectedColleagueId) {
      reader = await this._prepareJournalReader(this.selectedColleagueId, "colleague");
    } else if (this.activeTab === "pv" && this.selectedPvPageId && pvJournal) {
      reader = await this._preparePvReader(pvJournal, this.selectedPvPageId);
    }

    const linkColorMap = Object.fromEntries(LINK_COLORS.map(c => [c.id, c.hex]));
    const noteColorMap = Object.fromEntries(NOTE_COLORS.map(c => [c.id, c]));

    const boardCards = board.cards.map(c => {
      const palette = noteColorMap[c.color] || noteColorMap.yellow;
      return {
        ...c,
        isNote: c.type === "note",
        isHandout: c.type === "handout",
        isNpc: c.type === "npc",
        isLinkSource: this.linkMode && this.linkSourceId === c.id,
        bgHex: palette.hex,
        borderHex: palette.border,
        textHex: palette.text
      };
    });

    const cardById = new Map(boardCards.map(c => [c.id, c]));
    const boardLinks = board.links
      .map(l => {
        const from = cardById.get(l.fromId);
        const to = cardById.get(l.toId);
        if (!from || !to) return null;
        const startPt = { x: from.x + 110, y: from.y + 18 };
        const endPt = { x: to.x + 110, y: to.y + 18 };
        const bends = Array.isArray(l.points) ? l.points : [];
        const allPts = [startPt, ...bends, endPt];
        const mid = computePolylineMidpoint(allPts);
        const hex = linkColorMap[l.color] || "#e74c3c";
        return {
          ...l,
          hex,
          pointsAttr: allPts.map(pt => `${pt.x},${pt.y}`).join(" "),
          bendPoints: bends.map((pt, idx) => ({ x: pt.x, y: pt.y, index: idx, linkId: l.id, hex })),
          mx: mid.x,
          my: mid.y
        };
      })
      .filter(Boolean);

    return {
      isGM,
      caseSubtitle: game.settings.get(MODULE_ID, "caseSubtitle") || "",
      showHandoutsTab: EncagesDataManager.isTabEnabled("handouts"),
      showPvTab: EncagesDataManager.isTabEnabled("pv"),
      showPoiTab: EncagesDataManager.isTabEnabled("poi"),
      showColleaguesTab: EncagesDataManager.isTabEnabled("colleagues"),
      activeTab: this.activeTab,
      isHandoutsTab: this.activeTab === "handouts",
      isPvTab: this.activeTab === "pv",
      isPoiTab: this.activeTab === "poi",
      isColleaguesTab: this.activeTab === "colleagues",
      isRequestsTab: this.activeTab === "requests",
      isBoardTab: this.activeTab === "board",
      searchQuery: this.searchQuery,
      categoryFilter: this.categoryFilter,
      shareFilter: this.shareFilter,
      categories: HANDOUT_CATEGORIES,
      handoutsFolderName: handoutsFolder?.name || game.settings.get(MODULE_ID, "handoutsFolderName"),
      hasHandoutsFolder: Boolean(handoutsFolder),
      handoutGroups,
      totalHandouts: allHandouts.length,
      sharedHandoutsCount,
      newHandoutsCount,
      pvJournalName: pvJournal?.name || game.settings.get(MODULE_ID, "pvJournalName"),
      hasPvJournal: Boolean(pvJournal),
      pvPages: filteredPvPages,
      totalPv: allPvPages.length,
      sharedPvCount,
      newPvCount,
      poiFolderName: poiFolder?.name || game.settings.get(MODULE_ID, "poiFolderPath"),
      hasPoiFolder: Boolean(poiFolder),
      poiItems: filteredPoi,
      totalPoi: allPoi.length,
      sharedPoiCount,
      newPoiCount,
      colleaguesFolderName: colleaguesFolder?.name || game.settings.get(MODULE_ID, "colleaguesFolderPath"),
      hasColleaguesFolder: Boolean(colleaguesFolder),
      colleagueItems: filteredColleagues,
      totalColleagues: allColleagues.length,
      sharedColleaguesCount,
      newColleaguesCount,
      reader,
      requests,
      requestTypes: REQUEST_TYPES,
      pendingRequestsCount,
      boardCards,
      boardLinks,
      boardZoomPct: Math.round(this.boardView.zoom * 100),
      boardTransform: `translate(${this.boardView.panX}px, ${this.boardView.panY}px) scale(${this.boardView.zoom})`,
      linkMode: this.linkMode,
      linkSourceId: this.linkSourceId,
      linkColors: LINK_COLORS.map(c => ({ ...c, active: c.id === this.activeLinkColor })),
      isMaximized: this.isMaximized
    };
  }

  async _prepareJournalReader(journalId, kind = "handout") {
    const journal = game.journal.get(journalId);
    if (!journal) return null;
    if (!game.user.isGM && !journal.testUserPermission(game.user, "OBSERVER")) return null;

    const sortedPages = Array.from(journal.pages)
      .filter(p => game.user.isGM || p.testUserPermission(game.user, "OBSERVER"))
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));

    let activePage = sortedPages.find(p => p.id === this.selectedSubPageId) ?? sortedPages[0] ?? null;
    if (activePage) this.selectedSubPageId = activePage.id;

    const rendered = activePage
      ? await this._renderPageContent(activePage)
      : { html: "<p><em>Ce journal ne contient aucune page.</em></p>", isImage: false, src: "" };
    const shared = EncagesDataManager.isJournalShared(journal);
    const notes = EncagesDataManager.getItemNotes(journal.uuid);

    let categoryId = null;
    if (kind === "handout") {
      const customCategories = game.settings.get(MODULE_ID, "handoutCategories") || {};
      categoryId = customCategories[journal.id] || EncagesDataManager.detectCategory(journal.name, journal.id);
    }

    return {
      kind,
      isHandout: kind === "handout",
      isPerson: kind === "poi" || kind === "colleague",
      id: journal.id,
      uuid: journal.uuid,
      title: journal.name,
      shared,
      categoryId,
      notes,
      subPages: sortedPages.length > 1
        ? sortedPages.map(p => ({ id: p.id, name: p.name, active: p.id === activePage?.id }))
        : [],
      pageId: activePage?.id || null,
      ...rendered
    };
  }

  async _preparePvReader(journal, pageId) {
    const page = journal.pages.get(pageId);
    if (!page) return null;
    if (!game.user.isGM && !page.testUserPermission(game.user, "OBSERVER")) return null;

    const rendered = await this._renderPageContent(page);
    const shared = EncagesDataManager.isPageShared(journal, page);
    const notes = EncagesDataManager.getItemNotes(page.uuid);

    return {
      kind: "pv",
      isHandout: false,
      isPerson: false,
      id: page.id,
      journalId: journal.id,
      uuid: page.uuid,
      title: page.name,
      shared,
      notes,
      subPages: [],
      pageId: page.id,
      ...rendered
    };
  }

  async _renderPageContent(page) {
    if (page.type === "image") {
      return {
        isImage: true,
        src: page.src || "",
        caption: page.image?.caption || "",
        html: ""
      };
    }
    if (page.type === "pdf") {
      return {
        isImage: false,
        src: page.src || "",
        html: `<p><i class="fa-solid fa-file-pdf"></i> Document PDF — cliquez sur <strong>Détacher</strong> pour l'afficher dans le lecteur Foundry.</p>`
      };
    }
    const rawHtml = page.text?.content || "";
    const TextEditorImpl = foundry.applications.ux?.TextEditor?.implementation ?? TextEditor;
    const enriched = await TextEditorImpl.enrichHTML(rawHtml, {
      async: true,
      secrets: game.user.isGM,
      relativeTo: page
    });
    return {
      isImage: false,
      src: "",
      html: enriched || "<p><em>Page vide.</em></p>"
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const root = this.element;
    if (!root) return;

    const searchInput = root.querySelector(".neq-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (ev) => {
        this.searchQuery = ev.currentTarget.value;
        this.render({ force: false });
      });
    }

    const catSelect = root.querySelector(".neq-category-filter");
    if (catSelect) {
      catSelect.addEventListener("change", (ev) => {
        this.categoryFilter = ev.currentTarget.value;
        this.render({ force: false });
      });
    }

    const assignCat = root.querySelector(".neq-assign-category");
    if (assignCat) {
      assignCat.addEventListener("change", async (ev) => {
        const journalId = ev.currentTarget.dataset.journalId;
        await EncagesDataManager.setHandoutCategory(journalId, ev.currentTarget.value);
        this.render({ force: false });
      });
    }

    root.querySelectorAll(".neq-reader-body img").forEach((img) => {
      img.style.cursor = "zoom-in";
      img.addEventListener("click", (ev) => {
        ev.preventDefault();
        const src = img.getAttribute("src");
        if (!src) return;
        const ImagePopoutClass = foundry.applications.apps?.ImagePopout ?? ImagePopout;
        new ImagePopoutClass({
          src,
          window: { title: img.alt || "Pièce visuelle" }
        }).render({ force: true });
      });
    });

    if (this.activeTab === "board") {
      this._bindBoardInteractions(root);
    }
  }

  _bindBoardInteractions(root) {
    const viewport = root.querySelector(".neq-board-viewport");
    const canvas = root.querySelector(".neq-board-canvas");
    if (!viewport || !canvas) return;

    const applyTransform = () => {
      canvas.style.transform = `translate(${this.boardView.panX}px, ${this.boardView.panY}px) scale(${this.boardView.zoom})`;
      const zoomLabel = root.querySelector(".neq-zoom-pct");
      if (zoomLabel) zoomLabel.textContent = `${Math.round(this.boardView.zoom * 100)}%`;
    };

    viewport.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      const delta = ev.deltaY < 0 ? 0.1 : -0.1;
      this.boardView.zoom = Math.min(2.0, Math.max(0.4, Number((this.boardView.zoom + delta).toFixed(2))));
      applyTransform();
    }, { passive: false });

    let isPanning = false;
    let panStartX = 0;
    let panStartY = 0;
    let origPanX = 0;
    let origPanY = 0;

    viewport.addEventListener("pointerdown", (ev) => {
      if (
        ev.target.closest(".neq-board-card")
        || ev.target.closest(".neq-link-label")
        || ev.target.closest(".neq-bend-handle")
      ) return;
      isPanning = true;
      panStartX = ev.clientX;
      panStartY = ev.clientY;
      origPanX = this.boardView.panX;
      origPanY = this.boardView.panY;
      viewport.classList.add("is-panning");
      viewport.setPointerCapture(ev.pointerId);
    });

    viewport.addEventListener("pointermove", (ev) => {
      if (!isPanning) return;
      this.boardView.panX = origPanX + (ev.clientX - panStartX);
      this.boardView.panY = origPanY + (ev.clientY - panStartY);
      applyTransform();
    });

    const endPan = () => {
      if (!isPanning) return;
      isPanning = false;
      viewport.classList.remove("is-panning");
    };
    viewport.addEventListener("pointerup", endPan);
    viewport.addEventListener("pointercancel", endPan);

    canvas.querySelectorAll(".neq-board-link").forEach((polyEl) => {
      polyEl.addEventListener("dblclick", async (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const linkId = polyEl.dataset.linkId;
        const rect = viewport.getBoundingClientRect();
        const x = Math.round((ev.clientX - rect.left - this.boardView.panX) / this.boardView.zoom);
        const y = Math.round((ev.clientY - rect.top - this.boardView.panY) / this.boardView.zoom);

        const allPts = this._parsePointsAttr(polyEl.getAttribute("points"));
        const insertIndex = findBestInsertIndex(allPts, x, y);
        await EncagesDataManager.mutateBoard("addLinkPoint", { id: linkId, x, y, insertIndex });
      });
    });

    canvas.querySelectorAll(".neq-bend-handle").forEach((handleEl) => {
      const linkId = handleEl.dataset.linkId;
      const pointIndex = Number(handleEl.dataset.pointIndex);

      handleEl.addEventListener("contextmenu", async (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        await EncagesDataManager.mutateBoard("deleteLinkPoint", { id: linkId, index: pointIndex });
      });

      handleEl.addEventListener("pointerdown", (ev) => {
        if (ev.button !== 0) return;
        ev.stopPropagation();
        const startX = ev.clientX;
        const startY = ev.clientY;
        const initX = parseFloat(handleEl.style.left) || 0;
        const initY = parseFloat(handleEl.style.top) || 0;
        let curX = initX;
        let curY = initY;
        let moved = false;

        handleEl.classList.add("is-dragging");
        handleEl.setPointerCapture(ev.pointerId);

        const onMove = (mEv) => {
          const dx = (mEv.clientX - startX) / this.boardView.zoom;
          const dy = (mEv.clientY - startY) / this.boardView.zoom;
          if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
          curX = Math.round(initX + dx);
          curY = Math.round(initY + dy);
          handleEl.style.left = `${curX}px`;
          handleEl.style.top = `${curY}px`;
          this._updatePolylineBendLive(canvas, linkId, pointIndex, curX, curY);
        };

        const onUp = async () => {
          handleEl.classList.remove("is-dragging");
          handleEl.removeEventListener("pointermove", onMove);
          handleEl.removeEventListener("pointerup", onUp);
          handleEl.removeEventListener("pointercancel", onUp);
          if (moved) {
            await EncagesDataManager.mutateBoard("moveLinkPoint", { id: linkId, index: pointIndex, x: curX, y: curY });
          }
        };

        handleEl.addEventListener("pointermove", onMove);
        handleEl.addEventListener("pointerup", onUp);
        handleEl.addEventListener("pointercancel", onUp);
      });
    });

    canvas.querySelectorAll(".neq-board-card").forEach((cardEl) => {
      const cardId = cardEl.dataset.cardId;

      cardEl.addEventListener("pointerdown", (ev) => {
        if (ev.target.closest("button") || ev.target.closest("a")) return;

        if (this.linkMode) {
          ev.stopPropagation();
          this._handleLinkCardClick(cardId);
          return;
        }

        ev.stopPropagation();
        const startX = ev.clientX;
        const startY = ev.clientY;
        const initX = parseFloat(cardEl.style.left) || 0;
        const initY = parseFloat(cardEl.style.top) || 0;
        let curX = initX;
        let curY = initY;
        let moved = false;

        cardEl.classList.add("is-dragging");
        cardEl.setPointerCapture(ev.pointerId);

        const onMove = (mEv) => {
          const dx = (mEv.clientX - startX) / this.boardView.zoom;
          const dy = (mEv.clientY - startY) / this.boardView.zoom;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
          curX = Math.round(initX + dx);
          curY = Math.round(initY + dy);
          cardEl.style.left = `${curX}px`;
          cardEl.style.top = `${curY}px`;
          this._updateSvgLinesLive(canvas, cardId, curX, curY);
        };

        const onUp = async () => {
          cardEl.classList.remove("is-dragging");
          cardEl.removeEventListener("pointermove", onMove);
          cardEl.removeEventListener("pointerup", onUp);
          cardEl.removeEventListener("pointercancel", onUp);
          if (moved) {
            await EncagesDataManager.mutateBoard("updateCard", { id: cardId, x: curX, y: curY });
          }
        };

        cardEl.addEventListener("pointermove", onMove);
        cardEl.addEventListener("pointerup", onUp);
        cardEl.addEventListener("pointercancel", onUp);
      });
    });

    viewport.addEventListener("dragover", (ev) => {
      ev.preventDefault();
      viewport.classList.add("is-drop-target");
    });
    viewport.addEventListener("dragleave", () => {
      viewport.classList.remove("is-drop-target");
    });
    viewport.addEventListener("drop", async (ev) => {
      ev.preventDefault();
      viewport.classList.remove("is-drop-target");

      const TextEditorImpl = foundry.applications.ux?.TextEditor?.implementation ?? TextEditor;
      const dropData = TextEditorImpl.getDragEventData(ev);
      if (!dropData?.uuid) return;

      const doc = await fromUuid(dropData.uuid);
      if (!doc) return;

      const rect = viewport.getBoundingClientRect();
      const x = Math.round((ev.clientX - rect.left - this.boardView.panX) / this.boardView.zoom) - 100;
      const y = Math.round((ev.clientY - rect.top - this.boardView.panY) / this.boardView.zoom) - 40;

      if (doc.documentName === "Actor") {
        await EncagesDataManager.mutateBoard("addCard", {
          type: "npc",
          x, y,
          title: doc.name,
          body: "",
          img: doc.img || "icons/svg/mystery-man.svg",
          uuid: doc.uuid,
          color: "slate",
          authorName: game.user.name
        });
      } else if (doc.documentName === "JournalEntry" || doc.documentName === "JournalEntryPage") {
        const img = doc.documentName === "JournalEntry"
          ? (EncagesDataManager.getFirstJournalImage(doc) || "")
          : (doc.type === "image" ? (doc.src || "") : "");
        await EncagesDataManager.mutateBoard("addCard", {
          type: "handout",
          x, y,
          title: doc.name,
          body: doc.documentName === "JournalEntryPage" ? "Rapport / Pièce" : "Pièce du Fichier",
          img,
          uuid: doc.uuid,
          color: "blue",
          authorName: game.user.name
        });
      }
    });
  }

  _parsePointsAttr(str) {
    return String(str || "")
      .trim()
      .split(/\s+/)
      .map(pair => {
        const [x, y] = pair.split(",").map(Number);
        return { x: x || 0, y: y || 0 };
      });
  }

  _updatePolylineBendLive(canvas, linkId, pointIndex, newX, newY) {
    const poly = canvas.querySelector(`.neq-board-link[data-link-id="${linkId}"]`);
    if (!poly) return;
    const pts = this._parsePointsAttr(poly.getAttribute("points"));
    const targetIdx = pointIndex + 1;
    if (targetIdx > 0 && targetIdx < pts.length - 1) {
      pts[targetIdx] = { x: newX, y: newY };
      poly.setAttribute("points", pts.map(p => `${p.x},${p.y}`).join(" "));
      this._repositionLinkLabelFromPoints(canvas, linkId, pts);
    }
  }

  _updateSvgLinesLive(canvas, movedCardId, newX, newY) {
    const cx = newX + 110;
    const cy = newY + 18;
    canvas.querySelectorAll(`.neq-board-link[data-from-id="${movedCardId}"]`).forEach((poly) => {
      const pts = this._parsePointsAttr(poly.getAttribute("points"));
      if (pts.length >= 2) {
        pts[0] = { x: cx, y: cy };
        poly.setAttribute("points", pts.map(p => `${p.x},${p.y}`).join(" "));
        this._repositionLinkLabelFromPoints(canvas, poly.dataset.linkId, pts);
      }
    });
    canvas.querySelectorAll(`.neq-board-link[data-to-id="${movedCardId}"]`).forEach((poly) => {
      const pts = this._parsePointsAttr(poly.getAttribute("points"));
      if (pts.length >= 2) {
        pts[pts.length - 1] = { x: cx, y: cy };
        poly.setAttribute("points", pts.map(p => `${p.x},${p.y}`).join(" "));
        this._repositionLinkLabelFromPoints(canvas, poly.dataset.linkId, pts);
      }
    });
  }

  _repositionLinkLabelFromPoints(canvas, linkId, pts) {
    const labelEl = canvas.querySelector(`.neq-link-label[data-link-id="${linkId}"]`);
    if (!labelEl) return;
    const mid = computePolylineMidpoint(pts);
    labelEl.style.left = `${mid.x}px`;
    labelEl.style.top = `${mid.y}px`;
  }

  async _handleLinkCardClick(cardId) {
    if (!this.linkSourceId) {
      this.linkSourceId = cardId;
      this.render({ force: false });
      return;
    }
    if (this.linkSourceId === cardId) {
      this.linkSourceId = null;
      this.render({ force: false });
      return;
    }

    const fromId = this.linkSourceId;
    const toId = cardId;
    const color = this.activeLinkColor;

    const label = await DialogV2.prompt({
      window: { title: "Créer un lien sur le Tableau" },
      content: `
        <div class="form-group">
          <label>Libellé du fil (optionnel)</label>
          <input type="text" name="label" placeholder="Ex : Appelé à 23h14, Propriétaire, Suspect..." autofocus />
        </div>
      `,
      ok: {
        label: "Relier",
        icon: "fa-solid fa-link",
        callback: (_ev, button) => button.form.elements.label.value
      },
      rejectClose: false
    });

    this.linkSourceId = null;
    if (label !== null && label !== undefined) {
      await EncagesDataManager.mutateBoard("addLink", { fromId, toId, color, label });
    }
    this.render({ force: false });
  }

  static #onSwitchTab(_ev, target) {
    this.activeTab = target.dataset.tab;
    this.render({ force: false });
  }

  static #onOpenConfig() {
    if (!game.user.isGM) return;
    new EncagesConfigApp().render({ force: true });
  }

  static async #onSelectHandout(_ev, target) {
    const id = target.dataset.journalId;
    this.selectedHandoutId = id;
    this.selectedSubPageId = null;
    const journal = game.journal.get(id);
    if (journal) await EncagesDataManager.markAsRead(journal.uuid);
    this.render({ force: false });
  }

  static async #onSelectPoi(_ev, target) {
    const id = target.dataset.journalId;
    this.selectedPoiId = id;
    this.selectedSubPageId = null;
    const journal = game.journal.get(id);
    if (journal) await EncagesDataManager.markAsRead(journal.uuid);
    this.render({ force: false });
  }

  static async #onSelectColleague(_ev, target) {
    const id = target.dataset.journalId;
    this.selectedColleagueId = id;
    this.selectedSubPageId = null;
    const journal = game.journal.get(id);
    if (journal) await EncagesDataManager.markAsRead(journal.uuid);
    this.render({ force: false });
  }

  static #onSelectSubPage(_ev, target) {
    this.selectedSubPageId = target.dataset.pageId;
    this.render({ force: false });
  }

  static async #onToggleHandoutShare(ev, target) {
    ev.stopPropagation();
    await EncagesDataManager.toggleHandoutShare(target.dataset.journalId);
    this.render({ force: false });
  }

  static async #onToggleJournalShare(ev, target) {
    ev.stopPropagation();
    const kindLabel = target.dataset.kindLabel || "Fiche";
    await EncagesDataManager.toggleJournalShare(target.dataset.journalId, kindLabel);
    this.render({ force: false });
  }

  static async #onShowHandoutToAll(ev, target) {
    ev.stopPropagation();
    const journal = game.journal.get(target.dataset.journalId);
    if (!journal) return;
    await journal.show(false);
    ui.notifications.info(`Projection aux joueurs : ${journal.name}`);
  }

  static async #onSelectPv(_ev, target) {
    const pageId = target.dataset.pageId;
    this.selectedPvPageId = pageId;
    const journal = EncagesDataManager.findPvJournal();
    const page = journal?.pages.get(pageId);
    if (page) await EncagesDataManager.markAsRead(page.uuid);
    this.render({ force: false });
  }

  static async #onTogglePvShare(ev, target) {
    ev.stopPropagation();
    await EncagesDataManager.togglePvPageShare(target.dataset.pageId);
    this.render({ force: false });
  }

  static async #onShowPvToAll(ev, target) {
    ev.stopPropagation();
    const journal = EncagesDataManager.findPvJournal();
    const page = journal?.pages.get(target.dataset.pageId);
    if (!journal || !page) return;
    await foundry.documents.collections.Journal.show(page, { force: false });
    ui.notifications.info(`Rapport / PV projeté aux joueurs : ${page.name}`);
  }

  static #onDetachCurrent(_ev, target) {
    const kind = target.dataset.kind;
    if (kind === "pv") {
      const journal = EncagesDataManager.findPvJournal();
      if (journal) journal.sheet.render({ force: true, pageId: target.dataset.pageId });
    } else {
      const journal = game.journal.get(target.dataset.id);
      if (journal) journal.sheet.render({ force: true, pageId: target.dataset.pageId || undefined });
    }
  }

  static async #onPinCurrentToBoard(_ev, target) {
    const uuid = target.dataset.uuid;
    const title = target.dataset.title || "Pièce";
    const kind = target.dataset.kind;
    const doc = await fromUuid(uuid);
    let img = "";
    if (doc?.documentName === "JournalEntry") {
      img = EncagesDataManager.getFirstJournalImage(doc) || "";
    } else if (doc?.documentName === "JournalEntryPage" && doc.type === "image") {
      img = doc.src || "";
    }

    const isPerson = kind === "poi" || kind === "colleague";
    const bodyLabel = kind === "pv"
      ? "Rapport / PV d'Enquête"
      : kind === "poi"
        ? "Personne d'intérêt"
        : kind === "colleague"
          ? "Collègue"
          : "Aide de Jeu";

    const board = EncagesDataManager.getBoardData();
    const offset = (board.cards.length % 8) * 35;

    const ok = await EncagesDataManager.mutateBoard("addCard", {
      type: isPerson ? "npc" : "handout",
      x: 120 + offset,
      y: 90 + offset,
      title,
      body: bodyLabel,
      img: img || (isPerson ? "icons/svg/mystery-man.svg" : ""),
      uuid,
      color: isPerson ? "slate" : "blue",
      authorName: game.user.character?.name || game.user.name
    });
    if (ok) ui.notifications.info(`Épinglé sur le Tableau d'Enquête : ${title}`);
  }

  static #onSetShareFilter(_ev, target) {
    this.shareFilter = target.dataset.filter;
    this.render({ force: false });
  }

  static async #onSubmitItemNote(ev, target) {
    ev.preventDefault();
    const form = target.closest("form");
    if (!form) return;
    const uuid = target.dataset.uuid;
    const text = form.elements.noteText?.value;
    const ok = await EncagesDataManager.addItemNote(uuid, text);
    if (ok) {
      form.reset();
      this.render({ force: false });
    }
  }

  static async #onDeleteItemNote(ev, target) {
    ev.stopPropagation();
    const uuid = target.dataset.uuid;
    const noteId = target.dataset.noteId;
    await EncagesDataManager.deleteItemNote(uuid, noteId);
    this.render({ force: false });
  }

  static async #onSubmitRequest(ev, target) {
    ev.preventDefault();
    const form = target.closest("form");
    if (!form) return;
    const type = form.elements.reqType?.value;
    const targetVal = form.elements.reqTarget?.value;
    const details = form.elements.reqDetails?.value;
    const ok = await EncagesDataManager.createRequest({ type, target: targetVal, details });
    if (ok) {
      form.reset();
      this.render({ force: false });
    }
  }

  static async #onEditRequest(_ev, target) {
    if (!game.user.isGM) return;
    const reqId = target.dataset.requestId;
    const req = EncagesDataManager.getRequests().find(r => r.id === reqId);
    if (!req) return;

    const { items: handouts } = EncagesDataManager.getHandouts();
    const { pages: pvPages } = EncagesDataManager.getPvPages();
    const { items: poiItems } = EncagesDataManager.getPoiList();

    const statusOptions = Object.values(REQUEST_STATUSES)
      .map(s => `<option value="${s.id}" ${s.id === req.status ? "selected" : ""}>${s.label}</option>`)
      .join("");

    const docOptions = [
      `<option value="">— Aucune pièce liée —</option>`,
      ...(handouts.length ? [`<optgroup label="Aides de Jeu">`, ...handouts.map(h => `<option value="${h.uuid}" ${h.uuid === req.linkedUuid ? "selected" : ""}>${foundry.utils.escapeHTML(h.name)}</option>`), `</optgroup>`] : []),
      ...(pvPages.length ? [`<optgroup label="Rapports / PV">`, ...pvPages.map(p => `<option value="${p.uuid}" ${p.uuid === req.linkedUuid ? "selected" : ""}>${foundry.utils.escapeHTML(p.name)}</option>`), `</optgroup>`] : []),
      ...(poiItems.length ? [`<optgroup label="Personnes d'intérêt">`, ...poiItems.map(p => `<option value="${p.uuid}" ${p.uuid === req.linkedUuid ? "selected" : ""}>${foundry.utils.escapeHTML(p.name)}</option>`), `</optgroup>`] : [])
    ].join("");

    const result = await DialogV2.prompt({
      window: { title: `Traiter la requête ${req.refCode}` },
      content: `
        <div class="neq-dialog-form">
          <p><strong>${foundry.utils.escapeHTML(req.typeLabel)}</strong> — ${foundry.utils.escapeHTML(req.target)}</p>
          <div class="form-group">
            <label>Statut</label>
            <select name="status">${statusOptions}</select>
          </div>
          <div class="form-group">
            <label>Réponse officielle du Fichier (visible par les PJ)</label>
            <textarea name="gmResponse" rows="4" placeholder="Résultat de la réquisition...">${foundry.utils.escapeHTML(req.gmResponse || "")}</textarea>
          </div>
          <div class="form-group">
            <label>Lier une pièce existante</label>
            <select name="linkedUuid">${docOptions}</select>
          </div>
          <div class="form-group">
            <label style="display:flex;align-items:center;gap:6px;">
              <input type="checkbox" name="autoShare" checked />
              Partager automatiquement la pièce liée si statut « Traitée »
            </label>
          </div>
        </div>
      `,
      ok: {
        label: "Enregistrer",
        icon: "fa-solid fa-floppy-disk",
        callback: (_e, btn) => ({
          status: btn.form.elements.status.value,
          gmResponse: btn.form.elements.gmResponse.value,
          linkedUuid: btn.form.elements.linkedUuid.value,
          autoShare: btn.form.elements.autoShare.checked
        })
      },
      rejectClose: false
    });

    if (!result) return;
    await EncagesDataManager.updateRequest(
      reqId,
      { status: result.status, gmResponse: result.gmResponse, linkedUuid: result.linkedUuid },
      { autoShareLinked: result.autoShare }
    );
    this.render({ force: false });
  }

  static async #onDeleteRequest(_ev, target) {
    if (!game.user.isGM) return;
    const ok = await DialogV2.confirm({
      window: { title: "Supprimer la requête ?" },
      content: "<p>Voulez-vous vraiment supprimer cette requête du Fichier ?</p>"
    });
    if (!ok) return;
    await EncagesDataManager.deleteRequest(target.dataset.requestId);
    this.render({ force: false });
  }

  static async #onOpenLinkedDoc(_ev, target) {
    const uuid = target.dataset.uuid;
    if (!uuid) return;
    const doc = await fromUuid(uuid);
    if (!doc) {
      ui.notifications.warn("Document introuvable ou non partagé.");
      return;
    }

    if (doc.documentName === "JournalEntry") {
      const poiList = EncagesDataManager.getPoiList().items;
      const colList = EncagesDataManager.getColleaguesList().items;
      if (poiList.some(p => p.id === doc.id)) {
        this.activeTab = "poi";
        this.selectedPoiId = doc.id;
      } else if (colList.some(c => c.id === doc.id)) {
        this.activeTab = "colleagues";
        this.selectedColleagueId = doc.id;
      } else {
        this.activeTab = "handouts";
        this.selectedHandoutId = doc.id;
      }
      this.selectedSubPageId = null;
      await EncagesDataManager.markAsRead(doc.uuid);
      this.render({ force: false });
    } else if (doc.documentName === "JournalEntryPage") {
      const pvJournal = EncagesDataManager.findPvJournal();
      if (pvJournal && doc.parent?.id === pvJournal.id) {
        this.activeTab = "pv";
        this.selectedPvPageId = doc.id;
        await EncagesDataManager.markAsRead(doc.uuid);
        this.render({ force: false });
      } else {
        doc.parent?.sheet?.render({ force: true, pageId: doc.id });
      }
    } else if (doc.documentName === "Actor") {
      doc.sheet?.render({ force: true });
    }
  }

  static async #onBoardAddNote() {
    const colorOpts = NOTE_COLORS.map(c => `<option value="${c.id}">${c.label}</option>`).join("");
    const res = await DialogV2.prompt({
      window: { title: "Ajouter une note au Tableau" },
      content: `
        <div class="neq-dialog-form">
          <div class="form-group">
            <label>Titre</label>
            <input type="text" name="title" placeholder="Hypothèse, piste, indice..." autofocus />
          </div>
          <div class="form-group">
            <label>Contenu / Commentaire</label>
            <textarea name="body" rows="4" placeholder="Détails..."></textarea>
          </div>
          <div class="form-group">
            <label>Couleur</label>
            <select name="color">${colorOpts}</select>
          </div>
        </div>
      `,
      ok: {
        label: "Épingler",
        icon: "fa-solid fa-thumbtack",
        callback: (_e, btn) => ({
          title: btn.form.elements.title.value || "Note",
          body: btn.form.elements.body.value,
          color: btn.form.elements.color.value
        })
      },
      rejectClose: false
    });
    if (!res) return;

    const board = EncagesDataManager.getBoardData();
    const offset = (board.cards.length % 7) * 35;
    await EncagesDataManager.mutateBoard("addCard", {
      type: "note",
      x: Math.round((-this.boardView.panX + 120 + offset) / this.boardView.zoom),
      y: Math.round((-this.boardView.panY + 90 + offset) / this.boardView.zoom),
      title: res.title,
      body: res.body,
      color: res.color,
      authorName: game.user.character?.name || game.user.name
    });
  }

  static async #onBoardAddHandout() {
    const { items: handouts } = EncagesDataManager.getHandouts();
    const { pages: pvPages } = EncagesDataManager.getPvPages();
    const { items: poiItems } = EncagesDataManager.getPoiList();
    const { items: colItems } = EncagesDataManager.getColleaguesList();
    if (!handouts.length && !pvPages.length && !poiItems.length && !colItems.length) {
      ui.notifications.warn("Aucune pièce disponible à épingler.");
      return;
    }

    const opts = [
      ...(handouts.length ? [`<optgroup label="Aides de Jeu">`, ...handouts.map(h => `<option value="${h.uuid}">${foundry.utils.escapeHTML(h.name)}</option>`), `</optgroup>`] : []),
      ...(pvPages.length ? [`<optgroup label="Rapports / PV">`, ...pvPages.map(p => `<option value="${p.uuid}">${foundry.utils.escapeHTML(p.name)}</option>`), `</optgroup>`] : []),
      ...(poiItems.length ? [`<optgroup label="Personnes d'intérêt">`, ...poiItems.map(p => `<option value="${p.uuid}">${foundry.utils.escapeHTML(p.name)}</option>`), `</optgroup>`] : []),
      ...(colItems.length ? [`<optgroup label="Collègues">`, ...colItems.map(c => `<option value="${c.uuid}">${foundry.utils.escapeHTML(c.name)}</option>`), `</optgroup>`] : [])
    ].join("");

    const res = await DialogV2.prompt({
      window: { title: "Épingler une pièce du Fichier" },
      content: `
        <div class="neq-dialog-form">
          <div class="form-group">
            <label>Pièce à épingler</label>
            <select name="uuid">${opts}</select>
          </div>
          <div class="form-group">
            <label>Annotation courte (optionnel)</label>
            <input type="text" name="body" placeholder="Ex : Preuve clé..." />
          </div>
        </div>
      `,
      ok: {
        label: "Épingler",
        icon: "fa-solid fa-thumbtack",
        callback: (_e, btn) => ({
          uuid: btn.form.elements.uuid.value,
          body: btn.form.elements.body.value
        })
      },
      rejectClose: false
    });
    if (!res?.uuid) return;

    const doc = await fromUuid(res.uuid);
    if (!doc) return;
    let img = "";
    if (doc.documentName === "JournalEntry") {
      img = EncagesDataManager.getFirstJournalImage(doc) || "";
    } else if (doc.type === "image") {
      img = doc.src || "";
    }

    const board = EncagesDataManager.getBoardData();
    const offset = (board.cards.length % 7) * 35;
    await EncagesDataManager.mutateBoard("addCard", {
      type: "handout",
      x: Math.round((-this.boardView.panX + 140 + offset) / this.boardView.zoom),
      y: Math.round((-this.boardView.panY + 100 + offset) / this.boardView.zoom),
      title: doc.name,
      body: res.body || (doc.documentName === "JournalEntryPage" ? "Rapport / PV" : "Pièce du Fichier"),
      img,
      uuid: doc.uuid,
      color: "blue",
      authorName: game.user.character?.name || game.user.name
    });
  }

  static async #onBoardAddNpc() {
    const visibleActors = game.actors
      .filter(a => game.user.isGM || a.testUserPermission(game.user, "LIMITED"))
      .sort((a, b) => a.name.localeCompare(b.name, "fr"));

    const actorOpts = [
      `<option value="">— Saisie libre / Photo personnalisée —</option>`,
      ...visibleActors.map(a => `<option value="${a.uuid}">${foundry.utils.escapeHTML(a.name)}</option>`)
    ].join("");

    const res = await DialogV2.prompt({
      window: { title: "Épingler un PNJ / Portrait" },
      content: `
        <div class="neq-dialog-form">
          <div class="form-group">
            <label>Acteur existant (ou saisie libre)</label>
            <select name="uuid">${actorOpts}</select>
          </div>
          <div class="form-group">
            <label>Nom (si saisie libre ou surcharge)</label>
            <input type="text" name="title" placeholder="Nom du PNJ..." />
          </div>
          <div class="form-group">
            <label>URL / Chemin de la photo (si saisie libre)</label>
            <input type="text" name="img" placeholder="modules/.../portrait.webp" />
          </div>
          <div class="form-group">
            <label>Rôle / Notes d'enquête</label>
            <textarea name="body" rows="2" placeholder="Témoin, suspect, lien avec l'affaire..."></textarea>
          </div>
        </div>
      `,
      ok: {
        label: "Épingler",
        icon: "fa-solid fa-user-tag",
        callback: (_e, btn) => ({
          uuid: btn.form.elements.uuid.value,
          title: btn.form.elements.title.value,
          img: btn.form.elements.img.value,
          body: btn.form.elements.body.value
        })
      },
      rejectClose: false
    });
    if (!res) return;

    let title = res.title;
    let img = res.img;
    if (res.uuid) {
      const actor = await fromUuid(res.uuid);
      if (actor) {
        if (!title) title = actor.name;
        if (!img) img = actor.img;
      }
    }
    if (!title) title = "Individu inconnu";
    if (!img) img = "icons/svg/mystery-man.svg";

    const board = EncagesDataManager.getBoardData();
    const offset = (board.cards.length % 7) * 35;
    await EncagesDataManager.mutateBoard("addCard", {
      type: "npc",
      x: Math.round((-this.boardView.panX + 160 + offset) / this.boardView.zoom),
      y: Math.round((-this.boardView.panY + 110 + offset) / this.boardView.zoom),
      title,
      body: res.body,
      img,
      uuid: res.uuid || "",
      color: "slate",
      authorName: game.user.character?.name || game.user.name
    });
  }

  static #onBoardToggleLinkMode() {
    this.linkMode = !this.linkMode;
    this.linkSourceId = null;
    this.render({ force: false });
  }

  static #onBoardSelectLinkColor(_ev, target) {
    this.activeLinkColor = target.dataset.color;
    this.render({ force: false });
  }

  static #onBoardZoomIn() {
    this.boardView.zoom = Math.min(2.0, Number((this.boardView.zoom + 0.15).toFixed(2)));
    this.render({ force: false });
  }

  static #onBoardZoomOut() {
    this.boardView.zoom = Math.max(0.4, Number((this.boardView.zoom - 0.15).toFixed(2)));
    this.render({ force: false });
  }

  static #onBoardResetView() {
    this.boardView = { panX: 40, panY: 40, zoom: 1 };
    this.render({ force: false });
  }

  static #onBoardToggleMaximize() {
    if (!this.isMaximized) {
      this._savedPosition = { ...this.position };
      this.setPosition({
        left: 20,
        top: 20,
        width: window.innerWidth - 40,
        height: window.innerHeight - 40
      });
      this.isMaximized = true;
    } else {
      this.setPosition(this._savedPosition || { width: 1260, height: 800 });
      this.isMaximized = false;
    }
    this.render({ force: false });
  }

  static async #onBoardEditCard(ev, target) {
    ev.stopPropagation();
    const cardId = target.dataset.cardId;
    const board = EncagesDataManager.getBoardData();
    const card = board.cards.find(c => c.id === cardId);
    if (!card) return;

    const colorOpts = NOTE_COLORS.map(c => `<option value="${c.id}" ${c.id === card.color ? "selected" : ""}>${c.label}</option>`).join("");
    const res = await DialogV2.prompt({
      window: { title: "Modifier la carte" },
      content: `
        <div class="neq-dialog-form">
          <div class="form-group">
            <label>Titre</label>
            <input type="text" name="title" value="${foundry.utils.escapeHTML(card.title)}" />
          </div>
          <div class="form-group">
            <label>Notes / Commentaire</label>
            <textarea name="body" rows="4">${foundry.utils.escapeHTML(card.body || "")}</textarea>
          </div>
          ${card.type === "npc" ? `
          <div class="form-group">
            <label>Image / Portrait</label>
            <input type="text" name="img" value="${foundry.utils.escapeHTML(card.img || "")}" />
          </div>` : ""}
          <div class="form-group">
            <label>Couleur</label>
            <select name="color">${colorOpts}</select>
          </div>
        </div>
      `,
      ok: {
        label: "Enregistrer",
        icon: "fa-solid fa-check",
        callback: (_e, btn) => ({
          title: btn.form.elements.title.value,
          body: btn.form.elements.body.value,
          color: btn.form.elements.color.value,
          img: btn.form.elements.img ? btn.form.elements.img.value : undefined
        })
      },
      rejectClose: false
    });
    if (!res) return;
    await EncagesDataManager.mutateBoard("updateCard", { id: cardId, ...res });
  }

  static async #onBoardDeleteCard(ev, target) {
    ev.stopPropagation();
    const cardId = target.dataset.cardId;
    await EncagesDataManager.mutateBoard("deleteCard", { id: cardId });
  }

  static #onBoardStartLinkFromCard(ev, target) {
    ev.stopPropagation();
    this.linkMode = true;
    this.linkSourceId = target.dataset.cardId;
    this.render({ force: false });
  }

  static async #onBoardOpenCardDoc(ev, target) {
    ev.stopPropagation();
    return EncagesTerminalApp.#onOpenLinkedDoc.call(this, ev, target);
  }

  static async #onBoardEditLink(ev, target) {
    ev.stopPropagation();
    const linkId = target.dataset.linkId;
    const board = EncagesDataManager.getBoardData();
    const link = board.links.find(l => l.id === linkId);
    if (!link) return;

    const from = board.cards.find(c => c.id === link.fromId);
    const to = board.cards.find(c => c.id === link.toId);
    const colorOpts = LINK_COLORS.map(c => `<option value="${c.id}" ${c.id === link.color ? "selected" : ""}>${c.label}</option>`).join("");

    const action = await DialogV2.wait({
      window: { title: "Modifier le fil d'enquête" },
      content: `
        <div class="neq-dialog-form">
          <div class="form-group">
            <label>Libellé du fil</label>
            <input type="text" name="label" value="${foundry.utils.escapeHTML(link.label || "")}" />
          </div>
          <div class="form-group">
            <label>Couleur du fil</label>
            <select name="color">${colorOpts}</select>
          </div>
          <p class="neq-hint">Astuce : double-cliquez sur un fil pour ajouter un angle (punaise), glissez la punaise pour courber le fil, clic droit dessus pour la retirer.</p>
        </div>
      `,
      buttons: [
        {
          action: "save",
          label: "Enregistrer",
          icon: "fa-solid fa-check",
          default: true,
          callback: (_e, btn) => ({
            op: "save",
            label: btn.form.elements.label.value,
            color: btn.form.elements.color.value
          })
        },
        {
          action: "addBend",
          label: "+ Angle",
          icon: "fa-solid fa-bezier-curve",
          callback: () => ({ op: "addBend" })
        },
        {
          action: "clearBends",
          label: "Tendre droit",
          icon: "fa-solid fa-minus",
          callback: () => ({ op: "clearBends" })
        },
        {
          action: "delete",
          label: "Supprimer",
          icon: "fa-solid fa-trash",
          callback: () => ({ op: "delete" })
        }
      ]
    });

    if (!action) return;
    if (action.op === "delete") {
      await EncagesDataManager.mutateBoard("deleteLink", { id: linkId });
    } else if (action.op === "save") {
      await EncagesDataManager.mutateBoard("updateLink", { id: linkId, label: action.label, color: action.color });
    } else if (action.op === "clearBends") {
      await EncagesDataManager.mutateBoard("updateLink", { id: linkId, points: [] });
    } else if (action.op === "addBend" && from && to) {
      const startPt = { x: from.x + 110, y: from.y + 18 };
      const endPt = { x: to.x + 110, y: to.y + 18 };
      const allPts = [startPt, ...(link.points || []), endPt];
      const mid = computePolylineMidpoint(allPts);
      await EncagesDataManager.mutateBoard("addLinkPoint", { id: linkId, x: mid.x, y: mid.y + 40 });
    }
  }
}
