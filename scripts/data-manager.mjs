import {
  MODULE_ID,
  SOCKET_NAME,
  HANDOUT_CATEGORIES,
  REQUEST_TYPES,
  REQUEST_STATUSES
} from "./constants.mjs";

const OWNERSHIP = () => CONST.DOCUMENT_OWNERSHIP_LEVELS;

/**
 * Gestionnaire central de données pour Le Fichier, les PV, les PNJ, les Notes, les Requêtes et le Tableau d'Enquête.
 */
export class EncagesDataManager {
  /* -------------------------------------------- */
  /*  Listes pour la fenêtre de configuration     */
  /* -------------------------------------------- */

  static getFolderFullPath(folder) {
    if (!folder) return "";
    const parts = [];
    let cur = folder;
    while (cur) {
      parts.unshift(cur.name);
      cur = cur.folder;
    }
    return parts.join(" / ");
  }

  static getJournalFolderOptions() {
    return game.folders
      .filter(f => f.type === "JournalEntry")
      .map(f => ({ id: f.id, path: this.getFolderFullPath(f) }))
      .sort((a, b) => a.path.localeCompare(b.path, "fr", { numeric: true, sensitivity: "base" }));
  }

  static getJournalOptions() {
    return game.journal
      .map(j => {
        const prefix = j.folder ? `${this.getFolderFullPath(j.folder)} / ` : "";
        return { id: j.id, label: `${prefix}${j.name}` };
      })
      .sort((a, b) => a.label.localeCompare(b.label, "fr", { numeric: true, sensitivity: "base" }));
  }

  static getEffectiveFolderId(idSettingKey, _pathSettingKey, _fallbackKeyword = null) {
    const savedId = game.settings.get(MODULE_ID, idSettingKey);
    if (savedId === "__disabled__") return "__disabled__";
    if (savedId && game.folders.get(savedId)) return savedId;
    return "";
  }

  static getEffectivePvJournalId() {
    const savedId = game.settings.get(MODULE_ID, "pvJournalId");
    if (savedId === "__disabled__") return "__disabled__";
    if (savedId && game.journal.get(savedId)) return savedId;
    return "";
  }

  static isTabEnabled(tabId) {
    if (tabId === "handouts") return game.settings.get(MODULE_ID, "handoutsFolderId") !== "__disabled__";
    if (tabId === "pv") return game.settings.get(MODULE_ID, "pvJournalId") !== "__disabled__";
    if (tabId === "poi") return game.settings.get(MODULE_ID, "poiFolderId") !== "__disabled__";
    if (tabId === "colleagues") return game.settings.get(MODULE_ID, "colleaguesFolderId") !== "__disabled__";
    return true;
  }

  static resolveConfiguredFolder(idSettingKey, pathSettingKey, defaultPath, fallbackKeyword = null) {
    const savedId = game.settings.get(MODULE_ID, idSettingKey);
    if (savedId === "__disabled__") return { disabled: true, folder: null };
    if (savedId) {
      const byId = game.folders.get(savedId);
      if (byId) return { disabled: false, folder: byId };
    }
    const path = game.settings.get(MODULE_ID, pathSettingKey) || defaultPath;
    return { disabled: false, folder: this.findJournalFolderByPath(path, fallbackKeyword) };
  }

  /* -------------------------------------------- */
  /*  Résolution de dossiers (nom ou chemin A/B)  */
  /* -------------------------------------------- */

  static findJournalFolderByPath(rawPath, fallbackKeyword = null) {
    const folders = game.folders.filter(f => f.type === "JournalEntry");
    if (!folders.length) return null;

    const segments = String(rawPath || "")
      .split(/[\\/]+/)
      .map(s => s.trim().toLowerCase())
      .filter(Boolean);

    if (!segments.length) return null;

    if (segments.length > 1) {
      const leafName = segments[segments.length - 1];
      const candidates = folders.filter(f => f.name.trim().toLowerCase() === leafName);
      for (const cand of candidates) {
        let cur = cand.folder;
        let idx = segments.length - 2;
        let matched = true;
        while (idx >= 0) {
          if (!cur || cur.name.trim().toLowerCase() !== segments[idx]) {
            matched = false;
            break;
          }
          cur = cur.folder;
          idx--;
        }
        if (matched) return cand;
      }
      const partial = folders.find(f => {
        const chain = [];
        let cur = f;
        while (cur) {
          chain.unshift(cur.name.trim().toLowerCase());
          cur = cur.folder;
        }
        const joined = chain.join("/");
        return joined.endsWith(segments.join("/")) || joined.includes(segments.join("/"));
      });
      if (partial) return partial;
    }

    const target = segments[segments.length - 1];
    let match = folders.find(f => f.name.trim().toLowerCase() === target);
    if (match) return match;

    match = folders.find(f => f.name.trim().toLowerCase().includes(target));
    if (match) return match;

    if (fallbackKeyword) {
      return folders.find(f => f.name.toLowerCase().includes(fallbackKeyword)) ?? null;
    }
    return null;
  }

