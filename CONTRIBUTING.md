# Contribuer à Level Up RPG

Mise en route : voir le [README](README.md) (installation et lancement en moins de 5 minutes).

## Branches

**Une branche par issue GitHub.** Chaque issue ouverte a sa branche, nommée :

```
issue-<numéro>-<description-courte>
```

Exemples : `issue-12-couche-storage`, `issue-7-tests-random`.

- Pas de travail sans issue : ouvrir l'issue d'abord, puis créer la branche depuis `main` à jour.
- Une issue = une branche = une PR. Si une issue grossit, la découper en plusieurs issues plutôt que de réutiliser la branche.
- Ne jamais committer directement sur `main`.

## Commits

- Un commit = une intention. Préférer plusieurs petits commits à un gros.
- Message au format `type: résumé à l'impératif` (ex. `test: characterize gameUtils`). Le préfixe `type` décrit la nature du commit ; il n'est plus lié au nom de la branche.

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
```

Les mêmes étapes tournent en CI sur chaque PR. La CI doit être verte avant tout merge.

## Règles de qualité

- **Scout rule** : laisser le code plus propre qu'on ne l'a trouvé (tests, documentation, nommage).
- Toute ligne ajoutée est testée ; objectif : au moins 80 % des lignes modifiées couvertes.
- Pas de secret dans le dépôt : `.env` est ignoré ; la CI lance `gitleaks`.
- Mettre à jour le [`CHANGELOG.md`](CHANGELOG.md) pour tout changement visible par l'utilisateur ou par l'équipe.

## Pull request

- Titre clair au même format que les commits.
- Description : `Closes #<numéro>` pour relier l'issue, ce qui change, pourquoi, identifiant `D-xx` s'il y en a un, captures d'écran pour un changement d'interface.
- Une PR = une intention. Les PR de plus de quelques centaines de lignes sont découpées si possible.

## Incident

Si le jeu ou la CI casse après un merge, suivre le [runbook](docs/RUNBOOK.md) avant de pousser un correctif à chaud.
