# Mesures du projet (D-21)

Mesures de départ du 2026-11-26, reproductibles avec les commandes ci-dessous. Elles servent de « avant » pour les
preuves chiffrées de `docs/DEBT.md` §6.

| Fichier | Contenu |
|---|---|
| `jscpd-2026-11-26.json` | Duplication de code dans `src/` (hors tests et snapshots) |
| `codecharta-2026-11-26.cc.json.gz` | Carte CodeCharta de `src/` (`.js` et `.jsx`, tests compris) avec métriques |
| `jscpd-2026-11-29.json` | Duplication sur l'état livré (`main` après D-47), même commande que le 2026-11-26 |

## Résultats du 2026-11-29 (état livré)

**Duplication (jscpd 5.4.3)** : 132 fichiers, 13 269 lignes, **12 clones, 194 lignes (1,46 %)**.

| Langage | Fichiers | Lignes | Clones | Lignes dupliquées |
|---|---|---|---|---|
| JavaScript (`.js`) | 75 | 7 502 | 0 | 0 % |
| JSX | 47 | 3 634 | 1 | 27 (0,74 %) : le même clone qu'au départ, `CosmeticsDrawer.jsx` |
| CSS | 6 | 1 863 | 11 | 167 (8,96 %) : `styles/auras.css` (10), `styles/card-borders.css` (1) |
| JSON, Markdown, texte | 4 | 270 | 0 | 0 % |

Lecture : **le code JavaScript et JSX n'a pas gagné de duplication** (1 clone de 27 lignes au départ comme à l'arrivée,
0,24 % de 11 136 lignes). Les 11 clones CSS **existaient déjà** : au départ, ce CSS était une chaîne de caractères dans
`GlobalStyles.jsx`, que jscpd ne lisait pas comme du CSS ; D-11 l'a sorti tel quel dans `src/styles/`, ce qui l'a rendu
mesurable. Ils sont suivis en D-54. Le pourcentage total (0,35 % → 1,46 %) ne se compare donc pas directement.

## Résultats du 2026-11-26

**Duplication (jscpd)** : 84 fichiers, 7 804 lignes, **1 clone** (27 lignes, 0,35 %), dans `CosmeticsDrawer.jsx`
(lignes 188-214 et 300-326).

**CodeCharta** : 169 fichiers, dont 88 hors `tests/` : 7 453 lignes (`rloc`) et complexité cumulée 1 237.
Plus gros fichiers de production (`rloc`) : `GlobalStyles.jsx` 1 300, `gameData.jsx` 681, `CosmeticsDrawer.jsx` 356,
`achievements.js` 297, `MenuDrawer.jsx` 296, `gameUtils.js` 279.

## Régénérer

```bash
# Duplication : télécharge jscpd à la volée, rien n'est ajouté à package.json
npx jscpd src --reporters json,console --output /tmp/jscpd \
  --ignore "**/tests/**,**/__snapshots__/**"
mv /tmp/jscpd/jscpd-report.json docs/metrics/jscpd-AAAA-MM-JJ.json

# CodeCharta (ccsh 2.4.0 ; l'extension .cc.json.gz est ajoutée automatiquement)
ccsh unifiedparser src -fe js,jsx -o docs/metrics/codecharta-AAAA-MM-JJ
```

## Lire les résultats

- **jscpd** : `statistics.total` donne le pourcentage de lignes dupliquées ; `duplicates` liste chaque clone avec ses deux emplacements.
- **CodeCharta** : ouvrir le fichier sur <https://maibornwolff.github.io/codecharta/visualization/app/index.html>.
  Aire = `rloc`, hauteur = `complexity`. Les métriques sont dans `lenses.metrics.attributes`, indexées par `id` de fichier.

## Limites

- La carte inclut les tests (169 fichiers). Pour la production seule, filtrer sur le dossier `tests/`.
- Pas d'historique Git (`gitlogparser`) ni de couverture (`coverageimport`) dans la carte : à ajouter si besoin.
- La capture de la carte n'est pas incluse : à faire depuis l'interface CodeCharta.
- Mesures figées à la date du fichier : à regénérer pour comparer « avant / après ».
