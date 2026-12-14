# Les Encagés — Le Fichier & Tableau d'Enquête (`nephilim-encages-qol`)

Module de confort de jeu (QoL) pour **Foundry VTT V14** (compatible V13), conçu pour faire jouer la campagne **Les Encagés** avec le système **Nephilim 2E × Cthulhu Hack** (`nephilim2e` + `cthack-encages`).

Il simule un **système informatique central d'enquête (« Le Fichier »)** accessible au MJ et aux Joueurs, complété par un **Tableau d'Enquête partagé** en temps réel (sans aucune dépendance externe).

---

## Prérequis & Compatibilité

* **Foundry VTT** : V13 / **V14** (vérifié V14)
* **Système recommandé** : `nephilim2e`
* **Module recommandé** : `cthack-encages`
* **Dépendances externes** : aucune (utilise `ApplicationV2` et le `game.socket` natif de Foundry)

---

## Accès rapide

Le module ajoute deux boutons visibles par le **MJ et les Joueurs** dans l'onglet dédié **Nephilim 2E & Modules** (icône Soleil dans la première colonne à gauche de la scène) :

* **Le Fichier — Terminal d'Enquête** : ouvre le terminal central (Aides de Jeu, PV, Personnes d'intérêt, Collègues, Requêtes).
* **Tableau d'Enquête Partagé** : ouvre directement le tableau collaboratif.

---

## Fonctionnalités

### 1. Aides de Jeu (classement automatique & partage 1 clic)
* Lit les Journaux du dossier configuré (`Aides de Jeu` par défaut, même sans sous-dossiers) et les classe automatiquement par mots-clés en **7 catégories** (*PV/Rapports/Analyses*, *Presse*, *Lettres/Carnets*, *Photos/Plans*, *Fiches/Identités*, *Occulte/Énigmes*, *Autres*).
* **Côté MJ** : pastille de statut (**Partagée** / **Confidentielle**), filtres rapides (*Toutes / Partagées / Masquées*), recatégorisation manuelle, partage en 1 clic (`ownership.default`) et projection à tous les joueurs.
* **Côté PJ** : accès uniquement aux pièces partagées, badge **NOUVEAU** jusqu'à la première lecture, recherche par mot-clé et filtre par catégorie.
* **Lecteur intégré** : lecture directe dans le terminal, clic sur les images pour zoomer (`ImagePopout`), bouton **Détacher** (ouvre la fiche Journal Foundry) et bouton **Épingler** (envoie la pièce sur le Tableau d'Enquête).

### 2. PV d'Enquête (`Dossier SRA-2013/05-VG`)
* Liste les pages du Journal de PV dans l'ordre.
* **Partage chirurgical page par page** : partager un PV passe automatiquement le Journal parent en `LIMITED` et uniquement la page choisie en `OBSERVER`, sans exposer les autres PV.
* Préserve la mise en page officielle des PV dans le lecteur intégré.

### 3. Personnes d'intérêt & Collègues
* **Personnes d'intérêt** : branché par défaut sur le dossier de Journaux `PNJ/Tuerie de Villegouge`.
* **Collègues** : branché par défaut sur le dossier de Journaux `PNJ/Loi`.
* Affiche automatiquement les portraits en miniature dans la liste, avec partage en 1 clic, lecture intégrée et épinglage direct en carte PNJ sur le Tableau d'Enquête.

### 4. Notes d'enquête partagées des PJ
* Disponible en bas du lecteur intégré sur chaque **Aide de Jeu**, **PV**, **Personne d'intérêt** et **Collègue**.
* Les joueurs (et le MJ) peuvent consigner des observations, hypothèses ou alibis horodatés et signés du nom de leur personnage.
* Un compteur jaune s'affiche dans la liste de gauche dès qu'une fiche contient des notes.

### 5. Requêtes & Réquisitions au Fichier
* **Côté PJ** : formulaire d'enregistrement (*Immatriculation SIV*, *Réquisition financière/bancaire*, *Réquisition téléphonique / FADETTES*, *Casier TAJ / FPR*, *Demande d'analyse IRGCN / PTS*, *État civil / Cadastre*, *Autre*). Chaque requête est numérotée (`REQ-001`, etc.), horodatée et chuchotée au MJ dans le chat.
* **Côté MJ** : gestion du statut (*En attente*, *En cours*, *Traitée*, *Sans résultat / Refusée*), rédaction d'une réponse officielle et possibilité de **lier une AdJ, un PV ou une fiche PNJ** (avec partage automatique dès le passage en *Traitée*).

### 6. Tableau d'Enquête Partagé
* **Collaboratif en temps réel** (MJ + PJ) avec déplacement du fond, zoom à la molette et mode fenêtre agrandie.
* **3 types de cartes** :
  * **Notes / Post-it** (5 couleurs, titre et texte modifiables).
  * **Pièces / Fiches** (AdJ, PV, PNJ) avec bouton **Ouvrir** vers le document.
  * **PNJ / Photos** (depuis un Acteur Foundry ou une URL libre) avec cadre portrait.
* **Glisser-déposer natif** : glissez directement un Journal, une Page ou un Acteur depuis Foundry sur le Tableau pour l'épingler.
* **Fils de couleur à angles** : 6 couleurs, libellé optionnel, et **punaises d'angle** pour courber les fils :
  * **Double-clic** sur un fil : ajoute un angle (ou bouton *+ Angle* dans l'édition du fil).
  * **Glisser-déposer** sur une punaise d'angle : déforme le fil en direct.
  * **Clic droit** sur une punaise d'angle : supprime l'angle (ou bouton *Tendre droit* pour tout réinitialiser).

---

## Installation

1. Copiez le dossier `nephilim-encages-qol` dans votre répertoire Foundry `Data/modules/`.
2. Dans votre monde Foundry (`nephilim2e`), activez **Les Encagés — Le Fichier & Tableau d'Enquête (QoL)** dans *Gestion des modules*.
3. Rechargez la page (**Ctrl + F5**).

---

## Configuration (Paramètres du module)

Tous les chemins de dossiers sont personnalisables dans *Paramètres de configuration → Paramètres des modules* :

| Paramètre | Valeur par défaut | Description |
| :--- | :--- | :--- |
| **Dossier des Aides de Jeu** | `Aides de Jeu` | Dossier de Journaux contenant les AdJ. |
| **Journal des PV d'Enquête** | `Dossier SRA-2013/05-VG` | Journal regroupant les pages de PV. |
| **Dossier des Personnes d'intérêt** | `PNJ/Tuerie de Villegouge` | Chemin du dossier de Journaux des personnes d'intérêt. |
| **Dossier des Collègues** | `PNJ/Loi` | Chemin du dossier de Journaux des collègues. |

---

## API Macros

Le module expose une API pour vos macros personnalisées :

```js
const api = game.modules.get("nephilim-encages-qol")?.api;
api?.openTerminal();    // Ouvre sur les Aides de Jeu
api?.openPv();          // Ouvre sur les PV d'Enquête
api?.openPoi();         // Ouvre sur les Personnes d'intérêt
api?.openColleagues();  // Ouvre sur les Collègues
api?.openRequests();    // Ouvre sur les Requêtes
api?.openBoard();       // Ouvre sur le Tableau d'Enquête
```
