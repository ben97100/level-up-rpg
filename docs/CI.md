# CI / CD — Level Up RPG

## Où tourne la CI : le dépôt miroir

La CI de référence tourne sur **`ben97100/codewash-ci-mirror`**, un miroir privé du dépôt Epitech
(`EpitechBachelorPromo2028/B-ING-300-RUN-3-1-codewash-3`). Décision et conséquences :
[ADR 0015](adr/0015-ci-sur-depot-miroir.md).

**Sur le dépôt Epitech** (état vérifié le 2026-12-01) :

| Période | Ce qu'on voit | Cause |
|---|---|---|
| jusqu'au 2026-11-30 | chaque job échoue en 2 à 6 s : *« The job was not started because recent account payments have failed… »* | facturation de l'organisation (D-49) |
| depuis le 2026-12-01 | les jobs démarrent : `e2e` et `windows-build` passent, `Build Windows EXE` publie la release sur `main` ; **`check` reste rouge** en 15 s | l'action `gitleaks/gitleaks-action` exige une licence (`GITLEAKS_LICENSE`) sur un dépôt d'**organisation** : *« missing gitleaks license »* |

`check` s'arrête donc à sa première étape (secrets) : l'audit, le lint, le format, les tests et le build de ce job ne
tournent **pas** côté Epitech. Ce rouge ne vient pas du code. Sur le miroir (compte personnel), la même action ne
demande pas de licence : `check` y tourne en entier. Le miroir reste donc la preuve de CI verte.

