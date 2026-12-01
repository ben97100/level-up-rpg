# Ajouter un mini-jeu

Ce guide explique comment ajouter un 7ᵉ mini-jeu au carrousel, pas à pas.
Exemple suivi tout au long : **« Couleurs »**, un jeu où l'on clique sur la bonne couleur.

## 1. En bref

Le nouveau jeu aura automatiquement le combat, l'XP, les niveaux, les badges, la sauvegarde et les thèmes.
Aucun fichier du cœur du jeu (combat, sauvegarde, carte) n'est à modifier : on remplit seulement 5 endroits.

| Étape | Fichier | Quoi |
|---|---|---|
| 1 | `src/constants/skills.js` (`SKILL_DATA`) | la carte du jeu (nom, couleurs, bouton) |
| 2 | `src/domain/games.js` (`GAMES`) | la fiche de règles du jeu |
| 3 | `src/components/skills/games/ColorsGame.jsx` | le composant du jeu |
| 4 | `src/components/skills/games/battles.jsx` et `registry.js` | l'enregistrer |
| 5 | `src/constants/themes.js` (`THEME_CONFIG`) | son nom dans les 4 thèmes |

## 2. Comment un jeu est rangé

```
SKILL_DATA (skills.js)         ← la carte : nom, couleurs, bouton, type de question
src/domain/games.js            ← les règles : vaincu en un coup ? panneau BATTLE ? « Skip » ? …
games/registry.js              ← nom du jeu → composant affiché en combat
games/ColorsGame.jsx           ← l'affichage du jeu
```

Pourquoi ce rangement : voir l'[ADR 0004](../adr/0004-couche-domaine.md) (où ranger quoi)
et l'[ADR 0006](../adr/0006-registre-de-jeux.md) (registre de jeux).

## 3. Étape 1 : la carte du jeu

Dans `src/constants/skills.js`, ajouter une entrée à `SKILL_DATA`. Sa place dans la liste donne sa place dans le carrousel.

```js
{
    id: 'colors', // nom du jeu, utilisé partout (et dans la sauvegarde) : ne plus le changer ensuite
    name: 'Colors',
    class: 'Colors',
    fantasyName: 'Dye Workshop',
    actionName: 'Paint!', // texte du bouton de combat
    taskDescription: 'Click the right color to defeat the mob!',
    img: BASE_ASSETS.skillIcons['Patterns'], // icône (en ajouter une dans skillIcons si besoin)
    colorStyle: { background: 'linear-gradient(to bottom, #0ea5e9, #6366f1)' }, // 2 couleurs : le bouton les reprend
    accent: 'text-sky-400',
    hasChallenge: true,
    challengeType: 'colors',
},
```

## 4. Étape 2 : la fiche de règles

Dans `src/domain/games.js`, ajouter une entrée à `GAMES`. On n'écrit **que ce qui change** par rapport à `DEFAULT_RULES` :
un jeu sans fiche se comporte comme Maths ou Écriture (mob hostile, question, panneau BATTLE…).

| Règle | Par défaut | À quoi elle sert |
|---|---|---|
| `mobField`, `auraField` | `null` | champs de la sauvegarde qui gardent le mob et l'aura propres au jeu (ex. `'colorsMob'`) |
| `mobKind` | `'hostile'` | mob affiché : `'hostile'`, `'friendly'` (comme Memory) ou `'chest'` (comme Nettoyage) |
| `instantDefeat` | `false` | le mob est vaincu en un seul coup |
| `hasEncounters` | `true` | mini-boss et boss tous les 10 et 20 niveaux |
| `damageFeedback` | `true` | chiffre de dégâts et sons de coup |
| `endsBattleOnWin` | `false` | une victoire termine le combat (comme Memory) au lieu de poser une autre question |
| `wrongAnswerCostsHeart` | `false` | une erreur coûte un cœur (contre un boss : il se soigne) ; Maths, Écriture, Patterns |
| `questionBox` | `true` | case de la question au-dessus du jeu |
| `skipButton` | `false` | bouton « Skip / Manual Success » |
| `battlePanel` | `true` | panneau « BATTLE » à côté de la carte en combat |
| `fixedChallenge` | `null` | question fixe, si le jeu n'a pas besoin d'une question générée |

