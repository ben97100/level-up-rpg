# Registre de dette technique — Level Up RPG (CodeWash)

> Document **vivant** : un seul fichier, mis à jour à chaque PR.
> Historique = `git log docs/DEBT.md`. Un état figé = un tag Git (ex. `debt-midterm`).
> Règles : chaque PR de refactoring cite l'ID de dette traité (`D-xx`), les IDs ne sont jamais réutilisés,
> toute nouvelle dette (découverte ou introduite) est ajoutée ici, tout seuil abaissé / gate contourné aussi.

- Version du registre : **v0.1 (baseline, avant tout refactoring)**
- Commit analysé : `6e046d4` (import initial)
- Date : 2026-11-16

---

## 1. Carte du code

### 1.1 Vue d'ensemble

Application **React 19 + Vite (rolldown-vite) + Tailwind 4**, empaquetée en `.exe` portable via **Electron**.
Un jeu éducatif de 6 mini-jeux (lecture, maths, écriture, nettoyage, mémoire, patterns) avec profils,
niveaux, achievements, thèmes, musique/sons. Pas de backend, pas de réseau.

```mermaid
flowchart TD
    main["main.jsx"] --> App["App.jsx (1492 l. — état + logique + UI)"]

    App --> SkillCard["components/skills/SkillCard.jsx<br/>(778 l. — 6 mini-jeux)"]
    App --> Drawers["components/drawers/<br/>Menu / Settings / Cosmetics"]
    App --> Modals["components/modals/<br/>Reset / BugReport (stub)"]
    App --> Profile["components/profile/ProfileCard"]
    App --> Phantom["components/PhantomEvent"]
    App --> UI["components/ui/<br/>GlobalStyles, Toast, PixelHeart…"]

    App --> gameUtils["utils/gameUtils.js<br/>(mobs, maths, mots, XP, dégâts)"]
    App --> achUtils["utils/achievementUtils.js"]
    App --> sound["utils/soundManager.js"]
    App --> mobUtils["utils/mobDisplayUtils.js"]

    gameUtils --> gameData["constants/gameData.jsx<br/>(mobs, thèmes, mots, SKILL_DATA)"]
    achUtils --> ach["constants/achievements.js"]
    SkillCard --> gameData
    SkillCard --> sound
    Drawers --> gameData
    Drawers --> ach

    Electron["electron/main.cjs"] -. charge .-> Dist["dist/index.html (build Vite)"]

    classDef io fill:#fde,stroke:#c36;
    class sound,Phantom io;
```

### 1.2 Où vit l'état

