# 0017 — CSP ajoutée au build et règles de sécurité de la fenêtre Electron

- Statut : Accepté
- Date : 2026-11-30

## Contexte

D-26 avait été accepté tant que le jeu ne chargeait rien d'extérieur : `nodeIntegration: false` et
`contextIsolation: true` suffisaient. Le trivia (D-43, ADR [0014](0014-trivia-reseau-et-secours.md)) a ajouté la
première source extérieure (Open Trivia DB), et le rapport de bug (D-22) envoie des données vers une adresse
configurable et ouvre des liens `mailto:`. L'exe Electron, lui, acceptait toute nouvelle fenêtre, toute navigation et
toute demande de permission.

Contraintes :

- l'exe charge `dist/index.html` depuis le disque (`file://`) : pas de serveur pour envoyer des en-têtes HTTP ;
- `index.html` contient un script inline (titre traduit au démarrage, D-23) et un `<style>` (écran de chargement, D-24) ;
- la capture du rapport de bug (`html-to-image`) crée des styles et un `<base>` dans la page ;
- le serveur de dev de Vite injecte des scripts inline (rechargement à chaud) ;
- l'adresse des rapports est connue au build seulement (`VITE_BUG_REPORT_URL`).

## Décision

1. **CSP en balise `<meta>`, ajoutée au build par un plugin Vite** (`scripts/cspPlugin.js`) : la même politique vaut
   pour l'exe et pour un hébergement web. Le script inline est autorisé par son **empreinte SHA-256, calculée au
   build** ; les styles gardent `'unsafe-inline'` ; `connect-src` liste Open Trivia DB et l'origine de
   `VITE_BUG_REPORT_URL`. Pas de CSP en dev.
2. **Règles de la fenêtre Electron dans un module à part** (`electron/security.js`), en fonctions qui reçoivent ce
   dont elles ont besoin (comme le reste du projet, ADR [0003](0003-injection-par-parametre.md)) : nouvelles fenêtres
   refusées (`mailto:` confié au système), navigation hors du jeu bloquée, permissions limitées au micro et au plein
   écran. `main.js` ne fait que les brancher.
3. **Process principal en modules ES** (`electron/main.js`, `electron/security.js`, demande de l'équipe) : le dépôt
   est en `"type": "module"`, un `.js` y est un module ES ; `import`/`export` et `import.meta.dirname` remplacent
   `require` et `__dirname` (Electron 45 charge un `main` en module ES). Un seul style de modules dans le dépôt, et les
   règles s'importent dans les tests comme le reste du code.

## Conséquences

- Positif : un script injecté ou un appel vers un domaine inconnu est bloqué par le navigateur ; la fenêtre ne peut
  plus quitter le jeu ni ouvrir de fenêtre ; les règles Electron sont testées (avant : aucun test du process principal).
  L'e-mail de secours du rapport de bug a un chemin propre dans l'exe (`shell.openExternal`).
- Un test e2e (`csp.spec.js`) échoue si le jeu provoque une violation : une nouvelle dépendance réseau ne peut pas
  être ajoutée sans mettre la politique à jour (`docs/SECURITE.md` §2).
- Négatif : `'unsafe-inline'` reste pour les styles ; pas de CSP en dev (une violation ne se voit qu'avec le build ou
  les e2e) ; la fenêtre Electron réelle n'est pas testée dans la CI (vérification à la main, `docs/SECURITE.md` §4).
- Le dossier `electron/` reste hors d'ESLint et de la mesure de couverture (comme `scripts/`) : ses tests existent,
  mais ne comptent pas dans le seuil de la CI.

## Alternatives écartées

- **En-têtes HTTP par la session Electron** (`session.webRequest.onHeadersReceived`) : ne couvre que l'exe, pas un
  hébergement web ni `vite preview` (donc pas les e2e) ; politique à deux endroits.
- **CSP écrite à la main dans `index.html`** : s'appliquerait aussi en dev (rechargement à chaud cassé), et
  l'empreinte du script serait à recalculer à la main à chaque modification.
- **`'unsafe-inline'` pour les scripts** : plus simple, mais retire l'essentiel de la protection.
- **Supprimer `'unsafe-inline'` des styles** : demande de sortir le `<style>` d'`index.html` et de remplacer
  `html-to-image` (capture du rapport de bug) ; coût élevé pour un gain faible (un style injecté n'exécute rien).
- **Garder CommonJS en `.js`** (avec un `electron/package.json` `{"type": "commonjs"}`) : aucun changement de code,
  mais deux styles de modules et un fichier de configuration de plus.
- **`preload` avec un pont IPC** : inutile aujourd'hui, la page n'a besoin d'aucune fonction de Node.
