# Architecture Decision Records

Chaque décision d'architecture notable a un fichier `NNNN-titre-court.md`, numéroté à la suite et jamais réécrit.
Pour changer une décision, écrire un nouvel ADR qui remplace l'ancien et mettre le statut de l'ancien à « Remplacé par NNNN ».

Statuts : `Proposé` · `Accepté` · `Remplacé par NNNN` · `Dépréciée`.

## Index

| N° | Titre | Statut |
|---|---|---|
| [0001](0001-vitest.md) | Vitest pour les tests unitaires | Accepté (rétroactif) |
| [0002](0002-persistance-localstorage.md) | Persistance dans `localStorage`, via `storage` et `saveRepository` | Accepté, à revoir (D-07) |
| [0003](0003-injection-par-parametre.md) | Injecter l'horloge et le hasard par paramètre, pas par réglage global | Accepté |
| [0004](0004-couche-domaine.md) | Une couche `src/domain/` pour la logique du jeu | Accepté |
| [0005](0005-audio-injectable.md) | Un lecteur audio injecté, pas d'`Audio` en dur ni de contexte React | Accepté |
| [0006](0006-registre-de-jeux.md) | Un registre de jeux : fiches de règles dans le domaine, composants à part | Accepté |
| [0007](0007-journal-central.md) | Un journal central (`logger.js`), pas de `console` en direct | Accepté |
| [0008](0008-noms-neutres-pour-les-libelles.md) | Des libellés neutres à la place des noms Minecraft, sans toucher aux clés | Accepté |
| [0009](0009-vite-8-officiel.md) | Vite 8 officiel plutôt que `rolldown-vite` | Accepté |
| [0010](0010-ecran-de-chargement.md) | Écran de chargement : HTML statique, puis préchargement des images du démarrage | Accepté |
| [0011](0011-traduction-module-maison.md) | Traduction : un module maison, un fichier par langue | Accepté |
| [0012](0012-rapport-de-bug.md) | Rapport de bug : envoi HTTP avec secours fichier + e-mail, capture avec html-to-image | Accepté |
| [0013](0013-fichiers-par-theme.md) | Un dossier de fichiers par thème, un emplacement par monstre, le thème par défaut en secours | Accepté |
| [0014](0014-trivia-reseau-et-secours.md) | Trivia : questions de l'API en réserve, banque de secours écrite par l'équipe | Accepté |
| [0015](0015-ci-sur-depot-miroir.md) | La CI tourne sur un dépôt miroir, synchronisé par PR | Accepté |
| [0016](0016-tests-e2e-playwright.md) | Tests e2e avec Playwright, dans une commande séparée | Accepté |
| [0017](0017-csp-au-build-et-durcissement-electron.md) | CSP ajoutée au build et règles de sécurité de la fenêtre Electron | Accepté |

## Chemins d'origine

Un ADR garde les chemins de sa date, même si le fichier a bougé depuis (il n'est jamais réécrit). Correspondances
au 2026-12-01 :

| Chemin cité | Emplacement actuel | ADR | Déplacé par |
|---|---|---|---|
| `src/utils/` | réparti entre `src/lib/` (horloge, hasard, texte), `src/services/` (entrées/sorties) et `src/domain/` (règles) | 0002, 0004 | D-41 |
| `src/utils/storage.js`, `src/utils/saveRepository.js` | `src/services/storage.js`, `src/services/saveRepository.js` | 0002 | D-41 |
| `src/utils/audioPlayer.js` | `src/services/audioPlayer.js` | 0005 | D-41 |
| `src/utils/logger.js` | `src/services/logger.js` | 0007 | D-41 |
| `src/utils/bugReportSender.js`, `src/utils/screenshot.js` | `src/services/bugReportSender.js`, `src/services/screenshot.js` | 0012 | D-41 |
| `src/tests/newGame.test.jsx` | `src/tests/unit/domain/newGame.test.jsx` | 0006 | D-41 |
| `docs/AJOUTER_UN_JEU.md`, `docs/AJOUTER_UNE_LANGUE.md`, `docs/AJOUTER_UN_THEME.md` | `docs/guides/` (même nom) | 0006, 0011, 0013 | D-41 |

Restent volontairement sans fichier : `electron/package.json` (0017, solution écartée) et
`src/constants/loadingScreen.js` (0010, textes passés dans les fichiers de langue par D-23).

## Modèle

```markdown
# NNNN — Titre

- Statut : Proposé | Accepté | Remplacé par NNNN
- Date : AAAA-MM-JJ

## Contexte
Le problème et les contraintes.

## Décision
Ce qui est décidé, en une ou deux phrases.

## Conséquences
Ce que cela change, positif et négatif. Dettes créées (D-xx).

## Alternatives écartées
Ce qui a été considéré et pourquoi non.
```
