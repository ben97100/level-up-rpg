# Performance : mesurer le démarrage et la fluidité

Mission Performance : « démarrage instantané avec écran de chargement (pourcentage) » (D-24), puis un jeu « snappy » dont
les animations sont conservées (D-52), avec des **mesures avant/après**. Deux outils, sans dépendance en plus :

- `npm run perf:startup` : le démarrage (sections ci-dessous) ;
- `npm run perf:fps` : la fluidité en jeu ([section dédiée](#mesurer-la-fluidité-en-jeu-npm-run-perffps)).

Ce document explique chaque outil, comment lire ses résultats et ce qu'il a montré.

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
la musique est lue au fil du téléchargement au premier combat (0,2 à 0,3 s). Les sons pesaient toutefois 201 Mo en WAV ; ils sont en mp3 depuis D-36 (15 Mo, durées identiques).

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

## Remesure finale (2026-12-01)

Branche `fix/D-72-D-86-revue-du-jeu` (`65ad615`, D-62 à D-88 en plus), même Mac et même commande que le 2026-11-29
(`npm run perf:startup -- --runs=5`, médiane de 5 essais, sans cache).

| Scénario | Mesure | 2026-11-29 | 2026-12-01 |
|---|---|---|---|
| en ligne | écran de chargement | 7 ms | **8 ms** |
| en ligne | jeu affiché | 77 ms | **81 ms** |
| en ligne | images terminées | 337 ms | 89 ms |
| 10 Mbit/s | écran de chargement | 31 ms | **33 ms** |
| 10 Mbit/s | jeu affiché | 1 817 ms | 1 633 ms |
| 10 Mbit/s | images terminées | 3 123 ms | 2 887 ms |
| hors ligne | jeu affiché | 77 ms | 79 ms |
| tous | requêtes externes | 2 (D-35) | **0** (D-35 résolu) |
| tous | Mo transférés | 2,8 à 3,7 | 3,4 |

Lecture : le démarrage reste instantané (écran de chargement sous 100 ms partout). Les écarts de quelques
millisecondes sont du bruit de mesure. Bundle JS : 133,25 kB gzip (131,16 le 2026-11-29).

Fluidité (`npm run perf:fps -- --runs=5`, même jour) : **60 images/s et 0 % de saccades** au repos, dans le carrousel
et en combat, processeur normal comme ÷4, sauf le carrousel ÷4 : 59 images/s, 0,4 % (pire image 33 ms). Aucune tâche
longue.

## Limites

- **Les chiffres varient** d'un essai à l'autre et d'une machine à l'autre (réseau, charge) : comparer des médianes
  mesurées le même jour sur la même machine, avec plusieurs essais.
- Le débit de 10 Mbit/s est **simulé** par Chrome ; il ne reproduit pas un vrai réseau mobile.
- L'outil mesure le jeu **dans Chrome**, pas dans l'exe Electron (même moteur, mais fichiers locaux : proche du scénario
  « hors ligne »).
- Il ne mesure que le démarrage ; la fluidité en jeu se mesure avec `npm run perf:fps` (section suivante).
- Il faut Chrome : l'outil n'est pas lancé par la CI.

## Mesurer la fluidité en jeu (`npm run perf:fps`)

### À quoi sert l'outil

`scripts/measure-fps.js` (D-52) charge le **build de production** dans Chrome, fenêtre de 1280 × 800, joue un parcours
fixe et compte les images réellement affichées (`requestAnimationFrame`) :

| Phase | Ce que fait l'outil |
|---|---|
| repos | écran principal, sans rien toucher, 3 s |
| carrousel | 7 clics sur la flèche droite, un toutes les 600 ms (la rotation dure 500 ms) |
| combat | clic sur le bouton de combat de la carte du centre, puis 4 s de combat (monstre, aura, animations) |

Chaque parcours est joué avec un **processeur normal** puis **ralenti 4 fois** (simulation Chrome d'une machine modeste),
3 fois par défaut ; le tableau donne la **médiane**.

| Colonne | Ce qu'elle mesure | Bon résultat |
|---|---|---|
| images/s | images affichées par seconde | 60 (l'écran se rafraîchit 60 fois par seconde) |
| image au 95e centile (ms) | 95 % des images s'affichent plus vite que ça | 17 ms (une image à 60 Hz) |
| saccades > 33 ms (%) | part des images qui ont pris plus de deux images : c'est ce que l'œil voit comme un à-coup | 0 % |
| pire image (ms) | la plus longue image de la phase | proche de 17 ms |
| tâches longues / (ms) | morceaux de JavaScript de plus de 50 ms, qui bloquent l'affichage | 0 |

### Pourquoi cet outil

- **Il mesure ce que voit le joueur** pendant un vrai parcours, dans le vrai build, pas un score générique.
- **Aucune dépendance en plus** : il réutilise le pilotage de Chrome de `measure-startup.js` (protocole DevTools).
- **Il aide à trouver la cause** : si les images/s baissent **sans** tâche longue, le coût vient du dessin (CSS,
  ombres, flous), pas du JavaScript.

### Lancer

```bash
npm run build
npm run perf:fps                        # 3 essais par processeur (environ 1 min)
npm run perf:fps -- --runs=5            # plus d'essais, médiane plus stable
npm run perf:fps -- --json=fps.json     # garde aussi tous les essais dans un fichier
npm run perf:fps -- --url=http://localhost:4174/   # mesure une page déjà servie (ex. une ancienne version)
```

Mêmes prérequis que `perf:startup` (Google Chrome, ou `CHROME_PATH`). L'outil s'arrête avec un message clair s'il ne
trouve pas l'écran principal, la flèche du carrousel ou le bouton de combat, ou si le combat ne démarre pas.

### Résultats de D-52

Build de production, médiane de 5 essais, même machine, le même jour.

| Processeur | Phase | Avant D-52 | Après D-52 |
|---|---|---|---|
| normal | repos | 57 images/s, 2,3 % de saccades | **60 images/s, 0 %** |
| normal | carrousel | 56 images/s, 3,8 % | **60 images/s, 0 %** |
| normal | combat | **40 images/s, 15,1 %**, pire image 83 ms | **60 images/s, 0 %**, pire image 17 ms |
| ÷4 | repos | 56 images/s, 2,5 % | **60 images/s, 0 %** |
| ÷4 | carrousel | 53 images/s, 4,7 % | **58 images/s, 1,6 %** |
| ÷4 | combat | **42 images/s, 16,7 %** | **60 images/s, 0 %** |

Aucune tâche longue en combat, avant comme après : le coût venait du dessin. Pour trouver la cause, les animations en
cours pendant un combat (`document.getAnimations()`) ont été mises en pause groupe par groupe (3 essais) :

| Groupe mis en pause (en plus des précédents) | Combat |
|---|---|
| aucun | 49 / 50 / 31 images/s |
| bordures des cosmétiques (`border-*`, 13 animations) | 50 / 46 / 28 : aucun effet |
| **auras des monstres (`aura-*-cycle`)** | **60 / 60 / 59 images/s** |
| défilement, `bob`, `spin-aura`, chevrons | 60 : rien de plus à gagner |

**Cause** : les 5 auras (`frost`, `lava`, `gradient`, `plasma`, `nature`) animaient une ombre (`box-shadow`) de 3 ou 4
couches très floues (jusqu'à 135 px). Changer une ombre oblige le navigateur à **repeindre** toute la zone floue à
chaque image ; le monstre est plus grand en combat, donc la zone aussi.

**Correction** (`src/styles/auras.css`) : l'ombre est **fixe** (les valeurs du début de l'ancienne animation) et seule
l'**opacité** de l'aura varie (`aura-glow`, et `aura-glow-zap` pour le scintillement de `plasma`, aux mêmes étapes).
Le navigateur anime l'opacité sans repeindre. L'aura tourne et « respire » toujours ; le changement de teinte d'une
étape à l'autre devient un fondu de la même ombre. Captures avant/après, animations figées aux mêmes instants :
[`docs/captures/D-52/`](captures/D-52/).

### Limites

- **Chrome sans fenêtre et sans GPU** (`--disable-gpu`, comme `perf:startup`) : le dessin est fait par le processeur,
  plus lent qu'un vrai écran avec carte graphique. Les chiffres sont un **cas défavorable**, utile pour comparer
  avant/après, pas une promesse pour chaque machine.
- Le ralentissement « ÷4 » est simulé par Chrome ; il ne reproduit pas exactement une machine lente.
- Le parcours est fixe (pas de réponse aux questions, pas de coups ni de chiffres de dégâts) : un coup porté ou les
  panneaux (succès, cosmétiques) ne sont pas mesurés.
- L'outil mesure le jeu **dans Chrome**, pas dans l'exe Electron (même moteur).
- Il faut Chrome : l'outil n'est pas lancé par la CI.
