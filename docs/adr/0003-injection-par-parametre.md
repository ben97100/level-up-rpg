# 0003 — Injecter l'horloge par paramètre, pas par réglage global

- Statut : Accepté
- Date : 2026-11-23

## Contexte

Le jeu lisait l'heure directement (`Date.now()`, `new Date()`) dans `App.jsx`, `achievementUtils.js` et `PhantomEvent.jsx` (D-13).
Un test doit donner le même résultat à chaque lancement : avec l'heure réelle, ce n'est pas possible.

## Décision

Le code qui a besoin de l'heure **reçoit une horloge en paramètre**, avec l'horloge réelle par défaut :

```js
import { systemClock } from '../utils/clock';

export const recordLoginDate = (loginDates, clock = systemClock) => { ... };
const PhantomEvent = ({ ..., clock = systemClock }) => { ... };
```

Une horloge est un objet `{ now() }` qui renvoie des millisecondes. Dans les tests, on passe une fausse horloge :

```js
const fakeClock = { now: () => new Date('2026-11-17T12:00:00Z').getTime() };
```

## Conséquences

- Les fonctions et composants concernés se testent sans attendre et sans truquer l'heure du système.
- Le jeu ne change pas : sans paramètre, c'est l'horloge réelle.
- Le même modèle servira pour le hasard (D-12) et le son (D-14).
- Limite : chaque appelant doit transmettre l'horloge s'il veut la remplacer.

## Alternatives écartées

- **Réglage global** (`setClock()` qui change l'horloge de tout le jeu) : plus court à écrire, mais un test qui oublie de remettre l'heure normale fausse tous les tests suivants. C'est de l'état global, que le protocole Code Wash demande de supprimer.
- **Faux timers de Vitest seulement** (`vi.setSystemTime`) : utile pour figer le code existant (tests de caractérisation), mais le code reste dépendant de l'heure réelle.

## Complément (2026-11-23) : le hasard suit le même modèle (D-12)

Le code qui tire au sort reçoit une fonction de hasard en paramètre, `Math.random` par défaut :

```js
import { pickRandom } from '../utils/rng';

export const getRandomBoss = (random = Math.random) => pickRandom(bossKeys, random);
const PhantomEvent = ({ ..., random = Math.random }) => { ... };
```

**Une différence avec l'horloge :** le hasard est une **fonction** (comme `Math.random`), alors que l'horloge est un **objet** `{ now() }`.
`Math.random` est déjà une fonction : la garder telle quelle évite d'inventer un objet et permet d'utiliser `Math.random` directement comme valeur par défaut.

Dans les tests, on passe une fonction simple (`() => 0` donne toujours le premier élément) ou `createSeededRandom(graine)` pour une suite rejouable.
