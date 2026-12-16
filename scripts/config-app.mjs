import { MODULE_ID } from "./constants.mjs";
import { EncagesDataManager } from "./data-manager.mjs";
import { EncagesTerminalApp } from "./terminal-app.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class EncagesConfigApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "nephilim-encages-config",
    classes: ["nephilim-encages-qol", "neq-config-app"],
    tag: "form",
    window: {
      title: "Configuration — Le Fichier",
      icon: "fa-solid fa-sliders",
      resizable: false
    },
    position: {
      width: 560,
      height: "auto"
    },
    form: {
      handler: EncagesConfigApp.#onSubmit,
      closeOnSubmit: true
    }
  };

  static PARTS = {
    form: {
      template: `modules/${MODULE_ID}/templates/config.html`
    }
  };

  async _prepareContext(_options) {
    const folders = EncagesDataManager.getJournalFolderOptions();
    const journals = EncagesDataManager.getJournalOptions();

    const handoutsId = EncagesDataManager.getEffectiveFolderId("handoutsFolderId", "handoutsFolderName", "aide");
    const poiId = EncagesDataManager.getEffectiveFolderId("poiFolderId", "poiFolderPath");
    const colleaguesId = EncagesDataManager.getEffectiveFolderId("colleaguesFolderId", "colleaguesFolderPath");
    const pvId = EncagesDataManager.getEffectivePvJournalId();

    return {
      caseSubtitle: game.settings.get(MODULE_ID, "caseSubtitle") ?? "",
      handoutsFolderId: handoutsId,
      poiFolderId: poiId,
      colleaguesFolderId: colleaguesId,
      pvJournalId: pvId,
      folders,
      journals
    };
  }

  static async #onSubmit(_event, _form, formData) {
    const data = formData.object;
    await game.settings.set(MODULE_ID, "caseSubtitle", String(data.caseSubtitle ?? "").trim());
    await game.settings.set(MODULE_ID, "handoutsFolderId", String(data.handoutsFolderId ?? ""));
    await game.settings.set(MODULE_ID, "pvJournalId", String(data.pvJournalId ?? ""));
    await game.settings.set(MODULE_ID, "poiFolderId", String(data.poiFolderId ?? ""));
    await game.settings.set(MODULE_ID, "colleaguesFolderId", String(data.colleaguesFolderId ?? ""));

    ui.notifications.info("Configuration de Le Fichier enregistrée.");
    EncagesTerminalApp.refreshIfOpen();
  }
}
