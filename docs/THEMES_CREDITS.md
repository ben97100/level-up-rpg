# Crédits des fichiers de thèmes

Chaque fichier qu'un thème apporte (images, sons, musiques, noms) doit avoir une **source** et une **licence**
connues. Voir [`docs/guides/AJOUTER_UN_THEME.md`](guides/AJOUTER_UN_THEME.md), partie « Les droits » : seuls sont
acceptés les fichiers créés par l'équipe, achetés, ou sous licence libre (CC0, ou CC-BY avec l'auteur noté).

Source, licence et auteur de chaque lot de fichiers : vérifiés sur la page d'origine quand c'était possible. Ce qui reste à confirmer est écrit tel quel.

## Thème `pokemon` (« Quête des créatures », D-42)

Dossier : `src/assets/themes/pokemon/`.

| Fichiers | Nombre | Source | Licence | Auteur | Traitement |
|---|---|---|---|---|---|
| `mobs/*.png` : 8 boss et mini-boss, 20 monstres, 6 coffres | 34 | [pokekalos.fr](https://www.pokekalos.fr) (site de fans) | **Non libre** : illustrations protégées (droits : The Pokémon Company, Nintendo, Game Freak) ; aucune licence de réutilisation vérifiée | Illustrations officielles des jeux ; auteur des images à confirmer | Recadrés et centrés en 256 × 256 px, fond transparent (script `resize_pokemon.py`, hors dépôt) |
| `sons/musique-1.mp3` | 1 | [« Stumble Around »](https://opengameart.org/content/stumble-around), OpenGameArt.org (publié le 2022-05-12) | **CC0** ([domaine public](http://creativecommons.org/publicdomain/zero/1.0/)) : réutilisation libre, mention non obligatoire | Zane Little Music | Converti de WAV (54,5 Mo) en MP3 (2,2 Mo) |
| `noms.json` (noms affichés des 34 monstres et coffres, `fr` et `en`) | 1 | Écrit par l'équipe, d'après les noms officiels français et anglais | Texte de l'équipe ; noms de personnages protégés (voir ci-dessous) | L'équipe | — |

**Correspondance emplacement → image** (choix de l'équipe) :

| Groupe | Emplacements |
|---|---|
| Boss | `ender-dragon`, `wither`, `warden`, `herobrine` |
| Mini-boss | `creaking`, `elder-guardian`, `ravager`, `wither-skeleton` |
| Monstres | `blaze`, `bogged`, `breeze`, `creeper`, `drowned`, `enderman`, `evoker`, `ghast`, `guardian`, `hoglin`, `parched`, `phantom`, `piglin`, `pillager`, `skeleton`, `slime`, `spider`, `witch`, `zombie`, `magma-cube` |
| Coffres (jeu Rangement) | `chest`, `trapped-chest`, `barrel`, `bundle`, `shulker-box`, `ender-chest` |

**Ce que le thème n'apporte pas** : fond, logo et dos de carte (ceux de `public/assets/themes/pokemon*` et du thème par
défaut), sons d'interface, sons des monstres. Les sons d'interface retombent sur ceux d'origine ;
les monstres remplacés par le thème sont **muets** (D-44, ADR 0013).

> **Point de vigilance (soutenance)** : ces images sont des illustrations officielles de Pokémon, reprises d'un site de
> fans. Elles sont protégées par le droit d'auteur, et le guide des thèmes interdit de copier des images d'un jeu
> (« Pokémon, Minecraft… »). Deux issues : les remplacer par des images libres (CC0, CC-BY), ou présenter ce thème
> comme une démonstration technique du système de thèmes, non distribuée, et le justifier. La musique, elle, est libre.

## Autres thèmes

Aucun fichier propre pour le moment : `minecraft`, `kpop`, `spy`, `fantasy`, `scifi` utilisent les fichiers du thème
par défaut et ceux de `public/assets/themes/`.
