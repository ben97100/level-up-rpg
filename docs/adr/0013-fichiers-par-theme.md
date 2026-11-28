# 0013 — Un dossier de fichiers par thème, un emplacement par monstre, le thème par défaut en secours

- Statut : Accepté
- Date : 2026-11-28

## Contexte

Mission Thèmes : « corriger images, jeux et sons qui ne changent pas », tailles standardisées, nouveaux thèmes, et un
guide pour ajouter un thème accessible à des non-techniques (D-39).

Mesuré par caractérisation (`themes.assets.test.js`) : seuls le fond, le logo et le dos des cartes de Memory dépendaient
du thème. Les images des monstres venaient toujours des monstres communs (`mobImage` les cherchait avant ceux du thème)
et aucun son ne dépendait du thème. Les thèmes autres que celui par défaut n'avaient aucun fichier propre, et il
manquait 4 fichiers déclarés.

Contraintes : l'équipe fournit les images et les sons (pas de copie d'œuvres protégées) ; la sauvegarde contient les
noms internes des monstres (`currentMob: "Zombie"`), qu'on ne peut pas changer sans migration (ADR 0008) ; ajouter un
fichier ne doit pas demander de coder ; le jeu doit marcher pendant qu'un thème est incomplet.

## Décision

- Chaque thème a un dossier **`src/assets/themes/<thème>/`** où l'on dépose des fichiers aux **noms fixes**
  (`fond`, `logo`, `dos-de-carte`, `mobs/<emplacement>`, `sons/…`, `noms.json`), décrits par
  `src/themes/themeSpec.json`. L'extension est libre parmi une liste (png, gif, jpg, webp ; mp3, ogg, wav).
- Les fichiers sont **trouvés au build** par Vite (`import.meta.glob`, `src/themes/themeFiles.js`) : déposer un fichier
  suffit.
- **Un emplacement par monstre**, nommé d'après le nom interne (`zombie`, `ender-dragon`) : la sauvegarde ne change pas ;
  le nom affiché vient de `noms.json` (par langue ou pour toutes).
- **Secours** : un fichier absent est remplacé par celui d'origine (thème par défaut, `public/assets/`). Le fichier du
  thème passe en premier partout : images des monstres (`mobImage`), fond, logo, dos des cartes, écran de chargement,
  sons d'interface, cris des monstres et musiques (`soundManager`, thème en cours `setSoundTheme`).
- **`npm run themes:check`** (`scripts/check-themes.js`, sans dépendance) liste par thème les fichiers fournis, manquants,
  de mauvaise taille et ignorés ; il lit les dimensions des PNG, GIF et JPEG.

## Conséquences

- Un non-technique complète un thème en déposant des fichiers, puis vérifie avec `npm run themes:check`
  (`docs/AJOUTER_UN_THEME.md`). Le jeu reste jouable à toute étape.
- Les fichiers d'un thème sont intégrés au build (adresses avec empreinte) : un fichier ajouté demande un nouveau build,
  comme le reste du code.
- 148 fichiers possibles par thème (dont 102 cris de monstres) : tous facultatifs ; un thème peut se limiter à un fond,
  un logo, une musique et quelques monstres.
- La liste des fichiers attendus est écrite une fois (JSON) mais lue par deux codes (le jeu, et l'outil Node qui ne peut
  pas importer les modules du jeu) : un test vérifie qu'ils donnent la même liste.
- `App.jsx` transmet le thème au gestionnaire de sons à chaque rendu (sans effet si le thème ne change pas) : effet de
  bord pendant le rendu, gardé car `App` dépasse déjà la longueur maximale (dette acceptée) ; noté dans D-39.
- Les noms internes restent ceux de Minecraft dans le code et dans les noms d'emplacements (`zombie`) ; ce qui est
  affiché devient propre à chaque thème. Leur neutralisation dans le code est suivie en D-30.
- **Un monstre remplacé n'a pas le cri de l'original (D-44)** : si un thème fournit l'image d'un monstre mais pas ses sons
  (`blesse`, `mort`, `cri`), ce monstre est **muet**, au lieu de jouer le cri du monstre d'origine sous l'image du thème.
  Les sons d'interface et les monstres que le thème ne remplace pas gardent le repli sur les sons d'origine. Choix
  écarté : repli total sur l'original (un Pokémon qui grogne comme un Zombie) ; silence total pour le thème (jeu sans retour
  sonore). Le thème qui veut un son pour son monstre le dépose, sans autre réglage.

## Alternatives écartées

- **Fichiers dans `public/` avec une liste écrite à la main** : le navigateur ne peut pas savoir si un fichier existe ;
  il aurait fallu tenir une liste à jour à chaque fichier ajouté (oublis, fichiers « fantômes »).
- **Monstres génériques par thème** (quelques images sans lien avec les emplacements) : plus simple, mais casse le lien
  avec la sauvegarde et la progression (boss et mini-boss par compétence).
- **Renommer les monstres dans la sauvegarde** : demande une migration de toutes les sauvegardes, pour un gain nul côté
  joueur.
- **Une configuration par thème en JavaScript** : demande de coder pour chaque fichier ajouté, contraire à l'objectif
  « non-technique ».
