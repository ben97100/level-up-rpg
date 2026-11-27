# Ajouter une langue

Ce guide explique comment ajouter une langue au jeu, par exemple l'**espagnol**, sans connaître React.
Il faut seulement savoir modifier un fichier texte et lancer une commande.

## 1. En bref

| Étape | Fichier                            | Quoi                                                      |
| ----- | ---------------------------------- | --------------------------------------------------------- |
| 1     | `src/i18n/locales/es.js` (nouveau) | copie de `en.js`, textes traduits                         |
| 2     | `index.html`                       | le titre de l'écran de chargement dans la nouvelle langue |
| 3     | —                                  | `npm test` : vérifie qu'aucun texte ne manque             |

Rien d'autre à modifier : la langue apparaît toute seule dans **Paramètres → Langue**.

## 2. Créer le fichier de la langue

1. Dans le dossier `src/i18n/locales/`, copier `en.js` et nommer la copie avec le **code de la langue** :
   `es.js` (espagnol), `de.js` (allemand), `it.js` (italien)… (codes à deux lettres, norme ISO 639-1).
2. Ouvrir la copie et changer les deux lignes du haut :

    ```js
    code: 'es',        // le même code que le nom du fichier
    name: 'Español',   // le nom affiché sur le bouton, écrit dans la langue elle-même
    ```

3. Traduire **le texte à droite** de chaque ligne, entre les apostrophes. Ne pas toucher au texte de gauche (la clé) :

    ```js
    'settings.title': 'Settings',        // avant
    'settings.title': 'Ajustes',         // après
    ```

Règles à respecter :

- **Garder les `{…}` tels quels** : `'{value}%'` peut devenir `'{value} %'`, mais `{value}` ne se traduit pas (le jeu y
  met un nombre).
- Une **apostrophe dans le texte** doit être précédée d'une barre oblique inverse : `'l\'eau'`. Ou utiliser l'apostrophe
  typographique `’`, qui ne pose pas de problème : `'l’eau'`.
- Garder les **majuscules** quand l'anglais est en majuscules (ex. `DELETE PROFILE PROGRESS`) : c'est voulu par le design.

## 3. Le titre de l'écran de chargement

L'écran « Loading... » s'affiche avant le reste du jeu : il a sa propre petite liste dans `index.html`.

1. Ouvrir `index.html` et chercher `var titles`.
2. Ajouter la nouvelle langue, avec **exactement** le même texte que `loading.title` dans votre fichier :

    ```js
    var titles = { fr: 'Chargement...', es: 'Cargando...' };
    ```

## 4. Vérifier

```bash
npm test
```

Les tests signalent, en citant la langue et la clé :

- une clé oubliée ou en trop par rapport à l'anglais ;
- un texte vide ;
- un `{value}` supprimé ou modifié ;
- un code qui ne correspond pas au nom du fichier ;
- un titre de chargement absent ou différent dans `index.html`.

Puis lancer le jeu (`npm run dev`), ouvrir **Paramètres** (roue dentée en haut à gauche), choisir la langue dans
**Langue** et parcourir les écrans. La langue choisie est gardée au prochain lancement.

## 5. Ajouter un texte au jeu (pour les développeurs)

Un nouveau texte affiché ne s'écrit jamais en dur dans un composant :

1. ajouter une clé dans `src/i18n/locales/en.js`, **et** dans chaque autre langue (sinon `npm test` échoue) ;
2. dans le composant : `const t = useT();` puis `{t('ma.cle')}`, ou `t('ma.cle', { value: 3 })` avec une valeur.

Pourquoi ce fonctionnement : voir l'[ADR 0011](adr/0011-traduction-module-maison.md).

Pour une phrase coupée par une valeur ou une balise, préférer **une seule clé avec une `{valeur}`**
(`'LEVEL {level} REACHED!'`) à deux morceaux : le traducteur garde l'ordre des mots de sa langue. Un mot que le joueur
doit taper (ex. `reset.confirmWord` : `DELETE`, `EFFACER`) se traduit aussi : le code le vérifie avec la même clé.

## 6. La règle « aucun texte en dur » (`local/no-hardcoded-text`)

**À quoi elle sert** : empêcher qu'un texte affiché soit écrit directement dans un composant, ce qui le laisserait en
anglais quelle que soit la langue. C'est une règle ESLint écrite pour le projet (`scripts/eslint-rules/no-hardcoded-text.js`,
D-23), sans dépendance en plus. Elle s'applique à `src/components/` et `src/App.jsx`, en **erreur** : `npm run lint` et la
CI échouent tant qu'un texte en dur reste.

**Pourquoi une règle maison** : `eslint-plugin-react` (règle `jsx-no-literals`) et `eslint-plugin-i18next` ajoutent une
dépendance pour une seule règle, et signalent aussi des valeurs techniques qu'il faudrait ensuite exclure une par une.

**Ce qu'elle refuse** :

- le texte entre deux balises : `<p>Hello</p>` ;
- une chaîne affichée dans `{…}`, y compris `{ok ? 'Yes' : 'No'}`, `{ok && 'Done'}` et ``{`Level ${n}`}`` ;
- les attributs lisibles : `title`, `alt`, `placeholder`, `aria-label`, `label`.

**Ce qu'elle ignore** : ce qui ne contient aucune lettre (`⚔`, `100%`, `-`), les autres attributs (`className`, `style`,
`key`, `src`…), et les chaînes écrites hors du JSX.

**Lire son message** :

```
src/components/Exemple.jsx
  12:9  error  Texte affiché en dur « Hello » : utiliser t('…') (D-23, docs/AJOUTER_UNE_LANGUE.md).  local/no-hardcoded-text
