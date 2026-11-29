# Performance : mesurer le démarrage (`npm run perf:startup`)

Mission Performance (D-24) : « démarrage instantané avec écran de chargement (pourcentage) », avec des **mesures avant/après**.
Ce document explique l'outil de mesure, comment lire ses résultats et ce qu'il a montré.

## À quoi sert l'outil

`scripts/measure-startup.js` charge le **build de production** dans Chrome, sans cache, et note :

| Colonne | Ce qu'elle mesure |
|---|---|
| écran de chargement (ms) | quand l'écran « LOADING... » de `index.html` apparaît (avant le JavaScript) |
| jeu affiché (ms) | quand l'écran principal (titre « Level Up! ») apparaît |
| images terminées (ms) | quand la dernière image (png, jpg, gif, webp) est arrivée : l'écran est alors **complet** |
| requêtes externes (tentées) | requêtes vers d'autres sites que le jeu, y compris celles bloquées hors ligne |
| Mo transférés | octets reçus pendant l'essai |

Il rejoue trois scénarios : **en ligne** (débit de la machine), **10 Mbit/s** (connexion modeste) et **hors ligne**
(tout site autre que le jeu est bloqué, comme l'exe Electron sans Internet). Chaque scénario est répété (3 fois par défaut)
et le tableau donne la **médiane**.

## Pourquoi cet outil

- **Il mesure ce que voit le joueur** (écran de chargement, jeu, écran complet), pas seulement des indicateurs génériques.
- **Aucune dépendance en plus** : Node 22 sait parler à Chrome par le protocole DevTools (WebSocket intégré).
  Lighthouse ou Puppeteer ajouteraient des centaines de Mo de dépendances pour une seule mesure.
- **Reproductible** : même build, sans cache, mêmes scénarios, plusieurs essais.

## Lancer

Prérequis : Node 22 et **Google Chrome** installé (ou Chromium ; sinon donner son chemin dans `CHROME_PATH`).

```bash
npm run build
npm run perf:startup                       # 3 essais par scénario (environ 15 s)
npm run perf:startup -- --runs=5           # plus d'essais, médiane plus stable
npm run perf:startup -- --json=perf.json   # garde aussi tous les essais dans un fichier
npm run perf:startup -- --url=http://localhost:4174/   # mesure une page déjà servie (ex. une ancienne version)
CHROME_PATH=/chemin/vers/chrome npm run perf:startup
```

L'outil sert lui-même `dist/` avec `vite preview` (port 4180, ou le suivant s'il est pris), puis l'arrête.

## Lire le résultat

```
┌──────────────┬────────┬──────────────────────────┬──────────────────┬───────────────────────┬─────────────────────────────┬───────────────┐
│ scénario     │ essais │ écran de chargement (ms) │ jeu affiché (ms) │ images terminées (ms) │ requêtes externes (tentées) │ Mo transférés │
├──────────────┼────────┼──────────────────────────┼──────────────────┼───────────────────────┼─────────────────────────────┼───────────────┤
│ 'en ligne'   │ 3      │ 8                        │ 81               │ 522                   │ 2                           │ 2.3           │
│ '10 Mbit/s'  │ 3      │ 28                       │ 1644             │ 2013                  │ 2                           │ 2.3           │
│ 'hors ligne' │ 3      │ 7                        │ 62               │ 66                    │ 2                           │ 2.3           │
└──────────────┴────────┴──────────────────────────┴──────────────────┴───────────────────────┴─────────────────────────────┴───────────────┘
```

