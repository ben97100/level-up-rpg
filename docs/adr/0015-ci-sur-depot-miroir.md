# 0015 — La CI tourne sur un dépôt miroir, synchronisé par PR

- Statut : Accepté
- Date : 2026-11-29

## Contexte

Le sujet exige une CI sur chaque PR (build, tests, lint, format, couverture), des quality gates qui bloquent la fusion
et une analyse statique dans le pipeline (D-02).

Le dépôt de l'équipe appartient à l'organisation Epitech (`EpitechBachelorPromo2028/B-ING-300-RUN-3-1-codewash-3`). Sur
ce dépôt, **GitHub Actions ne démarre aucun job** : chaque exécution échoue en 2 à 6 s avec le message *« The job was
not started because recent account payments have failed or your spending limit needs to be increased »*. C'est un
réglage de facturation de l'organisation : l'équipe n'en est pas administratrice et ne peut ni le corriger ni régler la
protection de `main` (D-49).

## Décision

La CI (`ci.yml`, `build-exe.yml`) et SonarQube Cloud tournent sur un **dépôt miroir privé**,
`ben97100/codewash-ci-mirror`, qui reçoit les mêmes branches. Le `main` du miroir est protégé (PR obligatoire, checks
`check` et `windows-build` requis, pas de force-push) et se **synchronise avec le `main` d'Epitech par une PR**,
fusionnée en « merge commit » quand les checks sont verts. Procédure : [`CI.md`](../CI.md#synchroniser-le-miroir).

## Conséquences

- Les workflows sont les mêmes fichiers dans les deux dépôts : rien à maintenir en double.
- Une CI verte se prouve par un lien vers le miroir. Run de référence sur l'état livré : PR #76 du miroir
  (2026-12-01, `main` Epitech `c0b9f19`), run 46599662549, `check`, `windows-build` et `e2e` verts, 1600 tests verts,
  couverture 100 % (avant : PR #61, 2026-11-29, 1478 tests verts + 11 `it.fails`).
- **Le miroir peut prendre du retard** : son `main` est resté au 17/11 pendant 278 commits, et 11 branches fusionnées
  côté Epitech (D-22, D-24, D-39, D-40, D-41, D-42, D-43, D-44, D-47) n'y ont jamais été testées avant leur fusion.
  Elles ont été testées en local (journal de `DEBT.md`), puis toutes ensemble par la PR de synchronisation.
- Pousser une branche sur le miroir est une étape manuelle de plus : sans elle, la PR Epitech est fusionnée sans CI.
- La protection du `main` d'Epitech reste hors de portée de l'équipe (D-49).

## Mise à jour du 2026-12-01

La décision tient, mais le constat de départ a changé :

- Depuis le 2026-12-01, GitHub Actions **démarre** sur le dépôt Epitech : `e2e` et `windows-build` passent, et
  `Build Windows EXE` publie la release sur `main` (build 71).
- `check` y reste rouge pour une autre raison : l'action `gitleaks/gitleaks-action` exige une licence
  (`GITLEAKS_LICENSE`) sur un dépôt d'organisation. Le job s'arrête à sa première étape ; l'audit, le lint, les tests
  et le build de `check` ne tournent donc que sur le miroir, qui reste la référence.
- Le miroir a sa propre limite : un quota de stockage des artefacts plein fait échouer `check` et `windows-build`
  (runs du 2026-11-29). Voir [`CI.md`](../CI.md#limites-connues).

## Alternatives écartées

- **Corriger la facturation de l'organisation Epitech** : hors de portée de l'équipe (pas d'accès administrateur).
- **CI locale seulement** (`npm run lint`, `test:coverage`, `build` avant chaque PR) : déjà faite, mais aucune preuve
  vérifiable par un tiers et aucun blocage de la fusion.
- **Un autre service de CI** (GitLab CI, CircleCI…) : nouvel outil et nouvelle configuration pour le même résultat ;
  GitHub Actions est déjà écrit et testé sur le miroir.
