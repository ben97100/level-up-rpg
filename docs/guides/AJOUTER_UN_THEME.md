# Ajouter un thème (ou compléter un thème existant)

Ce guide s'adresse à toute l'équipe, **sans connaître le code** : il explique comment donner à un thème ses propres
images, sons et noms de monstres. Il suffit de déposer des fichiers dans un dossier, avec les bons noms.

## 1. En bref

1. Créer le dossier du thème : `src/assets/themes/<thème>/` (ex. `src/assets/themes/kpop/`).
2. Y déposer les fichiers, **avec exactement les noms du tableau** (§3). **Tout est facultatif** : ce qui manque est
   pris dans le thème par défaut, le jeu marche toujours.
3. Lancer `npm run themes:check` : il dit ce qui est fourni, ce qui manque et ce qui n'a pas la bonne taille.
4. Lancer le jeu (`npm run dev`), choisir le thème dans **Cosmétiques** et vérifier.

Identifiants des thèmes actuels (nom du dossier) et nom affiché dans le jeu :

| Dossier     | Nom en anglais | Nom en français      |
| ----------- | -------------- | -------------------- |
| `minecraft` | Blockcraft     | Blockcraft           |
| `kpop`      | Star Hunters   | Chasseuses d'étoiles |
| `pokemon`   | Creature Quest | Quête des créatures  |
| `spy`       | Secret Agent   | Agent secret         |

L'identifiant (nom du dossier) ne change jamais : il est écrit dans les sauvegardes des joueurs. Seul le nom affiché
change (ADR 0008).

**Priorité conseillée** : le `logo`. Le logo par défaut contient le mot « MINECRAFT » et s'affiche sur tout thème qui
n'a pas le sien (aujourd'hui : tous). Un logo neutre par thème retire la dernière marque visible à l'écran.

## 2. Formats acceptés

| Type   | Extensions                      | Conseils                                                                    |
| ------ | ------------------------------- | --------------------------------------------------------------------------- |
| Images | `.png`, `.gif`, `.jpg`, `.webp` | `.gif` pour un monstre animé ; fond transparent (PNG/GIF) pour les monstres |
| Sons   | `.mp3`, `.ogg`, `.wav`          | `.mp3` ou `.ogg` : bien plus légers que `.wav`                              |

