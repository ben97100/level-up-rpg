# 0011 — Traduction : un module maison, un fichier par langue

- Statut : Accepté
- Date : 2026-11-27

## Contexte

Mission Traduction (D-23) : un bouton et une liste des langues, une langue en plus, **aucun texte en dur**, et ajouter une
langue doit être « trivial ». Les textes du jeu sont en anglais, écrits directement dans une vingtaine de composants
(~67 textes), dans les données (~120 : succès, compétences, difficultés) et dans le contenu pédagogique (~110 mots à lire
et à épeler, reconnaissance vocale réglée sur `en-US`).

Choix de l'équipe : traduire l'interface **et** les mots, ajouter le **français**, garder l'**anglais par défaut** (aucun
changement pour les joueurs actuels).

Contraintes : des centaines de tests affichent des composants seuls (sans contexte autour) et vérifient des textes anglais ;
le jeu doit rester testable sans navigateur (ADR 0003) ; aucune donnée de sauvegarde existante ne doit changer.

## Décision

Un petit module `src/i18n/`, sans dépendance :

- **un fichier par langue** dans `src/i18n/locales/` (`{ code, name, messages }`), découvert automatiquement
  (`import.meta.glob`) : ajouter une langue = ajouter un fichier, sans toucher au code ;
- `translate(langue, clé, valeurs)` : fonction pure ; `{valeur}` remplacée ; clé absente d'une langue → texte anglais ;
  absente partout → la clé elle-même (visible, donc repérable) ;
- `I18nProvider` (langue lue dans la sauvegarde, changée et sauvegardée, `<html lang>` mis à jour), `useT()` et
  `useLanguage()` ; **sans fournisseur, la langue est l'anglais** ;
- langue sauvegardée dans une nouvelle clé `language_v1`, commune aux 3 profils, via `saveRepository` ; inconnue → anglais,
  avec un avertissement ;
- l'écran de `index.html` (avant le JavaScript) lit lui-même `language_v1` pour afficher son titre traduit.

Des tests empêchent les oublis : chaque langue a exactement les mêmes clés que l'anglais, les mêmes `{valeurs}`, aucun
texte vide, et un titre de chargement dans `index.html`.

Le travail est découpé en 4 PR : socle et Réglages (PR 1), composants avec un test qui refuse les textes en dur (PR 2),
données (PR 3), mots et reconnaissance vocale (PR 4).

## Conséquences

- Ajouter une langue : copier `en.js`, traduire, ajouter le titre de chargement dans `index.html`
  (`docs/AJOUTER_UNE_LANGUE.md`) ; `npm test` signale ce qui manque.
- Les tests existants qui affichent un composant seul restent valables tels quels (anglais par défaut) ; les tests de
  caractérisation de D-23 le vérifient.
- La langue est la même pour les 3 profils (un appareil = une famille) ; elle survit à la réinitialisation d'un profil.
- Pas de gestion avancée (pluriels selon la langue, formats de date ou de nombre) : le jeu n'en a pas besoin aujourd'hui ;
  à revoir si une langue l'exige.
- Les noms propres des mobs et des boss ne sont pas traduits : ce sont des noms ; leur neutralisation est suivie en D-30.
  Mise à jour D-39 PR 2 (2026-11-28) : les noms des thèmes, devenus des noms neutres descriptifs (« Space Odyssey »),
  sont traduits (clés `themes.<thème>.name`).
- Le titre de chargement de `index.html` est recopié depuis les fichiers de langue (le HTML ne lit pas les modules JS) ;
  un test vérifie qu'ils restent identiques.

## Alternatives écartées

- **react-i18next (+ i18next)** : la référence, avec pluriels, formats et détection de langue ; mais deux dépendances,
  une configuration et un fournisseur obligatoire dans tous les tests, pour des besoins que le jeu n'a pas (textes simples,
  une seule valeur à remplacer). Le module maison tient en ~40 lignes et se teste entièrement.
- **Fichiers JSON** au lieu de modules JS : pas de commentaire possible pour guider les traducteurs, et rien de plus simple
  à éditer pour un non-technique.
- **Clés imbriquées** (`{ settings: { title } }`) : plus difficiles à comparer entre langues et à rechercher dans le code ;
  des clés à plat (`'settings.title'`) se retrouvent d'une simple recherche.
- **Langue par profil** : chaque enfant pourrait choisir la sienne, mais il faudrait changer le format de la sauvegarde des
  profils ; une clé à part ne touche à rien d'existant.
- **Langue du navigateur au premier lancement** : écartée par l'équipe pour ne rien changer aux joueurs actuels.
