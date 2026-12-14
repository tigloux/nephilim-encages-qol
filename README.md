# Nephilim (2e Édition) × Cthulhu Hack — Système Foundry VTT V14

Système non officiel pour **Foundry Virtual Tabletop (V14)** combinant les règles de **Nephilim (2e Édition)** avec les mécaniques d'enquête et de gestion de ressources de **Cthulhu Hack** (*Dés de Ressources* et *Sauvegardes*).

Conçu nativement pour **Foundry V14** (`ApplicationV2`, `ActorSheetV2`, `TypeDataModel`), ce système propose une interface soignée de type *Grimoire* et de nombreux assistants pour fluidifier la création de personnage et le jeu en séance.

---

## ✨ Fonctionnalités principales

### 1. Fiche de Personnage Nephilim (*Thème Grimoire Sombre & Or*)
* **En-tête interactif :** portrait encadré, identité Kaïm & Simulacre, 5 pilules rapides (**Ka Global**, **Vision-Ka**, **Khaïba**, **Narcose**, **Stase**), barre de **Santé cliquable** (*Indemne* à *Mortel*, état *Soigné* et jet de *Résistance à la douleur*).
* **Onglet principal « Synthèse » (2 colonnes) :**
  * **Colonne gauche :** Pentacle vectoriel SVG interactif (calcul auto ou manuel, rangs, conjonctions astrologiques, tiroir dépliable pour la Stase, les Cycles basaltiques et les 5 Métamorphoses), **Méta-caractéristiques** (d100 + sauvegardes 1d20), attributs dérivés (*Ka-Soleil, Niveau Social, Éducation, Proches*), **Dés de Ressources Cthulhu Hack** (*Torches, Bagou, Richesse, Respect*) avec bascule *Avantage / Normal / Désavantage*, et bloc **Armes équipées** pour attaquer en un clic.
  * **Colonne droite (panneau parchemin) :** remonte uniquement vos **Compétences favorites (`★`)** et vos **Sortilèges, Invocations & Formules favoris (`★`)**, classés par catégorie, ainsi que l'accès rapide aux 3 Sciences Occultes et à l'**Énochien** (`Ka × 2`).
* **Onglet « Simulacre » :** identité civile complète, caractéristiques de base, attributs sociaux (*Opportunité*, *Culture Moderne* calculées automatiquement) et éditeur de biographie.
* **Onglet « Compétences » :** groupes repliables, filtre Favoris, gestion Nephilim / Simulacre, spécialités libres et **marques d'XP** (`✓`, `○`, `✕`, `★`).
* **Onglet « Sciences Occultes » :** Magie, Kabbale et Alchimie classées par cercle avec descriptions dépliables, suivi des doses et multiplicateurs journaliers d'Alchimie.
* **Onglets « Équipement » & « Notes & Stase » :** gestion des armes, armures équipables, incarnations passées, artefacts/refuges, localisation de la stase et éditeur `<prose-mirror>` pleine hauteur.
* **Pied de page fixe :** affichage en direct des **Éphémérides du jour**, statut de la Passe d'armes, accès direct à la **Table de Résolution Universelle** (avec convertisseur `% → POT ÷ 5`), au **Jet de Potentiel** et au **Modificateur global**.

### 2. Fiches PNJ & Créatures différenciées
* **Humain / PNJ (*Thème Ardoise Bleutée & Argent*) :** barre de santé cliquable, caractéristiques + Ka-Soleil, armes/armures, compétences rapides et notes.
* **Créature / Entité (*Thème Obsidienne & Améthyste*) :** Ka / Contrat avec jet `Ka × 3`, élément, Monde/Séphirah, protections physique/magique, clause de rupture et pouvoirs.

### 3. Assistants & Outils MJ
* **Assistant d'Incarnation (`IncarnationWizardApp`) :**
  * Catalogue complet des **21 Époques d'Incarnation** (Livre de base + ajouts du supplément *Le Compagnon*).
  * Deux modes : **Création standard (2d6)** et **Nephilim préexistant (saisie libre)**.
  * Gestion automatique du Vécu, de la Sapience, des simulacres, des intrigues occultes, des jets de remise en stase (1d6), des choix exclusifs et de la sélection directe des sorts depuis les compendiums.
