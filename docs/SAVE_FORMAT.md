# Format des sauvegardes — Level Up RPG

Document de référence pour le format des données stockées dans le navigateur (ou dans l'application Electron). Il décrit le format v23 et la migration de la clé legacy (mise à jour le 2026-11-23).

Le code qui lit et écrit ces données est regroupé dans :
- [`src/services/storage.js`](../src/services/storage.js) : adaptateur `localStorage`, et version mémoire pour les tests ;
- [`src/services/saveRepository.js`](../src/services/saveRepository.js) : clés, formats JSON, repli legacy. C'est le seul module autorisé à connaître ces clés.

Une règle ESLint interdit tout accès direct à `localStorage` ailleurs (voir `eslint.config.js`).

Contexte et décision : [ADR 0002](adr/0002-persistance-localstorage.md). Dettes liées : D-07, D-08, D-15.

---

## 1. Principes

- **Local uniquement** : aucune donnée ne quitte le poste. Pas de compte, pas de serveur.
- **Trois profils**, numérotés `1`, `2`, `3`. Chaque profil a sa progression.
- **Chaque valeur est une chaîne**. Les objets sont sérialisés en JSON, les nombres et les booléens sont convertis en chaîne.
- **Un suffixe `_v{n}` dans le nom de clé** indique le format. Il ne change que lors d'une rupture de format.

---

## 2. Clés

| Clé | Contenu | Format | Propriétaire |
|---|---|---|---|
| `heroSkills_v23_p{id}` | progression du profil `id` | JSON `{ skills, theme, stats }` | `saveRepository` |
| `heroSkills_v23_p{id}_corrupt` | **copie de secours** d'une progression illisible (D-17), voir §7 | la chaîne abîmée, telle quelle | `saveRepository` (écrite une seule fois, jamais lue par le jeu) |
| `heroSkills_v23` | **legacy** : progression du profil 1 avant le passage aux clés par profil | même JSON | migrée puis supprimée au démarrage, voir §4 |
| `currentProfile_v1` | profil actif | entier en chaîne (`"1"`, `"2"`, `"3"`) | `saveRepository` |
| `heroProfileNames_v1` | noms des profils | JSON `{ "1": "...", "2": "...", "3": "..." }` | `saveRepository` |
| `heroParentStatus_v1` | statut parental par profil | JSON `{ "1": bool, "2": bool, "3": bool }` | `saveRepository` |
| `borderEffect_p{id}` | style de bordure du profil | chaîne (défaut `solid`) | `saveRepository` |
| `borderColor_p{id}` | couleur de bordure du profil | chaîne hexadécimale (défaut `#FFD700`) | `saveRepository` |
| `phantomEvent_lastSpawn_v1` | date du dernier spawn de l'événement Phantom | timestamp en millisecondes, en chaîne | `saveRepository` |
| `bgmVolume_v1`, `sfxVolume_v1` | volumes de la musique et des effets (D-82), **communs aux 3 profils** | nombre entre 0 et 1, en chaîne ; absent ou illisible : 0,3 et 0,5 | `saveRepository` ; conservés à la réinitialisation d'un profil |
| `language_v1` | langue choisie dans les Réglages (D-23), **commune aux 3 profils** | code de langue en chaîne (`"en"`, `"fr"`) ; absente ou inconnue : anglais (inconnue : avertissement `[i18n]`) | `saveRepository` (lue aussi par le script de `index.html` pour l'écran de chargement) ; conservée à la réinitialisation d'un profil |

Les clés `heroSkills_v23_p{id}` et `heroSkills_v23` contiennent le même format. Seule la première est écrite.

---

## 3. Structure de la progression `heroSkills_v23_p{id}`

```json
{
  "skills": {
    "reading": { ... },
    "math": { ... },
    "writing": { ... },
    "cleaning": { ... },
    "memory": { ... },
    "patterns": { ... }
  },
  "theme": "minecraft",
  "stats": { ... }
}
```

### 3.1 `skills` : une entrée par compétence

Identifiants : `reading`, `math`, `writing`, `cleaning`, `memory`, `patterns`.

| Champ | Type | Défaut à la création | Rôle |
|---|---|---|---|
| `level` | nombre | `1` | niveau de la compétence |
| `xp` | nombre | `0` | expérience dans le niveau courant |
| `difficulty` | nombre 1 à 7 | `1` | difficulté choisie |
| `earnedBadges` | tableau de nombres 1 à 8 | `[]` | paliers de badge obtenus |
| `mobHealth`, `mobMaxHealth` | nombres | `calculateMobHealth(difficulty)` | points de vie du mob en cours |
| `lostLevel` | booléen | `false` | le joueur a perdu un niveau |
| `recoveryDifficulty` | nombre ou `null` | `null` | difficulté proposée pour récupérer |
| `currentMob` | chaîne (nom de mob) | aléatoire | mob du combat en cours |
| `currentMiniboss`, `currentBoss` | chaînes | aléatoires | mini-boss et boss tirés pour la compétence |
| `currentMinibossAura`, `currentBossAura` | chaînes | aléatoires | aura du mini-boss et du boss |
| `readingMob`, `mathMob`, `writingMob`, `patternMob` | chaînes ou `null` | aléatoire pour la compétence concernée, sinon `null` | mob affiché sur la carte |
| `readingMobAura`, `mathMobAura`, `writingMobAura`, `patternMobAura` | chaînes ou `null` | aléatoire pour la compétence concernée, sinon `null` | aura du mob affiché |
| `memoryMob` | chaîne ou `null` | aléatoire (mob amical) pour `memory`, sinon `null` | mob affiché sur la carte Memory |

Un champ absent d'une ancienne sauvegarde est complété à la lecture, avec la valeur par défaut ci-dessus. C'est le rôle des blocs « backward compatibility » de `loadSkills` dans `App.jsx`.

### 3.2 `theme`

Chaîne, valeur d'une clé de `THEME_CONFIG` (`src/constants/themes.js`) : `minecraft`, `kpop`, `pokemon`, `spy`. Défaut : `minecraft`.

### 3.3 `stats`

Objet fusionné avec `getDefaultStats()` (`src/domain/achievementUtils.js`) à la lecture.

| Champ | Type | Défaut |
|---|---|---|
| `phantomsCaught`, `totalMobsDefeated`, `totalBossesDefeated`, `totalMinibossesDefeated`, `totalDeaths` | nombre | `0` |
| `uniqueMobsDefeated`, `uniqueBossesDefeated`, `uniqueMinibossesDefeated` | tableau de chaînes | `[]` |
| `themeChanges`, `borderChanges`, `battlesThisSession`, `perfectMemoryGames` | nombre | `0` |
| `bestBattlesInSession` | nombre : meilleur score d'une session (D-77) ; `battlesThisSession` est remis à 0 à l'ouverture et versé ici | absent |
| `loginDates` | tableau de dates | `[]` |
| `achievementsUnlocked` | tableau de chaînes | `[]` |

---

## 4. Lecture : ordre et repli

Pour le profil `id` :

1. lire `heroSkills_v23_p{id}` ;
2. si la valeur est absente **et** `id === 1`, lire `heroSkills_v23` ;
3. si rien n'est trouvé, utiliser les valeurs par défaut ;
4. si le JSON est invalide, copier la valeur dans `heroSkills_v23_p{id}_corrupt` (D-17, voir §7), journaliser un avertissement et utiliser les valeurs par défaut.

Pour le profil 2 ou 3, la clé legacy n'est **jamais** lue.

### Migration de la clé legacy (au démarrage)

Avant le premier rendu, `src/app/main.jsx` appelle `saveRepository.migrateLegacySave()`. Le contenu est copié **tel quel** (même chaîne JSON), sans transformation.

| Situation | Action | Résultat |
|---|---|---|
| pas de `heroSkills_v23` | rien | `'none'` |
| `heroSkills_v23` lisible, pas de `heroSkills_v23_p1` | copie vers `_p1`, relecture, puis suppression de la legacy | `'migrated'` |
| `heroSkills_v23_p1` déjà présent et lisible | suppression de la legacy (vieille copie) | `'cleaned'` |
| `heroSkills_v23_p1` illisible, ou legacy illisible | rien n'est touché (la legacy peut être la seule copie récupérable) | `'kept'` |
| écriture refusée, ou relecture différente | la legacy est conservée | `'failed'` |

La migration est **idempotente** : après un passage réussi, la legacy n'existe plus et les démarrages suivants renvoient `'none'`.

Le repli de lecture (étape 2 ci-dessus) est conservé : si la migration renvoie `'kept'` ou `'failed'`, le jeu se comporte comme avant (lecture de la legacy, recopie par l'effet de sauvegarde, legacy laissée en place).

Une ancienne version du jeu reste compatible : elle lit `heroSkills_v23_p1` en priorité.

---

## 5. Écriture

- Une sauvegarde est écrite à chaque changement de `skills`, `activeTheme`, `stats`, `profileNames`, `parentStatus` ou `currentProfile`.
- Les cosmétiques sont écrits à chaque changement de `selectedBorder` ou `borderColor`.
- Une écriture qui échoue (quota dépassé, accès bloqué) renvoie `false` et ne lève pas d'erreur. Les données en mémoire restent utilisables, mais elles ne sont pas sauvegardées.

## 6. Réinitialisation d'un profil

`resetProfile` dans `src/hooks/app/useProfiles.js` (avant D-05 : `handleReset` dans `App.jsx`) :
- supprime `heroSkills_v23_p{id}` ;
- pour le profil 1 uniquement, supprime aussi `heroSkills_v23` ;
- remet le statut parental du profil à `false` et son nom à `Player {id}` ;
- recharge la page.

Les cosmétiques du profil (`borderEffect_p{id}`, `borderColor_p{id}`) sont **aussi** supprimés (D-80 ; avant, ils étaient gardés).

---

## 7. Erreurs connues

| Ref | Problème | Effet |
|---|---|---|
| D-08 | `heroProfileNames_v1` ou `heroParentStatus_v1` corrompus (JSON cassé, ou pas un objet : `null`, `42`, `[]`) | **corrigé** : valeurs par défaut (`Player 1`… ; aucun parent vérifié) et avertissement dans la console qui cite la clé |
| D-08 | `currentProfile_v1` invalide (`abc`, `0`, `9`…) | **corrigé** : profil 1 et avertissement (avant : profil `NaN`, sauvegarde sous `heroSkills_v23_pNaN`) |
| D-33 | `phantomEvent_lastSpawn_v1` illisible (`abc`…) | **corrigé** : traitée comme « jamais apparu » (0 à 5 min d'attente) et avertissement `[phantom]` qui cite la valeur ; elle est remplacée à la prochaine apparition (avant : délai `NaN`, apparition immédiate) |
| D-17 | `heroSkills_v23_p{id}` illisible (JSON cassé) | **corrigé** : la valeur est copiée dans `heroSkills_v23_p{id}_corrupt`, puis le jeu repart au niveau 1 (avant : progression perdue sans trace) |
| D-07 | cinq chemins de lecture différents, avant l'étape 3 | corrigé par `saveRepository` : un seul chemin |

Aucune valeur corrompue ne bloque le démarrage : elle est remplacée par les valeurs par défaut. Comme l'effet de sauvegarde tourne au montage, la clé est réécrite dès le premier affichage.

### Progression illisible : la copie de secours (D-17)

Une progression abîmée n'est plus perdue. Quand `readSkillsSave` ne peut pas la lire :

1. la valeur brute est copiée dans `heroSkills_v23_p{id}_corrupt` ;
2. un avertissement cite les deux clés : `« heroSkills_v23_p1 » illisible : copie gardée dans « heroSkills_v23_p1_corrupt »` ;
3. le jeu repart au niveau 1, comme avant.

- La copie n'est faite **qu'une fois** : si la clé de secours existe déjà, elle n'est pas écrasée (la plus ancienne est la plus précieuse).
- Une sauvegarde valide ou absente ne crée jamais de copie.
- C'est un **ajout** au format : aucune clé existante ne change, les anciennes sauvegardes restent compatibles.
- La copie n'est pas supprimée par le *Reset*. Pour récupérer une progression : `docs/RUNBOOK.md`, « Récupérer une progression abîmée ».

---

## 8. Plan de migration

Le format actuel est la version **v23** pour la progression. Les autres clés n'ont pas de version.

### Règles

1. **Une ancienne sauvegarde doit toujours se charger.** Tout changement de format prévoit une lecture de l'ancien format.
2. **Une migration ne supprime jamais les données sources** avant que la nouvelle version soit écrite et relue.
3. **Chaque migration est testée** avec une sauvegarde réelle de l'ancien format, pas seulement avec un objet construit à la main.
4. **Le numéro de version est dans le nom de clé**, comme aujourd'hui : `heroSkills_v24_p{id}` pour un futur format.

### Étapes pour une nouvelle version (vN → vN+1)

1. Ajouter les fonctions de lecture et d'écriture du nouveau format dans `saveRepository.js`.
2. Écrire la migration : lire l'ancien format, produire le nouveau, l'écrire sous la nouvelle clé.
3. Ne supprimer l'ancienne clé qu'après une écriture réussie et relue (`readBack === written`).
4. Ajouter un test de caractérisation pour l'ancien format, dans `App.storage.test.jsx`, qui doit rester vert.
5. Mettre à jour ce document : clés, structure, date du changement, et l'entrée correspondante dans `docs/DEBT.md` §7.

### Ce qui n'est pas encore fait

- Pas de numéro de version pour `heroProfileNames_v1`, `heroParentStatus_v1` ou `currentProfile_v1`. Un changement de format sur ces clés demandera une nouvelle clé `_v2`.
- Pas d'export ni d'import de sauvegarde : les données ne peuvent pas être déplacées vers un autre poste.
