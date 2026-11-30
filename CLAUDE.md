# CLAUDE.md — règles de travail de l'équipe (Level Up RPG / CodeWash)

Ce fichier est lu par Claude Code à chaque session : toute l'équipe travaille ainsi avec les mêmes règles.
Contexte : projet Epitech CodeWash (B-ING-300). Un jeu React « vibe-codé » à stabiliser, tester, documenter et améliorer.
Réponses, commentaires et documentation : **en français** (identifiants de code en anglais, comme dans le dépôt).

## 1. Règles de collaboration avec Claude (prioritaires)

1. **Demander l'autorisation avant chaque changement.** Avant de modifier, créer ou supprimer un fichier, ou d'installer un outil :
   expliquer en quelques lignes **ce que tu veux changer, pourquoi, et quels fichiers sont touchés**, puis attendre un « oui ».
   Une autorisation ne vaut que pour le changement décrit, pas pour le suivant.
2. **Ne jamais faire `git commit`, `git push`, ni créer de PR ou de branche.** C'est l'équipe qui le fait.
   Claude peut proposer un message de commit (format §4) et dire quels fichiers regrouper, sans l'exécuter.
   Lecture seule autorisée : `git status`, `git diff`, `git log`.
3. **Chaque nouvel outil est documenté** dans la même série de changements : voir §6.
4. **Pas de refactoring sans item de dette** (`D-xx`) ni sans tests de caractérisation (§3).
5. Si une règle ci-dessous empêche de faire ce qui est demandé, le dire au lieu de la contourner.

## 2. Commandes

```bash
npm ci                    # installation (Node 22 requis)
npm run dev               # lancement en développement (Vite)
npm test                  # tests (Vitest), une seule commande
npm run test:coverage     # tests + couverture + seuils
npm run test:e2e          # tests e2e Playwright (à part de npm test), voir docs/E2E.md
npm run lint              # ESLint (complexity 10, max-lines-per-function 60)
npm run format:check      # Prettier (corriger avec npm run format)
npm run build             # build Vite
npm run perf:startup      # mesure du démarrage dans Chrome (après build), voir docs/PERFORMANCE.md
npm run perf:fps          # mesure de la fluidité en jeu dans Chrome (après build), voir docs/PERFORMANCE.md
npm run bug:server        # serveur de test qui reçoit les rapports de bug, voir docs/BUG_REPORTING.md
npm run themes:check      # fichiers fournis / manquants / mauvaise taille par thème, voir docs/AJOUTER_UN_THEME.md
npm run electron:dev      # build + lancement Electron
```

Avant toute PR, dans cet ordre : `npm ci`, `lint`, `format:check`, `test:coverage`, `build`. La CI refait la même chose.

## 3. Exigences du sujet (à respecter en permanence)

**Scout Rule (obligatoire pour chaque tâche)** : laisser le code meilleur qu'on ne l'a trouvé — organisé, testé, documenté.
Réussir la tâche ne suffit pas, il faut faciliter la vie de ceux qui viennent après.

**Protocole Code Wash**
1. *Pré-lavage* : tests de caractérisation qui figent le comportement actuel.
2. *Jet dirigé* : séparer domaine et I/O, **injecter horloge, RNG et config**, purger les globales.
3. *Rinçage contrôlé* : CI verte, seuils de couverture visibles.
4. *Points chauds* : duplication, couplage fort, parsers fragiles, erreurs silencieuses.
5. *Finition* : petite feature, contrats publics préservés, passation propre.

**Règles de refactoring**
- **Pas de refactoring sans tests** : d'abord figer le comportement actuel (tests de caractérisation).
- **Petits pas réversibles** : 1 commit = 1 intention, CI verte à chaque étape.
- **Ne pas casser** les interfaces et formats publics (ex. clés `localStorage`, format de sauvegarde) sans plan de migration.
- Techniques attendues : *extract*, *inline*, *rename*. Séparer le business (domaine) de l'UI/I/O et de l'état global.
- **Tout refactoring est lié à un item de `docs/DEBT.md`** (sinon difficile à défendre en soutenance).
- Preuves **avant/après chiffrées** (couverture, complexité, taille de fichiers, perf) à reporter dans `DEBT.md` §6.

