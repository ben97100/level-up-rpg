# Contribuer à Level Up RPG

Mise en route : voir le [README](README.md) (installation et lancement en moins de 5 minutes).

## Branches

**Une branche par issue GitHub.** Chaque issue ouverte a sa branche, nommée :

```
<prefixe>/issue-<numéro>-<description-courte>
```

- `<prefixe>` : obligatoire, décrit la nature du changement (liste ci-dessous).
- `<numéro>` : le numéro de l'issue GitHub.
- `<description-courte>` : 2 à 4 mots en minuscules, séparés par des tirets, sans accents.

Exemples : `feat/issue-12-couche-storage`, `refactor/issue-7-rng-injectable`, `chore/issue-3-eslint-prettier`.

| Préfixe | Quand l'utiliser |
|---------|------------------|
| `feat/` | Nouvelle fonctionnalité visible par le joueur ou l'équipe |
| `fix/` | Correction d'un bug |
| `refactor/` | Restructuration sans changement de comportement (ex. rendre une dépendance injectable) |
| `chore/` | Outillage, configuration, dépendances, nettoyage |
| `docs/` | Documentation uniquement |
| `test/` | Ajout ou amélioration de tests uniquement |
| `ci/` | Pipelines GitHub Actions, scripts de build et de release |

Pour le choix entre deux préfixes, prendre celui qui décrit l'**effet** du changement pour le joueur ou le développeur : si rien ne change pour l'utilisateur, ce n'est pas une `feat`.

- Pas de travail sans issue : ouvrir l'issue d'abord, puis créer la branche depuis `main` à jour.
- Une issue = une branche = une PR. Si une issue grossit, la découper en plusieurs issues plutôt que de réutiliser la branche.
- Ne jamais committer directement sur `main`.

## Commits

- Un commit = une intention. Préférer plusieurs petits commits à un gros.
- Message au format `type: résumé à l'impératif` (ex. `test: characterize gameUtils`). Les `type` sont les mêmes que les préfixes de branche (`feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `ci`).
- Le `type` du commit peut différer du préfixe de la branche si un commit ne correspond pas à l'intention globale de la branche.

## Dette technique

- Toute PR de refactoring cite l'identifiant de dette traité (`D-xx`) dans sa description.
- Elle met à jour [`docs/DEBT.md`](docs/DEBT.md) : statut de la dette et ligne dans le journal.
- Une nouvelle dette découverte ou introduite est ajoutée dans `DEBT.md` avec un identifiant jamais réutilisé.
- Tout seuil abaissé (couverture, complexité) ou contournement de gate est déclaré dans `DEBT.md`.

## Architecture

Une décision d'architecture (outil, couche, format de données) donne lieu à un ADR dans [`docs/adr/`](docs/adr/README.md), numéroté à la suite.

## Avant d'ouvrir une PR

Exécuter localement, dans cet ordre :

```bash
npm ci
npm run lint
npm run format:check      # si échec : npm run format
npm run test:coverage
npm run build
npm run test:e2e          # parcours dans Chromium (une fois par machine : npx playwright install chromium)
```

Les mêmes étapes tournent en CI sur chaque PR (`test:e2e` dans le job `e2e`, voir `docs/E2E.md`). La CI doit être verte avant tout merge.

## Règles de qualité

- **Scout rule** : laisser le code plus propre qu'on ne l'a trouvé (tests, documentation, nommage).
- Toute ligne ajoutée est testée ; objectif : au moins 80 % des lignes modifiées couvertes.
- Pas de secret dans le dépôt : `.env` est ignoré ; la CI lance `gitleaks`.
- Pas de `console.log` : utiliser le journal `logger` (`src/services/logger.js`, ADR 0007). ESLint refuse `console` ailleurs.
- Mettre à jour le [`CHANGELOG.md`](CHANGELOG.md) pour tout changement visible par l'utilisateur ou par l'équipe.

## Pull request

- Titre clair au même format que les commits (`type: résumé`), et le nom de la branche suit la règle ci-dessus.
- Description : `Closes #<numéro>` pour relier l'issue, ce qui change, pourquoi, identifiant `D-xx` s'il y en a un, captures d'écran pour un changement d'interface.
- Une PR = une intention. Les PR de plus de quelques centaines de lignes sont découpées si possible.

## Incident

Si le jeu ou la CI casse après un merge, suivre le [runbook](docs/RUNBOOK.md) avant de pousser un correctif à chaud.