* **Assistant de Progression (Effet Prométhée) :** suivi et résolution des marques XP accumulées en partie.
* **Panneau MJ Éphémérides & Conjonctions :** changement du jour planétaire, du mois zodiacal et du modificateur astrologique appliqué automatiquement aux fiches.
* **Moteur de jets complet :** d100 Nephilim 2E (critiques, marges, risque d'Ombre sur échec critique du Simulacre), Khaïba, Narcose, Sauvegardes 1d20 et dégradation des Dés de Ressources en un clic depuis le chat.

### 4. Compendiums & Confort de jeu
* **7 Compendiums organisés en dossiers :**
  * *Sciences Occultes :* Sortilèges (Magie), Invocations (Kabbale), Formules & Spagyrie (Alchimie).
  * *Équipement & Incarnations :* Armes & Orichalque, Armures & Protections, Équipement / Focus / Artefacts, Époques d'Incarnation.
* **Visionneuse d'images zoomable & scrollable (`ImagePopout`) :** barre de zoom (`+`, `−`, `1:1`, `Ajuster`), molette centrée sur le curseur et déplacement au clic-glisser pour les aides de jeu.
* **Styles dédiés pour les Journaux :** feuilles de style isolées pour intégrer des **PV d'enquête / Portail Gendarmerie** (`.page-sheet`, `.portal-container`, `.pv-page`) et des pages **Herméthèque / Volet Occulte** (`.sanctuary-container`, `.arcane-page`) sans altérer les journaux classiques.

---

## 📦 Installation & Mise à jour (Foundry VTT V14)

### Installation via le Manifeste (recommandé)
1. Ouvrez Foundry VTT V14 et allez dans **Game Systems** → **Install System**.
2. Collez l'URL de manifeste suivante dans le champ **Manifest URL** :
   ```text
   https://github.com/tigloux/nephilim2e/releases/latest/download/system.json
   ```
3. Cliquez sur **Install**. Les futures mises à jour seront détectées automatiquement par Foundry grâce au lien `latest`.

### Installation manuelle
1. Téléchargez l'archive `nephilim2e.zip` depuis la page des [Releases GitHub](https://github.com/tigloux/nephilim2e/releases).
2. Extrayez son contenu dans votre dossier Foundry `Data/systems/nephilim2e/` (le fichier `system.json` doit se trouver directement à la racine de ce dossier).
3. Redémarrez Foundry VTT.

---

## 🗂️ Structure du dépôt

```text
nephilim2e/
├── system.json             # Manifeste du système Foundry V14
├── nephilim2e.mjs          # Point d'entrée ES Module
├── assets/                 # Ressources graphiques (pentacle, icônes)
├── lang/                   # Traduction française (fr.json)
├── module/
│   ├── apps/               # Assistants (Incarnation, Progression, Éphémérides)
│   ├── data/               # TypeDataModels (Actors & Items)
│   ├── helpers/            # Moteurs de jets, combat, sciences occultes
│   └── sheets/             # ActorSheetV2 (Nephilim, Humain, Créature) & ItemSheetV2
├── packs/                  # Compendiums (sorts, équipements, incarnations)
├── styles/                 # Feuille de styles (nephilim2e.css)
└── templates/              # Templates Handlebars (fiches & dialogues)
```

---

## ⚖️ Licence & Mentions légales

* **Nephilim** est une marque déposée et un jeu de rôle créé par Fabrice Lamidey et Frédéric Weil (édité par Multisim / Mnémos).
* **The Cthulhu Hack** est un jeu de rôle créé par Paul Baldowski (édité en français par Les XII Singes).
* Ce système Foundry VTT est un projet communautaire **non officiel et à but non lucratif**, réalisé par des fans pour faciliter le jeu en ligne.