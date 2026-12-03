# Tests e2e : le jeu dans un vrai navigateur (`npm run test:e2e`)

Les tests e2e (« de bout en bout ») jouent le jeu comme un joueur, dans Chromium : ils cliquent, tapent une réponse,
rechargent la page. Ils complètent les tests unitaires et de caractérisation (Vitest, `npm test`) au sommet de la
pyramide de tests (D-53). Décision et alternatives : [ADR 0016](adr/0016-tests-e2e-playwright.md).

## 1. À quoi ils servent

Les tests Vitest tournent dans **jsdom**, un faux navigateur : il n'y a ni rendu réel, ni CSS, ni chargement d'images,
ni vrai `localStorage` entre deux pages. Les e2e vérifient ce que jsdom ne voit pas, sur le **build de production** :

| Fichier | Parcours | Ce qui est vérifié |
|---|---|---|
| `src/tests/e2e/demarrage.spec.js` | ouvrir le jeu | l'écran de chargement est dans le HTML livré, l'écran principal s'affiche avec 7 cartes, aucune erreur JavaScript ; boutons Réglages et Rapport de bug visibles |
| `src/tests/e2e/combat.spec.js` | combat de maths | la bonne réponse fait baisser les PV du monstre ; après rechargement, les PV sont les mêmes (sauvegarde réelle) |
| `src/tests/e2e/langue.spec.js` | Réglages → Français | le jeu passe en français (`<html lang="fr">`), le choix reste après rechargement |
| `src/tests/e2e/rapport-bug.spec.js` | bouton insecte → Envoyer | le rapport part vers l'adresse configurée, avec description, capture d'écran, sauvegarde et journal ; si l'envoi est refusé, JSON et PDF sont téléchargés (D-96) |
| `src/tests/e2e/csp.spec.js` | ouvrir le jeu, capture du rapport, appels réseau | le build porte la CSP et rien n'est bloqué ; un appel vers un domaine non autorisé est bloqué ([`SECURITE.md`](SECURITE.md), D-26) |

## 2. Pourquoi Playwright

Il lance le navigateur, attend tout seul que les éléments apparaissent, intercepte le réseau et garde une trace
(captures, film des actions) quand un test échoue. Détail des choix : [ADR 0016](adr/0016-tests-e2e-playwright.md).

## 3. Installer et lancer

Une seule fois par machine (Chromium, environ 100 Mo, rangé dans le cache de l'utilisateur, pas dans le dépôt) :

```bash
npm ci
npx playwright install chromium
```

Puis :

```bash
npm run test:e2e                          # tous les parcours (environ 20 s)
npx playwright test src/tests/e2e/combat.spec.js   # un seul fichier
npx playwright test --headed              # voir le navigateur pendant les tests
npx playwright test --ui                  # interface pas à pas
npm run test:e2e:report                   # rouvrir le dernier rapport HTML
```

Playwright construit lui-même le jeu dans `dist-e2e/` et le sert sur le port 4190 (`playwright.config.js`) : rien à
lancer avant. Ce build ne diffère du build normal que par l'adresse de réception des rapports de bug (une fausse
adresse, `bug-report.e2e.invalid`, interceptée par le test : rien ne sort de la machine).

`npm test` ne lance **pas** les e2e (ADR 0016) : il reste rapide et sans navigateur. La CI lance les deux.

## 4. Lire le résultat

- **Console** : une ligne par test, puis `5 passed` ou la liste des échecs avec la ligne du test et l'élément attendu.
- **Rapport HTML** (`playwright-report/`) : s'ouvre seul en local quand un test échoue. Pour chaque échec : l'erreur,
  une capture d'écran et une **trace** (actions, page à chaque étape, réseau, console), à ouvrir avec
  `npx playwright show-trace test-results/<test>/trace.zip`.
- **En CI** : job `e2e` du workflow `CI`. En cas d'échec, l'artefact **playwright-report** contient le rapport et les
  traces (télécharger, dézipper, `npx playwright show-report playwright-report`). En CI, un test qui échoue est
  relancé une fois ; s'il passe au second essai, il est marqué *flaky* (instable) : à corriger quand même.

## 5. Écrire un nouveau parcours

Créer `src/tests/e2e/<parcours>.spec.js` sur ce modèle (les tests e2e sont rangés avec les autres tests depuis D-58) :

```js
import { test, expect } from '@playwright/test';
import { openGame, prepareGame } from './helpers.js';

test('ce que le joueur fait et ce qu’il doit voir', async ({ page }) => {
    const errors = await prepareGame(page); // hasard fixé, Open Trivia DB bloqué, erreurs collectées
    await openGame(page); // attend l'écran principal
    await page.getByRole('button', { name: 'Calculate!' }).click();
    await expect(page.getByText(/=\s*\?$/)).toBeVisible();
    expect(errors).toEqual([]);
});
```

Bonnes pratiques :

- **Attendre un élément, jamais un délai fixe** : `await expect(...).toBeVisible()` attend tout seul (5 s par défaut) ;
  `page.waitForTimeout(...)` rend les tests lents et instables.
- **Chercher comme le joueur** : par rôle et texte (`getByRole('button', { name: … })`, `getByText`, `getByAltText`),
  plutôt que par classes CSS. Quelques boutons n'ont qu'une icône : ils sont trouvés par leur icône
  (`button:has(svg.lucide-bug)`).
- **Textes** : le jeu démarre en anglais (`locale: 'en-US'`). En français, une espace insécable peut précéder « ! » :
  écrire `/Calculer\s*!/`.
- **Chaque test part d'un navigateur neuf** (sauvegarde vide) : un test ne dépend jamais d'un autre.
- **Hasard** : `prepareGame` fixe `Math.random` à 0 avant le démarrage (comme les tests unitaires, ADR 0003). Les
  questions sont donc prévisibles, mais mieux vaut lire la question à l'écran (voir `solveMath` dans `helpers.js`).

## 6. Limites

- **Chromium seulement** : ni Firefox ni Safari (le jeu vise Chrome et l'exe Electron, même moteur).
- **Pas l'exe Electron** : les e2e testent le build web ; l'exe est construit par la CI (`windows-build`) mais pas joué.
- **Ni son ni micro** : les parcours ne vérifient pas l'audio ni la reconnaissance vocale.
- **4 parcours** : les autres mini-jeux, les thèmes, les succès et les profils restent couverts par Vitest seulement.
- Le parcours « rapport de bug » dure une dizaine de secondes : la capture d'écran (`html-to-image`) est lente dans
  Chromium sans GPU ; le test vérifie que le bouton d'envoi attend la capture (D-55), puis envoie.
- Le job `e2e` n'est pas encore un check requis pour fusionner (à rendre requis quand il est stable : `docs/CI.md`).
