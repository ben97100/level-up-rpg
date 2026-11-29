# 0005 — Un lecteur audio injecté, pas d'`Audio` en dur ni de contexte React

- Statut : Accepté
- Date : 2026-11-25

## Contexte

Le jeu créait ses sons directement avec `new Audio(...)` : 5 fois dans `soundManager.js`, 6 fois dans `SkillCard.jsx` (D-14).
`soundManager.js` gardait aussi un état global de module : le lecteur de musique unique et le volume des effets.
Conséquences : impossible de tester les sons sans navigateur (jsdom ne joue pas d'audio), et un test pouvait laisser un volume ou une musique en cours pour le test suivant.

## Décision

**Un seul module crée des sons** : `src/utils/audioPlayer.js`. Les autres reçoivent un lecteur en paramètre, avec le vrai lecteur par défaut :

```js
import { createAudioPlayer } from './audioPlayer';

const player = createAudioPlayer(); // vrai son ; dans les tests : createAudioPlayer({ createAudio: faux })
player.play('assets/sounds/ui/click.mp3', 0.5); // .wav avant D-36
```

`soundManager.js` est créé par `createSoundManager({ audioPlayer, random })` : chaque gestionnaire a son propre lecteur de musique et son propre volume.
Le jeu utilise un gestionnaire par défaut, dont les fonctions restent les exports habituels (`playClick`, `getBGMManager`…) : aucun fichier qui les importe ne change.

## Conséquences

- `soundManager.js` se teste avec un faux lecteur, sans vrai son et sans état partagé entre tests.
- Les erreurs de lecture sont gérées à **un seul endroit**, dans le lecteur (au départ ignorées ; écrites dans la console depuis D-16, voir le complément ci-dessous).
- Même modèle que l'horloge et le hasard (ADR 0003) : injection par paramètre, valeur réelle par défaut.
- Limite : les composants qui veulent un faux son doivent recevoir le lecteur.

## Alternatives écartées

- **Contexte React** (`<AudioProvider>`) : proposé dans l'issue #12. Écarté pour l'instant : `soundManager.js` n'est pas un composant React (il est aussi appelé depuis des hooks et des fonctions), et les hooks reçoivent déjà leurs sons en paramètre (`useHits`, `useAudioSettings`…). Un contexte ajouterait une couche sans rendre les tests plus simples.
- **Remplacer `Audio` dans les tests seulement** (`vi.stubGlobal('Audio', …)`) : utile pour figer le code existant (tests de caractérisation), mais le code reste lié au vrai `Audio`.
- **Garder l'état global** (lecteur et volume au niveau du module) : plus court, mais c'est de l'état global, que le protocole Code Wash demande de supprimer.

## Complément (2026-11-25) : `SkillCard` et repli en cas d'erreur (D-14 étape 2)

`SkillCard.jsx` reçoit le lecteur en prop (`audioPlayer`, le lecteur par défaut si absent) : plus aucun `new Audio` hors de `audioPlayer.js`.
Le lecteur accepte une option `onError` pour un repli ; par défaut l'erreur est ignorée :

```js
audioPlayer.play(`assets/sounds/axolotl/${note}.mp3`, volume, { onError: playClick }); // note introuvable → clic
```

## Complément (2026-11-25) : les erreurs de lecture sont écrites dans la console (D-16)

Avant, le lecteur ignorait toutes les erreurs de lecture sans rien dire. Résultat : des sons manquants (mauvais chemin) passaient inaperçus.

Maintenant, le lecteur reçoit un **journal** (`logger`, la console par défaut) et trie les erreurs :

| Erreur du navigateur | Ce que ça veut dire | Ce que le lecteur écrit |
|---|---|---|
| `NotAllowedError` | son bloqué avant le premier clic du joueur | `console.debug` (simple trace, ce n'est pas un bug) |
| `AbortError` | son coupé par un autre | `console.debug` |
| toute autre (`NotSupportedError`…) | fichier introuvable ou illisible : **un vrai problème** | `console.error('[audio] lecture impossible :', chemin, erreur)` |

Le repli `onError` est toujours appelé, juste après.

```js
createAudioPlayer({ createAudio: faux, logger: fauxJournal }); // dans les tests : rien dans la console
```

Pourquoi trier : sans tri, chaque son joué avant le premier clic remplirait la console d'erreurs, et les vrais problèmes seraient noyés.
Pourquoi un journal injecté plutôt que `console` en dur : les tests vérifient ce qui est écrit sans salir la console (même modèle que l'ADR 0003).
