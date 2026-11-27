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

## 6. Ce qui n'est pas encore traduit

La traduction se fait en plusieurs étapes (D-23) : les Réglages et l'écran de chargement d'abord ; puis les autres
écrans, les données (succès, compétences…) et enfin les mots à lire et à épeler. L'état est suivi dans
[`docs/DEBT.md`](DEBT.md) (D-23).
