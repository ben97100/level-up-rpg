# 0016 — Tests e2e avec Playwright, dans une commande séparée

- Statut : Accepté
- Date : 2026-11-29

## Contexte

La pyramide de tests du sujet va des tests unitaires aux tests d'interface de bout en bout, et les règles de l'équipe
demandent « au moins des e2e » (D-53). Le projet a 1490 tests Vitest, dont des parcours du jeu complet
(`App.*.test.jsx`, `bugReport.flow.test.jsx`), mais tous tournent dans **jsdom** : pas de rendu réel, pas de CSS, pas
de chargement d'images, pas de build de production. Un défaut de build, de chargement, de CSS qui masque un bouton ou
de sauvegarde entre deux pages passerait.

Contraintes : rester simple à lancer (une commande), tourner dans la CI du miroir (Ubuntu, ADR 0015), ne pas
ralentir `npm test`, et pouvoir rendre le jeu prévisible (hasard) et indépendant d'Internet (Open Trivia DB).

## Décision

On utilise **Playwright Test** (`@playwright/test`, dépendance de développement), avec **Chromium** seulement, dans un
dossier `e2e/` à la racine et une commande **séparée**, `npm run test:e2e`. Les tests jouent un build de production
dédié (`dist-e2e/`, servi par `vite preview`), dont seule l'adresse de réception des rapports de bug change. La CI les
lance dans un job `e2e` à part, d'abord non requis.

`npm test` ne lance que Vitest (décision de l'équipe) : il reste rapide (aucun navigateur à installer) ; « une seule
commande » vaut pour la suite unitaire et de caractérisation, les e2e ont la leur.

Mise à jour D-58 (2026-11-29) : le dossier est désormais `src/tests/e2e/`, à côté de `src/tests/unit/` et
`src/tests/characterisation/` (décision de l'équipe) ; Vitest l'exclut toujours, et la couverture ignore `src/tests/`.

## Conséquences

- 4 parcours (démarrage, combat avec sauvegarde, langue, rapport de bug), 5 tests, environ 20 s en local.
- Une dépendance de développement en plus (aucune vulnérabilité ajoutée à `npm audit`) et un navigateur à installer
  une fois (`npx playwright install chromium`, environ 100 Mo hors dépôt ; `--with-deps` en CI).
- `vite.config.js` exclut `e2e/` de Vitest ; ESLint ignore les dossiers produits (`dist-e2e`, `playwright-report`,
  `test-results`), aussi ajoutés au `.gitignore`.
- En CI, un test qui échoue est relancé une fois (marqué *flaky* s'il passe) ; rapport et traces en artefact.
- L'écriture des tests a révélé un défaut : un rapport envoyé avant la fin de la capture part sans capture, sans
  avertissement (D-55).
- Les e2e ne couvrent ni l'exe Electron, ni le son, ni le micro.

## Alternatives écartées

- **Cypress** : plus lourd (application à part, son propre lanceur), Chromium et Electron intégrés dont on n'a pas
  besoin ; l'interception réseau et l'attente automatique de Playwright suffisent.
- **Mode navigateur de Vitest** : il s'appuie lui-même sur Playwright, et mélangerait tests unitaires et e2e dans
  `npm test`, qui deviendrait lent et demanderait un navigateur.
- **Pilotage maison de Chrome** (comme `perf:startup` et `perf:fps`) : pas d'attente automatique, pas d'assertions,
  pas de rapport ni de trace ; il faudrait réécrire un lanceur de tests.
- **Puppeteer** : bibliothèque de pilotage sans lanceur de tests ni rapport ; il faudrait l'associer à Vitest et
  réécrire l'attente des éléments.
