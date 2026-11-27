# 0001 — Vitest pour les tests unitaires

- Statut : Accepté (rétroactif, mis en place le 2026-11-17)
- Date : 2026-11-17

> Décision prise après coup. Les motivations ci-dessous sont reconstituées à partir du code, des commits (`b5e1046`, `39f4133`, `9c9e0ac`) et du journal de [`DEBT.md`](../DEBT.md) (D-01).

## Contexte

Le projet n'avait aucun test (D-01) : impossible de refactorer `gameUtils.js` ou `App.jsx` sans régression silencieuse. Le projet utilise déjà Vite (via `rolldown-vite`) et React 19. Il faut un outil de test qui :

- lit la même configuration et les mêmes transformations que le build ;
- sait tester des composants React (jsdom, Testing Library) ;
- mesure la couverture.

## Décision

**Vitest 5** avec **jsdom 31**, **@testing-library/react** et **@testing-library/dom**, couverture via **@vitest/coverage-v8**.

- Scripts : `npm test` (`vitest run`) et `npm run test:coverage`.
- Seuil de couverture en lignes défini dans `vite.config.js` (14 %, abaissé de 15 % à cause d'un écart local/CI, voir journal `DEBT.md`).
- Node 22 requis en CI (Vitest 5 et jsdom 31 exigent Node ≥ 22.12).

## Conséquences

Positives

- Une seule chaîne de transformation pour l'application et les tests : pas de configuration Babel à maintenir.
- Syntaxe compatible Jest (`describe`, `it`, `expect`, `vi.spyOn`) : les tests sont lisibles pour qui connaît Jest.

Négatives

- Vitest et Vite sont couplés : une mise à jour de Vite peut casser les tests.
- Le seuil de couverture dépend de la version de Node et du moteur V8 : mesure locale (Node 26) et CI (Node 22) diffèrent.
- Les tests de caractérisation figent des défauts connus (D-27…) via `it.fails` ou un test marqué « QUIRK » : à transformer en tests normaux quand ces défauts sont corrigés (fait pour D-28).
- Les tests de caractérisation figent des défauts connus (D-28…) via `it.fails` : à retirer quand ces défauts sont corrigés (fait pour D-27, transformé en test normal).

## Alternatives écartées

- **Jest** : demande une configuration Babel séparée pour les modules ESM et JSX alors que Vite gère déjà ces transformations.
- **Pas de framework de test** (scripts Node manuels) : aucune exécution en CI, aucune couverture.
