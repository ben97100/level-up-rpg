# Level Up RPG — projet CodeWash

Jeu éducatif de type RPG (lecture, maths, écriture, nettoyage, mémoire, patterns) pour enfants.
Application web **React 19 + Vite + Tailwind 4**, empaquetée en application de bureau Windows avec **Electron**.

> Projet scolaire Epitech « CodeWash » : reprise d'une base *vibe-codée*, à stabiliser et nettoyer.
> L'état de la dette est suivi dans [`docs/DEBT.md`](docs/DEBT.md).

![Aperçu](screenshots/image1.png)

## Prérequis

| Outil | Version | Remarque |
|---|---|---|
| Node.js | **20** (celle de la CI) | `node -v` |
| npm | fourni avec Node | |
| Navigateur Chromium (Chrome, Edge) | récent | requis pour le micro (Web Speech API) |
| Windows | — | uniquement pour générer le `.exe` ; le mode dev marche sous Linux/macOS |

## Installation et lancement

```bash
git clone <url-du-depot>
cd B-ING-300-RUN-3-1-codewash-3
npm ci                 # installe les dépendances exactes du lockfile
npm run dev            # serveur de dev → http://localhost:5173
```

Résultat attendu : le jeu s'affiche dans le navigateur ; les modifications du code sont rechargées à chaud.

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement Vite |
| `npm run build` | Build de production dans `dist/` |
| `npm run preview` | Sert le build de `dist/` |
| `npm run lint` | ESLint |
| `npm run electron:dev` | Build puis ouvre l'app dans Electron |
| `npm run electron:build` | Génère `release/LevelUpRPG-Portable.exe` (Windows) |

> ⚠️ Pas encore disponibles (voir [DEBT D-01, D-02, D-03](docs/DEBT.md)) : `npm test`, vérification du format, rapport de couverture et CI de qualité.
> Cette section sera complétée dès leur mise en place.

## Structure du projet

```
├── electron/main.cjs          Fenêtre Electron (charge dist/index.html)
├── public/assets/             Images, badges, thèmes, sons (bgm, ui, mob…)
├── src/
│   ├── main.jsx               Point d'entrée React
│   ├── App.jsx                Composant principal (état, combat, profils)
│   ├── components/
│   │   ├── skills/SkillCard   Les 6 mini-jeux
│   │   ├── drawers/           Menu, réglages, cosmétiques
│   │   ├── modals/            Reset, bug report (ébauche)
│   │   ├── profile/ ui/       Profil, composants graphiques
│   │   └── PhantomEvent.jsx   Événement aléatoire
│   ├── constants/             Données : mobs, thèmes, mots, achievements
│   └── utils/                 Logique : XP/dégâts, maths, sons, achievements
├── docs/
│   ├── DEBT.md                Registre de dette technique + carte du code
│   └── MICROPHONE_FEATURE.md  Fonctionnement de la reconnaissance vocale
└── .github/workflows/         build-exe.yml (build Windows)
```

Schéma des dépendances entre modules, emplacement de l'état et des I/O : [`docs/DEBT.md` §1](docs/DEBT.md#1-carte-du-code).

## Données et sauvegarde

Tout est stocké **localement** dans le `localStorage` du navigateur / d'Electron (3 profils) :
`heroSkills_v23_p{id}`, `heroProfileNames_v1`, `heroParentStatus_v1`, `currentProfile_v1`, etc.
Pas de serveur, pas de compte.

Pour réinitialiser : bouton *Reset* dans le jeu, ou dans la console du navigateur `localStorage.clear()` puis recharger.

## Dépannage

| Problème | Piste |
|---|---|
| Écran blanc au démarrage | Sauvegarde corrompue (cf. D-08) : `localStorage.clear()` dans la console, recharger. |
| Le micro ne répond pas | Utiliser Chrome/Edge, autoriser le micro ; Firefox/Safari ne supportent pas `webkitSpeechRecognition`. Voir [`docs/MICROPHONE_FEATURE.md`](docs/MICROPHONE_FEATURE.md). |
| Pas de son | Les navigateurs bloquent l'audio avant une première interaction : cliquer dans la page. |
| `npm ci` échoue | Vérifier Node 20 ; supprimer `node_modules` et relancer. |
| `electron:build` échoue hors Windows | La cible est un `.exe` Windows portable ; utiliser la CI ou une machine Windows. |

## Mesurer la qualité (CodeCharta)

Un fichier `*.cc.json.gz` (carte de la base de code, à ouvrir dans [CodeCharta](https://codecharta.com/)) est généré à la racine.
Il ne contient pour l'instant que l'arborescence : la procédure pour y ajouter les métriques et les mesures de référence
(complexité, taille, duplication) est décrite dans [`docs/DEBT.md` §2](docs/DEBT.md#2-baseline-des-métriques-avant-tout-refactoring).

## Contribuer

- Une branche par intention (`feat/…`, `fix/…`, `refactor/…`, `docs/…`), un commit = une intention.
- Toute PR de refactoring référence l'ID de dette traité (`D-xx`) et met à jour [`docs/DEBT.md`](docs/DEBT.md).
- *Scout rule* : laisser le code plus propre qu'on ne l'a trouvé (tests, doc, nommage).
- Objectif de qualité : toute ligne ajoutée est testée, ≥ 80 % des lignes modifiées couvertes ; la CI doit être verte avant tout merge.

## Documentation liée

- [`docs/DEBT.md`](docs/DEBT.md) — dette technique, métriques, plan d'attaque
- [`docs/MICROPHONE_FEATURE.md`](docs/MICROPHONE_FEATURE.md) — reconnaissance vocale
- À venir : `docs/adr/` (décisions d'architecture), runbook, `CHANGELOG.md`