  static getFolderDescendantIds(rootFolder) {
    if (!rootFolder) return new Set();
    const ids = new Set([rootFolder.id]);
    let added = true;
    while (added) {
      added = false;
      for (const f of game.folders) {
        if (f.type === "JournalEntry" && f.folder && ids.has(f.folder.id) && !ids.has(f.id)) {
          ids.add(f.id);
          added = true;
        }
      }
    }
    return ids;
  }

  static isJournalShared(journal) {
    if (!journal) return false;
    const levels = OWNERSHIP();
    const def = journal.ownership?.default ?? levels.NONE;
    if (def >= levels.OBSERVER) return true;
    return game.users.some(u => !u.isGM && (journal.ownership?.[u.id] ?? levels.NONE) >= levels.OBSERVER);
  }

  static getFirstJournalImage(journal) {
    if (!journal) return null;
    const imgPage = journal.pages.find(p => p.type === "image" && p.src);
    if (imgPage?.src) return imgPage.src;
    for (const p of journal.pages) {
      if (p.type === "text" && p.text?.content) {
        const m = p.text.content.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (m?.[1]) return m[1];
      }
    }
    return null;
  }

  /* -------------------------------------------- */
  /*  Aides de Jeu, Personnes d'intérêt, Collègues*/
  /* -------------------------------------------- */

  static detectCategory(name, journalId) {
    const customMap = game.settings.get(MODULE_ID, "handoutCategories") || {};
    if (customMap[journalId]) return customMap[journalId];
    for (const cat of HANDOUT_CATEGORIES) {
      if (cat.pattern && cat.pattern.test(name)) return cat.id;
    }
    return "autres";
  }

  static async setHandoutCategory(journalId, categoryId) {
    if (!game.user.isGM) return;
    const current = foundry.utils.deepClone(game.settings.get(MODULE_ID, "handoutCategories") || {});
    if (!categoryId || categoryId === "auto") delete current[journalId];
    else current[journalId] = categoryId;
    await game.settings.set(MODULE_ID, "handoutCategories", current);
  }

  static getHandouts() {
    const { disabled, folder } = this.resolveConfiguredFolder("handoutsFolderId", "handoutsFolderName", "Aides de Jeu", "aide");
    if (disabled) return { folder: null, items: [], disabled: true };
    return { ...this._collectJournalsFromFolder(folder, { withCategories: true }), disabled: false };
  }

  static getPoiList() {
    const { disabled, folder } = this.resolveConfiguredFolder("poiFolderId", "poiFolderPath", "PNJ/Tuerie de Villegouge");
    if (disabled) return { folder: null, items: [], disabled: true };
    return { ...this._collectJournalsFromFolder(folder, { withCategories: false }), disabled: false };
  }

  static getColleaguesList() {
    const { disabled, folder } = this.resolveConfiguredFolder("colleaguesFolderId", "colleaguesFolderPath", "PNJ/Loi");
    if (disabled) return { folder: null, items: [], disabled: true };
    return { ...this._collectJournalsFromFolder(folder, { withCategories: false }), disabled: false };
  }

