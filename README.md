# Level Up RPG — projet CodeWash

Jeu éducatif de type RPG (lecture, maths, écriture, nettoyage, mémoire, patterns) pour enfants.
Application web **React 19 + Vite + Tailwind 4**, empaquetée en application de bureau Windows avec **Electron**.

> Projet scolaire Epitech « CodeWash » : reprise d'une base _vibe-codée_, à stabiliser et nettoyer.
> L'état de la dette est suivi dans [`docs/DEBT.md`](docs/DEBT.md).

![Aperçu](docs/captures/screenshots/image1.png)

## Prérequis

| Outil                              | Version                          | Remarque                                                                |
| ---------------------------------- | -------------------------------- | ----------------------------------------------------------------------- |
| Node.js                            | **22** (≥ 22.12, celle de la CI) | `node -v`                                                               |
| npm                                | fourni avec Node                 |                                                                         |
| Navigateur Chromium (Chrome, Edge) | récent                           | requis pour le micro (Web Speech API)                                   |
| Windows                            | —                                | uniquement pour générer le `.exe` ; le mode dev marche sous Linux/macOS |

## Installation et lancement

```bash
git clone <url-du-depot>
cd B-ING-300-RUN-3-1-codewash-3
npm ci                 # installe les dépendances exactes du lockfile
npm run dev            # serveur de dev → http://localhost:5173
```

Résultat attendu : le jeu s'affiche dans le navigateur ; les modifications du code sont rechargées à chaud.

### Changer de langue

Le jeu est en anglais au premier lancement. Pour le passer en français : ouvrir **Settings** (roue dentée en haut à
gauche), descendre jusqu'à **Language** et cliquer sur **Français**. Le changement est immédiat et gardé pour les
prochains lancements (pour les 3 profils). Pour revenir à l'anglais : **Paramètres → Langue → English**.

Tout le jeu est traduit : menus, messages, succès, compétences, et aussi les **mots à lire et à épeler**, qui sont des
mots français choisis pour les enfants. En français, le micro écoute en français ; une réponse est acceptée avec ou
sans les accents (taper « GATEAU » pour « GÂTEAU » suffit). Les noms des thèmes sont traduits ; ceux des monstres et des
boss restent tels quels. Ajouter une langue : voir [`docs/guides/AJOUTER_UNE_LANGUE.md`](docs/guides/AJOUTER_UNE_LANGUE.md).

### Signaler un bug

Un problème dans le jeu ? Cliquez sur le **bouton rouge en forme d'insecte**, en bas à droite. Décrivez ce qui s'est passé
(« la carte Calcul ne répond plus après un combat »), puis cliquez sur **Envoyer le rapport** (pendant les quelques secondes de la capture d'écran, le bouton affiche
« Capture en cours… »). Par défaut, le rapport
joint une capture d'écran du jeu, la sauvegarde et le journal technique : décochez ce que vous ne voulez pas envoyer.
Les prénoms des profils sont remplacés par « Player 1/2/3 ».

- « Merci ! Le rapport a été envoyé » : c'est fini.
- « Le rapport a été enregistré sous … » : un fichier a été téléchargé et un e-mail s'est ouvert ; joignez le fichier à
  l'e-mail et envoyez-le (cas sans Internet, ou quand aucune adresse de réception n'est configurée).

### Changer de thème

Cliquez sur le **bouton violet en forme d'étincelles**, en haut à gauche (**Cosmétiques**), puis choisissez un thème dans
**Choix du thème** : le fond et le nom des compétences changent tout de suite (ainsi que les monstres, sons et musiques
quand l'équipe les a fournis pour ce thème), et le choix est gardé pour ce profil. Quatre thèmes : Blockcraft, Star Hunters, Creature Quest, Secret Agent (noms traduits
en français). Si la liste dépasse la fenêtre, elle défile : faites glisser la barre jaune.
Donner à un thème ses propres images et sons, ou en créer un : voir [`docs/guides/AJOUTER_UN_THEME.md`](docs/guides/AJOUTER_UN_THEME.md).

### Au lancement : l'écran de chargement

À l'ouverture du jeu, un écran sombre « **LOADING...** » apparaît tout de suite, puis une barre jaune et un pourcentage
pendant que les images de l'écran d'accueil se chargent (fond et logo du thème, icônes des compétences). Quand tout est prêt,
le jeu s'affiche, complet. Sur une connexion rapide ou dans l'application Windows, l'écran ne dure qu'un instant.

- Le pourcentage avance par image chargée ; il peut sauter quelques valeurs, c'est normal.
- Si une image manque, le jeu démarre quand même, et il s'affiche **au plus tard 10 secondes** après l'ouverture.
- Si l'écran reste plus longtemps, voir le [runbook](docs/RUNBOOK.md#lécran-de-chargement-reste-affiché).

