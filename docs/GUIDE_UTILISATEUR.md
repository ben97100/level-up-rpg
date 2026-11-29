# Guide utilisateur : où trouver chaque feature

Ce document répond à : « Comment un utilisateur découvre-t-il et utilise-t-il chaque feature ajoutée ? ».
C'est un **index** : le mode d'emploi détaillé de chaque feature est déjà écrit pour les joueurs dans le
[README](../README.md) (une seule source, pour ne pas écrire deux fois la même chose), et pour l'équipe dans les
documents techniques indiqués ci-dessous.

## Les 4 features du sujet

| Feature | Où la trouver dans le jeu | Mode d'emploi pour le joueur | Pour l'équipe (technique) |
|---|---|---|---|
| **Performance** : démarrage instantané, écran de chargement avec pourcentage | automatique, à l'ouverture : « LOADING… », une barre et un pourcentage | [README, écran de chargement](../README.md#au-lancement--lécran-de-chargement) | [`PERFORMANCE.md`](PERFORMANCE.md) (`npm run perf:startup`), [ADR 0010](adr/0010-ecran-de-chargement.md), [runbook](RUNBOOK.md#lécran-de-chargement-reste-affiché) |
| **Rapport de bug** | **bouton rouge en forme d'insecte**, en bas à droite | [README, signaler un bug](../README.md#signaler-un-bug) | [`BUG_REPORTING.md`](BUG_REPORTING.md) (contact configurable, `npm run bug:server` pour tester la réception), [ADR 0012](adr/0012-rapport-de-bug.md) |
| **Traduction** | **roue dentée** en haut à gauche → **Language** (English, Français) | [README, changer de langue](../README.md#changer-de-langue) | [`guides/AJOUTER_UNE_LANGUE.md`](guides/AJOUTER_UNE_LANGUE.md), [ADR 0011](adr/0011-traduction-module-maison.md) |
| **Nouveau jeu : le trivia** | dernière carte du carrousel, **Tour du savoir** (Trivia) | [`guides/JOUER_AU_TRIVIA.md`](guides/JOUER_AU_TRIVIA.md) | [ADR 0014](adr/0014-trivia-reseau-et-secours.md), [`guides/AJOUTER_UN_JEU.md`](guides/AJOUTER_UN_JEU.md) |

## Fonctionnalité en plus

| Feature | Où la trouver dans le jeu | Mode d'emploi pour le joueur | Pour l'équipe (technique) |
|---|---|---|---|
| **Thèmes** (4 thèmes, barre de défilement, fichiers par thème ; en plus des 4 features, D-57) | **bouton violet en forme d'étincelles** en haut à gauche (Cosmétiques) → Choix du thème | [README, changer de thème](../README.md#changer-de-thème) | [`guides/AJOUTER_UN_THEME.md`](guides/AJOUTER_UN_THEME.md) (`npm run themes:check`), [`THEMES_CREDITS.md`](THEMES_CREDITS.md), [ADR 0013](adr/0013-fichiers-par-theme.md) |

## Si quelque chose ne marche pas

- Joueur ou parent : [README, dépannage](../README.md#dépannage).
- Équipe de garde : [`RUNBOOK.md`](RUNBOOK.md).
- Comprendre comment le code est organisé : [`ARCHITECTURE.md`](ARCHITECTURE.md).