  static _collectJournalsFromFolder(folder, { withCategories = false } = {}) {
    const folderIds = this.getFolderDescendantIds(folder);
    const readIds = new Set(game.settings.get(MODULE_ID, "readItems") || []);
    const allNotes = game.settings.get(MODULE_ID, "itemNotes") || {};

    let journals = [];
    if (folder) {
      journals = game.journal.filter(j => j.folder && folderIds.has(j.folder.id));
    }

    journals.sort((a, b) => a.name.localeCompare(b.name, "fr", { numeric: true, sensitivity: "base" }));

    const result = [];
    for (const j of journals) {
      const shared = this.isJournalShared(j);
      const visibleToUser = game.user.isGM || j.testUserPermission(game.user, "OBSERVER");
      if (!visibleToUser) continue;

      const entry = {
        id: j.id,
        uuid: j.uuid,
        name: j.name,
        shared,
        isNew: !game.user.isGM && shared && !readIds.has(j.uuid),
        noteCount: Array.isArray(allNotes[j.uuid]) ? allNotes[j.uuid].length : 0,
        pageCount: j.pages.size,
        thumb: this.getFirstJournalImage(j)
      };

      if (withCategories) {
        const catId = this.detectCategory(j.name, j.id);
        const cat = HANDOUT_CATEGORIES.find(c => c.id === catId) ?? HANDOUT_CATEGORIES[HANDOUT_CATEGORIES.length - 1];
        entry.categoryId = cat.id;
        entry.categoryLabel = cat.label;
        entry.categoryIcon = cat.icon;
      }

      result.push(entry);
    }

    return { folder, items: result };
  }

  static async toggleJournalShare(journalId, kindLabel = "Pièce") {
    if (!game.user.isGM) return false;
    const journal = game.journal.get(journalId);
    if (!journal) return false;
    const levels = OWNERSHIP();
    const currentlyShared = this.isJournalShared(journal);
    const nextLevel = currentlyShared ? levels.NONE : levels.OBSERVER;

    await journal.update({ "ownership.default": nextLevel });

    if (!currentlyShared) {
      game.socket.emit(SOCKET_NAME, {
        action: "notifyShare",
        payload: { title: journal.name, kind: kindLabel, uuid: journal.uuid }
      });
      ui.notifications.info(`${kindLabel} partagé(e) : ${journal.name}`);
    } else {
      ui.notifications.info(`${kindLabel} masqué(e) aux joueurs : ${journal.name}`);
    }
    return !currentlyShared;
  }

  static async toggleHandoutShare(journalId) {
    return this.toggleJournalShare(journalId, "Aide de Jeu");
  }

  static async shareJournalByUuid(uuid) {
    if (!game.user.isGM || !uuid) return;
    const doc = await fromUuid(uuid);
    if (!doc) return;
    const levels = OWNERSHIP();

    if (doc.documentName === "JournalEntry") {
      if (!this.isJournalShared(doc)) {
        await doc.update({ "ownership.default": levels.OBSERVER });
        game.socket.emit(SOCKET_NAME, {
          action: "notifyShare",
          payload: { title: doc.name, kind: "Pièce du Fichier", uuid: doc.uuid }
        });
      }
    } else if (doc.documentName === "JournalEntryPage") {
      const parent = doc.parent;
      if (parent && !this.isPageShared(parent, doc)) {
        await this.setPvPageShared(parent, doc, true);
      }
    }
  }

  /* -------------------------------------------- */
  /*  PV / Rapports d'Enquête                     */
  /* -------------------------------------------- */

  static findPvJournal() {
    const savedId = game.settings.get(MODULE_ID, "pvJournalId");
    if (savedId === "__disabled__") return null;
    if (savedId) {
      const byId = game.journal.get(savedId);
      if (byId) return byId;
    }
    const targetName = (game.settings.get(MODULE_ID, "pvJournalName") || "Dossier SRA-2013/05-VG").trim().toLowerCase();
    let journal = game.journal.find(j => j.name.trim().toLowerCase() === targetName);
    if (journal) return journal;
    journal = game.journal.find(j => j.name.trim().toLowerCase().includes(targetName));
    if (journal) return journal;
    return game.journal.find(j => j.name.toLowerCase().includes("sra-2013")) ?? null;
  }

  static isPageShared(journal, page) {
    if (!journal || !page) return false;
    const levels = OWNERSHIP();
    const pageDef = page.ownership?.default ?? levels.INHERIT;
    const parentDef = journal.ownership?.default ?? levels.NONE;
    const effective = pageDef === levels.INHERIT ? parentDef : pageDef;
    if (effective >= levels.OBSERVER) return true;
    return game.users.some(u => !u.isGM && page.testUserPermission(u, "OBSERVER"));
  }

