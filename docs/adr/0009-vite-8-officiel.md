# 0009 — Vite 8 officiel plutôt que `rolldown-vite`

- Statut : Accepté
- Date : 2026-11-27

## Contexte

Le projet reçu remplaçait Vite par `rolldown-vite@7.2.5`, à deux endroits de `package.json` : un alias
(`"vite": "npm:rolldown-vite@7.2.5"`) et un bloc `overrides` qui imposait la même version à Vitest et à
`@vitejs/plugin-react` (D-25). `rolldown-vite` était une préversion expérimentale : Vite 7 avec le bundler Rolldown à la
place de esbuild + Rollup.

Conséquences de ce choix :

- dépendance du build à un paquet expérimental, publié à part de Vite ;
- consigne fragile dans le RUNBOOK : « ne pas mettre à jour `vite` seul », sinon l'alias et `overrides` divergent ;
- Vite 8 est sorti depuis, stable, et utilise Rolldown en standard : `rolldown-vite` n'apporte plus rien.

Compatibilité vérifiée : Vitest 5.1 accepte `vite ^6.4.0 || ^7.0.0 || ^8.0.0` ; `@vitejs/plugin-react` accepte Vite 8
à partir de la 5.2.0 (la 5.1.1 installée s'arrêtait à Vite 7 : `npm ls` signalait l'installation `invalid`).

## Décision

On utilise **`vite@^8.4.0` officiel**, on supprime le bloc `overrides`, et on passe `@vitejs/plugin-react` en `^5.2.0`.
`vite.config.js` et le code de l'application ne changent pas.

## Conséquences

- Même bundler (Rolldown) qu'avant, mais sur une version stable et maintenue ; Vite se met à jour comme n'importe quelle
  dépendance, sans `overrides`.
- Mesures (avant → après) : 1010 tests identiques et verts (998 + 12 `it.fails`), couverture lignes 96,04 → 96,05 %,
  bundle JS gzip 109,12 → 108,83 kB, CSS gzip 10,94 → 9,85 kB, build 1,17 → 1,21 s.
- Le CSS est plus petit parce que Vite 8 le minifie avec Lightning CSS. Les tests ne vérifient pas l'apparence : un
  contrôle visuel (thèmes, animations, bordures) dans `npm run dev` et `npm run electron:dev` fait partie de la validation.
- Vite 8 exige Node `^20.19.0 || >=22.12.0` : compatible avec Node 22 imposé par le projet et la CI.
- Pas de nouvelle dette créée par ce choix. Les vulnérabilités restantes des outils (Electron, electron-builder, ESLint)
  sont suivies en D-31.

## Alternatives écartées

- **Rester sur `rolldown-vite@7.2.5`** : paquet expérimental figé, sans intérêt depuis Vite 8, et qui oblige à garder
  `overrides`.
- **Revenir à Vite 7 classique (esbuild + Rollup)** : changerait de bundler pour revenir en arrière, sans gain.
- **`@vitejs/plugin-react` 6.x** : demande des dépendances en plus (`oxc-transform-react`, plugin Babel pour Rolldown)
  et change la chaîne de transformation JSX. La 5.2.0 suffit pour Vite 8 et reste dans la même version majeure.
