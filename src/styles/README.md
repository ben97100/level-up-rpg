# Styles globaux (`src/styles/`)

Le CSS du jeu qui n'est pas écrit en classes Tailwind. Il était autrefois dans une chaîne de texte de
`components/ui/GlobalStyles.jsx`, injectée au rendu ; il a été déplacé ici tel quel (D-11).

## Quel fichier pour quel style

| Fichier                   | Contenu                                                                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `base.css`                | `body`, barre de défilement cachée, animations générales (toast, secousses, recul…), classes 3D, sliders des réglages              |
| `card-borders.css`        | halo de la carte choisie, couleur de bordure par palier (`.border-wood`…), effets de bordure de base (Rainbow, Frost, Lifestream…) |
| `carousel.css`            | animation des chevrons du carrousel                                                                                                |
| `auras.css`               | auras des mobs en combat (`MobWithAura`, choisies par l'attribut `data-aura`)                                                      |
| `achievement-borders.css` | effets de bordure débloqués par les succès (Live Wire, Cosmic Void, Toxin, Hologram, Crystalline)                                  |

La police VT323, Tailwind et les styles de base (`* { margin: 0 }`, `#root`) sont dans `src/app/index.css`.
La police est un fichier du dépôt (`src/assets/fonts/`, licence OFL), déclarée par `@font-face` après `@import 'tailwindcss'` (un `@import` placé après une règle serait ignoré, D-24).
`body` et `.scrollbar-hide` sont seulement dans `base.css` : ne pas les réécrire dans `index.css` (un test le vérifie, D-32).

## Règles

- **Ordre des imports** : les 5 fichiers sont importés par `components/ui/GlobalStyles.jsx`, dans l'ordre du tableau.
  C'est l'ordre d'origine des règles : ne pas le changer, la cascade CSS en dépend.
- **Pas de `@layer`** : ces règles sont hors couche, comme avant le déplacement, donc elles passent devant les
  utilitaires Tailwind. Les mettre dans une `@layer` changerait l'affichage.
- **Pas de CSS Modules** (`*.module.css`) : le JSX utilise les noms de classes et d'animations tels quels.
- **Pas d'`@import`** dans ces fichiers : regroupés dans le bundle, un `@import` au milieu serait ignoré.
- **Prettier** formate aussi ces fichiers : `npm run format` avant de commiter.

## Ajouter un style

1. Le mettre dans le fichier de son domaine (tableau ci-dessus). Pour un nouveau domaine, créer un fichier et
   l'importer dans `GlobalStyles.jsx`, **après** les autres (pour ne pas changer la priorité des règles existantes).
2. Le test `src/tests/characterisation/styles/globalStyles.css.test.jsx` fige le CSS par snapshot : il échoue après un
   ajout. Vérifier que la différence est bien celle voulue, puis mettre à jour le snapshot (`npx vitest run -u`)
   en l'indiquant dans la PR. Un nouveau fichier doit aussi être ajouté à `GLOBAL_CSS_FILES` dans ce test.
