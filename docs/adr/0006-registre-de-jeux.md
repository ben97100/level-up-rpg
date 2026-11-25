# 0006 — Un registre de jeux : fiches de règles dans le domaine, composants à part

- Statut : Accepté
- Date : 2026-11-25

## Contexte

Les 6 mini-jeux (Lecture, Maths, Écriture, Nettoyage, Memory, Simon) étaient reconnus par leur nom partout :
`config.id === 'memory'`, `skillId === 'cleaning'`… dans 8 fichiers (carte, combat, sauvegarde, auras, questions, coups, mobs).
Ajouter un jeu obligeait à modifier tous ces fichiers (D-06, issue #14), ce qui bloquait la mission « nouveau jeu ».

## Décision

Deux registres, rangés selon l'ADR 0004 :

1. **Les règles** de chaque jeu dans `src/domain/games.js` : une fiche en données pures, qui ne contient que
   ce qui change par rapport aux règles par défaut (`DEFAULT_RULES`).

    ```js
    memory: { mobKind: 'friendly', instantDefeat: true, damageFeedback: false, endsBattleOnWin: true, ... },
    ```

    Le code lit la fiche au lieu de tester le nom : `gameRules(id).instantDefeat`.

2. **Les composants** dans `src/components/skills/games/registry.js` : nom du jeu → composant affiché en combat.
   Tous reçoivent les mêmes props et appellent eux-mêmes leur hook (`battles.jsx`). `SkillCard` affiche le bon
   composant avec `GameSlot`.

## Conséquences

- Ajouter un jeu : sa fiche, son composant, sa carte dans `SKILL_DATA` et son nom dans les thèmes.
  Aucun fichier du cœur (combat, sauvegarde, carte) à modifier. Prouvé par un test qui ajoute un faux jeu
  (`src/tests/newGame.test.jsx`). Guide : `docs/AJOUTER_UN_JEU.md`.
- `SkillCard.jsx` : 295 → 122 lignes, plus aucun avertissement ESLint.
- L'état d'un mini-jeu est créé à l'entrée en combat et effacé à la sortie (son hook est dans son composant).
- Limite : `QuestionBox` choisit encore l'affichage selon le **type de question** (images pour l'écriture,
  texte entendu pour la lecture), pas selon le jeu.

## Alternatives écartées

- **Un seul registre** (règles + composant dans le même fichier) : le domaine (combat, sauvegarde) dépendrait de
  React, ce que l'ADR 0004 interdit.
- **Garder les `if` sur le nom du jeu** : chaque nouveau jeu touche 8 fichiers, avec un risque d'oubli.
- **Tout mettre dans `SKILL_DATA`** (`constants/gameData.jsx`) : ce fichier mélange déjà données et configuration (D-10).
