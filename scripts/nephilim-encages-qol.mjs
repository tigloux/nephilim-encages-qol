import { MODULE_ID, SOCKET_NAME } from "./constants.mjs";
import { EncagesDataManager } from "./data-manager.mjs";
import { EncagesTerminalApp } from "./terminal-app.mjs";
import { EncagesConfigApp } from "./config-app.mjs";

Hooks.once("init", () => {
  console.log(`[${MODULE_ID}] Initialisation du module Le Fichier & Tableau d'Enquête (System-Agnostic)`);

  game.settings.registerMenu(MODULE_ID, "configMenu", {
    name: "Configurer Le Fichier (Dossiers & Rapports)",
    label: "Ouvrir la configuration",
    hint: "Sélectionnez les dossiers de Journaux (AdJ, Personnes d'intérêt, Collègues), le Journal des Rapports/PV et le titre de l'enquête.",
    icon: "fa-solid fa-sliders",
    type: EncagesConfigApp,
    restricted: true
  });

  game.settings.register(MODULE_ID, "caseSubtitle", {
    name: "Référence / Sous-titre de l'enquête",
    scope: "world",
    config: false,
    type: String,
    default: "SRA-2013/05-VG",
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "handoutsFolderId", {
    name: "ID du dossier Aides de Jeu",
    scope: "world",
    config: false,
    type: String,
    default: "",
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "pvJournalId", {
    name: "ID du Journal des Rapports / PV",
    scope: "world",
    config: false,
    type: String,
    default: "",
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "poiFolderId", {
    name: "ID du dossier Personnes d'intérêt",
    scope: "world",
    config: false,
    type: String,
    default: "",
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "colleaguesFolderId", {
    name: "ID du dossier Collègues",
    scope: "world",
    config: false,
    type: String,
    default: "",
    onChange: () => EncagesTerminalApp.refreshIfOpen()
  });

  game.settings.register(MODULE_ID, "handoutsFolderName", {
    scope: "world",
    config: false,
    type: String,
    default: "Aides de Jeu"
  });

  game.settings.register(MODULE_ID, "pvJournalName", {
    scope: "world",
    config: false,
    type: String,
    default: "Dossier SRA-2013/05-VG"
  });

  game.settings.register(MODULE_ID, "poiFolderPath", {
    scope: "world",
    config: false,
    type: String,
    default: "PNJ/Tuerie de Villegouge"
  });

  game.settings.register(MODULE_ID, "colleaguesFolderPath", {
    scope: "world",
    config: false,
    type: String,
    default: "PNJ/Loi"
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
      openTerminal: (tab = null) => EncagesTerminalApp.open(tab),
      openBoard: () => EncagesTerminalApp.open("board"),
      openRequests: () => EncagesTerminalApp.open("requests"),
      openPv: () => EncagesTerminalApp.open("pv"),
      openPoi: () => EncagesTerminalApp.open("poi"),
      openColleagues: () => EncagesTerminalApp.open("colleagues"),
      openConfig: () => new EncagesConfigApp().render({ force: true }),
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
  "deleteJournalEntryPage",
  "createFolder",
  "updateFolder",
  "deleteFolder"
]) {
  Hooks.on(hookName, () => EncagesTerminalApp.refreshIfOpen());
}

// Boutons adaptatifs dans SceneControls V14 :
// - Sous l'onglet "Nephilim" si le système est nephilim2e (ou si controls.nephilim existe déjà)
// - Sous un onglet dédié "Le Fichier" sur tout autre système Foundry
Hooks.on("getSceneControlButtons", (controls) => {
  const useNephilimGroup = game.system.id === "nephilim2e" || Boolean(controls.nephilim);
  const groupKey = useNephilimGroup ? "nephilim" : "lefichier";

  controls[groupKey] ??= {
    name: groupKey,
    title: useNephilimGroup ? "Nephilim 2E & Modules" : "Le Fichier — Enquête",
    icon: useNephilimGroup ? "fa-solid fa-sun" : "fa-solid fa-database",
    order: 20,
    visible: true,
    onChange: () => {},
    onToolChange: () => {},
    tools: {}
  };

  controls[groupKey].tools.encagesTerminal = {
    name: "encagesTerminal",
    title: "Le Fichier — Terminal d'Enquête",
    icon: "fa-solid fa-database",
    order: 20,
    button: true,
    visible: true,
    onChange: () => EncagesTerminalApp.open()
  };
  controls[groupKey].tools.encagesBoard = {
    name: "encagesBoard",
    title: "Tableau d'Enquête Partagé",
    icon: "fa-solid fa-diagram-project",
    order: 21,
    button: true,
    visible: true,
    onChange: () => EncagesTerminalApp.open("board")
  };
});
