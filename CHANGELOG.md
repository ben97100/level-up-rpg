# Changelog

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).
Le projet n'a pas encore de numéro de version (`0.0.0`) ; les entrées sont regroupées par état du dépôt.

## Non publié

Différences avec la version reçue (import initial `6e046d4`), par ordre chronologique.

### Ajouté

- **Tests unitaires** avec Vitest, Testing Library, jsdom et couverture V8 ; scripts `npm test` et `npm run test:coverage` ; seuil de couverture en CI.
- **Tests de caractérisation** de `gameUtils.js` et `achievementUtils.js`, qui figent le comportement actuel, y compris deux défauts connus (D-27, D-28).
- **Prettier** : configuration, scripts `format` et `format:check`, code reformaté.
- **CI** (`.github/workflows/ci.yml`) : secrets (gitleaks), audit prod, lint, format, tests avec couverture, build Vite, packaging Electron Linux, build de l'exe Windows portable (sur chaque PR et push).
- **Release automatique** (`.github/workflows/build-exe.yml`) : sur chaque push sur `main`, lint et tests, puis exe Windows et SHA-256 publiés dans une release GitHub.
- **Documentation** : `docs/DEBT.md` (registre de dette, carte du code, baseline), `docs/CI.md`, `README.md` complet, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/RUNBOOK.md`, `docs/adr/`.
- Carte CodeCharta avec métriques et rapport jscpd dans `docs/metrics/` (D-21), commandes pour les regénérer dans `docs/metrics/README.md`. L'ancien fichier de la racine, sans métriques, est supprimé.
- **Couche de stockage** (D-07) : `src/utils/storage.js` (adaptateur `localStorage` et version mémoire pour les tests) et `src/utils/saveRepository.js` (seul module qui connaît les clés et le format de sauvegarde). Règle ESLint qui interdit `localStorage` ailleurs. Tests de caractérisation du chargement/sauvegarde (`App.storage.test.jsx`). Format documenté dans `docs/SAVE_FORMAT.md`. Clés et format inchangés : les sauvegardes existantes restent compatibles.
- **Migration explicite de la sauvegarde legacy** (D-07) : au démarrage, `heroSkills_v23` est copiée vers `heroSkills_v23_p1`, relue, puis supprimée. Rien n'est supprimé en cas de doute (sauvegarde illisible, écriture refusée). Voir `docs/SAVE_FORMAT.md` §4.
- **Horloge injectable** (D-13) : `src/utils/clock.js`. Le Phantom et la date de connexion reçoivent l'horloge en paramètre, ce qui les rend testables. Aucun changement pour le joueur. Voir ADR 0003.
- **Hasard injectable** (D-12) : `src/utils/rng.js`. Les mobs, mots, calculs et le Phantom reçoivent le hasard en paramètre, ce qui les rend testables. Aucun changement pour le joueur. Voir ADR 0003.
- **Couche domaine** (D-05, étape 1) : la création et la réparation des compétences sortent d'`App.jsx` vers `src/domain/skills.js`. Aucun changement pour le joueur. Voir ADR 0004.
- **Règles du combat** (D-05, étape 2) : dégâts, XP, niveaux, badges et mort sortent d'`App.jsx` vers `src/domain/combat.js`. Aucun changement pour le joueur.
- **Résumé des profils** (D-05, étape 3) : le calcul du niveau total affiché dans le choix des profils sort d'`App.jsx` vers `src/domain/skills.js`. Aucun changement pour le joueur.
- **Carrousel de cartes** (D-05, étape 4) : le glisser, le clic sur une carte et les flèches sortent d'`App.jsx` vers le hook `src/hooks/useCarousel.js` et `src/domain/carousel.js`. Aucun changement pour le joueur.
- **État du jeu** (D-05, étape 5) : les compétences, le thème, les stats, les cosmétiques et leur sauvegarde automatique sortent d'`App.jsx` vers le hook `src/hooks/useGameState.js`. Aucun changement pour le joueur ; format de sauvegarde inchangé.
- **Profils** (D-05, étape 6) : le profil en cours, les noms, le statut parent et la réinitialisation sortent d'`App.jsx` vers le hook `src/hooks/useProfiles.js`. Aucun changement pour le joueur ; format de sauvegarde inchangé.
- **Combat en cours** (D-05, étape 7) : le démarrage et la fin d'un combat et la création des questions sortent d'`App.jsx` vers le hook `src/hooks/useBattle.js` et `src/domain/challenges.js`. Aucun changement pour le joueur.
- **Coups** (D-05, étape 8) : les cœurs, les chiffres de dégâts, le soin du boss, la mort et les écrans « YOU DIED » / « LEVEL RESTORED! » sortent d'`App.jsx` vers le hook `src/hooks/useHits.js`. Aucun changement pour le joueur.
- **Micro** (D-09, D-05 étape 9) : la reconnaissance vocale sort d'`App.jsx` vers le hook `src/hooks/useVoice.js` et `src/domain/voice.js` ; le micro est injecté, donc testable. Aucun changement pour le joueur. Voir `docs/MICROPHONE_FEATURE.md`.
- **Petits hooks** (D-05, étape 10) : volumes, plein écran, fermeture automatique du coffre et du toast, choix du toast d'achievement, connexion du jour et récompenses du Phantom sortent d'`App.jsx` vers 6 hooks (`src/hooks/`). Aucun changement pour le joueur.
- **Écran principal découpé en composants** (D-05, étape 11) : le JSX d'`App.jsx` est découpé en composants dans `src/components/app/` ; `App.jsx` passe à 239 lignes. **D-05 résolu** (issue #13). Aucun changement pour le joueur.
- **Audio injectable** (D-14, étape 1) : `src/utils/audioPlayer.js` est le seul module qui crée des sons ; `soundManager.js` n'a plus d'état global et se teste sans vrai son. Aucun changement pour le joueur. Voir ADR 0005.
- **Audio injectable dans `SkillCard`** (D-14, étape 2) : les sons de Memory, Simon et des mauvaises réponses passent par le lecteur ; plus aucun `new Audio` hors de `audioPlayer.js`. **D-14 résolu** (issue #12). Aucun changement pour le joueur.
- **Memory extrait de `SkillCard`** (D-06, étape 1) : règles dans `src/domain/memory.js`, état dans `src/hooks/useMemoryGame.js`, grille dans `src/components/skills/games/MemoryGame.jsx`. Aucun changement pour le joueur.
- **Simon extrait de `SkillCard`** (D-06, étape 2) : règles dans `src/domain/simon.js`, état dans `src/hooks/useSimonGame.js`, affichage dans `src/components/skills/games/SimonGame.jsx` ; plus aucun `Math.random` en dur dans le jeu. Aucun changement pour le joueur.
- **Effets visuels de `SkillCard` sans `setState` dans un effet** (D-06) : champ de réponse vidé, recul du mob et case du mot qui tremble passent par `src/hooks/useCardFeedback.js`. Aucun changement pour le joueur.
- **Maths et Écriture extraits de `SkillCard`** (D-06, étape 3) : règles dans `src/domain/answers.js`, champ de réponse dans `src/hooks/useAnswerInput.js`, affichage dans `MathGame.jsx` et `WritingGame.jsx`. Aucun changement pour le joueur.
- **Lecture et Nettoyage extraits de `SkillCard`** (D-06, étape 4) : case de la question, bouton micro, bouton « Complete! » et vérification parentale ont leurs propres fichiers ; les 6 mini-jeux ont chacun leur composant. Aucun changement pour le joueur.
- **Carte de compétence découpée en morceaux** (D-06, étape 5) : apparence dans `src/domain/cardAppearance.js`, morceaux de la carte dans `src/components/skills/card/` ; `SkillCard.jsx` passe à 295 lignes. Aucun changement pour le joueur.
- **Registre de jeux** (D-06, étape 6) : règles de chaque mini-jeu dans `src/domain/games.js`, composants dans `src/components/skills/games/registry.js` ; le code ne teste plus le nom du jeu ; `SkillCard.jsx` passe à 122 lignes. Aucun changement pour le joueur. Voir ADR 0006.
- **Guide « ajouter un jeu »** (D-06, étape 7) : `docs/AJOUTER_UN_JEU.md`, pas à pas. **D-06 résolu** (issue #14).
- **Journal central** (D-17) : `src/utils/logger.js` est le seul module qui écrit dans la console ; il garde aussi les 200 derniers messages (`getRecentLogs()`), pour le futur bug report. Règle ESLint `no-console` ailleurs. Mêmes messages qu'avant, aucun changement pour le joueur. Voir ADR 0007.
- **Mesure du démarrage** (D-24) : `npm run perf:startup` charge le build dans Chrome (en ligne, 10 Mbit/s, hors ligne) et affiche la médiane de plusieurs essais. Voir `docs/PERFORMANCE.md`.
- **Choix de la langue** (D-23, PR 1, ADR 0011) : section **Language** dans les Réglages, avec l'anglais (par défaut) et le **français**. Le choix est immédiat et gardé pour les prochains lancements. Pour l'instant, les Réglages et l'écran de chargement sont traduits ; les autres écrans suivront. Ajouter une langue : `docs/AJOUTER_UNE_LANGUE.md`.
- **Tous les écrans traduits** (D-23, PR 2) : menus, panneaux, fenêtres, messages, carte de combat et mini-jeux s'affichent en français quand la langue est choisie. Pour effacer un profil en français, on tape `EFFACER`. Une règle de vérification (`local/no-hardcoded-text`, `npm run lint`) refuse désormais tout nouveau texte écrit en dur dans un composant.
- **Succès, compétences, badges et bordures traduits** (D-23, PR 3) : en français, les noms et descriptions des succès, les rangs et badges (Bois, Pierre, Or…), les compétences (« Lancer ! », quêtes), les bordures et les monstres avec aura (« Zombie gelé ») sont traduits. Les noms des thèmes, monstres et boss restent tels quels. Ajouter un succès sans le traduire fait échouer les tests.
- **Mots et micro en français** (D-23, PR 4) : en français, les mots à lire et à épeler sont des mots français (mêmes images pour l'écriture), le micro écoute en français, et une réponse est acceptée avec ou sans les accents. La question du Nettoyage et les messages du micro sont traduits. **La traduction est complète** (D-23 résolu).
- **Signaler un bug** (D-22, ADR 0012) : le bouton rouge en bas à droite ouvre un vrai rapport : description, capture d'écran du jeu, sauvegarde (prénoms masqués) et journal technique, au choix. Envoi automatique si une adresse de réception est configurée (`VITE_BUG_REPORT_URL`), sinon fichier téléchargé et e-mail prérempli vers le contact (`VITE_BUG_REPORT_EMAIL`). Nouvelle dépendance : `html-to-image`.
- **Serveur de test des rapports de bug** (D-22) : `npm run bug:server` reçoit et enregistre les rapports, pour vérifier la réception. Voir `docs/BUG_REPORTING.md`.
- **Fichiers propres à chaque thème** (D-39, PR 1, ADR 0013) : un thème peut avoir ses propres images de monstres, noms de monstres, fond, logo, dos des cartes, sons et musiques, simplement déposés dans `src/assets/themes/<thème>/` ; ce qui manque reste celui d'origine. `npm run themes:check` liste les fichiers fournis, manquants ou de mauvaise taille. Guide : `docs/AJOUTER_UN_THEME.md`.
- **Deux nouveaux thèmes** (D-39, PR 2) : **Fantasy Realm** (chevaliers et château) et **Space Odyssey** (exploration spatiale), chacun avec son fond et ses 6 compétences nommées en anglais et en français. Logo, dos des cartes, monstres et sons : ceux du thème par défaut, en attendant les fichiers de l'équipe (`docs/AJOUTER_UN_THEME.md` §7 explique comment créer un thème).
- **Barre de défilement de la liste des thèmes** (D-39, PR 2) : dans **Cosmétiques**, la liste des thèmes défile seule, avec une barre jaune visible (classe `.scrollbar-visible`).

### Modifié

- ESLint : les règles de complexité (10) et de longueur de fonction (60 lignes) s'appliquent de nouveau à tout le projet (elles avaient été limitées à `storage.js` par erreur lors d'un merge). Ce sont des avertissements : la CI n'est pas bloquée.
- Node.js passé de 20 à 22 en CI (Vitest 5 et jsdom 31 exigent Node ≥ 22.12).
- Nom du projet harmonisé : `package.json` et `package-lock.json` passent de `eliott-rpg-game` à `level-up-rpg`, titre de la page `Level Up RPG`. L'identifiant d'application Electron `com.leveluprpg.game` est inchangé.
- `.gitignore` : ajout de `.env` et correction du motif `.DS_Store`.
- Seuils de couverture remontés à 48 % des lignes (47 % instructions, 42 % fonctions, 43 % branches) après D-07.
- **Noms neutres** (D-20) : le thème « Minecraft » s'affiche Blockcraft ; Enchanting Table / Enchant! deviennent Rune Table / Cast!, Redstone devient Spark Circuit, le palier Netherite devient Black Titanium, les bordures Lava / Nether Portal deviennent Magma / Abyss Portal, et les mots REDSTONE / NETHERITE du jeu d'écriture deviennent CIRCUITS / ALUMINIUM. Les sauvegardes, la clé de thème `minecraft` et les fichiers d'images ne changent pas. Voir ADR 0008. Mobs et boss non renommés (D-30).
- **Noms des thèmes neutres et traduits** (D-39, PR 2) : K-Pop Demon Hunters devient **Star Hunters** (« Chasseuses d'étoiles »), Pokemon **Creature Quest** (« Quête des créatures »), Spy **Secret Agent** (« Agent secret ») ; les noms des thèmes passent par la traduction (clés `themes.<thème>.name`). Identifiants (`kpop`, `pokemon`…) et sauvegardes inchangés (ADR 0008). Le nom n'est plus écrit qu'une fois (`THEME_CONFIG`).
- **Vite 8 officiel** (D-25) : `rolldown-vite@7.2.5` (préversion expérimentale imposée par `overrides`) est remplacé par `vite@^8.4.0`, qui utilise Rolldown en standard ; `@vitejs/plugin-react` passe en 5.2.0. Bundle JS 109,12 → 108,83 kB gzip, CSS 10,94 → 9,85 kB gzip. Aucun changement voulu pour le joueur. Voir ADR 0009.
- **Données du jeu rangées par domaine** (D-10, issue #19) : `src/constants/gameData.jsx` (724 lignes) est découpé en `baseAssets.js`, `mobs.js`, `difficulty.js`, `themes.js`, `words.js` et `skills.js`. `gameData.js` réexporte tout : les imports existants restent valables. Pour ajouter une donnée, l'écrire dans le fichier de son domaine. Aucun changement pour le joueur.
- **Règles du Phantom dans le domaine** (D-15, issue #18) : le délai avant la prochaine apparition, le côté de départ et la lecture de l'heure sauvegardée sortent de `PhantomEvent.jsx` vers `src/domain/phantom.js`, testé à 100 %. Aucun changement pour le joueur.
- **CSS global dans des fichiers `.css`** (D-11, issue #20) : les ~1 200 lignes de CSS écrites dans une chaîne de `GlobalStyles.jsx` sont rangées dans `src/styles/` (5 fichiers, guide dans `src/styles/README.md`). Le navigateur les charge avec le CSS au lieu de les recevoir dans le JavaScript (JS 108,58 → 101,73 kB gzip). Apparence vérifiée identique pixel à pixel (`docs/captures/D-11/`).
- **Règles CSS en double retirées** (D-32) : `body` et `.scrollbar-hide` ne sont plus écrits que dans `src/styles/base.css` (les copies de `src/index.css`, sans effet, sont supprimées). Aucun changement visible : styles calculés identiques.
- **Démarrage plus rapide, police disponible hors ligne** (D-24, PR 1) : la police pixel VT323 est fournie par le jeu au lieu d'être téléchargée depuis Google Fonts. L'écran principal s'affiche en ~55 ms au lieu de 260 à 750 ms (build de production), et le jeu garde sa police sans Internet (avant, le texte s'affichait dans une police ordinaire et débordait des cartes).
- **Écran de chargement avec pourcentage** (D-24, PR 2, ADR 0010) : un écran « LOADING... » s'affiche dès l'ouverture, puis une barre et un pourcentage pendant que les images de l'écran principal se chargent ; le jeu apparaît ensuite complet. Il ne reste jamais bloqué : une image manquante est passée, et le jeu s'affiche au plus tard 10 s après le lancement.

### Corrigé

- **Images et sons qui ne changeaient pas avec le thème** (D-39, PR 1) : les images de monstres d'un thème passaient après celles par défaut, et aucun son ne dépendait du thème ; c'est corrigé (les fichiers des thèmes restent à fournir).
- **Images manquantes des thèmes** (D-39, PR 2) : les dos de cartes du Memory des thèmes Star Hunters, Creature Quest et Secret Agent, et le logo de Secret Agent, pointaient vers des fichiers inexistants (une boîte « 📦 » s'affichait) ; ils utilisent maintenant ceux du thème par défaut.
- **Tests instables** (D-38) : certains tests du jeu complet dépassaient le délai de 5 s sous charge et échouaient au hasard ; délai porté à 15 s.
- **Sauvegarde corrompue** (D-08, issue #6) : le jeu démarre même si les noms des profils, le statut parent ou le profil en cours sont abîmés dans le navigateur ; il repart avec les valeurs par défaut et écrit un avertissement qui cite la clé. Avant : écran blanc. Clés et format de sauvegarde inchangés.
- **Erreurs audio tracées** (D-16, PR 1) : quand un son ne peut pas être joué (fichier introuvable…), une erreur `[audio]` avec le chemin du son est écrite dans la console, au lieu d'être ignorée. Un son bloqué avant le premier clic donne seulement une trace discrète. Aucun changement pour le joueur. Voir ADR 0005.
- **Sons qui ne se jouaient pas** (D-16, PR 2) : les clics, les sons de combat, les cris des mobs et les sons de Memory s'entendent de nouveau (les fichiers étaient rangés dans un dossier en double). Memory utilise les sons de coup et d'échec. Le cri entendu est celui du mob affiché (avant : un autre mob, jamais affiché). Encore muets : 11 cris de mobs dont le fichier manque (voir `docs/DEBT.md`, D-16).
- **Progression abîmée gardée** (D-17, PR 1) : si la progression d'un profil est illisible, le jeu repart toujours au niveau 1, mais l'ancienne valeur est copiée dans `heroSkills_v23_p{id}_corrupt` au lieu d'être perdue. On peut la récupérer à la main (`docs/RUNBOOK.md`). Nouvelle clé ajoutée, aucune clé existante ne change.
- **Phantom trop pressé** (D-33) : si l'heure de sa dernière apparition est abîmée dans le navigateur, le Phantom n'apparaît plus tout de suite ; il attend de 0 à 5 minutes comme lors d'une première partie, et un avertissement `[phantom]` est écrit dans le journal. Clé et format de sauvegarde inchangés.
- **Succès « Jack of All Trades » sans compétence** (D-28) : sans aucune compétence, il apparaissait débloqué au palier maximum ; il est maintenant à 0. Aucun changement en jeu normal (les 6 compétences sont toujours présentes).
- **Soustraction à réponse négative** (D-27) : aux difficultés 3 à 5, le jeu pouvait poser `0 - 1 = ?` (réponse -1) ; il pose désormais `0 - 0 = ?`. Les autres soustractions ne changent pas.
- **Flèches du carrousel pendant un combat** (D-29) : elles faisaient encore tourner les cartes, et la carte en combat quittait le centre ; elles sont maintenant bloquées pendant le combat, comme glisser et cliquer une carte.
- **Vulnérabilités des dépendances** (D-25) : `npm audit fix` (sans `--force`) passe de 31 à 9 vulnérabilités, toutes dans les outils de développement (aucune en production). Plus d'avertissement `baseline-browser-mapping` au build. Les 9 restantes (Electron, electron-builder, ESLint) sont suivies en D-31.

### Supprimé

- **Code mort** (D-18) : `src/components/drawers/MenuDrawer_old.jsx`, une ancienne copie du panneau des achievements, jamais importée. Aucun changement pour le joueur.
- **Code mort** (D-19) : `src/constants/assets.js`, un fichier de chemins d'exemple (aucun fichier réel), jamais importé. Aucun changement pour le joueur.
- **Code mort** (D-10) : 3 exports de `gameData` jamais utilisés (`formatDisplayName`, `MOB_KEYS`, `WRITING_ITEMS_BY_LENGTH`). Aucun changement pour le joueur.

### Connu, non corrigé

Voir [`docs/DEBT.md`](docs/DEBT.md) pour la liste complète. Points notables : mobs et boss encore nommés d'après Minecraft (D-30) ; 9 vulnérabilités dans les outils de développement, dont Electron 39 (D-31) ; texte de progression de « Jack of All Trades » inutilisé et faux (D-34) ; deux textures de fond chargées depuis un site externe, absentes hors ligne (D-35) ; sons en WAV non compressé, 201 Mo (D-36) ; descriptions des difficultés jamais affichées (D-37).