  static getPvPages() {
    const journal = this.findPvJournal();
    if (!journal) return { journal: null, pages: [] };

    const readIds = new Set(game.settings.get(MODULE_ID, "readItems") || []);
    const allNotes = game.settings.get(MODULE_ID, "itemNotes") || {};
    const sortedPages = Array.from(journal.pages).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
    const pages = [];

    for (const p of sortedPages) {
      const shared = this.isPageShared(journal, p);
      const visibleToUser = game.user.isGM || p.testUserPermission(game.user, "OBSERVER");
      if (!visibleToUser) continue;

      pages.push({
        id: p.id,
        uuid: p.uuid,
        journalId: journal.id,
        name: p.name,
        type: p.type,
        shared,
        isNew: !game.user.isGM && shared && !readIds.has(p.uuid),
        noteCount: Array.isArray(allNotes[p.uuid]) ? allNotes[p.uuid].length : 0
      });
    }

    return { journal, pages };
  }

  static async setPvPageShared(journal, page, shouldShare) {
    if (!game.user.isGM || !journal || !page) return false;
    const levels = OWNERSHIP();
    const parentDef = journal.ownership?.default ?? levels.NONE;

    if (shouldShare) {
      if (parentDef < levels.LIMITED) {
        await journal.update({ "ownership.default": levels.LIMITED });
      }
      await page.update({ "ownership.default": levels.OBSERVER });
      game.socket.emit(SOCKET_NAME, {
        action: "notifyShare",
        payload: { title: page.name, kind: "Rapport / PV", uuid: page.uuid }
      });
      ui.notifications.info(`Rapport / PV partagé : ${page.name}`);
      return true;
    } else {
      if (parentDef >= levels.OBSERVER) {
        const updates = [];
        for (const other of journal.pages) {
          if (other.id === page.id) continue;
          const oDef = other.ownership?.default ?? levels.INHERIT;
          if (oDef === levels.INHERIT) {
            updates.push({ _id: other.id, "ownership.default": levels.OBSERVER });
          }
        }
        await journal.update({ "ownership.default": levels.LIMITED });
        if (updates.length) await journal.updateEmbeddedDocuments("JournalEntryPage", updates);
      }
      await page.update({ "ownership.default": levels.NONE });
      ui.notifications.info(`Rapport / PV masqué aux joueurs : ${page.name}`);
      return false;
    }
  }

  static async togglePvPageShare(pageId) {
    const journal = this.findPvJournal();
    if (!journal) return false;
    const page = journal.pages.get(pageId);
    if (!page) return false;
    const shared = this.isPageShared(journal, page);
    return this.setPvPageShared(journal, page, !shared);
  }

  /* -------------------------------------------- */
  /*  Notes des PJs sur AdJ, PV, POI & Collègues  */
  /* -------------------------------------------- */

  static getItemNotes(uuid) {
    if (!uuid) return [];
    const allNotes = game.settings.get(MODULE_ID, "itemNotes") || {};
    const list = Array.isArray(allNotes[uuid]) ? foundry.utils.deepClone(allNotes[uuid]) : [];
    return list.map(n => ({
      ...n,
      canDelete: game.user.isGM || n.authorId === game.user.id
    }));
  }

  static async addItemNote(uuid, text) {
    const clean = (text || "").trim();
    if (!uuid || !clean) {
      ui.notifications.warn("Veuillez saisir un texte pour la note.");
      return false;
    }

    const payload = {
      uuid,
      text: clean,
      authorId: game.user.id,
      authorName: game.user.character?.name || game.user.name
    };

    if (game.user.isGM) {
      await this._gmAddItemNote(payload);
      return true;
    }

    if (!game.users.activeGM) {
      ui.notifications.warn("Un MJ doit être connecté pour enregistrer votre note.");
      return false;
    }

    game.socket.emit(SOCKET_NAME, { action: "addItemNote", payload });
    return true;
  }