```

Ligne 12, colonne 9 : remplacer le texte par une clé (§5).

**Exception justifiée** (rare : un nom de marque, un symbole qui contient une lettre) : la signaler juste au-dessus, avec
la raison après `--`, pour qu'elle reste visible en relecture :

```jsx
{
    /* eslint-disable-next-line local/no-hardcoded-text -- nom de marque, identique dans toutes les langues */
}
<span>Level Up RPG</span>;
```

**Limites** : elle ne voit pas les textes écrits dans les **données** (`src/constants/`, `src/domain/`…) puis affichés par
un composant, ni ceux construits dans les hooks : ils sont traduits par identifiant et protégés par le test des clés (§7). Elle ne vérifie pas que la clé
existe : c'est le rôle de `npm test` (§4).

Ses tests : `src/tests/noHardcodedText.test.js` (cas refusés et ignorés, avec le RuleTester d'ESLint).

## 7. Traduire les données du jeu (succès, compétences, bordures…)

Les noms et descriptions des succès, des compétences, des badges, des bordures et les adjectifs d'aura sont écrits en
anglais dans les **fichiers de données** (`src/constants/achievements.js`, `skills.js`, `themes.js`, `borderEffects.js`,
`src/utils/mobDisplayUtils.js`). On ne les recopie pas dans `en.js` : leurs clés anglaises sont **générées
automatiquement** par `src/i18n/dataMessages.js` (D-23, PR 3).

Pour une nouvelle langue, il faut donc aussi traduire ces clés (165 aujourd'hui). Pour les connaître :

1. lancer `npm test` : le test « chaque langue a exactement les mêmes clés que l'anglais » affiche, pour la langue,
   la liste `missing` des clés manquantes ;
2. le plus simple est de partir de `fr.js`, qui les contient toutes, et d'en traduire les textes.

Formes des clés :

| Clé                                                                   | Texte                                                                                                |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `achievements.<id>.name`, `.description`, `.tiers.<n>`                | nom, description et nom de chaque palier d'un succès                                                 |
| `tiers.<n>`                                                           | rangs (Bronze, Silver…)                                                                              |
| `badges.<nom anglais>`                                                | badges (`badges.Wood` → « Bois »)                                                                    |
| `skills.<id>.name`, `.fantasyName`, `.actionName`, `.taskDescription` | textes d'une compétence                                                                              |
| `themes.<thème>.skills.<id>`                                          | nom d'une compétence dans un thème                                                                   |
| `borders.<id>.name`, `.description`                                   | effets de bordure                                                                                    |
| `aura.<aura>`                                                         | nom d'un mob avec son aura, avec `{mob}` à placer selon la langue (« Frozen {mob} », « {mob} gelé ») |

**Ne pas traduire les noms propres** : noms des thèmes (Blockcraft…), des mobs et des boss (Zombie, Ender Dragon…)
restent tels quels (ADR 0011 ; leur neutralisation est suivie en D-30).

**Ajouter un succès, une compétence, une bordure ou une aura** : l'écrire en anglais dans son fichier de données ; ses
clés anglaises apparaissent toutes seules, et `npm test` échoue tant qu'elles ne sont pas traduites dans chaque langue.
La règle ESLint (§6) ne voit pas ces textes : c'est ce test qui les protège.

## 8. Ce qui n'est pas encore traduit

La traduction se fait en plusieurs étapes (D-23) : les Réglages, l'écran de chargement, tous les écrans et les données
du jeu sont traduits ; restent les **mots à lire et à épeler** (et la langue du micro). L'état est suivi dans
[`docs/DEBT.md`](DEBT.md) (D-23).
