# Sécurité du jeu : CSP et fenêtre Electron

Ce document décrit les protections du jeu dans le navigateur et dans l'exe Electron (D-26, ADR
[0017](adr/0017-csp-au-build-et-durcissement-electron.md)) : ce qu'elles bloquent, comment autoriser un nouveau
domaine, comment vérifier que rien n'est cassé, et leurs limites.

Le serveur de test des rapports de bug a ses propres protections : [`BUG_REPORTING.md`](BUG_REPORTING.md) §3 (D-61).

## 1. Ce qui est protégé

Le jeu est une page web locale, sans compte ni serveur. Le risque principal est qu'un contenu venu de l'extérieur (une
question de l'API du trivia, un jour une autre source) fasse exécuter du code, ou que la page sorte du jeu (autre site,
nouvelle fenêtre, accès à la caméra…). Deux couches s'en occupent :

| Couche                                     | Où                     | Ce qu'elle fait                                                                |
| ------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------ |
| **CSP** (politique de sécurité du contenu) | `scripts/cspPlugin.js` | dit au navigateur quels scripts, styles, images et adresses réseau sont permis |
| **Règles de la fenêtre Electron**          | `electron/security.js` | pas de nouvelle fenêtre, pas de navigation hors du jeu, permissions limitées   |

Déjà en place avant D-26 : `nodeIntegration: false` et `contextIsolation: true` (la page n'a pas accès à Node), pas de
`dangerouslySetInnerHTML` ni d'`eval` dans le code du jeu, textes du trivia décodés sans être lus comme du HTML.

## 2. La CSP

### Où elle est produite

Un plugin Vite (`scripts/cspPlugin.js`, branché dans `vite.config.js`) ajoute au **build seulement** une balise
`<meta http-equiv="Content-Security-Policy">` en tête de `dist/index.html`. Une balise `<meta>` plutôt qu'un en-tête
HTTP : l'exe Electron charge un fichier local, sans serveur pour envoyer des en-têtes.

`npm run dev` n'a **pas** de CSP : le rechargement à chaud de Vite injecte des scripts inline. Pour voir la CSP :
`npm run build && npm run preview`, puis regarder le `<head>` de la page.

### La politique, ligne par ligne

| Directive     | Valeur                                              | Pourquoi                                                                                                              |
| ------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `default-src` | `'self'`                                            | par défaut, seulement les fichiers du jeu                                                                             |
| `script-src`  | `'self'` + empreinte `sha256-…`                     | le bundle, et le petit script inline d'`index.html` (titre traduit au démarrage) par son empreinte, calculée au build |
| `style-src`   | `'self' 'unsafe-inline'`                            | le `<style>` de l'écran de chargement, et ceux que crée `html-to-image` pendant la capture                            |
| `img-src`     | `'self' data: blob:`                                | images du jeu ; capture d'écran (`data:`) ; téléchargement du rapport (`blob:`)                                       |
| `font-src`    | `'self' data:`                                      | la police VT323 du dépôt ; police intégrée à la capture                                                               |
| `connect-src` | `'self' https://opentdb.com` + adresse des rapports | API du trivia (D-43) ; origine de `VITE_BUG_REPORT_URL` si elle est donnée au build                                   |
| `object-src`  | `'none'`                                            | pas de plugins (Flash, PDF intégré…)                                                                                  |
| `base-uri`    | `'self'`                                            | pas de `<base>` vers un autre site (`'self'` et pas `'none'` : `html-to-image` en pose un pour la capture)            |
| `form-action` | `'none'`                                            | aucun formulaire n'est envoyé vers une adresse                                                                        |

Le script de démarrage d'`index.html` peut être modifié librement : son empreinte est recalculée à chaque build.

### Autoriser un nouveau domaine

1. Le jeu appelle un nouveau service (ex. une deuxième API de questions) : ajouter son origine (`https://hôte`, sans
   chemin) à `CONNECT_ORIGINS` dans `scripts/cspPlugin.js`.
2. Le nouveau contenu n'est pas un appel réseau (image, police, son hébergés ailleurs) : préférer une copie dans le
   dépôt. Sinon, ajouter une directive dans `buildCsp` (ex. `img-src`), avec un commentaire qui dit pourquoi.
3. Mettre à jour le test `src/tests/unit/security/cspPlugin.test.js` (texte de la politique) et le tableau ci-dessus.
4. Lancer `npm run test:e2e` : `csp.spec.js` échoue si le jeu provoque une violation.

L'adresse des rapports de bug n'est pas à ajouter : elle est lue dans `VITE_BUG_REPORT_URL` au build.

## 3. La fenêtre Electron

`electron/security.js` contient les règles, en fonctions testables sans Electron ; `electron/main.js` les branche
(`hardenWindow`) avant de charger le jeu.

| Règle              | Comportement                                                                                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nouvelles fenêtres | toujours refusées (`setWindowOpenHandler`) ; un lien `mailto:` est confié à la messagerie du système (e-mail de secours du rapport de bug)                                  |
| Navigation         | la fenêtre reste sur `dist/index.html` (`will-navigate`) ; `mailto:` confié au système, le reste ignoré                                                                     |
| Permissions        | `media` (micro, `useVoice`) et `fullscreen` (bouton plein écran) accordées ; tout le reste refusé (caméra seule, position, notifications, presse-papiers, capture d'écran…) |
| Bac à sable        | `sandbox: true` écrit explicitement (valeur par défaut d'Electron)                                                                                                          |

Ajouter une permission (ex. le jeu a besoin des notifications) : l'ajouter à `ALLOWED_PERMISSIONS` dans
`electron/security.js`, avec le test correspondant, et la noter ici.

## 4. Vérifier

| Quoi                                        | Commande / geste                                                                                                                             |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Texte de la CSP, empreinte, règles Electron | `npm test` (`src/tests/unit/security/`)                                                                                                      |
| Aucune violation dans le vrai navigateur    | `npm run test:e2e` (`src/tests/e2e/csp.spec.js` : démarrage, capture du rapport, appels autorisés ; un domaine non autorisé est bien bloqué) |
| Une violation à la main                     | build + preview, console du navigateur (F12) : message « Refused to … because it violates the following Content Security Policy directive »  |
| Exe Electron                                | `npm run electron:dev`, puis la liste ci-dessous                                                                                             |

Vérification à la main de l'exe (non automatisée) :

- le jeu s'affiche, en français si la langue a été choisie (le script de démarrage est permis) ;
- le **micro** fonctionne sur un mini-jeu à voix ; le **plein écran** s'active et se quitte ;
- rapport de bug **sans URL configurée** : le fichier est téléchargé et la messagerie du système s'ouvre (`mailto:`) ;
- une partie de **trivia** en anglais charge des questions de l'API (connexion Internet).

Vérifié le 2026-11-30 avec Playwright pilotant Electron (macOS) : CSP présente, aucune violation, capture du rapport
de bug, appel vers un domaine non autorisé bloqué, `window.open` refusé, navigation vers un site bloquée. Non vérifié
automatiquement : micro, plein écran (demandent un vrai geste de l'utilisateur), ouverture de la messagerie, Windows.

## 5. Limites

- `'unsafe-inline'` pour les **styles** : un contenu injecté pourrait changer l'apparence de la page (pas exécuter de
  code). Le retirer demanderait de sortir le `<style>` d'`index.html` et de remplacer `html-to-image`.
- `connect-src` autorise tout `https://opentdb.com` : une réponse de l'API reste traitée comme du texte (décodée, jamais
  lue comme du HTML), c'est ce qui protège du contenu de l'API.
- Pas de CSP en développement (`npm run dev`).
- Les directives réservées aux en-têtes HTTP (`frame-ancestors`, rapports de violation) ne marchent pas dans une
  balise `<meta>` : un hébergement du jeu sur un vrai serveur devrait envoyer la même politique en en-tête.
- Les raccourcis des DevTools sont bloqués dans l'exe (code d'origine), ce n'est pas une protection : un joueur peut
  toujours modifier sa sauvegarde (`localStorage`), sans enjeu pour un jeu local.
- Le contrôle parental est un frein pour un enfant (réponse fixe, lisible dans les traductions), pas une sécurité.