**Tests et couverture**
- **Avant tout refactoring, Claude écrit d'abord un test de caractérisation** du code concerné, le lance (`npm test`)
  et **vérifie qu'il passe sur le code actuel** (vert = comportement figé). Ce n'est qu'ensuite que le refactoring est proposé.
  Un test de caractérisation décrit ce que le code fait aujourd'hui, même si c'est discutable (un défaut connu s'écrit avec `it.fails` + un `D-xx`).
- Après le refactoring, **les mêmes tests doivent rester verts sans être modifiés**. Si un test doit changer, Claude l'explique et demande l'autorisation (§1).
- Claude ne modifie, ne supprime ni ne saute (`.skip`) un test existant pour le faire passer sans le dire.
- Claude donne le résultat des tests (nombre de verts/rouges) à chaque étape, pas seulement « ça passe ».
- Suite lancée en **une seule commande** (`npm test`). Tests de caractérisation, de régression, et au moins des e2e.
- **100 % des nouvelles lignes** couvertes, **≥ 80 % des lignes modifiées**.
- Pour tester l'horloge, l'aléatoire, le son, le micro : les passer en paramètres ou les injecter, pas de valeurs cachées.
- Baisser un seuil ou contourner une gate = dette : l'écrire dans `DEBT.md` (date + raison).

**CI et qualité**
- Pipeline sur chaque PR : build, tests, lint, format, couverture, analyse statique. **Jamais de merge sur rouge.**
- Le build termine la CI.

**Documentation et passation** (tout doit être dans le dépôt)
- Registre de dette `docs/DEBT.md` vivant : chaque PR de refactoring cite son `D-xx`, les statuts sont tenus à jour,
  toute nouvelle dette est ajoutée (ID jamais réutilisé). Ses items `D-xx` servent d'issues.
- ADR dans `docs/adr/` pour chaque décision d'architecture (pourquoi ce design et pas un autre).
- Diagramme d'architecture, runbook (`docs/RUNBOOK.md`), `CHANGELOG.md`, guide d'installation, guide utilisateur par feature,
  dette restante et pourquoi.

## 4. Git (appliqué par l'équipe, pas par Claude)

- Une branche par issue/dette : `<prefixe>/<identifiant>-<description-courte>` (ex. `refactor/D-12-rng-injectable`).
  Préfixes : `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `ci`. Jamais de commit direct sur `main`.
- **Commits atomiques**, message `type: résumé à l'impératif`.
- PR : titre `type: résumé`, description avec `Closes #n` si issue, le `D-xx`, ce qui change et pourquoi, captures si UI.
- Détails complets : `CONTRIBUTING.md`.

## 5. Les 4 features retenues

1. **Performance** : démarrage instantané avec écran de chargement (pourcentage), jeu plus fluide, animations conservées, **mesures avant/après**.
2. **Bug reporting** : le bouton fonctionne, contact configurable, rapport avec captures, fichiers de jeu et logs ; prévoir comment tester la réception.
3. **Traduction** : bouton + liste des langues, une langue en plus, **aucun texte en dur** (ajouter une langue doit être trivial).
4. **Nouveau jeu : trivia** (D-43, Open Trivia DB) : 7ᵉ mini-jeu, intégré aux autres sans casser niveaux ni succès.

Les **thèmes** ne font plus partie des 4 features (remplacés par le trivia) : on garde les 4 thèmes d'origine, avec les
fichiers du thème Pokémon ; les thèmes fantasy et scifi ont été retirés (D-57).

Chaque feature suit la Scout Rule : code + tests + documentation + guide utilisateur.

## 6. Documenter chaque nouvel outil

Dès qu'un outil, une dépendance structurante ou un service est introduit (test, lint, CI, scanner, librairie…), dans la **même PR** :
- une section ou un fichier dans `docs/` : à quoi il sert, pourquoi lui, comment l'installer/lancer, comment lire son résultat, limites ;
- la commande ajoutée dans le `README.md` et dans ce fichier (§2) si elle est utile à tous ;
- un **ADR** si le choix est structurant (framework, couche de données, outil de CI…) ;
- une ligne dans `CHANGELOG.md`.

**Claude propose** la documentation pour tout gros sujet (nouvel outil, nouvelle couche d'architecture, feature, thème, jeu, i18n) :
plan du document + emplacement, présentés pour validation **avant** de l'écrire (règle §1).

Documentation déjà en place : `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/DEBT.md`, `docs/CI.md`,
`docs/RUNBOOK.md`, `docs/SONARQUBE.md`, `docs/MICROPHONE_FEATURE.md`, `docs/adr/`.
Sécurité (D-26, ADR 0017) : `docs/SECURITE.md` (CSP ajoutée au build par `scripts/cspPlugin.js`, règles Electron dans
`electron/security.js`) ; un nouveau domaine appelé par le jeu s'ajoute à `CONNECT_ORIGINS`, sinon `csp.spec.js` échoue.
Guide « ajouter un jeu » : `docs/AJOUTER_UN_JEU.md`. Guide « ajouter une langue » : `docs/AJOUTER_UNE_LANGUE.md`.
Traduction (D-23, ADR 0011) : aucun texte affiché en dur, utiliser `useT()` et les fichiers de `src/i18n/locales/`.
Guide « ajouter un thème » : `docs/AJOUTER_UN_THEME.md` (fichiers dans `src/assets/themes/<thème>/`, ADR 0013).
Prévue : diagramme d'architecture, guide utilisateur complet.

## 7. Carte rapide du code

- `src/App.jsx` : composant principal (état, combat, audio, micro, rendu) — « god component », à découper (D-05).
- `src/components/skills/SkillCard.jsx` : les 6 mini-jeux dans un seul composant (D-06).
- `src/utils/` : `gameUtils.js` (mobs, maths, XP), `achievementUtils.js`, `soundManager.js` (état global), `mobDisplayUtils.js`.
- `src/utils/logger.js` : journal central (D-17, ADR 0007) : **pas de `console`**, utiliser `logger.warn(...)` etc. (règle ESLint `no-console`).
- `src/domain/` : règles du jeu en fonctions pures, sans React ni I/O (ADR 0004) : combat, compétences, mini-jeux, cartes, micro, Phantom (`phantom.js`, D-15)… L'état React est dans `src/hooks/`.
- `src/styles/` : CSS global hors Tailwind (D-11), importé dans l'ordre par `components/ui/GlobalStyles.jsx` ; voir `src/styles/README.md`.
- `src/constants/` : données rangées par domaine (D-10) : `skills.js` (`SKILL_DATA`), `themes.js` (thèmes, badges), `mobs.js`, `words.js`, `difficulty.js`, `baseAssets.js`, `achievements.js`. `gameData.js` ne fait que réexporter (ajouter une donnée dans le fichier de son domaine, puis la réexporter).
- `electron/main.js` : fenêtre native. `.github/workflows/` : `ci.yml`, `build-exe.yml`.
- État du projet et plan d'attaque : `docs/DEBT.md` (source de vérité).