La liste complète, avec une phrase pour chaque règle, est en tête de `src/domain/games.js`.

```js
colors: {
    mobField: 'colorsMob',
    auraField: 'colorsMobAura',
    questionBox: false,
    fixedChallenge: { type: 'colors', question: 'Pick the color!', answer: 'WIN' },
},
```

Les champs `colorsMob` et `colorsMobAura` sont créés tout seuls dans la sauvegarde.

## 5. Étape 3 : le composant du jeu

Créer `src/components/skills/games/ColorsGame.jsx`. Tous les jeux reçoivent les mêmes props :

| Prop | Contenu |
|---|---|
| `challenge`, `difficulty` | la question en cours et la difficulté de la carte (1 à 7) |
| `battleDifficulty` | la difficulté du combat (+1 contre un mini-boss), `null` hors combat : à utiliser en priorité (D-69) |
| `isBattling` | le combat est en cours |
| `rules` | la fiche du jeu |
| `onMathSubmit(valeur)` | à appeler avec `'WIN'` (victoire), `'WRONG'` (erreur) ou la bonne réponse |
| `sounds` | `click()`, `match()`, `mismatch()` : les sons du jeu, déjà au bon volume |
| `config`, `data`, `themeData` | la carte, la compétence (niveau, XP…), le thème |

Trois règles :

- **Gagner** : `onMathSubmit('WIN')`. **Se tromper** : `onMathSubmit('WRONG')` (un cœur perdu, sauf contre un boss).
  Minuteries : passer par `useTimers` (`src/hooks/game/useTimers.js`) au lieu de `setTimeout`, pour que rien n'arrive
  après la sortie du combat (D-66).
