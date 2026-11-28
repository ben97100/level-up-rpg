# Ajouter un thème (ou compléter un thème existant)

Ce guide s'adresse à toute l'équipe, **sans connaître le code** : il explique comment donner à un thème ses propres
images, sons et noms de monstres. Il suffit de déposer des fichiers dans un dossier, avec les bons noms.

## 1. En bref

1. Créer le dossier du thème : `src/assets/themes/<thème>/` (ex. `src/assets/themes/kpop/`).
2. Y déposer les fichiers, **avec exactement les noms du tableau** (§3). **Tout est facultatif** : ce qui manque est
   pris dans le thème par défaut, le jeu marche toujours.
3. Lancer `npm run themes:check` : il dit ce qui est fourni, ce qui manque et ce qui n'a pas la bonne taille.
4. Lancer le jeu (`npm run dev`), choisir le thème dans **Cosmétiques** et vérifier.

Identifiants des thèmes actuels (nom du dossier) : `minecraft`, `kpop`, `pokemon`, `spy`.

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

Puis `npm run dev`, **Cosmétiques** (bouton en haut à gauche) → **Choix du thème**, et regarder l'écran, une carte en
combat, le Memory, et écouter les sons.

## 6. Pour les développeurs

- Les fichiers sont trouvés au build par Vite (`import.meta.glob` dans `src/themes/themeFiles.js`) : rien à coder
  pour un fichier déposé. La liste des noms attendus est dans `src/themes/themeSpec.json` (lue par le jeu et par l'outil ;
  un test vérifie qu'ils restent d'accord).
- **Créer un thème entièrement nouveau** (nouvel identifiant) demande aussi une entrée dans `src/constants/themes.js`
  (`THEME_CONFIG`, `THEMES_LIST`) et la traduction des noms de compétences du thème dans chaque langue (clés
  `themes.<thème>.skills.*`, voir `docs/AJOUTER_UNE_LANGUE.md` §7) ; le dossier d'images reste le même principe.
- Pourquoi ce fonctionnement : [ADR 0013](adr/0013-fichiers-par-theme.md).