| État | Emplacement | Détail |
|---|---|---|
| Profil courant, noms, statut parental | `App.jsx` l.50-52 (`useState` + lecture `localStorage` à l'init) | clés `currentProfile_v1`, `heroProfileNames_v1`, `heroParentStatus_v1` |
| Progression (skills, thème, stats) par profil | `App.jsx` (`loadSkills` l.56, `loadTheme` l.172, `loadStats` l.185, `getProfileStats` l.202) | clé `heroSkills_v23_p{id}` + clé legacy `heroSkills_v23` |
| Bordure cosmétique | `App.jsx` l.275-294 | clés `borderEffect_p{id}`, `borderColor_p{id}` |
| Cooldown Phantom | `PhantomEvent.jsx` l.21 / l.55 | clé `PHANTOM_COOLDOWN_KEY` (+ `Date.now()`) |
| État de combat / défi en cours | `App.jsx` (refs `challengeDataRef`, `recognitionRef`, `damageIdRef`…) | refs mutables, hors React state |
| Volume SFX / lecteur BGM | `soundManager.js` (variables de module, singleton `getBGMManager()`) | **état global** |
| Données de jeu (mobs, mots, thèmes…) | `constants/*.js(x)` | constantes de module, mutables en théorie |

**42** `useState`/`useEffect` dans `App.jsx`. Aucune couche de persistance : chaque endroit parle directement à `localStorage`.

### 1.3 Où se font les I/O

| I/O | Où | Occurrences |
|---|---|---|
| Stockage (`localStorage`) | `App.jsx`, `PhantomEvent.jsx` | 29 |
| Audio (`new Audio`) | `soundManager.js`, `SkillCard.jsx` | 11 |
| Reconnaissance vocale (`webkitSpeechRecognition`) | `App.jsx` : `startVoiceListener` l.999, `stopVoiceRecognition` l.985, `toggleMicListener` l.1083 | Chromium uniquement |
| Plein écran (`requestFullscreen`) | `App.jsx` l.370 | 2 |
| Réseau | — | aucun (à venir : mission trivia / bug report) |
| Fenêtre native | `electron/main.cjs` | 1 fichier |
| Sources non déterministes | `Math.random` (34 occurrences : `gameUtils.js`, `SkillCard.jsx`), `Date.now`/`new Date` (4 : `achievementUtils.js`, `PhantomEvent.jsx`) | |

---

## 2. Baseline des métriques (avant tout refactoring)

Mesures du 2026-11-16 sur `6e046d4`, Node 20, `npm ci`. **À refaire après chaque gros refactoring.**

| Métrique | Valeur baseline | Outil / commande |
|---|---|---|
| Couverture de tests | **0 %** (aucun test) | — (Vitest à installer, cf. D-01) |
| Tests | **0** | — |
| Lint | 0 erreur, 0 warning (règles par défaut) | `npm run lint` (ESLint 9) |
| Build | OK en ~1 s ; JS 362,79 kB (gzip 102,62 kB), CSS 61,78 kB | `npm run build` |
| Lignes de code (`src/**/*.js,jsx`) | ≈ 7 080 | `wc -l` |
| Plus gros fichiers | `App.jsx` 1492 · `GlobalStyles.jsx` 1302 · `SkillCard.jsx` 778 · `gameData.jsx` 416 · `gameUtils.js` 363 · `CosmeticsDrawer.jsx` 322 · `achievements.js` 318 | `wc -l` |
| Plus longues fonctions | composant `App` **1172 l.** · `GlobalStyles` 1217 l. · `SkillCard` **611 l.** · `CosmeticsDrawer` 280 l. · `handleSuccessHit` 268 l. | ESLint `max-lines-per-function` (config temporaire) |
| Complexité cyclomatique (par fonction) | max **107** (`SkillCard`) · 31 (`App` l.94) · 27 (`MenuDrawer`) · 24 (`App` l.569). 194 fonctions analysées, **14 > 10** | ESLint `complexity` seuil 1 (config temporaire) |
| Complexité cumulée par fichier | `App.jsx` 286 · `SkillCard.jsx` 207 · `gameUtils.js` 59 · `CosmeticsDrawer.jsx` 52 | idem |
| Duplication | **0,35 %** (1 clone de 27 lignes dans `CosmeticsDrawer.jsx`), mesuré le 2026-11-26 sur l'état actuel. L'ancienne copie `MenuDrawer_old.jsx` a été supprimée (D-18) | `docs/metrics/` (D-21) |
| Erreurs avalées | 12 `.catch(() => {})` sur 20 `catch` | `grep` |
| `console.*` en prod | 28 | `grep` |

**Reproduire** (config ESLint temporaire, hors dépôt) :
```bash
cat > /tmp/cx.config.js <<'E'
export default [{files:['**/*.{js,jsx}'],languageOptions:{ecmaVersion:'latest',sourceType:'module',
parserOptions:{ecmaFeatures:{jsx:true}}},rules:{complexity:['warn',1],
'max-lines-per-function':['warn',{max:1,skipBlankLines:true,skipComments:true}]}}];
E
npx eslint --no-config-lookup -c /tmp/cx.config.js src -f json > cx.json
```

### CodeCharta

La carte est dans `docs/metrics/codecharta-2026-11-26.cc.json.gz` (169 fichiers, métriques `rloc`, `complexity`, `loc`…),
générée avec `ccsh unifiedparser src -fe js,jsx`. L'ancien fichier de la racine, sans métriques, a été remplacé.
Commandes, résultats et limites : `docs/metrics/README.md`. Reste à joindre une capture de la carte
(aire = `rloc`, hauteur = `complexity`, couleur = couverture une fois importée).

---

## 3. Registre des dettes

Échelles : **Impact / Risque** = H / M / L · **Effort** = S (< 2 h), M (½ à 1 j), L (> 1 j) · **Priorité** = P0 (bloquant) → P3.
**Statut** : `À faire` · `En cours` · `Résolu` · `Accepté` (dette assumée, justifiée).

### 3.1 Filet de sécurité & process

| ID | Emplacement | Smell / problème | Impact | Risque | Effort | Prio | Statut |
|---|---|---|---|---|---|---|---|
| D-01 | projet entier | **Aucun test**, aucune commande `npm test`, 0 % de couverture. Impossible de refactorer sans régression silencieuse. | H | H | M | P0 | En cours (Vitest, `npm test`, `test:coverage`, seuil, tests `gameUtils` et `achievementUtils` faits ; reste le chargement/sauvegarde du profil, cf. §6) |
| D-02 | `.github/workflows/build-exe.yml` | Seule CI = build `.exe` + **release automatique à chaque push sur `main`**, sans lint, test ni couverture. Pas de quality gate ni de protection de branche. | H | H | M | P0 | À faire |
| D-03 | `eslint.config.js` | ESLint de base seulement : pas de règle `complexity` / `max-lines`, pas de Prettier, pas de `format:check`. L'analyse statique n'est pas en pipeline. | M | M | S | P0 | Résolu (`complexity` 10 et `max-lines-per-function` 60 en `warn` ; 37 warnings baseline, passage en `error` suivi par D-05/D-06) |
| D-04 | racine, `docs/` | **Pas de README**, d'ADR, de runbook, de CHANGELOG, de CONTRIBUTING. Seule doc : `MICROPHONE_FEATURE.md`. Nom de projet incohérent (`eliott-rpg-game`, « Level Up RPG », `com.leveluprpg.game`). | M | M | M | P1 | Résolu (README, CONTRIBUTING, CHANGELOG, RUNBOOK, ADR 0001-0002, nom harmonisé). Reste : chronométrer l'installation sur un poste vierge (critère d'acceptation non vérifié) |
>
### 3.2 Architecture & couplage

| ID | Emplacement | Smell / problème | Impact | Risque | Effort | Prio | Statut |
|---|---|---|---|---|---|---|---|
| D-05 | `src/App.jsx` (composant `App`, l.49-1492) | **God component** : 1172 lignes, 42 hooks, mélange état global, persistance, combat, audio, micro, drag du carrousel, rendu. Complexité 286 cumulée. `handleSuccessHit` (l.444) = 268 lignes. | H | H | L | P1 | **Résolu** (2026-11-24, issue #13) : `App.jsx` 1 634 → **239** lignes, en 11 étapes, tests de caractérisation verts sans modification à chaque étape. Règles → `src/domain/` (`skills`, `combat`, `carousel`, `cosmetics`, `profiles`, `challenges`, `voice`, `achievements`, `cards`) ; état → 13 hooks dans `src/hooks/` ; affichage → `src/components/app/`. Dette acceptée : le composant `App` fait encore 180 lignes (limite ESLint 60), car c'est le composant racine qui appelle les hooks et relie les composants ; le découper davantage ajouterait des couches sans gain de lisibilité. |
| D-06 | `src/components/skills/SkillCard.jsx` (`SkillCard`, l.65) | **Complexité 107**, fonction de 611 lignes : les 6 mini-jeux (lecture, maths, écriture, nettoyage, mémoire, patterns) dans un seul composant avec `if` sur le type. Ajouter un jeu = modifier ce fichier (viole Open/Closed ; bloque la mission « New game »). | H | H | L | P1 | **Résolu** (2026-11-25, issue #14) en 7 étapes : 1. Memory ; 2. Simon (+ 3 effets sans `setState` dans un effet) ; 3. Maths et Écriture ; 4. Lecture et Nettoyage ; 5. reste de la carte (`src/components/skills/card/`, `src/domain/cardAppearance.js`) ; 6. registre de jeux (ADR 0006 : règles dans `src/domain/games.js`, composants dans `games/registry.js`) ; 7. guide `docs/AJOUTER_UN_JEU.md`. `SkillCard.jsx` 1 111 → 122 lignes, complexité 107 → sans avertissement ; 0 `Math.random` et 0 `new Audio` dans `src/components/skills/`. Défauts trouvés, gardés tels quels (tests « QUIRK ») : Memory, changer la difficulté en pleine partie empêche de gagner (impossible depuis le jeu, sélecteur caché en combat) ; Simon, tempo en retard d'une manche, pas de « Game Over » à la manche 0 ; erreur en Maths = cœur perdu, en Écriture non (à trancher). À l'ajout d'un jeu : « /6 skills » écrit en dur dans l'achievement « Jack of All Trades » (`achievements.js`) |
| D-07 | `App.jsx` l.56, 172, 185, 202, 220, 275-294, 966-979 | **Persistance dupliquée** : 5 « loaders » qui relisent chacun `localStorage` + parsent, clé legacy `heroSkills_v23` répétée 5×, écritures directes en plus du `useEffect` de sauvegarde. Pas de couche `storage`, pas de version de schéma ni de migration. | H | H | M | P1 | **Résolu** (2026-11-23) : caractérisation, `storage`, `saveRepository`, `docs/SAVE_FORMAT.md`, migration explicite de `heroSkills_v23` au démarrage (`migrateLegacySave`) |
| D-08 | `App.jsx` l.50-52 | `JSON.parse(localStorage…)` **non protégé** dans l'init du state : une valeur corrompue fait planter l'app au démarrage (écran blanc). Même famille : `saveRepository.readCurrentProfile()` fait un `parseInt` non vérifié, une valeur corrompue (`"abc"`) donne `NaN` et la clé `heroSkills_v23_pNaN`. | H | M | S | P0 | **Résolu** (2026-11-25, issue #6) : lecture protégée dans `src/utils/saveRepository.js` (`readJsonObject`) : noms des profils et statut parent illisibles ou de mauvaise forme (`null`, `42`, `[]`) → valeurs par défaut (copie) ; profil en cours accepté seulement s'il vaut 1, 2 ou 3, sinon profil 1 ; avertissement qui cite la clé ; lecture sans effet de bord ; clés et format inchangés. Reste, hors D-08 : un délai du Phantom illisible (`phantomEvent_lastSpawn_v1`) le fait apparaître tout de suite (`parseInt` non vérifié dans `PhantomEvent.jsx`) |
| D-09 | `App.jsx` l.985-1100 | **Reconnaissance vocale couplée à l'UI** (`webkitSpeechRecognition` direct, refs globales). Intestable, Chromium uniquement, pas de repli si micro refusé. | M | M | M | P2 | **En cours** (2026-11-24) : micro sorti d'`App.jsx` vers `src/hooks/useVoice.js` et `src/domain/voice.js`, micro injecté donc testable. Reste : 1. défaut mesuré : lancé au début du combat, le micro ne redémarre pas seul (il garde la compétence en combat du moment où il est créé, encore vide ; test « QUIRK » dans `App.voice.test.jsx`) ; 2. pas de repli si le micro est refusé ; 3. Chromium uniquement |
| D-10 | `constants/gameData.jsx` (416 l.) | Fichier fourre-tout : données (mobs, mots, thèmes, `SKILL_DATA`), configuration et fonction (`formatDisplayName` l.279). `THEMES_LIST` et `BADGE_TIERS` sur **une seule ligne**. | M | L | M | P2 | À faire |
| D-11 | `components/ui/GlobalStyles.jsx` (1302 l.) | **1 217 lignes de CSS dans une chaîne JSX** injectée au runtime ; pas de séparation des responsabilités, difficile à relire / thémer. | M | L | M | P2 | À faire |

### 3.3 Testabilité (domaine vs I/O)

| ID | Emplacement | Smell / problème | Impact | Risque | Effort | Prio | Statut |
|---|---|---|---|---|---|---|---|
| D-12 | `utils/gameUtils.js` (≈25), `SkillCard.jsx` (5) | **34 appels directs à `Math.random`** : résultats non reproductibles → tests impossibles. Solution : RNG injectable (graine). | H | H | M | P0 | **Partiellement résolu** (2026-11-23) : `src/utils/rng.js`, hasard passé en paramètre dans `gameUtils.js`, `mobDisplayUtils.js`, `PhantomEvent.jsx` (27 lignes sur 34), puis `App.jsx` (position des chiffres de dégâts, `damageNumberOffset`, fait avec D-05 étape 2). Restent 6 lignes : `SkillCard.jsx` l.306, 309, 400, 437, 441 → avec **D-06** ; ~~`soundManager.js` l.109 (choix de musique)~~ : hasard injecté avec D-14 (2026-11-25) ; restent les 5 lignes de `SkillCard.jsx`, puis 3 après D-06 étape 1 (Memory), puis **0** après D-06 étape 2 (Simon, 2026-11-25) : plus aucun `Math.random` en dur dans le jeu (seulement des valeurs par défaut de hasard injecté) |
| D-13 | `achievementUtils.js:190` (`recordLoginDate`), `PhantomEvent.jsx` | `new Date()` / `Date.now()` en dur → horloge non injectable (streaks de connexion, cooldown Phantom). | M | M | S | P0 | **Résolu** (2026-11-23) : `src/utils/clock.js`, horloge passée en paramètre (ADR 0003) |
| D-14 | `soundManager.js` + `SkillCard.jsx` | `new Audio` créé partout (11×), **état global de module** (volume, BGM singleton). Pas d'abstraction `AudioPlayer` mockable. | M | M | M | P1 | **Résolu** (2026-11-25, issue #12, ADR 0005) : `src/utils/audioPlayer.js` est le seul module qui crée des sons (0 `new Audio` ailleurs) ; `soundManager.js` créé par `createSoundManager({ audioPlayer, random })`, sans état global (étape 1) ; `SkillCard.jsx` reçoit le lecteur en prop `audioPlayer` (étape 2). Tests de `soundManager` sans vrai son |
| D-15 | `PhantomEvent.jsx` | Logique d'événement (probabilité, cooldown) mélangée au rendu et à `localStorage`. | M | M | S | P2 | À faire |

### 3.4 Erreurs silencieuses & robustesse

| ID | Emplacement | Smell / problème | Impact | Risque | Effort | Prio | Statut |
|---|---|---|---|---|---|---|---|
| D-16 | `soundManager.js` l.127-269, `SkillCard.jsx` l.104-419 | **12 `.catch(() => {})`** : les échecs audio sont ignorés sans trace. | L | M | S | P2 | **En cours.** PR 1 (2026-11-25) : les erreurs de lecture sont écrites dans la console avec le chemin du son (`[audio] lecture impossible : …`) ; les refus normaux du navigateur donnent une simple trace `debug`. PR 2 (2026-11-25) : les sons rangés dans des dossiers en double (`ui/ui/`, `mob/mob/`, depuis l'import `6e046d4`) sont déplacés au bon endroit ; Memory réutilise `ui/successful_hit.wav` et `ui/fail.wav` (`match_success.wav` et `mismatch.wav` n'ont jamais existé). Le cri joué était celui d'un mob caché (`currentMob`), pas celui affiché sur la carte : corrigé, le son utilise `getMobForSkill` comme l'image. **Reste** : 11 cris de mobs absents du dépôt, en attente des fichiers (tests `it.fails` dans `sounds.files.test.js`) : Sorcière, Warden, Creaking (mort et coup), Ender Dragon, Magma Cube, Slime (mort), Phantom, Araignée (coup) |
| D-17 | `saveRepository.js` (`readSkillsSave`) et `useGameState.js` (sauvegarde automatique) ; 27 `console.*` (`useVoice.js` 22, `saveRepository.js` 4, `useFullscreen.js` 2, `useBattle.js` 1) — avant D-05/D-07 : `App.jsx` l.167-236 | Erreurs de chargement avalées avec un simple `console.warn` et valeur par défaut → **perte de sauvegarde invisible**. Pas de logger centralisé (utile pour la mission bug report). | M | H | M | P1 | **Résolu** (2026-11-25). PR 1 : une progression illisible est copiée dans `heroSkills_v23_p{id}_corrupt` avant d'être remplacée ; l'avertissement cite la clé. PR 2 : journal central `src/utils/logger.js` (ADR 0007) : les 27 `console.*` passent par lui, mêmes messages ; il garde les 200 derniers (`getRecentLogs()`, pour le bug report) ; règle ESLint `no-console` hors de `logger.js` |
| D-27 | `utils/gameUtils.js` `generateMathProblem` (difficultés 3-5, opération `-`) | **Bug mesuré par caractérisation** : la plage `[0, 20]` autorise `a = 0`, puis `b` est forcé à 1 → question `0 - 1 = ?` avec réponse **-1**. Test `it.fails` dans `gameUtils.test.js` (à retirer une fois corrigé). | M | M | S | P1 | À faire |
| D-29 | `App.jsx` (flèches du carrousel), `hooks/useCarousel.js` (`previous`, `next`) | **Défaut mesuré par caractérisation** : pendant un combat, glisser et cliquer une carte sont bloqués, mais les **flèches gauche/droite font encore tourner le carrousel**. La carte en combat quitte le centre. Figé par `App.carousel.test.jsx`. | M | M | S | P2 | À faire |
| D-28 | `constants/achievements.js` `skill_mastery` | **Quirk** : `Math.min()` d'une liste vide vaut `Infinity`, donc l'achievement est « débloqué » sans aucune compétence. Sans effet en jeu normal (6 compétences toujours présentes). Figé par un test. | L | L | S | P3 | À faire |

### 3.5 Code mort & nommage

| ID | Emplacement | Smell / problème | Impact | Risque | Effort | Prio | Statut |
|---|---|---|---|---|---|---|---|
| D-18 | `components/drawers/MenuDrawer_old.jsx` (262 l.) | **Code mort** : jamais importé, quasi-doublon de `MenuDrawer.jsx`. | L | L | S | P3 | **Résolu** (2026-11-25) : fichier supprimé (`git rm`). Le vrai panneau des achievements (`MenuDrawer.jsx`) est figé avant par `MenuDrawer.test.jsx` (10 tests), resté vert |
| D-19 | `constants/assets.js` | **Code mort** : fichier de chemins « placeholder », importé nulle part. | L | L | S | P3 | **Résolu** (2026-11-25) : fichier supprimé (`git rm`). Ses 10 chemins n'existaient pas dans `public/`. Pas de nouveau test : rien ne chargeait le fichier, donc aucun comportement à figer ; preuve = build Vite (échouerait si un import existait) + suite complète, restée verte sans modification |

### 3.6 Dette liée aux missions (features)

| ID | Emplacement | Smell / problème | Impact | Risque | Effort | Prio | Statut |
|---|---|---|---|---|---|---|---|
| D-20 | `gameData.jsx` (`SKILL_DATA`, `BADGE_TIERS`, `THEME_CONFIG`), `achievements.js`, `soundManager.js`, `PixelHeart.jsx`, `App.jsx` | **Marque Minecraft codée en dur** (Enchanting Table, Redstone, Wood/Stone/Netherite, Ender Dragon…). Les thèmes ne remplacent que partiellement images/sons/jeux. Bloque la mission « Themes » ; décision de renommage à justifier (ADR). | M | M | L | P2 | **Résolu** (2026-11-26), périmètre réduit : libellés affichés remplacés (thème → Blockcraft, Rune Table, Spark Circuit, Black Titanium, Magma, Abyss Portal, mots CIRCUITS/ALUMINIUM). Clé `minecraft`, format de sauvegarde et fichiers d'assets inchangés. Mobs et boss reportés en D-30. Voir ADR 0008 |
| D-22 | `components/modals/BugReportModal.jsx` | **Stub** : affiche « Whoa... That sucks... », aucun envoi. | M | L | M | P3 | À faire (mission Bug reporting) |
| D-23 | tout `src/` | Textes **en anglais codés en dur** dans les composants et les données, pas d'i18n. | M | L | L | P3 | À faire (mission Translation) |
| D-24 | `App.jsx`, `index.html` | Aucun **écran de chargement**, démarrage non mesuré (hypothèse : assets/sons chargés à l'init). À mesurer avant d'optimiser (Lighthouse / Performance API). | M | L | M | P3 | À faire (mission Performance) |
| D-30 | `gameData.jsx` (`BOSS_MOBS`, `MINIBOSS_MOBS`, `THEME_CONFIG`, mots du jeu d'écriture), `cardAppearance.js` (`mobImage`), `soundManager.js`, `achievements.js` | **Mobs et boss encore nommés d'après Minecraft** (Ender Dragon, Herobrine, Warden, Wither, Wither Skeleton, Creeper, Elder Guardian…), sortis de D-20. Le nom affiché d'un mob est aussi sa clé d'image, de son et de succès : il faut d'abord ajouter une table d'affichage clé → libellé, puis renommer les mots du jeu d'écriture (le joueur les tape). À faire avec des tests de caractérisation (`gameUtils`, `soundManager`, `games.fiche`). Restent aussi la clé de thème `minecraft` et les fichiers d'assets (migration de sauvegarde si renommés). | M | M | M | P3 | À faire (mission Thèmes) |

### 3.7 Outillage & dépendances

| ID | Emplacement | Smell / problème | Impact | Risque | Effort | Prio | Statut |
|---|---|---|---|---|---|---|---|
| D-21 | racine, `docs/` | Mesures incomplètes : jscpd non exécuté, fichier CodeCharta **sans métriques** (cf. §2). | M | L | S | P1 | **Résolu** (2026-11-26) : `docs/metrics/` |
| D-25 | `package.json` | `vite` remplacé par `rolldown-vite@7.2.5` via `overrides` (bundler expérimental) ; avertissement `baseline-browser-mapping` périmé ; dépendances à auditer (`npm audit`). | L | M | S | P2 | À faire |
| D-26 | `electron/main.cjs` | DevTools bloqués seulement quand packagé ; pas de `preload`, pas de CSP ; aucun test du process principal. Acceptable pour l'instant (`nodeIntegration: false`, `contextIsolation: true`). | L | L | S | P3 | Accepté (à revoir si accès fichiers pour le bug report) |

---

## 4. Matrice de risque (impact × probabilité)

Probabilité = chance qu'un changement ou l'usage normal fasse apparaître le problème.

|  | Probabilité **faible** | Probabilité **moyenne** | Probabilité **élevée** |
|---|---|---|---|
| **Impact élevé** | D-07 | D-08 · D-17 | **D-01 · D-02 · D-05 · D-06 · D-12** |
| **Impact moyen** | D-10 · D-11 · D-15 · D-20 · D-22 · D-23 · D-24 · D-30 | D-03 · D-04 · D-09 · D-13 · D-14 · D-21 · D-27 | — |
| **Impact faible** | D-18 · D-19 · D-26 · D-28 | D-16 · D-25 | — |

Lecture : la zone haut-droite (D-01, D-02, D-05, D-06, D-12) est traitée en premier ; la zone bas-gauche (code mort) est « gratuite » mais peu urgente.

---

## 5. Plan d'attaque par phases

| Phase | Objectif | Dettes | Pourquoi dans cet ordre |
|---|---|---|---|
| **0 — Mesurer & documenter** | Baseline reproductible, README, issues GitHub | D-04, D-21 | Sans mesure de départ, pas de preuve avant/après. |
| **1 — Pré-lavage (filet)** | `npm test` (Vitest), CI sur PR (build, lint, format, tests, couverture), quality gates, analyse statique, protection de `main` | D-01, D-02, D-03 | **Aucun refactoring ne se merge avant que la CI soit verte et bloquante.** |
| **2 — Caractérisation** | Tests figeant `gameUtils` (XP, dégâts, problèmes de maths), `achievementUtils`, chargement/sauvegarde, avec correctifs « sûrs » | D-08 | On fige le comportement actuel, y compris les bizarreries. |
| **3 — Jet dirigé** | Séparer domaine / I/O : horloge, RNG, stockage, audio injectables ; purger les globaux | D-12, D-13, D-07, D-14 | Débloque les tests déterministes et toutes les missions. |
| **4 — Points chauds** | Découper `App.jsx` (hooks `useProfiles`, `useBattle`, `useVoice`…) et `SkillCard.jsx` (un composant par mini-jeu, registre de jeux) ; erreurs explicites | D-05, D-06, D-09, D-16, D-17 | Maintenant protégé par les tests ; le registre de jeux prépare « New game ». |
| **5 — Nettoyage** | Code mort, CSS, `gameData`, dépendances | D-10, D-11, D-18, D-19, D-25 | Faible risque, gain de lisibilité. |
| **6 — Finition & features** | 4 missions au choix, ADRs, runbook, CHANGELOG, mise à jour finale du registre | D-20, D-22, D-23, D-24 | Les features s'appuient sur l'architecture assainie. |

Mesures à refaire à la fin des phases 3, 4 et 6 (tableau §6).

---

## 6. Suivi des métriques (preuve avant/après)

| Métrique | Baseline | Après caractérisation (`7becd55`) | Après phase 3 | Après phase 4 | Final |
|---|---|---|---|---|---|
| Couverture lignes | 0 % | **15,56 %** (instructions 14,66 % · branches 9,86 % · fonctions 15,65 %) | en cours, après D-07 : 50,62 % ; après D-13 : 51,83 % ; après D-12 : 53,08 % ; après D-05 étape 1 : 54,28 % ; après étape 2 : 74,81 % (hausse surtout due aux tests qui jouent des combats : couverture incidente de `SkillCard.jsx`) ; après étape 3 : 75,25 % ; après étape 4 : 75,96 % ; après étape 5 : 78,42 % ; après étape 6 : 79,56 % ; après étape 7 : 80,20 % ; après étape 8 : 80,30 % ; après étape 9 : 84,19 % ; après étape 10 : 85,61 % ; après étape 11 (fin de D-05) : **87,01 %** ; après D-18 (code mort supprimé) : **96 %** (94,83 % avant) ; après D-19 : **96,04 %** | | |
| Nombre de tests | 0 | **47** (46 verts + 1 `it.fails` pour D-27) | après D-07 : 96 ; après D-13 : 114 ; après D-12 : 192 ; après D-05 étape 1 : 224 ; après étape 2 : 271 ; après étape 3 : 285 ; après étape 4 : 323 ; après étape 5 : 358 ; après étape 6 : 381 ; après étape 7 : 420 ; après étape 8 : 446 ; après étape 9 : 486 ; après étape 10 : 521 ; après étape 11 : **551** (549 verts + 2 `it.fails`) | | |
| Complexité max (fonction) | 107 | | avant D-05 : 107 (`SkillCard.jsx`), 31 (`App.jsx` l.123) ; après étape 1 : 107, 24 dans `App.jsx` ; après étape 2 : 107, **16** dans `App.jsx` | | |
| Plus longue fonction (lignes) | 1217 | | avant D-05 : 1281 (composant `App`, compté après le reformatage Prettier) ; après étape 1 : 1181 ; après étape 2 : 1005 ; après étape 3 : 972 ; après étape 4 : 927 ; après étape 5 : 842 ; après étape 6 : 816 ; après étape 7 : 790 ; après étape 8 : 694 ; après étape 9 : 594 ; après étape 10 : 503 ; après étape 11 : **180** (composant `App`, dette acceptée) | | |
| Avertissements ESLint (complexité + longueur) | non mesuré (règles inactives) | | avant D-05 : 38 (dont 12 dans `App.jsx`) ; après étape 1 : 35 (dont 9 dans `App.jsx`) ; après étape 2 : **32** (dont 5 dans `App.jsx`) ; inchangé après les étapes 3 à 8 (`App` reste au-dessus de 60 lignes) ; après étape 9 : 31 (dont 4 dans `App.jsx`), inchangé après l'étape 10 ; après étape 11 : **28** (dont 1 dans `App.jsx` : longueur, dette acceptée) ; après D-18 : **23** (25 avant : le fichier supprimé en avait 2) | | |
| Lignes de `App.jsx` | 1492 | | après D-07 : **1 634** (1 681 juste avant D-07, au commit `29cadff`, après reformatage Prettier) ; après D-05 étape 1 : 1 524 ; après étape 2 : 1 266 ; après étape 3 : 1 232 ; après étape 4 : 1 187 ; après étape 5 : 1 069 ; après étape 6 : 1 032 ; après étape 7 : 987 ; après étape 8 : 866 ; après étape 9 : 737 ; après étape 10 : 594 ; après étape 11 : **239** (critère de l'issue #13 : < 300) | | |
| Lignes de `SkillCard.jsx` | 778 | | 1 111 après Prettier (fonction de 934 lignes, complexité 107) ; après D-14 : 1 103 (complexité 108) ; après D-06 étape 1 : 1 016 (844, complexité 105) ; après D-06 étape 2 : 776 (679, complexité 98) ; après D-06 étape 3 : 701 (600, complexité 96) ; après D-06 étape 4 : 635 (536, complexité 85) ; après D-06 étape 5 : 295 (230, complexité 35) ; après D-06 étape 6 : **122** (aucun avertissement ESLint) | | |
| `Math.random` / `Date.now` directs | 34 / 4 | | après D-13 : 34 / **0** ; après D-12 : 7 / 0 ; après D-05 étape 2 : 6 / 0 ; après D-14 étape 1 : 5 / 0 ; après D-06 étape 1 : 3 / 0 ; après D-06 étape 2 : **0** / 0 | | |
| `.catch(() => {})` | 12 | | 11 avant D-14 ; après D-14 étape 1 : 6 ; après D-14 étape 2 : **0** écrit (erreurs encore ignorées, à un seul endroit : `audioPlayer.js`) ; après D-16 PR 1 : **0 erreur ignorée**, chaque erreur est écrite dans la console avec le chemin du son | | |
| Sons demandés par le code présents dans `public/` | 15 / 73 | | après D-16 PR 2 : **62 / 73** (les 11 restants n'existent pas dans le dépôt) | | |
| Progression illisible gardée au démarrage | non (perdue sans trace) | | après D-17 PR 1 : **oui** (copie dans `heroSkills_v23_p{id}_corrupt`) | | |
| `console.*` en dehors du journal central | 27 | | après D-17 PR 2 : **0** (règle ESLint `no-console`) | | |
| Duplication (jscpd) | à mesurer | | | | |
| Bundle JS (gzip) | 102,62 kB | | | | |

Seuil de couverture actuel (`vite.config.js`) : lignes 48 · instructions 47 · fonctions 42 · branches 43 (environ 2 points sous la mesure locale, pour absorber l'écart Node 22 en CI). Il ne se monte qu'avec la couverture ; il ne se baisse qu'avec une entrée datée au journal (§7).
Couverture mesurée sur `gameUtils.js`, `achievementUtils.js`, `storage.js` (100 %), `saveRepository.js` (100 %) et le chargement/sauvegarde de `App.jsx` (`App.storage.test.jsx` ; `App.jsx` à 31,9 % des lignes).

---

## 7. Journal du registre

| Date | Changement |
|---|---|
| 2026-11-16 | Création (v0.1) : carte du code, 26 dettes (D-01 à D-26), baseline, matrice, plan. Branche `feat/code-charta`. |
| 2026-11-17 | D-01 en cours : Vitest + Testing Library + jsdom + coverage-v8 ; `npm test` / `npm run test:coverage` ; seuil de couverture ; tests de caractérisation `gameUtils` (dont bug D-27) et `achievementUtils` (dont quirk D-28). Couverture mesurée : 15,56 % lignes. Ajout de D-27 et D-28. Lint ignore désormais `coverage/`. Chargement/sauvegarde du profil toujours non testé. Commits : `77b66a2` (CI lint + build), `b5e1046`, `8ab98dd`, `d14b619`, `7becd55`, `a49a929`. |
| 2026-11-17 | Seuil de lignes **abaissé de 15 à 14** (`vite.config.js`) : la CI (Node 22, v8) mesure 14,8 % alors que le local (Node 26) mesure 15,56 %. CI Node passée de 20 à 22 (Vitest 5 / jsdom 31 exigent Node ≥ 22.12). |
| 2026-11-17 | D-03 résolu : `eslint-config-prettier` branché en dernier, règles `complexity` (10) et `max-lines-per-function` (60) en `warn` ; baseline 37 warnings, 0 erreur. `format` / `format:check` OK, aucun fichier source à reformater. Correction de `package.json` (virgule manquante après `vitest`, `vite` dupliqué) qui cassait `npm install`. |
| 2026-11-17 | D-04 résolu : `README.md` mis à jour (Node 22, commandes de test, structure réelle, liens), ajout de `CONTRIBUTING.md`, `CHANGELOG.md` (différences avec l'import `6e046d4`), `docs/RUNBOOK.md`, `docs/adr/` (0001 Vitest, 0002 persistance `localStorage`). Nom harmonisé : `package.json`, `package-lock.json` et titre HTML passent de `eliott-rpg-game` à `level-up-rpg` / `Level Up RPG` ; `appId` `com.leveluprpg.game` inchangé. Commandes README vérifiées : `lint`, `test`, `build` OK. Non vérifié : installation chronométrée sur poste vierge. |
| 2026-11-17 | Retrait de SonarCloud : étape `SonarCloud` et `-D sonar.*` supprimées de `ci.yml`, reporter `lcov` retiré de `vite.config.js`, exception gitleaks `sonar-issues.yml` supprimée, `docs/sonar-duplicates.txt` supprimé, documents mis à jour (`CI.md` réécrit selon `ci.yml` réel). Tests : `npm run lint` et `npm run test:coverage` OK. |
| 2026-11-17 | D-07 en cours : `src/utils/storage.js` (adaptateur localStorage et version mémoire), `src/utils/saveRepository.js` (clés, format, repli legacy), accès directs remplacés dans `App.jsx` et `PhantomEvent.jsx`, règle ESLint interdisant `localStorage` hors de ces modules. Tests de caractérisation dans `App.storage.test.jsx`. Format et plan de migration documentés dans `docs/SAVE_FORMAT.md`. |
| 2026-11-23 | D-07 mesures : §6 renseigné (couverture lignes 15,56 % → 50,05 %, tests 47 → 86, `App.jsx` 1 681 → 1 634 lignes). Seuils de couverture **remontés** : lignes 14 → 48, instructions 14 → 47, fonctions 15 → 42, branches 9 → 43. `parseInt` non vérifié de `readCurrentProfile` ajouté à D-08. |
| 2026-11-23 | **D-07 résolu** : migration explicite `migrateLegacySave()` (`saveRepository.js`), appelée dans `main.jsx` avant le rendu ; copie à l'identique, relecture, puis suppression de `heroSkills_v23` ; rien n'est supprimé en cas de doute. 10 tests ajoutés (9 unitaires, 1 au démarrage), tests existants inchangés : 96 tests (94 verts + 2 `it.fails`), couverture lignes 50,62 %. `docs/SAVE_FORMAT.md` §4 et §8 mis à jour. |
| 2026-11-23 | **D-13 résolu** : `src/utils/clock.js` (`systemClock`, `toDayKey`) ; horloge passée en paramètre à `recordLoginDate` et à `PhantomEvent` (prop `clock`) ; copie de la logique de date supprimée dans `App.jsx`. Caractérisation d'abord (8 tests Phantom et date de connexion), restée verte sans modification. `Date.now` directs 4 → 0. 114 tests (112 verts + 2 `it.fails`), couverture lignes 51,83 %. ADR 0003. |
| 2026-11-23 | **D-12 partiellement résolu** : `src/utils/rng.js` (`pickRandom`, `randomInt`, `createSeededRandom`) ; hasard passé en paramètre (`random = Math.random`) dans `gameUtils.js` (23), `mobDisplayUtils.js` (1), `PhantomEvent.jsx` (3, prop `random`). Caractérisation d'abord (`gameUtils.random.test.js`, 54 tests + snapshots, qui figent la valeur choisie et le nombre de tirages), restée verte sans modification. `Math.random` directs 34 → 7 lignes (restes rattachés à D-06, D-05, D-14). 192 tests (190 verts + 2 `it.fails`), couverture lignes 53,08 %. ADR 0003 complété. |
| 2026-11-23 | **Régression corrigée** : le merge `1e8d750` avait déplacé les règles `complexity` (10) et `max-lines-per-function` (60) de D-03 dans le bloc réservé à `storage.js` ; `npm run lint` ne les appliquait plus au reste du projet. Règles remises dans le bloc général de `eslint.config.js`. Mesure de départ pour D-05 : **38 avertissements** (0 erreur), dont 12 dans `App.jsx` ; complexité max 107, plus longue fonction 1281 lignes. |
| 2026-11-23 | **D-05 étape 1** : `loadSkills` (100 lignes, complexité 31) extrait d'`App.jsx` vers `src/domain/skills.js` (`buildSkills`, `createInitialSkills`, `repairSavedSkill`), fonctions pures, hasard injectable. Caractérisation d'abord (`App.loadSkills.test.jsx`, 14 tests dont un snapshot de l'ordre des tirages), restée verte sans modification. `catch` impossible à atteindre supprimé. `App.jsx` 1 634 → 1 524 lignes ; avertissements ESLint 38 → 35 ; 224 tests ; couverture 54,28 %. ADR 0004 (couche domaine). |
| 2026-11-23 | **D-05 étape 2** : règles du combat extraites de `handleSuccessHit` (372 lignes) vers `src/domain/combat.js` (`planHit`, `applyHit`, `recordDefeat`, `recordDeath`, `healBoss`, `loseLevel`, `damageNumberOffset`), fonctions pures, hasard injectable. `handleSuccessHit` coupée en petites fonctions (`handleWrongAnswer`, `handlePlayerDeath`, `handleCorrectHit`, `showHitFeedback`, `playHitEvents`, `prepareNextChallenge`) ; sons, minuteries et `setState` dans le même ordre qu'avant. Caractérisation d'abord (`App.combat.test.jsx`, 14 tests qui jouent des combats, dont Memory et Patterns en partie complète), restée verte sans modification. Non couvert : 3 fins d'animation et un garde-fou propre au micro. `App.jsx` 1 524 → 1 266 lignes ; avertissements ESLint 35 → 32 ; `Math.random` directs 7 → 6 ; 271 tests ; couverture 74,81 %. |
| 2026-11-23 | **D-05 étape 3** : `getProfileStats` (38 lignes, boucle de calcul en double) extrait vers `src/domain/skills.js` (`summarizeSkills`, `profileSummaryFromSave`). Code mort supprimé (variable `initial` jamais utilisée, `catch` impossible à atteindre). Caractérisation d'abord (`App.profileStats.test.jsx`, 7 tests), restée verte sans modification de ses vérifications. Incident : le premier jet du test laissait une erreur audio hors test (jsdom ne joue pas de son) qui faisait échouer Vitest malgré des tests verts ; corrigé en simulant `play()` et revérifié sur l'ancien code. `App.jsx` 1 266 → 1 232 lignes ; 285 tests ; couverture 75,25 %. |
| 2026-11-24 | **D-05 étape 4** : carrousel de cartes extrait d'`App.jsx` (3 `useState`, 5 fonctions, code des flèches) vers le hook `src/hooks/useCarousel.js` et les fonctions pures `visibleItems` et `swipeStep` (`src/domain/carousel.js`). Caractérisation d'abord (`App.carousel.test.jsx`, 24 tests : souris, doigt, clic, flèches, combat), restée verte sans modification. Nouveau code couvert à 100 % (14 tests classiques). Ajout de D-29 (flèches actives en combat). `App.jsx` 1 232 → 1 187 lignes ; 323 tests ; couverture 75,96 %. ADR 0004 complété (`src/hooks/`). |
| 2026-11-24 | **D-05 étape 5** : état du jeu extrait d'`App.jsx` (compétences, thème, stats, bordure, couleur, sauvegarde automatique, bordures et achievements débloqués, changement de difficulté, de thème et de bordure) vers le hook `src/hooks/useGameState.js`, avec les fonctions pures `src/domain/cosmetics.js` et `withDifficulty` (`src/domain/skills.js`). La sauvegarde est passée en paramètre au hook. Caractérisation d'abord (`App.gameState.test.jsx`, 16 tests), restée verte sans modification, comme tous les autres tests de caractérisation. Nouveau code couvert à 100 % (21 tests classiques). Comportement gardé tel quel, y compris au changement de profil : les stats et cosmétiques du profil précédent sont conservés (test « QUIRK », non corrigé ici). `App.jsx` 1 187 → 1 069 lignes ; 358 tests ; couverture 78,42 %. |
| 2026-11-24 | **D-05 étape 6** : profils extraits d'`App.jsx` (profil en cours, noms, statut parent, leur sauvegarde, renommage, réinitialisation) vers le hook `src/hooks/useProfiles.js`, avec les fonctions pures `src/domain/profiles.js` (privilèges parent, remise à zéro d'un profil). La sauvegarde et le rechargement de la page sont passés en paramètres. Changer de profil et valider le parent touchent aussi l'état du jeu : deux petites fonctions d'`App.jsx` relient `useProfiles` et `useGameState`, dans le même ordre qu'avant. Le `setTimeout` de 0 ms après la vérification parent (inutile) est gardé tel quel. Caractérisation d'abord (`App.profiles.test.jsx`, 12 tests), restée verte sans modification, comme tous les autres tests de caractérisation. Nouveau code couvert à 100 % (11 tests classiques). `App.jsx` 1 069 → 1 032 lignes ; 381 tests ; couverture 79,56 %. |
| 2026-11-24 | **D-05 étape 7** : combat en cours extrait d'`App.jsx` (compétence en combat, difficulté du combat, question, `generateChallenge`, `startBattle`, `endBattle`) vers le hook `src/hooks/useBattle.js`, avec les fonctions pures `src/domain/challenges.js` (`createChallenge`, hasard injectable ; `battleDifficultyFor`, +1 contre un mini-boss). Les sons, la musique et le micro sont passés en paramètres au hook. Les 3 façons de finir un combat sont gardées telles quelles : quitter efface tout ; la mort ne retire que la compétence en combat ; Memory gagné garde la question (test « QUIRK »). Caractérisation d'abord (`App.battleFlow.test.jsx`, 17 tests), restée verte sans modification, comme tous les autres tests de caractérisation ; un premier jet d'un test ne prouvait rien (deux questions identiques avec le hasard à 0), corrigé avant le refactoring. Nouveau code couvert à 100 % (22 tests classiques). `App.jsx` 1 032 → 987 lignes ; 420 tests ; couverture 80,20 %. |
| 2026-11-24 | **D-05 étape 8** : coups extraits d'`App.jsx` (cœurs du joueur, chiffres de dégâts, soin du boss, écrans « YOU DIED » et « LEVEL RESTORED! », et les 7 fonctions `handleSuccessHit`, `handleCorrectHit`, `handleWrongAnswer`, `handlePlayerDeath`, `showHitFeedback`, `playHitEvents`, `prepareNextChallenge`) vers le hook `src/hooks/useHits.js`. Seule nouvelle règle : `loseHeart` (et `MAX_HEALTH`) ajoutée à `src/domain/combat.js`. Sons et hasard injectables (son par défaut : `soundManager`). Sons, minuteries et mises à jour d'état dans le même ordre qu'avant. Caractérisation d'abord (`App.hits.test.jsx`, 11 tests sur les effets visibles ; une mauvaise réponse hors combat fait perdre un cœur, test « QUIRK »), restée verte sans modification, comme tous les autres tests de caractérisation. Nouveau code : 15 tests classiques, lignes couvertes à 100 % ; une branche non couverte (`useHits.js` l.120 : compétence sans question qui n'est pas Memory), impossible avec les données actuelles. `App.jsx` 987 → 866 lignes ; 446 tests ; couverture 80,30 %. |
| 2026-11-24 | **D-09 en cours / D-05 étape 9** : micro extrait d'`App.jsx` (`isListening`, `spokenText`, refs du micro et de la question, `startVoiceListener` de 80 lignes, `stopVoiceRecognition`, `toggleMicListener`) vers le hook `src/hooks/useVoice.js`, avec les fonctions pures `src/domain/voice.js` (`normalizeTranscript`, `judgeSpokenAnswer`). Le micro est injecté (`getRecognition`) : testable avec un faux micro. Caractérisation d'abord (`App.voice.test.jsx`, 20 tests), restée verte sans modification, comme tous les autres tests de caractérisation. Défaut mesuré et gardé tel quel : lancé au début du combat, le micro ne redémarre pas seul (noté dans D-09, à corriger dans un `fix:` séparé). Nouveau code couvert à 100 % (20 tests classiques). `docs/MICROPHONE_FEATURE.md` mis à jour. `App.jsx` 866 → 737 lignes ; avertissements ESLint 32 → 31 ; 486 tests ; couverture 84,19 %. |
| 2026-11-24 | **D-05 étape 10** : petits états extraits d'`App.jsx` vers 6 hooks : `useAudioSettings` (volumes, musique ; lecteur injectable), `useFullscreen` (`document` injectable), `useAutoDismiss` (fermeture auto du coffre 4 s et du toast 6 s : deux copies du même code réunies), `useAchievementToast` (avec la fonction pure `pickAchievementToast`, `src/domain/achievements.js`), `useLoginTracking` (connexion du jour), `usePhantomRewards` (bonus et capture du Phantom ; sons injectables). Commentaires orphelins et 7 imports inutiles retirés (dont `DIFFICULTY_CONTENT`, `BOSS_MOBS`, `MINIBOSS_MOBS`, déjà inutilisés avant). Caractérisation d'abord (`App.uiState.test.jsx`, 15 tests), restée verte sans modification, comme tous les autres tests de caractérisation. 3 comportements figés tels quels (« QUIRK ») : volumes non sauvegardés ; un 2e coffre (ou toast) se ferme à l'heure prévue pour le 1er (minuterie jamais annulée) ; le 1er palier d'un achievement à paliers s'affiche sans numéro de palier. Nouveau code couvert à 100 % (20 tests classiques). `App.jsx` 737 → 594 lignes ; 521 tests ; couverture 85,61 %. |
| 2026-11-24 | **D-05 résolu (étape 11)** : JSX d'`App.jsx` découpé en composants dans `src/components/app/` (`GameMenus`, `CornerButton`, `DrawerBackdrop`, `BattleBackdrop`, `MainScreen`, `SkillCarousel`, `Overlays`), dans le même ordre d'affichage qu'avant ; style des cartes et aura → `src/domain/cards.js` ; ouverture des tiroirs et fenêtres → `src/hooks/usePanels.js` (un seul tiroir à la fois). Caractérisation d'abord (`App.layout.test.jsx`, 17 tests dont 9 photos du DOM), restée verte sans modification ni regénération, comme tous les autres tests de caractérisation. Nouveau code : 13 tests classiques, lignes couvertes à 100 % ; 2 branches de repli non couvertes (code déplacé tel quel). `App.jsx` 594 → 239 lignes ; avertissements ESLint 31 → 28 ; 551 tests ; couverture 87,01 %. Bilan D-05 : 1 634 → 239 lignes, plus longue fonction 1 281 → 180 (dette acceptée), complexité max dans `App.jsx` 31 → 0 avertissement. |
| 2026-11-25 | **D-14 étape 1** : `src/utils/audioPlayer.js` (seul module qui crée des sons ; erreurs de lecture ignorées à un seul endroit) ; `soundManager.js` créé par `createSoundManager({ audioPlayer, random })` : lecteur de musique et volume ne sont plus des variables globales du module, hasard du choix des morceaux injecté, 3 fonctions de cris de mob réunies. Exports inchangés : aucun des 8 fichiers qui l'importent n'a changé. Caractérisation d'abord (`soundManager.test.js`, 34 tests avec un faux `Audio`, module rechargé à chaque test), restée verte sans modification. 11 tests classiques avec un faux lecteur ; `audioPlayer.js` et `soundManager.js` couverts à 100 %. `new Audio` hors du lecteur 11 → 6 ; `.catch(() => {})` 11 → 6 ; `Math.random` directs 6 → 5. ADR 0005. 596 tests ; couverture 89,27 %. |
| 2026-11-25 | **D-14 résolu (étape 2)** : les 6 `new Audio` de `SkillCard.jsx` passent par le lecteur (prop `audioPlayer`, fonction `playSfx`) ; option `onError` ajoutée au lecteur pour garder le repli de la note de l'axolotl (clic si la note ne se charge pas). Caractérisation d'abord (`SkillCard.sounds.test.jsx`, 12 tests : Memory, Simon, Maths, Écriture), restée verte sans modification. 2 tests classiques. `new Audio` hors du lecteur 6 → 0 (critère de l'issue #12) ; complexité de `SkillCard` 107 → 108 (valeur par défaut du prop injecté, à résorber avec D-06). Bug des chemins de sons noté dans D-16. 610 tests ; couverture 89,97 %. |
| 2026-11-25 | **D-06 étape 1 (Memory)** : règles → `src/domain/memory.js` (`memorySettings`, `createMemoryDeck` avec hasard injecté et le même mélange qu'avant, `isMatch`) ; état et minuteries → `src/hooks/useMemoryGame.js` ; grille → `src/components/skills/games/MemoryGame.jsx` (1er composant de mini-jeu). Caractérisation d'abord (`SkillCard.memory.test.jsx`, 16 tests dont une photo de l'ordre des cartes et des 97 tirages), restée verte sans modification ni regénération. Défaut trouvé et gardé : changer la difficulté en pleine partie empêche de gagner. 10 tests classiques, lignes couvertes à 100 % (2 valeurs de secours jamais utilisées). `SkillCard.jsx` 1 103 → 1 016 lignes, complexité 108 → 105 ; `Math.random` directs 5 → 3. 636 tests ; couverture 90,38 %. |
| 2026-11-25 | **D-06 étape 2 (Simon)** : règles → `src/domain/simon.js` (`simonSettings`, `axolotlColors`, `randomColor`, `nextSequence`, `roundDamage`, `getTempoDelays`, `axolotlPosition`) ; état et minuteries → `src/hooks/useSimonGame.js` ; affichage → `src/components/skills/games/SimonGame.jsx`. Caractérisation d'abord (`SkillCard.simon.test.jsx`, 23 tests dont une photo des positions), restée verte sans modification. 2 défauts trouvés et gardés : tempo en retard d'une manche ; pas de « Game Over » à la manche 0. Effet de bord : le linter React analyse enfin `SkillCard` et a signalé 3 `setState` dans des effets anciens (champ vidé, recul du mob, case du mot qui tremble) ; caractérisés d'abord (`SkillCard.effects.test.jsx`, 18 tests), puis réécrits sans effet dans `src/hooks/useCardFeedback.js` ; la vérification « bon mot ou homophone » est partagée avec le micro (`isCorrectWord`, `isWrongWord` dans `src/domain/voice.js`). `SkillCard.jsx` 1 016 → 776 lignes, complexité 105 → 98 ; `Math.random` directs 3 → 0 ; avertissements ESLint 28 → 27. 698 tests ; couverture 91,19 %. |
| 2026-11-25 | **D-06 étape 3 (Maths et Écriture)** : règles → `src/domain/answers.js` (`cleanMathInput`, `cleanWritingInput`, `withoutSpaces`, `checkAnswer`, `writingSlots`) ; champ de réponse → `src/hooks/useAnswerInput.js` (erreur : blocage 500 ms, focus rendu 10 ms après, champ vidé à chaque question) ; affichage → `src/components/skills/games/MathGame.jsx` et `WritingGame.jsx`. Caractérisation d'abord (`SkillCard.answers.test.jsx`, 14 tests), restée verte sans modification. Comportement gardé : erreur en Maths = « WRONG » (cœur perdu), erreur en Écriture = son seulement. Corrigé au passage (demandé par le linter React) : dépendances de `handleParentalVerified` (Nettoyage), même résultat. 9 tests classiques, nouveau code couvert à 100 %. `SkillCard.jsx` 776 → 701 lignes, complexité 98 → 96. 721 tests ; couverture 91,46 %. |
| 2026-11-25 | **D-06 étape 4 (Lecture et Nettoyage)** : case de la question → `src/components/skills/games/QuestionBox.jsx` (partagée par Lecture, Maths, Écriture ; texte via `questionText` dans `src/domain/challenges.js`) ; bouton micro → `ReadingGame.jsx` ; bouton « Complete! » → `CleaningGame.jsx` ; vérification parentale → `src/hooks/useParentalCheck.js`. Les 6 mini-jeux ont chacun leur composant. Caractérisation d'abord (`SkillCard.readingCleaning.test.jsx`, 11 tests), restée verte sans modification. Code mort retiré : ref `readingWordRef` jamais lue, imports inutiles. 2 tests classiques, nouveau code couvert à 100 %. `SkillCard.jsx` 701 → 635 lignes, complexité 96 → 85. 734 tests ; couverture 93,40 %. |
| 2026-11-25 | **D-06 étape 5 (reste de la carte)** : apparence → `src/domain/cardAppearance.js` (`levelStyle` : table de 8 paliers au lieu de 8 `if` ; `borderEffect`, `buttonStyleFrom`, `mobImage`, `mobNameWithAura`, `hpPercent`, `xpProgress`, `difficultyImage`) ; morceaux de la carte → `src/components/skills/card/` (`CardTop`, `CardMob`, `HpBar`, `XpBar`, `StartPanel`, `BattleFrame`, `BattleInfoPanel`, `DifficultySelector`) ; notes de l'axolotl → `axolotlNoteFile` (`src/domain/simon.js`). Caractérisation d'abord (`SkillCard.layout.test.jsx`, 39 tests dont 11 photos du DOM), restée verte sans modification ni regénération. Constat : le sélecteur de difficulté est caché en combat, donc le défaut de Memory (étape 1) ne peut pas arriver depuis le jeu. 23 tests classiques, lignes du nouveau code couvertes à 100 % (1 repli jamais utilisé). `SkillCard.jsx` 635 → **295** lignes (critère de l'issue #14), complexité 85 → 35, couverture de `SkillCard.jsx` 80 → 97 %. 788 tests ; couverture 94,54 %. |
| 2026-11-25 | **D-06 étape 6 (registre de jeux, ADR 0006)** : une fiche de règles par jeu dans `src/domain/games.js` (`gameRules`, `fixedChallengeFor`, `cardFlags`) ; les 8 fichiers qui testaient le nom du jeu (`SkillCard`, `combat`, `skills`, `cards`, `challenges`, `cardAppearance`, `useHits`, `gameUtils`, plus `App.jsx` pour le micro) lisent la fiche. Composants : `src/components/skills/games/registry.js` (nom → composant), `battles.jsx` (un adaptateur par jeu, qui appelle son hook), `GameSlot.jsx`. `SkillCard` découpé encore (`CardFace`, `BattleArea`, `useCardSounds`, `cardLook`). Caractérisation d'abord (`games.fiche.test.jsx`, une fiche figée par jeu : règles, coups, carte), restée verte sans modification, comme tous les autres tests de caractérisation. Preuve du critère de l'issue #14 : un faux jeu ajouté par fiche + composant seulement (`src/tests/newGame.test.jsx`). `SkillCard.jsx` 295 → 122 lignes, plus aucun avertissement ; avertissements ESLint 27 → 25. 805 tests ; couverture 94,70 %. |
| 2026-11-25 | **D-06 résolu (étape 7)** : guide `docs/AJOUTER_UN_JEU.md` (5 endroits à remplir, exemple « Couleurs », props des jeux, règles à respecter, tests qui changent volontairement, effet sur les sauvegardes et l'achievement « Jack of All Trades »). Lien ajouté dans `README.md`, `CLAUDE.md` §6 mis à jour. Bilan D-06 : `SkillCard.jsx` 1 111 → 122 lignes, de la complexité 107 à aucun avertissement ; 6 composants de jeu, 12 morceaux de carte, 8 modules de domaine ; ajouter un jeu ne touche plus le cœur du code (prouvé par `src/tests/newGame.test.jsx`). |
| 2026-11-25 | **D-08 résolu** : les lectures des noms des profils, du statut parent et du profil en cours ne lèvent plus d'erreur (`readJsonObject` et validation de `readCurrentProfile` dans `saveRepository.js`) ; le jeu démarre avec une sauvegarde corrompue. Reproduction d'abord : un JSON de mauvaise forme (`heroProfileNames_v1 = null`) plantait aussi le jeu. Caractérisation d'abord (`saveRepository.corrupt.test.js`, `App.corruptSave.test.jsx` : 22 `it.fails` vérifiés un par un, plus 10 tests normaux), puis passage en tests normaux avec le correctif ; 3 changements de tests validés : ces `it.fails`, le `it.fails` D-08 de `App.storage.test.jsx`, et le test « lève une erreur sur JSON invalide » inversé. 7 tests classiques (`saveRepository.safeRead.test.js`). `it.fails` restants : 2 → 1 (D-27). Délai du Phantom illisible laissé hors D-08 (noté dans la ligne D-08). `docs/SAVE_FORMAT.md` §7, `docs/RUNBOOK.md` et `README.md` mis à jour. 842 tests ; couverture 94,73 %. |
| 2026-11-25 | **D-16 PR 1 (erreurs audio tracées)** : `audioPlayer.js` reçoit un journal injectable (`logger`, la console par défaut) ; `isExpectedAudioError` sépare les refus normaux du navigateur (`NotAllowedError`, `AbortError` → `logger.debug`) des vraies erreurs (fichier introuvable… → `logger.error` avec le chemin du son) ; le repli `onError` est gardé. Caractérisation d'abord (`audioPlayer.errors.test.js`, 13 tests : 7 verts + 6 `it.fails` verts sur l'ancien code, passés en tests normaux avec le correctif) ; tests classiques `audioPlayer.logging.test.js` (16 tests) ; `audioPlayer.js` couvert à 100 %. Tests de `soundManager` et `SkillCard` inchangés. Reste la PR 2 (chemins des sons). Voir ADR 0005 |
| 2026-11-25 | **D-16 PR 2 (chemins des sons)** : 107 sons déplacés avec `git mv` de `ui/ui/` vers `ui/` et de `mob/mob/` vers `mob/` (aucune ligne de code changée) ; Memory joue `ui/successful_hit.wav` et `ui/fail.wav` au lieu de deux fichiers qui n'existaient pas (décision d'équipe, option A). Caractérisation d'abord (`sounds.files.test.js`, 73 tests : relève chaque son demandé par le vrai code avec un faux lecteur et vérifie qu'il existe ; 15 verts + 58 `it.fails` sur l'ancien code) ; 47 passés en tests normaux avec le correctif, 11 restent en `it.fails` (cris de mobs absents, D-16 reste en cours). `SkillCard.sounds.test.jsx` : 2 chemins mis à jour (validé). **Cri du bon mob** : `useHits.js` joue le cri du mob affiché (`getMobForSkill`, mob propre au jeu, boss, mini-boss, coffre) au lieu de `currentMob` ; caractérisation d'abord (`useHits.mobSound.test.jsx`, 10 tests : 3 verts + 7 `it.fails` qui recevaient « Zombie »), passés en tests normaux ; 4 tests qui figeaient l'ancien mob mis à jour avec accord (`App.hits.test.jsx` ×2, `useHits.test.jsx` ×2) |
| 2026-11-25 | **D-17 PR 1 (sauvegarde abîmée)** : `readSkillsSave` copie une progression illisible dans la nouvelle clé `heroSkills_v23_p{id}_corrupt` (une seule fois, jamais écrasée) avant que la sauvegarde automatique ne la remplace ; avertissement qui cite les deux clés (avant : `Failed to parse saved data`). Ajout au format seulement, documenté dans `SAVE_FORMAT.md` ; procédure de récupération dans `RUNBOOK.md`. Caractérisation d'abord (`App.lostSave.test.jsx`, 7 tests : 3 verts + 4 `it.fails` verts sur l'ancien code, passés en tests normaux) ; tests classiques `saveRepository.backup.test.js` (8 tests). Aucun test existant modifié. Reste la PR 2 (journal central) |
| 2026-11-25 | **D-17 résolu (PR 2, journal central, ADR 0007)** : `src/utils/logger.js` (`createLogger({ sink, clock, max })`, niveaux `debug`/`log`/`warn`/`error`, mémoire des 200 derniers messages, `getRecentLogs()`) ; les 27 `console.*` de `useVoice.js`, `saveRepository.js`, `useFullscreen.js` et `useBattle.js` passent par `logger`, même texte et même niveau ; le lecteur audio l'utilise par défaut ; règle ESLint `no-console` hors de `logger.js` et des tests. Caractérisation d'abord (`console.messages.test.jsx`, 17 tests : 15 verts + 2 `it.fails` verts sur l'ancien code, passés en tests normaux) ; tests classiques `logger.test.js` (15 tests) ; fichiers modifiés à 100 %. Aucun test existant modifié |
| 2026-11-25 | **D-18 résolu** : `MenuDrawer_old.jsx` (262 lignes, jamais importé, ancienne copie du panneau des achievements) supprimé avec `git rm`. Caractérisation d'abord du vrai panneau (`MenuDrawer.test.jsx`, 10 tests : ouvert/fermé, totaux, badges, légendaires, barres d'XP, achievements spéciaux), resté vert sans modification. Couverture des lignes : 94,83 % → **96 %** ; avertissements ESLint : 25 → **23** |
| 2026-11-25 | **D-19 résolu** : `src/constants/assets.js` (chemins d'exemple, importé nulle part, aucun fichier existant) supprimé avec `git rm`. Pas de test de caractérisation : aucun comportement à figer ; le build et les 992 tests restent verts sans modification. Couverture des lignes : 96 % → **96,04 %** |
| 2026-11-26 | **D-20 résolu (périmètre réduit)** : les libellés Minecraft affichés sont remplacés par des noms neutres (ADR 0008), 20 → 5 lignes de `src/` hors tests qui en contiennent (les 5 restantes : aura générique `lava`, chemin d'asset `netherite_badge.png`, commentaire sur la clé `minecraft`). Clé de thème, sauvegardes et assets inchangés. Caractérisation d'abord (`themeNames.test.js`, 6 tests verts sur le code d'avant), puis renommage dans 5 fichiers de `src/`. 6 fichiers de test modifiés avec accord : 4 libellés (`useHits`, `App.hits`, `App.combat`, `themeNames`) et 2 snapshots (`App.layout`, `SkillCard.layout`, diff relu : seuls les libellés et `themeData` changent). Nouvelle dette D-30 (mobs et boss). Suite complète : 998 verts + 12 `it.fails` (avant : 992 + 12) ; ESLint 0 erreur ; Prettier vert. |
| 2026-11-26 | **D-21 résolu** : jscpd exécuté (1 clone de 27 lignes, 0,35 % de duplication, `src/` hors tests) et carte CodeCharta regénérée avec `ccsh unifiedparser` (169 fichiers, métriques présentes). Rapports rangés dans `docs/metrics/` avec un README (commandes, lecture, limites). Ancien `.cc.json.gz` de la racine supprimé. Aucun code modifié. Capture de la carte restant à joindre à la main. |
