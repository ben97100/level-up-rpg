# Le jeu de trivia

Le **trivia** est le 7ᵉ mini-jeu : une question de culture générale, quatre réponses, un monstre à vaincre
(D-43, [ADR 0014](../adr/0014-trivia-reseau-et-secours.md)).

## Jouer

1. Tourner le carrousel jusqu'à la carte **Trivia** (la dernière, nommée « Tour du savoir » en français) et appuyer sur
   **Répondre !**.
2. Une question s'affiche avec quatre réponses. Appuyer sur la bonne :
   - bonne réponse : elle passe en **vert**, puis le coup est porté au monstre, et une nouvelle question arrive ;
   - mauvaise réponse : elle devient **rouge et grisée**, le joueur perd un cœur (sauf contre un boss, comme dans les
     autres jeux), et il peut réessayer après un court instant.
3. Les niveaux, l'XP, les badges et les mini-boss fonctionnent comme dans les autres jeux. Le trivia **ne compte pas**
   pour le succès « Jack of All Trades » (sa progression ne change pas).

La difficulté du jeu (1 à 7) choisit celle des questions : 1-2 faciles, 3-5 moyennes, 6-7 difficiles.

## D'où viennent les questions

| Langue du jeu | Questions | Réseau |
|---|---|---|
| **Anglais** | [Open Trivia DB](https://opentdb.com/) quand elles sont arrivées, sinon la banque de secours | oui, en arrière-plan |
| **Français** (et toute autre langue) | **banque de secours** de l'équipe (96 questions, 32 par difficulté) | **aucun appel** |

- Une question est **toujours donnée tout de suite** : le jeu n'attend jamais le réseau. La première vient de la banque de
  secours ; les questions de l'API arrivent en arrière-plan et servent ensuite.
- **Hors ligne**, ou si l'API est lente ou limitée, le jeu continue avec la banque de secours : le joueur ne voit rien de
  spécial.
- L'API ne fournit que l'anglais. Le français n'utilise donc pas l'API : cela évite de mélanger deux langues dans une
  même partie. Pour la voir fonctionner, passer le jeu en **English** (réglages, langue).
- Quand une question vient de l'API, la source est citée sous les réponses :
  « Questions: Open Trivia DB (CC BY-SA 4.0) ». Toutes les questions de la banque de secours sont écrites par l'équipe.

La banque se répète après 32 questions par difficulté (elle est mélangée à chaque tour).

## Si quelque chose ne marche pas

| Constat | Cause probable | Que faire |
|---|---|---|
| Les questions sont toujours les mêmes ou se répètent vite | jeu en français, ou pas d'Internet : banque de secours seule | normal ; passer en anglais avec Internet pour avoir les questions de l'API |
| Aucun crédit « Open Trivia DB » affiché | la question vient de la banque de secours | normal |
| Les questions de l'API n'arrivent jamais, en anglais | pas de réseau, ou limite de l'API (1 appel toutes les 5 s) | rien à faire : le jeu se rabat tout seul. Pour comprendre : ouvrir la console du navigateur, les messages `[trivia]` en donnent la raison (`rate-limit`, `timeout`, `network`…) |
| Le jeu ne répond plus à un clic pendant un instant | blocage voulu après une réponse (0,5 à 0,6 s) | attendre |

## Pour les développeurs

| Sujet | Où |
|---|---|
| Règles pures (décodage, difficulté, mélange) | `src/domain/trivia.js` |
| Appel à l'API (délai 5 s, jamais d'exception) | `src/services/triviaApi.js` |
| Réserve de questions, 1 appel à la fois et 1 toutes les 5 s | `src/services/triviaPool.js` |
| Banque de secours (à relire, à compléter) | `src/constants/triviaFallback.js` |
| Jeu en combat | `src/hooks/game/useTriviaGame.js`, `src/components/skills/games/TriviaGame.jsx` et `TriviaBattle` dans `battles.jsx` |
| Règles de la fiche (`questionBox: false`, `countsForMastery: false`) | `src/domain/games.js` |

- **Ajouter des questions de secours** : ajouter un objet `{ difficulty, en: {…}, fr: {…} }` dans `triviaFallback.js`
  (3 mauvaises réponses distinctes de la bonne ; le test de la banque le vérifie). Ne jamais copier de questions de l'API :
  elles sont sous licence CC BY-SA.
- **Autoriser l'API pour une autre langue** : l'ajouter à `apiLanguages` dans `createTriviaPool` (seulement si les
  questions de l'API sont dans cette langue).
- **Tester sans réseau** : `fetch`, l'horloge et le hasard sont injectés ; voir `src/tests/unit/services/triviaPool.test.js`.