**Les droits** : n'utiliser que des images et sons que l'équipe a créés, achetés, ou sous licence libre (CC0, ou CC-BY
en notant l'auteur). Jamais d'images ou de sons copiés d'un jeu ou d'un film (Pokémon, Minecraft…) : le jeu est
distribué, ce serait une contrefaçon.

## 3. Les fichiers d'un thème

Le nom compte, pas l'extension : `fond.png` ou `fond.jpg`, au choix.

### Images

| Fichier              | Rôle                                                      | Taille attendue (pixels) |
| -------------------- | --------------------------------------------------------- | ------------------------ |
| `fond`               | fond de l'écran principal                                 | 1920 × 1080              |
| `logo`               | logo au-dessus des cartes                                 | 960 × 360                |
| `dos-de-carte`       | dos des cartes du jeu Memory                              | 300 × 300                |
| `mobs/<emplacement>` | image d'un monstre (un par emplacement, liste ci-dessous) | 256 × 256                |

**Emplacements des monstres** : chaque monstre du thème prend la place d'un monstre du jeu. Le nom du fichier est
l'emplacement : par exemple `mobs/zombie.gif` est le monstre de ce thème qui remplace le Zombie.

| Groupe                  | Emplacements                                                                                                                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mobs ordinaires         | `blaze`, `bogged`, `breeze`, `creeper`, `drowned`, `enderman`, `evoker`, `ghast`, `guardian`, `hoglin`, `magma-cube`, `parched`, `phantom`, `piglin`, `pillager`, `skeleton`, `slime`, `spider`, `witch`, `zombie` |
| Coffres (jeu Rangement) | `chest`, `trapped-chest`, `barrel`, `bundle`, `shulker-box`, `ender-chest`                                                                                                                                         |
| Boss                    | `ender-dragon`, `herobrine`, `warden`, `wither`                                                                                                                                                                    |
| Mini-boss               | `creaking`, `elder-guardian`, `ravager`, `wither-skeleton`                                                                                                                                                         |

### Sons

| Fichier                             | Quand il est joué                                     |
| ----------------------------------- | ----------------------------------------------------- |
| `sons/clic`                         | clic sur un bouton                                    |
| `sons/coup`                         | bonne réponse (coup porté)                            |
| `sons/echec`                        | mauvaise réponse                                      |
| `sons/mort`                         | le joueur perd (plus de cœurs)                        |
| `sons/niveau`                       | niveau gagné                                          |
| `sons/notification`                 | coffre, succès                                        |
| `sons/carte-gauche`                 | carte suivante à gauche                               |
| `sons/carte-droite`                 | carte suivante à droite                               |
| `sons/musique-1`, `sons/musique-2`… | musiques de fond (autant que voulu, jouées au hasard) |
| `sons/mobs/<emplacement>-blesse`    | le monstre est touché                                 |
| `sons/mobs/<emplacement>-mort`      | le monstre est vaincu                                 |
| `sons/mobs/<emplacement>-cri`       | cri du monstre (jeu Memory)                           |

Exemple : `sons/mobs/zombie-blesse.mp3`, `sons/mobs/ender-dragon-mort.ogg`.

**Attention** : si le thème fournit l'image d'un monstre (`mobs/zombie.png`) mais pas ses sons, ce monstre est **muet**
(le jeu ne rejoue pas le cri du monstre d'origine, qui ne correspondrait pas à l'image). Pour qu'il fasse du bruit,
déposer ses sons `-blesse`, `-mort` et `-cri`. Les sons d'interface (clic, coup, échec…) gardent ceux d'origine s'ils manquent.

### Noms des monstres (`noms.json`)

Pour que le Zombie de ce thème s'appelle autrement, créer `noms.json` dans le dossier du thème. Deux formes :

```json
{ "zombie": "Démon de l'ombre", "ender-dragon": "Roi des démons" }
```

ou un nom par langue :

```json
{
    "fr": { "zombie": "Démon de l'ombre" },
    "en": { "zombie": "Shadow demon" }
}
```

Un monstre sans nom dans ce fichier garde son nom d'origine.

## 4. Exemple de dossier

```
src/assets/themes/kpop/
  fond.jpg
  logo.png
  dos-de-carte.png
  noms.json
  mobs/
    zombie.gif
    creeper.gif
    ender-dragon.gif
  sons/
    clic.mp3
    musique-1.mp3
    musique-2.mp3
    mobs/
      zombie-blesse.mp3
```

## 5. Vérifier : `npm run themes:check`

```bash
npm run themes:check                   # tous les thèmes
npm run themes:check -- --theme=kpop   # un seul thème
```

Exemple de résultat :

```
Thème « kpop » : 2 fichiers fournis sur 148
  ✗ taille : fond.jpg fait 1024×666, attendu 1920×1080
  ? ignoré par le jeu (nom ou extension non reconnus) : mobs/zombi.gif
  · manquants (remplacés par le thème par défaut) : 146
      logo
      …
```

- `✗ taille` : l'image sera affichée, mais redimensionnée (risque de flou ou de déformation) : la refaire à la bonne taille.
- `? ignoré` : nom mal écrit (ici `zombi` au lieu de `zombie`) ou extension non acceptée : le jeu ne l'utilise pas.
- `· manquants` : normal tant que le thème n'est pas complet.

Puis `npm run dev`, **Cosmétiques** (bouton en haut à gauche) → **Choix du thème** (la liste défile : faire glisser la
barre jaune pour voir les thèmes du bas), et regarder l'écran, une carte en
combat, le Memory, et écouter les sons.

## 6. Pour les développeurs

- Les fichiers sont trouvés au build par Vite (`import.meta.glob` dans `src/themes/themeFiles.js`) : rien à coder
  pour un fichier déposé. La liste des noms attendus est dans `src/themes/themeSpec.json` (lue par le jeu et par l'outil ;
  un test vérifie qu'ils restent d'accord).
- Créer un thème entièrement nouveau : §7 ci-dessous.
- Pourquoi ce fonctionnement : [ADR 0013](../adr/0013-fichiers-par-theme.md).

## 7. Créer un thème entièrement nouveau (développeur)

Un nouveau thème demande une petite entrée de code (son identifiant, son nom, ses compétences), puis des fichiers comme
ci-dessus. Exemple réel : l'entrée `spy` (sans fichier propre : elle utilise ceux du thème par défaut). Les thèmes
`fantasy` et `scifi`, créés ainsi en D-39, ont été retirés en D-57 (décision de l'équipe).

1. **Choisir un identifiant** court, en minuscules, sans espace (`ocean`). Il ne devra plus changer (sauvegardes).
2. **`src/constants/themes.js`**, dans `THEME_CONFIG` : copier l'entrée `spy` et changer :
    - `name` : le nom anglais, **neutre** (pas de marque, de jeu, de film ni de personne réelle) ;
    - `style.backgroundImage` : une image de `public/assets/themes/` (fond et vignette de départ) ;
    - `assets.logo`, `assets.cardBack` : garder ceux par défaut (`blockcraft_logo.png`, `memorycard.jpg`) tant que
      l'équipe n'a pas fourni `logo` et `dos-de-carte` dans le dossier du thème ;
    - `skills` : pour chacune des 7 compétences (`reading`, `math`, `writing`, `cleaning`, `memory`, `patterns`,
      `trivia`),
      un `name` (nom de la compétence dans ce thème) et un `boss`.
3. **Même fichier, `THEME_THUMBNAILS`** : ajouter `ocean: 'assets/themes/<image>'`. L'ordre de cet objet est l'ordre
   du choix des thèmes. Le nom affiché est pris dans `THEME_CONFIG` (il n'est écrit qu'une fois).
4. **Traductions** : dans `src/i18n/locales/fr.js` (et chaque autre langue), ajouter `themes.ocean.name` et les 6
   `themes.ocean.skills.<compétence>` (`docs/guides/AJOUTER_UNE_LANGUE.md` §7).
5. **`npm test`** dit ce qui manque :
    - `i18n` « mêmes clés que l'anglais » : une traduction oubliée ;
    - `themes.complete.test.js` : thème absent de la liste, ou image déclarée qui n'existe pas dans `public/` ;
    - deux snapshots s'enrichissent d'une entrée pour le nouveau thème (`themes.assets`, `i18n.data.english`) : relire
      l'ajout ; ceux qui figent toute la liste (`gameData.exports`, tiroir des cosmétiques) sont à mettre à jour avec
      `npx vitest run -u <fichier>`, en le signalant dans la PR.
6. **Fichiers propres** : créer `src/assets/themes/ocean/` et suivre les §1 à §5.
