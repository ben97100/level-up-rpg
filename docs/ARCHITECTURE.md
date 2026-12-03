# Architecture

Vue d'ensemble du code **tel qu'il est livré** (D-47). Ce document répond à : « À quoi ressemble le système, et comment le
montrer en quelques minutes ? ». Pour savoir **pourquoi** il est ainsi, voir les [ADR](adr/README.md). Pour l'état de départ
(avant refactoring), voir [`DEBT.md` §1](DEBT.md#1-carte-du-code).

Les chiffres viennent du code (imports lus automatiquement, fichiers de `src/` hors tests) : 127 fichiers de code, 120 fichiers
de tests.

## 1. Les couches

```mermaid
flowchart TB
    subgraph Demarrage["Démarrage"]
        HTML["index.html : écran de chargement statique"] --> MAIN["app/main.jsx"]
        ELEC["electron/main.js : fenêtre native, charge dist/"] -.-> HTML
    end

    MAIN --> APP["app/App.jsx : assemble les hooks et les écrans, 248 lignes"]

    APP --> COMP["components/ : app, drawers, modals, profile, skills, ui"]
    APP --> HOOKS["hooks/ : app (état, profils, micro…) et game (combat, jeux)"]
    COMP --> HOOKS

    COMP --> DOMAIN["domain/ : règles du jeu pures, sans entrée/sortie"]
    HOOKS --> DOMAIN
    HOOKS --> SERV["services/ : toutes les entrées/sorties"]
    COMP --> SERV
    SERV --> DOMAIN

    DOMAIN --> CONST["constants/ : données (monstres, thèmes, mots, succès)"]
    DOMAIN --> LIB["lib/ : horloge, hasard, texte, effets uniques"]
    SERV --> LIB
    COMP --> I18N["i18n/ : un fichier par langue"]
    COMP --> THEMES["themes/ : fichiers propres à chaque thème"]

    SERV -. "localStorage · Audio · fetch · capture" .-> EXT["Navigateur ou Electron"]
```

Les flèches vont **de celui qui utilise vers celui qui est utilisé**. Le haut (`app`, `components`) sait afficher, le bas
(`domain`, `lib`) sait calculer, et seul `services/` parle au monde extérieur.

| Dossier | Rôle | Ce qu'il peut importer | Fichiers |
|---|---|---|---|
| `app/` | point d'entrée et assemblage (`main.jsx`, `App.jsx`, `index.css`) | tout le reste | 2 |
| `components/` | ce qui s'affiche (écrans, tiroirs, fenêtres, cartes, 7 mini-jeux, écran de plantage) | `hooks`, `domain`, `constants`, `i18n`, `themes`, un peu `services` | 48 |
| `hooks/app/` | état et effets de l'application : jeu, profils, panneaux, audio, micro, plein écran, chargement | `domain`, `services`, `lib`, `i18n`, `config` | 13 |
| `hooks/game/` | état d'un combat et de chaque jeu : combat, coups, mémoire, Simon, trivia, carrousel | `domain`, `services`, `constants`, `i18n`, `lib` | 11 |
| `domain/` | **règles du jeu pures** : dégâts, XP, niveaux, défis, succès, thèmes, trivia (fonctions sans React ni navigateur) | `constants`, `lib` | 24 |
| `services/` | **entrées/sorties** : stockage, sauvegarde, audio, réseau, capture d'écran, journal, erreurs non rattrapées, PDF du rapport de bug | `domain`, `lib`, `constants` | 11 |
| `lib/` | petits outils injectables : horloge, hasard, texte ; `once.js` (effets lancés une seule fois, D-88) | rien | 4 |
| `constants/`, `config/` | données du jeu, configuration du rapport de bug | presque rien | 10 + 1 |
| `i18n/` | traductions `fr` et `en`, `useT` | `constants`, `domain`, `services` (la clé de la langue choisie) | 7 |
| `themes/` | index des fichiers de chaque thème (`import.meta.glob`) | `domain` | 1 |
| `styles/` | CSS globales | | |

La règle d'or (ADR [0004](adr/0004-couche-domaine.md)) : **la logique va dans `domain/`, jamais dans un composant**. Un
composant affiche, un hook garde l'état, `domain/` décide, `services/` parle au monde.

## 2. Où vit l'état

Rien n'est dans une variable globale. L'état de l'application est dans des hooks, assemblés par `App.jsx` :

| État | Hook | Sauvegardé ? |
|---|---|---|
| compétences (niveau, XP, monstre en cours), thème, statistiques, cosmétiques | `hooks/app/useGameState.js` | oui, à chaque changement |
| profil en cours, noms des profils, statut parental, réinitialisation | `hooks/app/useProfiles.js` | oui |
| volumes de la musique et des effets | `hooks/app/useAudioSettings.js` | oui (D-82) |
| tiroirs et fenêtres ouverts | `hooks/app/usePanels.js` | non |
| micro (écoute, texte entendu) | `hooks/app/useVoice.js` | non |
| combat en cours (compétence, difficulté, question) | `hooks/game/useBattle.js` | non |
| cœurs du joueur (propres au profil, pleins à chaque combat, D-79), chiffres de dégâts, mort | `hooks/game/useHits.js` | non |
| état d'un mini-jeu (cartes de Memory, suite de Simon, réponse du trivia) | un hook par jeu dans `hooks/game/` | non |

La **seule** sauvegarde est `localStorage`, et un seul module le touche : `services/saveRepository.js` (qui s'appuie sur
`services/storage.js`). Une règle ESLint interdit `localStorage` ailleurs. Les clés et formats sont décrits dans
[`SAVE_FORMAT.md`](SAVE_FORMAT.md) ; une sauvegarde illisible est copiée en `…_corrupt` avant d'être remplacée.

**Règle des mises à jour d'état (D-88).** React peut appeler plusieurs fois une fonction `setX((prev) => …)` : toujours
deux fois en développement (`React.StrictMode`, `npm run dev`). Elle doit donc seulement calculer le nouvel état. Un son,
une minuterie ou une autre mise à jour lancés depuis là passent par `createOnce` (`lib/once.js`), sinon ils sont doublés
en développement (avant D-88 : victoires comptées 2 fois, 2 niveaux perdus par mort). Les tests de
`src/tests/unit/hooks/strictMode.test.jsx` rendent les hooks du combat sous `StrictMode`.

## 3. Où sont les entrées/sorties

| Ce que le jeu touche | Module | Injecté pour les tests ? |
|---|---|---|
| `localStorage` | `services/storage.js` et `services/saveRepository.js` | oui (version mémoire) |
| Sons et musique (`Audio`) | `services/audioPlayer.js` (le **seul** à créer des sons), `services/soundManager.js` | oui (lecteur injecté, ADR [0005](adr/0005-audio-injectable.md)) |
| Console | `services/logger.js` (le **seul** à écrire dans la console, ADR [0007](adr/0007-journal-central.md)) | oui |
| Réseau : questions du trivia | `services/triviaApi.js`, `services/triviaPool.js` (ADR [0014](adr/0014-trivia-reseau-et-secours.md)) | oui (`fetch` injecté) |
| Réseau : rapport de bug | `services/bugReportSender.js` (ADR [0012](adr/0012-rapport-de-bug.md)) | oui |
| Capture d'écran | `services/screenshot.js` | oui |
| Micro (reconnaissance vocale) | `hooks/app/useVoice.js` | oui (micro injecté) |
| Plein écran | `hooks/app/useFullscreen.js` | oui |
| Heure | `lib/clock.js` | oui (horloge injectée, ADR [0003](adr/0003-injection-par-parametre.md)) |
| Hasard | `lib/rng.js` | oui (fonction `random` en paramètre) |
| Fichiers des thèmes | `themes/themeFiles.js` | oui (index injecté) |
| Fenêtre native | `electron/main.js` (`nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`) ; règles de sécurité dans `electron/security.js` ([`SECURITE.md`](SECURITE.md)) | règles testées (ouverture système injectée) ; fenêtre réelle vérifiée à la main (D-26) |

C'est le point central du projet : **tout ce qui lit l'heure, tire au hasard, joue un son, parle au réseau ou écoute le
micro reçoit cette dépendance en paramètre**. C'est ce qui rend le jeu testable.

## 4. Trois parcours à savoir raconter

### Un coup porté (bonne réponse)

```mermaid
sequenceDiagram
    participant J as Composant du jeu
    participant C as SkillCarousel
    participant H as useHits
    participant D as domain/combat
    participant G as useGameState
    participant S as services (sons, sauvegarde)

    J->>C: onMathSubmit(réponse)
    C->>H: handleSuccessHit(compétence, réponse)
    H->>D: planHit puis applyHit (dégâts, XP, niveau, mort du monstre)
    D-->>H: nouvel état et liste d'événements
    H->>G: met à jour la compétence
    G->>S: sauvegarde automatique
    H->>S: son du coup, chiffre de dégâts
```

### La sauvegarde

```mermaid
flowchart LR
    G["useGameState"] --> R["saveRepository : clés, formats JSON"]
    R --> ST["storage : adaptateur"]
    ST --> LS[("localStorage")]
    R -. "JSON illisible" .-> CORR["copie …_corrupt, puis valeurs par défaut"]
    R -. "ancienne clé heroSkills_v23" .-> MIG["migration vers le profil 1"]
```

### Une question de trivia

```mermaid
flowchart LR
    T["TriviaBattle"] --> P["triviaPool.next : répond tout de suite"]
    P -->|"anglais et questions arrivées"| API["questions de l'API"]
    P -->|"sinon, ou en français"| FB["banque de secours : 96 questions"]
    P -. "en arrière-plan, 1 appel / 5 s" .-> A["triviaApi : fetch, délai 5 s, jamais d'exception"]
    A --> OTDB[("Open Trivia DB")]
```

## 5. Écarts connus aux couches

Les flèches du premier schéma sont respectées, sauf quelques exceptions mineures, connues et tolérées (relevées en lisant les imports) :

| Écart | Pourquoi c'est toléré |
|---|---|
| `domain/bugReport.js` importe une **clé** de `services/saveRepository.js` | une simple constante de texte ; la déplacer dans `constants/` serait propre, sans enjeu |
| `constants/achievements.js` importe `domain/games.js` (D-43) | pour le calcul de « Jack of All Trades » ; `domain/games.js` est pur |
| `domain/themeFiles.js` importe `themes/themeSpec.json` | des données JSON, partagées avec `scripts/check-themes.js` |
| `services/soundManager.js` importe `themes/themeFiles.js` | pour jouer les sons d'un thème ; le lien est injectable dans les tests |
| `i18n/` importe `services/saveRepository.js` | pour lire et écrire la clé de la langue choisie |

## 6. Ce qui protège l'architecture

| Garde-fou | Où |
|---|---|
| Complexité ≤ 10 et fonction ≤ 60 lignes (avertissements) | `eslint.config.js` |
| `localStorage` interdit hors `services/storage.js` | `eslint.config.js` |
| `console` interdit hors `services/logger.js` | `eslint.config.js` |
| Aucun texte en dur dans un composant | règle ESLint maison `local/no-hardcoded-text` (`scripts/eslint-rules/`) |
| Couverture minimale (seuils) | `vite.config.js` |
| Tout nouveau thème, langue ou jeu : guide pas à pas | [`guides/`](guides/) |

## 7. Où ajouter quoi

| Je veux… | Je touche… | Guide |
|---|---|---|
| ajouter un **mini-jeu** | une fiche dans `domain/games.js`, un composant, la carte dans `constants/skills.js` | [`AJOUTER_UN_JEU.md`](guides/AJOUTER_UN_JEU.md) |
| ajouter une **langue** | un fichier dans `i18n/locales/` | [`AJOUTER_UNE_LANGUE.md`](guides/AJOUTER_UNE_LANGUE.md) |
| donner ses images et sons à un **thème** | un dossier dans `src/assets/themes/` | [`AJOUTER_UN_THEME.md`](guides/AJOUTER_UN_THEME.md) |
| changer une **règle** (dégâts, XP, niveaux) | `domain/combat.js` ou `domain/` (avec un test) | ADR [0004](adr/0004-couche-domaine.md) |
| appeler un **service externe** | un nouveau module dans `services/`, avec `fetch` injecté et un repli | ADR [0014](adr/0014-trivia-reseau-et-secours.md) |
| comprendre un **incident** | | [`RUNBOOK.md`](RUNBOOK.md) |