## Commandes

| Commande                                  | Rôle                                                                                                                                          |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                             | Serveur de développement Vite                                                                                                                 |
| `npm run build`                           | Build de production dans `dist/`                                                                                                              |
| `npm run preview`                         | Sert le build de `dist/`                                                                                                                      |
| `npm run perf:startup`                    | Mesure le démarrage du build dans Chrome (après `npm run build`) : voir [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md)                          |
| `npm run perf:fps`                        | Mesure la fluidité en jeu (images par seconde, saccades) dans Chrome (après `npm run build`) : voir [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md) |
| `npm run bug:server`                      | Serveur de test qui reçoit les rapports de bug : voir [`docs/BUG_REPORTING.md`](docs/BUG_REPORTING.md)                                        |
| `npm run themes:check`                    | Liste, pour chaque thème, les fichiers fournis, manquants ou de mauvaise taille : voir [`docs/guides/AJOUTER_UN_THEME.md`](docs/guides/AJOUTER_UN_THEME.md) |
| `npm run lint`                            | ESLint                                                                                                                                        |
| `npm run format` / `npm run format:check` | Prettier (écriture / vérification)                                                                                                            |
| `npm test`                                | Tests unitaires (Vitest)                                                                                                                      |
| `npm run test:coverage`                   | Tests + rapport de couverture (seuils dans `vite.config.js`)                                                                                  |
| `npm run test:e2e`                        | Tests e2e dans Chromium (Playwright), à part de `npm test` ; une fois par machine : `npx playwright install chromium`. Voir [`docs/E2E.md`](docs/E2E.md) |
| `npm run electron:dev`                    | Build puis ouvre l'app dans Electron                                                                                                          |
| `npm run electron:build`                  | Génère `release/LevelUpRPG-Portable.exe` (Windows)                                                                                            |

Vérification complète avant une PR (les mêmes étapes que la CI) :

```bash
npm ci && npm run lint && npm run format:check && npm run test:coverage && npm run build
```

## Structure du projet

```
├── electron/main.js          Fenêtre Electron (charge dist/index.html)
├── public/assets/             Images, badges, thèmes, sons (bgm, ui, mob…)
├── src/
│   ├── app/                   Point d'entrée (main.jsx), composant principal (App.jsx), index.css
│   ├── components/            Interface : app/ (écrans, PhantomEvent), drawers/, modals/, profile/, skills/ (cartes, 6 mini-jeux), ui/
│   ├── hooks/                 game/ (combat, jeux, carte) et app/ (état, profils, panneaux, micro, chargement…)
│   ├── domain/                Règles du jeu pures, sans I/O (combat, XP, mobs, succès, thèmes…)
│   ├── services/              Entrées/sorties : sons, localStorage, sauvegarde, journal, rapport de bug, capture
│   ├── lib/                   Petits outils injectables : horloge, hasard, texte, effets uniques
│   ├── constants/ config/     Données (mobs, thèmes, mots, succès) et configuration
│   ├── i18n/ themes/ styles/  Traductions, fichiers de thèmes, CSS
│   └── tests/                 unit/ (tests classiques) et characterisation/ (comportement figé), rangés par groupe (domain, hooks, services, i18n…)
├── docs/
│   ├── guides/                Ajouter une langue, un thème, un jeu
│   ├── captures/              Captures d'écran (screenshots/ : aperçus du README)
│   ├── DEBT.md                Registre de dette technique + carte du code
│   ├── CI.md                  Workflows, secrets, réglages du dépôt
│   ├── RUNBOOK.md             Que faire quand le jeu ou la CI casse
│   ├── adr/                   Décisions d'architecture (ADR)
│   ├── MICROPHONE_FEATURE.md  Fonctionnement de la reconnaissance vocale
├── .github/workflows/ci.yml       CI : secrets, audit, lint, format, tests, build, exe Windows (PR et main)
└── .github/workflows/build-exe.yml  Release : lint, tests, exe Windows, SHA-256, release sur main
```

Schéma des dépendances entre modules, emplacement de l'état et des I/O : [`docs/DEBT.md` §1](docs/DEBT.md#1-carte-du-code).

## Données et sauvegarde

Tout est stocké **localement** dans le `localStorage` du navigateur / d'Electron (3 profils) :
`heroSkills_v23_p{id}`, `heroProfileNames_v1`, `heroParentStatus_v1`, `currentProfile_v1`, etc.
Pas de serveur, pas de compte. Voir [ADR 0002](docs/adr/0002-persistance-localstorage.md).

Pour réinitialiser : bouton _Reset_ dans le jeu, ou dans la console du navigateur `localStorage.clear()` puis recharger.

## Dépannage