**Preuve de CI verte sur l'état livré** : PR [#76 du miroir](https://github.com/ben97100/codewash-ci-mirror/pull/76)
(2026-12-01, `main` Epitech `c0b9f19`, après la PR #122), run
[46599662549](https://github.com/ben97100/codewash-ci-mirror/actions/runs/46599662549) sur le `main` du miroir : `check`, `windows-build` et `e2e` verts, 137 fichiers de tests,
**1600 verts**, 0 `it.fails`, couverture 100 % (lignes, branches, fonctions, instructions), 7 tests e2e.
Contenu identique au `main` Epitech (`git diff origin/main mirror/main` vide).
Preuve précédente : PR #61 du miroir (2026-11-29, `d530d6c`, run 46248531533, 1478 verts + 11 `it.fails`).

### Faire tester une branche

Avant de fusionner une PR côté Epitech, pousser la même branche sur le miroir et attendre `check` et `windows-build` :

```bash
git remote add mirror https://github.com/ben97100/codewash-ci-mirror.git   # une seule fois
git push mirror <ma-branche>
```

### Synchroniser le miroir

À faire après chaque fusion sur le `main` Epitech (le `main` du miroir est protégé : PR obligatoire, pas de force-push).
Aucune branche ni commit local n'est nécessaire :

```bash
git fetch origin && git fetch mirror
git diff --stat origin/main...mirror/main          # attendu : rien (le miroir n'a pas de contenu propre)
git push mirror refs/remotes/origin/main:refs/heads/sync/main-depuis-epitech
gh pr create -R ben97100/codewash-ci-mirror --base main --head sync/main-depuis-epitech \
  --title "chore: synchronise le miroir avec le dépôt Epitech"
```

Attendre `check` et `windows-build` verts, fusionner en **« Create a merge commit »**, puis vérifier :
`git fetch mirror && git diff --stat origin/main mirror/main` doit être vide. Les PR automatiques ou anciennes dont les
commits sont alors dans `main` passent seules à « fusionnée ». Ne jamais pousser un `main` local sur le miroir.

## Les workflows

Deux workflows dans `.github/workflows/` :

| Fichier | Nom | Déclencheurs | Rôle |
| --- | --- | --- | --- |
| `ci.yml` | **CI** | `push`, `pull_request`, lancement manuel | Contrôles qualité et build de vérification |
| `build-exe.yml` | **Build Windows EXE** | `push` sur `main`, lancement manuel | Build de l'exe portable et publication de la release |

## `ci.yml` — CI

| Job | Système | Rôle |
| --- | --- | --- |
| `check` | Ubuntu, Node 22 | Secrets (gitleaks), audit des dépendances de production (`npm audit --omit=dev --audit-level=high`), lint, format, tests avec couverture (seuils dans `vite.config.js`), build Vite, packaging Electron Linux (dossier non compressé). |
| `windows-build` | Windows | Build de l'exe portable `release/LevelUpRPG-Portable.exe`, calcul du SHA-256, upload en artefact. |
| `e2e` | Ubuntu, Node 22 | Tests e2e Playwright dans Chromium sur un build de production (`npm run test:e2e`, D-53, ADR 0016) ; en cas d'échec, artefact `playwright-report` (rapport et traces). Voir [`E2E.md`](E2E.md). |

Les trois jobs tournent indépendamment l'un de l'autre. `check` et `windows-build` sont requis pour fusionner ; `e2e` ne l'est
pas encore : le rendre requis (*Settings > Branches > main*, ajouter `e2e` aux checks requis) quand il est resté vert et
stable sur quelques PR.

## `build-exe.yml` — Build Windows EXE

Un seul job, `build`, sur Windows :

1. `npm ci`, puis lint et tests avec couverture : la release ne part pas si ces contrôles échouent.
2. Build Vite et packaging Electron (`npm run electron:build`).
3. Calcul du SHA-256 de l'exe.
4. Upload de l'exe et de son `.sha256` en artefact.
5. Sur un push sur `main` uniquement : création de la release `build-<run_id>` avec l'exe et son `.sha256`.

Un seul run de release à la fois (`concurrency: release-main`, sans annulation).

Ce workflow n'appelle pas `ci.yml` : il rejoue lint et tests lui-même. Un workflow appelé en réutilisable demandait des permissions et des secrets transmis explicitement, ce qui avait provoqué des échecs au démarrage (voir l'historique git, commits `6580f5e` et `b3bf797`).

## Check requis sur `main`

Sur le **miroir**, la protection de `main` exige les checks **`check`** et **`windows-build`** (de `ci.yml`), vérifiée
le 2026-11-29 par l'API GitHub (`required_status_checks`, 0 approbation requise, force-push interdit). Sur le dépôt
Epitech, la protection n'est pas lisible par l'équipe (pas administratrice) : D-49.

## Analyse statique

- **Dans `check`** : ESLint (complexité, longueur, règles maison), gitleaks (secrets), `npm audit` (production).
- **SonarQube Cloud** : analyse automatique de chaque PR et de `main` sur le miroir, configurée par `.sonarcloud.properties`
  (D-51). Elle n'est **pas** un check requis. Voir [`SONARQUBE.md`](SONARQUBE.md).

## Seuils de couverture

Dans `vite.config.js` : **100 %** des lignes, instructions, fonctions et branches (D-60 ; avant : 97 / 97 / 96 / 94,
D-50). Le code des tests compte aussi (`src/tests/e2e/helpers.js`). Une ligne nouvelle non testée rend donc `check`
rouge : chaque PR doit apporter les tests de ce qu'elle ajoute. Baisser un seuil est une dette à écrire dans `DEBT.md`
(date et raison).

## Secrets

Aucun secret n'est requis. `GITHUB_TOKEN` est fourni automatiquement par GitHub.

## Réglages du dépôt

- *Settings > Branches > main* : PR obligatoire, checks `check` et `windows-build` requis (branche à jour), pas de force-push ni de suppression.
- *Settings > Actions > General > Workflow permissions* : lecture par défaut ; le job `build` de `build-exe.yml` demande `contents: write` explicitement.

## Lancer les mêmes contrôles en local

```bash
npm ci
npm run lint
npm run format:check
npm run test:coverage
npm run build
```

## Limites connues

- Les actions sont épinglées par SHA : vérifier les SHA à chaque mise à jour.
- L'exe n'est pas signé : SmartScreen peut avertir au premier lancement.
- Les vulnérabilités des dépendances de développement ne bloquent pas la CI (seul `--omit=dev` est audité).
- `build-exe.yml` ne dépend pas de `ci.yml` : un push sur `main` qui casse `check` peut quand même publier une release si lint et tests passent dans `build-exe.yml`. La protection de `main` (PR obligatoire, checks requis) reste le filet principal.
- Les anciens workflows `auto-pr.yml` et `sonar-issues.yml` ont été supprimés et ne sont plus sur `main`.
- La CI complète ne tourne que sur le miroir (ADR 0015) : une branche qu'on oublie d'y pousser est fusionnée sans que
  `check` ait tourné. Le miroir doit aussi être resynchronisé à la main après chaque fusion.
- Côté Epitech, `check` est rouge tant que l'action gitleaks n'a pas de licence (dépôt d'organisation). Pistes, non
  faites : demander une licence gratuite sur gitleaks.io et l'ajouter en secret `GITLEAKS_LICENSE` (il faut être
  administrateur du dépôt), ou lancer gitleaks en ligne de commande au lieu de l'action (pas de licence).
- **Quota de stockage du miroir** : les derniers runs du miroir (2026-11-29) ont échoué sur *« Artifact storage quota
  has been hit »* (261 artefacts, 9,2 Go de cache le 2026-12-01) ; `check` et `windows-build` ne peuvent alors plus
  déposer leurs fichiers. Ce n'est pas le code. Supprimer les anciens artefacts :
  `gh api --paginate "repos/ben97100/codewash-ci-mirror/actions/artifacts?per_page=100" -q '.artifacts[].id' | xargs -I{} gh api -X DELETE "repos/ben97100/codewash-ci-mirror/actions/artifacts/{}"`
  (GitHub recalcule le quota toutes les 6 à 12 h).