- **Sons** : utiliser `sounds`, jamais `new Audio` (le lecteur est injecté, voir l'[ADR 0005](../adr/0005-audio-injectable.md)).
  Un nouveau son se range dans `public/assets/sounds/ui/` (ou `mob/<nom du mob>/` pour un cri) ; le test
  `src/tests/characterisation/services/sounds.files.test.js` vérifie que chaque son demandé par le code existe bien.
- **Hasard** : jamais `Math.random` en dur ; passer une fonction `random` en paramètre (voir l'[ADR 0003](../adr/0003-injection-par-parametre.md)).
  Si le jeu a des règles (tirage, score…), les mettre dans un fichier de `src/domain/` (fonctions pures, testables).

```jsx
const COLORS = ['red', 'green', 'blue'];

const ColorsGame = ({ onMathSubmit, sounds }) => (
    <div className="flex gap-2">
        {COLORS.map((color) => (
            <button
                key={color}
                onClick={() => {
                    sounds.click();
                    onMathSubmit(color === 'blue' ? 'WIN' : 'WRONG');
                }}
            >
                {color}
            </button>
        ))}
    </div>
);

export default ColorsGame;
```

## 6. Étape 4 : l'enregistrer

Dans `src/components/skills/games/battles.jsx`, ajouter son adaptateur (si le jeu a un hook, c'est ici qu'on l'appelle) :

```jsx
import ColorsGame from './ColorsGame';

export const ColorsBattle = (props) => <ColorsGame {...props} />;
```

Puis une ligne dans `src/components/skills/games/registry.js` :

```js
colors: ColorsBattle,
```

## 7. Étape 5 : son nom dans les thèmes

Dans `src/constants/themes.js`, `THEME_CONFIG` a 4 thèmes : `minecraft`, `kpop`, `pokemon`, `spy`.
Ajouter le nom du jeu dans les `skills` de chacun (sinon la carte affiche le `name` de `SKILL_DATA`) :

```js
colors: { name: 'Colors', boss: 'Painter' },
```

**Les traductions** : le test « mêmes clés que l'anglais » exige, dans `src/i18n/locales/fr.js`, les 4 textes de la carte
(`skills.colors.name`, `.fantasyName`, `.actionName`, `.taskDescription`) et le nom du jeu dans chaque thème
(`themes.<thème>.skills.colors`). Les textes que le jeu affiche lui-même passent par `t('…')` (règle ESLint).

## 8. Facultatif : question générée et difficulté

- **Question générée** (comme Maths ou Lecture) : ajouter un cas pour le type `'colors'` dans `createChallenge`
  (`src/domain/challenges.js`), avec le hasard en paramètre.
- **Réglages par difficulté** (comme Memory ou Simon) : ajouter une entrée `colors` dans `DIFFICULTY_CONTENT`
  (`src/constants/difficulty.js`), et la lire dans une fonction de `src/domain/`.

## 9. Les tests

Comme pour tout changement (voir [`CONTRIBUTING.md`, règles de qualité](../../CONTRIBUTING.md#règles-de-qualité)) :

- un **test classique** du composant dans `src/tests/`, avec de faux sons (`sounds: { click: vi.fn(), … }`) et un hasard fixé ;
- **100 % des nouvelles lignes** couvertes (`npm run test:coverage`).

**Deux tests vont changer, et c'est voulu.** Il faut l'expliquer dans la PR :

- `src/tests/characterisation/domain/games.fiche.test.jsx` vérifie la liste des jeux : y ajouter le nouveau, puis créer sa fiche
  avec `npx vitest run src/tests/characterisation/domain/games.fiche.test.jsx -u` (seulement ce fichier) ;
- les tests du carrousel et leurs photos montrent les cartes voisines : elles changent si le jeu est ajouté au milieu.
  L'ajouter **à la fin** de `SKILL_DATA` limite ces changements.

## 10. Pour les joueurs

- Les anciennes sauvegardes reçoivent automatiquement le nouveau jeu, au niveau 1 : pas de migration à écrire
  (c'est `buildSkills`, dans `src/domain/skills.js`, qui complète la sauvegarde).
- L'achievement « Jack of All Trades » suit le niveau **le plus bas** de toutes les compétences : avec un nouveau jeu
  au niveau 1, sa progression retomberait à 1 pour tous les joueurs. Pour l'éviter, mettre `countsForMastery: false`
  dans la fiche du jeu (`src/domain/games.js`) : c'est ce que fait le trivia. Le texte de `getProgressText`
  (« /6 skills », `src/constants/achievements.js`) est du code mort (D-34) : il n'est pas à mettre à jour.

## 11. Avant la PR

```bash
npm ci
npm run lint
npm run format:check
npm run test:coverage
npm run build
npm run dev     # jouer une vraie partie du nouveau jeu
```

Et ajouter une ligne dans `CHANGELOG.md`.

## 12. Un jeu qui a besoin du réseau (exemple : le trivia)

Le trivia (D-43, [ADR 0014](../adr/0014-trivia-reseau-et-secours.md)) montre comment ajouter un jeu alimenté par un service
externe sans casser le combat :

- **Jamais d'attente** : le jeu reçoit sa question d'une réserve (`src/services/triviaPool.js`) qui répond tout de suite,
  avec des données de secours écrites par l'équipe, et se remplit en arrière-plan.
- **`fetch` injecté** et **aucune exception** : l'appel (`src/services/triviaApi.js`) renvoie `{ ok, … }` ou `{ ok: false, reason }`,
  avec un délai maximum. Testable sans Internet.
- **Texte d'un tiers = du texte** : ne jamais l'afficher comme du HTML ; demander un encodage qui se décode simplement.
- **Licence** : citer la source dans le jeu et dans la documentation ; ne pas copier les données du service dans le dépôt
  si leur licence impose de les partager (CC BY-SA).
- **Une question par tour** : la fiche du jeu (`fixedChallenge`) renvoie un nouvel objet à chaque question ; le composant tire
  la suivante à chaque bonne réponse (voir `TriviaBattle` dans `battles.jsx`).
- **Langues** : si le service n'en parle qu'une, ne l'utiliser que pour celle-ci (`apiLanguages`) et se rabattre sur des
  données locales pour les autres, plutôt que de mélanger.

