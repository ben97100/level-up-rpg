# 0012 — Rapport de bug : envoi HTTP avec secours fichier + e-mail, capture avec html-to-image

- Statut : Accepté
- Date : 2026-11-27

## Contexte

Mission Bug reporting (D-22) : le bouton « bug » du jeu n'affichait qu'un message (« Whoa... That sucks... »). Le sujet
demande un bouton qui fonctionne, un **contact configurable**, un rapport avec **captures, fichiers de jeu et journaux**,
et de **prévoir comment tester la réception**.

Contraintes : le jeu n'a pas de serveur (ADR 0002 : tout est dans le navigateur) ; il tourne dans un navigateur et dans un
exe Electron, parfois sans Internet ; le joueur est un enfant (le parent remplit le rapport) ; la sauvegarde contient les
noms des profils, souvent des prénoms ; tout doit rester testable sans navigateur ni réseau (ADR 0003).
Les journaux sont déjà gardés en mémoire par le journal central (ADR 0007, `getRecentLogs()`).

## Décision

1. **Rapport JSON versionné** (`level-up-bug-report/1`, `src/domain/bugReport.js`) : description, contexte (version,
   langue, profil, thème, navigateur, écran), capture PNG, sauvegarde (`saveRepository.exportAll()`) et 200 derniers
   messages du journal ; le parent **coche ce qu'il joint** ; les **noms des profils sont remplacés** par
   « Player 1/2/3 ».
2. **Envoi** (`src/utils/bugReportSender.js`) : si une URL de réception est configurée, `POST` JSON ; si elle manque ou
   que l'envoi échoue (hors ligne, serveur en panne), **le rapport est téléchargé en fichier et un e-mail prérempli
   s'ouvre** vers le contact (le parent joint le fichier). Réseau, téléchargement et ouverture de lien sont injectés.
3. **Contact configurable au build** (`src/config/bugReport.js`) : `VITE_BUG_REPORT_URL`, `VITE_BUG_REPORT_EMAIL`,
   valeurs par défaut sans URL et avec une adresse d'exemple.
4. **Capture avec `html-to-image`** (`src/utils/screenshot.js`), prise à l'ouverture de la fenêtre, la fenêtre elle-même
   exclue (`data-bug-report`).
5. **Test de la réception** : `npm run bug:server` (`scripts/bug-report-server.js`), serveur Node sans dépendance qui
   enregistre les rapports reçus (JSON + PNG) hors du dépôt.

## Conséquences

- Le rapport arrive tout seul quand une URL est configurée ; sinon, il n'est jamais perdu (fichier + e-mail).
- Une dépendance de plus dans le jeu : `html-to-image` (MIT, sans dépendance, +7,6 kB gzip avec la fenêtre).
- La capture est un dessin de la page (DOM → image), pas une copie de l'écran : rendu très proche, mais une image
  venant d'un autre site pourrait manquer (toutes les images du jeu sont locales).
- Le serveur de test **n'est pas un service de production** : pas d'authentification ni de limite de débit. Pour un vrai
  déploiement, l'URL doit pointer vers un service de l'équipe (même format JSON).
- L'ouverture de l'e-mail (`mailto:`) dépend du logiciel de messagerie de l'appareil ; dans l'exe Electron, elle reste à
  vérifier à la main (voir `docs/BUG_REPORTING.md`).

## Alternatives écartées

- **Fichier + e-mail seulement** : aucune infrastructure, mais rien n'arrive sans action du parent, et rien à montrer
  pour « tester la réception ».
- **Issue GitHub préremplie** : demande un compte GitHub au parent, et une URL ne peut porter ni capture ni fichier.
- **Service tiers (formulaire en ligne, webhook)** : envoie les données d'enfants à un tiers ; l'URL configurable permet
  de le faire plus tard si l'équipe le décide.
- **Capture native Electron** (`webContents.capturePage`) : exacte, mais seulement dans l'exe, et demande un preload et
  un canal IPC.
- **Partage d'écran du navigateur** (`getDisplayMedia`) : demande à chaque fois quel écran partager, peu adapté à un
  enfant.
- **html2canvas** : plus connu mais plus lourd, et moins fidèle aux CSS récentes que `html-to-image`.

## Mise à jour (2026-12-03, D-90 à D-95)

Après lecture d'un vrai rapport (journal vide, version `0.0.0`, description « ccccc », capture PNG de 2,2 Mo), le
format reste `level-up-bug-report/1` (le serveur de test lit les deux captures), mais son contenu change :
erreurs non rattrapées, plantages et étapes du jeu dans le journal, écran de plantage avec rapport (D-90) ; commit du
build dans le contexte (D-91) ; description de 10 caractères au moins (D-93) ; `where`, `platform`, `window`/`screen`,
`timeZone` dans le contexte (D-94) ; capture en **JPEG** (qualité 0,8) au lieu de PNG (D-95). Détail :
`docs/BUG_REPORTING.md` §4. Reste ouvert : aucune adresse de réception en production (D-92).

## Mise à jour (2026-12-03, D-96)

Quand le rapport est téléchargé (pas d'URL, ou envoi en échec), une copie **PDF** est téléchargée après le JSON,
pour que l'équipe le lise sans outil. Choix de l'équipe : PDF **et** JSON (le PDF ne se relit pas par le code, le JSON
garde la sauvegarde rechargeable). Nouvelle dépendance **jsPDF**, chargée par import dynamique seulement au premier
PDF : le démarrage du jeu ne la télécharge pas. Écartés : PDF seul (perd la sauvegarde), script de conversion côté
équipe (le parent enverrait toujours un fichier illisible).
