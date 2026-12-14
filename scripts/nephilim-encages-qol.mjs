import { MODULE_ID, SOCKET_NAME } from "./constants.mjs";
import { EncagesDataManager } from "./data-manager.mjs";
import { EncagesTerminalApp } from "./terminal-app.mjs";

Hooks.once("init", () => {
  console.log(`[${MODULE_ID}] Initialisation du module Les Encagés QoL (Le Fichier & Tableau d'Enquête)`);

  game.settings.register(MODULE_ID, "handoutsFolderName", {
    name: "Dossier des Aides de Jeu",
    hint: "Nom ou chemin du dossier de Journaux contenant les Aides de Jeu (ex : Aides de Jeu).",
    scope: "world",
    config: true,
    type: String,
    default: "Aides de Jeu",
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "pvJournalName", {
    name: "Journal des PV d'Enquête",
    hint: "Nom du Journal regroupant les pages de PV d'enquête (ex : Dossier SRA-2013/05-VG).",
    scope: "world",
    config: true,
    type: String,
    default: "Dossier SRA-2013/05-VG",
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "poiFolderPath", {
    name: "Dossier des Personnes d'intérêt",
    hint: "Chemin du dossier de Journaux des Personnes d'intérêt (ex : PNJ/Tuerie de Villegouge).",
    scope: "world",
    config: true,
    type: String,
    default: "PNJ/Tuerie de Villegouge",
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "colleaguesFolderPath", {
    name: "Dossier des Collègues",
    hint: "Chemin du dossier de Journaux des Collègues (ex : PNJ/Loi).",
    scope: "world",
    config: true,
    type: String,
    default: "PNJ/Loi",
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "handoutCategories", {
    name: "Catégories personnalisées des AdJ",
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "itemNotes", {
    name: "Notes d'enquête sur les pièces et fiches",
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "requests", {
    name: "Requêtes au Fichier",
    scope: "world",
    config: false,
    type: Array,
    default: [],
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "boardData", {
    name: "Données du Tableau d'Enquête",
    scope: "world",
    config: false,
    type: Object,
    default: { cards: [], links: [] },
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "readItems", {
    name: "Pièces déjà consultées (client)",
    scope: "client",
    config: false,
    type: Array,
    default: []
  });

  const mod = game.modules.get(MODULE_ID);
  if (mod) {
    mod.api = {
      openTerminal: (tab = "handouts") => EncagesTerminalApp.open(tab),
      openBoard: () => EncagesTerminalApp.open("board"),
      openRequests: () => EncagesTerminalApp.open("requests"),
      openPv: () => EncagesTerminalApp.open("pv"),
      openPoi: () => EncagesTerminalApp.open("poi"),
      openColleagues: () => EncagesTerminalApp.open("colleagues"),
      dataManager: EncagesDataManager
    };
  }
});

Hooks.once("ready", () => {
  game.socket.on(SOCKET_NAME, (msg) => {
    EncagesDataManager.handleSocketMessage(msg);
  });
});

for (const hookName of [
  "createJournalEntry",
  "updateJournalEntry",
  "deleteJournalEntry",
  "createJournalEntryPage",
  "updateJournalEntryPage",
  "deleteJournalEntryPage"
]) {
  Hooks.on(hookName, () => EncagesTerminalApp.refreshIfOpen());
}

// Boutons dans l'onglet dédié "Nephilim" (Foundry V14) — visibles MJ ET Joueurs
Hooks.on("getSceneControlButtons", (controls) => {
  controls.nephilim ??= {
    name: "nephilim",
    title: "Nephilim 2E & Modules",
    icon: "fa-solid fa-sun",
    order: 20,
    visible: true,
    onChange: () => {},
    onToolChange: () => {},
    tools: {}
  };

  controls.nephilim.tools.encagesTerminal = {
    name: "encagesTerminal",
    title: "Le Fichier — Terminal d'Enquête (AdJ, PV, PNJ & Requêtes)",
    icon: "fa-solid fa-database",
    order: 20,
    button: true,
    visible: true,
    onChange: () => EncagesTerminalApp.open("handouts")
  };
  controls.nephilim.tools.encagesBoard = {
    name: "encagesBoard",
    title: "Tableau d'Enquête Partagé",
    icon: "fa-solid fa-diagram-project",
    order: 21,
    button: true,
    visible: true,
    onChange: () => EncagesTerminalApp.open("board")
  };
});
