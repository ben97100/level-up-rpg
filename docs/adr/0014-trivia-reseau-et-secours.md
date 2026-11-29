# 0014 — Trivia : questions de l'API en réserve, banque de secours écrite par l'équipe

- Statut : Accepté
- Date : 2026-11-29

## Contexte

Mission « New game » du sujet (D-43) : un jeu de culture générale alimenté par l'API Open Trivia DB
(https://opentdb.com/). C'est la **première dépendance réseau du jeu** : jusqu'ici tout était local (ADR 0002).

Contraintes :
- le jeu tourne dans un navigateur et dans un exe Electron, parfois **sans Internet** ;
- le joueur est un enfant : **jamais d'attente ni d'écran bloqué** au milieu d'un combat ;
- l'API limite les appels à **1 toutes les 5 secondes** par adresse (code de réponse 5), et ne propose que l'anglais ;
- les questions de l'API sont sous licence **CC BY-SA 4.0** : la source doit être citée, et la clause « partage à
  l'identique » s'applique à ce qui en est copié ;
- le texte reçu vient d'un tiers : il ne doit jamais être interprété comme du HTML ;
- tout doit rester testable sans réseau (ADR 0003).

## Décision

Trois couches, rangées selon l'ADR 0004 :

1. **Règles pures** (`src/domain/trivia.js`) : adresse de l'appel, décodage, mélange des réponses (hasard en paramètre),
   difficulté du jeu (1 à 7) → `easy` / `medium` / `hard`, traduction des codes de réponse de l'API.
   On demande l'encodage **`url3986`** : les textes se décodent avec `decodeURIComponent`, et ils sont affichés comme du
   texte, jamais comme du HTML.
2. **Appel réseau** (`src/services/triviaApi.js`) : `fetch` injecté, délai maximum de 5 s (`AbortController`),
   **aucune exception** : le résultat est `{ ok, questions }` ou `{ ok: false, reason }`. Aucune donnée du joueur n'est
   envoyée (l'adresse ne contient que la quantité et la difficulté).
3. **Réserve** (`src/services/triviaPool.js`) : la question suivante est donnée **tout de suite**, depuis l'API si des
   questions sont déjà arrivées, sinon depuis la **banque de secours** (`src/constants/triviaFallback.js`, 36 questions
   bilingues **écrites par l'équipe**). La réserve se remplit en arrière-plan, avec un seul appel à la fois et au plus un
   toutes les 5 s. Horloge, hasard et réseau sont injectés.

Le jeu lui-même (composant et hook) est une fiche de règles `trivia` à question fixe, comme Memory et Motifs (ADR 0006) :
aucun fichier du cœur (combat, sauvegarde) n'est modifié.

## Conséquences

- Un joueur hors ligne, ou face à une API lente ou limitée, voit toujours une question : jamais d'écran d'attente.
- Les questions de l'API restent **en anglais** quelle que soit la langue choisie ; seule la banque de secours est
  bilingue. Un joueur français voit donc un mélange. Dette connue, notée dans D-43.
- La banque de secours est courte (12 questions par difficulté) : elle se répète après un tour complet.
- Pas de jeton de session (`token` de l'API) : une même question de l'API peut revenir. Choix assumé pour ne pas ajouter
  un second appel et un état à garder.
- La banque est écrite par l'équipe et non copiée de l'API : elle n'hérite pas de la licence CC BY-SA. En revanche, tant
  qu'une question de l'API est affichée, la source (Open Trivia DB, CC BY-SA 4.0) doit être citée dans le jeu et dans la
  documentation (fait avec la PR qui affiche le jeu).
- Première surface réseau d'une application Electron sans politique de sécurité de contenu (D-26) : un argument de plus
  pour traiter D-26.
- Pas de « New game+ » (succès et objets à collectionner pour ce jeu) : décision de l'équipe, notée dans D-43.

## Alternatives écartées

- **Appeler l'API depuis le composant, au moment de la question** : le joueur attendrait à chaque question, et un échec
  réseau casserait le combat. Intestable sans simuler tout le composant.
- **Attendre l'API avant de commencer le combat** (écran de chargement) : contraire au but de la mission performance
  (démarrage et combats instantanés) et inutilisable hors ligne.
- **Copier les questions de l'API dans le dépôt** comme banque de secours : la licence CC BY-SA imposerait de partager
  la banque sous la même licence ; on a préféré des questions à nous.
- **Traduire automatiquement les questions de l'API** : nouvelle dépendance et un autre service réseau, avec des
  traductions imprévisibles pour des enfants.
- **Jeton de session de l'API** (questions jamais répétées) : un appel et un état de plus ; la banque et le tirage
  aléatoire suffisent pour l'instant.

## Évolution (PR 2, 2026-11-29)

La conséquence « les questions de l'API restent en anglais quelle que soit la langue » est **remplacée** : un joueur
français aurait vu des questions de deux langues, ce que l'équipe a refusé. La traduction automatique reste écartée.

- La réserve (`triviaPool.js`) n'appelle et ne sert l'API que pour les langues de `apiLanguages` (`['en']`). En français,
  **seule la banque de secours** est utilisée, sans aucun appel réseau.
- La banque passe de 36 à **96 questions** (32 par difficulté, en français et en anglais, écrites par l'équipe) pour se
  répéter moins vite.
- Conséquence : en français, l'API n'est pas utilisée ; pour la voir fonctionner, passer le jeu en anglais.
- Ajouter une langue à l'API (si Open Trivia DB en propose un jour) : l'ajouter à `apiLanguages`.