  static async _gmAddItemNote(payload) {
    const allNotes = foundry.utils.deepClone(game.settings.get(MODULE_ID, "itemNotes") || {});
    const now = new Date();
    const dateStr = now.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })
      + " " + now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

    const note = {
      id: foundry.utils.randomID(),
      authorId: payload.authorId,
      authorName: payload.authorName,
      createdAt: dateStr,
      text: payload.text
    };

    if (!Array.isArray(allNotes[payload.uuid])) allNotes[payload.uuid] = [];
    allNotes[payload.uuid].unshift(note);
    await game.settings.set(MODULE_ID, "itemNotes", allNotes);
  }

  static async deleteItemNote(uuid, noteId) {
    if (!uuid || !noteId) return false;
    const payload = { uuid, noteId, requesterId: game.user.id };

    if (game.user.isGM) {
      await this._gmDeleteItemNote(payload, true);
      return true;
    }

    if (!game.users.activeGM) {
      ui.notifications.warn("Un MJ doit être connecté pour supprimer cette note.");
      return false;
    }

    game.socket.emit(SOCKET_NAME, { action: "deleteItemNote", payload });
    return true;
  }

  static async _gmDeleteItemNote(payload, isGmDirect = false) {
    const allNotes = foundry.utils.deepClone(game.settings.get(MODULE_ID, "itemNotes") || {});
    const list = allNotes[payload.uuid];
    if (!Array.isArray(list)) return;

    const target = list.find(n => n.id === payload.noteId);
    if (!target) return;
    if (!isGmDirect && target.authorId !== payload.requesterId) return;

    allNotes[payload.uuid] = list.filter(n => n.id !== payload.noteId);
    await game.settings.set(MODULE_ID, "itemNotes", allNotes);
  }

  /* -------------------------------------------- */
  /*  Marquage "Lu" côté client                   */
  /* -------------------------------------------- */

  static async markAsRead(uuid) {
    if (!uuid || game.user.isGM) return;
    const current = new Set(game.settings.get(MODULE_ID, "readItems") || []);
    if (current.has(uuid)) return;
    current.add(uuid);
    await game.settings.set(MODULE_ID, "readItems", Array.from(current));
  }

  /* -------------------------------------------- */
  /*  Requêtes au Fichier (Réquisitions PJ -> MJ) */
  /* -------------------------------------------- */

  static getRequests() {
    const list = foundry.utils.deepClone(game.settings.get(MODULE_ID, "requests") || []);
    return list.map(req => {
      const typeInfo = REQUEST_TYPES.find(t => t.id === req.type) ?? REQUEST_TYPES[REQUEST_TYPES.length - 1];
      const statusInfo = REQUEST_STATUSES[req.status] ?? REQUEST_STATUSES.pending;
      return {
        ...req,
        typeLabel: typeInfo.label,
        typeIcon: typeInfo.icon,
        statusLabel: statusInfo.label,
        statusIcon: statusInfo.icon,
        statusCss: statusInfo.css
      };
    });
  }

  static async createRequest({ type, target, details }) {
    const payload = {
      type: type || "autre",
      target: (target || "").trim(),
      details: (details || "").trim(),
      authorId: game.user.id,
      authorName: game.user.character?.name || game.user.name
    };
    if (!payload.target) {
      ui.notifications.warn("Veuillez indiquer une cible ou un objet pour la requête.");
      return false;
    }

    if (game.user.isGM) {
      await this._gmCreateRequest(payload);
      return true;
    }

    if (!game.users.activeGM) {
      ui.notifications.warn("Aucun MJ connecté pour enregistrer la requête au Fichier.");
      return false;
    }

    game.socket.emit(SOCKET_NAME, { action: "createRequest", payload });
    ui.notifications.info("Requête transmise au Fichier central.");
    return true;
  }

  static async _gmCreateRequest(payload) {
    const list = foundry.utils.deepClone(game.settings.get(MODULE_ID, "requests") || []);
    const nextNum = String(list.length + 1).padStart(3, "0");
    const now = new Date();
    const dateStr = now.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })
      + " " + now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

    const newReq = {
      id: foundry.utils.randomID(),
      refCode: `REQ-${nextNum}`,
      type: payload.type,
      target: payload.target,
      details: payload.details,
      authorId: payload.authorId,
      authorName: payload.authorName,
      createdAt: dateStr,
      updatedAt: dateStr,
      status: "pending",
      gmResponse: "",
      linkedUuid: "",
      linkedLabel: ""
    };

    list.unshift(newReq);
    await game.settings.set(MODULE_ID, "requests", list);

    const typeInfo = REQUEST_TYPES.find(t => t.id === newReq.type) ?? REQUEST_TYPES[REQUEST_TYPES.length - 1];
    ui.notifications.info(`Nouvelle requête [${newReq.refCode}] de ${newReq.authorName} : ${newReq.target}`);

    const gmIds = game.users.filter(u => u.isGM).map(u => u.id);
    await ChatMessage.create({
      whisper: gmIds,
      speaker: { alias: "Le Fichier — Requêtes" },
      content: `
        <div style="border-left:3px solid #38bdf8;padding-left:8px;">
          <strong>${newReq.refCode} — ${foundry.utils.escapeHTML(typeInfo.label)}</strong><br/>
          <em>Demandeur :</em> ${foundry.utils.escapeHTML(newReq.authorName)}<br/>
          <em>Cible :</em> ${foundry.utils.escapeHTML(newReq.target)}<br/>
          ${newReq.details ? `<em>Motif :</em> ${foundry.utils.escapeHTML(newReq.details)}` : ""}
        </div>
      `
    });
  }

  static async updateRequest(requestId, updates, { autoShareLinked = true } = {}) {
    if (!game.user.isGM) return false;
    const list = foundry.utils.deepClone(game.settings.get(MODULE_ID, "requests") || []);
    const idx = list.findIndex(r => r.id === requestId);
    if (idx === -1) return false;

    const now = new Date();
    const dateStr = now.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })
      + " " + now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

    let linkedLabel = list[idx].linkedLabel || "";
    if (updates.linkedUuid !== undefined) {
      if (updates.linkedUuid) {
        const doc = await fromUuid(updates.linkedUuid);
        linkedLabel = doc?.name || "";
      } else {
        linkedLabel = "";
      }
    }

    list[idx] = {
      ...list[idx],
      ...updates,
      linkedLabel,
      updatedAt: dateStr
    };

    await game.settings.set(MODULE_ID, "requests", list);

    if (autoShareLinked && list[idx].linkedUuid && list[idx].status === "done") {
      await this.shareJournalByUuid(list[idx].linkedUuid);
    }

    game.socket.emit(SOCKET_NAME, {
      action: "notifyRequestUpdate",
      payload: {
        refCode: list[idx].refCode,
        target: list[idx].target,
        status: REQUEST_STATUSES[list[idx].status]?.label || list[idx].status
      }
    });

    ui.notifications.info(`Requête ${list[idx].refCode} mise à jour.`);
    return true;
  }

  static async deleteRequest(requestId) {
    if (!game.user.isGM) return false;
    const list = foundry.utils.deepClone(game.settings.get(MODULE_ID, "requests") || []);
    const next = list.filter(r => r.id !== requestId);
    await game.settings.set(MODULE_ID, "requests", next);
    return true;
  }

  /* -------------------------------------------- */
  /*  Tableau d'Enquête Partagé                   */
  /* -------------------------------------------- */

  static getBoardData() {
    const raw = game.settings.get(MODULE_ID, "boardData") || {};
    return {
      cards: foundry.utils.deepClone(Array.isArray(raw.cards) ? raw.cards : []),
      links: foundry.utils.deepClone(Array.isArray(raw.links) ? raw.links : []).map(l => ({
        ...l,
        points: Array.isArray(l.points) ? l.points : []
      }))
    };
  }

  static async mutateBoard(op, payload) {
    if (game.user.isGM) {
      await this._gmMutateBoard(op, payload);
      return true;
    }
    if (!game.users.activeGM) {
      ui.notifications.warn("Un MJ doit être connecté pour enregistrer les modifications du Tableau d'Enquête.");
      return false;
    }
    game.socket.emit(SOCKET_NAME, {
      action: "mutateBoard",
      payload: { op, data: payload }
    });
    return true;
  }

  static async _gmMutateBoard(op, data) {
    const board = this.getBoardData();

    switch (op) {
      case "addCard": {
        const card = {
          id: data.id || foundry.utils.randomID(),
          type: data.type || "note",
          x: Math.round(Number(data.x) || 120),
          y: Math.round(Number(data.y) || 120),
          title: (data.title || "Nouvelle note").trim(),
          body: (data.body || "").trim(),
          img: data.img || "",
          color: data.color || "yellow",
          uuid: data.uuid || "",
          authorName: data.authorName || game.user.name
        };
        board.cards.push(card);
        break;
      }
      case "updateCard": {
        const card = board.cards.find(c => c.id === data.id);
        if (!card) return;
        if (data.x !== undefined) card.x = Math.round(Number(data.x));
        if (data.y !== undefined) card.y = Math.round(Number(data.y));
        if (data.title !== undefined) card.title = String(data.title).trim();
        if (data.body !== undefined) card.body = String(data.body).trim();
        if (data.color !== undefined) card.color = data.color;
        if (data.img !== undefined) card.img = data.img;
        break;
      }
      case "deleteCard": {
        board.cards = board.cards.filter(c => c.id !== data.id);
        board.links = board.links.filter(l => l.fromId !== data.id && l.toId !== data.id);
        break;
      }
      case "addLink": {
        if (!data.fromId || !data.toId || data.fromId === data.toId) return;
        const exists = board.links.some(
          l => (l.fromId === data.fromId && l.toId === data.toId) || (l.fromId === data.toId && l.toId === data.fromId)
        );
        if (exists) return;
        board.links.push({
          id: data.id || foundry.utils.randomID(),
          fromId: data.fromId,
          toId: data.toId,
          color: data.color || "red",
          label: (data.label || "").trim(),
          points: Array.isArray(data.points) ? data.points : []
        });
        break;
      }
      case "updateLink": {
        const link = board.links.find(l => l.id === data.id);
        if (!link) return;
        if (data.color !== undefined) link.color = data.color;
        if (data.label !== undefined) link.label = String(data.label).trim();
        if (Array.isArray(data.points)) {
          link.points = data.points.map(pt => ({
            x: Math.round(Number(pt.x) || 0),
            y: Math.round(Number(pt.y) || 0)
          }));
        }
        break;
      }
      case "addLinkPoint": {
        const link = board.links.find(l => l.id === data.id);
        if (!link) return;
        if (!Array.isArray(link.points)) link.points = [];
        const pt = { x: Math.round(Number(data.x) || 0), y: Math.round(Number(data.y) || 0) };
        if (Number.isInteger(data.insertIndex) && data.insertIndex >= 0 && data.insertIndex <= link.points.length) {
          link.points.splice(data.insertIndex, 0, pt);
        } else {
          link.points.push(pt);
        }
        break;
      }
      case "moveLinkPoint": {
        const link = board.links.find(l => l.id === data.id);
        if (!link || !Array.isArray(link.points) || !link.points[data.index]) return;
        link.points[data.index] = {
          x: Math.round(Number(data.x) || 0),
          y: Math.round(Number(data.y) || 0)
        };
        break;
      }
      case "deleteLinkPoint": {
        const link = board.links.find(l => l.id === data.id);
        if (!link || !Array.isArray(link.points)) return;
        if (data.index >= 0 && data.index < link.points.length) {
          link.points.splice(data.index, 1);
        }
        break;
      }
      case "deleteLink": {
        board.links = board.links.filter(l => l.id !== data.id);
        break;
      }
      case "clearBoard": {
        board.cards = [];
        board.links = [];
        break;
      }
      default:
        return;
    }

    await game.settings.set(MODULE_ID, "boardData", board);
  }

  /* -------------------------------------------- */
  /*  Routeur Socket                              */
  /* -------------------------------------------- */

  static async handleSocketMessage(msg) {
    if (!msg?.action) return;

    const isActiveGM = game.user.isGM && game.users.activeGM?.id === game.user.id;

    if (msg.action === "createRequest" && isActiveGM) {
      await this._gmCreateRequest(msg.payload);
      return;
    }

    if (msg.action === "mutateBoard" && isActiveGM) {
      await this._gmMutateBoard(msg.payload.op, msg.payload.data);
      return;
    }

    if (msg.action === "addItemNote" && isActiveGM) {
      await this._gmAddItemNote(msg.payload);
      return;
    }

    if (msg.action === "deleteItemNote" && isActiveGM) {
      await this._gmDeleteItemNote(msg.payload, false);
      return;
    }

    if (msg.action === "notifyShare" && !game.user.isGM) {
      ui.notifications.info(`Le Fichier — Nouvelle pièce (${msg.payload.kind}) : ${msg.payload.title}`);
    }

    if (msg.action === "notifyRequestUpdate" && !game.user.isGM) {
      ui.notifications.info(`Le Fichier — Requête ${msg.payload.refCode} (${msg.payload.target}) : ${msg.payload.status}`);
    }
  }
}
