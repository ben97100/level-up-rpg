# CI / CD — Level Up RPG

Dépôt : `ben97100/codewash-ci-mirror` (miroir du dépôt Epitech). Deux workflows dans `.github/workflows/` :

| Fichier | Nom | Déclencheurs | Rôle |
|---|---|---|---|
| `ci.yml` | **CI** | `push`, `pull_request`, lancement manuel | Contrôles qualité et build de vérification |
| `build-exe.yml` | **Build Windows EXE** | `push` sur `main`, lancement manuel | Build de l'exe portable et publication de la release |

## `ci.yml` — CI

| Job | Système | Rôle |
|---|---|---|
| `check` | Ubuntu, Node 22 | Secrets (gitleaks), audit des dépendances de production (`npm audit --omit=dev --audit-level=high`), lint, format, tests avec couverture (seuils dans `vite.config.js`), build Vite, packaging Electron Linux (dossier non compressé). |
| `windows-build` | Windows | Build de l'exe portable `release/LevelUpRPG-Portable.exe`, calcul du SHA-256, upload en artefact. |

Les deux jobs tournent indépendamment l'un de l'autre.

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

La protection de `main` exige les checks **`check`** et **`windows-build`** (de `ci.yml`).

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