- **écran de chargement** doit rester sous 100 ms : c'est le « démarrage instantané » demandé.
- **jeu affiché** dépend du débit : le jeu attend que ses images soient prêtes (au plus 10 s), pour s'afficher complet.
- `null` dans une colonne : l'élément n'a pas été vu (par exemple « écran de chargement » sur une version qui n'en a pas).
- Les 2 requêtes externes restantes sont deux textures de fond (dette D-35).

## Résultats de D-24

Build de production, Chrome sans cache, médiane de 3 essais, même machine. « Avant » = `main` avant D-24.

| Scénario | Mesure | Avant D-24 | Après D-24 |
|---|---|---|---|
| en ligne | écran de chargement | aucun | **8 ms** |
| en ligne | jeu affiché | 550 ms | **81 ms** |
| en ligne | images terminées | 768 ms | **522 ms** |
| 10 Mbit/s | écran de chargement | aucun | **28 ms** |
| 10 Mbit/s | jeu affiché | 463 ms, **incomplet** (images qui arrivent une à une) | 1 644 ms, **complet** |
| 10 Mbit/s | images terminées | 2 477 ms | **2 013 ms** |
| hors ligne | jeu affiché | 45 ms, **sans la police du jeu** | 62 ms, avec la police |
| tous | requêtes externes | 4 (police Google, textures) | 2 (textures, D-35) |

Ce qui a changé :

1. **PR 1, police dans le dépôt** : la police VT323 venait de Google Fonts par un `@import` qui bloquait l'affichage
   (0,3 à 0,7 s) et manquait hors ligne. Elle est maintenant dans `src/assets/fonts/`.
2. **PR 2, écran de chargement** : un écran s'affiche avant le JavaScript (`index.html`), puis la barre et le pourcentage
   (`src/components/app/LoadingScreen.jsx`) pendant le préchargement des 11 images de l'écran principal ; ensuite le jeu,
   complet. Les animations du jeu ne changent pas.

L'hypothèse de départ du registre (« sons chargés au démarrage ») était fausse : aucun son n'est chargé au lancement,
la musique est lue au fil du téléchargement au premier combat (0,2 à 0,3 s). Les sons pèsent toutefois 201 Mo (dette D-36).

## Remesure sur l'état livré (2026-11-29)

`main` après D-47 (`d530d6c` : traduction, rapport de bug, thèmes, trivia en plus de D-24), build de production, Chrome
sans cache, **médiane de 5 essais** (`npm run perf:startup -- --runs=5`), Mac de l'équipe (pas la machine de D-24 : les
chiffres se comparent en ordre de grandeur, pas à la milliseconde).

| Scénario | Mesure | Après D-24 | État livré |
|---|---|---|---|
| en ligne | écran de chargement | 8 ms | **7 ms** |
| en ligne | jeu affiché | 81 ms | **77 ms** |
| en ligne | images terminées | 522 ms | 337 ms |
| 10 Mbit/s | écran de chargement | 28 ms | **31 ms** |
| 10 Mbit/s | jeu affiché | 1 644 ms | 1 817 ms |
| 10 Mbit/s | images terminées | 2 013 ms | 3 123 ms |
| hors ligne | jeu affiché | 62 ms | 77 ms |
| tous | requêtes externes | 2 | 2 (D-35) |
| tous | Mo transférés | 2,3 | 2,8 à 3,7 (selon l'essai) |

Lecture : le **démarrage reste instantané** (écran de chargement sous 100 ms dans les trois scénarios) malgré les
features ajoutées (bundle JS gzip 131 kB, contre 102,6 kB dans la version reçue). Le volume transféré a augmenté et varie d'un essai à l'autre :
l'outil compte tout ce qui arrive jusqu'au calme du réseau sans lister les fichiers. **Cause non investiguée** ; c'est
ce qui allonge les « images terminées » à 10 Mbit/s.

## Limites

- **Les chiffres varient** d'un essai à l'autre et d'une machine à l'autre (réseau, charge) : comparer des médianes
  mesurées le même jour sur la même machine, avec plusieurs essais.
- Le débit de 10 Mbit/s est **simulé** par Chrome ; il ne reproduit pas un vrai réseau mobile.
- L'outil mesure le jeu **dans Chrome**, pas dans l'exe Electron (même moteur, mais fichiers locaux : proche du scénario
  « hors ligne »).
- Il ne mesure pas la fluidité pendant le jeu (images par seconde), seulement le démarrage.
- Il faut Chrome : l'outil n'est pas lancé par la CI.
