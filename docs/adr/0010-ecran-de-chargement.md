# 0010 — Écran de chargement : HTML statique, puis préchargement des images du démarrage

- Statut : Accepté
- Date : 2026-11-27

## Contexte

Le sujet demande un « démarrage instantané avec écran de chargement (pourcentage) », animations conservées, avec des mesures
avant/après (mission Performance, D-24).

Mesures avant D-24 (build de production, Chrome sans cache, `docs/PERFORMANCE.md`) :

- l'écran principal s'affichait en 260 à 830 ms, dont 0,3 à 0,7 s d'attente de la police Google Fonts (réglé en PR 1 :
  police dans le dépôt) ;
- aucun son n'est chargé au démarrage (l'hypothèse du registre était fausse) ;
- les 2,4 Mo d'images de l'écran principal (fond et logo du thème, vignettes des thèmes, icônes des compétences, mobs)
  arrivaient **après** l'affichage, une à une : à 10 Mbit/s, l'écran restait incomplet jusqu'à 2,5 s.

Contraintes : ne pas toucher à `App.jsx` (« god component » découpé en D-05, couvert par de nombreux tests), garder le jeu
testable sans navigateur (ADR 0003), ne jamais laisser le joueur bloqué, préparer la traduction (D-23).

## Décision

Deux écrans, l'un après l'autre :

1. **`index.html`** contient un écran « LOADING... » en HTML et CSS simple, visible dès que la page arrive, **avant** le
   JavaScript (moins de 30 ms mesurés, même à 10 Mbit/s).
2. **`main.jsx`** affiche `LoadingGate` autour d'`App` : barre et pourcentage pendant le préchargement des **11 images de
   l'écran principal connues sans lancer le jeu** (`startupImages(theme)` dans `src/domain/preload.js`), puis le jeu.
   Le préchargement (`useAssetPreload`) reçoit son chargeur d'image en paramètre (testable sans navigateur).

Règles « jamais bloqué » : une image en erreur compte comme terminée (avertissement `[preload]` dans le journal), et le jeu
s'affiche **au plus tard 10 s** après le lancement, même si des images ne répondent pas.

## Conséquences

- Le joueur voit un écran tout de suite, puis un jeu **complet** (fond, logo, icônes déjà là), au lieu d'images qui
  apparaissent une à une. Mesures : écran de chargement en 8 ms (en ligne) et 28 ms (10 Mbit/s) ; à 10 Mbit/s, jeu
  complet à 1,6 s et dernières images à 2,0 s (avant : 2,5 s).
- `App.jsx` et ses tests sont inchangés ; le pourcentage, les règles et l'écran sont testés à part (100 % des lignes).
- Sur une connexion lente, le jeu s'affiche plus tard qu'avant (il attend ses images), mais un écran avec pourcentage est
  visible pendant ce temps.
- Les mobs des cartes, tirés au hasard par le jeu, ne sont pas préchargés : ils peuvent encore apparaître un instant après
  le jeu.
- Le texte de `index.html` est écrit en dur (le HTML ne lit pas les constantes JS) ; ceux de l'écran React sont dans
  `src/constants/loadingScreen.js`. Noté dans D-23.
- La liste d'images doit être calculée **une seule fois** (hors de React) : une nouvelle liste à chaque rendu relancerait
  le chargement.

## Alternatives écartées

- **Chargement différé (`React.lazy`, découpage du JavaScript)** : le JavaScript ne pèse que 100 kB gzip et arrive en
  quelques ms ; le temps perdu venait de la police et des images, pas du code.
- **Durée minimale d'affichage de l'écran** : rallonge le démarrage pour rien quand tout est déjà là (cas de l'exe
  Electron, fichiers locaux).
- **Précharger toutes les images du jeu (241 Mo avec les sons)** : des dizaines de secondes d'attente pour des images que le
  joueur ne verra peut-être pas.
- **Pourcentage en octets plutôt qu'en nombre d'images** : il faudrait connaître la taille de chaque fichier à l'avance
  (requêtes en plus ou liste à maintenir) ; le nombre d'images suffit pour montrer que ça avance.
- **Écran de chargement dans `App.jsx`** : il aurait fallu modifier le composant principal et ses tests, et il ne
  s'afficherait qu'après le JavaScript.
