# 0004 — Une couche `src/domain/` pour la logique du jeu

- Statut : Accepté
- Date : 2026-11-23 (complété le 2026-11-24 : dossiers `src/hooks/` et `src/components/app/`)

## Contexte

`App.jsx` mélange tout : l'état React, l'affichage, le combat, les sauvegardes, le micro (D-05).
Pour tester une règle du jeu (par exemple « une sauvegarde sans difficulté repart en difficulté 1 »), il faut afficher tout le jeu. C'est lent, et quand un test casse, on ne sait pas d'où ça vient.

## Décision

La logique du jeu sort d'`App.jsx` vers **`src/domain/`**, sous forme de **fonctions pures** :

- elles reçoivent des données et renvoient des données ;
- elles ne lisent ni `localStorage`, ni l'heure, ni le hasard directement (horloge et hasard sont injectés, ADR 0003) ;
- elles ne connaissent pas React.

`App.jsx` garde l'état React et l'affichage, et appelle ces fonctions :

```js
const loadSkills = (profileId) => buildSkills(saves.readSkillsSave(profileId));
```

Premier module : `src/domain/skills.js` (création et réparation des compétences).

**Où ranger quoi :**

| Dossier | Contenu |
|---|---|
| `src/domain/` | les règles du jeu, extraites d'`App.jsx` (compétences, combat…) |
| `src/utils/` | les outils techniques réutilisables (hasard, horloge, stockage) et l'existant |
| `src/hooks/` | les hooks React qui gardent un état (ex. `useCarousel`) et appellent le domaine |
| `src/components/skills/games/` | un composant par mini-jeu (D-06), affiché par `SkillCard` ; son état est dans un hook (`src/hooks/use<Jeu>Game.js`) et ses règles dans `src/domain/` |
| `src/components/skills/card/` | les morceaux de la carte de compétence (haut, mob, PV, XP, cadre de combat, difficulté), utilisés **seulement** par `SkillCard` |
| `src/components/app/` | les morceaux de l'écran principal (menus, carrousel, messages), utilisés **seulement** par `App.jsx` |
| `src/components/` (autres dossiers) | l'affichage React réutilisable : `ui/` (briques), `drawers/`, `modals/`, `skills/` |

## Conséquences

- Les règles du jeu se testent en appelant une fonction, sans afficher le jeu.
- `App.jsx` raccourcit à chaque extraction (D-05 étapes 1 à 4).
- `gameUtils.js` contient aussi des règles du jeu : il pourra rejoindre `src/domain/` plus tard. Ce n'est pas fait pour l'instant, pour ne pas mélanger les changements.

## Alternatives écartées

- **Tout laisser dans `src/utils/`** : ce dossier mélange déjà outils techniques et règles du jeu, on ne saurait plus où chercher.
- **Des hooks React** (`useSkills`) : utiles pour l'état, mais une règle du jeu dans un hook reste difficile à tester sans React. Les hooks appellent donc les fonctions du domaine : `useCarousel` (`src/hooks/`) garde l'état du carrousel, et la règle (« 100 px pour changer de carte ») est dans `src/domain/carousel.js`.
