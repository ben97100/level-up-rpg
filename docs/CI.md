# CI / CD — CodeWash

Dépôt : `ben97100/codewash-ci-mirror` (miroir du dépôt Epitech). Workflows dans `.github/workflows/`.

## Workflows

| Fichier | Déclencheur | Rôle |
|---|---|---|
| `ci.yml` (**CI**) | PR, push hors `main`, appel par `build-exe.yml` | Secrets (gitleaks), audit prod, lint, format, tests + couverture (seuils), analyse SonarCloud (quality gate bloquant), build Vite, packaging Electron Linux. Job `windows-build` : exe Windows sur chaque PR. |
| `build-exe.yml` (**Build Windows EXE**) | push sur `main`, lancement manuel | Appelle `ci.yml`, puis construit l'exe portable, calcule son SHA-256 et publie la release. |
| `auto-pr.yml` (**Auto PR**) | fin d'un run **CI** réussi sur une branche poussée | Ouvre une PR vers `main` si la branche a des commits d'avance et qu'aucune PR n'est ouverte. |
| `sonar-issues.yml` (**Sonar issues to GitHub**) | lundi 6h UTC, après **Build Windows EXE**, lancement manuel | Crée une issue GitHub par issue Sonar (bugs, vulnérabilités), ferme celles résolues. |

## Check requis sur `main`

La protection de `main` exige le check **`ci / check`**. Les jobs `ci / windows-build` et `ci / check` restent à vérifier avant de les ajouter à la protection.

## Secrets

| Nom | Obligatoire | Usage |
|---|---|---|
| `SONAR_TOKEN` | oui | Analyse SonarCloud et lecture des issues (`ci.yml`, `sonar-issues.yml`). |
| `PR_TOKEN` | non | Fine-grained token (Contents + Pull requests, lecture/écriture). Permet à l'Auto PR de déclencher la CI de PR. Sans lui, la PR est créée avec `GITHUB_TOKEN` et ne déclenche pas `pull_request`. |

`GITHUB_TOKEN` est fourni automatiquement.

## Réglages du dépôt

- *Settings > Actions > General > Workflow permissions* : lecture par défaut.
- *Allow GitHub Actions to create and approve pull requests* : activé (requis par Auto PR).
- *Settings > Branches > main* : PR obligatoire, check `ci / check` requis, pas de force-push ni de suppression, règles applicables aux admins.

## Fichiers liés à Sonar

- `docs/sonar-duplicates.txt` : clés des issues Sonar déjà couvertes par une dette de `DEBT.md`. Les clés listées ne créent pas d'issue GitHub.

## Lancer une vérification en local

```bash
npm ci
npm run lint
npm run format:check
npm run test:coverage
npm run build
```

## Limites connues

- Les actions sont épinglées par SHA (sauf `softprops/action-gh-release` et les actions de `build-exe.yml` : vérifier les SHA à chaque mise à jour).
- L'exe n'est pas signé : SmartScreen peut avertir au premier lancement.
- Les vulnérabilités de dépendances de dev ne bloquent pas la CI (seul `--omit=dev` est audité).
