# 0008 — Des libellés neutres à la place des noms Minecraft, sans toucher aux clés

- Statut : Accepté
- Date : 2026-11-26

## Contexte

Le jeu affiche des noms qui viennent de la marque Minecraft : `Enchanting Table`, `Redstone`, `Netherite`, `Lava`,
`Nether Portal`, et le nom du thème lui-même. La mission « Thèmes » demande des noms neutres, à justifier en soutenance
(D-20).

Ces noms ne sont pas tous de simples textes :

- Les noms de mobs et de boss (`Ender Dragon`, `Wither`…) servent aussi de **clés** d'images, de sons et de succès, et le
  nom affiché d'un mob est sa clé (`mobImage` dans `cardAppearance.js`).
- La clé de thème `minecraft` est écrite dans les sauvegardes `localStorage` (`saveRepository.js`).
- Les noms de fichiers d'assets (`netherite_badge.png`, `minecraft.png`) sont référencés par chemin.
- Les sauvegardes ne contiennent pas les noms de palier : `earnedBadges` stocke des numéros, et `BADGE_BORDER_NAMES`
  les convertit à l'affichage.

## Décision

On remplace **seulement ce que le joueur lit** par des libellés neutres, en anglais comme le reste du jeu :

| Avant | Après |
|---|---|
| Thème « Minecraft » | Blockcraft |
| Enchanting Table / Enchant! | Rune Table / Cast! |
| Redstone | Spark Circuit |
| Netherite (palier 140, bordure) | Black Titanium |
| Lava / Nether Portal (bordures) | Magma / Abyss Portal |
| Mots REDSTONE / NETHERITE (jeu d'écriture) | CIRCUITS / ALUMINIUM (mêmes longueurs, 8 et 9) |

On **ne change pas** : la clé de thème `minecraft`, le format de sauvegarde, les noms de fichiers d'assets, la classe CSS
`border-netherite` (identifiant interne), ni les mobs et boss. Les clés `BASE_ASSETS.badges` et le titre de palier
changent ensemble (`'Black Titanium'`), le chemin de l'image reste `netherite_badge.png`.

## Conséquences

- Aucune migration de sauvegarde : le joueur retrouve sa progression.
- Un test de caractérisation (`themeNames.test.js`) fige les libellés et le lien palier → badge → bordure.
  Les libellés des tests existants ont été mis à jour avec accord (6 fichiers de test, dont 2 snapshots).
- Les mots du jeu d'écriture gardent leur longueur pour ne pas changer la difficulté.
- Le nom `Blockcraft` reste proche de `Minecraft` (suffixe `-craft`) et d'autres jeux existent sous ce nom : à
  justifier à l'oral, ou à remplacer (il n'est écrit qu'à deux endroits de `gameData.jsx`).
- La clé de thème `minecraft` et les noms de fichiers d'assets restent visibles dans le code et le dépôt.
- **Dette créée : D-30** (mobs et boss encore nommés d'après Minecraft).

## Alternatives écartées

- **Tout renommer, clés et assets compris** : demande une migration des sauvegardes et le renommage de dizaines de
  fichiers d'images et de sons. Trop risqué pour un gain visible nul pour le joueur.
- **Renommer aussi les mobs maintenant** : il faudrait d'abord séparer clé et libellé (une table d'affichage dans
  `cardAppearance.js`) et changer les mots du jeu d'écriture. C'est un chantier à part (D-30).
- **Ne rien changer à la clé `minecraft` mais renommer la chaîne partout** : casserait les sons, les images et les
  succès, qui s'appuient sur ces noms.