Pour les incidents en cours (jeu cassé, CI rouge, release défectueuse), voir le [runbook](docs/RUNBOOK.md).

| Problème                              | Piste                                                                                                                                                                      |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L'écran de chargement reste affiché   | Il ne doit pas dépasser 10 s : voir le [runbook](docs/RUNBOOK.md#lécran-de-chargement-reste-affiché).                                                                      |
| Écran blanc au démarrage              | Une sauvegarde corrompue ne bloque plus le démarrage (D-08 corrigé). Lire l'erreur dans la console (F12) et suivre le [runbook](docs/RUNBOOK.md#écran-blanc-au-démarrage). |
| Le micro ne répond pas                | Utiliser Chrome/Edge, autoriser le micro ; Firefox/Safari ne supportent pas `webkitSpeechRecognition`. Voir [`docs/MICROPHONE_FEATURE.md`](docs/MICROPHONE_FEATURE.md).    |
| Pas de son                            | Les navigateurs bloquent l'audio avant une première interaction : cliquer dans la page.                                                                                    |
| `npm ci` échoue                       | Vérifier Node 22 ; supprimer `node_modules` et relancer.                                                                                                                   |
| `electron:build` échoue hors Windows  | La cible est un `.exe` Windows portable ; utiliser la CI ou une machine Windows.                                                                                           |
| `electron:dev` ouvre une fenêtre vide | `dist/` absent : lancer `npm run build` (la fenêtre charge `dist/index.html`).                                                                                             |

## Mesurer la qualité (CodeCharta)

La carte de la base de code (à ouvrir dans [CodeCharta](https://codecharta.com/)) et le rapport de duplication sont dans `docs/metrics/` (voir son `README.md`).
Les mesures de référence (complexité, taille, duplication) sont détaillées dans [`docs/DEBT.md` §2](docs/DEBT.md#2-baseline-des-métriques-avant-tout-refactoring).

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Documentation

- [`CHANGELOG.md`](CHANGELOG.md) — ce qui a changé depuis la version reçue
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — branches, commits, PR, checks
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — l'architecture actuelle : couches, état, entrées/sorties, schémas
- [`docs/GUIDE_UTILISATEUR.md`](docs/GUIDE_UTILISATEUR.md) — où trouver et comment utiliser chaque feature (index)
- [`docs/DEBT.md`](docs/DEBT.md) — dette technique, métriques, plan d'attaque
- [`docs/CI.md`](docs/CI.md) — CI, secrets, protection de `main`
- [`docs/RUNBOOK.md`](docs/RUNBOOK.md) — incidents et procédures de reprise
- [`docs/adr/`](docs/adr/README.md) — décisions d'architecture
- [`docs/guides/AJOUTER_UN_JEU.md`](docs/guides/AJOUTER_UN_JEU.md) — ajouter un mini-jeu, pas à pas
- [`docs/guides/JOUER_AU_TRIVIA.md`](docs/guides/JOUER_AU_TRIVIA.md) — le jeu de trivia : questions, langues, hors ligne, dépannage
- [`docs/SAVE_FORMAT.md`](docs/SAVE_FORMAT.md) — format des sauvegardes et plan de migration
- [`docs/guides/AJOUTER_UNE_LANGUE.md`](docs/guides/AJOUTER_UNE_LANGUE.md) — ajouter une langue, pas à pas (sans connaître React)
- [`docs/guides/AJOUTER_UN_THEME.md`](docs/guides/AJOUTER_UN_THEME.md) — donner à un thème ses images, sons et noms de monstres, sans coder (`npm run themes:check`)
- [`docs/BUG_REPORTING.md`](docs/BUG_REPORTING.md) — rapport de bug : configurer le contact, tester la réception (`npm run bug:server`)
- [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md) — mesurer le démarrage (`npm run perf:startup`) et la fluidité en jeu (`npm run perf:fps`), résultats
- [`docs/E2E.md`](docs/E2E.md) — tests e2e dans un vrai navigateur (`npm run test:e2e`) : lancer, lire, écrire un parcours
- [`docs/MICROPHONE_FEATURE.md`](docs/MICROPHONE_FEATURE.md) — reconnaissance vocale

## Crédits

Les questions du jeu de trivia en anglais viennent d'[Open Trivia DB](https://opentdb.com/), sous licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Fichiers du thème Pokémon (source et licence) : `docs/DEBT.md`, ligne D-42 ; la musique « Stumble Around » est de
Zane Little Music ([OpenGameArt](https://opengameart.org/content/stumble-around), CC0).
Onze cris de monstres (creaking, ender dragon, magma cube, phantom, slime, spider, warden, witch) viennent du pack
« 80 CC0 creature SFX » de rubberduck ([OpenGameArt](https://opengameart.org/content/80-cc0-creature-sfx), CC0).
