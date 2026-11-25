# 0007 — Un journal central (`logger.js`), pas de `console` en direct

- Statut : Accepté
- Date : 2026-11-25

## Contexte

Le jeu écrivait ses messages avec `console.log`, `console.warn` et `console.error`, 27 fois, dans 4 fichiers
(micro, sauvegarde, plein écran, combat) (D-17). Deux problèmes :

- rien n'était gardé : une fois la console fermée, les messages étaient perdus ;
- la feature « bug report » doit joindre les **logs** au rapport : il fallait un endroit qui les garde.

## Décision

**Un seul module écrit dans la console** : `src/utils/logger.js`. Les autres utilisent le journal :

```js
import { logger, getRecentLogs } from '../utils/logger';

logger.warn('[saveRepository] « heroSkills_v23_p1 » illisible…'); // écrit dans la console ET garde le message
getRecentLogs(); // → [{ level: 'warn', message: '…', time: 1764000000000 }, …] (les 200 derniers)
```

- 4 niveaux, comme la console : `debug`, `log`, `warn`, `error`. Même texte, même niveau qu'avant.
- Injectable, comme l'horloge et le hasard (ADR 0003) : `createLogger({ sink, clock, max })` — où écrire,
  quelle heure noter, combien de messages garder.
- Une règle ESLint `no-console` interdit `console` ailleurs que dans `logger.js` (et dans les tests).

## Conséquences

- Les derniers messages sont disponibles pour le bug report (`getRecentLogs()`).
- La console affiche exactement les mêmes messages qu'avant : rien ne change pour le joueur ni pour les tests existants.
- Le lecteur audio (ADR 0005) utilise ce journal par défaut : ses erreurs sont aussi gardées.
- Limite : la mémoire est perdue au rechargement de la page (pas de sauvegarde des logs) ; 200 messages au plus.

## Alternatives écartées

- **Une bibliothèque** (`loglevel`, `pino`…) : une dépendance de plus pour 30 lignes de code ; elle ne garde pas
  les messages en mémoire sans configuration.
- **Garder `console`** et remplacer `console.log` au démarrage : réglage global caché, que le protocole Code Wash
  demande d'éviter, et qui toucherait aussi les messages des bibliothèques.
- **Sauvegarder les logs dans `localStorage`** : utile plus tard pour le bug report, mais ajoute une clé au format
  de sauvegarde ; pas nécessaire pour l'instant.
