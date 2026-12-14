export const MODULE_ID = "nephilim-encages-qol";
export const SOCKET_NAME = `module.${MODULE_ID}`;

export const HANDOUT_CATEGORIES = [
  {
    id: "pv",
    label: "PV, Rapports & Analyses",
    icon: "fa-solid fa-file-shield",
    pattern: /\b(pv|proc[eè]s|rapport|audition|autopsie|constat|enqu[eê]te|analyse|labo|expertise|m[eé]dic|l[eé]giste|gendarmerie|police|r[eé]quisition|fadette|t[eé]l[eé]phon|immatricul|siv|bancaire)/i
  },
  {
    id: "presse",
    label: "Presse & Articles",
    icon: "fa-solid fa-newspaper",
    pattern: /\b(article|presse|journal|coupure|gazette|midi|d[eé]p[eê]che|quotidien|hebdo|magazine|interview|infos)/i
  },
  {
    id: "correspondance",
    label: "Lettres, Carnets & Notes",
    icon: "fa-solid fa-envelope-open-text",
    pattern: /\b(lettre|courrier|mail|email|sms|message|carnet|note|t[eé]moignage|post-?it|mot|carte postale|manuscrit|agenda|journal intime)/i
  },
  {
    id: "visuels",
    label: "Photos, Plans & Cartes",
    icon: "fa-solid fa-camera-retro",
    pattern: /\b(photo|plan|carte|sch[eé]ma|croquis|planche|portrait|clich[eé]|image|vue|immeuble|maison|lieu|abbaye|labyrinthe|village)/i
  },
  {
    id: "personnes",
    label: "Fiches & Identités",
    icon: "fa-solid fa-id-card",
    pattern: /\b(fiche|identit[eé]|dossier|profil|biographie|cv|casier|ant[eé]c[eé]dent|victime|suspect|t[eé]moin|famille|g[eé]n[eé]alogie|lombardi|aubeterre)/i
  },
  {
    id: "occulte",
    label: "Occulte & Énigmes",
    icon: "fa-solid fa-eye",
    pattern: /\b(occulte|rituel|symbole|glyphe|arcane|herm[eé]|codex|grimoire|alchimi|magi|kabbale|nephilim|stase|pentacle|rune|crypt|[eé]nigme)/i
  },
  {
    id: "autres",
    label: "Autres Pièces",
    icon: "fa-solid fa-file-lines",
    pattern: null
  }
];

export const REQUEST_TYPES = [
  { id: "immatriculation", label: "Immatriculation (SIV)", icon: "fa-solid fa-car" },
  { id: "financiere", label: "Réquisition financière / bancaire", icon: "fa-solid fa-building-columns" },
  { id: "telephonique", label: "Réquisition téléphonique (FADETTES / bornage)", icon: "fa-solid fa-phone-volume" },
  { id: "antecedents", label: "Fichier antécédents / Casier (TAJ / FPR)", icon: "fa-solid fa-fingerprint" },
  { id: "analyse", label: "Demande d'analyse laboratoire (IRGCN / PTS)", icon: "fa-solid fa-flask" },
  { id: "etatcivil", label: "État civil / Cadastre / Entreprises", icon: "fa-solid fa-landmark" },
  { id: "autre", label: "Autre recherche / Réquisition", icon: "fa-solid fa-magnifying-glass" }
];

export const REQUEST_STATUSES = {
  pending: { id: "pending", label: "En attente", icon: "fa-solid fa-clock", css: "status-pending" },
  in_progress: { id: "in_progress", label: "En cours", icon: "fa-solid fa-spinner", css: "status-progress" },
  done: { id: "done", label: "Traitée", icon: "fa-solid fa-circle-check", css: "status-done" },
  rejected: { id: "rejected", label: "Sans résultat / Refusée", icon: "fa-solid fa-circle-xmark", css: "status-rejected" }
};

export const NOTE_COLORS = [
  { id: "yellow", label: "Jaune", hex: "#f6e58d", border: "#d4b73b", text: "#2c2408" },
  { id: "blue", label: "Bleu", hex: "#c7ecee", border: "#5fa8d3", text: "#0d2838" },
  { id: "pink", label: "Rose", hex: "#f8c8dc", border: "#d46a92", text: "#3b1022" },
  { id: "green", label: "Vert", hex: "#c8f2d4", border: "#4ca96c", text: "#10331c" },
  { id: "slate", label: "Gris", hex: "#dfe4ea", border: "#747d8c", text: "#1e272e" }
];

export const LINK_COLORS = [
  { id: "red", label: "Suspect / Danger", hex: "#e74c3c" },
  { id: "blue", label: "Lien avéré", hex: "#3498db" },
  { id: "gold", label: "Hypothèse / Occulte", hex: "#f1c40f" },
  { id: "green", label: "Lieu / Témoin", hex: "#2ecc71" },
  { id: "purple", label: "Arcane / Mystère", hex: "#9b59b6" },
  { id: "white", label: "Chronologie", hex: "#ecf0f1" }
];
