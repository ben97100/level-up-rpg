# Rapport de bug : configurer, tester la réception, lire un rapport

Mission Bug reporting (D-22, [ADR 0012](adr/0012-rapport-de-bug.md)). Ce document s'adresse à l'équipe : comment régler le
contact, comment vérifier qu'un rapport arrive, et ce qu'il contient. Le guide pour les joueurs est dans le
[README](../README.md#signaler-un-bug).

## 1. Ce que fait le bouton « bug »

Le bouton en bas à droite ouvre la fenêtre « Discovered a bug? / Un bug ? ». Le parent :

1. décrit le problème, guidé par les questions du champ (« Que faisiez-vous ? Que s'est-il passé ? À quoi vous
   attendiez-vous ? ») : **10 caractères au moins**, sinon l'envoi reste désactivé (D-93) ;
2. choisit ce qu'il joint (cases cochées par défaut) : **capture d'écran** du jeu (prise à l'ouverture, sans la fenêtre),
   **fichiers de jeu** (la sauvegarde, **noms des profils remplacés par « Player 1/2/3 »**), **journal technique**
   (200 derniers messages) ;
3. clique sur **Envoyer le rapport**. Tant que la capture d'écran n'est pas prête (quelques secondes après l'ouverture),
   le bouton affiche **« Capture en cours… »** et reste désactivé, pour que le rapport ne parte pas sans elle (D-55).
   Décocher « Capture d'écran du jeu » permet d'envoyer tout de suite ; si la capture échoue, l'envoi redevient
   possible, sans capture.

Ensuite :

| Cas                                                  | Ce qui se passe                                                                                        | Message affiché                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| URL de réception configurée, serveur d'accord        | rapport envoyé (`POST` JSON)                                                                           | « Merci ! Le rapport a été envoyé à l'équipe. »                      |
| URL configurée, mais hors ligne ou serveur en erreur | fichiers `level-up-bug-report-….json` et `….pdf` téléchargés + e-mail prérempli ouvert vers le contact | « L'envoi a échoué : le rapport a été enregistré (…) »               |
| Pas d'URL configurée                                 | fichiers JSON et PDF téléchargés + e-mail prérempli                                                    | « Le rapport a été enregistré : … Joignez ces fichiers à l'e-mail… » |

## 2. Configurer le contact

Deux variables, lues **au moment du build** (Vite). Sans elles, valeurs par défaut de `src/config/bugReport.js` :
pas d'URL (donc fichier + e-mail) et l'adresse de l'équipe `benoit.maillot@epitech.eu`.

| Variable                | Rôle                                                                           | Exemple                                  |
| ----------------------- | ------------------------------------------------------------------------------ | ---------------------------------------- |
| `VITE_BUG_REPORT_URL`   | adresse qui reçoit les rapports (`POST` JSON) ; vide = pas d'envoi automatique | `https://bugs.mon-equipe.fr/bug-reports` |
| `VITE_BUG_REPORT_EMAIL` | adresse proposée quand l'envoi automatique n'est pas possible                  | `equipe@mon-equipe.fr`                   |

Où les mettre :

- **en local** : devant la commande (pas de fichier `.env` dans le projet) :
    ```bash
    VITE_BUG_REPORT_URL=http://localhost:4300/bug-reports VITE_BUG_REPORT_EMAIL=equipe@mon-equipe.fr npm run dev
    ```
- **pour un build ou l'exe** : variables d'environnement de la CI (ex. secrets ou variables du dépôt GitHub) avant
  `npm run build`.

Ces valeurs se retrouvent dans le JavaScript du jeu : ne pas y mettre de secret (mot de passe, clé d'API).

## 3. Tester la réception (`npm run bug:server`)

`scripts/bug-report-server.js` est un petit serveur Node, **sans dépendance**, qui reçoit les rapports et les enregistre.

```bash
npm run bug:server                                  # port 4300, rapports dans le dossier temporaire du système
npm run bug:server -- --port=4400 --out=./recus     # autre port, autre dossier
npm run bug:server -- --host=0.0.0.0                # ouvert au réseau local (ex. tester depuis une tablette)
```

Par défaut, le serveur n'écoute que la machine elle-même (`127.0.0.1`, ou variable `BUG_SERVER_HOST`). N'ouvrir au
réseau (`--host=0.0.0.0`) que le temps d'un test, sur un réseau de confiance.

Il affiche son adresse et le dossier d'enregistrement. Dans un autre terminal :

```bash
VITE_BUG_REPORT_URL=http://localhost:4300/bug-reports npm run dev
```

Ouvrir le jeu, cliquer sur le bouton bug, écrire une description, **Envoyer le rapport**. Le jeu affiche « Merci… » et
le serveur écrit une ligne :

```
Rapport reçu (fr) : « La carte Calcul ne répond plus » → 2026-11-27T21-25-00.484Z-001.json, 2026-11-27T21-25-00.484Z-001.jpg
```

Vérifier aussi :

- `http://localhost:4300/bug-reports` dans le navigateur : liste des fichiers reçus ;
- **le secours** : arrêter le serveur, renvoyer un rapport → le jeu télécharge le fichier et ouvre l'e-mail ;
- **sans URL** (`npm run dev` seul) : même secours.

Réponses du serveur : `201` (enregistré), `400` (JSON illisible ou format inconnu), `413` (plus de 20 Mo), `404`
(autre adresse). Il répond aux demandes préalables des navigateurs (`OPTIONS`, en-têtes CORS), **seulement pour le jeu en local**
(`http://localhost:<port>`, `http://127.0.0.1:<port>`) et l'exe Electron (origine `null`) : une page d'un autre site ne
peut ni envoyer de rapport ni lire la liste des fichiers.

Ses tests : `src/tests/unit/bugReport/bugReportServer.test.js` (démarré pour de vrai sur un port libre).

## 4. Lire un rapport

Un rapport est un fichier JSON (reçu par le serveur, ou joint à l'e-mail). Quand il est téléchargé, une **copie PDF** du
même nom l'accompagne (D-96) : en-tête, description, contexte, capture, journal et sauvegarde, lisibles sans outil. Le
JSON reste la référence (c'est lui qui permet de recharger la sauvegarde) ; si le PDF n'a pas pu être fait, seul le JSON
est enregistré. Champs du JSON :

| Champ         | Contenu                                                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `format`      | `level-up-bug-report/1` (version du format)                                                                                                                                                            |
| `createdAt`   | date de l'envoi (UTC)                                                                                                                                                                                  |
| `description` | texte du parent (2 000 caractères au plus)                                                                                                                                                             |
| `context`     | voir le tableau suivant                                                                                                                                                                                |
| `screenshot`  | capture JPEG (`data:image/jpeg;base64,…`, quelques centaines de Ko, D-95 ; le serveur l'enregistre à part et met ici le nom du `.jpg`) ; `null` si décochée ou impossible. Rapports d'avant D-95 : PNG |
| `saves`       | clés de sauvegarde telles qu'écrites (format : [`SAVE_FORMAT.md`](SAVE_FORMAT.md)) ; `null` si décoché                                                                                                 |
| `logs`        | 200 derniers messages du journal (`level`, `message`, `time`) ; `null` si décoché. Voir « Le journal » ci-dessous                                                                                      |

Le `context` (D-91, D-94) :

| Champ                            | Contenu                                                                                                                                                                                                                                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`, `commit`              | version de `package.json` (`0.0.0` tant qu'aucune n'est numérotée) et **commit du build** (`abc1234`, `-dirty` si le build contenait des changements non commités, `inconnu` sans git) : `git checkout <commit>` pour retrouver le code                                     |
| `language`, `profile`, `theme`   | langue, profil et thème en cours                                                                                                                                                                                                                                            |
| `where`                          | où en est le joueur à l'ouverture : `screen` (`game`, ou `crash` depuis l'écran de plantage), `card` (carte au centre), `battle` et `difficulty` (combat en cours, sinon `null`), `openedFrom` (tiroir ouvert juste avant : `settings`, `menu`, `cosmetics`), `deathScreen` |
| `platform`                       | `electron` (exe) ou `web` (navigateur)                                                                                                                                                                                                                                      |
| `userAgent`                      | identifiant du navigateur                                                                                                                                                                                                                                                   |
| `window`, `screen`, `pixelRatio` | taille de la fenêtre du jeu, taille de l'écran, densité de pixels                                                                                                                                                                                                           |
| `timeZone`                       | fuseau horaire de l'appareil (ex. `Indian/Reunion`), utile pour les bugs de date (D-81)                                                                                                                                                                                     |

**Le journal** (D-90) contient :

- les **erreurs non rattrapées** (`[erreur] …`, avec les premières lignes de la pile d'appels) et les promesses rejetées
  sans `catch` (`src/services/errorCapture.js`) ;
- les **plantages de l'affichage** (`[erreur] plantage de l'affichage : …`, avec les composants en cause). Le jeu
  affiche alors un écran « Oups, le jeu a planté » avec **Signaler le bug** et **Recharger le jeu** au lieu d'un écran
  blanc (`src/components/app/ErrorBoundary.jsx`) ;
- les **étapes du jeu** (niveau `debug`, `[jeu] …`) : combat lancé ou terminé, changement de profil, tiroir ouvert,
  rapport de bug ouvert ; on voit ce que faisait le joueur juste avant le bug ;
- les messages déjà écrits par le jeu (micro, plein écran, préchargement, capture).

**Reproduire le bug** : copier les `saves` dans le `localStorage` du navigateur (console, F12) :

```js
Object.entries(saves).forEach(([key, value]) => localStorage.setItem(key, value));
location.reload();
```

## 5. Limites

- Le serveur de test **n'est pas fait pour la production** (pas d'authentification, pas de limite de débit, fichiers sur
  le disque). Protections minimales (D-61) : nom de fichier tiré d'une date ISO seulement (jamais de chemin), écoute de
  la machine seule par défaut, CORS limité au jeu local ; l'origine `null` (exe Electron) est aussi celle d'une iframe
  sandboxée d'un autre site, risque accepté pour un outil de test. Un vrai service doit accepter le même `POST` JSON.
- La capture est un dessin de la page : rendu très proche de l'écran, sans les éléments d'un autre site.
- L'e-mail (`mailto:`) s'ouvre avec la messagerie de l'appareil ; s'il n'y en a pas, rien ne s'ouvre, mais le fichier
  est quand même téléchargé. Dans l'exe Electron, le lien `mailto:` est confié à la messagerie du système
  (`electron/security.js`, D-26, [`SECURITE.md`](SECURITE.md) §3) ; l'ouverture de l'e-mail et le téléchargement
  restent **à vérifier à la main** sur Windows.
- PDF (D-96) : les caractères hors alphabet latin (flèches, emojis) y deviennent « ? » ; Chrome peut demander
  d'autoriser le second téléchargement (le JSON est toujours le premier) ; l'exe Electron ouvre une fenêtre
  d'enregistrement par fichier. Pas de PDF pour un rapport envoyé au serveur (le JSON reçu suffit).
- Les noms des profils sont masqués ; la description, elle, est envoyée telle que le parent l'écrit.
